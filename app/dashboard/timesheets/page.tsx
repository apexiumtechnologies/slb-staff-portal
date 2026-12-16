import Nav from '../../Nav';
import { requireRole } from '../../../lib/auth';
import { q, audit } from '../../../lib/db';
import { deleteFiles } from '../../../lib/storage';
import { redirect } from 'next/navigation';
import AddTimesheet from './AddTimesheet';

export const dynamic = 'force-dynamic';

async function remove(formData: FormData) {
  'use server';
  const role = await requireRole('manager');
  const id = String(formData.get('id'));
  const files = await q<{ storage_key: string }>('select storage_key from files where timesheet_id = $1', [id]);
  await deleteFiles(files.map((f) => f.storage_key));
  await q('delete from timesheets where id = $1', [id]);
  await audit(role, 'delete_timesheet', id);
  redirect('/dashboard/timesheets');
}

const monthName = (m: string) => new Date(m + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

export default async function Timesheets({ searchParams }: { searchParams: Promise<{ s?: string; m?: string }> }) {
  const role = await requireRole('manager');
  const { s = '', m = '' } = await searchParams;
  const params: unknown[] = [];
  let where = 'where 1=1';
  if (s.trim()) { params.push('%' + s.trim().toLowerCase() + '%'); where += ` and (lower(t.title) like $${params.length} or lower(coalesce(t.notes,'')) like $${params.length})`; }
  if (/^\d{4}-\d{2}$/.test(m)) { params.push(m); where += ` and t.month = $${params.length}`; }
  const rows = await q<{ id: string; month: string; title: string; notes: string | null; files: { id: string; original_name: string }[] }>(
    `select t.id, t.month, t.title, t.notes,
       coalesce(json_agg(json_build_object('id', f.id, 'original_name', f.original_name)) filter (where f.id is not null), '[]') as files
     from timesheets t left join files f on f.timesheet_id = t.id ${where}
     group by t.id order by t.month desc, t.created_at desc limit 300`, params);
  const byMonth = new Map<string, typeof rows>();
  for (const r of rows) byMonth.set(r.month, [...(byMonth.get(r.month) ?? []), r]);

  return (
    <>
      <Nav role={role} active="timesheets" />
      <main id="main">
        <h1>Timesheets</h1>
        <p className="muted">Monthly timesheets and manpower invoices. Only managers can see this page.</p>
        <AddTimesheet />
        <form className="card row" method="get">
          <div><label htmlFor="s">Search</label><input id="s" name="s" defaultValue={s} placeholder="Contractor, invoice or note" /></div>
          <div><label htmlFor="m">Month</label><input id="m" name="m" type="month" defaultValue={m} /></div>
          <div style={{ flex: '0 0 auto' }}><button type="submit">Search</button></div>
        </form>
        {rows.length === 0 && <div className="card"><p className="muted">No timesheets yet.</p></div>}
        {[...byMonth].map(([month, items]) => (
          <div className="card" key={month}>
            <h2>{monthName(month)}</h2>
            <table><tbody>
              {items.map((t) => (
                <tr key={t.id}>
                  <td><strong>{t.title}</strong>{t.notes && <div className="muted">{t.notes}</div>}</td>
                  <td>{t.files.map((f) => <div key={f.id}><a href={`/api/files/${f.id}`}>{f.original_name}</a></div>)}</td>
                  <td><form action={remove}><input type="hidden" name="id" value={t.id} /><button className="secondary" style={{ padding: '4px 10px' }}>Delete</button></form></td>
                </tr>
              ))}
            </tbody></table>
          </div>
        ))}
      </main>
    </>
  );
}
