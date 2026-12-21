import { randomBytes, randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { describe, expect, it } from 'vitest';
import { createReport, readReport } from '../../src/lib/backend/reports';
import { createLead } from '../../src/lib/backend/leads';
import { reportPayload } from '../../src/lib/backend/client-payload';
import { exampleDraft } from '../../src/lib/intake/draft';
import type { Database } from '../../src/lib/backend/db';

// Explicit opt-in only. Production-compatible: no DDL/deletes/COMMIT, only synthetic
// rows inside one transaction. Sequence values can advance despite rollback.
describe.skipIf(process.env.PRODUCTION_SMOKE_VERIFY_FLOWS !== 'rollback-only')('REAL restricted production flow preflight (rollback-only)', () => {
  it('round-trips a private-free report and idempotent synthetic lead, then rolls back', async () => {
    const url = new URL(process.env.PRODUCTION_SMOKE_DATABASE_URL ?? '');
    if (!/^tokentrim_runtime(?:\.[a-z0-9]+)?$/.test(decodeURIComponent(url.username))) throw new Error('Restricted URL required');
    for (const key of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert']) url.searchParams.delete(key);
    const client = new Client({ connectionString: url.toString(), ssl: { rejectUnauthorized: true }, connectionTimeoutMillis: 5000, query_timeout: 5000 });
    try {
      await client.connect(); await client.query('BEGIN');
      await client.query("SET LOCAL statement_timeout='4000ms'");
      await client.query("SET LOCAL lock_timeout='1000ms'");
      await client.query("SET LOCAL idle_in_transaction_session_timeout='10000ms'");
      const identity = await client.query("SELECT current_user='tokentrim_runtime' AND session_user=current_user AS safe");
      expect(identity.rows[0]?.safe).toBe(true);
      const db: Database = { query: (sql, parameters = []) => client.query(sql, [...parameters]) };
      const actor = randomBytes(32).toString('hex');
      const report = await createReport(db, actor, reportPayload([exampleDraft()], false));
      const lead = { submissionId: randomUUID(), email: 'production-smoke@example.invalid', company: 'Synthetic verification only', consent: true, intent: 'general', reportShareId: report.shareId };
      const first = await createLead(db, actor, lead), retry = await createLead(db, actor, lead);
      expect(first.id).toBe(retry.id);
      const saved = await readReport(db, report.shareId);
      expect(saved?.snapshot.result.totals.baselineMonthlyCost).toBe(14);
      expect(saved?.snapshot.result.totals.annualSavings).toBeCloseTo(161.7);
      const encoded = JSON.stringify(saved);
      expect(encoded).not.toContain(lead.email); expect(encoded).not.toContain(lead.company);
      expect(encoded).not.toContain(first.id);
      const claim = await client.query('SELECT * FROM tokentrim.claim_email($1,false)', [first.id]);
      expect(claim.rows[0]?.delivery_status).toBe('not-configured');
      expect(claim.rows[0]?.email).toBeNull();
      await client.query('ROLLBACK');
      expect(await readReport(db, report.shareId)).toBeNull();
    } catch (error) {
      const code = typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string' && /^[A-Z0-9_]+$/.test(error.code) ? error.code : 'assertion-or-connection';
      // eslint-disable-next-line preserve-caught-error -- Never expose raw production connection/SQL details in test reporters.
      throw new Error(`Production rollback preflight failed (${code}); no raw database details logged`);
    } finally { await client.query('ROLLBACK').catch(() => undefined); await client.end(); }
  }, 30000);
});
