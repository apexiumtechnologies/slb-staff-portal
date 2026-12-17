import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { q } from '../../../lib/db';
import { ensureBucket, createUploadUrl } from '../../../lib/storage';

// Operator status check: database and storage. Needs ?k=<HMAC of "health" with SESSION_SECRET>, so it is not public.
export async function GET(req: Request) {
  const s = process.env.SESSION_SECRET;
  const k = new URL(req.url).searchParams.get('k') ?? '';
  const want = s ? crypto.createHmac('sha256', s).update('health').digest('hex') : '';
  if (!want || k.length !== want.length || !crypto.timingSafeEqual(Buffer.from(k), Buffer.from(want))) return new NextResponse('Not found', { status: 404 });
  const out: Record<string, string> = {};
  try { await q('select 1'); out.database = 'ok'; } catch (e) { out.database = e instanceof Error ? e.message : 'error'; }
  try { await ensureBucket(); out.storage = 'ok'; } catch (e) { out.storage = e instanceof Error ? e.message : 'error'; }
  try { const u = await createUploadUrl(`health/${crypto.randomUUID()}.pdf`); out.upload_url = u ? 'ok' : 'empty'; } catch (e) { out.upload_url = e instanceof Error ? e.message : 'error'; }
  return NextResponse.json(out, { headers: { 'Cache-Control': 'no-store' } });
}
