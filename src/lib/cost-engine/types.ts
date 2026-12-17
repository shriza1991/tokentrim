import type { Model, Provider, QualityRequirement, QualityTier, Task } from '../../types/models';
import type { CachePolicy, Source } from '../pricing/types';

export interface WorkloadLine {
  readonly id: string;
  readonly provider: Provider;
  readonly modelId: string;
  readonly monthlyRequests: number;
  readonly inputTokens: number;
  /** Include all billed output/reasoning tokens. */
  readonly outputTokens: number;
  readonly task: Task;
  readonly qualityRequirement: QualityRequirement;
  readonly repeatedPrefixPercent: number;
  readonly batchEligiblePercent: number;
  readonly pricingPeriod?: 'peak' | 'off-peak';
}
export interface CacheAssumption {
  readonly mechanism: CachePolicy['mechanism'];
  /** Explicit estimate, not inferred from prefix share. Cold starts are also enforced. */
  readonly hitRatePercent: number;
  readonly retentionSeconds: number;
  readonly maxReuseGapSeconds: number;
  /** Required if the provider does not publish a numeric minimum. */
  readonly prefixEligibilityConfirmed?: boolean;
  /** Explicit-cache creations per line/model/processing pool per month. */
  readonly storage?: { readonly prefixCopies: number; readonly hoursPerCopy: number };
}
export interface RoutingAssumption {
  readonly classifier: 'validated-fixed-schema';
  readonly justification: string;
  /** Defaults to the named 70/30 scenario only after opt-in. */
  readonly easyRequestPercent?: number;
}
export interface EngineOptions {
  readonly asOf?: string;
  readonly deepSeekPeriod?: 'peak' | 'off-peak';
  /** Keyed by M1 model.key. Each line and processing pool has an independent cache. */
  readonly caching?: Readonly<Record<string, CacheAssumption>>;
  readonly routing?: RoutingAssumption;
  readonly meterlineEnabled?: boolean;
}
export interface ValidationError {
  readonly lineId: string | null;
  readonly field: string;
  readonly code: 'invalid-input' | 'invalid-number' | 'duplicate-id' | 'unknown-model' | 'unavailable-price' | 'infeasible-context' | 'invalid-option' | 'unsafe-total';
  readonly message: string;
}
export type Outcome<T> = { readonly status: 'success'; readonly value: T } | { readonly status: 'unavailable'; readonly reason: string };
export interface CostBreakdown {
  readonly ordinaryInput: number;
  readonly output: number;
  readonly cacheReads: number;
  readonly cacheWrites: number;
  readonly cacheStorage: number;
  readonly total: number;
}
export interface CacheEstimate {
  readonly cost: CostBreakdown;
  readonly prefixTokens: number;
  readonly hitRequests: number;
  readonly writeRequests: number;
  readonly assumptions: readonly string[];
}
export interface Traffic {
  readonly model: Model;
  /** May be fractional: expected traffic volume under a scenario. */
  readonly requests: number;
}
export interface PoolResult {
  readonly modelKey: string;
  readonly requests: number;
  readonly mode: 'standard' | 'batch';
  readonly caching: 'applied' | 'off';
  readonly cost: CostBreakdown;
  readonly cache: CacheEstimate | null;
}
export interface LeverState {
  readonly status: 'applied' | 'not-beneficial' | 'unavailable';
  readonly reasons: readonly string[];
}
export interface Scenario {
  readonly kind: 'original' | 'replacement' | 'routing';
  readonly traffic: readonly Traffic[];
  readonly modelCost: number;
  readonly cacheCost: number;
  readonly optimisedCost: number;
  readonly pools: readonly PoolResult[];
  readonly caching: LeverState;
  readonly batch: LeverState;
  readonly assumptions: readonly string[];
}
export interface ModelReference {
  readonly key: string;
  readonly provider: Provider;
  readonly modelId: string;
  readonly displayName: string;
  readonly tier: QualityTier;
}
export interface Alternative {
  readonly model: ModelReference;
  /** Comparable final scenario, including only available levers, before Meterline. */
  readonly monthlyCost: number;
  readonly fullReplacementCost: number;
  readonly sources: readonly Source[];
  readonly tradeOffs: readonly string[];
}
export interface Savings {
  readonly modelSelectionOrRouting: number;
  readonly caching: number;
  readonly batch: number;
  readonly independent: number;
  readonly meterline: number;
}
export interface Totals {
  readonly baselineMonthlyCost: number;
  readonly optimisedMonthlyCost: number;
  readonly finalMonthlyCost: number;
  readonly monthlySavings: number;
  readonly annualSavings: number;
  readonly independentSavingsPercent: number;
  readonly totalSavingsPercent: number;
  readonly savings: Savings;
}
export interface WorkloadResult extends Totals {
  readonly id: string;
  readonly originalModel: ModelReference;
  readonly recommendedModels: readonly (ModelReference & { readonly requestPercent: number })[];
  readonly strategy: Scenario;
  readonly alternatives: readonly Alternative[];
  readonly evaluatedScenarios: readonly Scenario[];
  readonly replacement: LeverState;
  readonly routing: LeverState;
  readonly rationale: string;
  readonly assumptions: readonly string[];
  readonly limitations: readonly string[];
  readonly sources: readonly Source[];
}
export type OptimisationResult =
  | { readonly status: 'success'; readonly lines: readonly WorkloadResult[]; readonly totals: Totals; readonly assumptions: readonly string[] }
  | { readonly status: 'error'; readonly errors: readonly ValidationError[] };
