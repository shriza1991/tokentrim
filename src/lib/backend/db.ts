import { Pool } from 'pg';

// Deliberate release gate: no real Postgres/Supabase verification is available in
// this implementation environment. Change only after running the integration suite
// and reviewing deployed role, pooling and migration evidence. Not an env bypass.
export const SHARED_BACKEND_VERIFIED = false;
let pool: Pool | undefined;
export interface Database {
  query(text: string, values?: readonly unknown[]): Promise<{ rows: Record<string, unknown>[] }>;
}
export function database(): Database {
  if (!process.env.DATABASE_URL) throw new Error('Database unavailable');
  if (!pool) {
    const url = new URL(process.env.DATABASE_URL);
    // pg connection-string SSL options override the explicit SSL object; do not
    // allow a pasted URL to turn certificate validation off.
    for (const parameter of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert']) url.searchParams.delete(parameter);
    pool = new Pool({ connectionString: url.toString(), max: 1, connectionTimeoutMillis: 3000, idleTimeoutMillis: 10000,
      query_timeout: 5000, statement_timeout: 4000, ssl: { rejectUnauthorized: true }, allowExitOnIdle: true });
    pool.on('error', () => undefined); // Request promises fail closed; never log raw connection details.
  }
  // No named prepared statements; compatible with Supabase transaction pooling.
  return { query: (text, values = []) => pool!.query(text, [...values]) };
}
export function backendEnabled(): boolean {
  return SHARED_BACKEND_VERIFIED && process.env.BACKEND_ENABLED === 'true' && Boolean(process.env.DATABASE_URL);
}
