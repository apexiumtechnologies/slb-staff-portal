import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { q } from '../../../../lib/db';
import { hashToken } from '../../../../lib/tokens';
import { createUploadUrl } from '../../../../lib/storage';
import { ALLOWED, MAX_BYTES, XLSX } from '../../../../lib/files';

// Gives a worker holding a live form link a one-off address to upload a single file to.
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [inv] = await q<{ id: string }>(
    'select id from invites where token_hash = $1 and used_at is null and expires_at > now()', [hashToken(token)]);
  if (!inv) return NextResponse.json({ error: 'This link is no longer valid.' }, { status: 410 });
  const { type, size } = await req.json().catch(() => ({}));
  // PDF, JPG and PNG for documents; Excel only for completed forms (checked per field on submit).
  if (!ALLOWED.has(type) && type !== XLSX) return NextResponse.json({ error: 'Only PDF, JPG, PNG or Excel (.xlsx) files are accepted.' }, { status: 400 });
  if (typeof size !== 'number' || size <= 0 || size > MAX_BYTES) return NextResponse.json({ error: 'Each file must be 10 MB or smaller.' }, { status: 400 });
  const [{ n }] = await q<{ n: number }>("select count(*)::int as n from audit_log where action = 'upload_url' and target = $1", [inv.id]);
  if (n > 60) return NextResponse.json({ error: 'Too many uploads for this link.' }, { status: 429 });
  await q("insert into audit_log (role, action, target) values ('worker', 'upload_url', $1)", [inv.id]);
  const key = `pending/${inv.id}/${crypto.randomUUID()}.${ALLOWED.get(type) ?? 'xlsx'}`;
  try {
    return NextResponse.json({ key, url: await createUploadUrl(key) });
  } catch (e) {
    console.error('upload-url', e instanceof Error ? e.message : e);
    return NextResponse.json({ error: 'The upload service is not responding. Please try again in a few minutes.' }, { status: 503 });
  }
}
