'use client';

import { useEffect, useRef, useState } from 'react';
import { EXTRACTION_EXAMPLE, extractionSchema, MAX_DESCRIPTION } from '@/lib/intake/ai-schema';
import { normaliseExtraction } from '@/lib/intake/extraction';
import type { WorkloadDraft } from '@/lib/intake/draft';

export function AIIntake({ onImport, onManual }: { readonly onImport: (rows: readonly WorkloadDraft[]) => boolean; readonly onManual: () => void }) {
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('Optional AI extraction. Manual entry works without an AI key.');
  const [candidate, setCandidate] = useState<readonly WorkloadDraft[] | null>(null);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  async function extract() {
    if (busy || !description.trim() || description.length > MAX_DESCRIPTION) return;
    const controller = new AbortController(); active.current = controller;
    const timer = setTimeout(() => controller.abort(), 15000);
    setBusy(true); setCandidate(null); setMessage('Extracting suggested fields. Your manual rows are unchanged.');
    try {
      const response = await fetch('/api/intake/extract', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ description }), signal: controller.signal });
      const body: unknown = await response.json();
      if (!response.ok || typeof body !== 'object' || body === null || !('status' in body) || body.status !== 'success' || !('data' in body)) {
        const known = typeof body === 'object' && body !== null && 'message' in body && typeof body.message === 'string' && body.message.length <= 300 ? body.message : 'AI extraction is unavailable. Keep your description and use manual entry.';
        setMessage(known); return;
      }
      const parsed = extractionSchema.safeParse(body.data);
      if (!parsed.success) { setMessage('The AI response could not be read. Existing rows are unchanged; please use manual entry.'); return; }
      const rows = normaliseExtraction(parsed.data, description, `ai-${crypto.randomUUID()}`);
      setCandidate(rows); setMessage(`${rows.length} suggested ${rows.length === 1 ? 'workload is' : 'workloads are'} ready. Review in the editable form before calculating.`);
    } catch {
      setMessage(controller.signal.aborted ? 'Extraction timed out. Your description and manual rows are unchanged. Try again or use manual entry.' : 'The AI service could not be reached. Your description and manual rows are unchanged.');
    } finally { clearTimeout(timer); setBusy(false); active.current = null; }
  }
  return <section className="surface ai-intake" aria-labelledby="ai-intake-title" aria-busy={busy}>
    <h2 id="ai-intake-title">Describe your workload</h2>
    <p id="ai-description-help" className="field-help">AI suggests editable fields, never prices or savings. Unknown values stay blank. Extraction sends this text to OpenAI; do not include secrets or personal data. The description is not saved in your browser draft.</p>
    <label htmlFor="ai-description">Your LLM usage in plain English</label>
    <textarea id="ai-description" rows={5} maxLength={MAX_DESCRIPTION} aria-describedby="ai-description-help ai-description-count" value={description} disabled={busy} onChange={event => { setDescription(event.target.value); setCandidate(null); setMessage('Description changed. Extract again to review new suggestions. Manual rows are unchanged.'); }} />
    <p id="ai-description-count" className="field-help">{description.length} / {MAX_DESCRIPTION} characters</p>
    <details><summary>Example description</summary><p>{EXTRACTION_EXAMPLE}</p><button className="button button-secondary" type="button" disabled={busy} onClick={() => { if (!description || window.confirm('Replace the description with the example? Manual workload rows will be kept.')) { setDescription(EXTRACTION_EXAMPLE); setCandidate(null); } }}>Use example description</button></details>
    <div className="intake-toolbar"><button className="button button-primary" type="button" disabled={busy || !description.trim()} onClick={() => void extract()}>{busy ? 'Extracting workload…' : 'Extract workload'}</button><button className="button button-secondary" type="button" onClick={onManual}>Use manual entry</button></div>
    <p role="status" className="intake-note">{message}</p>
    {candidate && <button className="button button-secondary" type="button" onClick={() => { if (onImport(candidate)) { setCandidate(null); setMessage('Suggestions loaded into the form. Review highlighted values, fill blanks and confirm before calculating.'); } }}>Review in form</button>}
  </section>;
}
