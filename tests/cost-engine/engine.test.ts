import { describe, expect, it } from 'vitest';
import { MODEL_CATALOG } from '../../src/lib/pricing/catalog';
import { getModel } from '../../src/lib/pricing/queries';
import type { Model } from '../../src/types/models';
import { baseForModel, calculateBaseCost, estimateCaching, evaluateScenario, optimiseWorkloads, routingTraffic, validateWorkloads } from '../../src/lib/cost-engine';
import type { CacheAssumption, EngineOptions, WorkloadLine } from '../../src/lib/cost-engine';

const line = (overrides: Partial<WorkloadLine> = {}): WorkloadLine => ({
  id: 'one', provider: 'anthropic', modelId: 'claude-sonnet-5-5', monthlyRequests: 1000,
  inputTokens: 2000, outputTokens: 1000, task: 'classification-extraction', qualityRequirement: 'cheapest-that-works',
  repeatedPrefixPercent: 0, batchEligiblePercent: 0, ...overrides,
});
const cache: CacheAssumption = { mechanism: 'explicit', hitRatePercent: 90, retentionSeconds: 300, maxReuseGapSeconds: 60 };
const options: EngineOptions = { meterlineEnabled: false };
function current(provider: WorkloadLine['provider'], id: string): Model {
  const m = getModel(provider, id);
  if (!m) throw new Error('Missing model fixture');
  return m;
}
function result(lines: readonly WorkloadLine[], opts: EngineOptions = options, models = MODEL_CATALOG) {
  const value = optimiseWorkloads(lines, opts, models);
  if (value.status !== 'success') throw new Error(JSON.stringify(value.errors));
  return value;
}
function first(l: WorkloadLine, opts: EngineOptions = options, models = MODEL_CATALOG) {
  const value = result([l], opts, models).lines[0];
  if (!value) throw new Error('Missing result');
  return value;
}
const fullLevers: EngineOptions = { caching: { 'anthropic:claude-haiku-5-5': cache } };

describe('baseline, quality and aggregate costs', () => {
  it('calculates exact input/output dollars without premature rounding', () => {
    const r = calculateBaseCost(1000, 2000, 1000, { input: 2, output: 10, cachedInputRead: null, cacheWrites: null, cacheStoragePerMillionTokenHour: null });
    expect(r.status === 'success' && r.value.total).toBe(14);
    expect(r.status === 'success' && r.value.ordinaryInput).toBe(4);
    expect(r.status === 'success' && r.value.output).toBe(10);
  });
  it('aggregates multiple lines and weights percentages by dollars', () => {
    const r = result([line(), line({ id: 'two', monthlyRequests: 2000 })]);
    expect(r.totals.baselineMonthlyCost).toBe(42);
    expect(r.totals.optimisedMonthlyCost).toBeCloseTo(2.1, 12);
    expect(r.totals.independentSavingsPercent).toBeCloseTo(95);
    expect(r.totals.annualSavings).toBeCloseTo(478.8);
    expect(r.lines).toHaveLength(2);
  });
  it('selects the cheapest eligible full replacement and comparable top three', () => {
    const r = first(line());
    expect(r.recommendedModels[0]?.modelId).toBe('claude-haiku-5-5');
    expect(r.optimisedMonthlyCost).toBeCloseTo(0.7);
    expect(r.alternatives.map(a => a.monthlyCost)).toEqual([...r.alternatives.map(a => a.monthlyCost)].sort((a, b) => a - b));
    expect(r.alternatives.every(a => a.sources.length > 0 && a.tradeOffs.some(t => t.includes('equal counts do not imply equal quality')))).toBe(true);
    expect(first(line({ task: 'code-generation', qualityRequirement: 'good-enough' })).alternatives).toHaveLength(3);
  });
  it('keeps frontier restriction independent of price/category', () => {
    const r = first(line({ provider: 'openai', modelId: 'gpt-6.3-astra', task: 'code-generation', qualityRequirement: 'must-stay-frontier' }));
    expect(r.recommendedModels[0]?.modelId).toBe('claude-opus-5-5');
    expect(r.alternatives.every(a => a.model.tier === 'frontier')).toBe(true);
    expect(r.optimisedMonthlyCost).toBe(28);
  });
  it('preserves current spend when no confident alternatives exist', () => {
    const r = first(line({ task: 'rag-qa' }));
    expect(r.baselineMonthlyCost).toBe(14);
    expect(r.optimisedMonthlyCost).toBe(14);
    expect(r.savings.independent).toBe(0);
    expect(r.replacement.status).toBe('unavailable');
    expect(r.alternatives).toEqual([]);
  });
  it('uses newly sourced basic summaries conservatively and preserves good-enough uncertainty', () => {
    expect(first(line({ task: 'summarisation' })).recommendedModels[0]?.modelId).toBe('claude-haiku-5-5');
    const r = first(line({ task: 'summarisation', qualityRequirement: 'good-enough' }));
    expect(r.alternatives).toEqual([]);
    expect(r.optimisedMonthlyCost).toBe(14);
  });
  it('retains an already-efficient original rather than selecting a worse model', () => {
    const r = first(line({ provider: 'openai', modelId: 'gpt-6-luna' }));
    expect(r.strategy.kind).toBe('original');
    expect(r.savings.independent).toBe(0);
    expect(r.monthlySavings).toBe(0);
    expect(r.alternatives.length).toBeGreaterThan(0);
  });
  it('supports empty/zero workloads with finite zero percentages', () => {
    expect(result([]).totals.totalSavingsPercent).toBe(0);
    const r = first(line({ monthlyRequests: 0 }), {});
    expect(r.baselineMonthlyCost).toBe(0);
    expect(r.finalMonthlyCost).toBe(0);
    expect(r.totalSavingsPercent).toBe(0);
    expect(r.strategy.kind).toBe('original');
    expect(first(line({ inputTokens: 0, outputTokens: 0 })).monthlySavings).toBe(0);
  });
});

