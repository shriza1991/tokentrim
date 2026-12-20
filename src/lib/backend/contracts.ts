import { z } from 'zod';
import { PROVIDERS, TASKS, type Model } from '@/types/models';
import { validateModel } from '@/lib/pricing/validation';
import type { OptimisationResult } from '@/lib/cost-engine/types';

const number = z.number().finite();
const count = number.int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const percent = number.min(0).max(100);
const notes = z.array(z.string().max(5000)).max(500);
export const intentSchema = z.enum(['high-savings', 'price-updates', 'general']);
export const shareIdSchema = z.string().regex(/^[A-Za-z0-9_-]{32}$/);
export const workloadSchema = z.strictObject({ provider: z.enum(PROVIDERS), modelId: z.string().min(1).max(256), monthlyRequests: count, inputTokens: count, outputTokens: count,
  task: z.enum(TASKS), qualityRequirement: z.enum(['must-stay-frontier', 'good-enough', 'cheapest-that-works']), repeatedPrefixPercent: percent, batchEligiblePercent: percent, pricingPeriod: z.enum(['peak', 'off-peak']).optional() });
export const reportRequestSchema = z.strictObject({ workloads: z.array(workloadSchema).min(1).max(50), options: z.strictObject({
  meterlineEnabled: z.boolean(), caching: z.record(z.string().max(200), z.strictObject({ mechanism: z.enum(['implicit', 'explicit', 'automatic']), hitRatePercent: percent, retentionSeconds: count.positive(), maxReuseGapSeconds: count })).default({}),
}) });
export type ReportRequest = z.infer<typeof reportRequestSchema>;
export const leadRequestSchema = z.strictObject({ submissionId: z.uuid(), email: z.email().max(254), company: z.string().trim().max(160).optional(), consent: z.literal(true), intent: intentSchema, reportShareId: shareIdSchema.optional() });
export type LeadRequest = z.infer<typeof leadRequestSchema>;
export const deliveryStatusSchema = z.enum(['pending', 'not-configured', 'sending', 'accepted', 'failed', 'unknown']);

const source = z.strictObject({ url: z.url().refine(url => new URL(url).protocol === 'https:'), verifiedOn: z.iso.date() });
const reference = z.strictObject({ key: z.string().max(300), provider: z.enum(PROVIDERS), modelId: z.string().max(256), displayName: z.string().max(256), tier: z.enum(['frontier', 'capable', 'basic', 'uncertain']) });
const lever = z.strictObject({ status: z.enum(['applied', 'not-beneficial', 'unavailable']), reasons: notes });
const cost = z.strictObject({ ordinaryInput: number, output: number, cacheReads: number, cacheWrites: number, cacheStorage: number, total: number });
const cache = z.strictObject({ cost, prefixTokens: number, hitRequests: number, writeRequests: number, assumptions: notes });
const model = z.custom<Model>(value => { try { return validateModel(value as Model).length === 0; } catch { return false; } });
const scenario = z.strictObject({ kind: z.enum(['original', 'replacement', 'routing']), traffic: z.array(z.strictObject({ model, requests: number })).max(2), modelCost: number, cacheCost: number, optimisedCost: number,
  pools: z.array(z.strictObject({ modelKey: z.string().max(300), requests: number, mode: z.enum(['standard', 'batch']), caching: z.enum(['applied', 'off']), cost, cache: cache.nullable() })).max(4), caching: lever, batch: lever, assumptions: notes });
const totals = z.strictObject({ baselineMonthlyCost: number.nonnegative(), optimisedMonthlyCost: number.nonnegative(), finalMonthlyCost: number.nonnegative(), monthlySavings: number, annualSavings: number,
  independentSavingsPercent: number, totalSavingsPercent: number, savings: z.strictObject({ modelSelectionOrRouting: number, caching: number, batch: number, independent: number, meterline: number }) });
const resultSchema: z.ZodType<Extract<OptimisationResult, { status: 'success' }>> = z.strictObject({ status: z.literal('success'), totals, assumptions: notes, lines: z.array(totals.extend({ id: z.string().regex(/^workload-[1-9][0-9]?$/),
  originalModel: reference, recommendedModels: z.array(reference.extend({ requestPercent: percent })).max(2), strategy: scenario,
  alternatives: z.array(z.strictObject({ model: reference, monthlyCost: number, fullReplacementCost: number, sources: z.array(source).max(100), tradeOffs: notes })).max(3), evaluatedScenarios: z.array(scenario).max(0), replacement: lever, routing: lever, rationale: z.string().max(5000), assumptions: notes, limitations: notes, sources: z.array(source).max(100),
})).min(1).max(50) });
export const snapshotSchema = z.strictObject({ version: z.literal(1), workloads: reportRequestSchema.shape.workloads, options: reportRequestSchema.shape.options, result: resultSchema, pricingDate: z.iso.date() });
export type PublicSnapshot = z.infer<typeof snapshotSchema>;
