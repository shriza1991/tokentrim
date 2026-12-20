import type { Totals } from '@/lib/cost-engine/types';
import { percent, usd } from './presentation';

export function SavingsSummary({ totals, meterlineEnabled }: { readonly totals: Totals; readonly meterlineEnabled: boolean }) {
  return <section className="surface savings-summary" aria-labelledby="spend-summary-title">
    <p className="eyebrow">YOUR MONTHLY ESTIMATE · USD</p><h3 id="spend-summary-title">Spend summary</h3>
    <dl className="summary-metrics">
      <div><dt>Current monthly spend</dt><dd>{usd(totals.baselineMonthlyCost)}</dd></div>
      <div><dt>Optimised monthly spend</dt><dd>{usd(totals.optimisedMonthlyCost)}</dd><p>Before Meterline</p></div>
      <div className="summary-saving"><dt>Estimated monthly savings</dt><dd>{usd(totals.monthlySavings)}</dd><p>{meterlineEnabled ? 'Including the hypothetical discount' : 'Independent optimisation only'}</p></div>
      <div className="summary-saving"><dt>Annual savings</dt><dd>{usd(totals.annualSavings)}</dd><p>At the same monthly usage</p></div>
      <div><dt>Percentage saved</dt><dd>{percent(totals.totalSavingsPercent)}</dd><p>{totals.baselineMonthlyCost === 0 ? 'Not applicable to a zero baseline' : 'Compared with current spend'}</p></div>
    </dl>
    <div className="summary-attribution"><p>Independent optimisation: <strong>{usd(totals.savings.independent)} / month</strong> ({percent(totals.independentSavingsPercent)}).</p>
      <p>Additional hypothetical Meterline saving: <strong>{usd(totals.savings.meterline)} / month</strong> · {meterlineEnabled ? 'ON' : 'OFF'}.</p>
      {meterlineEnabled && <p>Estimated monthly spend after Meterline: <strong>{usd(totals.finalMonthlyCost)}</strong>.</p>}
    </div>
    {totals.savings.independent === 0 && <p>No defensible independent saving was found. The original configuration is retained.</p>}
    <p className="field-help">Sub-cent amounts use extra precision. Displayed amounts are rounded individually; the engine compares unrounded costs.</p>
  </section>;
}
