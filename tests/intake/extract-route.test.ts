import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '../../src/app/api/intake/extract/route';
import { mkdtempSync, rmSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { description, providerResponse } from './ai-fixture';

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-19T00:00:00Z')); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.useRealTimers(); });
const request = () => new Request('https://example.test/api/intake/extract', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://example.test', 'x-intake-ip': '192.0.2.1' }, body: JSON.stringify({ description: 'example' }) });
function cleanupRouteDirectory(directory: string) {
  const target = resolve(directory);
  if (dirname(target) !== resolve(tmpdir()) || !basename(target).startsWith('tokentrim-route-')) throw new Error('Unexpected cleanup path');
  rmSync(target, { recursive: true, force: true });
}
function configured() {
  vi.stubEnv('APP_ORIGIN', 'https://example.test');
  vi.stubEnv('INTAKE_ENABLED', 'true'); vi.stubEnv('INTAKE_DEPLOYMENT_MODE', 'single-host'); vi.stubEnv('OPENAI_API_KEY', 'test-only');
  vi.stubEnv('INTAKE_BUDGET_PATH', 'missing-budget-file'); vi.stubEnv('INTAKE_IP_HEADER', 'x-intake-ip'); vi.stubEnv('INTAKE_IP_HASH_SECRET', 'test-only'.repeat(8)); vi.stubEnv('VERCEL', ''); vi.stubEnv('AWS_LAMBDA_FUNCTION_NAME', '');
}
describe('fail-closed paid endpoint boundary', () => {
  it('does not call the provider without explicit enablement and credentials', async () => {
    vi.stubEnv('INTAKE_ENABLED', ''); const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
    const result = await POST(request()); expect(result.status).toBe(503); expect(fetcher).not.toHaveBeenCalled();
  });
  it('rejects serverless deployment, missing trusted IP and spoofed IP lists', async () => {
    configured(); const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
    vi.stubEnv('VERCEL', '1'); expect((await POST(request())).status).toBe(503); vi.stubEnv('VERCEL', '');
    const invalid = request(); invalid.headers.set('x-intake-ip', '192.0.2.1, 198.51.100.2'); expect((await POST(invalid)).status).toBe(503);
    const absent = request(); absent.headers.delete('x-intake-ip'); expect((await POST(absent)).status).toBe(503); expect(fetcher).not.toHaveBeenCalled();
  });
  it('fails closed when persistent store is unavailable, without logging the description', async () => {
    configured(); const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher); const log = vi.spyOn(console, 'log');
    const result = await POST(request()); expect(result.status).toBe(503); expect(fetcher).not.toHaveBeenCalled(); expect(log).not.toHaveBeenCalled(); log.mockRestore();
  });
  it('rejects oversized request bytes before opening a store or calling the provider', async () => {
    configured(); const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
    const oversized = new Request('https://example.test/api/intake/extract', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://example.test', 'x-intake-ip': '192.0.2.1' }, body: 'x'.repeat(16001) });
    expect((await POST(oversized)).status).toBe(413); expect(fetcher).not.toHaveBeenCalled();
  });
  it('fails closed after the verified pricing window expires', async () => {
    configured(); vi.setSystemTime(new Date('2026-12-27T00:00:00Z')); const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
    expect((await POST(request())).status).toBe(503); expect(fetcher).not.toHaveBeenCalled();
  });
  it('keeps paid serverless AI disabled even after shared storage is configured', async () => {
    configured(); vi.stubEnv('INTAKE_DEPLOYMENT_MODE', 'postgres'); vi.stubEnv('VERCEL', '1'); vi.stubEnv('BACKEND_ENABLED', 'true');
    vi.stubEnv('DATABASE_URL', 'postgresql://synthetic.invalid/postgres');
    const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
    const response = await POST(request());
    expect(response.status).toBe(503); expect(await response.text()).toContain('Paid shared AI intake remains disabled');
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('rejects cross-origin mutations before reserving or calling the provider', async () => {
    configured(); const input = request(); input.headers.set('origin', 'https://attacker.test'); const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
    expect((await POST(input)).status).toBe(403); expect(fetcher).not.toHaveBeenCalled();
  });
  it('reserves durably before the provider request and reconciles completed usage through POST', async () => {
    configured();
    const directory = mkdtempSync(join(tmpdir(), 'tokentrim-route-')), path = join(directory, 'ledger.sqlite');
    try {
      const init = spawnSync(process.execPath, ['scripts/init-intake-budget.mjs'], { env: { ...process.env, INTAKE_BUDGET_PATH: path } }); expect(init.status).toBe(0);
      vi.stubEnv('INTAKE_BUDGET_PATH', path);
      vi.stubGlobal('fetch', vi.fn(async () => {
        const db = new DatabaseSync(path);
        try { expect(db.prepare('SELECT amount FROM intake_reservations WHERE settled_at IS NULL').get()?.amount).toBe(295509); } finally { db.close(); }
        return Response.json(providerResponse());
      }));
      const input = new Request(request(), { body: JSON.stringify({ description }) });
      const result = await POST(input); expect(result.status).toBe(200);
      const db = new DatabaseSync(path);
      try { expect(db.prepare('SELECT amount FROM intake_reservations').get()?.amount).toBe(770); } finally { db.close(); }
    } finally {
      cleanupRouteDirectory(directory);
    }
  });
});
