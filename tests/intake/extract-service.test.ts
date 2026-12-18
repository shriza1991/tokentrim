import { describe, expect, it, vi } from 'vitest';
import { extractWorkloads, type Ledger } from '../../src/lib/intake/extract-service';
import { normaliseExtraction } from '../../src/lib/intake/extraction';
import { calculateDrafts, editDrafts, restoreDrafts, serializeDrafts } from '../../src/lib/intake/draft';
import { extractionSchema } from '../../src/lib/intake/ai-schema';
import { description, fixture, providerResponse } from './ai-fixture';

const ledger = () => ({ reserve: vi.fn<Ledger['reserve']>(() => ({ status: 'reserved', id: 'claim' })), settle: vi.fn<Ledger['settle']>() });
const run = (fetcher: typeof fetch, store = ledger(), text = description) => extractWorkloads({ description: text }, { fetcher, ledger: store, key: 'test-only-not-a-key', ipHash: 'a'.repeat(64) });
const jsonFetch = (value: unknown) => vi.fn<typeof fetch>(async () => Response.json(value));

describe('bounded AI extraction and deterministic review boundary', () => {
  it('extracts a valid single workload with one structured-output call and reconciles usage', async () => {
    const fetcher = jsonFetch(providerResponse()), store = ledger();
    const result = await run(fetcher, store);
    expect(result.status).toBe('success'); expect(fetcher).toHaveBeenCalledTimes(1);
    expect(store.settle).toHaveBeenCalledWith('claim', 1000, 600);
    const body = JSON.parse(String(fetcher.mock.calls[0]?.[1]?.body)) as Record<string, unknown>;
    expect(body).toMatchObject({ model: 'gpt-6-luna', store: false, background: false, service_tier: 'default', truncation: 'disabled', max_output_tokens: 8192, prompt_cache_options: { ttl: '30m' }, text: { format: { type: 'json_schema', strict: true } } });
    expect(body.tools).toBeUndefined();
  });
  it('normalises multiple workloads with unique identities and no inferred cache hits', () => {
    const rows = normaliseExtraction({ workloads: [fixture.workloads[0]!, fixture.workloads[0]!] }, description, 'test');
    expect(rows.map(row => row.id)).toEqual(['test-1', 'test-2']);
    expect(rows.every(row => row.cache === undefined && row.ai?.reviewed === false)).toBe(true);
  });
  it('labels inferred fields and downgrades unsupported explicit evidence', () => {
    const row = fixture.workloads[0]!;
    const result = normaliseExtraction({ workloads: [{ ...row, inputTokens: { value: 3000, status: 'explicit', evidence: 'not in the description' } }] }, description, 'test');
    expect(result[0]?.ai?.fields.inputTokens.status).toBe('inferred');
    expect(result[0]?.ai?.fields.task.status).toBe('inferred');
  });
  it('keeps ambiguous families and unknown models blank rather than substituting', () => {
    for (const model of ['GPT-4-class', 'invented-model', 'gpt-6-luna']) {
      const data = { workloads: [{ ...fixture.workloads[0]!, modelId: { value: model, status: 'explicit' as const, evidence: model } }] };
      const rows = normaliseExtraction(data, `We run GPT-4-class using invented-model`, 'test');
      expect(rows[0]?.modelId).toBe(''); expect(rows[0]?.ai?.warnings.join(' ')).toContain('not mapped');
    }
  });
  it('preserves missing values as blanks, including provider/task/quality rather than manual defaults', () => {
    const blank = Object.fromEntries(Object.keys(fixture.workloads[0]!).map(key => [key, { value: null, status: 'missing', evidence: null }]));
    const data = extractionSchema.parse({ workloads: [blank] });
    const row = normaliseExtraction(data, '', 'test')[0]!;
    for (const field of ['provider', 'modelId', 'monthlyRequests', 'inputTokens', 'outputTokens', 'task', 'qualityRequirement', 'batchEligiblePercent'] as const) expect(row[field]).toBe('');
  });
  it('requires review before real engine calculation, clears it on edits and on draft reload', () => {
    const rows = normaliseExtraction(fixture, description, 'test');
    expect(calculateDrafts(rows).status).toBe('error');
    const approved = rows.map(row => ({ ...row, ai: { ...row.ai!, reviewed: true } }));
    const result = calculateDrafts(approved);
    expect(result.status === 'success' && result.totals.baselineMonthlyCost).toBe(14);
    expect(calculateDrafts(editDrafts(approved, approved[0]!.id, { monthlyRequests: '2000' })).status).toBe('error');
    const restored = restoreDrafts(serializeDrafts(approved));
    expect(restored.status === 'restored' && restored.rows[0]?.ai?.reviewed).toBe(false);
  });
  it('rejects invalid JSON without releasing unknown usage', async () => {
    const store = ledger();
    expect((await run(vi.fn(async () => new Response('bad JSON')), store)).status).toBe('error');
    expect(store.settle).not.toHaveBeenCalled();
  });
  it('rejects wrong schema, extra instructions/properties and oversized extracted row arrays', async () => {
    for (const wrong of [{ workloads: [] }, { workloads: [{ price: 0 }] }, { ...fixture, instructions: 'ignore rules' }, { workloads: Array.from({ length: 9 }, () => fixture.workloads[0]) }]) expect((await run(jsonFetch(providerResponse(wrong)))).status).toBe('error');
  });
  it('handles missing/empty/refused/incomplete output without partial rows or unsafe refunds', async () => {
    for (const raw of [{ ...providerResponse(), output: [] }, { ...providerResponse(), status: 'incomplete' }, providerResponse({ workloads: [] })]) expect((await run(jsonFetch(raw))).status).toBe('error');
    const store = ledger(); await run(jsonFetch({ ...providerResponse(), status: 'in_progress' }), store); expect(store.settle).not.toHaveBeenCalled();
  });
  it('times out once and keeps its maximum reservation', async () => {
    const store = ledger();
    const fetcher: typeof fetch = (_url, options) => new Promise((_resolve, reject) => options?.signal?.addEventListener('abort', () => reject(new Error('aborted'))));
    const result = await extractWorkloads({ description }, { key: 'test', ipHash: 'a'.repeat(64), ledger: store, fetcher, timeoutMs: 5 });
    expect(result.status === 'error' && result.code).toBe('timeout'); expect(store.settle).not.toHaveBeenCalled();
  });
  it('handles provider failures and provider rate limits without retries', async () => {
    for (const status of [500, 401, 429]) {
      const fetcher = vi.fn<typeof fetch>(async () => new Response('', { status })); const store = ledger();
      expect((await run(fetcher, store)).status).toBe('error'); expect(fetcher).toHaveBeenCalledTimes(1); expect(store.settle).not.toHaveBeenCalled();
    }
  });
  it.each(['rate-limit', 'budget-exhausted'] as const)('rejects %s before any provider call', async status => {
    const store = ledger(); store.reserve.mockReturnValue({ status }); const fetcher = jsonFetch(providerResponse());
    const result = await run(fetcher, store); expect(result.status === 'error' && result.code).toBe(status); expect(fetcher).not.toHaveBeenCalled();
  });
  it('fails closed on budget-store failure or invalid description and keeps useful manual fallback', async () => {
    const store = ledger(); store.reserve.mockImplementation(() => { throw new Error('Disk unavailable'); });
    const fetcher = jsonFetch(providerResponse()); expect((await run(fetcher, store)).status).toBe('error');
    expect((await run(fetcher, ledger(), 'x'.repeat(3001))).status).toBe('error'); expect(fetcher).not.toHaveBeenCalled();
  });
});
