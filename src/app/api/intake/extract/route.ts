import { PRICE_VALID_UNTIL } from '@/lib/intake/budget-policy';
import { extractWorkloads, type Ledger } from '@/lib/intake/extract-service';
import { backendEnabled, database } from '@/lib/backend/db';
import { PostgresBudget } from '@/lib/backend/postgres-budget';
import { boundedJson, failure, jsonReply, mutationActor, RequestError } from '@/lib/backend/http';

export const runtime = 'nodejs';
export const maxDuration = 30; // Provider remains capped at 12s; allow bounded DB admission/settlement.
export async function POST(request: Request): Promise<Response> {
  let close: (() => void) | undefined;
  try {
    const env = process.env;
    if (env.INTAKE_ENABLED !== 'true' || !env.OPENAI_API_KEY || new Date().toISOString().slice(0, 10) > PRICE_VALID_UNTIL) throw new RequestError(503, 'AI intake is not configured or is temporarily unavailable. Manual entry works without it.');
    const mode = env.INTAKE_DEPLOYMENT_MODE;
    if (mode !== 'single-host' && mode !== 'postgres') throw new RequestError(503, 'AI intake is not configured.');
    if (mode === 'postgres' && !backendEnabled()) throw new RequestError(503, 'Shared AI budgeting has not been verified. Please use manual entry.');
    if (mode === 'single-host' && (env.VERCEL || env.AWS_LAMBDA_FUNCTION_NAME || !env.INTAKE_BUDGET_PATH)) throw new RequestError(503, 'Local AI budgeting is unavailable on this deployment.');
    const actor = mutationActor(request);
    const input = await boundedJson(request, 16000);
    let ledger: Ledger;
    if (mode === 'postgres') ledger = new PostgresBudget(database());
    else {
      const { BudgetStore } = await import('@/lib/intake/budget');
      const store = new BudgetStore(env.INTAKE_BUDGET_PATH!); ledger = store; close = () => store.close();
    }
    const result = await extractWorkloads(input, { key: env.OPENAI_API_KEY, ipHash: actor, ledger });
    return jsonReply(result, result.status === 'success' ? 200 : result.code === 'rate-limit' ? 429 : result.code === 'invalid-input' ? 400 : result.code === 'timeout' ? 504 : 503);
  } catch (error) { return failure(error); }
  finally { close?.(); }
}
