'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { MODEL_CATALOG, CATALOGUE_DATE } from '@/lib/pricing/catalog';
import { listProviders } from '@/lib/pricing/queries';
import { AIIntake } from './ai-intake';
import { type AIReview, type IntakeField } from '@/lib/intake/ai-schema';
import { addDraft, cacheGroups, cacheSupport, calculateDrafts, draftModel, editDrafts, EMPTY_CACHE, errorId, exampleDraft, fieldErrors, inputId, MAX_ROWS, modelPriceNote, newDraft, removeDraft, restoreDrafts, serializeDrafts, STORAGE_KEY, updateCache, type CacheDraft, type NumericField, type WorkloadDraft } from '@/lib/intake/draft';
import type { OptimisationResult, ValidationError } from '@/lib/cost-engine';
import { TASKS, type Provider } from '@/types/models';
import { formatUsd } from '@/lib/demo/sample-analysis';

const taskLabels = { chat: 'Chat', 'classification-extraction': 'Classification / extraction', summarisation: 'Summarisation', 'code-generation': 'Code generation', 'rag-qa': 'RAG / Q&A', agentic: 'Agentic / multi-step' };
const numericLabels: Record<NumericField, string> = { monthlyRequests: 'Monthly requests', inputTokens: 'Average input tokens', outputTokens: 'Average output tokens (including reasoning)', repeatedPrefixPercent: 'Repeated prefix (%)', batchEligiblePercent: 'Batch-eligible requests (%)' };
const providerLabels: Record<Provider, string> = { openai: 'OpenAI', anthropic: 'Anthropic', google: 'Google Gemini', mistral: 'Mistral', deepseek: 'DeepSeek', groq: 'Groq' };
const numericHelp: Record<NumericField, string> = {
  monthlyRequests: 'Nonnegative whole requests per month. Use one row for a workload with consistent token sizes.',
  inputTokens: 'Average prompt tokens per request, including instructions and retrieved context. Use a nonnegative whole number without commas.',
  outputTokens: 'Average billed response tokens, including reasoning tokens. Input plus output must fit the model’s context.',
  repeatedPrefixPercent: '0–100% of input shared at the beginning of requests. Repetition alone does not imply cache hits.',
  batchEligiblePercent: '0–100% of requests that can use an eligible asynchronous, up-to-24-hour processing window.',
};
type ControlProps = { id: string; 'aria-invalid': boolean; 'aria-describedby': string };

function Field({ rowId, name, label, help, errors, children, checkbox = false, ai }: { readonly rowId: string; readonly name: string; readonly label: string; readonly help: string; readonly errors: readonly ValidationError[]; readonly children: (props: ControlProps) => ReactNode; readonly checkbox?: boolean; readonly ai?: AIReview | undefined }) {
  const id = inputId(rowId, name), messages = fieldErrors(errors, rowId, name);
  const control = children({ id, 'aria-invalid': messages.length > 0, 'aria-describedby': `${id}-help${messages.length ? ` ${errorId(rowId, name)}` : ''}` });
  return <div className={`intake-field${checkbox ? ' checkbox-field' : ''}`}>
    {checkbox && control}<label htmlFor={id}>{label}</label>{!checkbox && control}
    <p id={`${id}-help`} className="field-help">{help}{ai?.fields[name as IntakeField] && <span className={`ai-provenance ai-${ai.fields[name as IntakeField].status}`}><strong>{ai.fields[name as IntakeField].status === 'explicit' ? 'AI-read from your description' : ai.fields[name as IntakeField].status === 'inferred' ? 'AI-estimated' : ai.fields[name as IntakeField].status === 'edited' ? 'User-edited' : 'Missing / uncertain'}</strong>: {ai.fields[name as IntakeField].note}</span>}</p>
    {messages.length > 0 && <p id={errorId(rowId, name)} className="field-error">{messages.map(error => error.message).join(' ')}</p>}
  </div>;
}

function focusControl(id: string): boolean {
  const control = document.getElementById(id);
  if (!(control instanceof HTMLElement) || control.hasAttribute('disabled')) return false;
  const disclosure = control.closest('details');
  if (disclosure) disclosure.open = true;
  control.focus();
  return document.activeElement === control;
}

