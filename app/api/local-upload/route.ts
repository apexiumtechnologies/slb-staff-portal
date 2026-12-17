import { NextResponse } from 'next/server';
import { putFile, verifyLocalUpload } from '../../../lib/storage';
import { MAX_BYTES } from '../../../lib/files';

// Development only: stands in for Supabase's signed upload URLs when files are stored on disk.
export async function PUT(req: Request) {
  if (process.env.SUPABASE_URL) return new NextResponse('Not available', { status: 404 });
  const u = new URL(req.url);
  const key = u.searchParams.get('key') ?? '', exp = u.searchParams.get('exp') ?? '', sig = u.searchParams.get('sig') ?? '';
  if (!key.startsWith('pending/') || key.includes('..') || !verifyLocalUpload(key, exp, sig)) return new NextResponse('Forbidden', { status: 403 });
  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length > MAX_BYTES) return new NextResponse('Too large', { status: 413 });
  try {
    await putFile(key, buf, req.headers.get('content-type') || 'application/octet-stream');
  } catch {
    return new NextResponse('Already uploaded', { status: 409 });
  }
  return NextResponse.json({ ok: true });
}