describe('cache billing and assumptions', () => {
  const haiku = current('anthropic', 'claude-haiku-5-5');
  const workload = line({ modelId: haiku.modelId, repeatedPrefixPercent: 50 });
  it('does not infer cache hits from repeated share alone', () => {
    expect(estimateCaching(haiku, workload, 1000).status).toBe('unavailable');
    const r = first(workload);
    expect(r.strategy.caching.status).toBe('unavailable');
    expect(r.optimisedMonthlyCost).toBeCloseTo(0.7);
  });
  it('enforces minimums on the repeated prefix, not the full prompt', () => {
    const r = estimateCaching(haiku, { ...workload, repeatedPrefixPercent: 25 }, 1000, fullLevers);
    expect(r.status).toBe('unavailable'); // 500 < 512, although total input is 2000.
  });
  it('charges cache misses/writes and reads separately with exact expected dollars', () => {
    const r = estimateCaching(haiku, workload, 1000, fullLevers);
    expect(r.status).toBe('success');
    if (r.status !== 'success') return;
    expect(r.value.hitRequests).toBe(900);
    expect(r.value.writeRequests).toBe(100);
    expect(r.value.cost.ordinaryInput).toBeCloseTo(0.1);
    expect(r.value.cost.cacheReads).toBeCloseTo(0.009);
    expect(r.value.cost.cacheWrites).toBeCloseTo(0.0125);
    expect(r.value.cost.cacheStorage).toBe(0);
    expect(r.value.cost.total).toBeCloseTo(0.6215, 12);
  });
  it('enforces cold starts even with a supplied 100% hit assumption', () => {
    const r = estimateCaching(haiku, workload, 1, { caching: { [haiku.key]: { ...cache, hitRatePercent: 100 } } });
    expect(r.status === 'success' && r.value.hitRequests).toBe(0);
    expect(r.status === 'success' && r.value.writeRequests).toBe(1);
    expect(first({ ...workload, monthlyRequests: 1 }, { caching: { [haiku.key]: { ...cache, hitRatePercent: 100 } } }).strategy.caching.status).toBe('not-beneficial');
  });
  it('enforces retention, mechanism and write TTL eligibility', () => {
    for (const assumption of [{ ...cache, maxReuseGapSeconds: 301 }, { ...cache, retentionSeconds: 400 }, { ...cache, retentionSeconds: 7200 }, { ...cache, mechanism: 'automatic' as const }]) {
      expect(estimateCaching(haiku, workload, 1000, { caching: { [haiku.key]: assumption } }).status).toBe('unavailable');
    }
  });
  it('does not apply loss-making cache writes when hits are too low', () => {
    const r = first(workload, { caching: { [haiku.key]: { ...cache, hitRatePercent: 0 } } });
    expect(r.strategy.caching.status).toBe('not-beneficial');
    expect(r.savings.caching).toBe(0);
  });
  it('accounts for OpenAI writes, rather than stacking a discount on all input', () => {
    const m = current('openai', 'gpt-6.2-sol');
    const r = estimateCaching(m, line({ provider: m.provider, modelId: m.modelId, inputTokens: 4000, repeatedPrefixPercent: 50 }), 1000,
      { caching: { [m.key]: { ...cache, mechanism: 'implicit', retentionSeconds: 1800 } } });
    expect(r.status === 'success' && r.value.cost.cacheWrites).toBeCloseTo(0.5);
    expect(r.status === 'success' && r.value.cost.cacheReads).toBeCloseTo(0.18);
    expect(r.status === 'success' && r.value.cost.total).toBeCloseTo(14.68);
  });
  it('requires measured prefix confirmation for Groq and never guesses DeepSeek write billing', () => {
    const groq = current('groq', 'openai/gpt-oss-120b');
    const gline = line({ provider: 'groq', modelId: groq.modelId, repeatedPrefixPercent: 50 });
    const auto = { ...cache, mechanism: 'automatic' as const, retentionSeconds: 7200 };
    expect(estimateCaching(groq, gline, 1000, { caching: { [groq.key]: auto } }).status).toBe('unavailable');
    expect(estimateCaching(groq, gline, 1000, { caching: { [groq.key]: { ...auto, prefixEligibilityConfirmed: true } } }).status).toBe('success');
    const deep = current('deepseek', 'deepseek-flash');
    expect(estimateCaching(deep, { ...gline, provider: deep.provider, modelId: deep.modelId, pricingPeriod: 'peak' }, 1000,
      { caching: { [deep.key]: { ...auto, prefixEligibilityConfirmed: true } } }).status).toBe('unavailable');
  });
  it('keeps mandatory Gemini trailing tokens uncached and respects snapshot expiry', () => {
    const m = current('google', 'gemini-4-carbon');
    const l = line({ provider: 'google', modelId: m.modelId, inputTokens: 10000, repeatedPrefixPercent: 100 });
    const opts: EngineOptions = { caching: { [m.key]: { ...cache, mechanism: 'implicit', retentionSeconds: 3600 } } };
    const r = estimateCaching(m, l, 1000, opts);
    expect(r.status === 'success' && r.value.prefixTokens).toBe(7950);
    expect(r.status === 'success' && r.value.cost.cacheStorage).toBe(0);
    expect(estimateCaching(m, l, 1000, { ...opts, asOf: '2027-01-12' }).status).toBe('unavailable');
  });
  it('does not invent a Flash-Lite explicit cache write tariff', () => {
    const m = current('google', 'gemini-3.5-flash-lite');
    expect(estimateCaching(m, line({ provider: 'google', modelId: m.modelId, inputTokens: 10000, repeatedPrefixPercent: 50 }), 1000,
      { caching: { [m.key]: { ...cache, retentionSeconds: 3600, storage: { prefixCopies: 10, hoursPerCopy: 0.5 } } } }).status).toBe('unavailable');
  });
  it('supports separate explicit creation/storage charges for a fully specified fixture policy', () => {
    // Synthetic POLICY fixture only: this does not claim Google has a verified write tariff.
    const source = current('google', 'gemini-3.5-flash-lite');
    if (source.pricing.cache.status !== 'supported') throw new Error('Fixture');
    const fixture: Model = { ...source, pricing: { ...source.pricing, cache: { ...source.pricing.cache,
      details: { ...source.pricing.cache.details, writeBilling: 'creation-input' } } } };
    const l = line({ provider: fixture.provider, modelId: fixture.modelId, inputTokens: 10000, repeatedPrefixPercent: 50 });
    const opts = { caching: { [fixture.key]: { ...cache, retentionSeconds: 3600, storage: { prefixCopies: 10, hoursPerCopy: 0.5 } } } };
    const r = estimateCaching(fixture, l, 1000, opts);
    expect(r.status === 'success' && r.value.cost.total).toBeCloseTo(4.325);
    expect(r.status === 'success' && r.value.cost.cacheWrites).toBeCloseTo(0.015);
    expect(r.status === 'success' && r.value.cost.cacheStorage).toBeCloseTo(0.025);
    const batch = estimateCaching(fixture, l, 1000, opts, 'batch');
    expect(batch.status === 'success' && batch.value.cost.cacheWrites).toBeCloseTo(0.015); // Creation stays standard-priced.
    expect(batch.status === 'success' && batch.value.cost.cacheStorage).toBeCloseTo(0.025);
  });
});

