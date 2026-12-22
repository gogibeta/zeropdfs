/** Merge PDF only. Blank/all selects the complete document. An explicit
 * selection is a set in source-page order, never a best-effort filter. */
export function mergePageIndices(input: string, count: number, fileNumber: number): number[] {
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new Error('PDF #' + fileNumber + ' has no readable pages.');
  }
  const text = input.trim();
  if (!text || text.toLowerCase() === 'all') {
    return Array.from({ length: count }, (_, i) => i);
  }

  // Check every endpoint before expanding even one interval. Coalesce
  // overlaps while walking so repeat ranges cannot multiply the page work.
  const intervals = text.split(',').map((token): [number, number] => {
    const m = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(token.trim());
    const first = Number(m?.[1]);
    const last = Number(m?.[2] ?? m?.[1]);
    if (!m || first < 1 || last > count || first > last) {
      throw new Error('PDF #' + fileNumber + ': invalid page range. Choose pages 1 to ' + count
        + ' using numbers or ascending ranges separated by commas, or leave blank for all pages.');
    }
    return [first, last];
  });

  const indices: number[] = [];
  let next = 1;
  for (const [first, last] of intervals.sort((a, b) => a[0] - b[0])) {
    for (let p = Math.max(next, first); p <= last; p++) indices.push(p - 1);
    next = Math.max(next, last + 1);
  }
  return indices;
}

/** A generation identifies one immutable input snapshot. Revocation belongs to
 * that publication, not a filename, byte string, or the global download bar. */
export function createMergeOutput() {
  let generation = 0;
  let revoke: (() => void) | undefined;
  return {
    snapshot() { return generation; },
    retire() {
      const token = ++generation;
      const previous = revoke;
      revoke = undefined;
      previous?.();
      return token;
    },
    current(token: number) {
      return generation === token;
    },
    publish(token: number, send: () => () => void) {
      if (generation !== token) return false;
      const release = send();
      // A ready-event subscriber can edit the form synchronously in send().
      if (generation !== token) {
        release();
        return false;
      }
      revoke = release;
      return true;
    },
  };
}