export function WorkloadForm() {
  const [rows, setRows] = useState<readonly WorkloadDraft[]>([newDraft('workload-1')]);
  const [ready, setReady] = useState(false);
  const [storageNote, setStorageNote] = useState('Loading any draft saved in this browser…');
  const [result, setResult] = useState<OptimisationResult | null>(null);
  const [dirty, setDirty] = useState(false);
  const [hadStoredDraft, setHadStoredDraft] = useState(false);
  const [actionNote, setActionNote] = useState('');
  const [pendingFocus, setPendingFocus] = useState<string | null>(null);
  const summaryRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    try {
      const saved = restoreDrafts(localStorage.getItem(STORAGE_KEY));
      setHadStoredDraft(saved.status !== 'empty');
      if (saved.status === 'restored') setRows(saved.rows);
      setStorageNote(saved.status === 'invalid' ? 'The saved draft could not be read. It is left unchanged until you edit or clear this form.' : saved.status === 'restored' ? 'Your browser draft has been restored.' : 'Edits will be saved automatically in this browser.');
    } catch { setHadStoredDraft(true); setStorageNote('Browser storage is unavailable. You can calculate, but edits will not survive a reload.'); }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || !dirty) return;
    try { localStorage.setItem(STORAGE_KEY, serializeDrafts(rows)); setStorageNote('Draft saved automatically in this browser.'); }
    catch { setStorageNote('Could not save the draft. You can still calculate; keep this page open to retain edits.'); }
  }, [rows, ready, dirty]);

  useEffect(() => {
    if (result?.status !== 'error') return;
    const invalid = formRef.current?.querySelectorAll<HTMLElement>('[aria-invalid="true"]') ?? [];
    const focused = Array.from(invalid).some(control => !control.matches(':disabled') && focusControl(control.id));
    if (!focused) summaryRef.current?.focus();
  }, [result]);

  useEffect(() => {
    if (pendingFocus && ready) { focusControl(pendingFocus); setPendingFocus(null); }
  }, [rows, pendingFocus, ready]);

  function update(id: string, patch: Partial<WorkloadDraft>) {
    setRows(previous => editDrafts(previous, id, patch));
    setResult(null);
    setDirty(true);
    setActionNote('Workload changed. Previous results are cleared; reconfirm any optional cache estimates.');
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResult(calculateDrafts(rows));
  }
  const errors = result?.status === 'error' ? result.errors : [];

  function loadExample() {
    if (dirty || hadStoredDraft || rows.some(row => row.modelId || row.monthlyRequests || row.inputTokens || row.outputTokens) || rows.length > 1) {
      if (!window.confirm('Replace this browser draft with the example workload? Existing entries will be replaced.')) return;
    }
    const example = exampleDraft();
    setRows([example]); setResult(null); setDirty(true); setPendingFocus(inputId(example.id, 'provider'));
    setActionNote('Example workload loaded. These are illustrative inputs; replace them with your actual usage. Optional caching is off.');
  }
  function clearDraft() {
    if (!window.confirm('Clear all workload entries and the draft saved in this browser? This cannot be undone.')) return;
    setRows([newDraft('workload-1')]); setResult(null); setDirty(false); setPendingFocus('workload-1-provider');
    setActionNote('Form reset. Enter your workload or load an example.');
    try { localStorage.removeItem(STORAGE_KEY); setHadStoredDraft(false); setStorageNote('Saved draft cleared. New edits will be saved in this browser.'); }
    catch { setStorageNote('The form was reset, but browser storage could not be cleared. The older draft may return on reload.'); }
  }

  return <div className="intake">
    <AIIntake onManual={() => focusControl(inputId(rows[0]?.id ?? 'workload-1', 'provider'))} onImport={extracted => {
      if (!ready) return false;
      if ((dirty || hadStoredDraft || rows.length > 1 || rows.some(row => row.modelId || row.monthlyRequests || row.inputTokens || row.outputTokens || row.ai)) && !window.confirm('Replace the current workload draft with AI suggestions? Existing entries and cache assumptions will be discarded.')) return false;
      setRows(extracted); setResult(null); setDirty(true); setPendingFocus(inputId(extracted[0]?.id ?? '', 'provider'));
      setActionNote('AI suggestions require review. Missing fields remain blank; token estimates are not measured usage.'); return true;
    }} />
    <p role="status" className="intake-note">{storageNote} Drafts use localStorage on this device; do not enter sensitive information on a shared device.</p>
    <form ref={formRef} noValidate onSubmit={submit} aria-label="Multi-workload cost analysis">
      <div className="intake-toolbar"><button type="button" className="button button-secondary" disabled={!ready} onClick={loadExample}>Load example workload</button><button type="button" className="button button-secondary" disabled={!ready} onClick={clearDraft}>Clear saved draft</button><span>{rows.length} / {MAX_ROWS} workloads</span></div>
      {actionNote && <p role="status" className="intake-note">{actionNote}</p>}
      {result?.status === 'error' && <section ref={summaryRef} className="intake-error-summary" role="alert" tabIndex={-1} aria-labelledby="intake-errors"><h2 id="intake-errors">Check {result.errors.length} {result.errors.length === 1 ? 'value' : 'values'} before calculating</h2><ul>{result.errors.map(error => {
        const position = rows.findIndex(row => row.id === error.lineId), id = error.lineId ? inputId(error.lineId, error.field) : null;
        return <li key={`${error.lineId}:${error.field}:${error.message}`}>{id ? <a href={`#${id}`} onClick={event => { event.preventDefault(); focusControl(id); }}>{position >= 0 ? `Workload ${position + 1}: ` : ''}{error.message}</a> : error.message}</li>;
      })}</ul></section>}
      {rows.map((row, index) => {
        const models = MODEL_CATALOG.filter(model => model.provider === row.provider);
        const selected = draftModel(row);
        return <fieldset key={row.id} className="surface workload-row" disabled={!ready}>
          <legend>Workload {index + 1}</legend>
          <div className="row-actions"><button type="button" className="button button-secondary" disabled={rows.length === 1} aria-label={`Remove workload ${index + 1}`} onClick={() => {
            const remaining = removeDraft(rows, row.id);
            setRows(remaining); setResult(null); setDirty(true);
            const neighbour = remaining[Math.max(0, index - 1)];
            if (neighbour) setPendingFocus(inputId(neighbour.id, 'provider'));
            setActionNote('Workload removed. Other entries are preserved; reconfirm optional cache estimates.');
          }}>Remove workload</button></div>
          <div className="intake-grid">
            <Field ai={row.ai} rowId={row.id} name="provider" label="Provider" help="The API host you pay, which may differ from the model creator. Changing provider clears the model selection." errors={errors}>{props => <select {...props} value={row.provider} onChange={event => update(row.id, { provider: event.target.value as Provider })}><option value="">Choose a provider</option>{listProviders().map(provider => <option key={provider} value={provider}>{providerLabels[provider]}</option>)}</select>}</Field>
            <Field ai={row.ai} rowId={row.id} name="modelId" label="Current model" help={modelPriceNote(row)} errors={errors}>{props => <select {...props} required value={row.modelId} onChange={event => update(row.id, { modelId: event.target.value })}><option value="">Choose a model</option>{row.modelId && !selected && <option value={row.modelId}>Unavailable saved model: {row.modelId}</option>}{models.map(model => <option key={model.key} value={model.modelId} disabled={model.status !== 'available' || model.pricing.status !== 'verified'}>{model.displayName}{model.status !== 'available' || model.pricing.status !== 'verified' ? ' — unavailable pricing / restricted' : ' — verified snapshot'}</option>)}</select>}</Field>
            {(Object.keys(numericLabels) as NumericField[]).map(field => <Field key={field} ai={row.ai} rowId={row.id} name={field} label={numericLabels[field]} help={numericHelp[field]} errors={errors}>{props => <input {...props} type="text" required inputMode={field.endsWith('Percent') ? 'decimal' : 'numeric'} autoComplete="off" value={row[field]} onChange={event => update(row.id, { [field]: event.target.value })} />}</Field>)}
            <Field ai={row.ai} rowId={row.id} name="task" label="Task" help="Quality evidence is specific to the work. A model good at coding may not have reliable RAG evidence." errors={errors}>{props => <select {...props} value={row.task} onChange={event => update(row.id, { task: event.target.value as WorkloadDraft['task'] })}><option value="">Choose a task</option>{TASKS.map(task => <option key={task} value={task}>{taskLabels[task]}</option>)}</select>}</Field>
            <Field ai={row.ai} rowId={row.id} name="qualityRequirement" label="Quality requirement" help="Frontier requires benchmarks; good enough permits capable models; cheapest also permits basic bounded tasks. Uncertain placements never qualify." errors={errors}>{props => <select {...props} value={row.qualityRequirement} onChange={event => update(row.id, { qualityRequirement: event.target.value as WorkloadDraft['qualityRequirement'] })}><option value="">Choose a quality requirement</option><option value="must-stay-frontier">Must stay frontier</option><option value="good-enough">Good enough is fine</option><option value="cheapest-that-works">Cheapest that works</option></select>}</Field>
            {row.provider === 'deepseek' && <Field ai={row.ai} rowId={row.id} name="pricingPeriod" label="DeepSeek pricing period" help="Choose using the provider’s UTC peak windows and Chinese public holidays. Split peak and off-peak usage into separate rows." errors={errors}>{props => <select {...props} value={row.pricingPeriod} required onChange={event => update(row.id, { pricingPeriod: event.target.value as WorkloadDraft['pricingPeriod'] })}><option value="">Choose the applicable period</option><option value="peak">Peak (all requests assumed peak)</option><option value="off-peak">Off-peak (all requests assumed off-peak)</option></select>}</Field>}
          </div>
          {row.ai && <ul className="intake-warning">{row.ai.warnings.map(note => <li key={note}>{note}</li>)}</ul>}
          {row.modelId && (!selected || selected.status !== 'available' || selected.pricing.status !== 'verified') && <p className="intake-warning">This model has no usable verified price. Choose another model to calculate.</p>}
        </fieldset>;
      })}
      <div className="utility-actions"><button className="button button-secondary" type="button" disabled={!ready || rows.length >= MAX_ROWS} onClick={() => {
        const id = crypto.randomUUID(); setRows(previous => addDraft(previous, id)); setResult(null); setDirty(true); setPendingFocus(inputId(id, 'provider'));
        setActionNote('Workload added. Existing entries are preserved; reconfirm optional cache estimates.');
      }}>Add workload</button></div>
      {rows.length >= MAX_ROWS && <p role="status" className="intake-note">Maximum of {MAX_ROWS} workloads reached. Remove a row to add another.</p>}
      <details className="surface advanced-assumptions"><summary>Advanced optimisation assumptions</summary><div>
        <p className="intake-note">Optional caching is OFF until you enter and confirm model-wide estimates. These estimates apply to every workload where that model is evaluated, including replacement candidates. They are not measured or guaranteed. Workload edits revoke confirmations.</p>
        {cacheGroups(rows).length === 0 && <p>Choose a model to see its cache eligibility and requirements.</p>}
        {cacheGroups(rows).map(owner => {
          const model = draftModel(owner), support = cacheSupport(model), cache = owner.cache ?? EMPTY_CACHE;
          const change = (patch: Partial<CacheDraft>) => { setRows(previous => updateCache(previous, owner, patch)); setResult(null); setDirty(true); };
          return <fieldset key={`${owner.provider}:${owner.modelId}`} className="cache-model" disabled={!ready || support.status === 'unavailable'}><legend>{model?.displayName ?? owner.modelId}</legend>
            {support.status === 'unavailable' ? <p>{support.reason}</p> : <>
              <p className="field-help">Minimum eligible prefix: {support.minimum === null ? 'not published; measured eligibility confirmation required' : `${support.minimum.toLocaleString('en-US')} tokens`}. M2 checks actual prefix eligibility, warm-up costs and cache/batch compatibility.</p>
              {model?.pricing.cache.status === 'supported' && <><ul className="field-help">{model.pricing.cache.details.requirements.map(requirement => <li key={requirement}>{requirement}</li>)}</ul><a href={model.pricing.cache.source.url} className="intake-source">Official cache conditions</a></>}
              <div className="intake-grid">
                <Field rowId={owner.id} name="cache.mechanism" label="Cache mechanism" help="Choose only a mechanism supported by this model. No universal mechanism is assumed." errors={errors}>{props => <select {...props} value={cache.mechanism} onChange={event => change({ mechanism: event.target.value as CacheDraft['mechanism'] })}><option value="">Choose a mechanism</option>{support.mechanisms.map(mechanism => <option key={mechanism} value={mechanism}>{mechanism}</option>)}</select>}</Field>
                <Field rowId={owner.id} name="cache.hitRatePercent" label="Estimated cache-hit percentage" help="0–100% of requests expected to hit an eligible prefix. This is an estimate, not an observed hit rate; M2 still charges cold misses." errors={errors}>{props => <input {...props} inputMode="decimal" value={cache.hitRatePercent} onChange={event => change({ hitRatePercent: event.target.value })} />}</Field>
                <Field rowId={owner.id} name="cache.retentionSeconds" label="Cache retention (seconds)" help={support.retentions.length ? 'Choose a published write tariff. Different lifetimes can have different write costs.' : `Enter your assumed lifetime, at most ${support.maximum ?? 'the documented number of'} seconds. Implicit/automatic retention is best effort.`} errors={errors}>{props => support.retentions.length ? <select {...props} value={cache.retentionSeconds} onChange={event => change({ retentionSeconds: event.target.value })}><option value="">Choose a published retention</option>{support.retentions.map(seconds => <option key={seconds} value={seconds}>{seconds.toLocaleString('en-US')} seconds</option>)}</select> : <input {...props} inputMode="numeric" value={cache.retentionSeconds} onChange={event => change({ retentionSeconds: event.target.value })} />}</Field>
                <Field rowId={owner.id} name="cache.maxReuseGapSeconds" label="Maximum reuse gap (seconds)" help="Nonnegative whole seconds between prefix reuse. It must not exceed your selected retention." errors={errors}>{props => <input {...props} inputMode="numeric" value={cache.maxReuseGapSeconds} onChange={event => change({ maxReuseGapSeconds: event.target.value })} />}</Field>
              </div>
              {support.minimum === null && <Field rowId={owner.id} name="cache.prefixEligibilityConfirmed" label="I have verified prefix eligibility using provider documentation or usage logs" help="This confirms prefix eligibility only. It does not turn an estimated hit rate into a measurement." checkbox errors={errors}>{props => <input {...props} type="checkbox" checked={cache.prefixEligibilityConfirmed} onChange={event => change({ prefixEligibilityConfirmed: event.target.checked })} />}</Field>}
              <Field rowId={owner.id} name="cache.confirmed" label={`I confirm these estimates for all traffic evaluated on ${model?.displayName ?? owner.modelId}`} help="Includes replacement candidates in all rows. Checking this enables optional caching with these assumptions; changing a workload requires reconfirmation." checkbox errors={errors}>{props => <input {...props} type="checkbox" checked={cache.confirmed} onChange={event => change({ confirmed: event.target.checked })} />}</Field>
              {!cache.confirmed && <p className="field-help">Not confirmed: caching calculations for this model remain off. You can still calculate without them.</p>}
            </>}
          </fieldset>;
        })}
        <p className="intake-note"><strong>Routing is disabled.</strong> M2 requires fixed-schema classification, quality-eligible targets, explicit opt-in and evidence that the easy-request classifier was validated. This form does not collect classifier validation evidence, so it does not assert one exists.</p>
      </div></details>
      {rows.find(row => row.ai) && (() => {
        const owner = rows.find(row => row.ai)!;
        return <div className="surface ai-review"><Field rowId={owner.id} name="ai.reviewed" label="I have reviewed all AI-extracted values and assumptions" help="Check every workload, replace estimates where needed and complete missing fields. AI-read values also need verification. Edits or reloads require confirmation again." errors={errors} checkbox>{props => <input {...props} type="checkbox" checked={rows.every(row => !row.ai || row.ai.reviewed)} onChange={event => { const reviewed = event.target.checked; setRows(previous => previous.map(row => row.ai ? { ...row, ai: { ...row.ai, reviewed } } : row)); setResult(null); setDirty(true); }} />}</Field></div>;
      })()}
      <div className="utility-actions"><button type="submit" className="button button-primary" disabled={!ready}>Calculate savings</button></div>
      <p className="intake-note">Up to {MAX_ROWS} workloads. Pricing snapshot: {CATALOGUE_DATE}, not a live feed. Global text tokens only; tools, multimodal and regional/premium fees are excluded. Meterline discount is OFF. Unsupported cache/batch combinations are never assumed.</p>
    </form>
    {result?.status === 'success' && <section className="surface intake-results" aria-live="polite" aria-labelledby="intake-results"><h2 id="intake-results">Your estimated savings</h2><dl className="intake-totals"><div><dt>Baseline monthly spend</dt><dd>{formatUsd(result.totals.baselineMonthlyCost)}</dd></div><div><dt>Optimised monthly spend</dt><dd>{formatUsd(result.totals.optimisedMonthlyCost)}</dd></div><div><dt>Annual savings</dt><dd>{formatUsd(result.totals.annualSavings)}</dd></div></dl>
      {result.totals.savings.independent === 0 && <p>No defensible independent saving was found. The original configuration is retained.</p>}
      <ul>{result.lines.map((line, index) => <li key={line.id}>Workload {index + 1}: {formatUsd(line.baselineMonthlyCost)} → {formatUsd(line.optimisedMonthlyCost)} / month. {line.rationale}</li>)}</ul>
      <details><summary>Assumptions and unavailable optimisations</summary><ul>{[...new Set([...result.assumptions, ...result.lines.flatMap(line => [...line.limitations, ...line.strategy.caching.reasons, ...line.strategy.batch.reasons, ...line.replacement.reasons])])].map(note => <li key={note}>{note}</li>)}</ul></details>
      <p className="intake-note">Estimates can differ from invoices. Equal token counts do not guarantee equal quality. Results are not saved as public reports.</p>
    </section>}
  </div>;
}
