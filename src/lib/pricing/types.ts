export interface Source {
  readonly url: string;
  /** ISO calendar date on which the official source was read. */
  readonly verifiedOn: string;
}
export type Feature<T> =
  | { readonly status: 'supported'; readonly details: T; readonly source: Source }
  | { readonly status: 'unsupported' | 'unverified'; readonly reason: string; readonly source: Source };
export interface Conditions {
  readonly minimumTokens: number | null;
  readonly requirements: readonly string[];
  readonly exclusions: readonly string[];
}
export interface CachePolicy extends Conditions {
  readonly mechanism: 'automatic' | 'explicit' | 'implicit';
  readonly batchCombination: 'supported' | 'not-stacked' | 'unverified';
  readonly mechanisms?: readonly CachePolicy['mechanism'][];
  readonly writeBilling?: 'quoted' | 'included-in-input' | 'creation-input' | 'unverified';
  readonly storageBilling?: 'quoted' | 'none' | 'unverified';
  readonly maximumRetentionSeconds?: number;
  readonly uncachedTailTokens?: number;
}
export interface CacheWriteRate {
  readonly retentionSeconds: number | null;
  readonly usdPerMillionTokens: number;
  /** Whether this replaces input billing or is an additional fee. */
  readonly billing: 'replaces-input' | 'additional';
}
export interface TokenRates {
  readonly input: number;
  readonly output: number;
  readonly cachedInputRead: number | null;
  readonly cacheWrites: readonly CacheWriteRate[] | null;
  readonly cacheStoragePerMillionTokenHour: number | null;
}
export interface PriceBand {
  readonly minInputTokens: number;
  readonly maxInputTokens: number | null;
  readonly period: 'all' | 'peak' | 'off-peak';
  readonly rates: TokenRates;
}
export interface BatchPolicy extends Conditions {
  readonly bands: readonly PriceBand[];
  readonly completionWindow: string;
}
export type Pricing = {
  readonly currency: 'USD';
  readonly unit: 'per-million-tokens';
  readonly source: Source;
  readonly validFrom: string;
  /** Exclusive end; null means no published change known, not perpetual accuracy. */
  readonly validUntil: string | null;
  readonly cache: Feature<CachePolicy>;
  readonly batch: Feature<BatchPolicy>;
  readonly limitations: readonly string[];
} & (
  | { readonly status: 'verified'; readonly standard: readonly PriceBand[] }
  | { readonly status: 'unavailable'; readonly standard: null; readonly reason: string }
);
export interface PricingRequest {
  readonly inputTokens?: number;
  readonly outputTokens?: number;
  readonly mode?: 'standard' | 'batch';
  readonly period?: 'peak' | 'off-peak';
  /** Defaults to the catalogue snapshot, never the system clock. */
  readonly asOf?: string;
}
export type PricingOperation = 'input-output' | 'cache-read' | 'cache-write' | 'cache-storage';
export type PricingResult =
  | { readonly status: 'verified'; readonly rates: TokenRates; readonly source: Source }
  | { readonly status: 'unavailable'; readonly reason: string };
