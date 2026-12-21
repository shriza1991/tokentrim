import { afterEach, describe, expect, it, vi } from 'vitest';
const query = vi.fn();
vi.mock('../../src/lib/backend/db', () => ({ database: () => ({ query }) }));
import { GET } from '../../src/app/api/backend/readiness/route';

afterEach(() => { vi.unstubAllEnvs(); query.mockReset(); });
const secret = 'a'.repeat(64);
describe('token-protected deployment readiness probe', () => {
  it('is absent without configuration or valid authorisation', async () => {
    vi.stubEnv('BACKEND_VERIFICATION_TOKEN', '');
    expect((await GET(new Request('https://example.test/api/backend/readiness'))).status).toBe(404);
    vi.stubEnv('BACKEND_VERIFICATION_TOKEN', secret);
    expect((await GET(new Request('https://example.test/api/backend/readiness'))).status).toBe(404);
    expect(query).not.toHaveBeenCalled();
  });
  it('rejects malformed UTF-8-length credentials without throwing or touching SQL', async () => {
    vi.stubEnv('BACKEND_VERIFICATION_TOKEN', secret);
    expect((await GET(new Request('https://example.test', { headers: { authorization: `Bearer ${'é'.repeat(64)}` } }))).status).toBe(404);
    expect(query).not.toHaveBeenCalled();
  });
  it('checks the real restricted connection and reveals only keyed fingerprints, never IPs or secrets', async () => {
    vi.stubEnv('BACKEND_VERIFICATION_TOKEN', secret); query.mockResolvedValue({ rows: [{ ready: true }] });
    const response = await GET(new Request('https://example.test', { headers: { authorization: `Bearer ${secret}`, 'x-forwarded-for': '198.51.100.99', 'x-tokentrim-probe-ip': '198.51.100.99' } }));
    const raw = await response.text();
    expect(response.status).toBe(200); expect(response.headers.get('cache-control')).toBe('no-store');
    expect(raw).not.toContain('198.51.100.99'); expect(raw).not.toContain(secret);
    expect(JSON.parse(raw).headers['x-forwarded-for'].matchesSentinel).toBe(true);
    expect(JSON.parse(raw).headers['x-forwarded-for'].valid).toBe(true);
    expect(JSON.parse(raw).headers['x-vercel-forwarded-for'].valid).toBe(false);
  });
  it('fails closed for elevated login or connection outage without raw errors', async () => {
    vi.stubEnv('BACKEND_VERIFICATION_TOKEN', secret);
    const request = () => new Request('https://example.test', { headers: { authorization: `Bearer ${secret}` } });
    query.mockResolvedValue({ rows: [{ ready: false }] }); expect((await GET(request())).status).toBe(503);
    query.mockRejectedValue(new Error('private database connection'));
    const response = await GET(request()); expect(response.status).toBe(503);
    expect(await response.text()).not.toContain('private database connection');
  });
});
