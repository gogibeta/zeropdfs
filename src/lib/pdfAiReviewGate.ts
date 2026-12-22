/**
 * In-memory, one-use consent for Chat/Summarize PDF only. A review captures
 * the exact source identity, question, prompt and provider configuration.
 * No provider credential or review is stored or logged by this gate.
 */
export interface PdfAiProvider {
  name: string;
  endpoint: string;
  model: string;
  credentialNote: string;
  /** Private in-memory comparison of the selected connection, never displayed. */
  fingerprint: string;
  send(prompt: string): Promise<string>;
}
export interface PdfAiContext<F extends object> {
  file: F;
  question: string;
}
export interface PdfAiReview<F extends object> {
  readonly context: PdfAiContext<F>;
  readonly provider: PdfAiProvider;
  readonly prompt: string;
  readonly textCount: number;
}
export function createPdfAiReviewGate<F extends object>() {
  let version = 0;
  let pending: PdfAiReview<F> | null = null;
  function invalidate() { version++; pending = null; return version; }
  function sameContext(a: PdfAiContext<F>, b: PdfAiContext<F>) {
    return a.file === b.file && a.question === b.question;
  }
  return {
    invalidate,
    isCurrent(token: number) { return token === version; },
    prepare(token: number, context: PdfAiContext<F>, provider: PdfAiProvider, fullText: string, chat: boolean) {
      if (token !== version || pending) return null;
      const text = fullText.slice(0, 28000);
      const prompt = chat ? `Document content:\n${text}\n\nQuestion: ${context.question}` : `Summarize this PDF clearly in bullet points:\n\n${text}`;
      pending = Object.freeze({ context: Object.freeze({ ...context }), provider: Object.freeze({ ...provider }), prompt, textCount: text.length });
      return pending;
    },
    take(review: PdfAiReview<F>, context: PdfAiContext<F> | null, provider: PdfAiProvider | null) {
      if (pending !== review) return null;
      const valid = !!context && !!provider && sameContext(review.context, context) && review.provider.fingerprint === provider.fingerprint;
      const resultToken = invalidate(); // Consume even when inputs no longer match.
      return valid ? { review, resultToken } : null;
    },
  };
}
