import type { WorkloadResult as LineResult } from '@/lib/cost-engine/types';
import { getModel } from '@/lib/pricing/queries';
import type { Task } from '@/types/models';
import { providerNames, readableReason, usd } from './presentation';
import { SourceLinks } from './source-links';

export function ModelAlternatives({ line, task, storedSourcesOnly = false }: { readonly line: LineResult; readonly task: Task | '' | undefined; readonly storedSourcesOnly?: boolean }) {
  return <section className="model-alternatives" aria-labelledby={`${line.id}-alternatives`}>
    <h4 id={`${line.id}-alternatives`}>Model alternatives</h4>
    {line.alternatives.length === 0 ? <><p>No defensible model alternatives are known for this task, quality requirement, context and verified pricing snapshot. Missing evidence is not a quality guarantee.</p><p>{line.strategy.caching.status === 'applied' || line.strategy.batch.status === 'applied' ? 'Eligible processing-only savings are included while retaining the current model.' : 'No beneficial processing change was selected; current model costs remain visible.'}</p></> : <>
      <p className="field-help">Up to three full-replacement scenarios ranked by comparable monthly cost before Meterline. They are alternatives to routing, not additional savings to add to the selected strategy.</p>
      <div className="alternative-grid">{line.alternatives.map(alternative => {
        const model = storedSourcesOnly ? undefined : getModel(alternative.model.provider, alternative.model.modelId);
        const placement = task ? model?.quality[task] : undefined;
        const difference = line.baselineMonthlyCost - alternative.monthlyCost;
        return <article className="alternative-card" key={alternative.model.key}>
          <p className="small-label">{providerNames[alternative.model.provider]}</p><h5>{alternative.model.displayName}</h5>
          <p>Task tier: <strong>{alternative.model.tier}</strong></p>
          <p className="alternative-cost">{usd(alternative.monthlyCost)} / month</p>
          <p>{difference < 0 ? 'Higher cost' : 'Estimated savings'}: {usd(Math.abs(difference))} / month compared with baseline.</p>
          <details><summary>Trade-offs, pricing and quality evidence</summary>
            <p>Full replacement before processing changes: {usd(alternative.fullReplacementCost)} / month. Equal token counts do not establish equal quality.</p>
            <ul>{alternative.tradeOffs.map(note => <li key={note}>{readableReason(note)}</li>)}</ul>
            {model && <p><a href={model.pricing.source.url}>Official pricing source</a> · checked {model.pricing.source.verifiedOn}</p>}
            {placement && <><p>Task evidence: {placement.evidence}. Tier placement is an engineering policy, not a guarantee.</p><SourceLinks sources={placement.sources} /></>}
            <p>Engine source references</p><SourceLinks sources={alternative.sources} />
          </details>
        </article>;
      })}</div>
    </>}
  </section>;
}
