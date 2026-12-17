import type { Model, ModelCategory, Provider, Task, Placement } from '../../types/models';
import type { BatchPolicy, CachePolicy, Feature, PriceBand, Pricing, Source, TokenRates } from './types';
import { placement, placements, source, VERIFIED_ON } from './quality-tiers';

export const CATALOGUE_DATE = VERIFIED_ON;
const urls = {
  openai: 'https://developers.openai.com/api/docs/pricing',
  anthropic: 'https://platform.claude.com/docs/en/about-claude/pricing',
  google: 'https://aistudio.google.com/docs/pricing',
  mistral: 'https://docs.mistral.ai/inference/pricing',
  deepseek: 'https://api-docs.deepseek.com/quick_start/pricing/',
  groq: 'https://console.groq.com/docs/models',
};
const unknown = <T>(url: string, reason: string): Feature<T> => ({ status: 'unverified', reason, source: source(url) });
const supported = <T>(details: T, url: string): Feature<T> => ({ status: 'supported', details, source: source(url) });
const rates = (input: number, output: number, cachedInputRead: number | null = null, cacheWrites: TokenRates['cacheWrites'] = null, cacheStoragePerMillionTokenHour: number | null = null): TokenRates =>
  ({ input, output, cachedInputRead, cacheWrites, cacheStoragePerMillionTokenHour });
const band = (r: TokenRates, max: number | null = null, min = 0, period: PriceBand['period'] = 'all'): PriceBand =>
  ({ minInputTokens: min, maxInputTokens: max, period, rates: r });
const cache = (url: string, mechanism: CachePolicy['mechanism'], minimumTokens: number | null, requirements: readonly string[], batchCombination: CachePolicy['batchCombination']): Feature<CachePolicy> =>
  supported({ mechanism, minimumTokens, requirements, exclusions: ['No guaranteed hit; use measured eligible cached tokens.'], batchCombination }, url);
const batch = (url: string, bands: readonly PriceBand[], completionWindow: string): Feature<BatchPolicy> =>
  supported({ bands, completionWindow, minimumTokens: null, requirements: ['Asynchronous batch endpoint; model and account must be eligible.'], exclusions: ['Synchronous requests do not qualify.'] }, url);
function pricing(provider: Provider, standard: readonly PriceBand[], caching: Feature<CachePolicy>, batching: Feature<BatchPolicy>, limitations: readonly string[] = [], validUntil: string | null = null): Pricing {
  return { status: 'verified', currency: 'USD', unit: 'per-million-tokens', source: source(urls[provider]), validFrom: VERIFIED_ON, validUntil, standard, cache: caching, batch: batching, limitations };
}
function model(provider: Provider, modelId: string, displayName: string, category: ModelCategory, contextWindow: number, metadataUrl: string, p: Pricing, quality: Partial<Record<Task, Placement>> = {}, extra: Partial<Pick<Model, 'creator' | 'status' | 'limitations' | 'contextSemantics'>> = {}): Model {
  return { key: `${provider}:${modelId}`, provider, creator: provider === 'groq' ? 'openai' : provider, modelId, displayName, category, contextWindow, contextSemantics: 'provider-unspecified', status: 'available', metadataSource: source(metadataUrl), limitations: ['API identifiers may track provider revisions; snapshot prices require periodic review.'], pricing: p, quality: placements(quality), ...extra };
}
const astraEvidence = 'https://openai.com/index/introducing-gpt-6-3-astra/';
const codeFrontier = placement('frontier', astraEvidence, 'Published Terminal-Bench 4.1 and FrontierCode-AA comparisons support current top-cohort coding; task policy judgment.', 'benchmark');
const anthropicCache = cache('https://platform.claude.com/docs/en/build-with-claude/prompt-caching', 'explicit', 512, ['Identical prefix and cache_control; five-minute default or one-hour TTL.'], 'supported');

