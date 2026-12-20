'use client';

import { useEffect, useRef } from 'react';
import type { OptimisationResult } from '@/lib/cost-engine/types';
import type { WorkloadDraft } from '@/lib/intake/draft';
import { CATALOGUE_DATE } from '@/lib/pricing/catalog';
import { SavingsSummary } from './savings-summary';
import { SavingsBreakdown } from './savings-breakdown';
import { WorkloadResult } from './workload-result';
import { BackendActions } from './backend-actions';

export type SuccessfulResult = Extract<OptimisationResult, { status: 'success' }>;
export function ResultsDashboard({ result, workloads, meterlineEnabled, onMeterlineChange = () => undefined, onEdit = () => undefined, onRecalculate = () => undefined, focusSequence = 0, backendAvailable = false, readOnly = false, pricingDate = CATALOGUE_DATE }: {
  readonly result: SuccessfulResult; readonly workloads: readonly WorkloadDraft[]; readonly meterlineEnabled: boolean;
  readonly onMeterlineChange?: (enabled: boolean) => void; readonly onEdit?: () => void; readonly onRecalculate?: () => void;
  readonly focusSequence?: number;
  readonly backendAvailable?: boolean;
  readonly readOnly?: boolean; readonly pricingDate?: string;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (readOnly) return;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView?.({ block: 'start', behavior: 'auto' });
  }, [focusSequence, readOnly]);
  return <section className="results-dashboard" aria-labelledby="intake-results">
    <header className="results-heading"><div><p className="eyebrow">YOUR ANALYSIS · ESTIMATES, NOT INVOICES</p><h2 id="intake-results" ref={heading} tabIndex={-1}>Your estimated savings</h2><p>{result.lines.length} {result.lines.length === 1 ? 'workload' : 'workloads'} · pricing snapshot {pricingDate}</p></div>
      {!readOnly && <div className="intake-toolbar"><button type="button" className="button button-secondary" onClick={onEdit}>Edit workloads</button><button type="button" className="button button-secondary" onClick={onRecalculate}>Recalculate estimate</button></div>}
    </header>
    <p role="status" className="field-help">{readOnly ? 'Read-only saved estimate.' : 'Estimate calculated.'} Meterline assumption {meterlineEnabled ? 'ON' : 'OFF'}. {readOnly ? 'Inputs are user estimates; review source dates.' : 'Workload edits clear these results.'}</p>
    <SavingsSummary totals={result.totals} meterlineEnabled={meterlineEnabled} />
    <div className="results-overview"><SavingsBreakdown savings={result.totals.savings} monthlySavings={result.totals.monthlySavings} meterlineEnabled={meterlineEnabled} />
      <section className="surface meterline-panel" aria-labelledby="meterline-title"><h3 id="meterline-title">Optional committed capacity</h3>
        <label className="meterline-control"><input id="meterline-enabled" type="checkbox" checked={meterlineEnabled} disabled={readOnly} onChange={event => onMeterlineChange(event.target.checked)} aria-describedby="meterline-disclaimer" /><span>{readOnly ? 'Saved hypothetical Meterline 20% assumption' : 'Include hypothetical Meterline 20% discount'}</span></label>
        <p id="meterline-disclaimer">Assignment assumption, not a verified commercial quote or guaranteed offer. The engine applies 20% separately to residual eligible optimised cost. No purchase, commitment or contact request is made here.</p>
        <p className="field-help">{readOnly ? 'This records the saved estimate’s assumption; it is not a commercial quote.' : 'OFF by default. Changing this control reruns M2; it does not multiply the figures already displayed.'}</p>
      </section>
    </div>
    {result.totals.baselineMonthlyCost === 0 ? <section className="result-notice"><h3>No monthly spend to optimise</h3><p>The declared workload has zero billable text-token spend. Savings are zero; a percentage reduction has no meaningful baseline.</p></section> : result.totals.monthlySavings > 1000 ? <section className="result-notice result-high"><h3>High estimated savings potential</h3><p>The estimate exceeds $1,000/month. Review independent savings first, then explore the separate hypothetical committed-capacity assumption. Validate model quality and actual commercial terms before changing providers.</p>{readOnly ? <a className="button button-secondary" href="/analyze">Analyse your own workloads</a> : meterlineEnabled ? <a className="button button-secondary" href="#meterline-enabled">Review Meterline assumptions</a> : <button className="button button-primary" type="button" onClick={() => onMeterlineChange(true)}>Explore hypothetical Meterline discount</button>}</section> : result.totals.monthlySavings < 50 ? <section className="result-notice"><h3>Limited estimated savings</h3><p>Estimated savings are under $50/month. Current spend may already be efficient; switching models still needs task-specific validation.</p><details><summary>About future price-drop notifications</summary><p>Recurring notifications are not operating. No email or notification interest is collected or saved by this disclosure. The optional contact form can record interest after successful submission; it is not a recurring subscription.</p></details></section> : null}
    <section className="workload-results" aria-labelledby="workload-results-title"><h3 id="workload-results-title">Workload recommendations</h3>{result.lines.map((line, index) => <WorkloadResult key={line.id} line={line} workload={workloads.find(row => row.id === line.id)} index={index} meterlineEnabled={meterlineEnabled} storedSourcesOnly={readOnly} />)}</section>
    {!readOnly && <BackendActions workloads={workloads} meterlineEnabled={meterlineEnabled} monthlySavings={result.totals.monthlySavings} available={backendAvailable} />}
    <details className="surface result-transparency"><summary>Shared assumptions, exclusions and methodology</summary><div>
      <p>Pricing snapshot: {pricingDate}, not a live feed. Equal estimated token counts across models do not guarantee equal quality or output length. Provider tokenizers differ; validate changes on your own workloads.</p>
      <p>Global text inference only. Tools, reasoning beyond your declared billed output, regional/premium processing, multimodal fees, retries and classifier/deployment overhead are excluded. Actual invoices and cache hits may differ.</p>
      <ul>{result.assumptions.map(note => <li key={note}>{note}</li>)}</ul>
      <p><a href="/sources">Pricing sources</a> · <a href="/methodology">Task-specific quality methodology</a></p>
      <p>{readOnly ? 'This saved public snapshot excludes contact details, raw AI descriptions and private lead metadata.' : 'Local results are not automatically published. A public snapshot exists only after saving succeeds. Contact details stay separate; email status is reported explicitly after submission.'}</p>
    </div></details>
  </section>;
}
