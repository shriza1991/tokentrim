import { optimiseWorkloads, validateWorkloads, type WorkloadLine, type CacheAssumption, type EngineOptions, type OptimisationResult, type ValidationError } from '../cost-engine';
import { CATALOGUE_DATE } from '../pricing/catalog';
import { getModel, pricingForModel } from '../pricing/queries';
import { PROVIDERS, TASKS, type Model } from '../../types/models';
import { aiReviewSchema, INTAKE_FIELDS, type AIReview } from './ai-schema';

export const STORAGE_KEY = 'tokentrim.workloads.v1';
export const MAX_ROWS = 50;
export const NUMERIC_FIELDS = ['monthlyRequests', 'inputTokens', 'outputTokens', 'repeatedPrefixPercent', 'batchEligiblePercent'] as const;
export type NumericField = (typeof NUMERIC_FIELDS)[number];
export interface CacheDraft {
  readonly mechanism: '' | CacheAssumption['mechanism'];
  readonly hitRatePercent: string;
  readonly retentionSeconds: string;
  readonly maxReuseGapSeconds: string;
  readonly prefixEligibilityConfirmed: boolean;
  readonly confirmed: boolean;
}
export const EMPTY_CACHE: CacheDraft = { mechanism: '', hitRatePercent: '', retentionSeconds: '', maxReuseGapSeconds: '', prefixEligibilityConfirmed: false, confirmed: false };
export type WorkloadDraft = Omit<WorkloadLine, NumericField | 'pricingPeriod' | 'provider' | 'task' | 'qualityRequirement'> & Record<NumericField, string> & {
  readonly provider: WorkloadLine['provider'] | ''; readonly task: WorkloadLine['task'] | ''; readonly qualityRequirement: WorkloadLine['qualityRequirement'] | '';
  readonly pricingPeriod: '' | 'peak' | 'off-peak'; readonly cache?: CacheDraft; readonly ai?: AIReview;
};
export const draftModel = (row: WorkloadDraft) => row.provider ? getModel(row.provider, row.modelId) : undefined;
export const inputId = (id: string, field: string) => `${id}-${field}`;
export const errorId = (id: string, field: string) => `${inputId(id, field)}-error`;
export const numericValue = (value: string) => value.trim() === '' ? NaN : Number(value);
export const fieldErrors = (errors: readonly ValidationError[], id: string, field: string) => errors.filter(error => error.lineId === id && error.field === field);

export function newDraft(id: string): WorkloadDraft {
  return { id, provider: 'openai', modelId: '', monthlyRequests: '', inputTokens: '', outputTokens: '', task: 'chat', qualityRequirement: 'good-enough', repeatedPrefixPercent: '0', batchEligiblePercent: '0', pricingPeriod: '' };
}

export function exampleDraft(): WorkloadDraft {
  return { ...newDraft('example-1'), provider: 'anthropic', modelId: 'claude-sonnet-5-5', monthlyRequests: '1000', inputTokens: '2000', outputTokens: '1000', task: 'classification-extraction', qualityRequirement: 'cheapest-that-works', repeatedPrefixPercent: '50', batchEligiblePercent: '50' };
}

