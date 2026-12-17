import type { Model } from '../../types/models';
import { pricingForModel } from '../pricing/queries';
import { baseForModel, breakdown, pricingRequest, unavailable } from './base-cost';
import type { CacheEstimate, EngineOptions, Outcome, WorkloadLine } from './types';

/** Estimates a single independent line/model/processing cache pool. No implicit hit rate. */
export function estimateCaching(model: Model, line: WorkloadLine, requests: number, options: EngineOptions = {}, mode: 'standard' | 'batch' = 'standard'): Outcome<CacheEstimate> {
  const base = baseForModel(model, line, requests, options, mode);
  if (base.status === 'unavailable') return base;
  if (requests === 0 || line.repeatedPrefixPercent === 0) return unavailable('No repeated traffic to cache.');
  const feature = model.pricing.cache;
  if (feature.status !== 'supported') return unavailable(feature.reason);
  const policy = feature.details;
  const map = options.caching;
  const assumption = map && Object.hasOwn(map, model.key) ? map[model.key] : undefined;
  if (!assumption) return unavailable('Missing explicit cache hit-rate, mechanism and retention assumptions.');
  if (!Number.isFinite(assumption.hitRatePercent) || assumption.hitRatePercent < 0 || assumption.hitRatePercent > 100) return unavailable('Invalid cache hit rate.');
  if (!(policy.mechanisms ?? [policy.mechanism]).includes(assumption.mechanism)) return unavailable('Cache mechanism is not eligible for this model.');
  if (mode === 'batch' && policy.batchCombination !== 'supported') return unavailable('Cache and batch discounts cannot be assumed to stack.');
  if (!Number.isSafeInteger(assumption.retentionSeconds) || assumption.retentionSeconds <= 0
    || !Number.isSafeInteger(assumption.maxReuseGapSeconds) || assumption.maxReuseGapSeconds < 0
    || assumption.maxReuseGapSeconds > assumption.retentionSeconds) return unavailable('Reuse gap exceeds cache retention or timing is invalid.');
  if (policy.maximumRetentionSeconds !== undefined && assumption.retentionSeconds > policy.maximumRetentionSeconds) return unavailable('Retention exceeds the documented cache lifetime.');
  if (policy.maximumRetentionSeconds === undefined && assumption.mechanism !== 'explicit') return unavailable('No verified retention limit for this cache mechanism.');
  const prefix = Math.min(Math.floor(line.inputTokens * line.repeatedPrefixPercent / 100), Math.max(0, line.inputTokens - (policy.uncachedTailTokens ?? 0)));
  if (prefix <= 0) return unavailable('No eligible prefix remains after mandatory uncached tokens.');
  if (policy.minimumTokens === null && assumption.prefixEligibilityConfirmed !== true) return unavailable('Provider minimum unspecified; measured prefix eligibility confirmation required.');
  if (policy.minimumTokens !== null && prefix < policy.minimumTokens) return unavailable(`Repeated prefix below ${policy.minimumTokens}-token cache minimum.`);
  const pricing = pricingForModel(model, pricingRequest(line, options, mode));
  if (pricing.status !== 'verified' || pricing.rates.cachedInputRead === null) return unavailable('No verified cached-input read price.');
  const r = pricing.rates;
  const readRate = r.cachedInputRead;
  if (readRate === null) return unavailable('No verified cached-input read price.');
  const billing = policy.writeBilling;
  if (billing === undefined || billing === 'unverified' || policy.storageBilling === undefined || policy.storageBilling === 'unverified') return unavailable('Cache write/storage billing is unverified; null is not free.');
  const explicitCreation = billing === 'creation-input' && assumption.mechanism === 'explicit';
  let copies = 1;
  let storageCost = 0;
  if (explicitCreation) {
    const storage = assumption.storage;
    if (!storage || !Number.isSafeInteger(storage.prefixCopies) || storage.prefixCopies <= 0 || storage.prefixCopies > requests
      || !Number.isFinite(storage.hoursPerCopy) || storage.hoursPerCopy <= 0 || storage.hoursPerCopy > assumption.retentionSeconds / 3600
      || storage.hoursPerCopy * 3600 < assumption.maxReuseGapSeconds || r.cacheStoragePerMillionTokenHour === null) return unavailable('Explicit caching requires feasible creation count and charged storage hours covering reuse.');
    copies = storage.prefixCopies;
    storageCost = prefix / 1_000_000 * copies * storage.hoursPerCopy * r.cacheStoragePerMillionTokenHour;
  } else if (policy.storageBilling === 'quoted' && billing !== 'creation-input') return unavailable('Storage billing for this mechanism is not modeled.');
  // In-request caches must pay at least one cold miss per independent pool.
  const hits = Math.min(requests * assumption.hitRatePercent / 100, explicitCreation ? requests : Math.max(0, requests - 1));
  const misses = requests - hits;
  let ordinaryInput = requests * (line.inputTokens - prefix) / 1_000_000 * r.input;
  let writeCost = 0;
  if (billing === 'quoted') {
    const write = r.cacheWrites?.find(w => w.retentionSeconds === assumption.retentionSeconds);
    if (!write) return unavailable('No verified write tariff for selected retention.');
    writeCost = misses * prefix / 1_000_000 * write.usdPerMillionTokens;
    if (write.billing === 'additional') ordinaryInput += misses * prefix / 1_000_000 * r.input;
  } else {
    ordinaryInput += misses * prefix / 1_000_000 * r.input;
    if (explicitCreation) {
      // Cache creation is a separate operation at ordinary STANDARD input pricing.
      const standard = pricingForModel(model, pricingRequest(line, options));
      if (standard.status !== 'verified') return unavailable(standard.reason);
      writeCost = copies * prefix / 1_000_000 * standard.rates.input;
    }
  }
  const cost = breakdown(ordinaryInput, base.value.output, hits * prefix / 1_000_000 * readRate, writeCost, storageCost);
  if (cost.status === 'unavailable') return cost;
  return { status: 'success', value: { cost: cost.value, prefixTokens: prefix, hitRequests: hits, writeRequests: explicitCreation ? copies : misses,
    assumptions: [
      `${model.key}: ${assumption.hitRatePercent}% assumed hit requests, ${assumption.mechanism} cache, ${assumption.retentionSeconds}s retention and <=${assumption.maxReuseGapSeconds}s reuse gap. Hits are estimates, never guaranteed.`,
      'Each line/model/processing pool has independent prefixes and warm-up costs; cache sharing across pools is not assumed.',
      ...(explicitCreation ? ['Explicit creations and charged token-hours are additional operations at the quoted rates.'] : ['At least one cold miss per pool; remaining misses populate/refresh the prefix.']),
      ...(policy.minimumTokens === null ? ['Caller attests measured prefix eligibility because the provider gives no numeric minimum.'] : []),
      ...(policy.uncachedTailTokens ? [`At least ${policy.uncachedTailTokens} trailing tokens recompute uncached.`] : []),
    ] } };
}
