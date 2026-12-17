import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { currentRole } from '../../../../lib/auth';
import { createUploadUrl } from '../../../../lib/storage';
import { MAX_BYTES } from '../../../../lib/files';

const TYPES: Record<string, string> = {
  'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
};

export async function POST(req: Request) {
  if ((await currentRole()) !== 'manager') return NextResponse.json({ error: 'Managers only.' }, { status: 403 });
  const { type, size } = await req.json().catch(() => ({}));
  if (!TYPES[type]) return NextResponse.json({ error: 'Only PDF, Excel (.xlsx), JPG or PNG files are accepted.' }, { status: 400 });
  if (typeof size !== 'number' || size <= 0 || size > MAX_BYTES) return NextResponse.json({ error: 'Each file must be 10 MB or smaller.' }, { status: 400 });
  const key = `pending/timesheets/${crypto.randomUUID()}.${TYPES[type]}`;
  try {
    return NextResponse.json({ key, url: await createUploadUrl(key) });
  } catch (e) {
    console.error('timesheet upload-url', e instanceof Error ? e.message : e);
    return NextResponse.json({ error: 'The upload service is not responding. Please try again in a few minutes.' }, { status: 503 });
  }
}
