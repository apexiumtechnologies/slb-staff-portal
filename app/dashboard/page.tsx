import Link from 'next/link';
import Nav from '../Nav';
import { requireRole } from '../../lib/auth';
import { q } from '../../lib/db';
import { WORKER_SECTIONS, getSection } from '../../lib/sections';

export const dynamic = 'force-dynamic';

export default async function Records({ searchParams }: { searchParams: Promise<{ name?: string; section?: string }> }) {
  const role = await requireRole('staff');
  const { name = '', section = '' } = await searchParams;
  const params: unknown[] = [];
  let where = 'where 1=1';
  if (name.trim()) { params.push('%' + name.trim().toLowerCase() + '%'); where += ` and lower(full_name) like $${params.length}`; }
  if (section) { params.push(section); where += ` and section = $${params.length}`; }
  const rows = await q<{ id: string; section: string; full_name: string; created_at: Date; files: number }>(
    `select s.id, s.section, s.full_name, s.created_at, (select count(*)::int from files f where f.submission_id = s.id) as files
     from submissions s ${where} order by s.created_at desc limit 200`, params);
  const [w] = await q<{ n: number }>(`select count(*)::int as n from invites where used_at is null and expires_at > now()`);

  return (
    <>
      <Nav role={role} />
      <main>
        <h1>Records</h1>
        <p className="muted">{w.n} form link{w.n === 1 ? '' : 's'} waiting to be filled. <Link href="/dashboard/links">Send a form link</Link></p>
        <form className="card row" method="get">
          <div><label htmlFor="name">Search by name</label><input id="name" name="name" defaultValue={name} placeholder="Type part of a name" /></div>
          <div><label htmlFor="section">Section</label>
            <select id="section" name="section" defaultValue={section}>
              <option value="">All sections</option>
              {WORKER_SECTIONS.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
          </div>
          <div style={{ flex: '0 0 auto' }}><button type="submit">Search</button></div>
        </form>
        <div className="card">
          {rows.length === 0 ? <p className="muted">No records found.</p> : (
            <table>
              <thead><tr><th>Name</th><th>Section</th><th>Submitted</th><th>Files</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td><Link href={`/dashboard/r/${r.id}`}>{r.full_name}</Link></td>
                    <td>{getSection(r.section)?.title ?? r.section}</td>
                    <td>{r.created_at.toLocaleDateString('en-GB', { timeZone: 'Africa/Lagos' })}</td>
                    <td>{r.files}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </>
  );
}
