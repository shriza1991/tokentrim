import { describe, expect, it, vi } from 'vitest';
import { createReport, readReport, recomputeSnapshot } from '../../src/lib/backend/reports';
import { createLead } from '../../src/lib/backend/leads';
import { reportPayload } from '../../src/lib/backend/client-payload';
import { exampleDraft } from '../../src/lib/intake/draft';
import { snapshotSchema } from '../../src/lib/backend/contracts';
import type { Database } from '../../src/lib/backend/db';
import { POST as reportsPost } from '../../src/app/api/reports/route';
import { POST as leadsPost } from '../../src/app/api/leads/route';

const payload = () => reportPayload([exampleDraft()], false);
const lead = { submissionId: '45c19f31-e66d-4bc1-9f6f-447b39d17c6d', email: 'test@example.test', company: 'Example', consent: true, intent: 'general' };
const mockDb = () => ({ query: vi.fn<Database['query']>() });
describe('offline report/lead service contracts (not real database verification)', () => {
  it('recomputes all dollars through M2 instead of accepting supplied results', () => {
    const snapshot = recomputeSnapshot(payload());
    expect(snapshot.result.totals.baselineMonthlyCost).toBe(14); expect(snapshot.result.totals.optimisedMonthlyCost).toBeCloseTo(0.525);
    expect(snapshot.result.totals.annualSavings).toBeCloseTo(161.7);
    expect(() => recomputeSnapshot({ ...Object(payload()), result: { monthlySavings: 999999 } })).toThrow();
    expect(snapshot.result.lines.every(line => line.evaluatedScenarios.length === 0)).toBe(true);
  });
  it('excludes client IDs, AI descriptions, confirmations and lead PII by construction', () => {
    const wire = reportPayload([{ ...exampleDraft(), id: 'private@example.test' }], false);
    expect(JSON.stringify(wire)).not.toContain('private@example.test');
    expect(() => recomputeSnapshot({ ...Object(wire), email: 'private@example.test' })).toThrow();
    const raw = Object(wire) as { options: Record<string, unknown> };
    expect(() => recomputeSnapshot({ ...raw, options: { ...raw.options, routing: { classifier: 'validated-fixed-schema', justification: 'Private company name' } } })).toThrow();
    expect(() => recomputeSnapshot({ ...raw, options: { ...raw.options, confirmed: true } })).toThrow();
    expect(snapshotSchema.safeParse(recomputeSnapshot(wire)).success).toBe(true);
  });
  it('uses parameterised persistence and distinct public identifiers', async () => {
    const db = mockDb(); db.query.mockImplementation(async text => text.includes('take_limit') ? { rows: [{ allowed: true }] } : { rows: [{ expires_at: '2027-01-19T00:00:00Z' }] });
    const one = await createReport(db, 'a'.repeat(64), payload()), two = await createReport(db, 'a'.repeat(64), payload());
    expect(one.shareId).toMatch(/^[A-Za-z0-9_-]{32}$/); expect(one.shareId).not.toBe(two.shareId);
    expect(db.query.mock.calls.some(([sql, params]) => sql.includes('$2::jsonb') && typeof params?.[1] === 'string')).toBe(true);
  });
  it('does not claim a report saved on writer failure or denied rate admission', async () => {
    const db = mockDb(); db.query.mockResolvedValue({ rows: [{ allowed: false }] }); await expect(createReport(db, 'a'.repeat(64), payload())).rejects.toThrow(/Too many/);
    expect(db.query).toHaveBeenCalledTimes(1);
    db.query.mockImplementation(async text => { if (text.includes('take_limit')) return { rows: [{ allowed: true }] }; throw new Error('Offline'); });
    await expect(createReport(db, 'a'.repeat(64), payload())).rejects.toThrow('Offline');
  });
  it('returns identical missing results for absent, corrupt and expired report snapshots', async () => {
    const db = mockDb(); db.query.mockResolvedValue({ rows: [] }); expect(await readReport(db, 'a'.repeat(32))).toBeNull();
    db.query.mockResolvedValue({ rows: [{ snapshot: {}, created_at: new Date(), expires_at: new Date(0) }] }); expect(await readReport(db, 'a'.repeat(32))).toBeNull();
    expect(await readReport(db, '../private')).toBeNull();
  });
  it('loads an intact stored snapshot without recomputing with newer prices', async () => {
    const snapshot = recomputeSnapshot(payload()), db = mockDb();
    db.query.mockResolvedValue({ rows: [{ snapshot, created_at: new Date(), expires_at: new Date(Date.now() + 100000) }] });
    expect((await readReport(db, 'a'.repeat(32)))?.snapshot.result.totals).toEqual(snapshot.result.totals);
    expect(db.query.mock.calls[0]?.[0]).toBe('SELECT * FROM tokentrim.read_report($1)');
  });
  it.each([{ ...lead, consent: false }, { ...lead, email: 'bad' }, { ...lead, company: 'x'.repeat(161) }])('rejects invalid lead fields and missing consent', async input => {
    const db = mockDb(); db.query.mockResolvedValue({ rows: [{ allowed: true }] }); await expect(createLead(db, 'a'.repeat(64), input)).rejects.toThrow();
    expect(db.query).toHaveBeenCalledTimes(1);
  });
  it('writes private leads separately and reports idempotency conflicts', async () => {
    const db = mockDb(); db.query.mockImplementation(async text => text.includes('take_limit') ? { rows: [{ allowed: true }] } : { rows: [{ status: 'saved', lead_id: lead.submissionId, delivery_status: 'pending' }] });
    expect((await createLead(db, 'a'.repeat(64), lead)).deliveryStatus).toBe('pending');
    const call = db.query.mock.calls[1]; expect(call?.[0]).toBe('SELECT * FROM tokentrim.create_lead($1,$2,$3,$4,$5,$6)'); expect(call?.[1]?.[2]).toBe(lead.email);
    db.query.mockResolvedValueOnce({ rows: [{ allowed: true }] }).mockResolvedValueOnce({ rows: [{ status: 'conflict', lead_id: null, delivery_status: null }] });
    await expect(createLead(db, 'a'.repeat(64), lead)).rejects.toThrow(/changed/);
  });
  it('keeps report and lead mutation endpoints disabled without verified infrastructure', async () => {
    const request = () => new Request('https://example.test/api', { method: 'POST', body: '{}' });
    expect((await reportsPost(request())).status).toBe(503); expect((await leadsPost(request())).status).toBe(503);
  });
  it('denies lead admission with the lead-specific shared action before private persistence', async () => {
    const db = mockDb(); db.query.mockResolvedValue({ rows: [{ allowed: false }] });
    await expect(createLead(db, 'a'.repeat(64), lead)).rejects.toThrow(/Too many/);
    expect(db.query).toHaveBeenCalledWith('SELECT tokentrim.take_limit($1,$2) AS allowed', ['a'.repeat(64), 'lead']);
    expect(db.query).toHaveBeenCalledTimes(1);
  });
});
