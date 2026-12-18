import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { BUDGET_MICRO_USD, BudgetStore, MAX_INPUT_TOKENS, MAX_OUTPUT_TOKENS, RESERVATION_MICRO_USD, usageCeiling } from '../../src/lib/intake/budget';

vi.setConfig({ testTimeout: 30000 });
let directory = '', path = '';
beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'tokentrim-budget-')); path = join(directory, 'ledger.sqlite');
  const result = spawnSync(process.execPath, ['scripts/init-intake-budget.mjs'], { env: { ...process.env, INTAKE_BUDGET_PATH: path }, encoding: 'utf8' });
  expect(result.status, result.stderr).toBe(0);
});
afterEach(() => {
  const target = resolve(directory);
  if (dirname(target) !== resolve(tmpdir()) || !basename(target).startsWith('tokentrim-budget-')) throw new Error('Unexpected test cleanup path');
  rmSync(target, { recursive: true, force: true });
});

describe('actual durable atomic SQLite budget strategy', () => {
  it('reserves exact full-context ceiling, including output/cache/long-context/regional overhead', () => {
    // Independent dollar arithmetic, rounded UP to micro-USD; not engine prices.
    const maximumUsd = 1050000 / 1e6 * (0.10 * 2 * 1.25 * 1.1) + 8192 / 1e6 * (0.50 * 1.5 * 1.1);
    expect(RESERVATION_MICRO_USD).toBe(295509);
    expect(RESERVATION_MICRO_USD / 1e6).toBeGreaterThanOrEqual(maximumUsd);
    expect(usageCeiling(MAX_INPUT_TOKENS, MAX_OUTPUT_TOKENS)).toBe(RESERVATION_MICRO_USD);
  });
  it('enforces a durable three-per-hour IP rate limit across separate connections', () => {
    for (let n = 0; n < 4; n++) { const store = new BudgetStore(path); expect(store.reserve('a'.repeat(64)).status).toBe(n < 3 ? 'reserved' : 'rate-limit'); store.close(); }
  });
  it('retains uncertain reservations after restart and across day rollover', () => {
    const store = new BudgetStore(path);
    const count = Math.floor(BUDGET_MICRO_USD / RESERVATION_MICRO_USD);
    for (let n = 0; n < count; n++) store.reserve(n.toString(16).padStart(64, '0'));
    store.close();
    const db = new DatabaseSync(path); db.exec("UPDATE intake_reservations SET created_at=unixepoch('now')-172800"); db.close();
    const reopened = new BudgetStore(path); expect(reopened.reserve('b'.repeat(64)).status).toBe('budget-exhausted'); reopened.close();
    const audit = new DatabaseSync(path); expect(audit.prepare('SELECT SUM(amount) AS total FROM intake_reservations').get()?.total).toBe(count * RESERVATION_MICRO_USD); audit.close();
  });
  it('reconciles known usage conservatively and never refunds twice', () => {
    const store = new BudgetStore(path); const result = store.reserve('a'.repeat(64));
    if (result.status !== 'reserved') throw new Error('Fixture');
    store.settle(result.id, 1000, 600); store.settle(result.id, 0, 0); store.close();
    const db = new DatabaseSync(path); expect(db.prepare('SELECT amount FROM intake_reservations').get()?.amount).toBe(770); db.close();
    expect(usageCeiling(Infinity, 0)).toBeNull(); expect(usageCeiling(0, MAX_OUTPUT_TOKENS + 1)).toBeNull();
  });
  it('fails closed on missing, corrupt or uninitialised stores and refuses reinitialisation', () => {
    expect(() => new BudgetStore(join(directory, 'missing'))).toThrow();
    const corrupt = join(directory, 'corrupt.sqlite'); writeFileSync(corrupt, 'not a database'); expect(() => new BudgetStore(corrupt)).toThrow();
    const retry = spawnSync(process.execPath, ['scripts/init-intake-budget.mjs'], { env: { ...process.env, INTAKE_BUDGET_PATH: path } }); expect(retry.status).not.toBe(0);
    expect(() => new BudgetStore(':memory:')).toThrow();
  });
  it('keeps reconciled spend charged for a rolling day and leaves invalid usage fully reserved', () => {
    const store = new BudgetStore(path);
    const claim = store.reserve('a'.repeat(64)); if (claim.status !== 'reserved') throw new Error('Fixture');
    store.settle(claim.id, MAX_INPUT_TOKENS + 1, 0); store.close();
    const db = new DatabaseSync(path); expect(db.prepare('SELECT amount FROM intake_reservations').get()?.amount).toBe(RESERVATION_MICRO_USD);
    // Simulate a fully spent previous window; only settled, older-than-24h charges expire.
    db.prepare("UPDATE intake_reservations SET settled_at=unixepoch('now')-86401").run(); db.close();
    const reopened = new BudgetStore(path); expect(reopened.reserve('b'.repeat(64)).status).toBe('reserved'); reopened.close();
  });
  it('serialises simultaneous reservations from six real OS processes without exceeding $5', async () => {
    const moduleUrl = pathToFileURL(join(process.cwd(), 'src/lib/intake/budget.ts')).href;
    const tasks = Array.from({ length: 6 }, (_, worker) => new Promise<string>((resolve, reject) => {
      const code = `import {BudgetStore} from ${JSON.stringify(moduleUrl)}; const s=new BudgetStore(process.env.INTAKE_BUDGET_PATH); const r=[]; for(let i=0;i<4;i++)r.push(s.reserve((${worker}*4+i).toString(16).padStart(64,'0')).status); s.close(); console.log(JSON.stringify(r));`;
      const child = spawn(process.execPath, ['--experimental-strip-types', '--input-type=module', '-e', code], { env: { ...process.env, INTAKE_BUDGET_PATH: path } });
      let output = '', errors = ''; child.stdout.on('data', chunk => { output += String(chunk); }); child.stderr.on('data', chunk => { errors += String(chunk); }); child.on('error', reject); child.on('exit', status => status === 0 ? resolve(output) : reject(new Error(errors)));
    }));
    const results = (await Promise.all(tasks)).flatMap(value => JSON.parse(value) as string[]);
    const count = Math.floor(BUDGET_MICRO_USD / RESERVATION_MICRO_USD);
    expect(results.filter(status => status === 'reserved')).toHaveLength(count);
    expect(results.filter(status => status === 'budget-exhausted')).toHaveLength(24 - count);
    const db = new DatabaseSync(path); const total = db.prepare('SELECT SUM(amount) AS total FROM intake_reservations').get()?.total; db.close();
    expect(total).toBe(count * RESERVATION_MICRO_USD); expect(Number(total)).toBeLessThanOrEqual(BUDGET_MICRO_USD);
  });
});
