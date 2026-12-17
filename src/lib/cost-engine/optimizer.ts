import type { Model } from '../../types/models';
import { CATALOGUE_DATE, MODEL_CATALOG } from '../pricing/catalog';
import { getEligibleModels, getModel } from '../pricing/queries';
import type { Source } from '../pricing/types';
import { baseForModel, bounded, pricingRequest, unavailable } from './base-cost';
import { estimateBatching, pricePool } from './batching';
import { estimateCaching } from './caching';
import { DEFAULT_ROUTING_SCENARIO, routingTraffic } from './routing';
import { validateWorkloads } from './validation';
import type { Alternative, EngineOptions, LeverState, ModelReference, OptimisationResult, Outcome, PoolResult, Savings, Scenario, Totals, Traffic, WorkloadLine, WorkloadResult } from './types';

export const METERLINE_DISCOUNT = 0.2;
const MODEL_ASSUMPTION = 'Replacement/routing uses equal estimated input and billed output token counts across provider tokenizers; equal counts do not imply equal quality or answer length. Validate with task-specific evaluations.';
const METERLINE_ASSUMPTION = 'Meterline 20% is the assignment assumed flat committed-capacity discount on residual eligible text inference cost, not a verified commercial quote.';
const sumPools = (pools: readonly PoolResult[]) => pools.reduce((sum, p) => sum + p.cost.total, 0);
const order = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const unique = (strings: readonly string[]) => [...new Set(strings)];
const sources = (models: readonly Model[]): readonly Source[] => {
  const entries = models.flatMap(m => [m.metadataSource, m.pricing.source, m.pricing.cache.source, m.pricing.batch.source, ...Object.values(m.quality).flatMap(p => p.sources)]);
  return [...new Map(entries.map(s => [`${s.url}:${s.verifiedOn}`, s])).values()];
};
function reference(model: Model, line: WorkloadLine): ModelReference {
  return { key: model.key, provider: model.provider, modelId: model.modelId, displayName: model.displayName, tier: model.quality[line.task].tier };
}

/** Sequential counterfactual stages; batch may replace earlier cache treatment on its fraction. */
export function evaluateScenario(kind: Scenario['kind'], traffic: readonly Traffic[], line: WorkloadLine, options: EngineOptions = {}): Outcome<Scenario> {
  const trafficRequests = traffic.reduce((n, leg) => n + leg.requests, 0);
  if (!Number.isFinite(trafficRequests) || Math.abs(trafficRequests - line.monthlyRequests) > 1e-12 * Math.max(1, line.monthlyRequests)) return unavailable('Scenario traffic must conserve monthly request volume.');
  let modelCost = 0;
  const cachedPools: PoolResult[] = [];
  const finalPools: PoolResult[] = [];
  const cacheReasons: string[] = [];
  const batchReasons: string[] = [];
  let cacheAvailable = false;
  let batchAvailable = false;
  const assumptions: string[] = [];
  for (const leg of traffic) {
    if (leg.requests === 0) continue;
    const base = baseForModel(leg.model, line, leg.requests, options);
    if (base.status === 'unavailable') return base;
    modelCost += base.value.total;
    const cacheAttempt = estimateCaching(leg.model, line, leg.requests, options);
    if (cacheAttempt.status === 'success') cacheAvailable = true;
    else cacheReasons.push(`${leg.model.key}: ${cacheAttempt.reason}`);
    const cached = pricePool(leg.model, line, leg.requests, options, 'standard');
    if (cached.status === 'unavailable') return cached;
    cachedPools.push(cached.value);
    // Preserve assumptions used by every stage, including a cache later replaced by batch.
    assumptions.push(...(cached.value.cache?.assumptions ?? []));
    const batched = estimateBatching(leg.model, line, leg.requests, options);
    if (batched.status === 'success') {
      batchAvailable = true;
      if (sumPools(batched.value) < cached.value.cost.total) {
        finalPools.push(...batched.value);
        if (leg.model.pricing.cache.status === 'supported' && leg.model.pricing.cache.details.batchCombination !== 'supported') batchReasons.push(`${leg.model.key}: cache/batch stacking is ${leg.model.pricing.cache.details.batchCombination}; batch traffic receives no cache discount.`);
        for (const pool of batched.value) assumptions.push(...(pool.cache?.assumptions ?? []));
      } else finalPools.push(cached.value);
    } else { batchReasons.push(`${leg.model.key}: ${batched.reason}`); finalPools.push(cached.value); }
  }
  const cacheCost = sumPools(cachedPools);
  const optimisedCost = sumPools(finalPools);
  if (![modelCost, cacheCost, optimisedCost].every(bounded)) return unavailable('Scenario exceeds safe cost bounds.');
  const appliedBatch = finalPools.some(p => p.mode === 'batch');
  if (appliedBatch) assumptions.push('Declared batch share is distributed uniformly within each model route. Batch-eligible work uses an asynchronous <=24h completion window; completion is not guaranteed.', 'Batch stage re-prices its traffic and may replace cache treatment. Discounts are never multiplied unless M1 explicitly permits stacking.');
  return { status: 'success', value: {
    kind, traffic, modelCost, cacheCost, optimisedCost, pools: finalPools,
    caching: { status: cacheCost < modelCost ? 'applied' : cacheAvailable ? 'not-beneficial' : 'unavailable', reasons: unique(cacheReasons) },
    batch: { status: appliedBatch ? 'applied' : batchAvailable ? 'not-beneficial' : 'unavailable', reasons: unique(batchReasons) },
    assumptions: unique(assumptions),
  } };
}

