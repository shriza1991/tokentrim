import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { isAbsolute } from 'node:path';
import { statSync } from 'node:fs';

// Integer micro-USD. Ceiling rates include long-context cache-write + regional premiums.
// Verified 2026-12-19: https://developers.openai.com/api/docs/models/gpt-6-luna
export const MAX_INPUT_TOKENS = 1_050_000;
export const MAX_OUTPUT_TOKENS = 8192;
export const BUDGET_MICRO_USD = 5_000_000;
export const RESERVATION_MICRO_USD = Math.ceil((MAX_INPUT_TOKENS * 275000 + MAX_OUTPUT_TOKENS * 825000) / 1_000_000);
export const PRICE_VALID_UNTIL = '2026-12-26';
export function usageCeiling(input: number, output: number): number | null {
  if (!Number.isSafeInteger(input) || !Number.isSafeInteger(output) || input < 0 || output < 0 || input > MAX_INPUT_TOKENS || output > MAX_OUTPUT_TOKENS) return null;
  return Math.ceil((input * 275000 + output * 825000) / 1_000_000);
}
export type Reservation = { status: 'reserved'; id: string } | { status: 'rate-limit' | 'budget-exhausted' };

/** Same persistent local file for EVERY worker. Never open separate copies on separate hosts. */
export class BudgetStore {
  private readonly db: DatabaseSync;
  constructor(path: string) {
    if (!isAbsolute(path) || path.startsWith('\\\\') || path.startsWith('//') || !statSync(path).isFile()) throw new Error('Persistent budget store required');
    this.db = new DatabaseSync(path);
    try {
      this.db.exec('PRAGMA busy_timeout=2000; PRAGMA synchronous=FULL;');
      if (this.db.prepare('SELECT version FROM intake_meta WHERE version=1').get()?.version !== 1) throw new Error('Invalid budget store');
    } catch (error) { this.db.close(); throw error; }
  }
  reserve(ipHash: string): Reservation {
    if (!/^[a-f0-9]{64}$/.test(ipHash)) throw new Error('Invalid IP hash');
    this.db.exec('BEGIN IMMEDIATE');
    try {
      // A rolling 24-hour window is stricter than calendar-day resets. Pending
      // reservations never expire, including after crashes/timeouts/day rollover.
      const total = this.db.prepare("SELECT COALESCE(SUM(amount),0) AS total FROM intake_reservations WHERE settled_at IS NULL OR settled_at >= unixepoch('now')-86400").get()?.total;
      const attempts = this.db.prepare("SELECT COUNT(*) AS total FROM intake_reservations WHERE ip_hash=? AND created_at >= unixepoch('now')-3600").get(ipHash)?.total;
      let result: Reservation;
      if (typeof total !== 'number' || typeof attempts !== 'number') throw new Error('Unreadable budget');
      if (attempts >= 3) result = { status: 'rate-limit' };
      else if (total + RESERVATION_MICRO_USD > BUDGET_MICRO_USD) result = { status: 'budget-exhausted' };
      else {
        const id = randomUUID();
        this.db.prepare('INSERT INTO intake_reservations(id,ip_hash,amount) VALUES(?,?,?)').run(id, ipHash, RESERVATION_MICRO_USD);
        result = { status: 'reserved', id };
      }
      this.db.exec('COMMIT'); return result;
    } catch (error) { this.db.exec('ROLLBACK'); throw error; }
  }
  settle(id: string, input: number, output: number): void {
    const amount = usageCeiling(input, output);
    if (amount === null) return; // Unknown usage retains the entire maximum reservation.
    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.db.prepare("UPDATE intake_reservations SET amount=?,settled_at=unixepoch('now') WHERE id=? AND settled_at IS NULL").run(amount, id);
      this.db.exec('COMMIT');
    } catch (error) { this.db.exec('ROLLBACK'); throw error; }
  }
  close(): void { this.db.close(); }
}
