import { createHmac, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import { database } from '@/lib/backend/db';
import { jsonReply } from '@/lib/backend/http';

export const runtime = 'nodejs';
/** Temporary, token-protected deployment probe; disabled by removing its server-only token. */
export async function GET(request: Request): Promise<Response> {
  const secret = process.env.BACKEND_VERIFICATION_TOKEN;
  const provided = request.headers.get('authorization')?.replace(/^Bearer /, '') ?? '';
  if (!secret || secret.length < 32 || Buffer.byteLength(provided) !== Buffer.byteLength(secret) ||
    !timingSafeEqual(Buffer.from(provided), Buffer.from(secret))) return jsonReply({ status: 'unavailable' }, 404);
  try {
    const db = database();
    const result = await db.query(`SELECT current_user='tokentrim_runtime'
      AND pg_has_role(current_user,'tokentrim_app','USAGE')
      AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)
      AND NOT has_table_privilege(current_user,'tokentrim.leads','SELECT,INSERT,UPDATE,DELETE') AS ready
      FROM pg_roles WHERE rolname=current_user`);
    if (result.rows[0]?.ready !== true) return jsonReply({ status: 'unavailable' }, 503);
    const sentinel = request.headers.get('x-tokentrim-probe-ip');
    const headers = Object.fromEntries(['x-forwarded-for', 'x-vercel-forwarded-for', 'x-real-ip'].map(name => {
      const ip = request.headers.get(name)?.trim() ?? '';
      return [name, { valid: Boolean(isIP(ip)), matchesSentinel: Boolean(sentinel && ip === sentinel),
        fingerprint: isIP(ip) ? createHmac('sha256', secret).update(ip).digest('hex') : null }];
    }));
    return jsonReply({ status: 'ready', restrictedDatabase: true, headers });
  } catch { return jsonReply({ status: 'unavailable' }, 503); }
}
