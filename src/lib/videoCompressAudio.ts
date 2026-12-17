import { getLazyFFmpeg } from './lazyWasm';

type Stream = {
  codec_type: string;
  codec_name?: string;
  channels?: number;
  duration?: string;
  start_time?: string;
  nb_read_packets?: string;
};

type TrimContainer = 'mp4' | 'webm' | 'mov' | 'mkv' | 'm4v';

type Timeline = {
  start: number;
  end: number;
  speed: number;
  videoPackets: number;
};

export type VideoCompressInput = {
  hasAudio: boolean;
  addAudio: (video: ArrayBuffer, timeline: Timeline) => Promise<Blob>;
  losslessTrim: (start: number, end: number, format: TrimContainer) => Promise<Blob>;
  close: () => Promise<void>;
};

const MIME: Record<TrimContainer, string> = {
  mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', mkv: 'video/x-matroska', m4v: 'video/mp4',
};

function timed<T>(task: Promise<T>, ms: number): Promise<T> {
  let timer = 0;
  return Promise.race([
    task,
    new Promise<never>((_, reject) => {
      timer = window.setTimeout(() => reject(new Error('The local media engine timed out.')), ms);
    }),
  ]).finally(() => window.clearTimeout(timer));
}

function seconds(n: number): string {
  if (!Number.isFinite(n) || n < 0) throw new Error('Invalid video time.');
  return n.toFixed(6);
}

function near(value: string | undefined, expected: number, tolerance: number): boolean {
  return typeof value === 'string' && value.length > 0 && Math.abs(Number(value) - expected) <= tolerance;
}

export function videoTrimContainer(filename: string): TrimContainer {
  const ext = filename.toLowerCase().split('.').pop();
  if (ext === 'mp4' || ext === 'webm' || ext === 'mov' || ext === 'mkv' || ext === 'm4v') return ext;
  throw new Error('Lossless trim needs a supported MP4, WebM, MOV, MKV or M4V filename. Try Export Video Compressor instead.');
}

/**
 * Decode/remux only on the same verified local core used by the site's other
 * media tools. Unlike decodeAudioData(), the demuxer distinguishes no audio
 * stream from an audio stream that the browser cannot decode. No player-side
 * hints or MP4 track headers count as proof that an output contains audio.
 */
