import { Client } from 'pg';
import { productionSmoke, SmokeFailure } from '../src/lib/backend/production-smoke.ts';

const clients = [];
try {
  if (!process.env.PRODUCTION_SMOKE_DATABASE_URL || process.env.PRODUCTION_SMOKE_CONFIRM !== 'rollback-only') {
    throw new SmokeFailure('Configure PRODUCTION_SMOKE_DATABASE_URL and PRODUCTION_SMOKE_CONFIRM=rollback-only in a private environment file');
  }
  const url = new URL(process.env.PRODUCTION_SMOKE_DATABASE_URL);
  if (!/^tokentrim_runtime(?:\.[a-z0-9]+)?$/.test(decodeURIComponent(url.username))) {
    throw new SmokeFailure('Use only the tokentrim_runtime restricted login, never an administrator');
  }
  for (const key of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert']) url.searchParams.delete(key);
  for (let n = 0; n < 2; n++) {
    const client = new Client({ connectionString: url.toString(), ssl: { rejectUnauthorized: true },
      connectionTimeoutMillis: 5000, statement_timeout: 3000, query_timeout: 5000,
      application_name: 'tokentrim-rollback-smoke' });
    clients.push(client);
    client.on('error', () => undefined);
    await client.connect();
  }
  const checks = await productionSmoke(clients[0], clients[1]);
  console.log(JSON.stringify({ status: 'passed', checks, releaseGateChanged: false, paidAIEnabled: false }));
} catch (error) {
  console.error(JSON.stringify({ status: 'failed', reason: error instanceof SmokeFailure ? error.message : 'Connection or SQL check failed; inspect privately without sharing credentials', releaseGateChanged: false }));
  process.exitCode = 1;
} finally {
  await Promise.allSettled(clients.map(client => client.end()));
}
