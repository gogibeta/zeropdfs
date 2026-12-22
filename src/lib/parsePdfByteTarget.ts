/** Canonical single-file Compress PDF input. The UI uses 1 KB = 1024 B.
 * Parse decimal text exactly so we never round up the user's byte limit. */
export type PdfByteTarget =
  | { kind: 'manual' }
  | { kind: 'target'; maxBytes: number }
  | { kind: 'invalid'; message: string };

export function parsePdfByteTarget(raw: string): PdfByteTarget {
  const input = raw.trim();
  const parts = input.length <= 29 ? /^(\d{1,16})(?:\.(\d{1,12}))?$/.exec(input) : null;
  if (!parts) return { kind: 'invalid', message: 'Enter a decimal size in KB, such as 0.5, or 0 for manual.' };
  const fraction = parts[2] || '';
  const denominator = BigInt(10) ** BigInt(fraction.length);
  const decimal = BigInt(parts[1]) * denominator + BigInt(fraction || '0');
  if (decimal === BigInt(0)) return { kind: 'manual' };
  const bytes = (decimal * BigInt(1024)) / denominator;
  if (bytes < BigInt(1) || bytes > BigInt(Number.MAX_SAFE_INTEGER)) {
    return { kind: 'invalid', message: 'The target must represent a supported whole-byte size of at least 1 B.' };
  }
  return { kind: 'target', maxBytes: Number(bytes) };
}
