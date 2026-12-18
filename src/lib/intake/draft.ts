import { optimiseWorkloads, type WorkloadLine } from '../cost-engine';
import { CATALOGUE_DATE } from '../pricing/catalog';
import { PROVIDERS, TASKS } from '../../types/models';

export const STORAGE_KEY = 'tokentrim.workloads.v1';
export const MAX_ROWS = 50;
export const NUMERIC_FIELDS = ['monthlyRequests', 'inputTokens', 'outputTokens', 'repeatedPrefixPercent', 'batchEligiblePercent'] as const;
export type NumericField = (typeof NUMERIC_FIELDS)[number];
export type WorkloadDraft = Omit<WorkloadLine, NumericField | 'pricingPeriod'> & Record<NumericField, string> & { readonly pricingPeriod: '' | 'peak' | 'off-peak' };

export function newDraft(id: string): WorkloadDraft {
  return { id, provider: 'openai', modelId: '', monthlyRequests: '', inputTokens: '', outputTokens: '', task: 'chat', qualityRequirement: 'good-enough', repeatedPrefixPercent: '0', batchEligiblePercent: '0', pricingPeriod: '' };
}

export function calculateDrafts(rows: readonly WorkloadDraft[]) {
  const lines: WorkloadLine[] = rows.map(row => {
    const { pricingPeriod, ...draft } = row;
    const number = (value: string) => value.trim() === '' ? NaN : Number(value);
    return { ...draft, monthlyRequests: number(row.monthlyRequests), inputTokens: number(row.inputTokens), outputTokens: number(row.outputTokens),
      repeatedPrefixPercent: number(row.repeatedPrefixPercent), batchEligiblePercent: number(row.batchEligiblePercent),
      ...(pricingPeriod ? { pricingPeriod } : {}) };
  });
  return optimiseWorkloads(lines, { asOf: CATALOGUE_DATE, meterlineEnabled: false });
}

export function serializeDrafts(rows: readonly WorkloadDraft[]): string {
  return JSON.stringify({ version: 1, rows });
}

/** Validate storage shape, not numeric validity: unfinished/invalid edits must survive reload. */
export function restoreDrafts(saved: string | null): { status: 'empty' } | { status: 'invalid' } | { status: 'restored'; rows: WorkloadDraft[] } {
  if (saved === null) return { status: 'empty' };
  try {
    const data: unknown = JSON.parse(saved);
    if (typeof data !== 'object' || data === null || !('version' in data) || data.version !== 1 || !('rows' in data) || !Array.isArray(data.rows) || data.rows.length < 1 || data.rows.length > MAX_ROWS) return { status: 'invalid' };
    const ids = new Set<string>();
    const rows: WorkloadDraft[] = [];
    for (const value of data.rows as unknown[]) {
      if (typeof value !== 'object' || value === null) return { status: 'invalid' };
      const row = value as Record<string, unknown>;
      if (typeof row.id !== 'string' || !/^[\w-]{1,100}$/.test(row.id) || ids.has(row.id)
        || !PROVIDERS.some(provider => provider === row.provider) || typeof row.modelId !== 'string' || row.modelId.length > 256
        || !TASKS.some(task => task === row.task) || typeof row.qualityRequirement !== 'string' || !['must-stay-frontier', 'good-enough', 'cheapest-that-works'].includes(row.qualityRequirement)
        || typeof row.pricingPeriod !== 'string' || !['', 'peak', 'off-peak'].includes(row.pricingPeriod)
        || NUMERIC_FIELDS.some(field => typeof row[field] !== 'string' || row[field].length > 100)) return { status: 'invalid' };
      ids.add(row.id);
      rows.push({ ...row } as WorkloadDraft);
    }
    return { status: 'restored', rows };
  } catch { return { status: 'invalid' }; }
}