/** Workload edits revoke model-wide confirmations; provider/model changes discard incompatible assumptions. */
export function editDrafts(rows: readonly WorkloadDraft[], id: string, patch: Partial<WorkloadDraft>): readonly WorkloadDraft[] {
  return rows.map(row => {
    let updated = row.id === id ? { ...row, ...patch } : row;
    if (updated.ai) {
      const fields = { ...updated.ai.fields };
      if (row.id === id) for (const field of INTAKE_FIELDS) if (patch[field] !== undefined && patch[field] !== row[field]) fields[field] = { status: 'edited', note: 'Edited by you. Review the updated workload before calculating.' };
      updated = { ...updated, ai: { ...updated.ai, fields, reviewed: false } };
    }
    if (row.id === id && ((patch.provider !== undefined && patch.provider !== row.provider) || (patch.modelId !== undefined && patch.modelId !== row.modelId))) {
      const { cache: discarded, ...rest } = updated;
      void discarded;
      const changedProvider = patch.provider !== undefined && patch.provider !== row.provider;
      return { ...rest, ...(changedProvider ? { modelId: '', pricingPeriod: '' as const, ...(rest.ai ? { ai: { ...rest.ai, fields: { ...rest.ai.fields, modelId: { status: 'missing' as const, note: 'Provider changed. Choose the actual model on this API host.' }, pricingPeriod: { status: 'missing' as const, note: 'Choose a period if required by the provider.' } } } } : {}) } : {}) };
    }
    return updated.cache ? { ...updated, cache: { ...updated.cache, confirmed: false } } : updated;
  });
}
export function addDraft(rows: readonly WorkloadDraft[], id: string): readonly WorkloadDraft[] {
  return rows.length >= MAX_ROWS ? rows : [...editDrafts(rows, '', {}), newDraft(id)];
}
export function removeDraft(rows: readonly WorkloadDraft[], id: string): readonly WorkloadDraft[] {
  return rows.length <= 1 ? rows : editDrafts(rows.filter(row => row.id !== id), '', {});
}
export function cacheGroups(rows: readonly WorkloadDraft[]): readonly WorkloadDraft[] {
  return rows.filter((row, index) => row.modelId && rows.findIndex(other => other.provider === row.provider && other.modelId === row.modelId) === index);
}
export function updateCache(rows: readonly WorkloadDraft[], owner: WorkloadDraft, patch: Partial<CacheDraft>): readonly WorkloadDraft[] {
  const current = rows.find(row => row.id === owner.id) ?? owner;
  const cache = { ...EMPTY_CACHE, ...current.cache, ...patch, ...(patch.confirmed === undefined ? { confirmed: false } : {}) };
  return rows.map(row => ({ ...row, ...(row.provider === owner.provider && row.modelId === owner.modelId ? { cache } : {}), ...(row.ai ? { ai: { ...row.ai, reviewed: false } } : {}) }));
}

export function cacheSupport(model: Model | undefined): { status: 'available'; mechanisms: readonly CacheAssumption['mechanism'][]; retentions: readonly number[]; maximum: number | null; minimum: number | null } | { status: 'unavailable'; reason: string } {
  if (!model || model.status !== 'available' || model.pricing.status !== 'verified') return { status: 'unavailable', reason: 'Choose a model with verified available pricing first.' };
  const feature = model.pricing.cache;
  if (feature.status !== 'supported') return { status: 'unavailable', reason: feature.reason };
  const p = feature.details;
  if (!p.writeBilling || p.writeBilling === 'unverified' || !p.storageBilling || p.storageBilling !== 'none') return { status: 'unavailable', reason: 'Complete cache write/storage billing is not verified for this model. Cache estimates remain off.' };
  const retentions = [...new Set(model.pricing.standard.flatMap(band => band.rates.cacheWrites?.flatMap(write => write.retentionSeconds === null ? [] : [write.retentionSeconds]) ?? []))];
  if (p.writeBilling === 'quoted' && !retentions.length) return { status: 'unavailable', reason: 'No verified cache write retention is available.' };
  return { status: 'available', mechanisms: p.mechanisms ?? [p.mechanism], retentions, maximum: p.maximumRetentionSeconds ?? null, minimum: p.minimumTokens };
}

function workloadLines(rows: readonly WorkloadDraft[]) {
  return rows.map(row => {
    const { pricingPeriod, cache: omitted, ai: provenance, ...draft } = row;
    void omitted;
    void provenance;
    return { ...draft, monthlyRequests: numericValue(row.monthlyRequests), inputTokens: numericValue(row.inputTokens), outputTokens: numericValue(row.outputTokens),
      repeatedPrefixPercent: numericValue(row.repeatedPrefixPercent), batchEligiblePercent: numericValue(row.batchEligiblePercent),
      ...(pricingPeriod ? { pricingPeriod } : {}) };
  });
}

