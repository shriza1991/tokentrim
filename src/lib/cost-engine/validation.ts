import { PROVIDERS, TASKS, type Model } from '../../types/models';
import { MODEL_CATALOG } from '../pricing/catalog';
import { getModel } from '../pricing/queries';
import { isIsoDate } from '../pricing/validation';
import { baseForModel, MAX_MONTHLY_USD } from './base-cost';
import type { EngineOptions, ValidationError, WorkloadLine } from './types';

const record = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const oneOf = <T extends string>(v: unknown, choices: readonly T[]): v is T => choices.some(c => c === v);
const percentage = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100;
const safe = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
export type ValidatedWorkloads = { status: 'success'; lines: readonly WorkloadLine[] } | { status: 'error'; errors: readonly ValidationError[] };

/** Runtime boundary for JSON/manual forms. Errors retain line/field identity. */
export function validateWorkloads(input: unknown, options: EngineOptions = {}, models: readonly Model[] = MODEL_CATALOG): ValidatedWorkloads {
  const errors: ValidationError[] = [];
  const add = (lineId: string | null, field: string, code: ValidationError['code'], message: string) => { errors.push({ lineId, field, code, message }); };
  if (!record(options)) return { status: 'error', errors: [{ lineId: null, field: 'options', code: 'invalid-option', message: 'Options must be an object.' }] };
  if (options.asOf !== undefined && (typeof options.asOf !== 'string' || !isIsoDate(options.asOf))) add(null, 'asOf', 'invalid-option', 'Use an ISO calendar date.');
  if (options.deepSeekPeriod !== undefined && !oneOf(options.deepSeekPeriod, ['peak', 'off-peak'])) add(null, 'deepSeekPeriod', 'invalid-option', 'Select peak or off-peak explicitly.');
  if (options.meterlineEnabled !== undefined && typeof options.meterlineEnabled !== 'boolean') add(null, 'meterlineEnabled', 'invalid-option', 'Expected boolean.');
  if (options.routing !== undefined) {
    const r = options.routing;
    if (!record(r) || r.classifier !== 'validated-fixed-schema' || typeof r.justification !== 'string' || !r.justification.trim()
      || (r.easyRequestPercent !== undefined && (!percentage(r.easyRequestPercent) || r.easyRequestPercent === 0 || r.easyRequestPercent === 100))) add(null, 'routing', 'invalid-option', 'Routing requires a validated classifier, justification and a split strictly between 0 and 100.');
  }
  if (options.caching !== undefined) {
    if (!record(options.caching)) add(null, 'caching', 'invalid-option', 'Expected model-keyed cache assumptions.');
    else for (const [key, c] of Object.entries(options.caching)) {
      if (!models.some(m => m.key === key)) add(null, `caching.${key}`, 'invalid-option', 'Unknown cache model key.');
      if (!record(c) || !oneOf(c.mechanism, ['implicit', 'explicit', 'automatic']) || !percentage(c.hitRatePercent)
        || !safe(c.retentionSeconds) || c.retentionSeconds === 0 || !safe(c.maxReuseGapSeconds)
        || (c.prefixEligibilityConfirmed !== undefined && typeof c.prefixEligibilityConfirmed !== 'boolean')) { add(null, `caching.${key}`, 'invalid-option', 'Invalid cache mechanism, hit percentage or timing.'); continue; }
      if (c.storage !== undefined && (!record(c.storage) || !safe(c.storage.prefixCopies) || c.storage.prefixCopies === 0
        || typeof c.storage.hoursPerCopy !== 'number' || !Number.isFinite(c.storage.hoursPerCopy) || c.storage.hoursPerCopy <= 0
        || c.storage.hoursPerCopy > c.retentionSeconds / 3600)) add(null, `caching.${key}.storage`, 'invalid-option', 'Storage requires positive safe creations and finite hours within the selected TTL.');
    }
  }
  if (!Array.isArray(input)) return { status: 'error', errors: [...errors, { lineId: null, field: 'workloads', code: 'invalid-input', message: 'Expected an array of workload lines.' }] };
  const ids = new Set<string>();
  const lines: WorkloadLine[] = [];
  let total = 0;
  for (const raw of input as readonly unknown[]) {
    if (!record(raw)) { add(null, 'line', 'invalid-input', 'Each workload must be an object.'); continue; }
    const id = typeof raw.id === 'string' ? raw.id : null;
    const start = errors.length;
    if (id === null || !id.trim()) add(id, 'id', 'invalid-input', 'ID must be nonempty.');
    else { if (ids.has(id)) add(id, 'id', 'duplicate-id', 'Workload IDs must be unique.'); ids.add(id); }
    if (!oneOf(raw.provider, PROVIDERS)) add(id, 'provider', 'invalid-input', 'Unknown provider.');
    if (typeof raw.modelId !== 'string' || !raw.modelId.trim()) add(id, 'modelId', 'invalid-input', 'Expected model ID.');
    for (const field of ['monthlyRequests', 'inputTokens', 'outputTokens'] as const) if (!safe(raw[field])) add(id, field, 'invalid-number', 'Use a nonnegative safe integer.');
    for (const field of ['repeatedPrefixPercent', 'batchEligiblePercent'] as const) if (!percentage(raw[field])) add(id, field, 'invalid-number', 'Use a finite percentage from 0 through 100.');
    if (!oneOf(raw.task, TASKS)) add(id, 'task', 'invalid-input', 'Unknown task.');
    if (!oneOf(raw.qualityRequirement, ['must-stay-frontier', 'good-enough', 'cheapest-that-works'])) add(id, 'qualityRequirement', 'invalid-input', 'Unknown quality requirement.');
    if (raw.pricingPeriod !== undefined && !oneOf(raw.pricingPeriod, ['peak', 'off-peak'])) add(id, 'pricingPeriod', 'invalid-input', 'Select peak or off-peak.');
    if (errors.length !== start) continue;
    // Every field has been checked above; copy to avoid retaining mutable caller input.
    const line = { ...raw } as unknown as WorkloadLine;
    const current = getModel(line.provider, line.modelId, models);
    if (!current) { add(id, 'modelId', 'unknown-model', 'No catalogue model with that provider/ID.'); continue; }
    if (!Number.isSafeInteger(line.monthlyRequests * line.inputTokens) || !Number.isSafeInteger(line.monthlyRequests * line.outputTokens)
      || !Number.isSafeInteger(line.inputTokens + line.outputTokens)) { add(id, 'monthlyRequests', 'unsafe-total', 'Monthly token volumes exceed safe integer precision.'); continue; }
    const result = baseForModel(current, line, line.monthlyRequests, options);
    if (result.status === 'unavailable') {
      add(id, 'modelId', /context|input limit|output limit/.test(result.reason) ? 'infeasible-context' : 'unavailable-price', result.reason); continue;
    }
    total += result.value.total;
    lines.push(line);
  }
  if (!Number.isFinite(total) || total > MAX_MONTHLY_USD) add(null, 'totals', 'unsafe-total', 'Aggregate monthly/annual amounts exceed safe calculation bounds.');
  return errors.length ? { status: 'error', errors } : { status: 'success', lines };
}
