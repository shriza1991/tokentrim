import type { WorkloadResult as LineResult, LeverState } from '@/lib/cost-engine/types';
import type { WorkloadDraft } from '@/lib/intake/draft';
import { ModelAlternatives } from './model-alternatives';
import { count, percent, providerNames, qualityNames, readableReason, taskNames, usd } from './presentation';
import { SourceLinks } from './source-links';

const stateLabel = (state: LeverState) => state.status === 'applied' ? 'Applied' : state.status === 'not-beneficial' ? 'No lower-cost scenario selected' : 'Unavailable';
export function WorkloadResult({ line, workload, index, meterlineEnabled, storedSourcesOnly = false }: { readonly line: LineResult; readonly workload: WorkloadDraft | undefined; readonly index: number; readonly meterlineEnabled: boolean; readonly storedSourcesOnly?: boolean }) {
  const features = [['Model replacement', line.replacement], ['Routing', line.routing], ['Prompt caching', line.strategy.caching], ['Batch processing', line.strategy.batch]] as const;
  return <article className="surface workload-result" aria-labelledby={`${line.id}-result-title`}>
    <header><p className="eyebrow">WORKLOAD {index + 1}</p><h3 id={`${line.id}-result-title`}>{line.originalModel.displayName}</h3><p>{providerNames[line.originalModel.provider]} · Current model</p></header>
    <dl className="workload-context">
      <div><dt>Task</dt><dd>{workload?.task ? taskNames[workload.task] : 'Not recorded'}</dd></div>
      <div><dt>Quality requirement</dt><dd>{workload?.qualityRequirement ? qualityNames[workload.qualityRequirement] : 'Not recorded'}</dd></div>
      <div><dt>Monthly requests</dt><dd>{workload ? count(Number(workload.monthlyRequests)) : 'Not recorded'}</dd></div>
      <div><dt>Token estimates per request</dt><dd>{workload ? `${count(Number(workload.inputTokens))} input / ${count(Number(workload.outputTokens))} output` : 'Not recorded'}</dd></div>
    </dl>
    {workload?.ai && <p className="field-help">AI-extracted workload, reviewed by you. Estimates still need validation against actual usage.</p>}
    <dl className="line-costs">
      <div><dt>Current monthly cost</dt><dd>{usd(line.baselineMonthlyCost)} / month</dd></div>
      <div><dt>Optimised before Meterline</dt><dd>{usd(line.optimisedMonthlyCost)} / month</dd></div>
      <div><dt>Estimated monthly savings</dt><dd>{usd(line.monthlySavings)} / month ({percent(line.totalSavingsPercent)})</dd></div>
      {meterlineEnabled && <div><dt>After hypothetical Meterline discount</dt><dd>{usd(line.finalMonthlyCost)} / month</dd></div>}
    </dl>
    <section className="recommendation" aria-labelledby={`${line.id}-recommendation`}>
      <h4 id={`${line.id}-recommendation`}>Recommended configuration</h4>
      <p>Strategy: <strong>{line.strategy.kind === 'replacement' ? 'Full model replacement' : line.strategy.kind === 'routing' ? 'Partial request routing' : 'Retain current model'}</strong></p>
      <ul>{line.recommendedModels.map(model => <li key={model.key}>{providerNames[model.provider]} · <strong>{model.displayName}</strong> · {percent(model.requestPercent)} of requests · task tier: {model.tier}</li>)}</ul>
      <p>{line.rationale}</p>
    </section>
    <dl className="feature-states">{features.map(([label, state]) => <div key={label}><dt>{label}</dt><dd>{stateLabel(state)}</dd></div>)}</dl>
    <details className="workload-details"><summary>Assumptions and unavailable optimisations</summary>
      {workload && <p>Declared repeated prefix: {workload.repeatedPrefixPercent}%; batch-eligible requests: {workload.batchEligiblePercent}%. Repetition does not guarantee cache hits. Batch applies only to eligible asynchronous traffic.</p>}
      <p>Missing cache-hit/mechanism/retention assumptions leave caching unavailable. Routing requires a caller-validated fixed-schema classifier; the intake does not assert one exists.</p>
      {features.map(([label, state]) => <section key={label}><h5>{label}: {stateLabel(state)}</h5>{state.reasons.length ? <ul>{state.reasons.map(note => <li key={note}>{readableReason(note)}</li>)}</ul> : <p>Selected using the engine’s complete scenario comparison.</p>}</section>)}
      <ul>{[...new Set([...line.assumptions, ...line.strategy.assumptions, ...line.limitations])].map(note => <li key={note}>{note}</li>)}</ul>
      <p>Selected traffic pools</p><ul>{line.strategy.pools.map((pool, position) => <li key={position}>{pool.modelKey}: {count(pool.requests)} requests, {pool.mode}, cache {pool.caching}; {usd(pool.cost.total)} / month.{pool.cache && ` Eligible prefix ${count(pool.cache.prefixTokens)} tokens; estimated ${count(pool.cache.hitRequests)} reads and ${count(pool.cache.writeRequests)} writes. Read/write/storage fees are included by M2.`}</li>)}</ul>
      <p>Official pricing, metadata and quality references supplied by the engine</p><SourceLinks sources={line.sources} />
    </details>
    <ModelAlternatives line={line} task={workload?.task} storedSourcesOnly={storedSourcesOnly} />
  </article>;
}
