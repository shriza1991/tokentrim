import type { Model } from '../../types/models';
import { baseForModel, unavailable } from './base-cost';
import { estimateCaching } from './caching';
import type { EngineOptions, Outcome, PoolResult, WorkloadLine } from './types';

/** Select cache on/off within ONE processing pool, never a negative saving. */
export function pricePool(model: Model, line: WorkloadLine, requests: number, options: EngineOptions, mode: 'standard' | 'batch'): Outcome<PoolResult> {
  const base = baseForModel(model, line, requests, options, mode);
  if (base.status === 'unavailable') return base;
  const cached = estimateCaching(model, line, requests, options, mode);
  const useCache = cached.status === 'success' && cached.value.cost.total < base.value.total;
  return { status: 'success', value: {
    modelKey: model.key, requests, mode, caching: useCache ? 'applied' : 'off',
    cost: useCache && cached.status === 'success' ? cached.value.cost : base.value,
    cache: useCache && cached.status === 'success' ? cached.value : null,
  } };
}

/** Declared async fraction only. The synchronous remainder never receives batch rates. */
export function estimateBatching(model: Model, line: WorkloadLine, requests: number, options: EngineOptions = {}): Outcome<readonly PoolResult[]> {
  if (!Number.isFinite(requests) || requests < 0 || requests > Number.MAX_SAFE_INTEGER) return unavailable('Invalid batch traffic volume.');
  if (!Number.isFinite(line.batchEligiblePercent) || line.batchEligiblePercent <= 0 || line.batchEligiblePercent > 100) return unavailable('No valid batch-eligible fraction declared.');
  const policy = model.pricing.batch;
  if (policy.status !== 'supported') return unavailable(policy.reason);
  if (policy.details.minimumTokens !== null && line.inputTokens < policy.details.minimumTokens) return unavailable('Input below batch minimum.');
  // M1's Groq window permits 24h–7d; choose the 24h window required by the workload contract.
  const batchRequests = requests * (line.batchEligiblePercent / 100);
  const pools: PoolResult[] = [];
  for (const [mode, count] of [['standard', requests - batchRequests], ['batch', batchRequests]] as const) {
    if (count <= 0) continue;
    const pool = pricePool(model, line, count, options, mode);
    if (pool.status === 'unavailable') return pool;
    pools.push(pool.value);
  }
  return { status: 'success', value: pools };
}
