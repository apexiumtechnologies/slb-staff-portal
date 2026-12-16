import { NextResponse } from 'next/server';
import { currentRole } from '../../../lib/auth';
import { pool } from '../../../lib/db';
import { inspectFile } from '../../../lib/storage';
import { MAX_BYTES, sniffTimesheet, safeName } from '../../../lib/files';

export async function POST(req: Request) {
  if ((await currentRole()) !== 'manager') return NextResponse.json({ error: 'Managers only.' }, { status: 403 });
  const b = await req.json().catch(() => null);
  const month = String(b?.month ?? '');
  const title = String(b?.title ?? '').trim().slice(0, 200);
  const notes = String(b?.notes ?? '').trim().slice(0, 2000);
  const files = (Array.isArray(b?.files) ? b.files : []).slice(0, 30) as { key: string; name: string }[];
  if (!/^\d{4}-\d{2}$/.test(month) || !title || !files.length) return NextResponse.json({ error: 'Choose a month, give a title and attach at least one file.' }, { status: 400 });
  const client = await pool.connect();
  try {
    await client.query('begin');
    const { rows } = await client.query('insert into timesheets (month, title, notes) values ($1,$2,$3) returning id', [month, title, notes || null]);
    for (const f of files) {
      if (typeof f.key !== 'string' || !f.key.startsWith('pending/timesheets/') || f.key.includes('..')) throw new Error('bad key');
      const info = await inspectFile(f.key);
      if (!info || info.size > MAX_BYTES) throw new Error('missing');
      const mime = sniffTimesheet(info.head);
      if (!mime) throw new Error('type');
      await client.query('insert into files (timesheet_id, field, label, original_name, mime, size, storage_key) values ($1,$2,$3,$4,$5,$6,$7)',
        [rows[0].id, 'timesheet', title, safeName(f.name), mime, info.size, f.key]);
    }
    await client.query("insert into audit_log (role, action, target) values ('manager', 'add_timesheet', $1)", [rows[0].id]);
    await client.query('commit');
    return NextResponse.json({ ok: true });
  } catch {
    await client.query('rollback');
    return NextResponse.json({ error: 'A file could not be saved. Check it is a PDF, Excel, JPG or PNG under 10 MB and try again.' }, { status: 400 });
  } finally {
    client.release();
  }
}
