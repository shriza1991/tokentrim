import { describe, expect, it } from 'vitest';
import { MODEL_CATALOG } from '../../src/lib/pricing/catalog';
import { detectIncompletePricing, getEligibleModels, getModel, getVerifiedPricing, listAvailableModels, listProviders, pricingForModel, supportsPricingOperation } from '../../src/lib/pricing/queries';
import { isIsoDate, validateCatalogue, validateModel } from '../../src/lib/pricing/validation';
import { placements, placement, meetsQuality } from '../../src/lib/pricing/quality-tiers';
import { PROVIDERS, TASKS, type Model, type Provider } from '../../src/types/models';
import type { Pricing, TokenRates } from '../../src/lib/pricing/types';

function model(provider: Provider, id: string): Model {
  const value = getModel(provider, id);
  if (!value) throw new Error(`Missing fixture ${provider}:${id}`);
  return value;
}
function price(provider: Provider, id: string, inputTokens = 0, mode: 'standard' | 'batch' = 'standard'): TokenRates {
  const value = getVerifiedPricing(provider, id, { inputTokens, mode });
  if (value.status !== 'verified') throw new Error(value.reason);
  return value.rates;
}
function withRates(rates: TokenRates): Model {
  const original = model('openai', 'gpt-6-luna');
  const p: Pricing = { ...original.pricing, status: 'verified', standard: [{ minInputTokens: 0, maxInputTokens: null, period: 'all', rates }] };
  return { ...original, pricing: p };
}

describe('catalogue integrity', () => {
  it('covers six providers and at least eighteen models', () => {
    expect(listProviders()).toEqual(PROVIDERS);
    expect(MODEL_CATALOG).toHaveLength(20);
    for (const p of PROVIDERS) expect(MODEL_CATALOG.some(m => m.provider === p)).toBe(true);
    expect(validateCatalogue(MODEL_CATALOG)).toEqual([]);
  });
  it('has unique composite identifiers and distinguishes hosting from creation', () => {
    expect(new Set(MODEL_CATALOG.map(m => m.key)).size).toBe(MODEL_CATALOG.length);
    expect(model('groq', 'openai/gpt-oss-120b').creator).toBe('openai');
    expect(model('groq', 'llama-3.1-8b-instant').creator).toBe('meta');
    expect(getModel('openai', 'openai/gpt-oss-120b')).toBeUndefined();
    expect(getVerifiedPricing('groq', 'unknown').status).toBe('unavailable');
  });
  it('lists production availability separately from price availability', () => {
    expect(listAvailableModels()).toHaveLength(18);
    expect(listAvailableModels('deepseek')).toHaveLength(2);
    expect(listAvailableModels('groq').every(m => m.status === 'available')).toBe(true);
  });
  it.each([-1, Infinity, NaN])('rejects invalid prices: %s', n => {
    const broken = withRates({ ...price('openai', 'gpt-6-luna'), input: n });
    expect(validateModel(broken).join(' ')).toContain('nonfinite or negative');
    expect(pricingForModel(broken).status).toBe('unavailable');
  });
  it('rejects invalid cache prices, dates, sources, identifiers, duplicate and overlapping bands', () => {
    const base = model('openai', 'gpt-6-luna');
    expect(validateModel(withRates({ ...price('openai', base.modelId), cachedInputRead: -0.1 })).length).toBeGreaterThan(0);
    expect(validateModel({ ...base, key: 'bad', metadataSource: { url: 'file:///bad', verifiedOn: '2026-02-30' } }).length).toBeGreaterThan(0);
    expect(validateCatalogue([...MODEL_CATALOG, base]).join(' ')).toContain('duplicate');
    if (base.pricing.status !== 'verified') throw new Error('Expected verified fixture');
    const broken = { ...base, pricing: { ...base.pricing, standard: [...base.pricing.standard, ...base.pricing.standard] } };
    expect(validateModel(broken).join(' ')).toContain('overlapping');
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('2026-12-17')).toBe(true);
  });
  it('requires valid source dates/HTTPS URLs for every model and policy', () => {
    for (const m of MODEL_CATALOG) {
      for (const s of [m.metadataSource, m.pricing.source, m.pricing.cache.source, m.pricing.batch.source]) {
        expect(new URL(s.url).protocol).toBe('https:');
        expect(s.verifiedOn).toBe('2026-12-17');
      }
    }
  });
});

