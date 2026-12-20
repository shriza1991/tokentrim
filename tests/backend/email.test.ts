import { afterEach, describe, expect, it, vi } from 'vitest';
import { acknowledgeLead } from '../../src/lib/backend/email';
import type { Database } from '../../src/lib/backend/db';
const id = '45c19f31-e66d-4bc1-9f6f-447b39d17c6d';
const row = { delivery_status: 'sending', email: 'Recipient@example.test', share_id: 'a'.repeat(32), intent: 'general' };
function configured() { vi.stubEnv('EMAIL_ENABLED', 'true'); vi.stubEnv('EMAIL_SENDER_VERIFIED', 'true'); vi.stubEnv('RESEND_API_KEY', 'test-only'); vi.stubEnv('EMAIL_FROM', 'sender@example.test'); vi.stubEnv('APP_ORIGIN', 'https://example.test'); }
afterEach(() => vi.unstubAllEnvs());
describe('transactional acknowledgements (mocked provider/storage only)', () => {
  it('sends only after a durable claim, with stable idempotency and a privacy-safe report URL', async () => {
    configured(); const query = vi.fn<Database['query']>(async () => ({ rows: [row] }));
    const fetcher = vi.fn<typeof fetch>(async () => { expect(query).toHaveBeenCalledWith('SELECT * FROM tokentrim.claim_email($1,$2)', [id, true]); return Response.json({ id }); });
    expect(await acknowledgeLead({ query }, id, fetcher)).toBe('accepted');
    const request = fetcher.mock.calls[0]?.[1]; expect(request?.headers).toMatchObject({ 'Idempotency-Key': `tokentrim-lead/${id}` });
    expect(String(request?.body)).toContain(`https://example.test/report/${row.share_id}`); expect(String(request?.body)).toContain('not guaranteed invoices');
    expect(String(request?.body)).not.toContain('company'); expect(query).toHaveBeenLastCalledWith('SELECT tokentrim.finish_email($1,$2,$3)', [id, 'accepted', id]);
  });
  it('marks email not configured and never calls Resend when sender/key is unavailable', async () => {
    vi.stubEnv('EMAIL_ENABLED', ''); const query = vi.fn<Database['query']>(async () => ({ rows: [{ ...row, email: null, delivery_status: 'not-configured' }] })); const fetcher = vi.fn<typeof fetch>();
    expect(await acknowledgeLead({ query }, id, fetcher)).toBe('not-configured'); expect(fetcher).not.toHaveBeenCalled();
  });
  it.each(['accepted', 'failed', 'unknown', 'sending'] as const)('suppresses duplicate provider sends for durable %s status', async delivery_status => {
    configured(); const query = vi.fn<Database['query']>(async () => ({ rows: [{ ...row, email: null, delivery_status }] })); const fetcher = vi.fn<typeof fetch>();
    expect(await acknowledgeLead({ query }, id, fetcher)).toBe(delivery_status); expect(fetcher).not.toHaveBeenCalled();
  });
  it('records provider failure without deleting a saved lead', async () => {
    configured(); const query = vi.fn<Database['query']>(async () => ({ rows: [row] })); const fetcher = vi.fn<typeof fetch>(async () => new Response('', { status: 500 }));
    expect(await acknowledgeLead({ query }, id, fetcher)).toBe('failed'); expect(query.mock.calls.some(([sql]) => /DELETE/i.test(sql))).toBe(false);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('retains uncertain delivery after timeout without retrying or claiming sent', async () => {
    configured(); const query = vi.fn<Database['query']>(async () => ({ rows: [row] }));
    const fetcher: typeof fetch = (_url, options) => new Promise((_resolve, reject) => options?.signal?.addEventListener('abort', () => reject(new Error('Timeout'))));
    expect(await acknowledgeLead({ query }, id, fetcher, 5)).toBe('unknown');
    expect(query).toHaveBeenLastCalledWith('SELECT tokentrim.finish_email($1,$2,$3)', [id, 'unknown', null]);
  });
  it('does not claim acceptance when final database status cannot be recorded', async () => {
    configured(); const query = vi.fn<Database['query']>().mockResolvedValueOnce({ rows: [row] }).mockRejectedValueOnce(new Error('Offline'));
    expect(await acknowledgeLead({ query }, id, vi.fn(async () => Response.json({ id })))).toBe('unknown');
  });
  it('makes no recurring price-alert promise in the acknowledgement', async () => {
    configured(); const query = vi.fn<Database['query']>(async () => ({ rows: [{ ...row, intent: 'price-updates' }] })); const fetcher = vi.fn<typeof fetch>(async () => Response.json({ id }));
    await acknowledgeLead({ query }, id, fetcher); expect(String(fetcher.mock.calls[0]?.[1]?.body)).toContain('not an active alert subscription');
  });
});
