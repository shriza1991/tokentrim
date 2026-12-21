import { describe, expect, it, vi } from 'vitest';
import { productionSmoke, type SmokeConnection } from '../../src/lib/backend/production-smoke';

function fixture(change: (sql: string) => void = () => undefined) {
  let count = 0;
  const first = { query: vi.fn<SmokeConnection['query']>(async sql => {
    change(sql);
    if (sql.startsWith('SELECT 1 FROM tokentrim.leads')) throw Object.assign(new Error('denied'), { code: '42501' });
    if (sql.includes('reserve_intake($1)')) {
      count++;
      return { rows: [{ status: count === 4 ? 'rate-limit' : count === 18 ? 'budget-exhausted' : 'reserved' }] };
    }
    return { rows: [{ safe: true }] };
  }) };
  let rolledBack = false;
  const second = { query: vi.fn<SmokeConnection['query']>(async sql => {
    if (sql === 'ROLLBACK') rolledBack = true;
    if (sql.includes('reserve_intake($1)') && !rolledBack) throw Object.assign(new Error('blocked'), { code: '55P03' });
    return { rows: [{ safe: true, status: 'reserved' }] };
  }) };
  return { first, second };
}
describe('production rollback smoke orchestration (mocked, not live SQL verification)', () => {
  it('checks permissions, independent lock contention, cap/rate bounds and rollback without committing', async () => {
    const { first, second } = fixture();
    expect(await productionSmoke(first, second)).toHaveLength(5);
    const commands = [...first.query.mock.calls, ...second.query.mock.calls].map(([sql]) => sql);
    expect(commands.some(sql => /^\s*(COMMIT|DROP|DELETE|TRUNCATE|CREATE)\b/.test(sql))).toBe(false);
    expect(commands.filter(sql => sql === 'ROLLBACK').length).toBeGreaterThanOrEqual(5);
    expect(commands).toContain('ROLLBACK TO SAVEPOINT denied_read');
  });
  it('rolls back both connections on a catalog/privilege failure before admission', async () => {
    const { first, second } = fixture(sql => { if (sql.includes('FROM pg_proc')) throw new Error('private DB error'); });
    await expect(productionSmoke(first, second)).rejects.toThrow();
    expect(first.query).toHaveBeenLastCalledWith('ROLLBACK');
    expect(second.query).toHaveBeenLastCalledWith('ROLLBACK');
    expect(first.query.mock.calls.some(([sql]) => sql.includes('reserve_intake($1)'))).toBe(false);
  });
  it('rejects administrator/wrong login before attempting budget writes', async () => {
    const { first, second } = fixture();
    first.query.mockImplementation(async () => ({ rows: [{ safe: false }] }));
    await expect(productionSmoke(first, second)).rejects.toThrow('Restricted login');
    expect(first.query).toHaveBeenLastCalledWith('ROLLBACK');
    expect(second.query).toHaveBeenLastCalledWith('ROLLBACK');
  });
  it('fails closed if budget has no headroom and still rolls back', async () => {
    const { first, second } = fixture(sql => { if (sql.includes('reserve_intake($1)')) throw new Error('budget unavailable'); });
    await expect(productionSmoke(first, second)).rejects.toThrow('budget unavailable');
    expect(first.query).toHaveBeenLastCalledWith('ROLLBACK');
    expect(second.query).toHaveBeenLastCalledWith('ROLLBACK');
  });
  it('does not accept successful concurrent admission as shared-lock verification', async () => {
    const { first, second } = fixture();
    second.query.mockImplementation(async () => ({ rows: [{ safe: true, status: 'reserved' }] }));
    await expect(productionSmoke(first, second)).rejects.toThrow('shared transaction lock');
    expect(first.query).toHaveBeenLastCalledWith('ROLLBACK');
    expect(second.query).toHaveBeenLastCalledWith('ROLLBACK');
  });
  it('rejects unexpected direct lead-table access without reading private rows', async () => {
    const { first, second } = fixture();
    const original = first.query.getMockImplementation();
    first.query.mockImplementation(async (sql, values) => {
      if (sql.startsWith('SELECT 1 FROM tokentrim.leads')) return { rows: [] };
      if (!original) throw new Error('Missing fixture');
      return original(sql, values);
    });
    await expect(productionSmoke(first, second)).rejects.toThrow('not denied');
    expect(first.query).toHaveBeenLastCalledWith('ROLLBACK');
    expect(second.query).toHaveBeenLastCalledWith('ROLLBACK');
  });
  it('does not report success if final rollback cleanup fails', async () => {
    const { first, second } = fixture();
    const original = first.query.getMockImplementation();
    let rollbacks = 0;
    first.query.mockImplementation(async (sql, values) => {
      if (sql === 'ROLLBACK' && ++rollbacks === 2) throw new Error('connection lost');
      if (!original) throw new Error('Missing fixture');
      return original(sql, values);
    });
    await expect(productionSmoke(first, second)).rejects.toThrow('Rollback cleanup failed');
    expect(second.query).toHaveBeenLastCalledWith('ROLLBACK');
  });
});
