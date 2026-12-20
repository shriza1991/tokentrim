import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';

export class RequestError extends Error { constructor(readonly status: number, message: string) { super(message); } }
export function canonicalOrigin(): string {
  const value = process.env.APP_ORIGIN;
  if (!value) throw new RequestError(503, 'This service is not configured.');
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.origin !== value) throw new RequestError(503, 'This service is not configured.');
  if (url.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) throw new RequestError(503, 'A secure canonical site origin is required.');
  return value;
}
export function mutationActor(request: Request): string {
  const origin = canonicalOrigin();
  if (request.headers.get('origin') !== origin || request.headers.get('sec-fetch-site') === 'cross-site') throw new RequestError(403, 'Please submit from the TokenTrim site.');
  const header = process.env.INTAKE_IP_HEADER, secret = process.env.INTAKE_IP_HASH_SECRET;
  if (!header || !/^[\w-]+$/.test(header) || !secret || secret.length < 32) throw new RequestError(503, 'This service is not configured.');
  const ip = request.headers.get(header)?.trim();
  if (!ip || !isIP(ip)) throw new RequestError(503, 'A trusted client address is required.');
  return createHmac('sha256', secret).update(ip).digest('hex');
}
export async function boundedJson(request: Request, limit: number): Promise<unknown> {
  if (!request.headers.get('content-type')?.startsWith('application/json')) throw new RequestError(400, 'Use the form to submit JSON.');
  const reader = request.body?.getReader(); if (!reader) throw new RequestError(400, 'The form was empty.');
  let size = 0, timedOut = false, body = '';
  const timeout = setTimeout(() => { timedOut = true; void reader.cancel().catch(() => undefined); }, 5000);
  try {
    const decoder = new TextDecoder();
    while (true) { const chunk = await reader.read(); if (chunk.done) break; size += chunk.value.byteLength; if (size > limit) { void reader.cancel().catch(() => undefined); throw new RequestError(413, 'The request is too large.'); } body += decoder.decode(chunk.value, { stream: true }); }
    if (timedOut) throw new RequestError(408, 'The request took too long.');
    body += decoder.decode();
    try { return JSON.parse(body) as unknown; } catch { throw new RequestError(400, 'The form could not be read.'); }
  } finally { clearTimeout(timeout); }
}
export const jsonReply = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
export function failure(error: unknown): Response {
  return jsonReply({ status: 'error', message: error instanceof RequestError ? error.message : 'Service unavailable. Your local results are unchanged.' }, error instanceof RequestError ? error.status : 503);
}
