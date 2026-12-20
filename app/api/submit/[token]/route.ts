import { NextResponse } from 'next/server';
import { pool } from '../../../../lib/db';
import { hashToken } from '../../../../lib/tokens';
import { getSection, nameFrom, type Field, applies } from '../../../../lib/sections';
import { availableAgreements } from '../../../../lib/agreements';
import { inspectFile } from '../../../../lib/storage';
import { MAX_BYTES, sniff, sniffExcel, safeName } from '../../../../lib/files';

export const runtime = 'nodejs';
export const maxDuration = 60;

type Body = { fields?: Record<string, string>; files?: { field: string; key: string; name: string }[] };
const err = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const body = (await req.json().catch(() => null)) as Body | null;
  if (!body) return err('Invalid request.');
  const fields = body.fields ?? {};
  const files = Array.isArray(body.files) ? body.files.slice(0, 60) : [];

  const client = await pool.connect();
  const fail = async (msg: string, status = 400) => { await client.query('rollback'); return err(msg, status); };
  try {
    await client.query('begin');
    // Lock the link so a double click or a second tab cannot submit twice.
    const { rows } = await client.query('select id, section, used_at, expires_at from invites where token_hash = $1 for update', [hashToken(token)]);
    const inv = rows[0];
    if (!inv) return await fail('This link is not valid.', 404);
    if (inv.used_at) return await fail('This form has already been submitted.', 409);
    if (new Date(inv.expires_at) < new Date()) return await fail('This link has expired.', 410);
    const section = getSection(inv.section)!;

    const data: Record<string, unknown> = {};
    const missing: string[] = [];
    const read = (f: Field, key: string) => {
      const v = fields[key];
      return typeof v === 'string' ? v.trim().slice(0, f.kind === 'textarea' ? 4000 : 300) : '';
    };
    const fileDefs: { name: string; label: string; required: boolean; excel?: boolean }[] = [];
    const category = section.categoryField && typeof fields[section.categoryField] === 'string' ? (fields[section.categoryField] as string).trim() : '';
    for (const b of section.blocks.filter((x) => applies(x, category))) for (const f of b.fields) {
      if (f.kind === 'file') { fileDefs.push({ name: f.name, label: f.label, required: !!f.required }); continue; }
      if (f.kind === 'group') {
        const items: Record<string, string>[] = [];
        for (let i = 0; i < f.count; i++) {
          const it: Record<string, string> = {};
          for (const g of f.fields) it[g.name] = read(g, `${f.name}.${i}.${g.name}`);
          if (Object.values(it).some(Boolean)) items.push(it);
        }
        data[f.name] = items;
        continue;
      }
      const v = read(f, f.name);
      if (f.required && !v) missing.push(f.label);
      else if (v && f.kind === 'select' && !f.options.includes(v)) missing.push(f.label);
      else if (v && f.kind === 'yesno' && !['Yes', 'No'].includes(v)) missing.push(f.label);
      if (v) data[f.name] = v;
    }
    for (const a of availableAgreements(section).filter((x) => applies(x, category))) fileDefs.push({ name: a.field, label: a.uploadLabel, required: true, excel: a.excel });

    // Check every uploaded file: it must belong to this link, exist, be under 10 MB and really be a PDF, JPG or PNG.
    const checked: { def: (typeof fileDefs)[number]; key: string; name: string; size: number; mime: string }[] = [];
    for (const def of fileDefs) {
      const mine = files.filter((x) => x.field === def.name);
      if (def.required && mine.length === 0) { missing.push(def.label); continue; }
      for (const x of mine) {
        if (typeof x.key !== 'string' || !x.key.startsWith(`pending/${inv.id}/`) || x.key.includes('..')) return await fail('A file could not be verified. Please upload it again.');
        const info = await inspectFile(x.key);
        if (!info) return await fail(`"${x.name}" did not finish uploading. Please attach it again.`);
        if (info.size > MAX_BYTES) return await fail(`"${x.name}" is larger than 10 MB.`);
        const mime = def.excel ? sniffExcel(info.head) : sniff(info.head);
        if (!mime) return await fail(def.excel ? `"${x.name}" must be the completed Excel (.xlsx) form.` : `"${x.name}" must be a PDF, JPG or PNG file.`);
        checked.push({ def, key: x.key, name: safeName(String(x.name ?? 'file')), size: info.size, mime });
      }
    }
    if (missing.length) return await fail('Please complete: ' + [...new Set(missing)].slice(0, 8).join(', ') + (missing.length > 8 ? ' and others' : '') + '.');

    const { rows: srows } = await client.query(
      'insert into submissions (section, full_name, data) values ($1, $2, $3) returning id', [section.id, nameFrom(section, data) || 'Unnamed', data]);
    const sid = srows[0].id as string;
    for (const c of checked) {
      await client.query(
        'insert into files (submission_id, field, label, original_name, mime, size, storage_key) values ($1,$2,$3,$4,$5,$6,$7)',
        [sid, c.def.name, c.def.label, c.name, c.mime, c.size, c.key]);
    }
    await client.query('update invites set used_at = now(), submission_id = $2 where id = $1', [inv.id, sid]);
    await client.query("insert into audit_log (role, action, target) values ('worker', 'submit', $1)", [sid]);
    await client.query('commit');
    return NextResponse.json({ ok: true });
  } catch (e) {
    await client.query('rollback').catch(() => {});
    console.error(e);
    return err('Something went wrong while saving. Please try again.', 500);
  } finally {
    client.release();
  }
}
