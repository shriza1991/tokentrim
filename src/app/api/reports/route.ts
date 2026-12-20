import { backendEnabled, database } from '@/lib/backend/db';
import { createReport } from '@/lib/backend/reports';
import { boundedJson, canonicalOrigin, failure, jsonReply, mutationActor, RequestError } from '@/lib/backend/http';

export const runtime = 'nodejs';
export async function POST(request: Request): Promise<Response> {
  try {
    if (!backendEnabled()) throw new RequestError(503, 'Report saving is unavailable until the production database is configured and verified. Your local results are unchanged.');
    const actor = mutationActor(request), input = await boundedJson(request, 128000);
    const saved = await createReport(database(), actor, input);
    return jsonReply({ status: 'saved', shareId: saved.shareId, url: `${canonicalOrigin()}/report/${saved.shareId}`, expiresAt: saved.expiresAt,
      totals: saved.snapshot.result.totals });
  } catch (error) { return failure(error); }
}
