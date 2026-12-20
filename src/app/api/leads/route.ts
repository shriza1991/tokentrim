import { backendEnabled, database } from '@/lib/backend/db';
import { createLead } from '@/lib/backend/leads';
import { acknowledgeLead } from '@/lib/backend/email';
import { boundedJson, failure, jsonReply, mutationActor, RequestError } from '@/lib/backend/http';

export const runtime = 'nodejs';
export async function POST(request: Request): Promise<Response> {
  try {
    if (!backendEnabled()) throw new RequestError(503, 'Contact capture is unavailable until the production database is configured and verified. Your results remain visible.');
    const actor = mutationActor(request), input = await boundedJson(request, 4096);
    const db = database(), saved = await createLead(db, actor, input);
    const emailStatus = await acknowledgeLead(db, saved.id);
    return jsonReply({ status: 'saved', id: saved.id, emailStatus, message: 'Your details were saved. Email status is reported separately; provider acceptance is not proof of inbox delivery.' });
  } catch (error) { return failure(error); }
}
