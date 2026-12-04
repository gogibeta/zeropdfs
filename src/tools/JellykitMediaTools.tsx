import React, { useRef, useState } from 'react';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import { audioBufferToWav } from '../lib/dataDevEngine';
import { downloadBlob, formatBytes, stripExt } from '../lib/sanitize';
import { getLazyFFmpeg } from '../lib/lazyWasm';

const DTMF_TABLE: Record<string, [number, number]> = {
  '1': [697, 1209], '2': [697, 1336], '3': [697, 1477],
  '4': [770, 1209], '5': [770, 1336], '6': [770, 1477],
  '7': [852, 1209], '8': [852, 1336], '9': [852, 1477],
  '*': [941, 1209], '0': [941, 1336], '#': [941, 1477],
};

export default function JellykitMediaTools({ tool }: { tool: ToolDef }) {
  const s = tool.slug;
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
  const [busy, setBusy] = useState(false);

  // Audio processing controls (real trim, speed, fade, normalize, preview)
  const [audDur, setAudDur] = useState(0);
  const [audStart, setAudStart] = useState(0);
  const [audEnd, setAudEnd] = useState(0);
  const [audSpeed, setAudSpeed] = useState(1.0);
  const [fadeIn, setFadeIn] = useState(s === 'audio-fade' ? 1.5 : 0);
  const [fadeOut, setFadeOut] = useState(s === 'audio-fade' ? 1.5 : 0);
  const [normalizePeak, setNormalizePeak] = useState(s === 'audio-normalize');
  const [outAudUrl, setOutAudUrl] = useState('');

  // Real Video Trim / Mute / Speed / Rotate / Resize controls
  const [vidDur, setVidDur] = useState(0);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(10);
  const [vidSpeed, setVidSpeed] = useState(1.0);
  const [vidRotate, setVidRotate] = useState(0);
  const [vidScale, setVidScale] = useState(1.0);
  const [muteOut, setMuteOut] = useState(s === 'mute-video');
  const [outVidUrl, setOutVidUrl] = useState('');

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
      if (s === 'frequency-sweep') osc.frequency.exponentialRampToValueAtTime(Math.min(8000, freq * 4), ctx.currentTime + 5);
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
            <label>Frequency ({freq} Hz)<input type="range" min={80} max={2000} value={freq} onChange={(e) => setFreq(Number(e.target.value))} className="w-full" /></label>
          )}
          {s === 'binaural-beats' && (
            <label>Binaural Beat Offset ({beatHz} Hz — L: {freq} Hz / R: {freq + beatHz} Hz)<input type="range" min={1} max={40} value={beatHz} onChange={(e) => setBeatHz(Number(e.target.value))} className="w-full" /></label>
          )}
          {s === 'metronome' && (
            <label>Tempo ({bpm} BPM)<input type="range" min={40} max={220} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="w-full" /></label>
          )}
          {s === 'noise-generator' && (
            <label className="space-y-1">Noise Color
              <select value={noiseType} onChange={(e) => setNoiseType(e.target.value as any)} className="input-field">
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
      setFiles(fl); setError(''); setStatus(''); setOutVidUrl('');
      if (!fl[0]) return;
      const u = URL.createObjectURL(fl[0]);
      const v = document.createElement('video');
      v.src = u; v.muted = true; v.preload = 'metadata';
      v.onloadedmetadata = () => {
        const d = Math.max(0.5, Number(v.duration.toFixed(1)) || 10);
        setVidDur(d); setTrimStart(0); setTrimEnd(d);
        setStatus(`Loaded ${fl[0].name} (${v.videoWidth}×${v.videoHeight}, ${d}s, ${formatBytes(fl[0].size)})`);
        URL.revokeObjectURL(u);
      };
      v.onerror = () => { setError('This file does not appear to be a playable video (MP4, WebM, MOV).'); URL.revokeObjectURL(u); };
    };

    const exportProcessedVideo = async () => {
      if (!files[0]) return;
      setBusy(true); setError(''); setStatus('Trimming & encoding video locally in your browser...');
      try {
        const u = URL.createObjectURL(files[0]);
        const v = document.createElement('video');
        v.src = u; v.muted = muteOut; v.playsInline = true; v.playbackRate = vidSpeed;
        await new Promise<void>((res, rej) => { v.onloadedmetadata = () => res(); v.onerror = () => rej(new Error('Could not decode video file.')); });
        const startT = Math.max(0, Math.min(trimStart, v.duration - 0.1));
        const endT = Math.max(startT + 0.1, Math.min(trimEnd, v.duration));
        v.currentTime = startT;
        await new Promise<void>((res) => { v.onseeked = () => res(); });

        const swap = vidRotate === 90 || vidRotate === 270;
        const w = Math.max(160, Math.round((v.videoWidth || 640) * vidScale));
        const h = Math.max(90, Math.round((v.videoHeight || 360) * vidScale));
        const c = document.createElement('canvas');
        c.width = swap ? h : w; c.height = swap ? w : h;
        const ctx = c.getContext('2d')!;

        const stream = c.captureStream(25);
        if (!muteOut && (v as any).captureStream) {
          try {
            const vs: MediaStream = (v as any).captureStream();
            vs.getAudioTracks().forEach((t) => stream.addTrack(t));
          } catch {}
        }
        const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
        const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: s === 'video-compress' ? 900_000 : 2_500_000 });
        const chunks: Blob[] = [];
        rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        const done = new Promise<void>((res) => { rec.onstop = () => res(); });
        rec.start();
        await v.play();
        const draw = () => {
          if (v.paused || v.ended || v.currentTime >= endT) { v.pause(); rec.stop(); return; }
          ctx.save();
          ctx.clearRect(0, 0, c.width, c.height);
          ctx.translate(c.width / 2, c.height / 2);
          ctx.rotate((vidRotate * Math.PI) / 180);
          ctx.drawImage(v, -w / 2, -h / 2, w, h);
          ctx.restore();
          requestAnimationFrame(draw);
        };
        draw();
        await done;
        const blob = new Blob(chunks, { type: 'video/webm' });
        const outU = URL.createObjectURL(blob);
        setOutVidUrl(outU);
        downloadBlob(blob, `${stripExt(files[0].name)}_${s}.webm`);
        setStatus(`Exported ${(endT - startT).toFixed(1)}s video (${c.width}×${c.height}, ${formatBytes(blob.size)}).`);
        URL.revokeObjectURL(u);
      } catch (e) { setError((e as Error).message || 'Could not process video in this browser.'); }
      setBusy(false);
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

    return (
      <div className="space-y-4 text-xs">
        <DropZone accept="video/*" files={files} onFiles={onSelectVideo} label="Drop a video file (MP4, WebM, MOV)" />
        {files[0] && (
          <div className="grid gap-3 sm:grid-cols-4 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 bg-neutral-50 dark:bg-neutral-900/50">
            <label>Start Time (s): <strong>{trimStart.toFixed(1)}s</strong>
              <input type="range" min={0} max={Math.max(0.5, vidDur - 0.1)} step={0.1} value={trimStart} onChange={(e) => setTrimStart(Number(e.target.value))} className="w-full" />
            </label>
            <label>End Time (s): <strong>{trimEnd.toFixed(1)}s</strong>
              <input type="range" min={0.1} max={Math.max(0.5, vidDur)} step={0.1} value={trimEnd} onChange={(e) => setTrimEnd(Number(e.target.value))} className="w-full" />
            </label>
            <label>Speed: <strong>{vidSpeed}×</strong>
              <input type="range" min={0.5} max={2} step={0.25} value={vidSpeed} onChange={(e) => setVidSpeed(Number(e.target.value))} className="w-full" />
            </label>
            <label>Scale: <strong>{Math.round(vidScale * 100)}%</strong>
              <input type="range" min={0.25} max={1} step={0.25} value={vidScale} onChange={(e) => setVidScale(Number(e.target.value))} className="w-full" />
            </label>
            <div className="sm:col-span-4 flex flex-wrap gap-4 items-center pt-1">
              <label className="flex items-center gap-1.5">Rotate:
                <select value={vidRotate} onChange={(e) => setVidRotate(Number(e.target.value))} className="input-field py-1">
                  <option value={0}>0°</option><option value={90}>90°</option><option value={180}>180°</option><option value={270}>270°</option>
                </select>
              </label>
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={muteOut} onChange={(e) => setMuteOut(e.target.checked)} /> Mute Audio Track</label>
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {vidRotate === 0 && vidScale === 1 && vidSpeed === 1 && !muteOut && (
            <button type="button" disabled={!files[0] || busy} className="btn-primary" onClick={async () => {
              if (!files[0]) return;
              setBusy(true); setError('');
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
              setBusy(false);
            }}>⚡ Instant Lossless Trim (No Re-encode)</button>
          )}
          <button type="button" disabled={!files[0] || busy} className="btn-secondary" onClick={exportProcessedVideo}>
            {busy ? 'Encoding Video...' : s === 'video-trim' ? 'Trim & Export Video (.webm)' : `Export ${tool.name} (.webm)`}
          </button>
          <button type="button" disabled={!files[0] || busy} className="btn-secondary" onClick={captureFrame}>Capture Frame PNG</button>
          {thumbUrl && <button type="button" className="btn-secondary" onClick={() => { const a = document.createElement('a'); a.href = thumbUrl; a.download = 'video_frame.png'; a.click(); }}>Download Frame</button>}
        </div>
        {status && <div className="text-emerald-600 dark:text-emerald-400">{status}</div>}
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
      c.toBlob((blob) => {
        if (!blob) return;
        const u = URL.createObjectURL(blob);
        setPhotoUrl(u);
        downloadBlob(blob, `webcam_photo_${Date.now()}.png`);
        setStatus(`Captured photo (${c.width}×${c.height}, ${formatBytes(blob.size)}).`);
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
        {s !== 'voice-recorder' && <video ref={videoRef} className="w-full max-w-lg rounded-xl border" playsInline muted />}
        {recUrl && (s === 'voice-recorder' ? <audio controls src={recUrl} className="w-full max-w-md" /> : <video controls src={recUrl} className="w-full max-w-lg rounded-xl border" />)}
        {photoUrl && <img src={photoUrl} alt="Captured webcam photo" className="max-h-72 rounded-xl border" />}
        {status && <div className="text-emerald-600 dark:text-emerald-400">{status}</div>}
        {error && <div className="text-red-600 dark:text-red-400">{error}</div>}
      </div>
    );
  }

  // Real Audio Processing (Trim, Speed, Gain, Peak Normalize, Fade In/Out, True Stereo→Mono Mix, Reverse)
  const onSelectAudio = async (fl: File[]) => {
    setFiles(fl); setError(''); setStatus(''); setOutAudUrl('');
    if (!fl[0]) return;
    try {
      const ctx = new AudioContext();
      const buf = await ctx.decodeAudioData(await fl[0].arrayBuffer());
      const d = Number(buf.duration.toFixed(2));
      setAudDur(d); setAudStart(0); setAudEnd(d);
      setStatus(`Loaded ${fl[0].name} (${d}s, ${buf.sampleRate} Hz, ${buf.numberOfChannels} ch)`);
      await ctx.close();
    } catch {
      setError('This file does not appear to be a valid audio file (MP3, WAV, OGG, M4A).');
    }
  };

  const processAudio = async () => {
    if (!files[0]) return;
    setBusy(true); setError(''); setStatus('Processing audio locally...');
    try {
      const ctx = new AudioContext();
      const buf = await ctx.decodeAudioData(await files[0].arrayBuffer());
      const sr = buf.sampleRate;
      const startSample = Math.max(0, Math.floor(audStart * sr));
      const endSample = Math.min(buf.length, Math.max(startSample + 1, Math.floor((audEnd || buf.duration) * sr)));
      const sliceLen = endSample - startSample;
      const outLen = Math.max(1, Math.floor(sliceLen / audSpeed));
      const outCh = s === 'stereo-to-mono' ? 1 : buf.numberOfChannels;
      const outBuf = ctx.createBuffer(outCh, outLen, sr);

      const fadeInSamples = Math.floor(fadeIn * sr);
      const fadeOutSamples = Math.floor(fadeOut * sr);

      // Compute peak for normalization if enabled
      let peak = 0;
      const tempChannels: Float32Array[] = [];
      for (let ch = 0; ch < outCh; ch++) {
        const dst = new Float32Array(outLen);
        const src0 = buf.getChannelData(ch);
        const src1 = s === 'stereo-to-mono' && buf.numberOfChannels > 1 ? buf.getChannelData(1) : null;
        for (let i = 0; i < outLen; i++) {
          const srcIdx = s === 'reverse-audio'
            ? endSample - 1 - Math.min(sliceLen - 1, Math.floor(i * audSpeed))
            : startSample + Math.min(sliceLen - 1, Math.floor(i * audSpeed));
          let v = src1 ? (src0[srcIdx] + src1[srcIdx]) * 0.5 : src0[srcIdx];
          if (fadeInSamples > 0 && i < fadeInSamples) v *= i / fadeInSamples;
          if (fadeOutSamples > 0 && i >= outLen - fadeOutSamples) v *= (outLen - i) / fadeOutSamples;
          dst[i] = v;
          const a = Math.abs(v);
          if (a > peak) peak = a;
        }
        tempChannels.push(dst);
      }

      const normScale = normalizePeak && peak > 0.0001 ? 0.94 / peak : gain;
      for (let ch = 0; ch < outCh; ch++) {
        const dst = outBuf.getChannelData(ch);
        const tmp = tempChannels[ch];
        for (let i = 0; i < outLen; i++) {
          dst[i] = Math.max(-1, Math.min(1, tmp[i] * normScale));
        }
      }

      const wav = audioBufferToWav(outBuf);
      setOutAudUrl(URL.createObjectURL(wav));
      downloadBlob(wav, `${stripExt(files[0].name)}_${s}.wav`);
      setStatus(`Exported ${(outLen / sr).toFixed(2)}s (${sr} Hz, ${outCh} ch) → ${formatBytes(wav.size)} WAV.`);
      await ctx.close();
    } catch {
      setError('This file does not appear to be a valid audio file (MP3, WAV, OGG, M4A).');
    }
    setBusy(false);
  };

  return (
    <div className="space-y-4 text-xs">
      <DropZone accept="audio/*" files={files} onFiles={onSelectAudio} label="Drop MP3, WAV, OGG, or M4A audio" />
      <div className="grid gap-3 sm:grid-cols-3 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 bg-neutral-50 dark:bg-neutral-900/50">
        {audDur > 0 && (
          <>
            <label>Trim Start ({audStart.toFixed(1)}s)<input type="range" min={0} max={Math.max(0.1, audDur - 0.1)} step={0.1} value={audStart} onChange={(e) => setAudStart(Number(e.target.value))} className="w-full" /></label>
            <label>Trim End ({audEnd.toFixed(1)}s)<input type="range" min={0.1} max={audDur} step={0.1} value={audEnd} onChange={(e) => setAudEnd(Number(e.target.value))} className="w-full" /></label>
          </>
        )}
        <label>Speed ({audSpeed}×)<input type="range" min={0.5} max={2} step={0.1} value={audSpeed} onChange={(e) => setAudSpeed(Number(e.target.value))} className="w-full" /></label>
        <label>Gain / Volume ({Math.round(gain * 100)}%)<input type="range" min={0.1} max={3} step={0.1} value={gain} onChange={(e) => setGain(Number(e.target.value))} className="w-full" /></label>
        <label>Fade In ({fadeIn}s)<input type="range" min={0} max={5} step={0.5} value={fadeIn} onChange={(e) => setFadeIn(Number(e.target.value))} className="w-full" /></label>
        <label>Fade Out ({fadeOut}s)<input type="range" min={0} max={5} step={0.5} value={fadeOut} onChange={(e) => setFadeOut(Number(e.target.value))} className="w-full" /></label>
        <label className="flex items-center gap-2 sm:col-span-3"><input type="checkbox" checked={normalizePeak} onChange={(e) => setNormalizePeak(e.target.checked)} /> Auto Peak Normalize (-0.5 dB)</label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={!files[0] || busy} className="btn-primary" onClick={processAudio}>{busy ? 'Processing...' : 'Process & Export WAV'}</button>
        {status && <span className="text-emerald-600 dark:text-emerald-400">{status}</span>}
        {error && <span className="text-red-600 dark:text-red-400">{error}</span>}
      </div>
      {outAudUrl && <audio controls src={outAudUrl} className="w-full max-w-md" />}
    </div>
  );
}