function makeTotals(baseline: number, optimised: number, savings: Savings, enabled: boolean): Totals {
  const final = enabled ? optimised * (1 - METERLINE_DISCOUNT) : optimised;
  const monthlySavings = baseline - final;
  return { baselineMonthlyCost: baseline, optimisedMonthlyCost: optimised, finalMonthlyCost: final,
    monthlySavings, annualSavings: monthlySavings * 12,
    independentSavingsPercent: baseline === 0 ? 0 : (baseline - optimised) / baseline * 100,
    totalSavingsPercent: baseline === 0 ? 0 : monthlySavings / baseline * 100,
    savings: { ...savings, independent: baseline - optimised, meterline: optimised - final },
  };
}

function optimiseLine(line: WorkloadLine, options: EngineOptions, models: readonly Model[]): Outcome<WorkloadResult> {
  const current = getModel(line.provider, line.modelId, models);
  if (!current) return unavailable('Unknown original model.');
  const original = evaluateScenario('original', [{ model: current, requests: line.monthlyRequests }], line, options);
  if (original.status === 'unavailable') return original;
  const baseline = original.value.modelCost;
  const evaluated: Scenario[] = [original.value];
  const alternatives: Alternative[] = [];
  const replacements: Scenario[] = [];
  const routes: Scenario[] = [];
  const routeReasons: string[] = [];
  const eligible = getEligibleModels(line.task, line.qualityRequirement, pricingRequest(line, options), models);
  for (const candidate of eligible) {
    if (candidate.key === current.key) continue;
    const replacement = evaluateScenario('replacement', [{ model: candidate, requests: line.monthlyRequests }], line, options);
    if (replacement.status !== 'success') continue;
    evaluated.push(replacement.value);
    replacements.push(replacement.value);
    alternatives.push({ model: reference(candidate, line), monthlyCost: replacement.value.optimisedCost,
      fullReplacementCost: replacement.value.modelCost, sources: sources([candidate]),
      tradeOffs: unique([MODEL_ASSUMPTION, candidate.quality[line.task].rationale, ...candidate.limitations, ...candidate.pricing.limitations,
        ...replacement.value.assumptions, ...replacement.value.caching.reasons, ...replacement.value.batch.reasons,
        ...(replacement.value.modelCost > baseline ? ['Higher ordinary model cost; may qualify only if final cache/batch scenario is cheaper overall. Any initial cost increase is shown as a negative model-stage contribution.'] : []),
      ]),
    });
    if (candidate.category !== 'compact') continue;
    const traffic = routingTraffic(line, current, candidate, options);
    if (traffic.status === 'unavailable') { routeReasons.push(traffic.reason); continue; }
    const route = evaluateScenario('routing', traffic.value, line, options);
    if (route.status !== 'success') { routeReasons.push(route.reason); continue; }
    const split = options.routing?.easyRequestPercent ?? DEFAULT_ROUTING_SCENARIO.easyRequestPercent;
    const routeScenario: Scenario = { ...route.value, assumptions: [...route.value.assumptions,
      `${DEFAULT_ROUTING_SCENARIO.name}: ${split}% small / ${100 - split}% original; caller justification: ${options.routing?.justification ?? ''}. No classifier overhead, retries or fallback amplification included; validate before deployment.`] };
    evaluated.push(routeScenario);
    routes.push(routeScenario);
  }
  const choices = [original.value, ...replacements, ...routes];
  // Stable original-first ties; replacement and routing remain mutually exclusive scenarios.
  let selected = original.value;
  for (const choice of choices) if (choice.optimisedCost < selected.optimisedCost) selected = choice;
  const enabled = options.meterlineEnabled !== false;
  const savings: Savings = { modelSelectionOrRouting: baseline - selected.modelCost, caching: selected.modelCost - selected.cacheCost,
    batch: selected.cacheCost - selected.optimisedCost, independent: baseline - selected.optimisedCost, meterline: 0 };
  const usedModels = selected.traffic.map(t => t.model);
  const routing: LeverState = { status: selected.kind === 'routing' ? 'applied' : routes.length ? 'not-beneficial' : 'unavailable',
    reasons: routes.length ? ['Routing was evaluated as an alternative to full replacement, never combined with it.'] : unique([...routeReasons, 'No justified, quality-eligible small-model route.']) };
  const replacement: LeverState = { status: selected.kind === 'replacement' ? 'applied' : replacements.length ? 'not-beneficial' : 'unavailable',
    reasons: replacements.length ? [] : ['No defensible eligible downgrade is known for this task/quality/context and pricing snapshot. Current spend remains calculable.'] };
  return { status: 'success', value: {
    ...makeTotals(baseline, selected.optimisedCost, savings, enabled), id: line.id,
    originalModel: reference(current, line), recommendedModels: selected.traffic.map(t => ({ ...reference(t.model, line), requestPercent: line.monthlyRequests === 0 ? 100 : t.requests / line.monthlyRequests * 100 })),
    strategy: selected, alternatives: alternatives.sort((a, b) => a.monthlyCost - b.monthlyCost || order(a.model.key, b.model.key)).slice(0, 3),
    evaluatedScenarios: evaluated, replacement, routing,
    rationale: selected.kind === 'original'
      ? selected.optimisedCost < baseline ? 'Retain the current model and apply only beneficial verified processing changes.' : 'Retain the original configuration; no independent improvement is defensible.'
      : `Select the lowest-cost defensible ${selected.kind} scenario after model-specific cache/batch evaluation.`,
    assumptions: unique([MODEL_ASSUMPTION, ...selected.assumptions, ...(enabled ? [METERLINE_ASSUMPTION] : ['Meterline discount disabled.']),
      `Pricing snapshot evaluated as of ${options.asOf ?? CATALOGUE_DATE}; not a live price guarantee.`,
      'Average tokens approximate homogeneous requests; requests crossing rate/context thresholds must be split into separate workload lines.',
      'Provider-unspecified context semantics use a conservative input-plus-output budget; default output limits exclude special long-decode modes.',
      ...(savings.modelSelectionOrRouting < 0 ? ['Model selection initially increases ordinary spend. Its negative contribution is offset by subsequent cache/batch savings; the chosen final scenario still improves on the original.'] : []),
      ...(line.pricingPeriod || options.deepSeekPeriod ? [`DeepSeek requests assumed entirely ${line.pricingPeriod ?? options.deepSeekPeriod}; caller must classify UTC peak windows and Chinese public holidays.`] : []),
    ]),
    limitations: unique(['Global text-token inference only; ancillary tools, classifier overhead, retries, regional/premium and multimodal fees excluded.', ...usedModels.flatMap(m => [...m.limitations, ...m.pricing.limitations])]),
    sources: sources([current, ...usedModels]),
  } };
}

