import React from 'react';
import { CopyBtn, DlBtn, Field, Output, inputCls, useLocal120 } from './DevRelPrimitives';

/* ---- Subtitle Case Converter ---- */
const SRT_EX176 = '1\n00:00:01,000 --> 00:00:03,500\nWELCOME BACK TO THE CHANNEL.\n\n2\n00:00:04,000 --> 00:00:06,250\ntoday we FIX the audio sync.\n\n3\n00:00:07,000 --> 00:00:09,000\nEVERY CUE KEEPS ITS TIMING.\n';
function subtitleCase176(text: string, mode: string) {
  let cues = 0;
  const conv = (line: string) => {
    if (mode === 'upper') return line.toUpperCase();
    if (mode === 'lower') return line.toLowerCase();
    if (mode === 'title') return line.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
    return line.toLowerCase().replace(/(^\s*[a-z])|([.!?]\s+[a-z])/g, (m) => m.toUpperCase()).replace(/\bi\b/g, 'I');
  };
  const out = text.split('\n').map((line) => {
    const t = line.trim();
    if (!t || /^\d+$/.test(t) || t.includes('-->') || /^WEBVTT/i.test(t)) { if (t.includes('-->')) cues++; return line; }
    return conv(line);
  }).join('\n');
  return { out, cues };
}
function SubtitleCaseTool176() {
  const [st, setSt] = useLocal120('zp-subtitle-case-176', { text: SRT_EX176, mode: 'sentence' });
  const set = (k: string, v: any) => setSt({ ...st, [k]: v });
  const { out, cues } = subtitleCase176(String(st.text || ''), String(st.mode || 'sentence'));
  const isVtt = /^\s*WEBVTT/.test(String(st.text || ''));
  return (
    <div className="space-y-4">
      <p className="text-sm">Fix SHOUTING or all-lowercase subtitles: convert only the cue text to sentence, title, upper or lower case — timestamps and numbering are never touched.</p>
      <p className="text-sm" role="status"><strong>Converted — {cues} cues to {st.mode} case</strong>.</p>
      <Field label="Case style">
        <select className={inputCls} value={st.mode} onChange={(e) => set('mode', e.target.value)}>
          <option value="sentence">Sentence case</option>
          <option value="title">Title Case</option>
          <option value="upper">UPPERCASE</option>
          <option value="lower">lowercase</option>
        </select>
      </Field>
      <Field label="Subtitles (SRT or WebVTT)"><textarea className={inputCls} rows={9} value={st.text} onChange={(e) => set('text', e.target.value)} /></Field>
      <Output label="Converted subtitles" text={out} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={out} label="Copy converted subtitles" />
        <DlBtn text={out} filename={isVtt ? 'subtitles-case.vtt' : 'subtitles-case.srt'} label="Download converted file" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setSt({ text: SRT_EX176, mode: 'sentence' })}>Reset with the example</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Saved in this browser only; nothing is uploaded.</p>
    </div>
  );
}

export default SubtitleCaseTool176;