const openaiModels: Model[] = ([
  ['gpt-6.3-astra', 'GPT-6.3 Astra', 'flagship', 8, 40, 0.4],
  ['gpt-6.2-sol', 'GPT-6.2 Sol', 'general', 2, 10, 0.1],
  ['gpt-6.1-terra', 'GPT-6.1 Terra', 'general', 1, 5, 0.05],
  ['gpt-6-luna', 'GPT-6 Luna', 'compact', 0.1, 0.5, 0.01],
] satisfies [string, string, ModelCategory, number, number, number][]).map(([id, name, category, input, output, read]) => {
  const url = `https://developers.openai.com/api/docs/models/${id}`;
  const r = rates(input, output, read, [
    { retentionSeconds: 1800, usdPerMillionTokens: input * 1.25, billing: 'replaces-input' },
    { retentionSeconds: 43200, usdPerMillionTokens: input * 2.5, billing: 'replaces-input' },
  ]);
  const br = rates(input / 2, output / 2, read / 2, r.cacheWrites?.map(w => ({ ...w, usdPerMillionTokens: w.usdPerMillionTokens / 2 })) ?? null);
  const q: Partial<Record<Task, Placement>> = id === 'gpt-6.3-astra' ? { 'code-generation': codeFrontier, agentic: codeFrontier } : {};
  if (id === 'gpt-6.2-sol') {
    q['code-generation'] = placement('capable', url, 'Official coding use; scoped generation only. No frontier claim.');
    q.agentic = placement('capable', url, 'Documented tools and agent deployment; engineering judgment for bounded workflows.');
  }
  if (id === 'gpt-6.1-terra') q.chat = placement('capable', url, 'Documented drafting and revision; conversational writing policy judgment.');
  return model('openai', id, name, category, 1050000, url, pricing('openai', [band(r, 272000)],
    cache('https://developers.openai.com/api/docs/guides/prompt-caching', 'implicit', 1024, ['Exact visible prefix; explicit breakpoints also supported.', '12-hour writes require Responses API.'], 'supported'),
    batch(urls.openai, [band(br, 272000)], 'Asynchronous Batch API'),
    ['Requests above 272,000 input tokens blocked: model pages and flattened pricing page disagree on long-context output rates.', 'Standard global text rates only. Fast, Ultrafast, background, regional, FedRAMP, Private Inference and tool fees excluded.']), q);
});

const anthropicModels: Model[] = ([
  ['claude-fable-5-2', 'Claude Fable 5.2', 'flagship', 8, 40, 0.2, 'fable-5-2'],
  ['claude-opus-5-5', 'Claude Opus 5.5', 'flagship', 4, 20, 0.2, 'opus-5-5'],
  ['claude-sonnet-5-5', 'Claude Sonnet 5.5', 'general', 2, 10, 0.1, 'sonnet-5-5'],
  ['claude-haiku-5-5', 'Claude Haiku 5.5', 'compact', 0.1, 0.5, 0.01, 'haiku-5-5'],
] satisfies [string, string, ModelCategory, number, number, number, string][]).map(([id, name, category, input, output, read, slug]) => {
  const url = `https://platform.claude.com/docs/en/models/${slug}/overview`;
  const make = (i: number, o: number, c: number) => rates(i, o, c, [
    { retentionSeconds: 300, usdPerMillionTokens: i * 1.25, billing: 'replaces-input' },
    { retentionSeconds: 3600, usdPerMillionTokens: i * 2, billing: 'replaces-input' },
  ]);
  const haiku = slug === 'haiku-5-5';
  const standard = haiku ? [band(make(input, output, read), 100000), band(make(0.5, 2.5, 0.05), null, 100001)] : [band(make(input, output, read))];
  // Anthropic explicitly documents that batch and cache multipliers stack.
  const bb = standard.map(b => ({ ...b, rates: rates(b.rates.input / 2, b.rates.output / 2,
    b.rates.cachedInputRead === null ? null : b.rates.cachedInputRead / 2,
    b.rates.cacheWrites?.map(w => ({ ...w, usdPerMillionTokens: w.usdPerMillionTokens / 2 })) ?? null) }));
  const q: Partial<Record<Task, Placement>> = {};
  if (haiku) q['classification-extraction'] = placement('basic', url, 'Explicit classification/extraction use; bounded schemas require application evals.');
  else if (slug === 'sonnet-5-5') {
    const p = placement('capable', 'https://www.anthropic.com/claude-sonnet-5-5', 'Terminal-Bench 4.0 supports scoped coding and tool workflows; not directly comparable to 4.1.', 'benchmark');
    q['code-generation'] = p; q.agentic = p;
  } else {
    q['code-generation'] = codeFrontier; q.agentic = codeFrontier;
  }
  return model('anthropic', id, name, category, 1000000, url, pricing('anthropic', standard, anthropicCache, batch(urls.anthropic, bb, 'Message Batches, typically within 24 hours'),
    ['Global standard text only; US-only inference and fast mode excluded.', 'Cache reads/writes count toward Haiku prompt threshold; batch hits are best effort.']), q);
});

