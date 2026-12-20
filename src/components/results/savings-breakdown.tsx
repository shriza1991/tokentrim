import type { Savings } from '@/lib/cost-engine/types';
import { signedUsd, usd } from './presentation';

export function SavingsBreakdown({ savings, monthlySavings, meterlineEnabled }: { readonly savings: Savings; readonly monthlySavings: number; readonly meterlineEnabled: boolean }) {
  const contributions = [
    { label: 'Model selection or routing', value: savings.modelSelectionOrRouting },
    { label: 'Prompt caching', value: savings.caching },
    { label: 'Batch processing', value: savings.batch },
    ...(meterlineEnabled ? [{ label: 'Hypothetical Meterline discount', value: savings.meterline }] : []),
  ];
  const maximum = Math.max(...contributions.map(item => Math.abs(item.value)), 0);
  return <figure className="surface savings-breakdown" aria-labelledby="lever-chart-title">
    <figcaption><h3 id="lever-chart-title">Monthly savings by lever</h3><p>Incremental changes in the selected scenario, in USD.</p></figcaption>
    <p className="chart-direction">← Increases cost <span>Reduces cost →</span></p>
    <dl className="lever-chart">{contributions.map(item => <div key={item.label} className={`lever-row ${item.value < 0 ? 'lever-negative' : 'lever-positive'}`} data-contribution={item.value}>
      <dt>{item.label}</dt><dd>{signedUsd(item.value)}{item.value < 0 ? ' · cost increase' : item.value === 0 ? ' · no change' : ' · saving'}</dd>
      <dd className="lever-track" aria-hidden="true"><span className="lever-bar" style={{ width: `${maximum === 0 ? 0 : Math.abs(item.value) / maximum * 50}%` }} /></dd>
    </div>)}</dl>
    <p className="chart-net">Net monthly reduction: <strong>{usd(monthlySavings)}</strong></p>
    <p className="field-help">The engine compares complete scenarios sequentially: model selection or routing, then caching, then eligible batch traffic, then optional Meterline. These are incremental dollar changes, not independently stacked discount percentages. A negative model contribution means a higher initial cost enabled larger later savings.</p>
  </figure>;
}
