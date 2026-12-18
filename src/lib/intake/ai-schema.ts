import { z } from 'zod';
import { PROVIDERS, TASKS } from '@/types/models';

export const MAX_DESCRIPTION = 3000;
export const MAX_EXTRACTED_ROWS = 8;
export const INTAKE_FIELDS = ['provider', 'modelId', 'monthlyRequests', 'inputTokens', 'outputTokens', 'task', 'qualityRequirement', 'repeatedPrefixPercent', 'batchEligiblePercent', 'pricingPeriod'] as const;
export type IntakeField = typeof INTAKE_FIELDS[number];
const status = z.enum(['explicit', 'inferred', 'missing']);
const field = <T extends z.ZodType>(value: T) => z.strictObject({ value: value.nullable(), status, evidence: z.string().max(160).nullable() });
const count = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const percent = z.number().min(0).max(100);
export const extractionSchema = z.strictObject({ workloads: z.array(z.strictObject({
  provider: field(z.enum(PROVIDERS)), modelId: field(z.string().max(256)),
  monthlyRequests: field(count), inputTokens: field(count), outputTokens: field(count),
  task: field(z.enum(TASKS)), qualityRequirement: field(z.enum(['must-stay-frontier', 'good-enough', 'cheapest-that-works'])),
  repeatedPrefixPercent: field(percent), batchEligiblePercent: field(percent), pricingPeriod: field(z.enum(['peak', 'off-peak'])),
})).min(1).max(MAX_EXTRACTED_ROWS) });
export type Extraction = z.infer<typeof extractionSchema>;
export const aiReviewSchema = z.strictObject({
  reviewed: z.boolean(),
  fields: z.record(z.enum(INTAKE_FIELDS), z.strictObject({ status: z.enum(['explicit', 'inferred', 'missing', 'edited']), note: z.string().max(300) })),
  warnings: z.array(z.string().max(300)).max(20),
});
export type AIReview = z.infer<typeof aiReviewSchema>;
export const descriptionSchema = z.strictObject({ description: z.string().trim().min(1).max(MAX_DESCRIPTION) });
export const EXTRACTION_EXAMPLE = 'We run 40k support chats monthly using GPT-4-class models with long system prompts, plus 200k nightly ticket classifications.';
