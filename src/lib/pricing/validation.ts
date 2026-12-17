import { PROVIDERS, TASKS, type Model } from '../../types/models';
import type { PriceBand, Source } from './types';

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function validSource(s: Source): boolean {
  try { return new URL(s.url).protocol === 'https:' && isIsoDate(s.verifiedOn); }
  catch { return false; }
}
const nonnegative = (value: number) => Number.isFinite(value) && value >= 0;

export function validateModel(model: Model): string[] {
  const issues: string[] = [];
  const fail = (message: string) => { issues.push(`${model.key}: ${message}`); };
  if (!PROVIDERS.includes(model.provider)) fail('unknown provider');
  if (!model.modelId.trim() || model.key !== `${model.provider}:${model.modelId}`) fail('invalid stable identifier');
  if (!model.displayName.trim()) fail('missing display name');
  if (model.contextWindow !== null && (!Number.isSafeInteger(model.contextWindow) || model.contextWindow <= 0)) fail('invalid context window');
  for (const limit of [model.maxInputTokens, model.maxOutputTokens]) if (limit !== undefined && (!Number.isSafeInteger(limit) || limit <= 0)) fail('invalid token limit');
  const p = model.pricing;
  for (const s of [model.metadataSource, p.source, p.cache.source, p.batch.source]) if (!validSource(s)) fail('invalid source URL/date');
  if (p.currency !== 'USD' || p.unit !== 'per-million-tokens') fail('invalid currency/unit');
  if (!isIsoDate(p.validFrom) || (p.validUntil !== null && (!isIsoDate(p.validUntil) || p.validUntil <= p.validFrom))) fail('invalid validity interval');
  if (p.source.verifiedOn < p.validFrom) fail('verification predates validity');
  const checkBands = (bands: readonly PriceBand[], label: string) => {
    if (bands.length === 0) fail(`${label} has no bands`);
    for (const b of bands) {
      if (!Number.isSafeInteger(b.minInputTokens) || b.minInputTokens < 0 || (b.maxInputTokens !== null && (!Number.isSafeInteger(b.maxInputTokens) || b.maxInputTokens < b.minInputTokens))) fail(`${label} invalid token bounds`);
      const r = b.rates;
      const numbers = [r.input, r.output, r.cachedInputRead, r.cacheStoragePerMillionTokenHour, ...(r.cacheWrites?.map(w => w.usdPerMillionTokens) ?? [])];
      if (numbers.some(n => n !== null && !nonnegative(n))) fail(`${label} nonfinite or negative price`);
      if (r.cacheWrites?.length === 0) fail(`${label} empty cache writes; use null`);
      for (const w of r.cacheWrites ?? []) if (w.retentionSeconds !== null && (!Number.isSafeInteger(w.retentionSeconds) || w.retentionSeconds <= 0)) fail(`${label} invalid cache retention`);
      if (p.cache.status !== 'supported' && (r.cachedInputRead !== null || r.cacheWrites !== null || r.cacheStoragePerMillionTokenHour !== null)) fail(`${label} cache rates without verified policy`);
    }
    for (let i = 0; i < bands.length; i++) {
      const a = bands[i];
      if (!a) continue;
      for (const b of bands.slice(i + 1)) {
        const periodsOverlap = a.period === 'all' || b.period === 'all' || a.period === b.period;
        if (periodsOverlap && a.minInputTokens <= (b.maxInputTokens ?? Infinity) && b.minInputTokens <= (a.maxInputTokens ?? Infinity)) fail(`${label} overlapping bands`);
      }
    }
  };
  if (p.status === 'verified') checkBands(p.standard, 'standard');
  else if (!p.reason.trim() || p.standard !== null) fail('unavailable pricing requires reason and null standard');
  for (const feature of [p.cache, p.batch]) {
    if (feature.status === 'supported') {
      const min = feature.details.minimumTokens;
      if (min !== null && (!Number.isSafeInteger(min) || min < 0)) fail('invalid feature minimum');
      if (feature.details.requirements.length === 0) fail('missing feature requirements');
    } else if (!feature.reason.trim()) fail('unsupported/unverified feature needs reason');
  }
  if (p.batch.status === 'supported') {
    checkBands(p.batch.details.bands, 'batch');
    if (!p.batch.details.completionWindow.trim()) fail('missing batch completion window');
    if (p.cache.status === 'supported' && p.cache.details.batchCombination === 'not-stacked' && p.batch.details.bands.some(b => b.rates.cachedInputRead !== null)) fail('batch illegally stacks caching');
  }
  if (p.cache.status === 'supported') {
    const c = p.cache.details;
    for (const n of [c.maximumRetentionSeconds, c.uncachedTailTokens]) if (n !== undefined && (!Number.isSafeInteger(n) || n < 0)) fail('invalid cache timing/tail');
  }
  for (const task of TASKS) {
    const entry = model.quality[task];
    if (!entry) { fail(`missing task ${task}`); continue; }
    if (!entry.rationale.trim()) fail(`missing rationale for ${task}`);
    if (entry.sources.some(s => !validSource(s))) fail(`invalid quality source for ${task}`);
    if (entry.tier !== 'uncertain' && (entry.sources.length === 0 || entry.evidence === 'insufficient')) fail(`unsupported quality placement for ${task}`);
    if (entry.tier === 'frontier' && entry.evidence !== 'benchmark') fail(`frontier requires benchmark for ${task}`);
  }
  return issues;
}

export function validateCatalogue(models: readonly Model[]): string[] {
  const issues = models.flatMap(validateModel);
  const seen = new Set<string>();
  for (const m of models) {
    if (seen.has(m.key)) issues.push(`duplicate model key: ${m.key}`);
    seen.add(m.key);
  }
  for (const provider of PROVIDERS) if (!models.some(m => m.provider === provider)) issues.push(`missing provider: ${provider}`);
  if (models.length < 18) issues.push('catalogue requires at least 18 models');
  return issues;
}
