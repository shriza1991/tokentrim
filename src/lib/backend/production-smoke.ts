import { randomBytes } from 'node:crypto';

export interface SmokeConnection {
  query(sql: string, values?: readonly unknown[]): Promise<{ rows: Record<string, unknown>[] }>;
}
export class SmokeFailure extends Error {}
const functions = [
  'reserve_intake(text)', 'settle_intake(uuid,bigint,bigint)', 'take_limit(text,text)',
  'create_report(text,jsonb,date)', 'read_report(text)',
  'create_lead(uuid,text,text,text,text,text)', 'claim_email(uuid,boolean)', 'finish_email(uuid,text,text)',
];
function requireCheck(ok: unknown, label: string): asserts ok {
  if (ok !== true) throw new SmokeFailure(label);
}
function errorCode(error: unknown): unknown {
  return typeof error === 'object' && error !== null && 'code' in error ? error.code : null;
}
async function begin(client: SmokeConnection) {
  await client.query('BEGIN');
  await client.query("SET LOCAL statement_timeout='3000ms'");
  await client.query("SET LOCAL lock_timeout='300ms'");
  await client.query("SET LOCAL idle_in_transaction_session_timeout='10000ms'");
}
async function identity(client: SmokeConnection) {
  const { rows } = await client.query(`SELECT current_user='tokentrim_runtime' AND session_user=current_user
    AND pg_has_role(current_user,'tokentrim_app','USAGE') AND rolinherit
    AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)
    AND NOT EXISTS (SELECT 1 FROM pg_roles r WHERE r.rolname<>current_user
      AND (r.rolsuper OR r.rolcreaterole OR r.rolbypassrls OR r.rolname IN ('pg_read_all_data','pg_write_all_data'))
      AND pg_has_role(current_user,r.oid,'MEMBER')) AS safe
    FROM pg_roles WHERE rolname=current_user`);
  requireCheck(rows[0]?.safe, 'Restricted login identity or inherited privilege check failed');
}
/** Two dedicated connections; never COMMIT, DDL, delete, settle or send inference/email. */
export async function productionSmoke(first: SmokeConnection, second: SmokeConnection): Promise<readonly string[]> {
  const passed: string[] = [];
  let cleanupFailed: boolean;
  try {
    await begin(first); await identity(first);
    await begin(second); await identity(second);
    passed.push('restricted identity on two connections');
    for (const signature of functions) {
      const { rows } = await first.query(`SELECT p.prosecdef AND has_function_privilege(current_user,p.oid,'EXECUTE')
        AND p.proconfig @> ARRAY['search_path=pg_catalog, tokentrim']::text[]
        AND NOT pg_has_role(current_user,p.proowner,'MEMBER') AS safe
        FROM pg_proc p WHERE p.oid=to_regprocedure($1)`, [`tokentrim.${signature}`]);
      requireCheck(rows[0]?.safe, `Required function permission/configuration failed: ${signature}`);
    }
    passed.push('all eight function signatures and definer permissions');
    for (const table of ['reports', 'leads', 'intake_budget', 'request_limits']) {
      const { rows } = await first.query(`SELECT c.relrowsecurity
        AND NOT has_table_privilege(current_user,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
        AND NOT pg_has_role(current_user,c.relowner,'MEMBER')
        AND NOT EXISTS (SELECT 1 FROM pg_policy WHERE polrelid=c.oid) AS safe
        FROM pg_class c WHERE c.oid=to_regclass($1)`, [`tokentrim.${table}`]);
      requireCheck(rows[0]?.safe, `Table isolation failed: ${table}`);
    }
    await first.query('SAVEPOINT denied_read');
    let denied = false;
    try { await first.query('SELECT 1 FROM tokentrim.leads LIMIT 0'); }
    catch (error) { denied = errorCode(error) === '42501'; }
    await first.query('ROLLBACK TO SAVEPOINT denied_read');
    requireCheck(denied, 'Direct lead-table access was not denied');
    passed.push('RLS/table privilege checks and actual denied lead read');
    const actor = randomBytes(32).toString('hex');
    for (let n = 0; n < 3; n++) {
      const result = await first.query('SELECT * FROM tokentrim.reserve_intake($1)', [actor]);
      requireCheck(result.rows[0]?.status === 'reserved', 'Budget admission unavailable; no cap headroom or unexpected policy');
    }
    const limited = await first.query('SELECT * FROM tokentrim.reserve_intake($1)', [actor]);
    requireCheck(limited.rows[0]?.status === 'rate-limit', 'Three-admission rate limit failed');
    let lockDenied = false;
    try { await second.query('SELECT * FROM tokentrim.reserve_intake($1)', [randomBytes(32).toString('hex')]); }
    catch (error) { lockDenied = errorCode(error) === '55P03'; }
    await second.query('ROLLBACK');
    requireCheck(lockDenied, 'Independent budget reservation did not wait on the shared transaction lock');
    passed.push('independent connection blocked by shared budget lock');
    let exhausted = false;
    for (let n = 0; n < 14; n++) {
      const result = await first.query('SELECT * FROM tokentrim.reserve_intake($1)', [randomBytes(32).toString('hex')]);
      if (result.rows[0]?.status === 'budget-exhausted') { exhausted = true; break; }
      requireCheck(result.rows[0]?.status === 'reserved', 'Unexpected budget reservation response');
    }
    requireCheck(exhausted, 'Rolling budget admitted more than sixteen maximum reservations');
    await first.query('ROLLBACK');
    await begin(second);
    for (let n = 0; n < 3; n++) {
      const result = await second.query('SELECT * FROM tokentrim.reserve_intake($1)', [actor]);
      requireCheck(result.rows[0]?.status === 'reserved', 'Rollback did not restore admission availability, or concurrent budget changed');
    }
    await second.query('ROLLBACK');
    passed.push('rate/cap probes rolled back and same-actor admission restored');
  } finally {
    // Run both even when one connection failed. Caller must close dedicated clients.
    const cleanup = await Promise.allSettled([first.query('ROLLBACK'), second.query('ROLLBACK')]);
    cleanupFailed = cleanup.some(result => result.status === 'rejected');
  }
  if (cleanupFailed) throw new SmokeFailure('Rollback cleanup failed; close connections before retrying');
  return passed;
}