export async function openVideoCompressInput(file: File, status: (message: string) => void): Promise<VideoCompressInput> {
  const ff = await timed(getLazyFFmpeg(status), 25_000);
  const id = 'video-compress-' + crypto.randomUUID();
  const mount = '/' + id;
  const input = mount + '/source';
  let probeId = 0;
  const videoPath = id + '-video.mp4';
  const scratch = new Set([videoPath]);
  let created = false;
  let mounted = false;
  const settle = (task: Promise<unknown>) => timed(task, 2_000).catch(() => undefined);
  const close = async () => {
    await Promise.all([...scratch].map((path) => settle(ff.deleteFile(path))));
    if (mounted) await settle(ff.unmount(mount));
    if (created) await settle(ff.deleteDir(mount));
  };
  const probe = async (path: string, samples = false): Promise<Stream[]> => {
    const report = id + '-probe-' + probeId++ + '.json';
    scratch.add(report);
    const code = await timed(ff.ffprobe([
      '-v', 'error', '-show_error', ...(samples ? ['-count_packets'] : []),
      '-show_entries', 'stream=codec_type,codec_name,channels,duration,start_time,nb_read_packets',
      '-of', 'json', path, '-o', report,
    ], 15_000), 17_000);
    // In the pinned core, ffprobe leaves ret at -1 even after a
    // completed probe. Require a fresh, complete error-free JSON file
    // rather than treating that sentinel or an old report as success.
    if (code !== 0 && code !== -1) throw new Error('The media engine could not read the video tracks.');
    const raw = await timed<string>(ff.readFile(report, 'utf8'), 3_000);
    const result = JSON.parse(raw) as { error?: unknown; streams?: Stream[] };
    if (result.error || !Array.isArray(result.streams) || result.streams.some((track) => typeof track.codec_type !== 'string')) throw new Error('The media engine could not verify the video tracks.');
    return result.streams;
  };
  const outBlob = async (path: string, mime: string) => {
    const bytes = await timed<Uint8Array>(ff.readFile(path), 10_000);
    if (!(bytes instanceof Uint8Array) || !bytes.length) throw new Error('The media engine returned an empty file.');
    if (!(bytes.buffer instanceof ArrayBuffer)) throw new Error('Unsupported output buffer.');
    return new Blob([new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength)], { type: mime });
  };
  const run = async (args: string[]) => {
    const code = await timed(ff.exec(args, 60_000), 62_000);
    if (code !== 0) throw new Error('The local media engine could not preserve these tracks.');
  };
  try {
    await timed(ff.createDir(mount), 3_000);
    created = true;
    // WORKERFS presents the input Blob as a read-only file. Do not copy the
    // entire input to the main thread or expose its filename to the worker.
    mounted = await timed<boolean>(ff.mount('WORKERFS', { blobs: [{ name: 'source', data: file }] }, mount), 5_000);
    if (!mounted) throw new Error('The local media engine could not open the source file.');
    status('Checking the source audio tracks…');
    const sourceTracks = await probe(input);
    if (!sourceTracks.some((track) => track.codec_type === 'video')) throw new Error('No video track was found.');
    const audio = sourceTracks.filter((track) => track.codec_type === 'audio');
    const verify = async (output: string) => {
      const tracks = await probe(output, true);
      const video = tracks.find((track) => track.codec_type === 'video');
      const sound = tracks.filter((track) => track.codec_type === 'audio');
      if (!video || !(Number(video.nb_read_packets) > 0) || sound.length !== audio.length || sound.some((track, i) => {
        return !(Number(track.nb_read_packets) > 0) || !audio[i].channels || track.channels !== audio[i].channels;
      })) throw new Error('The output did not preserve the audio tracks.');
      return { video, sound };
    };
    return {
      hasAudio: audio.length > 0,
      async addAudio(video, { start, end, speed, videoPackets }) {
        // Do not silently choose a language stream or downmix channels.
        // Wider layouts need dedicated playback and channel-order tests.
        if (audio.length !== 1 || ![1, 2].includes(audio[0].channels || 0)) {
          throw new Error('Audio-preserving compression currently supports one mono or stereo track. Try Lossless Trim when available.');
        }
        const output = id + '-av.mp4';
        scratch.add(output);
        const duration = (end - start) / speed;
        const filter = [
          'aresample=async=1:first_pts=0',
          'atrim=start=' + seconds(start) + ':end=' + seconds(end),
          'asetpts=PTS-STARTPTS',
          ...(speed === 1 ? [] : ['atempo=' + seconds(speed)]),
          'apad', 'atrim=duration=' + seconds(duration),
        ].join(',');
        status('Preserving the audio locally…');
        // The wrapper transfers ownership of typed arrays. Preserve the
        // browser-encoded bytes until we have verified the final output.
        await timed(ff.writeFile(videoPath, new Uint8Array(video.slice(0))), 8_000);
        await run([
          '-v', 'error', '-xerror', '-i', videoPath, '-i', input,
          '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy',
          '-af', filter, '-c:a', 'aac', '-b:a', audio[0].channels === 1 ? '56k' : '96k',
          '-movflags', '+faststart', '-abort_on', 'empty_output_stream', output,
        ]);
        const result = await verify(output);
        if (Number(result.video.nb_read_packets) !== videoPackets || result.sound[0].codec_name !== 'aac' ||
            !near(result.video.duration, duration, 0.08) || !near(result.sound[0].duration, duration, 0.08) ||
            !near(result.video.start_time, 0, 0.04) || !near(result.sound[0].start_time, 0, 0.04)) {
          throw new Error('The output did not preserve the expected video and audio timing.');
        }
        return outBlob(output, MIME.mp4);
      },
      async losslessTrim(start, end, format) {
        const output = id + '-trim.' + format;
        scratch.add(output);
        status('Running local lossless stream-copy trim…');
        await run([
          '-v', 'error', '-xerror', '-ss', seconds(start), '-i', input, '-t', seconds(end - start),
          '-map', '0:v:0', '-map', '0:a?', '-c', 'copy', '-abort_on', 'empty_output_stream',
          '-f', format === 'mkv' ? 'matroska' : format === 'm4v' ? 'mp4' : format, output,
        ]);
        await verify(output);
        return outBlob(output, MIME[format]);
      },
      close,
    };
  } catch (error) {
    await close();
    throw error;
  }
}

