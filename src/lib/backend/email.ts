import { z } from 'zod';
import type { Database } from './db';
import { deliveryStatusSchema, intentSchema, shareIdSchema } from './contracts';
import { canonicalOrigin } from './http';

type DeliveryStatus = z.infer<typeof deliveryStatusSchema>;
const emailClaimSchema = z.object({ delivery_status: deliveryStatusSchema, email: z.email().nullable(), share_id: shareIdSchema.nullable(), intent: intentSchema });
export function emailConfigured(): boolean {
  return process.env.EMAIL_ENABLED === 'true' && process.env.EMAIL_SENDER_VERIFIED === 'true' && Boolean(process.env.RESEND_API_KEY) && z.email().safeParse(process.env.EMAIL_FROM).success;
}
/** Durable claim first, provider idempotency second. No retries after ambiguous sends. */
export async function acknowledgeLead(db: Database, leadId: string, fetcher: typeof fetch = fetch, timeoutMs = 5000): Promise<DeliveryStatus> {
  const configured = emailConfigured();
  let claimed: z.infer<typeof emailClaimSchema>;
  try {
    const response = await db.query('SELECT * FROM tokentrim.claim_email($1,$2)', [leadId, configured]);
    claimed = emailClaimSchema.parse(response.rows[0]);
  } catch { return 'unknown'; } // Successfully saved lead is never deleted on email/store failure.
  if (!configured || claimed.delivery_status !== 'sending' || !claimed.email) return claimed.delivery_status;
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), timeoutMs);
  let status: 'accepted' | 'failed' | 'unknown' = 'unknown', providerId: string | null = null;
  try {
    const link = claimed.share_id ? `${canonicalOrigin()}/report/${claimed.share_id}` : null;
    const message = [
      'Thank you for your TokenTrim request.',
      claimed.intent === 'high-savings' ? 'Your interest in a Meterline consultation was recorded. This is not a purchase or a guaranteed commercial offer.' : claimed.intent === 'price-updates' ? 'Your interest in future pricing updates was recorded. Recurring price alerts are not operating; this is not an active alert subscription.' : 'Your optional contact request was recorded.',
      ...(link ? [`Your saved public report: ${link}`, 'The report may expire. Anyone with its link can view the numeric snapshot.'] : ['No saved report is linked to this acknowledgement.']),
      'Savings are estimates based on dated prices and declared assumptions, not guaranteed invoices or model quality.',
    ].join('\n\n');
    const response = await fetcher('https://api.resend.com/emails', { method: 'POST', redirect: 'error', signal: controller.signal,
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `tokentrim-lead/${leadId}` },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [claimed.email], subject: 'Your TokenTrim request — estimated savings', text: message }),
    });
    if (!response.ok) status = 'failed';
    else { const data = z.object({ id: z.uuid() }).safeParse(await response.json()); if (data.success) { providerId = data.data.id; status = 'accepted'; } }
  } catch { status = 'unknown'; }
  finally { clearTimeout(timer); }
  try { await db.query('SELECT tokentrim.finish_email($1,$2,$3)', [leadId, status, providerId]); } catch { return 'unknown'; }
  return status;
}