describe('batching, routing and sequential savings', () => {
  it('applies batch rates to only the eligible fraction', () => {
    const l = line({ task: 'rag-qa', batchEligiblePercent: 40 });
    const r = first(l);
    expect(r.optimisedMonthlyCost).toBeCloseTo(11.2);
    expect(r.savings.batch).toBeCloseTo(2.8);
    expect(r.strategy.pools.find(p => p.mode === 'standard')?.requests).toBe(600);
    expect(r.strategy.pools.find(p => p.mode === 'batch')?.requests).toBe(400);
  });
  it('re-prices cache/batch stacking using Anthropic batch cache rates', () => {
    const r = first(line({ repeatedPrefixPercent: 50, batchEligiblePercent: 50 }), fullLevers);
    expect(r.optimisedMonthlyCost).toBeCloseTo(0.466125, 12);
    expect(r.strategy.pools.every(p => p.caching === 'applied')).toBe(true);
    expect(r.strategy.pools.find(p => p.mode === 'batch')?.cost.cacheWrites).toBeCloseTo(0.003125);
  });
  it('ranks final scenarios even when a higher base model cost is offset by verified caching', () => {
    const r = first(line({ provider: 'mistral', modelId: 'ministral-3b-2512', inputTokens: 10000, outputTokens: 100, repeatedPrefixPercent: 100 }),
      { meterlineEnabled: false, caching: { 'anthropic:claude-haiku-5-5': { ...cache, hitRatePercent: 99 } } });
    expect(r.baselineMonthlyCost).toBeCloseTo(1.01);
    expect(r.strategy.modelCost).toBeCloseTo(1.05);
    expect(r.optimisedMonthlyCost).toBeCloseTo(0.1615);
    expect(r.savings.modelSelectionOrRouting).toBeCloseTo(-0.04);
    expect(r.savings.caching).toBeCloseTo(0.8885);
    expect(r.savings.independent).toBeCloseTo(0.8485);
    expect(r.monthlySavings).toBeCloseTo(r.savings.modelSelectionOrRouting + r.savings.caching + r.savings.batch);
  });
  it('handles Groq non-stackable batching by replacing cache on just the batch fraction', () => {
    const m = current('groq', 'openai/gpt-oss-120b');
    const r = first(line({ provider: 'groq', modelId: m.modelId, task: 'rag-qa', repeatedPrefixPercent: 50, batchEligiblePercent: 50 }), {
      meterlineEnabled: false, caching: { [m.key]: { ...cache, mechanism: 'automatic', retentionSeconds: 7200, prefixEligibilityConfirmed: true } },
    });
    expect(r.baselineMonthlyCost).toBeCloseTo(1.37);
    expect(r.strategy.cacheCost).toBeCloseTo(1.2215);
    expect(r.optimisedMonthlyCost).toBeCloseTo(0.95325);
    expect(r.strategy.pools.find(p => p.mode === 'batch')?.caching).toBe('off');
    expect(r.strategy.pools.find(p => p.mode === 'batch')?.cost.cacheReads).toBe(0);
    expect(r.strategy.pools.find(p => p.mode === 'standard')?.caching).toBe('applied');
  });
  it('evaluates 70/30 routing against full replacement, never after it', () => {
    const r = first(line({ provider: 'google', modelId: 'gemini-3.5-flash-lite' }), { meterlineEnabled: false, routing: { classifier: 'validated-fixed-schema', justification: 'Caller validated labels and an easy-request predicate on representative data.' } });
    const route = r.evaluatedScenarios.find(s => s.kind === 'routing' && s.traffic[0]?.model.modelId === 'claude-haiku-5-5');
    expect(route?.modelCost).toBeCloseTo(1.42);
    expect(route?.traffic.map(t => t.requests)).toEqual([700, 300]);
    expect(r.strategy.kind).toBe('replacement');
    expect(r.optimisedMonthlyCost).toBeCloseTo(0.7);
    expect(r.routing.status).toBe('not-beneficial');
  });
  it('supports configurable routing while requiring a defensible task/classifier/quality', () => {
    const original = current('google', 'gemini-3.5-flash-lite');
    const small = current('anthropic', 'claude-haiku-5-5');
    expect(routingTraffic(line(), original, small).status).toBe('unavailable');
    const opts: EngineOptions = { routing: { classifier: 'validated-fixed-schema', justification: 'Measured predicate', easyRequestPercent: 60 } };
    const r = routingTraffic(line({ provider: original.provider, modelId: original.modelId }), original, small, opts);
    expect(r.status === 'success' && r.value[0]?.requests).toBe(600);
    expect(routingTraffic(line({ task: 'agentic' }), original, small, opts).status).toBe('unavailable');
    expect(routingTraffic(line({ qualityRequirement: 'must-stay-frontier' }), original, small, opts).status).toBe('unavailable');
  });
  it('has an independent request-by-request reference calculation and telescoping savings', () => {
    const r = first(line({ repeatedPrefixPercent: 50, batchEligiblePercent: 50 }), fullLevers);
    // Independent reference: 500 synchronous + 500 async Haiku requests; 50 cold writes in each.
    let expected = 0;
    for (let i = 0; i < 1000; i++) {
      const multiplier = i < 500 ? 1 : 0.5;
      const prefixRate = i % 500 < 50 ? 0.125 : 0.01;
      expected += (1000 * 0.1 + 1000 * prefixRate + 1000 * 0.5) / 1_000_000 * multiplier;
    }
    expect(r.optimisedMonthlyCost).toBeCloseTo(expected, 12);
    expect(r.savings.modelSelectionOrRouting).toBeCloseTo(13.3);
    expect(r.savings.caching).toBeCloseTo(0.0785);
    expect(r.savings.batch).toBeCloseTo(0.155375);
    expect(r.finalMonthlyCost).toBeCloseTo(0.3729, 12);
    expect(r.savings.meterline).toBeCloseTo(0.093225, 12);
    expect(r.annualSavings).toBeCloseTo(163.5252);
    expect(r.baselineMonthlyCost - r.finalMonthlyCost).toBeCloseTo(r.savings.modelSelectionOrRouting + r.savings.caching + r.savings.batch + r.savings.meterline, 12);
  });
  it('applies the 20% assignment discount to residual cost, independently of optimisation', () => {
    const r = first(line(), {});
    expect(r.finalMonthlyCost).toBeCloseTo(0.56);
    expect(r.savings.meterline).toBeCloseTo(0.14);
    expect(r.savings.meterline).not.toBeCloseTo(r.baselineMonthlyCost * 0.2);
    expect(r.assumptions.some(a => a.includes('not a verified commercial quote'))).toBe(true);
  });
  it('retains cache-only when partitioning/warm-up makes batch more expensive', () => {
    const r = first(line({ modelId: 'claude-haiku-5-5', monthlyRequests: 2, repeatedPrefixPercent: 100, batchEligiblePercent: 50, outputTokens: 0 }),
      { caching: { 'anthropic:claude-haiku-5-5': { ...cache, hitRatePercent: 100 } }, meterlineEnabled: false });
    expect(r.strategy.cacheCost).toBeCloseTo(0.00027);
    expect(r.optimisedMonthlyCost).toBeCloseTo(0.00027);
    expect(r.strategy.batch.status).toBe('not-beneficial');
  });
  it('conserves traffic and nonnegative increments across a deterministic scenario grid', () => {
    for (const batch of [0, 25, 50, 100]) for (const repeated of [0, 20, 50, 100]) for (const hit of [0, 50, 90, 100]) {
      const r = first(line({ repeatedPrefixPercent: repeated, batchEligiblePercent: batch }), { caching: { 'anthropic:claude-haiku-5-5': { ...cache, hitRatePercent: hit } } });
      expect(r.optimisedMonthlyCost).toBeLessThanOrEqual(r.baselineMonthlyCost);
      expect(Object.values(r.savings).every(n => Number.isFinite(n) && n >= -1e-12)).toBe(true);
      expect(r.strategy.pools.reduce((n, p) => n + p.requests, 0)).toBeCloseTo(1000);
      expect(r.monthlySavings).toBeCloseTo(r.savings.modelSelectionOrRouting + r.savings.caching + r.savings.batch + r.savings.meterline, 10);
    }
  });
  it('is reproducible and does not mutate frozen inputs/options', () => {
    const l = Object.freeze(line());
    const opts = Object.freeze({ meterlineEnabled: true });
    expect(optimiseWorkloads(Object.freeze([l]), opts)).toEqual(optimiseWorkloads(Object.freeze([l]), opts));
  });
});