/** All-or-nothing validation: a partial result can never hide unpriced spend. */
export function optimiseWorkloads(input: unknown, options: EngineOptions = {}, models: readonly Model[] = MODEL_CATALOG): OptimisationResult {
  const validation = validateWorkloads(input, options, models);
  if (validation.status === 'error') return validation;
  const lines: WorkloadResult[] = [];
  for (const line of validation.lines) {
    const result = optimiseLine(line, options, models);
    if (result.status === 'unavailable') return { status: 'error', errors: [{ lineId: line.id, field: 'cost', code: 'unsafe-total', message: result.reason }] };
    lines.push(result.value);
  }
  const sum = (get: (line: WorkloadResult) => number) => lines.reduce((total, line) => total + get(line), 0);
  const savings: Savings = { modelSelectionOrRouting: sum(l => l.savings.modelSelectionOrRouting), caching: sum(l => l.savings.caching), batch: sum(l => l.savings.batch),
    independent: sum(l => l.savings.independent), meterline: sum(l => l.savings.meterline) };
  const totals = makeTotals(sum(l => l.baselineMonthlyCost), sum(l => l.optimisedMonthlyCost), savings, options.meterlineEnabled !== false);
  if (![totals.baselineMonthlyCost, totals.optimisedMonthlyCost, totals.finalMonthlyCost].every(bounded) || !Number.isFinite(totals.annualSavings)) return { status: 'error', errors: [{ lineId: null, field: 'totals', code: 'unsafe-total', message: 'Aggregate costs exceed safe calculation bounds.' }] };
  return { status: 'success', lines, totals, assumptions: unique(lines.flatMap(l => l.assumptions)) };
}