describe('provider-specific verified prices', () => {
  it('keeps enterprise quote prices explicitly unavailable', () => {
    const m = model('groq', 'llama-3.3-70b-versatile');
    expect(m.pricing.status).toBe('unavailable');
    expect(m.pricing.standard).toBeNull();
    expect(getVerifiedPricing(m.provider, m.modelId).status).toBe('unavailable');
    expect(detectIncompletePricing(m).join(' ')).toContain('Contact Sales');
  });
  it('enforces Haiku threshold on the entire request, including cached input', () => {
    expect(price('anthropic', 'claude-haiku-5-5', 100000).input).toBe(0.1);
    expect(price('anthropic', 'claude-haiku-5-5', 100001).input).toBe(0.5);
    expect(price('anthropic', 'claude-haiku-5-5', 100001).cachedInputRead).toBe(0.05);
    expect(price('anthropic', 'claude-haiku-5-5', 100001, 'batch').input).toBe(0.25);
  });
  it('preserves TTL-dependent write rates and batch stacking for Anthropic', () => {
    const m = model('anthropic', 'claude-sonnet-5-5');
    expect(m.pricing.cache.status === 'supported' && m.pricing.cache.details.minimumTokens).toBe(512);
    expect(price(m.provider, m.modelId).cacheWrites).toEqual([
      { retentionSeconds: 300, usdPerMillionTokens: 2.5, billing: 'replaces-input' },
      { retentionSeconds: 3600, usdPerMillionTokens: 4, billing: 'replaces-input' },
    ]);
    expect(price(m.provider, m.modelId, 0, 'batch').cachedInputRead).toBe(0.05);
    expect(price(m.provider, m.modelId, 0, 'batch').cacheWrites?.[1]?.usdPerMillionTokens).toBe(2);
  });
  it('keeps OpenAI cache writes separate from reads and blocks conflicting long-context prices', () => {
    expect(price('openai', 'gpt-6-luna', 272000).input).toBe(0.1);
    expect(getVerifiedPricing('openai', 'gpt-6-luna', { inputTokens: 272001 }).status).toBe('unavailable');
    expect(price('openai', 'gpt-6-luna').cacheWrites?.[1]?.usdPerMillionTokens).toBe(0.25);
    expect(price('openai', 'gpt-6.3-astra', 0, 'batch').input).toBe(4);
  });
  it('does not stack Groq batch with caching', () => {
    const m = model('groq', 'openai/gpt-oss-120b');
    expect(price(m.provider, m.modelId).cachedInputRead).toBe(0.165);
    expect(price(m.provider, m.modelId, 0, 'batch').cachedInputRead).toBeNull();
    expect(supportsPricingOperation(m, 'cache-read', { mode: 'batch' })).toBe(false);
    expect(supportsPricingOperation(m, 'cache-write')).toBe(false);
  });
  it('encodes Gemini storage, batch rates and published expiration', () => {
    expect(price('google', 'gemini-3.5-flash-lite').cacheStoragePerMillionTokenHour).toBe(1);
    expect(price('google', 'gemini-3.5-flash-lite', 0, 'batch').cachedInputRead).toBe(0.015);
    expect(price('google', 'gemini-4-carbon').cacheStoragePerMillionTokenHour).toBeNull();
    expect(getVerifiedPricing('google', 'gemini-4-carbon', { asOf: '2027-01-11' }).status).toBe('verified');
    expect(getVerifiedPricing('google', 'gemini-4-carbon', { asOf: '2027-01-12' }).status).toBe('unavailable');
  });
  it('requires explicit DeepSeek peak/off-peak and does not guess batch rates', () => {
    const id = 'deepseek-flash';
    expect(getVerifiedPricing('deepseek', id).status).toBe('unavailable');
    const peak = getVerifiedPricing('deepseek', id, { period: 'peak' });
    const off = getVerifiedPricing('deepseek', id, { period: 'off-peak' });
    expect(peak.status === 'verified' && peak.rates.input).toBe(0.3);
    expect(off.status === 'verified' && off.rates.input).toBe(0.15);
    expect(getVerifiedPricing('deepseek', id, { period: 'peak', mode: 'batch' }).status).toBe('unavailable');
  });
  it('exposes incomplete Mistral caching without preventing ordinary pricing', () => {
    const m = model('mistral', 'mistral-small-2603');
    expect(pricingForModel(m).status).toBe('verified');
    expect(supportsPricingOperation(m, 'cache-read')).toBe(false);
    expect(detectIncompletePricing(m).join(' ')).toContain('unverified');
    expect(price(m.provider, m.modelId, 0, 'batch').input).toBe(0.075);
  });
  it.each([-1, NaN, Infinity, 1.5, Number.MAX_SAFE_INTEGER])('fails closed for invalid/out-of-context input: %s', inputTokens => {
    expect(getVerifiedPricing('google', 'gemini-4-carbon', { inputTokens }).status).toBe('unavailable');
  });
  it('rejects pre-verification and malformed dates', () => {
    for (const asOf of ['2026-12-16', '2026-02-30', 'today']) expect(getVerifiedPricing('openai', 'gpt-6-luna', { asOf }).status).toBe('unavailable');
  });
});

