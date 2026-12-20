import { backendEnabled, database } from '@/lib/backend/db';
import { createLead } from '@/lib/backend/leads';
import { boundedJson, failure, jsonReply, mutationActor, RequestError } from '@/lib/backend/http';

export const runtime = 'nodejs';
export async function POST(request: Request): Promise<Response> {
  try {
    if (!backendEnabled()) throw new RequestError(503, 'Contact capture is unavailable until the production database is configured and verified. Your results remain visible.');
    const actor = mutationActor(request), input = await boundedJson(request, 4096);
    const saved = await createLead(database(), actor, input);
    return jsonReply({ status: 'saved', id: saved.id, emailStatus: saved.deliveryStatus, message: 'Your details were saved. Email has not been sent.' });
  } catch (error) { return failure(error); }
}
