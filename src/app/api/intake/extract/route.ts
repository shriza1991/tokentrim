import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { BudgetStore, PRICE_VALID_UNTIL } from '@/lib/intake/budget';
import { extractWorkloads } from '@/lib/intake/extract-service';

export const runtime = 'nodejs';
export const maxDuration = 20;
const reply = (value: unknown, status: number) => Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } });
const unavailable = () => reply({ status: 'error', code: 'unavailable', message: 'AI intake is not configured or is temporarily unavailable. Manual entry works without it.' }, 503);

export async function POST(request: Request): Promise<Response> {
  const env = process.env;
  if (env.INTAKE_ENABLED !== 'true' || env.INTAKE_DEPLOYMENT_MODE !== 'single-host' || env.VERCEL || env.AWS_LAMBDA_FUNCTION_NAME
    || !env.OPENAI_API_KEY || !env.INTAKE_BUDGET_PATH || !env.INTAKE_IP_HEADER || !env.INTAKE_IP_HASH_SECRET || env.INTAKE_IP_HASH_SECRET.length < 32
    || new Date().toISOString().slice(0, 10) > PRICE_VALID_UNTIL) return unavailable();
  const ip = request.headers.get(env.INTAKE_IP_HEADER)?.trim();
  if (!ip || !isIP(ip)) return unavailable(); // Ingress must overwrite this header, never append or pass it through.
  if (!request.headers.get('content-type')?.startsWith('application/json')) return reply({ status: 'error', code: 'invalid-input', message: 'Send a workload description using the form.' }, 400);
  // Bound bytes while streaming; content-length is untrusted and may be absent.
  let body = '';
  const reader = request.body?.getReader();
  if (!reader) return reply({ status: 'error', code: 'invalid-input', message: 'Enter a workload description.' }, 400);
  let timedOut = false;
  const bodyTimer = setTimeout(() => { timedOut = true; void reader.cancel().catch(() => undefined); }, 5000);
  try {
    const decoder = new TextDecoder(); let bytes = 0;
    while (true) { const chunk = await reader.read(); if (chunk.done) break; bytes += chunk.value.byteLength; if (bytes > 16000) { await reader.cancel(); return reply({ status: 'error', code: 'invalid-input', message: 'This description is too long. Use up to 3,000 characters.' }, 413); } body += decoder.decode(chunk.value, { stream: true }); }
    body += decoder.decode();
    if (timedOut) return reply({ status: 'error', code: 'timeout', message: 'The description took too long to arrive. Try again or use manual entry.' }, 408);
  } catch { return reply({ status: 'error', code: 'invalid-input', message: 'The description could not be read. Try again or use manual entry.' }, 400); }
  finally { clearTimeout(bodyTimer); }
  let input: unknown;
  try { input = JSON.parse(body); } catch { return reply({ status: 'error', code: 'invalid-input', message: 'The description could not be read. Try again.' }, 400); }
  let store: BudgetStore;
  try { store = new BudgetStore(env.INTAKE_BUDGET_PATH); } catch { return unavailable(); }
  try {
    const result = await extractWorkloads(input, { key: env.OPENAI_API_KEY, ipHash: createHmac('sha256', env.INTAKE_IP_HASH_SECRET).update(ip).digest('hex'), ledger: store });
    return reply(result, result.status === 'success' ? 200 : result.code === 'rate-limit' ? 429 : result.code === 'invalid-input' ? 400 : result.code === 'timeout' ? 504 : 503);
  } finally { store.close(); }
}
