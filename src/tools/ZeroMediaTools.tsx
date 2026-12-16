import React, { useEffect, useRef, useState } from 'react';
import type { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import LoadingState, { useBusyJob } from '../components/LoadingState';
import { audioBufferToWav } from '../lib/dataDevEngine';
import { announceDownload, clearDownloadIfCurrent, downloadBlob, formatBytes, stripExt } from '../lib/sanitize';
import { getLazyFFmpeg } from '../lib/lazyWasm';
import type { VideoCompressInput } from '../lib/videoCompressAudio';
import JSZip from 'jszip';
import {
  pitchShift, tempoStretch, renderSpectrogram, renderWaveform,
  getAudioFileInfo, encodeMp3, measureLoudness, loadMp4Muxer,
} from '../lib/audioWork';
import type { AudioFileInfo } from '../lib/audioWork';
import { CaptionOverlay, CaptionControls, CaptionDragChip, burnCaptionIntoBlob, drawCaptionOnCanvas, preloadCaptionDrawing, defaultCaption, type CaptionState } from '../components/CaptionOverlay';

/** Video converter targets: container → extension, MIME and codec mapping. */
const CONV_TARGETS: Record<string, { ext: string; mime: string; label: string }> = {
  mp4: { ext: 'mp4', mime: 'video/mp4', label: 'MP4 (H.264 + AAC)' },
  webm: { ext: 'webm', mime: 'video/webm', label: 'WebM (VP9 + Opus)' },
  mov: { ext: 'mov', mime: 'video/quicktime', label: 'MOV (H.264 + AAC)' },
  mkv: { ext: 'mkv', mime: 'video/x-matroska', label: 'MKV (H.264 + AAC)' },
  avi: { ext: 'avi', mime: 'video/x-msvideo', label: 'AVI (MPEG-4 + MP3)' },
};

const VIDEO_CODEC_SIGS: [string, string][] = [
  ['V_MPEG4/ISO/AVC', 'H.264 (AVC)'],
  ['avc1', 'H.264 (AVC)'], ['avc3', 'H.264 (AVC)'],
  ['hev1', 'H.265 (HEVC)'], ['hvc1', 'H.265 (HEVC)'],
  ['vp09', 'VP9'], ['vp08', 'VP8'], ['av01', 'AV1'],
  ['mp4v', 'MPEG-4 Part 2'],
  ['V_VP9', 'VP9'], ['V_VP8', 'VP8'], ['V_AV1', 'AV1'],
];

/**
 * Read the real video codec from a file's header: MP4/MOV sample-entry
 * fourccs (avc1, hev1, vp09, …) in the stsd box, WebM EBML codec IDs, and
 * the ftyp major brand for the container. Browsers do not expose this for
 * local files, so the old panel just printed the MIME type.
 */
function parseVideoCodec(ab: ArrayBuffer): string | null {
  const head = new Uint8Array(ab.slice(0, Math.min(ab.byteLength, 1024 * 1024)));
  let container = '';
  if (head.length >= 4 && head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3) container = 'WebM';
  const text = new TextDecoder('latin1').decode(head);
  if (!container) {
    const ftyp = text.indexOf('ftyp');
    if (ftyp >= 0) {
      const brand = text.slice(ftyp + 4, ftyp + 8).replace(/[^ -~]/g, '').trim();
      container = brand === 'qt  ' ? 'QuickTime/MOV' : brand ? `MP4 (${brand})` : 'MP4';
    }
  }
  const video = VIDEO_CODEC_SIGS.find(([sig]) => text.includes(sig));
  const audio = text.includes('mp4a') ? 'AAC' : text.includes('A_OPUS') ? 'Opus' : text.includes('A_VORBIS') ? 'Vorbis' : '';
  if (!video && !audio) return container ? `${container} — codec not found in header` : null;
  return [video ? video[1] : '', audio ? `${audio} audio` : '', container].filter(Boolean).join(' · ');
}

const DTMF_TABLE: Record<string, [number, number]> = {
  '1': [697, 1209], '2': [697, 1336], '3': [697, 1477],
  '4': [770, 1209], '5': [770, 1336], '6': [770, 1477],
  '7': [852, 1209], '8': [852, 1336], '9': [852, 1477],
  '*': [941, 1209], '0': [941, 1336], '#': [941, 1477],
};

// Video Compress must not draw an old frame after a failed seek. Chromium
// can already have frame data at t=0 without emitting another seeked event.
function waitForCompressedFrame(video: HTMLVideoElement): Promise<void> {
  if (!video.seeking && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const clean = () => {
      window.clearTimeout(timer);
      video.removeEventListener('seeked', ready);
      video.removeEventListener('loadeddata', ready);
      video.removeEventListener('error', fail);
    };
    const ready = () => { if (!video.seeking && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) { clean(); resolve(); } };
    const fail = () => { clean(); reject(new Error('The browser could not decode a frame at the requested time.')); };
    const timer = window.setTimeout(fail, 2_000);
    video.addEventListener('seeked', ready);
    video.addEventListener('loadeddata', ready);
    video.addEventListener('error', fail);
  });
}

type CompressJob = {
  current: () => boolean;
  status: (message: string) => void;
  publish: (blob: Blob, filename: string) => void;
};

