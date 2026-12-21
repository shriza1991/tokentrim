import { afterEach, describe, expect, it, vi } from 'vitest';
const { options } = vi.hoisted(() => ({ options: vi.fn() }));
vi.mock('pg', () => ({ Pool: class {
  constructor(configuration: unknown) { options(configuration); }
  on() { return this; }
  async query() { return { rows: [] }; }
} }));
afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); options.mockClear(); });
describe('server-only production pool configuration', () => {
  it('uses the explicit trusted CA, verifies TLS and rejects URL SSL overrides', async () => {
    vi.stubEnv('DATABASE_URL', 'postgresql://tokentrim_runtime:synthetic@localhost/postgres?sslmode=disable&sslrootcert=untrusted');
    vi.stubEnv('DATABASE_CA_CERT', 'synthetic-ca');
    const { database } = await import('../../src/lib/backend/db');
    await database().query('SELECT 1');
    const configuration = options.mock.calls[0]?.[0];
    expect(configuration.ssl).toEqual({ rejectUnauthorized: true, ca: 'synthetic-ca' });
    expect(configuration.connectionString).not.toContain('sslmode');
    expect(configuration.connectionString).not.toContain('sslrootcert');
    expect(configuration.max).toBe(1);
    expect(configuration.query_timeout).toBe(5000);
  });
  it('still requires certificate verification when no custom CA is supplied', async () => {
    vi.stubEnv('DATABASE_URL', 'postgresql://tokentrim_runtime:synthetic@localhost/postgres');
    vi.stubEnv('DATABASE_CA_CERT', '');
    const { database } = await import('../../src/lib/backend/db');
    database();
    expect(options.mock.calls[0]?.[0].ssl).toEqual({ rejectUnauthorized: true });
  });
});
