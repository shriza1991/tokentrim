import type { Pricing, Source } from '../lib/pricing/types';

export const PROVIDERS = ['openai', 'anthropic', 'google', 'mistral', 'deepseek', 'groq'] as const;
export type Provider = (typeof PROVIDERS)[number];
export type Creator = Exclude<Provider, 'groq'> | 'meta';
export type ModelCategory = 'flagship' | 'general' | 'compact';
export const TASKS = ['chat', 'classification-extraction', 'summarisation', 'code-generation', 'rag-qa', 'agentic'] as const;
export type Task = (typeof TASKS)[number];
export type QualityRequirement = 'must-stay-frontier' | 'good-enough' | 'cheapest-that-works';
export type QualityTier = 'frontier' | 'capable' | 'basic' | 'uncertain';
export interface Placement {
  readonly tier: QualityTier;
  readonly evidence: 'benchmark' | 'provider-documentation' | 'insufficient';
  readonly sources: readonly Source[];
  /** Tier is an engineering policy, never a provider guarantee. */
  readonly rationale: string;
}
export interface Model {
  /** Stable composite key; API IDs may contain slashes. */
  readonly key: string;
  readonly provider: Provider;
  readonly creator: Creator;
  readonly modelId: string;
  readonly displayName: string;
  /** Catalogue navigation only; does not determine quality eligibility. */
  readonly category: ModelCategory;
  readonly contextWindow: number | null;
  readonly contextSemantics: 'input' | 'combined' | 'provider-unspecified';
  readonly maxInputTokens?: number;
  readonly maxOutputTokens?: number;
  readonly status: 'available' | 'preview' | 'restricted' | 'deprecated' | 'retired';
  readonly metadataSource: Source;
  readonly limitations: readonly string[];
  readonly pricing: Pricing;
  readonly quality: Readonly<Record<Task, Placement>>;
}
