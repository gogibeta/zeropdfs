/** High-speed TypedArray pixel & byte engine matching rust-wasm/src/lib.rs */

export function removeBackgroundRGBA(
  data: Uint8ClampedArray,
  targetR: number,
  targetG: number,
  targetB: number,
  tolerance: number,
  recolor?: [number, number, number]
): void {
  const tol = Number.isFinite(tolerance) ? Math.max(0, Math.min(255, tolerance)) : 0;
  for (let i = 0; i + 3 < data.length; i += 4) {
    const alpha = data[i + 3];
    if (alpha === 0) continue; // Existing transparent pixels stay transparent verbatim
    const dist = (Math.abs(data[i] - targetR) + Math.abs(data[i + 1] - targetG) + Math.abs(data[i + 2] - targetB)) / 3;
    if (dist <= tol) {
      // Background (e.g. white paper) -> fully transparent
      data[i + 3] = 0;
    } else if (dist <= tol + 24) {
      // Feather edge -> attenuate alpha proportionally; apply selected inkRGB if provided
      const factor = Math.max(0, Math.min(1, (dist - tol) / 24));
      data[i + 3] = Math.round(alpha * factor);
      if (recolor) {
        data[i] = recolor[0];
        data[i + 1] = recolor[1];
        data[i + 2] = recolor[2];
      }
    } else if (recolor) {
      // Foreground (e.g. dark ink/thumbprint) -> recolor to selected inkRGB while preserving alpha
      data[i] = recolor[0];
      data[i + 1] = recolor[1];
      data[i + 2] = recolor[2];
    }
  }
}

export function smartInvertRGBA(data: Uint8ClampedArray, mode: 'dark-smart' | 'invert-all' | 'sepia' | 'grayscale'): void {
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (mode === 'invert-all') {
      data[i] = 255 - r;
      data[i + 1] = 255 - g;
      data[i + 2] = 255 - b;
    } else if (mode === 'dark-smart') {
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (sat < 35) {
        data[i] = 255 - r;
        data[i + 1] = 255 - g;
        data[i + 2] = 255 - b;
      }
    } else if (mode === 'grayscale') {
      const y = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
      data[i] = data[i + 1] = data[i + 2] = y;
    } else if (mode === 'sepia') {
      data[i] = Math.min(255, Math.round(0.393 * r + 0.769 * g + 0.189 * b));
      data[i + 1] = Math.min(255, Math.round(0.349 * r + 0.686 * g + 0.168 * b));
      data[i + 2] = Math.min(255, Math.round(0.272 * r + 0.534 * g + 0.131 * b));
    }
  }
}

export function shannonEntropy(bytes: Uint8Array): number {
  if (!bytes.length) return 0;
  const counts = new Uint32Array(256);
  for (let i = 0; i < bytes.length; i++) counts[bytes[i]]++;
  const len = bytes.length;
  let e = 0;
  for (let i = 0; i < 256; i++) {
    if (counts[i] > 0) {
      const p = counts[i] / len;
      e -= p * Math.log2(p);
    }
  }
  return e;
}