describe('task quality eligibility', () => {
  it('has a placement for every supported task', () => {
    for (const m of MODEL_CATALOG) expect(Object.keys(m.quality).sort()).toEqual([...TASKS].sort());
  });
  it('requires benchmark evidence for frontier and excludes uncertain models', () => {
    const frontier = getEligibleModels('code-generation', 'must-stay-frontier');
    expect(frontier.map(m => m.modelId)).toEqual(['gpt-6.3-astra', 'claude-fable-5-2', 'claude-opus-5-5']);
    expect(frontier.every(m => m.quality['code-generation'].evidence === 'benchmark')).toBe(true);
    expect(getEligibleModels('rag-qa', 'must-stay-frontier')).toEqual([]);
  });
  it('does not promote cheap/compact models to unsupported tasks', () => {
    const haiku = model('anthropic', 'claude-haiku-5-5');
    expect(meetsQuality(haiku, 'classification-extraction', 'cheapest-that-works')).toBe(true);
    expect(meetsQuality(haiku, 'classification-extraction', 'good-enough')).toBe(false);
    expect(meetsQuality(haiku, 'agentic', 'cheapest-that-works')).toBe(false);
    expect(getEligibleModels('summarisation', 'cheapest-that-works').map(m => m.modelId)).toEqual(['claude-haiku-5-5']);
    expect(getEligibleModels('summarisation', 'good-enough')).toEqual([]);
  });
  it('uses a monotone quality floor and never ranks candidates by price', () => {
    const basic = getEligibleModels('code-generation', 'cheapest-that-works');
    const capable = getEligibleModels('code-generation', 'good-enough');
    const frontier = getEligibleModels('code-generation', 'must-stay-frontier');
    expect(capable.every(m => basic.includes(m))).toBe(true);
    expect(frontier.every(m => capable.includes(m))).toBe(true);
    expect(getEligibleModels('code-generation', 'must-stay-frontier', { inputTokens: 300000 }).some(m => m.provider === 'openai')).toBe(false);
  });
  it('rejects fabricated frontier metadata and excludes unpriced or restricted candidates', () => {
    const base = model('groq', 'llama-3.1-8b-instant');
    const fake: Model = { ...base, quality: placements({ chat: placement('frontier', 'https://example.com/evidence', 'fixture') }) };
    expect(validateModel(fake).join(' ')).toContain('frontier requires benchmark');
    expect(getEligibleModels('chat', 'cheapest-that-works', {}, [fake])).toEqual([]);
  });
});
