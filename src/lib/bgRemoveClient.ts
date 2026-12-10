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
  box?: { x: number; y: number; width: number; height: number };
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
  try {
    if (typeof window === 'undefined' || !('FaceDetector' in window)) {
      return { face: null, faceError: null };
    }
    const bmp = await createImageBitmap(file);
    const fd = new (window as any).FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
    const faces = await fd.detect(bmp);
    bmp.close();
    if (!Array.isArray(faces) || !faces.length) return { face: null, faceError: null };
    const f = faces[0];
    const bb = f.boundingBox;
    const lms = Array.isArray(f.landmarks) ? f.landmarks : [];
    const eyes = lms.filter((l: any) => l.type === 'eye' && l.locations?.length);
    const leftEye = eyes[0]?.locations?.[0] || { x: bb.x + bb.width * 0.35, y: bb.y + bb.height * 0.38 };
    const rightEye = eyes[1]?.locations?.[0] || { x: bb.x + bb.width * 0.65, y: bb.y + bb.height * 0.38 };
    return {
      face: {
        leftEye: { x: leftEye.x, y: leftEye.y },
        rightEye: { x: rightEye.x, y: rightEye.y },
        box: { x: bb.x, y: bb.y, width: bb.width, height: bb.height },
      },
      faceError: null,
    };
  } catch (e) {
    return { face: null, faceError: (e as Error).message };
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
