import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { Database } from './db';
import { admit } from './reports';
import { deliveryStatusSchema, leadRequestSchema } from './contracts';
import { RequestError } from './http';

export async function createLead(db: Database, actor: string, input: unknown) {
  await admit(db, actor, 'lead');
  const parsed = leadRequestSchema.safeParse(input);
  if (!parsed.success) throw new RequestError(400, 'Enter a valid email, a short company name and explicit consent.');
  const lead = parsed.data, email = lead.email.trim().toLowerCase(), company = lead.company?.trim() || null;
  const fingerprint = createHash('sha256').update(JSON.stringify([email, company, lead.intent, lead.reportShareId ?? null, lead.consent])).digest('hex');
  const response = await db.query('SELECT * FROM tokentrim.create_lead($1,$2,$3,$4,$5,$6)', [lead.submissionId, fingerprint, email, company, lead.intent, lead.reportShareId ?? null]);
  const row = z.object({ status: z.enum(['saved', 'conflict', 'missing-report']), lead_id: z.uuid().nullable(), delivery_status: deliveryStatusSchema.nullable() }).parse(response.rows[0]);
  if (row.status === 'conflict') throw new RequestError(409, 'This submission changed after an earlier attempt. Edit the form and submit again.');
  if (row.status === 'missing-report') throw new RequestError(400, 'The linked report is unavailable or expired. Save a fresh report or submit without a link.');
  if (!row.lead_id || !row.delivery_status) throw new Error('Unconfirmed persistence');
  return { id: row.lead_id, deliveryStatus: row.delivery_status };
}
