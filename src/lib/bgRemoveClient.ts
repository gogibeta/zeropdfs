import {
  preloadBgModel,
  removeAutoBackground,
  removeFastBackground,
  removePortraitBackground,
  removeHdBackground,
  type CutoutProgress,
  type PersonCutoutResult,
} from './imageEngine';

export interface FaceDetection {
  leftEye: { x: number; y: number };
  rightEye: { x: number; y: number };
  box: { x0: number; y0: number; x1: number; y1: number };
}

export function isBgWorkerAvailable(): boolean {
  return false;
}

export function warmupBgMethod(method: string): void {
  if (method === 'fast') void preloadBgModel('fast');
  else if (method === 'portrait' || method === 'ai') void preloadBgModel('portrait');
}

export function warmupFaceDetector(): void {
  // Native FaceDetector requires no download
}

export async function detectFaceMainThread(
  file: File
): Promise<{ face: FaceDetection | null; faceError: string | null }> {
  let bmp: ImageBitmap | undefined;
  try {
    bmp = await createImageBitmap(file);
    if ('FaceDetector' in window) {
      try {
        const detector = new (window as any).FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
        const [face] = await detector.detect(bmp);
        if (!face) return { face: null, faceError: null };
        const { x, y, width, height } = face.boundingBox;
        const eyes = (face.landmarks || []).filter((l: any) => l.type === 'eye' && l.locations?.length);
        if ([x, y, width, height].every(Number.isFinite) && width > 0 && height > 0) {
          return { face: {
            leftEye: eyes[0]?.locations[0] || { x: x + width * .35, y: y + height * .38 },
            rightEye: eyes[1]?.locations[0] || { x: x + width * .65, y: y + height * .38 },
            box: { x0: x, y0: y, x1: x + width, y1: y + height },
          }, faceError: null };
        }
      } catch { /* Some platforms expose the API but have no implementation. */ }
    }
    const { detectPassportFace } = await import('./passportFace');
    return { face: await detectPassportFace(bmp), faceError: null };
  } catch (e) {
    return { face: null, faceError: (e as Error).message || 'Face detection unavailable.' };
  } finally {
    bmp?.close();
  }
}

export async function cutoutInWorker(
  file: File,
  method: 'auto' | 'fast' | 'portrait' | 'hd' | 'ai' | 'general',
  onProgress?: (p: CutoutProgress) => void
): Promise<PersonCutoutResult> {
  if (method === 'auto') return removeAutoBackground(file, onProgress);
  if (method === 'portrait' || method === 'ai') return removePortraitBackground(file, onProgress);
  if (method === 'hd' || method === 'general') return removeHdBackground(file, onProgress);
  return removeFastBackground(file, onProgress);
}
