import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { q } from '../../../lib/db';
import { ensureBucket, createUploadUrl, inspectFile, deleteFiles } from '../../../lib/storage';

// Operator status check: database and storage. Needs ?k=<HMAC of "health" with SESSION_SECRET>, so it is not public.
export async function GET(req: Request) {
  const s = process.env.SESSION_SECRET;
  const k = new URL(req.url).searchParams.get('k') ?? '';
  const want = s ? crypto.createHmac('sha256', s).update('health').digest('hex') : '';
  if (!want || k.length !== want.length || !crypto.timingSafeEqual(Buffer.from(k), Buffer.from(want))) return new NextResponse('Not found', { status: 404 });
  const out: Record<string, string> = {};
  try { await q('select 1'); out.database = 'ok'; } catch (e) { out.database = e instanceof Error ? e.message : 'error'; }
  try { await ensureBucket(); out.storage = 'ok'; } catch (e) { out.storage = e instanceof Error ? e.message : 'error'; }
  // Full round trip, the same way a browser uploads: signed URL -> PUT -> read back -> delete.
  const key = `health/${crypto.randomUUID()}.pdf`;
  try {
    const url = await createUploadUrl(key);
    out.upload_url = 'ok';
    const body = Buffer.from('%PDF-1.4\n% portal health check\n');
    const put = await fetch(url.startsWith('http') ? url : new URL(url, req.url).toString(), { method: 'PUT', headers: { 'content-type': 'application/pdf' }, body });
    out.upload = put.ok ? 'ok' : `HTTP ${put.status}: ${(await put.text()).slice(0, 200)}`;
    const info = put.ok ? await inspectFile(key) : null;
    out.read_back = info && info.size === body.length ? 'ok' : 'failed';
  } catch (e) { out.upload_url ??= e instanceof Error ? e.message : 'error'; }
  try { await deleteFiles([key]); out.cleanup = 'ok'; } catch (e) { out.cleanup = e instanceof Error ? e.message : 'error'; }
  return NextResponse.json(out, { headers: { 'Cache-Control': 'no-store' } });
}