export default function ZeroMediaTools({ tool }: { tool: ToolDef }) {
  const s = tool.slug;
  const isSilence = s === 'remove-silence';
  const [files, setFiles] = useState<File[]>([]);
  const [gain, setGain] = useState(1.0);
  const [freq, setFreq] = useState(440);
  const [beatHz, setBeatHz] = useState(10);
  const [noiseType, setNoiseType] = useState<'white' | 'pink' | 'brown'>('white');
  const [bpm, setBpm] = useState(120);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [thumbUrl, setThumbUrl] = useState('');
  const { busy, begin: beginJob, end: endJob } = useBusyJob();

  // Audio processing controls (real trim, speed, fade, normalize, preview)
  const [audDur, setAudDur] = useState(0);
  const [audStart, setAudStart] = useState(0);
  const [audEnd, setAudEnd] = useState(0);
  const [audSpeed, setAudSpeed] = useState(1.0);
  const [fadeIn, setFadeIn] = useState(s === 'audio-fade' ? 1.5 : 0);
  const [fadeOut, setFadeOut] = useState(s === 'audio-fade' ? 1.5 : 0);
  const [normalizePeak, setNormalizePeak] = useState(s === 'audio-normalize');
  const [outAudUrl, setOutAudUrl] = useState('');
  const [outAudBlob, setOutAudBlob] = useState<{ blob: Blob; name: string } | null>(null);
  const silenceJob = useRef<{ version: number; output: { blob: Blob; url: string } | null }>({ version: 0, output: null });
  const silenceFile = useRef<File | undefined>(undefined);
  const retireSilenceOutput = () => {
    const previous = silenceJob.current;
    const version = previous.version + 1;
    silenceJob.current = { version, output: null };
    if (previous.output) {
      URL.revokeObjectURL(previous.output.url);
      clearDownloadIfCurrent(previous.output.blob);
    }
    return version;
  };
  useEffect(() => {
    if (!isSilence) return;
    return () => { silenceFile.current = undefined; retireSilenceOutput(); };
  }, [isSilence]);
  const resetSilenceOutput = () => {
    const version = retireSilenceOutput();
    setOutAudUrl(''); setOutAudBlob(null); setStatus(''); setError('');
    return version;
  };
  const editAudioSetting = (update: () => void) => {
    if (isSilence) resetSilenceOutput();
    update();
  };
  // Batch-4 audio controls
  const [semitones, setSemitones] = useState(0);
  const [lufsTarget, setLufsTarget] = useState<-14 | -16 | -23>(-14);
  const [peakOnly, setPeakOnly] = useState(false);
  const [silenceThresholdDb, setSilenceThresholdDb] = useState(-40);
  const [silenceMinSec, setSilenceMinSec] = useState(0.5);
  const [outFormat, setOutFormat] = useState<'wav' | 'mp3'>('wav');
  const [fileInfo, setFileInfo] = useState<AudioFileInfo | null>(null);
  const [vizUrl, setVizUrl] = useState('');
  const [sweepEnd, setSweepEnd] = useState(1760);
  const [sweepDur, setSweepDur] = useState(5);

  // Real Video Trim / Mute / Speed / Rotate / Resize controls
  const [vidDur, setVidDur] = useState(0);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(10);
  const [vidSpeed, setVidSpeed] = useState(1.0);
  const [vidRotate, setVidRotate] = useState(0);
  const [vidScale, setVidScale] = useState(1.0);
  const [muteOut, setMuteOut] = useState(s === 'mute-video');
  const [outVidUrl, setOutVidUrl] = useState('');
  // Batch-4 video controls
  const [vidQuality, setVidQuality] = useState<'low' | 'medium' | 'high'>('high');
  // Video converter: target container + stream-copy vs re-encode.
  const [convFormat, setConvFormat] = useState<'mp4' | 'webm' | 'mov' | 'mkv' | 'avi'>('mp4');
  const [convReencode, setConvReencode] = useState(false);
  const [cropX, setCropX] = useState(0);
  const [cropY, setCropY] = useState(0);
  const [cropW, setCropW] = useState(1);
  const [cropH, setCropH] = useState(1);
  const [frameInterval, setFrameInterval] = useState(1);
  const [frameUrls, setFrameUrls] = useState<string[]>([]);

  // Caption / signature overlay (user order 2026-12-05): OFF by default.
  // webcam-photo, video-thumbnails/frames, audio-spectrogram/waveform only.
  const [caption, setCaption] = useState<CaptionState>(defaultCaption());
  const videoWrapRef = useRef<HTMLDivElement | null>(null);
  const [fpsEstimate, setFpsEstimate] = useState('');
  const [codecInfo, setCodecInfo] = useState('');
  const [mp4FailReason, setMp4FailReason] = useState('');
  const compressionRun = useRef<{ version: number; active: boolean; source: File | undefined; result?: { url: string; blob: Blob } }>({
    version: 0, active: false, source: undefined,
  });
  const retireCompressionResult = () => {
    const run = compressionRun.current;
    run.version++;
    if (run.result) {
      URL.revokeObjectURL(run.result.url);
      clearDownloadIfCurrent(run.result.blob);
      delete run.result;
    }
  };
  useEffect(() => {
    if (s === 'video-compress') return retireCompressionResult;
  }, [s]);
  const resetCompressionResult = () => {
    retireCompressionResult();
    setOutVidUrl(''); setStatus(''); setError(''); setMp4FailReason('');
  };
  const editVideoSetting = (update: () => void) => {
    if (s === 'video-compress') resetCompressionResult();
    update();
  };

  // Recorder state (real start/stop/download + webcam photo capture)
  const [recording, setRecording] = useState(false);
  const [recUrl, setRecUrl] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const recRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recChunksRef = useRef<Blob[]>([]);

  const oscRef = useRef<AudioNode | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Synthesizers (real metronome, noise, binaural beats, DTMF, tone, frequency sweep)
  if (['tone-generator', 'binaural-beats', 'dtmf-generator', 'frequency-sweep', 'metronome', 'noise-generator'].includes(s)) {
    const stopSynth = () => {
      if (timerRef.current) { window.clearInterval(timerRef.current); timerRef.current = null; }
      try { (oscRef.current as any)?.stop?.(); } catch {}
      try { ctxRef.current?.close(); } catch {}
      oscRef.current = null; ctxRef.current = null;
      setPlaying(false);
    };

    const updateSynthFrequency = (next: number) => {
      setFreq(next);
      const live = oscRef.current;
      // Only Tone is a live variable-frequency oscillator; leave schedules for other synths intact.
      if (s === 'tone-generator' && live && live instanceof OscillatorNode && live.context.state !== 'closed') {
        live.frequency.setValueAtTime(next, live.context.currentTime);
      }
    };

    const playDtmfKey = (key: string) => {
      const pair = DTMF_TABLE[key];
      if (!pair) return;
      const ctx = new AudioContext();
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
      o1.frequency.value = pair[0]; o2.frequency.value = pair[1];
      g.gain.value = 0.18;
      o1.connect(g); o2.connect(g); g.connect(ctx.destination);
      o1.start(); o2.start();
      o1.stop(ctx.currentTime + 0.22); o2.stop(ctx.currentTime + 0.22);
      setTimeout(() => ctx.close(), 300);
      setStatus(`Played DTMF "${key}" (${pair[0]} Hz + ${pair[1]} Hz)`);
    };

    const toggleSynth = () => {
      if (playing) { stopSynth(); return; }
      const ctx = new AudioContext();
      ctxRef.current = ctx;

      if (s === 'metronome') {
        const click = () => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.frequency.value = freq;
          g.gain.setValueAtTime(0.35, ctx.currentTime);
          g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);
          o.connect(g); g.connect(ctx.destination);
          o.start(); o.stop(ctx.currentTime + 0.05);
        };
        click();
        timerRef.current = window.setInterval(click, Math.max(200, Math.round(60000 / bpm)));
        setPlaying(true);
        return;
      }

      if (s === 'noise-generator') {
        const len = ctx.sampleRate * 2;
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0, lastOut = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          if (noiseType === 'white') d[i] = w * 0.25;
          else if (noiseType === 'pink') {
            b0 = 0.99765 * b0 + w * 0.099046;
            b1 = 0.96300 * b1 + w * 0.2965164;
            b2 = 0.57000 * b2 + w * 1.0526913;
            d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.08;
          } else {
            lastOut = (lastOut + 0.02 * w) / 1.02;
            d[i] = lastOut * 1.8;
          }
        }
        const src = ctx.createBufferSource();
        src.buffer = buf; src.loop = true;
        src.connect(ctx.destination);
        src.start();
        oscRef.current = src;
        setPlaying(true);
        return;
      }

      if (s === 'binaural-beats') {
        const oL = ctx.createOscillator(), oR = ctx.createOscillator();
        const pL = ctx.createStereoPanner(), pR = ctx.createStereoPanner();
        const g = ctx.createGain();
        oL.frequency.value = freq; oR.frequency.value = freq + beatHz;
        pL.pan.value = -1; pR.pan.value = 1; g.gain.value = 0.18;
        oL.connect(pL); pL.connect(g);
        oR.connect(pR); pR.connect(g);
        g.connect(ctx.destination);
        oL.start(); oR.start();
        oscRef.current = oL;
        setPlaying(true);
        return;
      }

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.frequency.value = freq;
      g.gain.value = 0.2;
      osc.connect(g); g.connect(ctx.destination);
      osc.start();
      // Frequency sweep: the old code ignored the UI and always ramped to
      // freq*4 over 5s. The sweep now goes from the Start slider to the End
      // slider over the chosen duration, then stops.
      if (s === 'frequency-sweep') {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, Math.min(20000, sweepEnd)), ctx.currentTime + sweepDur);
        timerRef.current = window.setTimeout(() => stopSynth(), sweepDur * 1000 + 200);
      }
      oscRef.current = osc;
      setPlaying(true);
    };

    if (s === 'dtmf-generator') {
      return (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-3 gap-2 max-w-xs">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => (
              <button key={k} type="button" onClick={() => playDtmfKey(k)} className="rounded-xl border border-neutral-300 dark:border-neutral-700 py-3 text-base font-bold hover:bg-indigo-50 dark:hover:bg-indigo-950/40">
                {k}
              </button>
            ))}
          </div>
          {status && <div className="text-emerald-600 dark:text-emerald-400">{status}</div>}
        </div>
      );
    }

    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          {s !== 'noise-generator' && (
            <label>Frequency ({freq} Hz)<input type="range" min={80} max={2000} value={freq} onChange={(e) => updateSynthFrequency(Number(e.currentTarget.value))} className="w-full" /></label>
          )}
          {s === 'binaural-beats' && (
            <label>Binaural Beat Offset ({beatHz} Hz — L: {freq} Hz / R: {freq + beatHz} Hz)<input type="range" min={1} max={40} value={beatHz} onChange={(e) => setBeatHz(Number(e.currentTarget.value))} className="w-full" /></label>
          )}
          {s === 'metronome' && (
            <label>Tempo ({bpm} BPM)<input type="range" min={40} max={220} value={bpm} onChange={(e) => setBpm(Number(e.currentTarget.value))} className="w-full" /></label>
          )}
          {s === 'frequency-sweep' && (
            <>
              <label>Start Frequency ({freq} Hz)<input type="range" min={20} max={4000} value={freq} onChange={(e) => setFreq(Number(e.currentTarget.value))} className="w-full" /></label>
              <label>End Frequency ({sweepEnd} Hz)<input type="range" min={20} max={8000} value={sweepEnd} onChange={(e) => setSweepEnd(Number(e.currentTarget.value))} className="w-full" /></label>
              <label>Sweep Duration ({sweepDur}s)<input type="range" min={1} max={30} value={sweepDur} onChange={(e) => setSweepDur(Number(e.currentTarget.value))} className="w-full" /></label>
            </>
          )}
          {s === 'noise-generator' && (
            <label className="space-y-1">Noise Color
              <select value={noiseType} onChange={(e) => setNoiseType(e.currentTarget.value as any)} className="input-field">
                <option value="white">White Noise</option>
                <option value="pink">Pink Noise</option>
                <option value="brown">Brown Noise</option>
              </select>
            </label>
          )}
        </div>
        <button type="button" className="btn-primary" onClick={toggleSynth}>{playing ? 'Stop Audio' : `Play ${tool.name}`}</button>
      </div>
    );
  }

  // Real Video Trim / Edit / Mute / Speed / Rotate / Resize / Frame Extractor
  if (s.includes('video') || s === 'gif-maker-media') {
    const onSelectVideo = (fl: File[]) => {
      if (s === 'video-compress') {
        resetCompressionResult();
        compressionRun.current.source = fl[0];
        setVidDur(0);
      }
      setFiles(fl); setError(''); setStatus(''); setOutVidUrl(''); setCodecInfo('');
      if (!fl[0]) return;
      // video-inspector: parse the real codec from the file header.
      if (s === 'video-inspector') {
        setCodecInfo('reading file header…');
        fl[0].slice(0, 1024 * 1024).arrayBuffer()
          .then((ab) => setCodecInfo(parseVideoCodec(ab) || 'codec not found in file header'))
          .catch(() => setCodecInfo('codec not readable'));
      }
      const u = URL.createObjectURL(fl[0]);
      const v = document.createElement('video');
      v.src = u; v.muted = true; v.preload = 'metadata';
      v.onloadedmetadata = () => {
        if (s === 'video-compress' && compressionRun.current.source !== fl[0]) {
          URL.revokeObjectURL(u);
          return;
        }
        const d = Math.max(0.5, Number(v.duration.toFixed(1)) || 10);
        setVidDur(d); setTrimStart(0); setTrimEnd(d);
        setStatus(`Loaded ${fl[0].name} (${v.videoWidth}×${v.videoHeight}, ${d}s, ${formatBytes(fl[0].size)})`);
        URL.revokeObjectURL(u);
        // FPS estimate for the inspector: count real frames for up to 2s.
        if (s === 'video-inspector' && 'requestVideoFrameCallback' in v) {
          let frames = 0;
          const t0 = performance.now();
          const tick = () => {
            frames++;
            if (performance.now() - t0 < 2000 && !v.ended) {
              (v as any).requestVideoFrameCallback(tick);
            } else {
              const secs = (performance.now() - t0) / 1000;
              setFpsEstimate(`${(frames / Math.max(0.1, secs)).toFixed(1)} fps (measured over ${secs.toFixed(1)}s)`);
              v.pause();
              v.currentTime = 0;
            }
          };
          v.play().then(() => (v as any).requestVideoFrameCallback(tick)).catch(() => setFpsEstimate('fps: could not measure (autoplay blocked)'));
        } else if (s === 'video-inspector') {
          setFpsEstimate('fps: not measurable in this browser');
        }
      };
      v.onerror = () => {
        if (s !== 'video-compress' || compressionRun.current.source === fl[0]) {
          setError('This file does not appear to be a playable video (MP4, WebM, MOV).');
        }
        URL.revokeObjectURL(u);
      };
    };

    const withVideoCompressJob = async (action: (job: CompressJob) => Promise<void>) => {
      const run = compressionRun.current;
      if (!files[0] || !vidDur || run.active) return;
      resetCompressionResult();
      run.active = true;
      const version = run.version;
      const current = () => run.version === version;
      const status = (message: string) => { if (current()) setStatus(message); };
      const publish = (blob: Blob, filename: string) => {
        if (!current()) return;
        const url = URL.createObjectURL(blob);
        run.result = { blob, url };
        setOutVidUrl(url);
        downloadBlob(blob, filename);
      };
      try {
        await beginJob();
        await action({ current, status, publish });
      } catch (reason) {
        if (current()) {
          setStatus('');
          const message = reason instanceof Error ? reason.message : 'Could not process this video.';
          setError(message + ' No file was downloaded.' + (muteOut ? '' : ' Choose Mute Audio Track only if you don’t need sound.'));
        }
      } finally {
        run.active = false;
        endJob();
      }
    };

    const openVerifiedInput = async (job: CompressJob) => {
      try {
        const { openVideoCompressInput } = await import('../lib/videoCompressAudio');
        return await openVideoCompressInput(files[0], job.status);
      } catch {
        throw new Error('Could not verify the source audio with the local media engine. Try again with the engine available or use a supported video.');
      }
    };

    const exportCompressedMp4 = async (input: VideoCompressInput | undefined, job: CompressJob): Promise<{ ok: boolean; reason?: string }> => {
      // Encode H.264 on the existing path. When sound is requested and present,
      // the local worker adds verified AAC without re-encoding the video.
      let u: string | undefined;
      let encoder: VideoEncoder | undefined;
      try {
        if (typeof VideoEncoder === 'undefined') return { ok: false, reason: 'no VideoEncoder in this browser' };
        if (!files[0]) return { ok: false, reason: 'no file' };
        const mod = await loadMp4Muxer();
        if (!mod) return { ok: false, reason: 'mp4-muxer library failed to load' };
        u = URL.createObjectURL(files[0]);
        const v = document.createElement('video');
        v.src = u; v.muted = true; v.playsInline = true;
        await new Promise<void>((res, rej) => { v.onloadedmetadata = () => res(); v.onerror = () => rej(new Error('Could not decode video file.')); });
        const vw = v.videoWidth || 640, vh = v.videoHeight || 360;
        const qScale = vidQuality === 'low' ? 0.6 : vidQuality === 'high' ? 1 : 0.8;
        const w = Math.max(160, Math.round(vw * vidScale * qScale));
        const h = Math.max(90, Math.round(vh * vidScale * qScale));
        const swap = vidRotate === 90 || vidRotate === 270;
        const ew = (swap ? h : w) + ((swap ? h : w) % 2);
        const eh = (swap ? w : h) + ((swap ? w : h) % 2);
        const dur = v.duration || vidDur || 10;
        const sourceBitrate = files[0].size > 0 && dur > 0 ? (files[0].size * 8) / dur : 2500000;
        const qualityFactor = vidQuality === 'low' ? 0.4 : vidQuality === 'high' ? 1.0 : 0.6;
        const targetBitrate = Math.max(24000, Math.min(Math.round(sourceBitrate * qualityFactor), Math.round(sourceBitrate * 0.95)));
        const baseCfg: any = { codec: 'avc1.42001f', width: ew, height: eh, bitrate: targetBitrate, framerate: 24 };
        let cfg: any = { ...baseCfg, bitrateMode: 'constant' };
        // NOTE: do NOT write this as `!(await …)?.supported` — the `!` binds
        // first, so the check is always falsy and configure() is then called
        // with an unsupported bitrateMode and throws. Assign first, negate after.
        const constSupported = (await (VideoEncoder as any).isConfigSupported(cfg))?.supported;
        if (!constSupported) {
          cfg = baseCfg;
          const plainSupported = (await (VideoEncoder as any).isConfigSupported(cfg))?.supported;
          if (!plainSupported) return { ok: false, reason: 'H.264 encoding is not supported in this browser' };
        }
        const startT = Math.max(0, Math.min(trimStart, dur - 0.1));
        const endT = Math.max(startT + 0.1, Math.min(trimEnd, dur));
        const target = new mod.ArrayBufferTarget();
        const muxer = new mod.Muxer({ target, video: { codec: 'avc', width: ew, height: eh }, fastStart: 'in-memory' });
        let chunksReceived = 0;
        let lastErr = '';
        encoder = new VideoEncoder({
          output: (chunk: any, meta: any) => {
            try { muxer.addVideoChunk(chunk, meta); chunksReceived++; }
            catch (e) { if (!lastErr) lastErr = `addVideoChunk: ${(e as Error).message || e}`; }
          },
          error: (e: any) => { if (!lastErr) lastErr = `encoder error: ${e?.message || e}`; },
        });
        encoder.configure(cfg);
        const c = document.createElement('canvas');
        c.width = ew; c.height = eh;
        const ctx = c.getContext('2d')!;
        // Deterministic seek-stepping, NOT real-time playback callbacks:
        // the rVFC/playback path silently produced zero chunks (exceptions
        // inside the frame callback never surfaced, and finalize then crashed
        // reading the codec config of a track with no samples). Seeking is
        // deterministic, needs no playback, and every step is guarded.
        let framesEncoded = 0;
        let lastTs = -1;
        const frameStep = Math.max(1 / 24, (endT - startT) / 600);
        for (let t = startT; t < endT; t += frameStep) {
          if (!job.current()) return { ok: false };
          v.currentTime = Math.min(t, dur - 0.05);
          await waitForCompressedFrame(v);
          // Some inputs (including WebM with Opus priming) seek to a small
          // positive timestamp at t=0. Start the new visual timeline at 0
          // without shifting subsequent frames relative to the audio trim.
          const ts = framesEncoded === 0 ? 0 : Math.max(0, Math.round((v.currentTime - startT) / vidSpeed * 1e6));
          if (ts <= lastTs && framesEncoded > 0) continue; // seek didn't move
          lastTs = ts;
          ctx.save();
          if (vidRotate) {
            ctx.translate(c.width / 2, c.height / 2);
            ctx.rotate((vidRotate * Math.PI) / 180);
            ctx.drawImage(v, -w / 2, -h / 2, w, h);
          } else {
            ctx.drawImage(v, 0, 0, ew, eh);
          }
          ctx.restore();
          try {
            // The frame MUST carry a duration: without it the encoder emits
            // chunks with an undefined duration and mp4-muxer rejects the
            // first chunk ("duration must be a non-negative real number").
            // (The gif-to-mp4 path passes duration too — that is why it works.)
            const frameDurUs = Math.max(1, Math.round(Math.min(frameStep, endT - t) / vidSpeed * 1e6));
            const vf = new VideoFrame(c, { timestamp: ts, duration: frameDurUs });
            try { encoder.encode(vf, { keyFrame: framesEncoded === 0 }); } finally { vf.close(); }
            framesEncoded++;
          } catch (e) { lastErr = `encode frame ${framesEncoded}: ${(e as Error).message || e}`; break; }
        }
        await encoder.flush();
        if (lastErr || chunksReceived === 0 || chunksReceived !== framesEncoded) {
          return { ok: false, reason: lastErr || 'The encoder did not produce all video frames' };
        }
        muxer.finalize();
        if (!job.current()) return { ok: false };
        const blob = input?.hasAudio
          ? await input.addAudio(target.buffer, { start: startT, end: endT, speed: vidSpeed, videoPackets: chunksReceived })
          : new Blob([target.buffer], { type: 'video/mp4' });
        job.publish(blob, `${stripExt(files[0].name)}_${s}.mp4`);
        const pct = Math.round((1 - blob.size / files[0].size) * 100);
        const change = pct >= 0 ? `${pct}% smaller` : `${-pct}% larger`;
        const advice = blob.size > files[0].size ? ' Try Low quality for a smaller file.' : '';
        const sound = muteOut ? ' Audio muted.' : input?.hasAudio ? ' Audio preserved.' : ' Source has no audio track.';
        job.status(`Exported ${((endT - startT) / vidSpeed).toFixed(1)}s video (${ew}×${eh}, ${formatBytes(blob.size)}). Input ${formatBytes(files[0].size)} → output ${formatBytes(blob.size)} (${change}, ${vidQuality} quality, ~${Math.round(targetBitrate / 1000)} kbps video from a ~${Math.round(sourceBitrate / 1000)} kbps source).${advice}${sound}`);
        return { ok: true };
      } catch (error) {
        return { ok: false, reason: error instanceof Error ? error.message : 'MP4 encoding failed' };
      } finally {
        if (encoder && encoder.state !== 'closed') encoder.close();
        if (u) URL.revokeObjectURL(u);
      }
    };

    const exportLosslessVideoCompress = () => withVideoCompressJob(async (job) => {
      if (!(trimEnd > trimStart)) throw new Error('The end time must come after the start time.');
      const { videoTrimContainer } = await import('../lib/videoCompressAudio');
      const format = videoTrimContainer(files[0].name);
      const input = await openVerifiedInput(job);
      try {
        if (!job.current()) return;
        const blob = await input.losslessTrim(trimStart, trimEnd, format);
        job.publish(blob, `${stripExt(files[0].name)}_trimmed.${format}`);
        job.status(`Lossless trim saved (${formatBytes(blob.size)}). Cut points can align to keyframes.` + (input.hasAudio ? ' Audio preserved.' : ' Source has no audio track.'));
      } finally {
        await input.close();
      }
    });

    const exportProcessedVideo = async (job?: CompressJob): Promise<void> => {
      if (!files[0]) return;
      if (s === 'video-compress' && !job) {
        return withVideoCompressJob(async (run) => {
          if (!(trimEnd > trimStart)) throw new Error('The end time must come after the start time.');
          const input = muteOut ? undefined : await openVerifiedInput(run);
          try {
            if (!run.current()) return;
            run.status('Compressing video locally…');
            const result = await exportCompressedMp4(input, run);
            if (result.ok || !run.current()) return;
            const reason = result.reason || 'MP4 encoding failed';
            // MediaRecorder used to continue after an audio failure. Only
            // use that fallback for an explicitly muted or verified video-only source.
            if (input?.hasAudio) throw new Error(reason + ' An MP4 with preserved audio could not be exported.');
            run.status('MP4 encoding unavailable. Trying a video-only WebM…');
            await exportProcessedVideo(run);
            if (run.current()) setMp4FailReason(reason);
          } finally {
            await input?.close();
          }
        });
      }
      if (!job) await beginJob();
      setError(''); setStatus('Trimming & encoding video locally in your browser...');
      let mediaUrl: string | undefined;
      let recordedStream: MediaStream | undefined;
      let recordedVideo: HTMLVideoElement | undefined;
      try {
        const u = mediaUrl = URL.createObjectURL(files[0]);
        const v = recordedVideo = document.createElement('video');
        v.src = u; v.muted = job ? true : muteOut; v.playsInline = true; v.playbackRate = vidSpeed;
        await new Promise<void>((res, rej) => { v.onloadedmetadata = () => res(); v.onerror = () => rej(new Error('Could not decode video file.')); });
        const startT = Math.max(0, Math.min(trimStart, v.duration - 0.1));
        const endT = Math.max(startT + 0.1, Math.min(trimEnd, v.duration));
        v.currentTime = startT;
        if (job) await waitForCompressedFrame(v);
        else await new Promise<void>((res) => { v.onseeked = () => res(); });
        if (job && !job.current()) return;

        const swap = vidRotate === 90 || vidRotate === 270;
        // video-compress downscales at lower qualities (see the bitrate note
        // above): Low 60% of frame size, Medium 80%, High full size.
        const qScale = s === 'video-compress' ? (vidQuality === 'low' ? 0.6 : vidQuality === 'high' ? 1 : 0.8) : 1;
        const w = Math.max(160, Math.round((v.videoWidth || 640) * vidScale * qScale));
        const h = Math.max(90, Math.round((v.videoHeight || 360) * vidScale * qScale));
        const c = document.createElement('canvas');
        // video-crop: the canvas is the crop region, not the full frame.
        const crop = s === 'video-crop';
        const cropWpx = crop ? Math.max(16, Math.round((v.videoWidth || 640) * cropW)) : w;
        const cropHpx = crop ? Math.max(16, Math.round((v.videoHeight || 360) * cropH)) : h;
        c.width = swap ? (crop ? cropHpx : h) : (crop ? cropWpx : w);
        c.height = swap ? (crop ? cropWpx : w) : (crop ? cropHpx : h);
        const ctx = c.getContext('2d')!;

        const stream = recordedStream = c.captureStream(25);
        if (!job && !muteOut && (v as any).captureStream) {
          try {
            const vs: MediaStream = (v as any).captureStream();
            vs.getAudioTracks().forEach((t) => stream.addTrack(t));
          } catch {}
        }
        const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
        // video-compress: bitrate derived from the SOURCE bitrate, not a fixed
        // rate — the old Math.max(250000, ...) floor was HIGHER than the source
        // bitrate of small files (~132 kbps), so the "compressor" encoded at
        // ~250 kbps and returned a LARGER file. Target below the source, with
        // a low floor, and downscale at lower qualities (VP9 at full res
        // cannot go below the source bitrate on small files).
        const sourceBitrate = files[0].size > 0 && vidDur > 0 ? (files[0].size * 8) / vidDur : 2500000;
        const qualityFactor = vidQuality === 'low' ? 0.4 : vidQuality === 'high' ? 1.0 : 0.6;
        const compressBitrate = Math.max(24000, Math.min(Math.round(sourceBitrate * qualityFactor), Math.round(sourceBitrate * 0.95)));
        const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: s === 'video-compress' ? compressBitrate : 2_500_000 });
        const chunks: Blob[] = [];
        rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        const done = new Promise<void>((res) => { rec.onstop = () => res(); });
        rec.start();
        await v.play();
        const draw = () => {
          if (v.paused || v.ended || v.currentTime >= endT || (job && !job.current())) { v.pause(); if (rec.state !== 'inactive') rec.stop(); return; }
          ctx.save();
          ctx.clearRect(0, 0, c.width, c.height);
          if (crop) {
            const sx = Math.round((v.videoWidth || 640) * cropX);
            const sy = Math.round((v.videoHeight || 360) * cropY);
            ctx.drawImage(v, sx, sy, cropWpx, cropHpx, 0, 0, c.width, c.height);
          } else {
            ctx.translate(c.width / 2, c.height / 2);
            ctx.rotate((vidRotate * Math.PI) / 180);
            ctx.drawImage(v, -w / 2, -h / 2, w, h);
          }
          ctx.restore();
          requestAnimationFrame(draw);
        };
        draw();
        await done;
        const blob = new Blob(chunks, { type: 'video/webm' });
        if (!blob.size && job) throw new Error('The browser returned an empty video.');
        const filename = `${stripExt(files[0].name)}_${s}.webm`;
        if (job) job.publish(blob, filename);
        else {
          setOutVidUrl(URL.createObjectURL(blob));
          downloadBlob(blob, filename);
        }
        const outDur = (endT - startT) / (job || s === 'video-speed' ? vidSpeed : 1);
        const sizeNote = s === 'video-compress'
          ? (() => {
              // The old note printed the raw signed percent with the word
              // "smaller" unconditionally, so a LARGER output was reported
              // as "-61% smaller". Say what actually happened.
              const pct = Math.round((1 - blob.size / files[0].size) * 100);
              const change = pct >= 0 ? `${pct}% smaller` : `${-pct}% larger`;
              const advice = blob.size > files[0].size ? ' Try Low quality for a smaller file.' : '';
              return ` Input ${formatBytes(files[0].size)} → output ${formatBytes(blob.size)} (${change}, ${vidQuality} quality, ~${Math.round(compressBitrate / 1000)} kbps from a ~${Math.round(sourceBitrate / 1000)} kbps source).${advice}`;
            })()
          : '';
        const message = `Exported ${outDur.toFixed(1)}s video (${c.width}×${c.height}, ${formatBytes(blob.size)}).${sizeNote}`;
        if (job) job.status(message + (muteOut ? ' Audio muted.' : ' Source has no audio track.'));
        else setStatus(message);
      } catch (e) {
        if (job) throw e;
        setError((e as Error).message || 'Could not process video in this browser.');
      } finally {
        if (job) {
          recordedVideo?.pause();
          recordedStream?.getTracks().forEach((track) => track.stop());
        }
        if (mediaUrl) URL.revokeObjectURL(mediaUrl);
        if (!job) endJob();
      }
    };

    // Video converter — real format conversion via the on-device ffmpeg
    // engine. Default path is an instant stream-copy repack (no re-encode,
    // no quality loss) when the source codecs fit the target container;
    // otherwise it re-encodes at the chosen quality. The old tool had no
    // format choice at all and always exported .webm.
    const convertVideo = async () => {
      if (!files[0]) return;
      await beginJob(); setError(''); setStatus('Loading on-device media engine…');
      const target = CONV_TARGETS[convFormat];
      const inExt = files[0].name.slice(files[0].name.lastIndexOf('.')) || '.mp4';
      const inN = 'conv_in_' + Date.now() + inExt;
      const outN = `conv_out_${Date.now()}.${target.ext}`;
      try {
        const ff = await getLazyFFmpeg(setStatus);
        await ff.writeFile(inN, new Uint8Array(await files[0].arrayBuffer()));
        const useTrim = trimStart > 0.05 || trimEnd < vidDur - 0.05;
        let copied = false;
        if (!convReencode) {
          setStatus(`Trying instant stream-copy to ${target.ext.toUpperCase()}…`);
          try {
            const args: string[] = [];
            if (useTrim) args.push('-ss', String(trimStart), '-to', String(trimEnd));
            args.push('-i', inN, '-c', 'copy');
            if (muteOut) args.push('-an');
            args.push('-y', outN);
            const code = await ff.exec(args);
            if (code !== 0) throw new Error(`ffmpeg exited ${code}`);
            copied = true;
          } catch {
            setStatus('Stream-copy did not fit — re-encoding instead…');
          }
        }
        if (!copied) {
          const crf = vidQuality === 'low' ? '30' : vidQuality === 'high' ? '18' : '24';
          const args: string[] = ['-i', inN];
          if (useTrim) args.push('-ss', String(trimStart), '-to', String(trimEnd));
          if (convFormat === 'webm') {
            args.push('-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', crf, '-c:a', 'libopus', '-b:a', '256k');
          } else if (convFormat === 'avi') {
            args.push('-c:v', 'mpeg4', '-q:v', vidQuality === 'low' ? '6' : vidQuality === 'high' ? '2' : '4', '-c:a', 'libmp3lame', '-b:a', '256k');
          } else {
            args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', crf, '-c:a', 'aac', '-b:a', '256k');
            if (convFormat === 'mp4' || convFormat === 'mov') args.push('-movflags', '+faststart');
          }
          if (muteOut) args.push('-an');
          args.push('-y', outN);
          setStatus(`Re-encoding to ${target.ext.toUpperCase()} (${target.label}, ${vidQuality} quality)…`);
          const code = await ff.exec(args);
          if (code !== 0) throw new Error(`ffmpeg exited ${code} — the ${target.ext.toUpperCase()} encoder may not be available in this build.`);
        }
        const data = await ff.readFile(outN);
        const blob = new Blob([data], { type: target.mime });
        setOutVidUrl(URL.createObjectURL(blob));
        downloadBlob(blob, `${stripExt(files[0].name)}_converted.${target.ext}`);
        setStatus(`Converted to ${target.ext.toUpperCase()} (${formatBytes(blob.size)}) — ${copied ? 'instant stream-copy, no quality loss' : 're-encoded'}.`);
        try { await ff.deleteFile(inN); await ff.deleteFile(outN); } catch {}
      } catch (e) {
        setError(`Conversion failed: ${(e as Error).message || e}. Try “Always re-encode” on, or a different target format.`);
      } finally { endJob(); }
    };

    const captureFrame = async () => {
      if (!files[0]) return;
      try {
        const url = URL.createObjectURL(files[0]);
        const v = document.createElement('video');
        v.src = url; v.muted = true; v.preload = 'metadata';
        await new Promise<void>((res, rej) => { v.onloadeddata = () => res(); v.onerror = () => rej(new Error('Invalid video file.')); });
        v.currentTime = Math.min(trimStart || v.duration / 2, v.duration);
        await new Promise<void>((res) => { v.onseeked = () => res(); });
        const c = document.createElement('canvas'); c.width = v.videoWidth || 640; c.height = v.videoHeight || 360;
        c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
        setThumbUrl(c.toDataURL('image/png'));
        setStatus(`Captured frame at ${v.currentTime.toFixed(1)}s (${v.videoWidth}×${v.videoHeight}).`);
        URL.revokeObjectURL(url);
      } catch (e) { setError((e as Error).message); }
    };

    const captureFrames = async () => {
      if (!files[0]) return;
      // The old tool captured exactly one frame. This captures one frame per
      // interval across the whole video and offers them as a grid + ZIP.
      await beginJob(); setError(''); setFrameUrls([]);
      try {
        const url = URL.createObjectURL(files[0]);
        const v = document.createElement('video');
        v.src = url; v.muted = true; v.preload = 'metadata';
        await new Promise<void>((res, rej) => { v.onloadeddata = () => res(); v.onerror = () => rej(new Error('Invalid video file.')); });
        const times: number[] = [];
        for (let t = 0; t < v.duration; t += Math.max(0.25, frameInterval)) times.push(t);
        if (!times.length) times.push(0);
        const urls: string[] = [];
        const c = document.createElement('canvas');
        c.width = v.videoWidth || 640; c.height = v.videoHeight || 360;
        const ctx = c.getContext('2d')!;
        for (const t of times.slice(0, 60)) {
          v.currentTime = Math.min(t, v.duration - 0.05);
          await new Promise<void>((res) => { v.onseeked = () => res(); });
          ctx.drawImage(v, 0, 0, c.width, c.height);
          // Burn the caption/signature into each captured frame (also lands in the ZIP).
          await preloadCaptionDrawing(caption);
          drawCaptionOnCanvas(ctx, caption, c.width, c.height);
          urls.push(c.toDataURL('image/png'));
        }
        setFrameUrls(urls);
        setStatus(`Captured ${urls.length} frame(s) at ${frameInterval}s intervals from a ${v.duration.toFixed(1)}s video.`);
        URL.revokeObjectURL(url);
      } catch (e) { setError((e as Error).message); }
      endJob();
    };

    const downloadFramesZip = async () => {
      if (!frameUrls.length) return;
      const zip = new JSZip();
      for (let i = 0; i < frameUrls.length; i++) {
        const raw = Uint8Array.from(atob(frameUrls[i].split(',')[1]), (ch) => ch.charCodeAt(0));
        zip.file(`frame_${String(i + 1).padStart(3, '0')}.png`, raw);
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(blob, `${stripExt(files[0]?.name || 'video')}_frames.zip`);
      setStatus(`Downloaded ${frameUrls.length} frames as ZIP (${formatBytes(blob.size)}).`);
    };

    return (
      <div className="space-y-4 text-xs">
        <DropZone accept="video/*" files={files} onFiles={onSelectVideo} label="Drop a video file (MP4, WebM, MOV)" />
        {(s === 'video-inspector') && files[0] && (
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
            <div className="font-semibold mb-2">Video metadata</div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
              <dt className="opacity-60">File</dt><dd className="font-mono break-all">{files[0].name}</dd>
              <dt className="opacity-60">Size</dt><dd className="font-mono">{formatBytes(files[0].size)}</dd>
              <dt className="opacity-60">Duration</dt><dd className="font-mono">{vidDur.toFixed(2)}s</dd>
              <dt className="opacity-60">Average bitrate</dt><dd className="font-mono">{vidDur > 0 ? `${Math.round((files[0].size * 8) / vidDur / 1000)} kbps` : '—'}</dd>
              <dt className="opacity-60">Frame rate</dt><dd className="font-mono">{fpsEstimate || 'measuring...'}</dd>
              <dt className="opacity-60">Codec / container</dt><dd className="font-mono">{codecInfo || 'reading file header…'}</dd>
            </dl>
          </div>
        )}
        {(s === 'video-frames' || s === 'video-thumbnails') && files[0] && (
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 bg-neutral-50 dark:bg-neutral-900/50 space-y-3">
            <label>Frame interval ({frameInterval}s)
              <input type="range" min={0.25} max={5} step={0.25} value={frameInterval} onChange={(e) => setFrameInterval(Number(e.currentTarget.value))} className="w-full" />
            </label>
            <CaptionControls caption={caption} onChange={setCaption} />
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} className="btn-primary" onClick={captureFrames}>{busy ? 'Capturing...' : `Capture Frames (every ${frameInterval}s)`}</button>
              {frameUrls.length > 0 && <button type="button" className="btn-secondary" onClick={downloadFramesZip}>Download All as ZIP ({frameUrls.length} PNGs)</button>}
            </div>
            {busy && <LoadingState status={status || 'Capturing frames…'} variant="image" />}
            {frameUrls.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {frameUrls.map((u, i) => (
                  <a key={i} href={u} download={`frame_${String(i + 1).padStart(3, '0')}.png`} title={`Frame ${i + 1} — click to download`}>
                    <img src={u} alt={`Frame ${i + 1}`} className="rounded-lg border w-full" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
        {files[0] && s === 'video-converter' && (
          <div className="grid gap-3 sm:grid-cols-4 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 bg-neutral-50 dark:bg-neutral-900/50">
            <label>Start Time (s): <strong>{trimStart.toFixed(1)}s</strong>
              <input type="range" min={0} max={Math.max(0.5, vidDur - 0.1)} step={0.1} value={trimStart} onChange={(e) => setTrimStart(Number(e.currentTarget.value))} className="w-full" />
            </label>
            <label>End Time (s): <strong>{trimEnd.toFixed(1)}s</strong>
              <input type="range" min={0.1} max={Math.max(0.5, vidDur)} step={0.1} value={trimEnd} onChange={(e) => setTrimEnd(Number(e.currentTarget.value))} className="w-full" />
            </label>
            <label>Convert to:
              <select value={convFormat} onChange={(e) => setConvFormat(e.target.value as typeof convFormat)} className="input-field mt-1">
                {(Object.keys(CONV_TARGETS) as Array<keyof typeof CONV_TARGETS>).map((k) => (
                  <option key={k} value={k}>{CONV_TARGETS[k].label}</option>
                ))}
              </select>
            </label>
            <label>Quality:
              <select value={vidQuality} onChange={(e) => setVidQuality(e.target.value as any)} className="input-field mt-1">
                <option value="low">Low (smaller file)</option>
                <option value="medium">Medium</option>
                <option value="high">High (larger file)</option>
              </select>
            </label>
            <div className="sm:col-span-4 flex flex-wrap gap-4 items-center pt-1">
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={convReencode} onChange={(e) => setConvReencode(e.target.checked)} /> Always re-encode (off = instant stream-copy when the codecs fit)</label>
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={muteOut} onChange={(e) => setMuteOut(e.target.checked)} /> Remove audio track</label>
            </div>
            <div className="sm:col-span-4 text-neutral-500">Stream-copy is instant and lossless when the source codecs fit the target (e.g. H.264/AAC → MP4/MOV/MKV). When they don&apos;t fit — or when “Always re-encode” is on — the video is re-encoded at the chosen quality. Speed, scale and rotation are not applied by the converter; use Trim / Speed / Resize for those.</div>
          </div>
        )}
        {files[0] && s !== 'video-converter' && (
          <div className="grid gap-3 sm:grid-cols-4 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 bg-neutral-50 dark:bg-neutral-900/50">
            <label>Start Time (s): <strong>{trimStart.toFixed(1)}s</strong>
              <input type="range" min={0} max={Math.max(0.5, vidDur - 0.1)} step={0.1} value={trimStart} onChange={(e) => editVideoSetting(() => setTrimStart(Number(e.currentTarget.value)))} className="w-full" />
            </label>
            <label>End Time (s): <strong>{trimEnd.toFixed(1)}s</strong>
              <input type="range" min={0.1} max={Math.max(0.5, vidDur)} step={0.1} value={trimEnd} onChange={(e) => editVideoSetting(() => setTrimEnd(Number(e.currentTarget.value)))} className="w-full" />
            </label>
            <label>Speed: <strong>{vidSpeed}×</strong>
              <input type="range" min={0.5} max={2} step={0.25} value={vidSpeed} onChange={(e) => editVideoSetting(() => setVidSpeed(Number(e.currentTarget.value)))} className="w-full" />
            </label>
            <label>Scale: <strong>{Math.round(vidScale * 100)}%</strong>
              <input type="range" min={0.25} max={1} step={0.25} value={vidScale} onChange={(e) => editVideoSetting(() => setVidScale(Number(e.currentTarget.value)))} className="w-full" />
            </label>
            <div className="sm:col-span-4 flex flex-wrap gap-4 items-center pt-1">
              <label className="flex items-center gap-1.5">Rotate:
                <select value={vidRotate} onChange={(e) => editVideoSetting(() => setVidRotate(Number(e.currentTarget.value)))} className="input-field py-1">
                  <option value={0}>0°</option><option value={90}>90°</option><option value={180}>180°</option><option value={270}>270°</option>
                </select>
              </label>
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={muteOut} onChange={(e) => editVideoSetting(() => setMuteOut(e.target.checked))} /> Mute Audio Track</label>
              {s === 'video-compress' && (
                <label className="flex items-center gap-1.5">Quality:
                  <select value={vidQuality} onChange={(e) => editVideoSetting(() => setVidQuality(e.currentTarget.value as any))} className="input-field py-1">
                    <option value="low">Low (~40% of source bitrate)</option>
                    <option value="medium">Medium (~60%)</option>
                    <option value="high">High (~80%)</option>
                  </select>
                </label>
              )}
            </div>
            {s === 'video-crop' && (
              <div className="sm:col-span-4 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 space-y-2">
                <div className="font-semibold">Crop region (percent of frame)</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <label>Left ({Math.round(cropX * 100)}%)<input type="range" min={0} max={0.8} step={0.05} value={cropX} onChange={(e) => setCropX(Math.min(Number(e.currentTarget.value), 1 - cropW))} className="w-full" /></label>
                  <label>Top ({Math.round(cropY * 100)}%)<input type="range" min={0} max={0.8} step={0.05} value={cropY} onChange={(e) => setCropY(Math.min(Number(e.currentTarget.value), 1 - cropH))} className="w-full" /></label>
                  <label>Width ({Math.round(cropW * 100)}%)<input type="range" min={0.1} max={1} step={0.05} value={cropW} onChange={(e) => setCropW(Math.min(Number(e.currentTarget.value), 1 - cropX))} className="w-full" /></label>
                  <label>Height ({Math.round(cropH * 100)}%)<input type="range" min={0.1} max={1} step={0.05} value={cropH} onChange={(e) => setCropH(Math.min(Number(e.currentTarget.value), 1 - cropY))} className="w-full" /></label>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-secondary" onClick={() => { setCropX(0); setCropY(0); setCropW(1); setCropH(1); }}>Full frame</button>
                  <button type="button" className="btn-secondary" onClick={() => { setCropX(0.25); setCropY(0); setCropW(0.5); setCropH(1); }}>Center vertical half</button>
                  <button type="button" className="btn-secondary" onClick={() => { setCropX(0.125); setCropY(0.2); setCropW(0.75); setCropH(0.6); }}>Center 16:9-ish</button>
                  <button type="button" className="btn-secondary" onClick={() => { setCropX(0.2); setCropY(0.1); setCropW(0.6); setCropH(0.8); }}>Center 4:3-ish</button>
                </div>
              </div>
            )}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {vidRotate === 0 && vidScale === 1 && vidSpeed === 1 && !muteOut && (
            <button type="button" disabled={!files[0] || busy || (s === 'video-compress' && !vidDur)} className="btn-primary" onClick={async () => {
              if (!files[0]) return;
              if (s === 'video-compress') return exportLosslessVideoCompress();
              await beginJob(); setError('');
              try {
                const ff = await getLazyFFmpeg(setStatus);
                const ext = files[0].name.slice(files[0].name.lastIndexOf('.')) || '.mp4';
                const inN = 'in_' + Date.now() + ext, outN = 'trim_' + Date.now() + ext;
                await ff.writeFile(inN, new Uint8Array(await files[0].arrayBuffer()));
                setStatus('Running instant lossless stream-copy trim...');
                await ff.exec(['-ss', String(trimStart), '-to', String(trimEnd), '-i', inN, '-c', 'copy', outN]);
                const data = await ff.readFile(outN);
                const blob = new Blob([data], { type: files[0].type || 'video/mp4' });
                setOutVidUrl(URL.createObjectURL(blob));
                downloadBlob(blob, `${stripExt(files[0].name)}_trimmed${ext}`);
                setStatus(`Instant lossless trim complete (${(trimEnd - trimStart).toFixed(1)}s, ${formatBytes(blob.size)})!`);
                try { await ff.deleteFile(inN); await ff.deleteFile(outN); } catch {}
              } catch {
                setStatus('Falling back to hardware re-encode trim...');
                await exportProcessedVideo();
              }
              endJob();
            }}>⚡ Instant Lossless Trim (No Re-encode)</button>
          )}
          {s === 'video-converter' ? (
            <button type="button" disabled={!files[0] || busy} className="btn-primary" onClick={convertVideo}>
              {busy ? 'Converting Video...' : `Convert to ${CONV_TARGETS[convFormat].ext.toUpperCase()}`}
            </button>
          ) : (
            <button type="button" disabled={!files[0] || busy || (s === 'video-compress' && !vidDur)} className="btn-secondary" onClick={() => exportProcessedVideo()}>
              {busy ? 'Encoding Video...' : s === 'video-trim' ? 'Trim & Export Video (.webm)' : s === 'video-compress' ? `Export ${tool.name}` : `Export ${tool.name} (.webm)`}
            </button>
          )}
          <button type="button" disabled={!files[0] || busy} className="btn-secondary" onClick={captureFrame}>Capture Frame PNG</button>
          {thumbUrl && <button type="button" className="btn-secondary" onClick={() => { const a = document.createElement('a'); a.href = thumbUrl; a.download = 'video_frame.png'; a.click(); }}>Download Frame</button>}
        </div>
        {busy && <LoadingState status={status || 'Encoding video…'} variant="image" />}
        {status && <div className="text-emerald-600 dark:text-emerald-400">{status}</div>}
        {s === 'video-compress' && mp4FailReason && <div className="text-xs opacity-60">MP4 hardware encoder unavailable: {mp4FailReason} — used the browser re-encoder instead.</div>}
        {error && <div className="text-red-600 dark:text-red-400">{error}</div>}
        {outVidUrl && <video controls src={outVidUrl} className="max-h-72 rounded-xl border" />}
        {thumbUrl && <img src={thumbUrl} alt="Video frame" className="max-h-72 rounded-xl border" />}
      </div>
    );
  }

  // Real Webcam / Voice / Screen Recorder (with Start, Stop, Playback, Download & Photo Capture)
  if (s.includes('recorder') || s === 'webcam-photo') {
    const startCapture = async () => {
      setError(''); setRecUrl(''); setPhotoUrl('');
      try {
        const stream = s === 'screen-recorder'
          ? await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
          : await navigator.mediaDevices.getUserMedia({ video: s !== 'voice-recorder', audio: s !== 'webcam-photo' });
        streamRef.current = stream;
        if (videoRef.current && s !== 'voice-recorder') {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        if (s !== 'webcam-photo') {
          const mime = s === 'voice-recorder'
            ? (MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '')
            : (MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm');
          const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
          recChunksRef.current = [];
          rec.ondataavailable = (e) => { if (e.data.size > 0) recChunksRef.current.push(e.data); };
          rec.onstop = () => {
            const type = s === 'voice-recorder' ? 'audio/webm' : 'video/webm';
            const blob = new Blob(recChunksRef.current, { type });
            const u = URL.createObjectURL(blob);
            setRecUrl(u);
            downloadBlob(blob, `${s}_${Date.now()}.webm`);
            setStatus(`Recording saved (${formatBytes(blob.size)}).`);
            stream.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
            setRecording(false);
          };
          rec.start();
          recRef.current = rec;
          setRecording(true);
          setStatus('Recording locally in your browser...');
        } else {
          setRecording(true);
          setStatus('Camera preview active — click Capture Photo.');
        }
      } catch {
        setError('Camera, microphone, or screen permission was denied or unavailable in this browser.');
      }
    };

    const stopCapture = () => {
      if (recRef.current && recRef.current.state !== 'inactive') {
        recRef.current.stop();
      } else {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setRecording(false);
        setStatus('Camera stopped.');
      }
    };

    const snapPhoto = () => {
      if (!videoRef.current) return;
      const v = videoRef.current;
      const c = document.createElement('canvas');
      c.width = v.videoWidth || 1280; c.height = v.videoHeight || 720;
      c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
      c.toBlob(async (blob) => {
        if (!blob) return;
        // Burn the caption/signature into the captured photo.
        const out = await burnCaptionIntoBlob(blob, caption);
        const u = URL.createObjectURL(out);
        setPhotoUrl(u);
        downloadBlob(out, `webcam_photo_${Date.now()}.png`);
        setStatus(`Captured photo (${c.width}×${c.height}, ${formatBytes(out.size)}).`);
      }, 'image/png');
    };

    return (
      <div className="space-y-4 text-xs">
        <p className="text-neutral-600 dark:text-neutral-400">Captures and encodes locally in your browser — nothing is ever uploaded.</p>
        <div className="flex flex-wrap gap-2">
          {!recording ? (
            <button type="button" className="btn-primary" onClick={startCapture}>Start {tool.name}</button>
          ) : (
            <>
              {s === 'webcam-photo' && <button type="button" className="btn-primary" onClick={snapPhoto}>Capture Photo PNG</button>}
              <button type="button" className="btn-secondary" onClick={stopCapture}>{s === 'webcam-photo' ? 'Stop Camera' : 'Stop & Save Recording'}</button>
            </>
          )}
        </div>
        {s === 'webcam-photo' && <CaptionControls caption={caption} onChange={setCaption} />}
        {s !== 'voice-recorder' && (
          <div ref={videoWrapRef} className="relative w-full max-w-lg">
            <video ref={videoRef} className="w-full max-w-lg rounded-xl border" playsInline muted />
            {s === 'webcam-photo' && recording && <CaptionDragChip caption={caption} onChange={setCaption} containerRef={videoWrapRef} />}
          </div>
        )}
        {recUrl && (s === 'voice-recorder' ? <audio controls src={recUrl} className="w-full max-w-md" /> : <video controls src={recUrl} className="w-full max-w-lg rounded-xl border" />)}
        {photoUrl && <img src={photoUrl} alt="Captured webcam photo" className="max-h-72 rounded-xl border" />}
        {status && <div className="text-emerald-600 dark:text-emerald-400">{status}</div>}
        {error && <div className="text-red-600 dark:text-red-400">{error}</div>}
      </div>
    );
  }

  // Real Audio Processing (Trim, Speed, Gain, Peak Normalize, Fade In/Out, True Stereo→Mono Mix, Reverse)
  const onSelectAudio = async (fl: File[]) => {
    if (isSilence) {
      silenceFile.current = fl[0];
      retireSilenceOutput();
    }
    const stillCurrent = () => !isSilence || silenceFile.current === fl[0];
    setFiles(fl); setError(''); setStatus(''); setOutAudUrl(''); setOutAudBlob(null); setFileInfo(null); setVizUrl('');
    if (!fl[0]) return;
    try {
      const ctx = new AudioContext();
      const buf = await ctx.decodeAudioData(await fl[0].arrayBuffer());
      if (!stillCurrent()) { await ctx.close(); return; }
      const d = Number(buf.duration.toFixed(2));
      setAudDur(d); setAudStart(0); setAudEnd(d);
      // True file info from the header, not the AudioContext rate (the old
      // inspector reported the device rate, e.g. 48000 Hz, for every file).
      const info = await getAudioFileInfo(fl[0], buf);
      if (!stillCurrent()) { await ctx.close(); return; }
      setFileInfo(info);
      const names = fl.map((f) => f.name).join(', ');
      setStatus(`Loaded ${s === 'audio-joiner' ? `${fl.length} file(s): ${names}` : `${fl[0].name} (${d}s, ${buf.sampleRate} Hz, ${buf.numberOfChannels} ch)`}`);
      await ctx.close();
    } catch {
      if (stillCurrent()) setError('This file does not appear to be a valid audio file (MP3, WAV, OGG, M4A).');
    }
  };

  const processAudio = async () => {
    if (!files[0]) return;
    const silenceVersion = isSilence ? resetSilenceOutput() : null;
    const currentJob = () => silenceVersion === null || silenceJob.current.version === silenceVersion;
    await beginJob();
    if (!currentJob()) { endJob(); return; }
    setError(''); setStatus('Processing audio locally...');
    try {
      const ctx = new AudioContext();
      // audio-joiner: the old tool took ONE file and "joined" nothing.
      // Decode every selected file and concatenate them in order.
      const bufs: AudioBuffer[] = [];
      for (const f of files) {
        const bytes = await f.arrayBuffer();
        if (!currentJob()) { await ctx.close().catch(() => {}); endJob(); return; }
        bufs.push(await ctx.decodeAudioData(bytes));
        if (!currentJob()) { await ctx.close().catch(() => {}); endJob(); return; }
      }
      const buf = bufs[0];
      const sr = buf.sampleRate;
      const stopWithoutExport = async (message: string) => {
        setStatus(''); setError(message);
        await ctx.close().catch(() => {});
        endJob();
      };
      const joinChannels = s === 'audio-joiner'
        ? bufs.reduce((max, b) => Math.max(max, b.numberOfChannels), 0)
        : null;
      if (joinChannels !== null && joinChannels > 2 && bufs.some(b => b.numberOfChannels !== joinChannels)) {
        await stopWithoutExport('These recordings have different multichannel layouts. Use recordings with the same channel count. No WAV was exported.');
        return;
      }
      const outCh = joinChannels ?? (s === 'stereo-to-mono' ? 1 : buf.numberOfChannels);

      // Slice (trim) each channel, or the whole join for the joiner.
      let sliced: Float32Array[];
      if (s === 'audio-joiner') {
        const total = bufs.reduce((a, b) => a + b.length, 0);
        sliced = Array.from({ length: outCh }, (_, ch) => {
          const dst = new Float32Array(total);
          let off = 0;
          for (const b of bufs) {
            // Keep stereo intact regardless of file order. A mono source goes
            // to both sides of a stereo join instead of forcing a downmix.
            dst.set(b.getChannelData(b.numberOfChannels === 1 ? 0 : ch), off);
            off += b.length;
          }
          return dst;
        });
      } else {
        const startSample = Math.max(0, Math.floor(audStart * sr));
        const endSample = Math.min(buf.length, Math.max(startSample + 1, Math.floor((audEnd || buf.duration) * sr)));
        const sliceLen = endSample - startSample;
        sliced = Array.from({ length: outCh }, (_, ch) => {
          const dst = new Float32Array(sliceLen);
          const src0 = buf.getChannelData(ch);
          const src1 = s === 'stereo-to-mono' && buf.numberOfChannels > 1 ? buf.getChannelData(1) : null;
          for (let i = 0; i < sliceLen; i++) {
            const srcIdx = s === 'reverse-audio' ? endSample - 1 - i : startSample + i;
            dst[i] = src1 ? (src0[srcIdx] + src1[srcIdx]) * 0.5 : src0[srcIdx];
          }
          return dst;
        });
      }

      // Per-tool DSP. audio-speed resamples (pitch shifts, like a tape);
      // audio-tempo is pitch-preserving (phase vocoder); audio-pitch shifts
      // pitch with duration preserved (vocoder stretch + resample).
      let processed = sliced;
      if (s === 'audio-pitch') {
        processed = sliced.map((d) => pitchShift(d, semitones));
      } else if (s === 'audio-tempo') {
        processed = sliced.map((d) => tempoStretch(d, audSpeed));
      } else if (s !== 'audio-joiner') {
        const outLen = Math.max(1, Math.floor(sliced[0].length / audSpeed));
        processed = sliced.map((d) => {
          const dst = new Float32Array(outLen);
          for (let i = 0; i < outLen; i++) dst[i] = d[Math.min(d.length - 1, Math.floor(i * audSpeed))];
          return dst;
        });
      }

      if (s === 'remove-silence') {
        const thresholdPower = Math.pow(10, silenceThresholdDb / 10);
        const windowFrames = Math.max(1, Math.floor(sr * 0.01));
        const minimumFrames = Math.max(1, Math.ceil(silenceMinSec * sr));
        const length = processed[0].length;
        const removed: [number, number][] = [];
        let quietStart = -1;
        let kept = length;
        const closeQuietRun = (end: number) => {
          if (quietStart >= 0 && end - quietStart >= minimumFrames) {
            removed.push([quietStart, end]);
            kept -= end - quietStart;
          }
          quietStart = -1;
        };
        for (let start = 0; start < length; start += windowFrames) {
          const end = Math.min(length, start + windowFrames);
          // Compare energy in each channel, not a mixed waveform. Either
          // stereo side (or opposite-phase audio) can contain real sound.
          const allQuiet = processed.every(channel => {
            let energy = 0;
            for (let i = start; i < end; i++) energy += channel[i] * channel[i];
            return energy / (end - start) < thresholdPower;
          });
          if (allQuiet) {
            if (quietStart < 0) quietStart = start;
          } else {
            closeQuietRun(start);
          }
        }
        closeQuietRun(length);
        if (!kept) {
          await stopWithoutExport('No audio remains at these silence settings. Lower the threshold or increase the minimum pause. No WAV was exported.');
          return;
        }
        if (removed.length) {
          processed = processed.map(channel => {
            const dst = new Float32Array(kept);
            let from = 0, to = 0;
            for (const [start, end] of removed) {
              dst.set(channel.subarray(from, start), to);
              to += start - from;
              from = end;
            }
            dst.set(channel.subarray(from), to);
            return dst;
          });
        }
      }

      const outLen = processed[0].length;
      const outBuf = ctx.createBuffer(outCh, outLen, sr);
      const fadeInSamples = Math.floor(fadeIn * sr);
      const fadeOutSamples = Math.floor(fadeOut * sr);
      let peak = 0;
      const tempChannels: Float32Array[] = [];
      for (let ch = 0; ch < outCh; ch++) {
        const dst = new Float32Array(outLen);
        const src = processed[ch];
        for (let i = 0; i < outLen; i++) {
          let v = src[i];
          if (fadeInSamples > 0 && i < fadeInSamples) v *= i / fadeInSamples;
          if (fadeOutSamples > 0 && i >= outLen - fadeOutSamples) v *= (outLen - i) / fadeOutSamples;
          dst[i] = v;
          const a = Math.abs(v);
          if (a > peak) peak = a;
        }
        tempChannels.push(dst);
      }

      // Normalization: peak mode (old behaviour) or LUFS mode for
      // normalize-audio, which had no loudness target at all.
      let normScale = normalizePeak && peak > 0.0001 ? 0.94 / peak : gain;
      let normNote = '';
      if (s === 'normalize-audio' && !peakOnly) {
        const { lufs } = measureLoudness(tempChannels, sr);
        const targetGain = Math.pow(10, (lufsTarget - lufs) / 20);
        const peakLimited = peak * targetGain > 0.99 ? 0.99 / Math.max(peak, 1e-6) : targetGain;
        normScale = peakLimited;
        normNote = Number.isFinite(lufs)
          ? ` Measured ${lufs.toFixed(1)} LUFS → ${lufsTarget} LUFS target (${peakLimited < targetGain ? 'limited by peak to avoid clipping' : 'no clipping'}).`
          : ' Loudness could not be measured for this file.';
      }
      for (let ch = 0; ch < outCh; ch++) {
        const dst = outBuf.getChannelData(ch);
        const tmp = tempChannels[ch];
        for (let i = 0; i < outLen; i++) {
          dst[i] = Math.max(-1, Math.min(1, tmp[i] * normScale));
        }
      }

      if (s === 'audio-converter' && outFormat === 'mp3') {
        const mp3 = await encodeMp3(outBuf, 320);
        setOutAudUrl(URL.createObjectURL(mp3));
        setOutAudBlob({ blob: mp3, name: `${stripExt(files[0].name)}_${s}.mp3` });
        downloadBlob(mp3, `${stripExt(files[0].name)}_${s}.mp3`);
        setStatus(`Converted to real MP3 (${(outLen / sr).toFixed(2)}s, ${formatBytes(mp3.size)}).${normNote}`);
      } else {
        const wav = audioBufferToWav(outBuf);
        const url = URL.createObjectURL(wav);
        if (isSilence) silenceJob.current.output = { url, blob: wav };
        setOutAudUrl(url);
        setOutAudBlob({ blob: wav, name: `${stripExt(files[0].name)}_${s}.wav` });
        downloadBlob(wav, `${stripExt(files[0].name)}_${s}.wav`);
        setStatus(`Exported ${(outLen / sr).toFixed(2)}s (${sr} Hz, ${outCh} ch) → ${formatBytes(wav.size)} WAV.${normNote}`);
      }
      await ctx.close();
    } catch (e) {
      if (currentJob()) setError((e as Error).message || 'This file does not appear to be a valid audio file (MP3, WAV, OGG, M4A).');
    }
    endJob();
  };

  // audio-inspector: true file metadata, read from the file header.
  // The old version reported the AudioContext rate (48000 Hz) for every file.
  if (s === 'audio-inspector') {
    return (
      <div className="space-y-4 text-xs">
        <DropZone accept="audio/*" files={files} onFiles={onSelectAudio} label="Drop an audio file to inspect" />
      {/* File bar (ZeroPDFs: name/size + Change file, above the workspace). */}
      {files.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] px-4 py-3 text-xs">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            {files.map((f, i) => (
              <span key={`${f.name}-${i}`} className="truncate font-semibold">{f.name} <span className="font-mono font-normal text-neutral-500">({formatBytes(f.size)})</span></span>
            ))}
          </div>
          <button type="button" onClick={() => onSelectAudio([])} className="shrink-0 rounded-full border px-3 py-1 text-xs font-semibold hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400">✕ Change file</button>
        </div>
      )}
        {fileInfo && files[0] && (
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 bg-neutral-50 dark:bg-neutral-900/50">
            <div className="font-semibold mb-2">File metadata — {files[0].name}</div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
              <dt className="opacity-60">Format</dt><dd className="font-mono">{fileInfo.format}</dd>
              <dt className="opacity-60">Sample rate</dt><dd className="font-mono">{fileInfo.sampleRate ? `${fileInfo.sampleRate} Hz` : 'unknown'}</dd>
              <dt className="opacity-60">Channels</dt><dd className="font-mono">{fileInfo.channels ?? 'unknown'}</dd>
              <dt className="opacity-60">Bit depth</dt><dd className="font-mono">{fileInfo.bitDepth ? `${fileInfo.bitDepth}-bit` : 'n/a (lossy codec)'}</dd>
              <dt className="opacity-60">Bitrate</dt><dd className="font-mono">{fileInfo.bitrateKbps ? `${fileInfo.bitrateKbps} kbps` : 'unknown'}</dd>
              <dt className="opacity-60">Duration</dt><dd className="font-mono">{fileInfo.durationSec != null ? `${fileInfo.durationSec.toFixed(2)}s` : 'unknown'}</dd>
              <dt className="opacity-60">File size</dt><dd className="font-mono">{formatBytes(files[0].size)}</dd>
            </dl>
            <p className="mt-2 opacity-70">
              {fileInfo.source === 'header'
                ? 'Sample rate, bit depth and bitrate were read from the file header — this is the file\u2019s true rate, not your device\u2019s playback rate.'
                : 'This format has no readable header, so the rate shown comes from the decoded audio and may be your device\u2019s playback rate.'}
            </p>
          </div>
        )}
        {status && <span className="text-emerald-600 dark:text-emerald-400">{status}</span>}
        {error && <span className="text-red-600 dark:text-red-400">{error}</span>}
      </div>
    );
  }

  // audio-spectrogram / audio-waveform: real FFT / peak rendering + PNG download.
  // The old tools had no output at all.
  if (s === 'audio-spectrogram' || s === 'audio-waveform') {
    const analyzeViz = async () => {
      if (!files[0]) return;
      await beginJob(); setError(''); setVizUrl('');
      setStatus(s === 'audio-spectrogram' ? 'Rendering spectrogram…' : 'Rendering waveform…');
      try {
        const ctx = new AudioContext();
        const buf = await ctx.decodeAudioData(await files[0].arrayBuffer());
        const data = buf.getChannelData(0);
        const canvas = s === 'audio-spectrogram' ? renderSpectrogram(data, buf.sampleRate) : renderWaveform(data);
        setVizUrl(canvas.toDataURL('image/png'));
        setStatus(s === 'audio-spectrogram'
          ? `Spectrogram rendered (${buf.duration.toFixed(1)}s, log-frequency 40 Hz–${Math.round(buf.sampleRate / 2000)} kHz).`
          : `Waveform rendered (${buf.duration.toFixed(1)}s, min/max peaks per pixel column).`);
        await ctx.close();
      } catch (e) {
        setError((e as Error).message || 'Could not analyse this audio file.');
      }
      endJob();
    };
    return (
      <div className="space-y-4 text-xs">
        <DropZone accept="audio/*" files={files} onFiles={onSelectAudio} label="Drop an audio file to analyse" />
      {/* File bar (ZeroPDFs: name/size + Change file, above the workspace). */}
      {files.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] px-4 py-3 text-xs">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            {files.map((f, i) => (
              <span key={`${f.name}-${i}`} className="truncate font-semibold">{f.name} <span className="font-mono font-normal text-neutral-500">({formatBytes(f.size)})</span></span>
            ))}
          </div>
          <button type="button" onClick={() => onSelectAudio([])} className="shrink-0 rounded-full border px-3 py-1 text-xs font-semibold hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400">✕ Change file</button>
        </div>
      )}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-3">
          <button type="button" disabled={!files[0] || busy} className="btn-primary w-full" onClick={analyzeViz}>
            {busy ? 'Analysing...' : s === 'audio-spectrogram' ? 'Render Spectrogram' : 'Render Waveform'}
          </button>
        </div>
        {files.length > 0 && <CaptionControls caption={caption} onChange={setCaption} />}
        {busy && <LoadingState status={status || 'Analysing audio…'} variant="image" />}
        {vizUrl && (
          <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Result</div>
            <CaptionOverlay src={vizUrl} alt={s === 'audio-spectrogram' ? 'Spectrogram' : 'Waveform'} caption={caption} onChange={setCaption} className="relative block w-full max-w-full rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden" />
            <button type="button" className="btn-primary block w-full text-center" onClick={async () => { const b = await fetch(vizUrl).then((r) => r.blob()); const out = await burnCaptionIntoBlob(b, caption); downloadBlob(out, `${stripExt(files[0]?.name || 'audio')}_${s}.png`); announceDownload(out, `${stripExt(files[0]?.name || 'audio')}_${s}.png`); }}>Download PNG</button>
          </div>
        )}
        {status && <span className="text-emerald-600 dark:text-emerald-400">{status}</span>}
        {error && <span className="text-red-600 dark:text-red-400">{error}</span>}
      </div>
    );
  }

  return (
    <div className="space-y-4 text-xs">
      <DropZone accept="audio/*" multiple={s === 'audio-joiner'} files={files} onFiles={onSelectAudio} label={s === 'audio-joiner' ? 'Drop audio files to join (in order)' : 'Drop MP3, WAV, OGG, or M4A audio'} />
      {/* File bar (ZeroPDFs: name/size + Change file, above the workspace). */}
      {files.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] px-4 py-3 text-xs">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            {files.map((f, i) => (
              <span key={`${f.name}-${i}`} className="truncate font-semibold">{f.name} <span className="font-mono font-normal text-neutral-500">({formatBytes(f.size)})</span></span>
            ))}
          </div>
          <button type="button" onClick={() => onSelectAudio([])} className="shrink-0 rounded-full border px-3 py-1 text-xs font-semibold hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400">✕ Change file</button>
        </div>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 space-y-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Settings</div>
          <div className="space-y-3">
        {audDur > 0 && (
          <>
            <label>Trim Start ({audStart.toFixed(1)}s)<input type="range" min={0} max={Math.max(0.1, audDur - 0.1)} step={0.1} value={audStart} onChange={(e) => { const value = Number(e.currentTarget.value); editAudioSetting(() => setAudStart(value)); }} className="w-full" /></label>
            <label>Trim End ({audEnd.toFixed(1)}s)<input type="range" min={0.1} max={audDur} step={0.1} value={audEnd} onChange={(e) => { const value = Number(e.currentTarget.value); editAudioSetting(() => setAudEnd(value)); }} className="w-full" /></label>
          </>
        )}
        <label>{s === 'audio-tempo' ? `Tempo (${audSpeed}×, pitch preserved)` : `Speed (${audSpeed}×)`}<input type="range" min={0.5} max={2} step={0.1} value={audSpeed} onChange={(e) => { const value = Number(e.currentTarget.value); editAudioSetting(() => setAudSpeed(value)); }} className="w-full" /></label>
        {s === 'audio-speed' && <p className="sm:col-span-3 opacity-70">Speed changes pitch too, like a tape. For pitch-preserving tempo, use Audio Tempo.</p>}
        {s === 'audio-pitch' && (
          <label>Pitch shift ({semitones > 0 ? `+${semitones}` : semitones} semitones — duration preserved)<input type="range" min={-12} max={12} step={1} value={semitones} onChange={(e) => setSemitones(Number(e.currentTarget.value))} className="w-full" /></label>
        )}
        {s === 'normalize-audio' && (
          <>
            <label className="space-y-1">Loudness target (LUFS)
              <select value={lufsTarget} onChange={(e) => setLufsTarget(Number(e.currentTarget.value) as any)} className="input-field w-full">
                <option value={-14}>-14 LUFS (streaming)</option>
                <option value={-16}>-16 LUFS (podcast)</option>
                <option value={-23}>-23 LUFS (broadcast EBU R128)</option>
              </select>
            </label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={peakOnly} onChange={(e) => setPeakOnly(e.target.checked)} /> Peak-only mode (no LUFS measurement)</label>
          </>
        )}
        {s === 'audio-joiner' && <p className="text-neutral-600 dark:text-neutral-300">Joining mono and stereo makes a stereo WAV. Mono plays on both sides; existing stereo stays separate.</p>}
        {s === 'remove-silence' && (
          <>
            <p className="text-neutral-600 dark:text-neutral-300">A pause is removed only if every channel is below the silence threshold.</p>
            <label>Silence threshold ({silenceThresholdDb} dB)<input type="range" min={-60} max={-10} step={1} value={silenceThresholdDb} onChange={(e) => { const value = Number(e.currentTarget.value); editAudioSetting(() => setSilenceThresholdDb(value)); }} className="w-full" /></label>
            <label>Min. silence to remove ({silenceMinSec}s)<input type="range" min={0.1} max={2} step={0.1} value={silenceMinSec} onChange={(e) => { const value = Number(e.currentTarget.value); editAudioSetting(() => setSilenceMinSec(value)); }} className="w-full" /></label>
          </>
        )}
        {s === 'audio-converter' && (
          <label className="space-y-1">Output format
            <select value={outFormat} onChange={(e) => setOutFormat(e.currentTarget.value as any)} className="input-field w-full">
              <option value="wav">WAV (uncompressed)</option>
              <option value="mp3">MP3 (192 kbps, real encoder)</option>
            </select>
          </label>
        )}
        <label>Gain / Volume ({Math.round(gain * 100)}%)<input type="range" min={0.1} max={3} step={0.1} value={gain} onChange={(e) => { const value = Number(e.currentTarget.value); editAudioSetting(() => setGain(value)); }} className="w-full" /></label>
        <label>Fade In ({fadeIn}s)<input type="range" min={0} max={5} step={0.5} value={fadeIn} onChange={(e) => { const value = Number(e.currentTarget.value); editAudioSetting(() => setFadeIn(value)); }} className="w-full" /></label>
        <label>Fade Out ({fadeOut}s)<input type="range" min={0} max={5} step={0.5} value={fadeOut} onChange={(e) => { const value = Number(e.currentTarget.value); editAudioSetting(() => setFadeOut(value)); }} className="w-full" /></label>
        {s !== 'normalize-audio' && <label className="flex items-center gap-2 sm:col-span-3"><input type="checkbox" checked={normalizePeak} onChange={(e) => { const checked = e.currentTarget.checked; editAudioSetting(() => setNormalizePeak(checked)); }} /> Auto Peak Normalize (-0.5 dB)</label>}
          </div>
          <div className="border-t border-neutral-200 dark:border-neutral-800 pt-3 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Export</div>
            <button type="button" disabled={!files[0] || busy} className="btn-primary w-full" onClick={processAudio}>{busy ? 'Processing...' : s === 'audio-joiner' ? 'Join & Export WAV' : s === 'audio-converter' ? 'Convert' : s === 'stereo-to-mono' ? 'Convert to Mono & Export WAV' : 'Process & Export WAV'}</button>
            {status && <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{status}</p>}
            {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
            {outAudBlob && (
              <>
                <div className="truncate font-mono text-[11px] text-neutral-500 dark:text-neutral-400" title={outAudBlob.name}>{outAudBlob.name}</div>
                <button type="button" className="btn-primary w-full" onClick={() => {
                  if (!isSilence || silenceJob.current.output?.blob === outAudBlob.blob) downloadBlob(outAudBlob.blob, outAudBlob.name);
                }}>
                  Download
                </button>
              </>
            )}
          </div>
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 space-y-3">
          <div className="flex items-center justify-between"><span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Result</span>{outAudUrl && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">Ready</span>}</div>
          {outAudUrl ? (
            <audio controls src={outAudUrl} className="w-full" />
          ) : (
            <div className="flex min-h-[120px] items-center justify-center rounded-xl border-2 border-dashed border-neutral-200 dark:border-neutral-700 px-4 py-8 text-center text-xs text-neutral-500 dark:text-neutral-400">Process an audio file — the result plays here, and downloads automatically.</div>
          )}
          {busy && <LoadingState status={status || 'Processing audio…'} variant="lines" />}
        </div>
      </div>
    </div>
  );
}
