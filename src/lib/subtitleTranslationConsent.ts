export const subtitleTranslationHost = 'translate.argosopentech.com';
const endpoint = 'https://' + subtitleTranslationHost + '/translate';
export const translationLanguages: Record<string, string> = {
  Spanish: 'es', French: 'fr', German: 'de', Hindi: 'hi', Bengali: 'bn',
  Portuguese: 'pt', Japanese: 'ja', Korean: 'ko', Arabic: 'ar', Chinese: 'zh',
};
type Cue = Readonly<{ id: number; start: string; end: string; text: string }>;
export interface SubtitleReview {
  readonly target: string;
  readonly count: number;
}
type Pending = {
  original: readonly Cue[];
  snapshot: readonly Cue[];
  code: string;
  acknowledged: boolean;
};
const reviews = new WeakMap<SubtitleReview, Pending>();
type Transport = (url: string, options: RequestInit) => Promise<Pick<Response, 'ok' | 'status' | 'json'>>;
const matches = (a: Cue, b: Cue) =>
  a.id === b.id && a.start === b.start && a.end === b.end && a.text === b.text;

export function reviewSubtitleTranslation(cues: readonly Cue[], target: string): SubtitleReview | undefined {
  const code = Object.hasOwn(translationLanguages, target) ? translationLanguages[target] : undefined;
  const count = cues.filter(c => c.text.trim().length > 0).length;
  if (!code || !count) return undefined;
  const review = Object.freeze({ target, count });
  reviews.set(review, { original: cues, snapshot: cues.map(c => ({ ...c })), code, acknowledged: false });
  return review;
}

export function acknowledgeSubtitleTranslation(review: SubtitleReview, acknowledged: boolean) {
  const entry = reviews.get(review);
  if (entry) entry.acknowledged = acknowledged === true;
}
export function cancelSubtitleTranslation(review: SubtitleReview) { reviews.delete(review); }

export async function sendReviewedSubtitleTranslation(
  review: SubtitleReview, cues: readonly Cue[], target: string, signal: AbortSignal, request: Transport,
) {
  const entry = reviews.get(review);
  if (!entry?.acknowledged) throw new Error('Review and acknowledge which subtitle text will be sent first.');
  reviews.delete(review);
  if (entry.original !== cues || review.target !== target || entry.snapshot.length !== cues.length
    || entry.snapshot.some((c, i) => !matches(c, cues[i]))) {
    throw new Error('The subtitle text or language changed. Review the new selection before sending.');
  }
  const next = entry.snapshot.map(c => ({ ...c }));
  for (const cue of next) {
    signal.throwIfAborted();
    if (!cue.text.trim()) continue;
    const options: RequestInit = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: cue.text, source: 'auto', target: entry.code, format: 'text' }),
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      signal,
    };
    const response = await request(endpoint, options);
    signal.throwIfAborted();
    if (!response.ok) throw new Error('The translation service returned HTTP ' + response.status + '. It may be unavailable or rate-limited.');
    const data: unknown = await response.json();
    signal.throwIfAborted();
    const text = data && typeof data === 'object' && 'translatedText' in data ? data.translatedText : undefined;
    if (typeof text !== 'string' || !text.trim()) throw new Error('The service did not return text for one cue.');
    cue.text = text;
  }
  signal.throwIfAborted();
  return { cues: next, count: review.count };
}
