import { optimiseWorkloads, type WorkloadLine } from '../cost-engine';
import { CATALOGUE_DATE } from '../pricing/catalog';

export type SampleId = 'classification' | 'rag';
export interface SampleSettings {
  readonly caching: boolean;
  readonly batch: boolean;
  readonly meterline: boolean;
}
export const DEFAULT_SAMPLE_SETTINGS: SampleSettings = { caching: true, batch: true, meterline: false };
export const SAMPLE_LABEL = 'Illustrative example — based on sample workload assumptions';

export function sampleWorkload(id: SampleId, settings: SampleSettings): WorkloadLine {
  return {
    id: `demo-${id}`, provider: 'anthropic', modelId: 'claude-sonnet-5-5', monthlyRequests: 100000,
    inputTokens: 2000, outputTokens: 1000,
    task: id === 'classification' ? 'classification-extraction' : 'rag-qa',
    qualityRequirement: 'cheapest-that-works',
    repeatedPrefixPercent: id === 'classification' && settings.caching ? 50 : 0,
    batchEligiblePercent: id === 'classification' && settings.batch ? 50 : 0,
  };
}

/** Same public M2 API used for SSR, browser interactions and focused demo tests. */
export function analyseSample(id: SampleId, settings: SampleSettings = DEFAULT_SAMPLE_SETTINGS) {
  return optimiseWorkloads([sampleWorkload(id, settings)], {
    asOf: CATALOGUE_DATE, meterlineEnabled: settings.meterline,
    ...(settings.caching && id === 'classification' ? { caching: {
      'anthropic:claude-haiku-5-5': { mechanism: 'explicit', hitRatePercent: 90, retentionSeconds: 300, maxReuseGapSeconds: 60 },
    } } : {}),
  });
}

export function formatUsd(value: number, digits = 2): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
}
