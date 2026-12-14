/** Single-face fallback for browsers without the optional Shape Detection API.
 * The local YuNet model is MIT-licensed (see public/vendor/yunet/LICENSE).
 * Tensor layout: https://github.com/opencv/opencv/blob/4.x/modules/objdetect/src/face_detect.cpp
 * Only the model is fetched. No input pixels or landmarks leave the browser. */
import { loadOrt } from './imageEngine';
import type { FaceDetection } from './bgRemoveClient';

const SIDE = 640;
const AREA = SIDE * SIDE;
const MODEL = '/vendor/yunet/face_detection_yunet_2023mar.onnx';
async function startDetector() {
  const [ort, response] = await Promise.all([loadOrt(), fetch(MODEL)]);
  if (!response.ok) throw new Error('Unable to load the local face model.');
  const session = await ort.InferenceSession.create(new Uint8Array(await response.arrayBuffer()), {
    executionProviders: ['wasm'], graphOptimizationLevel: 'all',
  });
  return { session, ort };
}
let detector: ReturnType<typeof startDetector> | undefined;

export async function detectPassportFace(img: ImageBitmap): Promise<FaceDetection | null> {
  detector ??= startDetector().catch((error) => { detector = undefined; throw error; });
  const { session, ort } = await detector;
  // One square image, black-padded rather than stretched. Source coordinates
  // below map the output back to the original photo, not to a cropped preview.
  const scale = SIDE / Math.max(img.width, img.height);
  const padX = (SIDE - img.width * scale) / 2;
  const padY = (SIDE - img.height * scale) / 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIDE;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, padX, padY, img.width * scale, img.height * scale);
  const data = ctx.getImageData(0, 0, SIDE, SIDE).data;
  const bgr = new Float32Array(AREA * 3);
  for (let i = 0; i < AREA; i++) {
    bgr[i] = data[4 * i + 2];
    bgr[i + AREA] = data[4 * i + 1];
    bgr[i + AREA * 2] = data[4 * i];
  }
  const input = new ort.Tensor('float32', bgr, [1, 3, SIDE, SIDE]);
  const outputs = await session.run({ [session.inputNames[0]]: input });
  let best: FaceDetection | null = null;
  let bestScore = 0.80;
  // Like native maxDetectedFaces: 1, take just the most confident face.
  for (const stride of [8, 16, 32]) {
    const classes = outputs['cls_' + stride].data as Float32Array;
    const objects = outputs['obj_' + stride].data as Float32Array;
    const boxes = outputs['bbox_' + stride].data as Float32Array;
    const points = outputs['kps_' + stride].data as Float32Array;
    const columns = SIDE / stride;
    for (let i = 0; i < classes.length; i++) {
      const score = Math.sqrt(Math.max(0, Math.min(classes[i], 1)) * Math.max(0, Math.min(objects[i], 1)));
      if (!(score > bestScore)) continue;
      const x = (v: number) => ((i % columns + v) * stride - padX) / scale;
      const y = (v: number) => ((Math.floor(i / columns) + v) * stride - padY) / scale;
      const cx = x(boxes[4 * i]), cy = y(boxes[4 * i + 1]);
      const halfW = Math.exp(boxes[4 * i + 2]) * stride / (2 * scale);
      const halfH = Math.exp(boxes[4 * i + 3]) * stride / (2 * scale);
      const eye = (j: number) => ({ x: x(points[10 * i + j]), y: y(points[10 * i + j + 1]) });
      const box = { x0: Math.max(0, cx - halfW), x1: Math.min(img.width, cx + halfW),
                    y0: Math.max(0, cy - halfH), y1: Math.min(img.height, cy + halfH) };
      if (box.x1 <= box.x0 || box.y1 <= box.y0) continue;
      best = { box, leftEye: eye(0), rightEye: eye(2) };
      bestScore = score;
    }
  }
  return best;
}