/** Adapt M2's structured errors to stable form fields, without reimplementing its numeric/context checks. */
export function mapValidationErrors(errors: readonly ValidationError[], rows: readonly WorkloadDraft[]): ValidationError[] {
  return errors.map(error => {
    const row = rows.find(row => row.id === error.lineId);
    if (!row) return error;
    if (error.code === 'unavailable-price' && row.provider === 'deepseek' && !row.pricingPeriod && getModel(row.provider, row.modelId)?.status === 'available') return { ...error, field: 'pricingPeriod', message: 'Choose peak or off-peak pricing. Check the provider’s UTC windows and Chinese public holidays; all requests in this row use that period.' };
    if (error.code === 'infeasible-context') return { ...error, field: /Output|plus output/.test(error.message) ? 'outputTokens' : 'inputTokens', message: `${error.message} Reduce tokens or select a model with an appropriate context/output limit.` };
    if (error.field === 'provider' && !row.provider) return { ...error, message: 'Choose the API provider you pay.' };
    if (error.field === 'task' && !row.task) return { ...error, message: 'Choose the task for this workload.' };
    if (error.field === 'qualityRequirement' && !row.qualityRequirement) return { ...error, message: 'Choose the required quality level.' };
    if (error.field === 'modelId') return { ...error, message: !row.modelId ? 'Choose your current model.' : error.code === 'unknown-model' ? 'This saved model is no longer in the catalogue. Choose another model.' : `This model cannot be priced: ${error.message}` };
    return error;
  });
}

export function calculateDrafts(rows: readonly WorkloadDraft[], meterlineEnabled = false): OptimisationResult {
  const unreviewed = rows.find(row => row.ai && !row.ai.reviewed);
  if (unreviewed) return { status: 'error', errors: [{ lineId: unreviewed.id, field: 'ai.reviewed', code: 'invalid-input', message: 'Review all AI-extracted values, complete missing fields and confirm before calculating.' }] };
  const lines = workloadLines(rows);
  const baseOptions: EngineOptions = { asOf: CATALOGUE_DATE, meterlineEnabled };
  const validated = validateWorkloads(lines, baseOptions);
  const errors: ValidationError[] = validated.status === 'error' ? mapValidationErrors(validated.errors, rows) : [];
  const caching: Record<string, CacheAssumption> = {};
  for (const owner of cacheGroups(rows)) {
    const model = draftModel(owner);
    const support = cacheSupport(model);
    const draft = owner.cache;
    if (!draft?.confirmed) continue;
    const add = (field: string, message: string) => { errors.push({ lineId: owner.id, field: `cache.${field}`, code: 'invalid-option', message }); };
    // An unverified optional feature must not prevent otherwise valid baseline pricing.
    if (!model || support.status === 'unavailable') continue;
    const start = errors.length;
    const hit = numericValue(draft.hitRatePercent), retention = numericValue(draft.retentionSeconds), gap = numericValue(draft.maxReuseGapSeconds);
    if (!Number.isFinite(hit) || hit < 0 || hit > 100) add('hitRatePercent', 'Enter an estimated cache-hit percentage from 0 to 100. It is not measured or guaranteed.');
    if (!draft.mechanism || !support.mechanisms.includes(draft.mechanism)) add('mechanism', 'Choose a supported cache mechanism.');
    if (!Number.isSafeInteger(retention) || retention <= 0 || (support.retentions.length > 0 && !support.retentions.includes(retention)) || (support.maximum !== null && retention > support.maximum)) add('retentionSeconds', 'Choose a positive, supported retention in seconds within the provider limit.');
    if (!Number.isSafeInteger(gap) || gap < 0 || (Number.isFinite(retention) && gap > retention)) add('maxReuseGapSeconds', 'Enter a nonnegative whole-second reuse gap no greater than retention.');
    if (support.minimum === null && !draft.prefixEligibilityConfirmed) add('prefixEligibilityConfirmed', 'Confirm measured prefix eligibility; this provider does not publish a numeric minimum.');
    if (rows.some(row => row.provider === owner.provider && row.modelId === owner.modelId && (Object.keys(EMPTY_CACHE) as (keyof CacheDraft)[]).some(field => (row.cache ?? EMPTY_CACHE)[field] !== draft[field]))) add('confirmed', 'Rows using this model have conflicting saved assumptions. Re-enter and confirm one shared set of estimates.');
    if (errors.length === start && draft.mechanism) caching[model.key] = { mechanism: draft.mechanism, hitRatePercent: hit, retentionSeconds: retention, maxReuseGapSeconds: gap, prefixEligibilityConfirmed: draft.prefixEligibilityConfirmed };
  }
  if (errors.length) return { status: 'error', errors };
  return optimiseWorkloads(lines, { ...baseOptions, caching });
}

