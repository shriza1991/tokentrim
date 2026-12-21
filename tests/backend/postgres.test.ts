import { readFileSync } from 'node:fs';
import { Pool } from 'pg';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { PostgresBudget } from '../../src/lib/backend/postgres-budget';
import { backendEnabled, SHARED_BACKEND_VERIFIED, PAID_AI_BACKEND_VERIFIED, type Database } from '../../src/lib/backend/db';
import { createReport, readReport } from '../../src/lib/backend/reports';
import { createLead } from '../../src/lib/backend/leads';
import { reportPayload } from '../../src/lib/backend/client-payload';
import { exampleDraft } from '../../src/lib/intake/draft';

describe('safe offline Postgres adapter boundary', () => {
  it('requires explicit storage configuration after verification and keeps paid AI separately gated', () => {
    expect(SHARED_BACKEND_VERIFIED).toBe(true); expect(PAID_AI_BACKEND_VERIFIED).toBe(false);
    try {
      vi.stubEnv('BACKEND_ENABLED', 'false'); expect(backendEnabled()).toBe(false);
      vi.stubEnv('BACKEND_ENABLED', 'true'); vi.stubEnv('DATABASE_URL', ''); expect(backendEnabled()).toBe(false);
      vi.stubEnv('DATABASE_URL', 'postgresql://synthetic.invalid/postgres'); expect(backendEnabled()).toBe(true);
    } finally { vi.unstubAllEnvs(); }
  });
  it('parameterises reservations and rejects unreadable admission responses', async () => {
    const query = vi.fn<Database['query']>(async () => ({ rows: [{ status: 'reserved', id: '45c19f31-e66d-4bc1-9f6f-447b39d17c6d' }] }));
    const adapter = new PostgresBudget({ query });
    expect((await adapter.reserve('a'.repeat(64))).status).toBe('reserved');
    expect(query).toHaveBeenCalledWith('SELECT * FROM tokentrim.reserve_intake($1)', ['a'.repeat(64)]);
    query.mockResolvedValue({ rows: [] }); await expect(adapter.reserve('a'.repeat(64))).rejects.toThrow();
  });
  it('does not reconcile unknown/out-of-range usage and propagates database outages', async () => {
    const query = vi.fn<Database['query']>(async () => { throw new Error('Offline'); }); const adapter = new PostgresBudget({ query });
    await adapter.settle('claim', Infinity, 0); expect(query).not.toHaveBeenCalled();
    await expect(adapter.reserve('a'.repeat(64))).rejects.toThrow();
  });
});

// Intentionally skipped without an EXPLICIT disposable database. Never use a
// Supabase production URL here: this suite creates/drops only its own schema.
const testUrl = process.env.TEST_DATABASE_URL;
describe.skipIf(!testUrl)('REAL Postgres transaction verification (isolated database required)', () => {
  const pool = testUrl ? new Pool({ connectionString: testUrl, max: 24 }) : null;
  afterAll(async () => { await pool?.end(); });
  it('atomically admits at most $5 across independent simultaneous connections', async () => {
    if (!pool) throw new Error('No test database');
    const exists = await pool.query("SELECT 1 FROM information_schema.schemata WHERE schema_name='tokentrim'");
    if (exists.rowCount) throw new Error('Refusing to replace an existing tokentrim schema; use a fresh isolated test database');
    await pool.query(readFileSync('migrations/001_backend.sql', 'utf8'));
    try {
      const results = await Promise.all(Array.from({ length: 24 }, (_, n) => pool.query('SELECT * FROM tokentrim.reserve_intake($1)', [n.toString(16).padStart(64, '0')])));
      expect(results.filter(result => result.rows[0]?.status === 'reserved')).toHaveLength(16);
      const total = await pool.query('SELECT SUM(amount_micro)::integer AS total FROM tokentrim.intake_budget'); expect(total.rows[0]?.total).toBe(4728144);
      const id: unknown = results.find(result => result.rows[0]?.status === 'reserved')?.rows[0]?.id;
      await pool.query('SELECT tokentrim.settle_intake($1,$2,$3)', [id, 1000, 600]);
      const charge = await pool.query('SELECT amount_micro FROM tokentrim.intake_budget WHERE id=$1', [id]); expect(charge.rows[0]?.amount_micro).toBe(770);
    } finally { await pool.query('DROP SCHEMA tokentrim CASCADE'); }
  }, 30000);
  it('persists/reloads reports, separates private leads and claims an acknowledgement once', async () => {
    if (!pool) throw new Error('No test database');
    const exists = await pool.query("SELECT 1 FROM information_schema.schemata WHERE schema_name='tokentrim'");
    if (exists.rowCount) throw new Error('Refusing to alter an existing tokentrim schema');
    await pool.query(readFileSync('migrations/001_backend.sql', 'utf8'));
    try {
      await pool.query(readFileSync('migrations/002_reports_leads.sql', 'utf8'));
      await pool.query(readFileSync('migrations/003_email.sql', 'utf8'));
      await pool.query(readFileSync('migrations/004_privilege_hardening.sql', 'utf8'));
      const db: Database = { query: (sql, parameters = []) => pool.query(sql, [...parameters]) };
      const report = await createReport(db, 'a'.repeat(64), reportPayload([exampleDraft()], false));
      expect((await readReport(db, report.shareId))?.snapshot.result.totals.baselineMonthlyCost).toBe(14);
      const input = { submissionId: '45c19f31-e66d-4bc1-9f6f-447b39d17c6d', email: 'integration@example.test', company: 'Synthetic test only', consent: true, intent: 'general', reportShareId: report.shareId };
      const [one, two] = await Promise.all([createLead(db, 'b'.repeat(64), input), createLead(db, 'b'.repeat(64), input)]); expect(one.id).toBe(two.id);
      const claims = await Promise.all([pool.query('SELECT * FROM tokentrim.claim_email($1,true)', [one.id]), pool.query('SELECT * FROM tokentrim.claim_email($1,true)', [one.id])]);
      expect(claims.filter(claim => claim.rows[0]?.email)).toHaveLength(1);
      const client = await pool.connect();
      try {
        await client.query('SET ROLE tokentrim_app');
        await expect(client.query('SELECT * FROM tokentrim.leads')).rejects.toThrow();
        expect((await client.query('SELECT * FROM tokentrim.read_report($1)', [report.shareId])).rows).toHaveLength(1);
      } finally { await client.query('RESET ROLE'); client.release(); }
    } finally { await pool.query('DROP SCHEMA tokentrim CASCADE'); }
  }, 30000);
});
