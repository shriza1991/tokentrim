import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { optimiseWorkloads } from '@/lib/cost-engine';
import { CATALOGUE_DATE } from '@/lib/pricing/catalog';
import type { Database } from './db';
import { reportRequestSchema, snapshotSchema, shareIdSchema, type PublicSnapshot } from './contracts';
import { RequestError } from './http';

export async function admit(db: Database, actor: string, action: 'report' | 'lead'): Promise<void> {
  const response = await db.query('SELECT tokentrim.take_limit($1,$2) AS allowed', [actor, action]);
  const row = z.object({ allowed: z.boolean() }).parse(response.rows[0]);
  if (!row.allowed) throw new RequestError(429, 'Too many submissions. Please try again in an hour.');
}
export function recomputeSnapshot(input: unknown): PublicSnapshot {
  const parsed = reportRequestSchema.safeParse(input);
  if (!parsed.success) throw new RequestError(400, 'Workload inputs or assumptions are invalid. Recalculate and try again.');
  // Never accept AI review flags, measured-prefix claims, router justification,
  // client line IDs, costs or free-text descriptions. All values are estimates.
  const lines = parsed.data.workloads.map((line, index) => ({ ...line, id: `workload-${index + 1}` }));
  const result = optimiseWorkloads(lines, { ...parsed.data.options, asOf: CATALOGUE_DATE });
  if (result.status !== 'success') throw new RequestError(400, 'A workload cannot be priced with these inputs. Review models, tokens and assumptions.');
  const reduced = { ...result, lines: result.lines.map(line => ({ ...line, evaluatedScenarios: [] })) };
  return snapshotSchema.parse({ version: 1, workloads: parsed.data.workloads, options: parsed.data.options, result: reduced, pricingDate: CATALOGUE_DATE });
}
export async function createReport(db: Database, actor: string, input: unknown) {
  await admit(db, actor, 'report');
  const snapshot = recomputeSnapshot(input), encoded = JSON.stringify(snapshot);
  if (Buffer.byteLength(encoded) > 2_000_000) throw new RequestError(413, 'This report is too large to save. Use fewer workload lines.');
  const shareId = randomBytes(24).toString('base64url');
  const response = await db.query('SELECT * FROM tokentrim.create_report($1,$2::jsonb,$3::date)', [shareId, encoded, snapshot.pricingDate]);
  const row = z.object({ expires_at: z.coerce.date() }).parse(response.rows[0]);
  return { shareId, expiresAt: row.expires_at.toISOString(), snapshot };
}
export async function readReport(db: Database, id: string) {
  if (!shareIdSchema.safeParse(id).success) return null;
  const response = await db.query('SELECT * FROM tokentrim.read_report($1)', [id]);
  if (!response.rows[0]) return null;
  const row = z.object({ snapshot: snapshotSchema, created_at: z.coerce.date(), expires_at: z.coerce.date() }).safeParse(response.rows[0]);
  if (!row.success || row.data.expires_at.getTime() <= Date.now()) return null;
  return { shareId: id, snapshot: row.data.snapshot, createdAt: row.data.created_at.toISOString(), expiresAt: row.data.expires_at.toISOString() };
}