export function serializeDrafts(rows: readonly WorkloadDraft[]): string {
  return JSON.stringify({ version: 3, rows });
}

/** Validate storage shape, not numeric validity: unfinished/invalid edits must survive reload. */
export function restoreDrafts(saved: string | null): { status: 'empty' } | { status: 'invalid' } | { status: 'restored'; rows: WorkloadDraft[] } {
  if (saved === null) return { status: 'empty' };
  try {
    const data: unknown = JSON.parse(saved);
    if (typeof data !== 'object' || data === null || !('version' in data) || typeof data.version !== 'number' || ![1, 2, 3].includes(data.version) || !('rows' in data) || !Array.isArray(data.rows) || data.rows.length < 1 || data.rows.length > MAX_ROWS) return { status: 'invalid' };
    const ids = new Set<string>();
    const rows: WorkloadDraft[] = [];
    for (const value of data.rows as unknown[]) {
      if (typeof value !== 'object' || value === null) return { status: 'invalid' };
      const row = value as Record<string, unknown>;
      if (typeof row.id !== 'string' || !/^[\w-]{1,100}$/.test(row.id) || ids.has(row.id)
        || !(row.provider === '' || PROVIDERS.some(provider => provider === row.provider)) || typeof row.modelId !== 'string' || row.modelId.length > 256
        || !(row.task === '' || TASKS.some(task => task === row.task)) || typeof row.qualityRequirement !== 'string' || !['', 'must-stay-frontier', 'good-enough', 'cheapest-that-works'].includes(row.qualityRequirement)
        || typeof row.pricingPeriod !== 'string' || !['', 'peak', 'off-peak'].includes(row.pricingPeriod)
        || NUMERIC_FIELDS.some(field => typeof row[field] !== 'string' || row[field].length > 100)) return { status: 'invalid' };
      if (row.cache !== undefined) {
        const c = row.cache;
        if (typeof c !== 'object' || c === null || !('mechanism' in c) || typeof c.mechanism !== 'string' || !['', 'explicit', 'implicit', 'automatic'].includes(c.mechanism)
          || !('confirmed' in c) || typeof c.confirmed !== 'boolean' || !('prefixEligibilityConfirmed' in c) || typeof c.prefixEligibilityConfirmed !== 'boolean'
          || ['hitRatePercent', 'retentionSeconds', 'maxReuseGapSeconds'].some(field => !(field in c) || typeof (c as Record<string, unknown>)[field] !== 'string' || String((c as Record<string, unknown>)[field]).length > 100)) return { status: 'invalid' };
      }
      if (row.ai !== undefined && !aiReviewSchema.safeParse(row.ai).success) return { status: 'invalid' };
      ids.add(row.id);
      rows.push({ ...row, ...(row.ai ? { ai: { ...aiReviewSchema.parse(row.ai), reviewed: false } } : {}) } as WorkloadDraft);
    }
    return { status: 'restored', rows };
  } catch { return { status: 'invalid' }; }
}

export function modelPriceNote(row: WorkloadDraft): string {
  if (!row.modelId) return 'Choose the model you currently pay for.';
  const model = draftModel(row);
  if (!model) return 'Saved model not found in the catalogue. Choose another model.';
  const price = pricingForModel(model, { inputTokens: Number.isSafeInteger(numericValue(row.inputTokens)) && numericValue(row.inputTokens) >= 0 ? numericValue(row.inputTokens) : 0,
    outputTokens: Number.isSafeInteger(numericValue(row.outputTokens)) && numericValue(row.outputTokens) >= 0 ? numericValue(row.outputTokens) : 0,
    ...(row.pricingPeriod ? { period: row.pricingPeriod } : {}), asOf: CATALOGUE_DATE });
  return price.status === 'verified' ? `Verified text pricing; context ${model.contextWindow?.toLocaleString('en-US') ?? 'unknown'} tokens. Token limits and prompt-length bands are enforced on calculation.` : `Pricing unavailable for these inputs: ${price.reason}`;
}
