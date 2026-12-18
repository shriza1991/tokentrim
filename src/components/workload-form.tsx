'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { MODEL_CATALOG, CATALOGUE_DATE } from '@/lib/pricing/catalog';
import { getModel, listProviders } from '@/lib/pricing/queries';
import { calculateDrafts, MAX_ROWS, newDraft, restoreDrafts, serializeDrafts, STORAGE_KEY, type NumericField, type WorkloadDraft } from '@/lib/intake/draft';
import type { OptimisationResult } from '@/lib/cost-engine';
import { TASKS, type Provider } from '@/types/models';
import { formatUsd } from '@/lib/demo/sample-analysis';

const taskLabels = { chat: 'Chat', 'classification-extraction': 'Classification / extraction', summarisation: 'Summarisation', 'code-generation': 'Code generation', 'rag-qa': 'RAG / Q&A', agentic: 'Agentic / multi-step' };
const numericLabels: Record<NumericField, string> = { monthlyRequests: 'Monthly requests', inputTokens: 'Average input tokens', outputTokens: 'Average output tokens (including reasoning)', repeatedPrefixPercent: 'Repeated prefix (%)', batchEligiblePercent: 'Batch-eligible requests (%)' };

export function WorkloadForm() {
  const [rows, setRows] = useState<readonly WorkloadDraft[]>([newDraft('workload-1')]);
  const [ready, setReady] = useState(false);
  const [storageNote, setStorageNote] = useState('Loading any draft saved in this browser…');
  const [result, setResult] = useState<OptimisationResult | null>(null);

  useEffect(() => {
    try {
      const saved = restoreDrafts(localStorage.getItem(STORAGE_KEY));
      if (saved.status === 'restored') setRows(saved.rows);
      setStorageNote(saved.status === 'invalid' ? 'The saved draft could not be read. A fresh form is shown.' : 'Draft saved automatically in this browser.');
    } catch { setStorageNote('Browser storage is unavailable. You can calculate, but edits will not survive a reload.'); }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(STORAGE_KEY, serializeDrafts(rows)); }
    catch { setStorageNote('Could not save the draft. You can still calculate; keep this page open to retain edits.'); }
  }, [rows, ready]);

  function update(id: string, patch: Partial<WorkloadDraft>) {
    setRows(previous => previous.map(row => row.id === id ? { ...row, ...patch } : row));
    setResult(null);
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResult(calculateDrafts(rows));
  }
  const errors = result?.status === 'error' ? result.errors : [];

  return <div className="intake">
    <p role="status" className="intake-note">{storageNote} Drafts use localStorage on this device; do not enter sensitive information on a shared device.</p>
    <form noValidate onSubmit={submit} aria-label="Multi-workload cost analysis">
      {rows.map((row, index) => {
        const models = MODEL_CATALOG.filter(model => model.provider === row.provider);
        const selected = getModel(row.provider, row.modelId);
        const fieldId = (field: string) => `${row.id}-${field}`;
        const invalid = (field: string) => errors.some(error => error.lineId === row.id && error.field === field);
        return <fieldset key={row.id} className="surface workload-row" disabled={!ready}>
          <legend>Workload {index + 1}</legend>
          <div className="row-actions"><button type="button" className="button button-secondary" disabled={rows.length === 1} aria-label={`Remove workload ${index + 1}`} onClick={() => { setRows(previous => previous.filter(item => item.id !== row.id)); setResult(null); }}>Remove workload</button></div>
          <div className="intake-grid">
            <label htmlFor={fieldId('provider')}>Provider<select id={fieldId('provider')} value={row.provider} onChange={event => update(row.id, { provider: event.target.value as Provider, modelId: '', pricingPeriod: '' })}>{listProviders().map(provider => <option key={provider} value={provider}>{provider === 'google' ? 'Google Gemini' : provider.charAt(0).toUpperCase() + provider.slice(1)}</option>)}</select></label>
            <label htmlFor={fieldId('modelId')}>Current model<select id={fieldId('modelId')} required value={row.modelId} aria-invalid={invalid('modelId')} onChange={event => update(row.id, { modelId: event.target.value })}><option value="">Choose a model</option>{row.modelId && !selected && <option value={row.modelId}>Unavailable saved model: {row.modelId}</option>}{models.map(model => <option key={model.key} value={model.modelId} disabled={model.status !== 'available' || model.pricing.status !== 'verified'}>{model.displayName}{model.status !== 'available' || model.pricing.status !== 'verified' ? ' — unavailable pricing / restricted' : ''}</option>)}</select></label>
            {(Object.keys(numericLabels) as NumericField[]).map(field => <label key={field} htmlFor={fieldId(field)}>{numericLabels[field]}<input id={fieldId(field)} type="number" min="0" max={field.endsWith('Percent') ? 100 : Number.MAX_SAFE_INTEGER} step={field.endsWith('Percent') ? 'any' : 1} required inputMode={field.endsWith('Percent') ? 'decimal' : 'numeric'} value={row[field]} aria-invalid={invalid(field)} onChange={event => update(row.id, { [field]: event.target.value })} /></label>)}
            <label htmlFor={fieldId('task')}>Task<select id={fieldId('task')} value={row.task} onChange={event => update(row.id, { task: event.target.value as WorkloadDraft['task'] })}>{TASKS.map(task => <option key={task} value={task}>{taskLabels[task]}</option>)}</select></label>
            <label htmlFor={fieldId('qualityRequirement')}>Quality requirement<select id={fieldId('qualityRequirement')} value={row.qualityRequirement} onChange={event => update(row.id, { qualityRequirement: event.target.value as WorkloadDraft['qualityRequirement'] })}><option value="must-stay-frontier">Must stay frontier</option><option value="good-enough">Good enough is fine</option><option value="cheapest-that-works">Cheapest that works</option></select></label>
            {row.provider === 'deepseek' && <label htmlFor={fieldId('pricingPeriod')}>DeepSeek pricing period<select id={fieldId('pricingPeriod')} value={row.pricingPeriod} required onChange={event => update(row.id, { pricingPeriod: event.target.value as WorkloadDraft['pricingPeriod'] })}><option value="">Choose the applicable period</option><option value="peak">Peak (all requests assumed peak)</option><option value="off-peak">Off-peak (all requests assumed off-peak)</option></select></label>}
          </div>
          {row.modelId && (!selected || selected.status !== 'available' || selected.pricing.status !== 'verified') && <p className="intake-warning">This model has no usable verified price. Choose another model to calculate.</p>}
        </fieldset>;
      })}
      <div className="utility-actions"><button className="button button-secondary" type="button" disabled={!ready || rows.length >= MAX_ROWS} onClick={() => { setRows(previous => [...previous, newDraft(crypto.randomUUID())]); setResult(null); }}>Add workload</button><button type="submit" className="button button-primary" disabled={!ready}>Calculate savings</button></div>
      <p className="intake-note">Up to {MAX_ROWS} workloads. Pricing snapshot: {CATALOGUE_DATE}. Meterline discount is OFF. Cache-hit and retention assumptions are not collected yet, so repeated-prefix share alone does not generate cache savings. Routing is not enabled.</p>
    </form>
    {result?.status === 'error' && <section className="surface intake-results" role="alert" aria-labelledby="intake-errors"><h2 id="intake-errors">Check these workload values</h2><ul>{result.errors.map((error, index) => { const position = rows.findIndex(row => row.id === error.lineId); return <li key={index}>{position >= 0 ? `Workload ${position + 1}: ` : ''}{error.field} — {error.message}</li>; })}</ul></section>}
    {result?.status === 'success' && <section className="surface intake-results" aria-live="polite" aria-labelledby="intake-results"><h2 id="intake-results">Your estimated savings</h2><dl className="intake-totals"><div><dt>Baseline monthly spend</dt><dd>{formatUsd(result.totals.baselineMonthlyCost)}</dd></div><div><dt>Optimised monthly spend</dt><dd>{formatUsd(result.totals.optimisedMonthlyCost)}</dd></div><div><dt>Annual savings</dt><dd>{formatUsd(result.totals.annualSavings)}</dd></div></dl>
      {result.totals.savings.independent === 0 && <p>No defensible independent saving was found. The original configuration is retained.</p>}
      <ul>{result.lines.map((line, index) => <li key={line.id}>Workload {index + 1}: {formatUsd(line.baselineMonthlyCost)} → {formatUsd(line.optimisedMonthlyCost)} / month. {line.rationale}</li>)}</ul>
      <details><summary>Assumptions and unavailable optimisations</summary><ul>{[...new Set([...result.assumptions, ...result.lines.flatMap(line => [...line.limitations, ...line.strategy.caching.reasons, ...line.strategy.batch.reasons, ...line.replacement.reasons])])].map(note => <li key={note}>{note}</li>)}</ul></details>
      <p className="intake-note">Estimates can differ from invoices. Equal token counts do not guarantee equal quality. Results are not saved as public reports.</p>
    </section>}
  </div>;
}
