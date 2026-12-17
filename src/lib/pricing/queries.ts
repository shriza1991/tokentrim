import { PROVIDERS, type Model, type Provider, type QualityRequirement, type Task } from '../../types/models';
import { CATALOGUE_DATE, MODEL_CATALOG } from './catalog';
import { meetsQuality } from './quality-tiers';
import type { PricingOperation, PricingRequest, PricingResult } from './types';
import { isIsoDate, validateModel } from './validation';

export function listProviders(): readonly Provider[] { return [...PROVIDERS]; }
export function listAvailableModels(provider?: Provider, models: readonly Model[] = MODEL_CATALOG): readonly Model[] {
  return models.filter(m => m.status === 'available' && (provider === undefined || m.provider === provider));
}
export function getModel(provider: Provider, modelId: string, models: readonly Model[] = MODEL_CATALOG): Model | undefined {
  return models.find(m => m.provider === provider && m.modelId === modelId);
}
export function pricingForModel(model: Model, request: PricingRequest = {}): PricingResult {
  const unavailable = (reason: string): PricingResult => ({ status: 'unavailable', reason });
  if (validateModel(model).length > 0) return unavailable('Invalid model/pricing metadata.');
  if (model.status !== 'available') return unavailable(`Model status: ${model.status}.`);
  const p = model.pricing;
  if (p.status === 'unavailable') return unavailable(p.reason);
  const date = request.asOf ?? CATALOGUE_DATE;
  if (!isIsoDate(date) || date < p.validFrom || (p.validUntil !== null && date >= p.validUntil)) return unavailable('Outside verified pricing validity interval.');
  const tokens = request.inputTokens ?? 0;
  if (!Number.isSafeInteger(tokens) || tokens < 0) return unavailable('Input tokens must be a nonnegative safe integer.');
  if (model.contextWindow !== null && tokens > model.contextWindow) return unavailable('Input exceeds context window.');
  const output = request.outputTokens ?? 0;
  if (!Number.isSafeInteger(output) || output < 0) return unavailable('Output tokens must be a nonnegative safe integer.');
  if (model.maxInputTokens !== undefined && tokens > model.maxInputTokens) return unavailable('Input exceeds model input limit.');
  if (model.maxOutputTokens !== undefined && output > model.maxOutputTokens) return unavailable('Output exceeds model output limit.');
  // Unspecified context semantics are conservatively treated as a combined budget.
  if (model.contextWindow !== null && model.contextSemantics !== 'input' && tokens + output > model.contextWindow) return unavailable('Input plus output exceeds context window.');
  if (request.mode === 'batch' && p.batch.status !== 'supported') return unavailable(p.batch.reason);
  const bands = request.mode === 'batch' && p.batch.status === 'supported' ? p.batch.details.bands : p.standard;
  const matches = bands.filter(b => tokens >= b.minInputTokens && (b.maxInputTokens === null || tokens <= b.maxInputTokens) && (b.period === 'all' || b.period === request.period));
  const selected = matches[0];
  if (matches.length !== 1 || !selected) return unavailable('No unique verified price band; check input threshold and peak/off-peak period.');
  return { status: 'verified', rates: selected.rates, source: request.mode === 'batch' ? p.batch.source : p.source };
}
export function getVerifiedPricing(provider: Provider, modelId: string, request: PricingRequest = {}, models: readonly Model[] = MODEL_CATALOG): PricingResult {
  const model = getModel(provider, modelId, models);
  return model ? pricingForModel(model, request) : { status: 'unavailable', reason: 'Unknown provider/model ID.' };
}
/** Check before using an optional rate. A null price is never treated as zero. */
export function supportsPricingOperation(model: Model, operation: PricingOperation, request: PricingRequest = {}): boolean {
  const result = pricingForModel(model, request);
  if (result.status !== 'verified') return false;
  if (operation === 'input-output') return true;
  if (model.pricing.cache.status !== 'supported') return false;
  if (operation === 'cache-read') return result.rates.cachedInputRead !== null;
  if (operation === 'cache-write') return result.rates.cacheWrites !== null;
  return result.rates.cacheStoragePerMillionTokenHour !== null;
}
/** Reports feature gaps even when ordinary input/output token pricing is usable. */
export function detectIncompletePricing(model: Model): readonly string[] {
  const issues = validateModel(model);
  const p = model.pricing;
  if (p.status === 'unavailable') issues.push(p.reason);
  if (p.cache.status !== 'supported') issues.push(`cache: ${p.cache.status}: ${p.cache.reason}`);
  else {
    if (p.cache.details.minimumTokens === null) issues.push('cache: minimum tokens unverified/unspecified; consult requirements.');
    if (p.status === 'verified' && p.standard.some(b => b.rates.cacheWrites === null)) issues.push('cache: no separate verified write rate; consult requirements, never substitute zero.');
  }
  if (p.batch.status !== 'supported') issues.push(`batch: ${p.batch.status}: ${p.batch.reason}`);
  else if (p.cache.status === 'supported' && p.cache.details.batchCombination === 'supported' && p.batch.details.bands.some(b => b.rates.cachedInputRead === null)) issues.push('batch cache combination rates incomplete.');
  return issues;
}
/** Returns candidates only, in stable catalogue order; performs no cost ranking. */
export function getEligibleModels(task: Task, requirement: QualityRequirement, request: PricingRequest = {}, models: readonly Model[] = MODEL_CATALOG): readonly Model[] {
  return models.filter(m => meetsQuality(m, task, requirement) && pricingForModel(m, request).status === 'verified');
}
