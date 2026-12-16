import { NextResponse } from 'next/server';
import { currentRole } from '../../../../lib/auth';
import { q, audit } from '../../../../lib/db';
import { getFile } from '../../../../lib/storage';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const role = await currentRole();
  if (!role) return new NextResponse('Not signed in', { status: 401 });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new NextResponse('Not found', { status: 404 });
  const [f] = await q<{ storage_key: string; mime: string; original_name: string; timesheet_id: string | null }>(
    'select storage_key, mime, original_name, timesheet_id from files where id = $1', [id]);
  if (!f) return new NextResponse('Not found', { status: 404 });
  if (f.timesheet_id && role !== 'manager') return new NextResponse('Managers only', { status: 403 });
  const data = await getFile(f.storage_key);
  await audit(role, 'download', id);
  return new NextResponse(new Uint8Array(data), {
    headers: {
      'Content-Type': f.mime,
      'Content-Disposition': `attachment; filename="${f.original_name.replace(/"/g, '')}"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
