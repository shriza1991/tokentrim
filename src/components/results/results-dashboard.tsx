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
export function ResultsDashboard({ result, workloads, meterlineEnabled, onMeterlineChange, onEdit, onRecalculate, focusSequence = 0, backendAvailable = false }: {
  readonly result: SuccessfulResult; readonly workloads: readonly WorkloadDraft[]; readonly meterlineEnabled: boolean;
  readonly onMeterlineChange: (enabled: boolean) => void; readonly onEdit: () => void; readonly onRecalculate: () => void;
  readonly focusSequence?: number;
  readonly backendAvailable?: boolean;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView?.({ block: 'start', behavior: 'auto' });
  }, [focusSequence]);
  return <section className="results-dashboard" aria-labelledby="intake-results">
    <header className="results-heading"><div><p className="eyebrow">YOUR ANALYSIS · ESTIMATES, NOT INVOICES</p><h2 id="intake-results" ref={heading} tabIndex={-1}>Your estimated savings</h2><p>{result.lines.length} {result.lines.length === 1 ? 'workload' : 'workloads'} · pricing snapshot {CATALOGUE_DATE}</p></div>
      <div className="intake-toolbar"><button type="button" className="button button-secondary" onClick={onEdit}>Edit workloads</button><button type="button" className="button button-secondary" onClick={onRecalculate}>Recalculate estimate</button></div>
    </header>
    <p role="status" className="field-help">Estimate calculated. Meterline assumption {meterlineEnabled ? 'ON' : 'OFF'}. Workload edits clear these results.</p>
    <SavingsSummary totals={result.totals} meterlineEnabled={meterlineEnabled} />
    <div className="results-overview"><SavingsBreakdown savings={result.totals.savings} monthlySavings={result.totals.monthlySavings} meterlineEnabled={meterlineEnabled} />
      <section className="surface meterline-panel" aria-labelledby="meterline-title"><h3 id="meterline-title">Optional committed capacity</h3>
        <label className="meterline-control"><input id="meterline-enabled" type="checkbox" checked={meterlineEnabled} onChange={event => onMeterlineChange(event.target.checked)} aria-describedby="meterline-disclaimer" /><span>Include hypothetical Meterline 20% discount</span></label>
        <p id="meterline-disclaimer">Assignment assumption, not a verified commercial quote or guaranteed offer. The engine applies 20% separately to residual eligible optimised cost. No purchase, commitment or contact request is made here.</p>
        <p className="field-help">OFF by default. Changing this control reruns M2; it does not multiply the figures already displayed.</p>
      </section>
    </div>
    {result.totals.baselineMonthlyCost === 0 ? <section className="result-notice"><h3>No monthly spend to optimise</h3><p>The declared workload has zero billable text-token spend. Savings are zero; a percentage reduction has no meaningful baseline.</p></section> : result.totals.monthlySavings > 1000 ? <section className="result-notice result-high"><h3>High estimated savings potential</h3><p>The estimate exceeds $1,000/month. Review independent savings first, then explore the separate hypothetical committed-capacity assumption. Validate model quality and actual commercial terms before changing providers.</p>{meterlineEnabled ? <a className="button button-secondary" href="#meterline-enabled">Review Meterline assumptions</a> : <button className="button button-primary" type="button" onClick={() => onMeterlineChange(true)}>Explore hypothetical Meterline discount</button>}</section> : result.totals.monthlySavings < 50 ? <section className="result-notice"><h3>Limited estimated savings</h3><p>Estimated savings are under $50/month. Current spend may already be efficient; switching models still needs task-specific validation.</p><details><summary>About future price-drop notifications</summary><p>Notifications are planned, not available. No email or notification interest is collected or saved.</p></details></section> : null}
    <section className="workload-results" aria-labelledby="workload-results-title"><h3 id="workload-results-title">Workload recommendations</h3>{result.lines.map((line, index) => <WorkloadResult key={line.id} line={line} workload={workloads.find(row => row.id === line.id)} index={index} meterlineEnabled={meterlineEnabled} />)}</section>
    <BackendActions workloads={workloads} meterlineEnabled={meterlineEnabled} monthlySavings={result.totals.monthlySavings} available={backendAvailable} />
    <details className="surface result-transparency"><summary>Shared assumptions, exclusions and methodology</summary><div>
      <p>Pricing snapshot: {CATALOGUE_DATE}, not a live feed. Equal estimated token counts across models do not guarantee equal quality or output length. Provider tokenizers differ; validate changes on your own workloads.</p>
      <p>Global text inference only. Tools, reasoning beyond your declared billed output, regional/premium processing, multimodal fees, retries and classifier/deployment overhead are excluded. Actual invoices and cache hits may differ.</p>
      <ul>{result.assumptions.map(note => <li key={note}>{note}</li>)}</ul>
      <p><a href="/sources">Pricing sources</a> · <a href="/methodology">Task-specific quality methodology</a></p>
      <p>Local results are not automatically published. A public snapshot exists only after saving succeeds. Contact details stay separate; email status is reported explicitly after submission.</p>
    </div></details>
  </section>;
}