const googleModels: Model[] = ([
  ['gemini-4-carbon', 'Gemini 4 Carbon', 'flagship', 4, 20, 0.2],
  ['gemini-4-hydrogen', 'Gemini 4 Hydrogen', 'general', 1.5, 7.5, 0.075],
  ['gemini-3.5-flash-lite', 'Gemini 3.5 Flash-Lite', 'compact', 0.3, 2.5, 0.03],
] satisfies [string, string, ModelCategory, number, number, number][]).map(([id, name, category, input, output, read]) => {
  const url = `https://aistudio.google.com/docs/models/${id}`;
  const lite = id === 'gemini-3.5-flash-lite';
  const q: Partial<Record<Task, Placement>> = lite ? { 'classification-extraction': placement('basic', url, 'Documented simple extraction and document parsing; no frontier evidence.') } : {
    'code-generation': placement('capable', url, 'Documented software engineering use; exact-version independent frontier evidence not established.'),
    agentic: placement('capable', url, 'Documented multi-step agent support; bounded workflow policy judgment.'),
  };
  return model('google', id, name, category, 1048576, url, pricing('google', [band(rates(input, output, read, null, lite ? 1 : null))],
    cache('https://aistudio.google.com/docs/caching', lite ? 'explicit' : 'implicit', 4096,
      lite ? ['Explicit storage billed per token-hour. Creation/write tariff not verified; cache cost estimation unavailable. Implicit caching also exists but its full selected-model estimator policy remains unverified.'] : ['Implicit prefix matching only; no explicit caching or storage fee before published change.', 'A trailing 2,050-token window is recomputed at ordinary input rates; use actual cached token counts.'], 'supported'),
    batch(urls.google, [band(rates(input / 2, output / 2, read / 2, null, lite ? 1 : null))], 'Batch API asynchronous'),
    ['Paid global text rates; thinking tokens billed as output. Grounding, tools, multimodal, priority, flex and free/contributor tiers excluded.', ...(lite ? ['Cache creation/write tariff unverified; no cache savings estimated.'] : ['Gemini 4 cache billing changes January 12, 2027; these entries expire then.'])], lite ? null : '2027-01-12'), q,
    { contextSemantics: lite ? 'input' : 'combined' });
});

const mistralModels: Model[] = ([
  ['mistral-large-4-0', 'Mistral Large 4', 'flagship', 1000000, 0.7, 2.1, 'mistral-large-4-0'],
  ['mistral-small-2603', 'Mistral Small 4', 'general', 256000, 0.15, 0.6, 'mistral-small-4-0-26-03'],
  ['ministral-3b-2512', 'Ministral 3 3B', 'compact', 256000, 0.1, 0.1, 'ministral-3-3b-25-12'],
] satisfies [string, string, ModelCategory, number, number, number, string][]).map(([id, name, category, context, input, output, slug]) => {
  const url = `https://docs.mistral.ai/models/${slug}`;
  const q: Partial<Record<Task, Placement>> = {};
  if (category === 'flagship') {
    const p: Placement = { tier: 'uncertain', evidence: 'benchmark', sources: [source('https://mistral.ai/news/mistral-large-4/')], rationale: 'Preview DeepSWE and Terminal-Bench 4 results exist, but transfer to current GA deployment was not verified.' };
    q['code-generation'] = p; q.agentic = p;
  }
  // Small/Ministral cached rates conflict between indexed pricing and current rendered tables.
  return model('mistral', id, name, category, context, url, pricing('mistral', [band(rates(input, output))],
    unknown(urls.mistral, 'Cache rates/eligibility or write billing not fully verified; cached operations unavailable.'),
    batch('https://docs.mistral.ai/inference/batch-processing', [band(rates(input / 2, output / 2))], 'Asynchronous batch jobs'),
    ['Global standard text only; regional 10% surcharge and priority excluded.', 'Large 4 advertises $0.07 cached reads, but full write/eligibility policy is not verified; no cache cost calculation.']), q);
});

const deepseekModels: Model[] = ([
  ['deepseek-flash', 'DeepSeek V4.1 Flash 1214', 'compact', 0.3, 1.2, 0.006],
  ['deepseek-v4-pro', 'DeepSeek V4 Pro 0813', 'flagship', 1.32, 3.96, 0.044],
] satisfies [string, string, ModelCategory, number, number, number][]).map(([id, name, category, input, output, read]) => model('deepseek', id, name, category, 1000000, urls.deepseek,
  pricing('deepseek', [band(rates(input, output, read), null, 0, 'peak'), band(rates(input / 2, output / 2, read / 2), null, 0, 'off-peak')],
    cache(urls.deepseek, 'automatic', null, ['Automatic cache hit/miss billing; no separate write tariff quoted.'], 'unverified'),
    unknown(urls.deepseek, 'No batch tariff verified.'),
    ['Caller must select peak/off-peak. Peak: weekdays 01:00–04:00 and 06:00–10:00 UTC excluding Chinese public holidays; all other times off-peak.', 'Only two direct models listed. Flash is a moving API ID; old Flash aliases are not separate models.', 'Search/fetch and other non-token services excluded.'])));

