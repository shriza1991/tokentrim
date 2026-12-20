import { z } from 'zod';
import { descriptionSchema, extractionSchema, type Extraction } from './ai-schema';
import { SYSTEM_PROMPT, userPrompt } from './prompts';
import { MAX_OUTPUT_TOKENS } from './budget-policy';

export const EXTRACTION_TIMEOUT_MS = 12000;
export type ExtractReply = { status: 'success'; data: Extraction } | { status: 'error'; code: string; message: string };
export interface Ledger {
  reserve(ipHash: string): import('./budget-policy').Reservation | Promise<import('./budget-policy').Reservation>;
  settle(id: string, input: number, output: number): void | Promise<void>;
}
const error = (code: string, message: string): ExtractReply => ({ status: 'error', code, message });
const envelope = z.object({ status: z.literal('completed'), usage: z.object({ input_tokens: z.number().int().nonnegative(), output_tokens: z.number().int().nonnegative() }),
  output: z.array(z.object({ type: z.string(), content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional() })) });

/** Exactly one bounded provider call; no retries, tools, recommendations or cost-engine access. */
export async function extractWorkloads(input: unknown, deps: { key: string; ipHash: string; ledger: Ledger; fetcher?: typeof fetch; timeoutMs?: number }): Promise<ExtractReply> {
  const parsed = descriptionSchema.safeParse(input);
  if (!parsed.success) return error('invalid-input', 'Enter a description between 1 and 3,000 characters.');
  let claim: Awaited<ReturnType<Ledger['reserve']>>;
  try { claim = await deps.ledger.reserve(deps.ipHash); } catch { return error('unavailable', 'AI intake is temporarily unavailable. Your manual entries are safe.'); }
  if (claim.status === 'rate-limit') return error('rate-limit', 'Too many extraction attempts. Try again in an hour or use manual entry.');
  if (claim.status === 'budget-exhausted') return error('budget-exhausted', 'The AI allowance is currently exhausted. Please use manual entry.');
  if (claim.status !== 'reserved') return error('unavailable', 'AI intake is unavailable. Please use manual entry.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), deps.timeoutMs ?? EXTRACTION_TIMEOUT_MS);
  try {
    const response = await (deps.fetcher ?? fetch)('https://api.openai.com/v1/responses', {
      method: 'POST', redirect: 'error', headers: { Authorization: `Bearer ${deps.key}`, 'Content-Type': 'application/json' }, signal: controller.signal,
      body: JSON.stringify({ model: 'gpt-6-luna', service_tier: 'default', store: false, background: false, truncation: 'disabled',
        reasoning: { effort: 'none' }, prompt_cache_options: { mode: 'implicit', ttl: '30m' }, max_output_tokens: MAX_OUTPUT_TOKENS,
        input: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: userPrompt(parsed.data.description) }],
        text: { format: { type: 'json_schema', name: 'workload_intake', strict: true, schema: z.toJSONSchema(extractionSchema, { target: 'draft-7' }) } },
      }),
    });
    if (!response.ok) return error(response.status === 429 ? 'provider-limit' : 'provider-error', 'The AI service could not extract this description. Try later or enter workloads manually.');
    const raw: unknown = await response.json();
    // Reconcile usage independently of schema/status success; malformed usage retains the maximum.
    const usage = z.object({ status: z.literal('completed'), usage: z.object({ input_tokens: z.number(), output_tokens: z.number() }) }).safeParse(raw);
    if (usage.success) { try { await deps.ledger.settle(claim.id, usage.data.usage.input_tokens, usage.data.usage.output_tokens); } catch { /* Retain the reservation on storage failure. */ } }
    const result = envelope.safeParse(raw);
    if (!result.success) return error('invalid-response', 'The AI response was incomplete or could not be read. Your existing workloads are unchanged.');
    const texts = result.data.output.flatMap(item => item.type === 'message' ? item.content?.filter(part => part.type === 'output_text').map(part => part.text ?? '') ?? [] : []);
    if (texts.length !== 1 || !texts[0]?.trim()) return error('empty-response', 'No usable workload was extracted. Add details or use manual entry.');
    const extracted = extractionSchema.safeParse(JSON.parse(texts[0]));
    if (!extracted.success || extracted.data.workloads.every(row => Object.values(row).every(field => field.value === null || field.status === 'missing'))) return error('invalid-schema', 'The AI could not identify reliable workload fields. Add details or use manual entry.');
    return { status: 'success', data: extracted.data };
  } catch {
    return controller.signal.aborted ? error('timeout', 'Extraction timed out. Your description and manual entries are unchanged; try again or use manual entry.') : error('invalid-response', 'The AI response could not be read. Please try again or use manual entry.');
  } finally { clearTimeout(timer); }
}
