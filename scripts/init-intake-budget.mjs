import { DatabaseSync } from 'node:sqlite';
import { closeSync, openSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute } from 'node:path';

const path = process.env.INTAKE_BUDGET_PATH;
if (!path || !isAbsolute(path) || path.startsWith('\\\\') || path.startsWith('//')) throw new Error('Set an absolute INTAKE_BUDGET_PATH on persistent local disk.');
realpathSync(dirname(path)); // Require an explicitly provisioned directory.
closeSync(openSync(path, 'wx', 0o600)); // Never reset an existing ledger.
const db = new DatabaseSync(path);
try {
  db.exec(`PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL;
    BEGIN IMMEDIATE;
    CREATE TABLE intake_meta(version INTEGER PRIMARY KEY CHECK(version=1));
    INSERT INTO intake_meta VALUES(1);
    CREATE TABLE intake_reservations(
      id TEXT PRIMARY KEY, ip_hash TEXT NOT NULL,
      amount INTEGER NOT NULL CHECK(amount BETWEEN 0 AND 295509),
      created_at INTEGER NOT NULL DEFAULT(unixepoch('now')), settled_at INTEGER
    );
    CREATE INDEX intake_ip_time ON intake_reservations(ip_hash,created_at);
    COMMIT;`);
  console.log('Initialised persistent intake budget ledger. No provider call made.');
} finally { db.close(); }
