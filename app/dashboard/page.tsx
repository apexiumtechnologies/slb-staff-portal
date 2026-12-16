import Link from 'next/link';
import Nav from '../Nav';
import { requireRole } from '../../lib/auth';
import { q } from '../../lib/db';
import { WORKER_SECTIONS, getSection } from '../../lib/sections';
import { SectionIcon, IconSearch, IconUsers, IconFolder, IconFile, IconArrow } from '../icons';

export const dynamic = 'force-dynamic';

const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '?';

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
  const counts = await q<{ section: string; n: number }>('select section, count(*)::int as n from submissions group by section');
  const count = (id: string) => counts.find((c) => c.section === id)?.n ?? 0;
  const total = counts.reduce((a, c) => a + c.n, 0);
  const qs = (sec: string) => { const p = new URLSearchParams(); if (name) p.set('name', name); if (sec) p.set('section', sec); const s = p.toString(); return '/dashboard' + (s ? '?' + s : ''); };

  return (
    <>
      <Nav role={role} active="records" />
      <main id="main">
        <div className="page-head">
          <div>
            <span className="eyebrow">Overview</span>
            <h1 style={{ marginTop: 6 }}>Records</h1>
            <p className="muted" style={{ margin: 0 }}>Every submission from the E-VISA, TWP and LDAP modules.</p>
          </div>
          <Link href="/" className="btn secondary" target="_blank">Open the modules page <IconArrow size={16} /></Link>
        </div>

        <div className="stats">
          <Link href={qs('')} className={`stat total ${section ? '' : 'active'}`}>
            <div className="top"><IconUsers size={20} /><span className="l">All</span></div>
            <div className="n">{total}</div><div className="l">Total records</div>
          </Link>
          {WORKER_SECTIONS.map((s) => (
            <Link key={s.id} href={qs(s.id)} className={`stat ${section === s.id ? 'active' : ''}`}>
              <div className="top"><SectionIcon id={s.id} size={20} /></div>
              <div className="n">{count(s.id)}</div><div className="l">{s.title}</div>
            </Link>
          ))}
        </div>

        <form className="card searchbar" method="get">
          <div className="field">
            <IconSearch size={18} />
            <input id="name" name="name" defaultValue={name} placeholder="Search by name" aria-label="Search by name" />
          </div>
          <select id="section" name="section" defaultValue={section} aria-label="Module">
            <option value="">All modules</option>
            {WORKER_SECTIONS.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
          <button type="submit"><IconSearch size={17} /> Search</button>
        </form>

        <div className="card tablecard">
          <div className="head">
            <b>{section ? getSection(section)?.title : 'All modules'}{name ? ` · “${name}”` : ''}</b>
            <span className="muted">{rows.length} shown</span>
          </div>
          {rows.length === 0 ? (
            <div className="empty">
              <div className="ic"><IconFolder size={28} /></div>
              <b style={{ color: 'var(--ink)' }}>No records yet</b>
              <div>Submissions appear here as soon as personnel complete a module.</div>
            </div>
          ) : (
            <table>
              <thead><tr><th scope="col">Name</th><th scope="col">Module</th><th scope="col">Submitted</th><th scope="col">Documents</th><th scope="col"></th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td><Link className="person" href={`/dashboard/r/${r.id}`}><span className="avatar">{initials(r.full_name)}</span>{r.full_name}</Link></td>
                    <td><span className="pill"><SectionIcon id={r.section} size={14} />{getSection(r.section)?.title ?? r.section}</span></td>
                    <td className="muted">{r.created_at.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' })}</td>
                    <td><span className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><IconFile size={16} />{r.files}</span></td>
                    <td style={{ textAlign: 'right' }}><Link href={`/dashboard/r/${r.id}`} className="btn secondary" style={{ padding: '7px 12px', fontSize: 13.5 }}>Open</Link></td>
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