describe('validation, precision and provider-specific feasibility', () => {
  it.each([-1, NaN, Infinity, 0.5, Number.MAX_SAFE_INTEGER + 1])('rejects invalid counts: %s', monthlyRequests => {
    expect(optimiseWorkloads([line({ monthlyRequests })]).status).toBe('error');
  });
  it('rejects unknown/unpriced models with structured line errors', () => {
    for (const l of [line({ modelId: 'missing' }), line({ provider: 'groq', modelId: 'llama-3.3-70b-versatile' })]) {
      const r = optimiseWorkloads([l]);
      expect(r.status).toBe('error');
      if (r.status === 'error') expect(r.errors[0]?.lineId).toBe('one');
    }
  });
  it('rejects malformed shapes, enums, percentages and duplicate IDs', () => {
    for (const input of [null, {}, [null], [{ ...line(), provider: 'bad' }], [{ ...line(), task: 'bad' }], [{ ...line(), qualityRequirement: 'bad' }], [line({ repeatedPrefixPercent: 101 })], [line({ batchEligiblePercent: -1 })], [line({ repeatedPrefixPercent: NaN })], [line({ id: '' })], [line(), line()]]) {
      expect(optimiseWorkloads(input).status).toBe('error');
    }
  });
  it('rejects unsafe monthly token products and unsafe primitive arithmetic', () => {
    expect(optimiseWorkloads([line({ monthlyRequests: Number.MAX_SAFE_INTEGER })]).status).toBe('error');
    const m = current('anthropic', 'claude-sonnet-5-5');
    expect(baseForModel(m, line(), Infinity, {}).status).toBe('unavailable');
    expect(evaluateScenario('original', [{ model: m, requests: 999 }], line()).status).toBe('unavailable');
  });
  it('handles DeepSeek periods explicitly, preserving spend without recommendation confidence', () => {
    const l = line({ provider: 'deepseek', modelId: 'deepseek-flash', task: 'rag-qa', inputTokens: 1000, outputTokens: 500 });
    expect(optimiseWorkloads([l]).status).toBe('error');
    expect(first({ ...l, pricingPeriod: 'peak' }).baselineMonthlyCost).toBeCloseTo(0.9);
    expect(first({ ...l, pricingPeriod: 'off-peak' }).baselineMonthlyCost).toBeCloseTo(0.45);
    expect(first(l, { ...options, deepSeekPeriod: 'peak' }).strategy.kind).toBe('original');
    expect(first({ ...l, pricingPeriod: 'peak', batchEligiblePercent: 100 }).strategy.batch.status).toBe('unavailable');
  });
  it('enforces input+output combined context and model output caps', () => {
    expect(optimiseWorkloads([line({ provider: 'google', modelId: 'gemini-4-carbon', inputTokens: 1000000, outputTokens: 60000 })]).status).toBe('error');
    expect(optimiseWorkloads([line({ provider: 'google', modelId: 'gemini-3.5-flash-lite', inputTokens: 1000000, outputTokens: 60000 })]).status).toBe('success');
    expect(optimiseWorkloads([line({ inputTokens: 950000, outputTokens: 60000 })]).status).toBe('error');
    expect(optimiseWorkloads([line({ outputTokens: 128001 })]).status).toBe('error');
  });
  it('rejects OpenAI unverified long-context bands and uses Haiku prompt-length rates', () => {
    expect(optimiseWorkloads([line({ provider: 'openai', modelId: 'gpt-6-luna', inputTokens: 272001 })]).status).toBe('error');
    const r = first(line({ modelId: 'claude-haiku-5-5', inputTokens: 100001 }));
    expect(r.baselineMonthlyCost).toBeCloseTo(52.5005);
    expect(r.alternatives.every(a => a.fullReplacementCost >= 0)).toBe(true);
  });
  it('excludes context-infeasible replacements while keeping a feasible baseline', () => {
    const r = first(line({ provider: 'google', modelId: 'gemini-3.5-flash-lite', inputTokens: 1000000, outputTokens: 60000 }));
    expect(r.alternatives).toEqual([]); // Haiku input+output cannot fit its combined budget.
  });
  it('rejects invalid option timing, cache keys, dates, storage and routing fractions', () => {
    for (const opts of [
      { asOf: '2026-02-30' },
      { caching: { missing: cache } },
      { caching: { 'anthropic:claude-haiku-5-5': { ...cache, hitRatePercent: Infinity } } },
      { caching: { 'anthropic:claude-haiku-5-5': { ...cache, storage: { prefixCopies: 1, hoursPerCopy: Infinity } } } },
      { routing: { classifier: 'validated-fixed-schema' as const, justification: 'valid', easyRequestPercent: 100 } },
    ]) expect(validateWorkloads([line()], opts).status).toBe('error');
  });
  it('does not silently omit invalid lines from aggregate spend', () => {
    const r = optimiseWorkloads([line(), line({ id: 'bad', modelId: 'unknown' })]);
    expect(r.status).toBe('error');
    expect('totals' in r).toBe(false);
  });
});
