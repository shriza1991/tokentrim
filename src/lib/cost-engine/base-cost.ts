import type { Model } from '../../types/models';
import type { PricingRequest, TokenRates } from '../pricing/types';
import { CATALOGUE_DATE } from '../pricing/catalog';
import { pricingForModel } from '../pricing/queries';
import type { CostBreakdown, EngineOptions, Outcome, WorkloadLine } from './types';

export const MAX_MONTHLY_USD = Number.MAX_SAFE_INTEGER / 12;
export const bounded = (n: number): boolean => Number.isFinite(n) && n >= 0 && n <= MAX_MONTHLY_USD;
export const unavailable = (reason: string): { status: 'unavailable'; reason: string } => ({ status: 'unavailable', reason });
export function breakdown(ordinaryInput: number, output: number, cacheReads = 0, cacheWrites = 0, cacheStorage = 0): Outcome<CostBreakdown> {
  const values = [ordinaryInput, output, cacheReads, cacheWrites, cacheStorage];
  const total = values.reduce((a, b) => a + b, 0);
  return values.every(bounded) && bounded(total)
    ? { status: 'success', value: { ordinaryInput, output, cacheReads, cacheWrites, cacheStorage, total } }
    : unavailable('Cost exceeds finite safe calculation bounds.');
}
/** Unrounded USD; fractional requests are expected scenario traffic, never input counts. */
export function calculateBaseCost(requests: number, input: number, output: number, rates: TokenRates): Outcome<CostBreakdown> {
  if (!Number.isFinite(requests) || requests < 0 || requests > Number.MAX_SAFE_INTEGER
    || !Number.isSafeInteger(input) || input < 0 || !Number.isSafeInteger(output) || output < 0
    || requests * input > Number.MAX_SAFE_INTEGER || requests * output > Number.MAX_SAFE_INTEGER
    || !Number.isFinite(rates.input) || rates.input < 0 || !Number.isFinite(rates.output) || rates.output < 0) return unavailable('Invalid or unsafe token/rate arithmetic.');
  return breakdown(requests * input / 1_000_000 * rates.input, requests * output / 1_000_000 * rates.output);
}
export function pricingRequest(line: WorkloadLine, options: EngineOptions, mode: 'standard' | 'batch' = 'standard'): PricingRequest {
  const period = line.pricingPeriod ?? options.deepSeekPeriod;
  return { inputTokens: line.inputTokens, outputTokens: line.outputTokens, asOf: options.asOf ?? CATALOGUE_DATE, mode,
    ...(period === undefined ? {} : { period }) };
}
export function baseForModel(model: Model, line: WorkloadLine, requests: number, options: EngineOptions, mode: 'standard' | 'batch' = 'standard'): Outcome<CostBreakdown> {
  if (model.contextWindow === null) return unavailable('No verified context window.');
  const pricing = pricingForModel(model, pricingRequest(line, options, mode));
  return pricing.status === 'verified' ? calculateBaseCost(requests, line.inputTokens, line.outputTokens, pricing.rates) : unavailable(pricing.reason);
}
