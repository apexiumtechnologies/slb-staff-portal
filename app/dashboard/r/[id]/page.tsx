import { notFound, redirect } from 'next/navigation';
import Nav from '../../../Nav';
import { requireRole } from '../../../../lib/auth';
import { q, audit } from '../../../../lib/db';
import { deleteFiles } from '../../../../lib/storage';
import { getSection, applies, type Field } from '../../../../lib/sections';

export const dynamic = 'force-dynamic';

async function deleteRecord(formData: FormData) {
  'use server';
  const role = await requireRole('manager');
  const id = String(formData.get('id'));
  const files = await q<{ storage_key: string }>('select storage_key from files where submission_id = $1', [id]);
  await deleteFiles(files.map((f) => f.storage_key));
  await q('delete from submissions where id = $1', [id]);
  await audit(role, 'delete_record', id);
  redirect('/dashboard');
}

function show(v: unknown) {
  if (v === undefined || v === null || v === '') return '—';
  return String(v);
}

function Fields({ fields, data }: { fields: Field[]; data: Record<string, unknown> }) {
  return (
    <>
      {fields.map((f) => {
        if (f.kind === 'file') return null;
        if (f.kind === 'group') {
          const items = (Array.isArray(data[f.name]) ? data[f.name] : []) as Record<string, unknown>[];
          return items.map((it, i) => (
            <div key={f.name + i} style={{ gridColumn: '1 / -1' }}>
              <h3 style={{ fontSize: 15, margin: '10px 0 6px' }}>{f.label} {i + 1}</h3>
              <dl><Fields fields={f.fields} data={it} /></dl>
            </div>
          ));
        }
        return [<dt key={f.name + 't'}>{f.label}</dt>, <dd key={f.name + 'd'}>{show(data[f.name])}</dd>];
      })}
    </>
  );
}

export default async function Record({ params }: { params: Promise<{ id: string }> }) {
  const role = await requireRole('staff');
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [s] = await q<{ id: string; section: string; full_name: string; data: Record<string, unknown>; created_at: Date }>(
    'select * from submissions where id = $1', [id]);
  if (!s) notFound();
  const section = getSection(s.section)!;
  const files = await q<{ id: string; label: string; original_name: string; size: number }>(
    'select id, label, original_name, size from files where submission_id = $1 order by created_at', [id]);
  await audit(role, 'view_record', id);

  return (
    <>
      <Nav role={role} active="records" />
      <main id="main">
        <p><a href="/dashboard">← All records</a></p>
        <h1>{s.full_name}</h1>
        <p className="muted">{section.title} · submitted {s.created_at.toLocaleString('en-GB', { timeZone: 'Africa/Lagos' })}</p>
        <div className="card">
          <h2>Documents</h2>
          <table><tbody>
            {files.map((f) => (
              <tr key={f.id}><td>{f.label}</td><td><a href={`/api/files/${f.id}`}>{f.original_name}</a></td><td className="muted">{Math.ceil(f.size / 1024)} KB</td></tr>
            ))}
          </tbody></table>
        </div>
        {section.blocks.filter((b) => applies(b, section.categoryField ? String((s.data as Record<string, unknown>)[section.categoryField] ?? '') : '') && b.fields.some((f) => f.kind !== 'file')).map((b) => (
          <div className="card" key={b.title}>
            <h2>{b.title}</h2>
            <dl><Fields fields={b.fields} data={s.data} /></dl>
          </div>
        ))}
        {role === 'manager' && (
          <form action={deleteRecord} className="card">
            <input type="hidden" name="id" value={s.id} />
            <p className="muted">Managers can delete a record and all its files permanently, for example when someone leaves.</p>
            <button className="danger" type="submit">Delete this record</button>
          </form>
        )}
      </main>
    </>
  );
}