const groqModels: Model[] = ([
  ['openai/gpt-oss-120b', 'GPT OSS 120B (Groq)', 'flagship', 0.33, 0.71],
  ['openai/gpt-oss-20b', 'GPT OSS 20B (Groq)', 'compact', 0.17, 0.36],
] satisfies [string, string, ModelCategory, number, number][]).map(([id, name, category, input, output]) => model('groq', id, name, category, 131072, urls.groq,
  pricing('groq', [band(rates(input, output, input / 2))],
    cache('https://console.groq.com/docs/prompt-caching', 'automatic', null, ['Exact prefix; expires after two hours idle; no extra caching fees. Minimum not specified in source.'], 'not-stacked'),
    batch('https://console.groq.com/docs/batch', [band(rates(input / 2, output / 2))], '24 hours to 7 days'),
    ['Groq hosting rates, not OpenAI direct API rates. Batch never stacks with cache discount; batch cachedInputRead is null.']), {}, { creator: 'openai' }));

function enterpriseLlama(id: string, name: string, category: ModelCategory): Model {
  const p: Pricing = { status: 'unavailable', currency: 'USD', unit: 'per-million-tokens', source: source(urls.groq), validFrom: VERIFIED_ON, validUntil: null, standard: null,
    reason: 'Official model table says Contact Sales; no public token rates verified.',
    cache: { status: 'unsupported', reason: 'Not in Groq cache-supported model list.', source: source('https://console.groq.com/docs/prompt-caching') },
    batch: unknown('https://console.groq.com/docs/batch', 'Batch listed but enterprise base rate unavailable.'), limitations: ['Requires enterprise sales quote.'] };
  return model('groq', id, name, category, 131072, urls.groq, p, {}, { creator: 'meta', status: 'restricted' });
}

/** Readonly snapshot. No API calls, environment variables, or implicit clock access. */
const baseCatalogue: readonly Model[] = [
  ...openaiModels, ...anthropicModels, ...googleModels, ...mistralModels, ...deepseekModels, ...groqModels,
  enterpriseLlama('llama-3.3-70b-versatile', 'Llama 3.3 70B (Groq Enterprise)', 'general'),
  enterpriseLlama('llama-3.1-8b-instant', 'Llama 3.1 8B (Groq Enterprise)', 'compact'),
];

/** M2 billing/context clarifications; base rates and existing IDs are unchanged. */
export const MODEL_CATALOG: readonly Model[] = baseCatalogue.map(m => {
  const outputLimit = m.provider === 'openai' || m.provider === 'anthropic' ? 128000
    : m.provider === 'google' || (m.provider === 'groq' && m.creator === 'openai') ? 65536
    : m.provider === 'deepseek' ? 384000 : undefined;
  let updated: Model = { ...m, ...(outputLimit === undefined ? {} : { maxOutputTokens: outputLimit }),
    ...(m.modelId === 'gpt-6.3-astra' || m.modelId === 'gpt-6.2-sol' ? { maxInputTokens: 922000 } : {}) };
  if (m.modelId === 'claude-haiku-5-5') updated = { ...updated, quality: { ...m.quality,
    summarisation: placement('basic', 'https://www.anthropic.com/claude-haiku-5-5', 'Official quick-summary use; bounded summaries with source checking only. Engineering judgment, not comparative faithfulness evidence.') } };
  if (m.pricing.cache.status !== 'supported') return updated;
  const c = m.pricing.cache;
  const metadata: Partial<CachePolicy> = m.provider === 'openai'
    ? { mechanisms: ['implicit', 'explicit'], writeBilling: 'quoted', storageBilling: 'none', maximumRetentionSeconds: 43200 }
    : m.provider === 'anthropic'
    ? { writeBilling: 'quoted', storageBilling: 'none', maximumRetentionSeconds: 3600 }
    : m.provider === 'groq'
    ? { writeBilling: 'included-in-input', storageBilling: 'none', maximumRetentionSeconds: 7200 }
    : m.provider === 'google' && m.modelId !== 'gemini-3.5-flash-lite'
    ? { writeBilling: 'included-in-input', storageBilling: 'none', maximumRetentionSeconds: 86400, uncachedTailTokens: 2050 }
    : m.provider === 'google'
    ? { mechanisms: ['explicit', 'implicit'], writeBilling: 'unverified', storageBilling: 'quoted' }
    : { writeBilling: 'unverified', storageBilling: 'unverified' };
  return { ...updated, pricing: { ...m.pricing, cache: { ...c, details: { ...c.details, ...metadata } } } };
});

export const PRICING_SOURCE_URLS: Readonly<Record<Provider, string>> = urls;
export type { Source };
