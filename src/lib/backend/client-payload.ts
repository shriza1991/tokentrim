import type { WorkloadDraft } from '@/lib/intake/draft';
import { cacheGroups, EMPTY_CACHE } from '@/lib/intake/draft';
import type { ReportRequest } from './contracts';

/** Explicit allowlist. Never serialise rows/AI provenance or client result objects. */
export function reportPayload(rows: readonly WorkloadDraft[], meterlineEnabled: boolean): unknown {
  const workloads = rows.map(row => ({ provider: row.provider, modelId: row.modelId, monthlyRequests: Number(row.monthlyRequests), inputTokens: Number(row.inputTokens), outputTokens: Number(row.outputTokens),
    task: row.task, qualityRequirement: row.qualityRequirement, repeatedPrefixPercent: Number(row.repeatedPrefixPercent), batchEligiblePercent: Number(row.batchEligiblePercent), ...(row.pricingPeriod ? { pricingPeriod: row.pricingPeriod } : {}) }));
  const caching: ReportRequest['options']['caching'] = {};
  for (const row of cacheGroups(rows)) {
    const cache = row.cache ?? EMPTY_CACHE;
    if (cache.confirmed && cache.mechanism) caching[`${row.provider}:${row.modelId}`] = { mechanism: cache.mechanism, hitRatePercent: Number(cache.hitRatePercent), retentionSeconds: Number(cache.retentionSeconds), maxReuseGapSeconds: Number(cache.maxReuseGapSeconds) };
  }
  return { workloads, options: { meterlineEnabled, caching } };
}
