import Nav from '../../Nav';
import { requireRole } from '../../../lib/auth';
import { q, audit } from '../../../lib/db';
import { newToken, hashToken } from '../../../lib/tokens';
import { WORKER_SECTIONS, getSection } from '../../../lib/sections';
import { redirect } from 'next/navigation';
import CopyLink from './CopyLink';

export const dynamic = 'force-dynamic';

async function createLink(formData: FormData) {
  'use server';
  const role = await requireRole('staff');
  const person = String(formData.get('person') ?? '').trim().slice(0, 120);
  const section = String(formData.get('section') ?? '');
  const days = Math.min(Math.max(Number(formData.get('days') ?? 14) || 14, 1), 60);
  if (!person || !WORKER_SECTIONS.some((s) => s.id === section)) redirect('/dashboard/links?e=1');
  const token = newToken();
  await q(`insert into invites (token_hash, person_name, section, expires_at) values ($1, $2, $3, now() + ($4 || ' days')::interval)`,
    [hashToken(token), person, section, String(days)]);
  await audit(role, 'create_link', `${section}: ${person}`);
  redirect('/dashboard/links?t=' + token + '&p=' + encodeURIComponent(person));
}

async function cancelLink(formData: FormData) {
  'use server';
  const role = await requireRole('staff');
  const id = String(formData.get('id'));
  await q('delete from invites where id = $1 and used_at is null', [id]);
  await audit(role, 'cancel_link', id);
  redirect('/dashboard/links');
}

export default async function Links({ searchParams }: { searchParams: Promise<{ t?: string; p?: string; e?: string }> }) {
  const role = await requireRole('staff');
  const { t, p, e } = await searchParams;
  const base = (process.env.APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')).replace(/\/$/, '');
  const invites = await q<{ id: string; person_name: string; section: string; created_at: Date; expires_at: Date; used_at: Date | null; submission_id: string | null }>(
    'select id, person_name, section, created_at, expires_at, used_at, submission_id from invites where person_name <> $1 order by created_at desc limit 100', ['Self-service']);
  return (
    <>
      <Nav role={role} active="links" />
      <main id="main">
        <h1>Send a form link</h1>
        <p className="muted">Each link is for one person and works once. After they submit, the link closes and they cannot open their form again.</p>
        {t && (
          <div className="card">
            <h2>Link for {p}</h2>
            <p className="muted">Copy it now and send it to them. For security it will not be shown again.</p>
            <CopyLink url={`${base}/f/${t}`} person={p ?? ''} />
          </div>
        )}
        {e && <div className="alert err">Enter the person&apos;s name and choose a section.</div>}
        <form action={createLink} className="card">
          <div className="grid">
            <div><label htmlFor="person">Person&apos;s full name</label><input id="person" name="person" required maxLength={120} /></div>
            <div><label htmlFor="section">Section</label>
              <select id="section" name="section" required>
                {WORKER_SECTIONS.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
              </select>
            </div>
            <div><label htmlFor="days">Link expires after (days)</label><input id="days" name="days" type="number" min={1} max={60} defaultValue={14} /></div>
          </div>
          <div style={{ marginTop: 16 }}><button type="submit">Create link</button></div>
        </form>
        <div className="card">
          <h2>Recent links</h2>
          <table>
            <thead><tr><th scope="col">Person</th><th scope="col">Section</th><th scope="col">Status</th><th scope="col"></th></tr></thead>
            <tbody>
              {invites.map((i) => {
                const expired = !i.used_at && i.expires_at < new Date();
                return (
                  <tr key={i.id}>
                    <td>{i.person_name}</td>
                    <td>{getSection(i.section)?.title}</td>
                    <td>{i.used_at ? <a href={`/dashboard/r/${i.submission_id}`}><span className="pill ok">Submitted</span></a>
                      : expired ? <span className="pill">Expired</span> : <span className="pill wait">Waiting</span>}</td>
                    <td>{!i.used_at && <form action={cancelLink}><input type="hidden" name="id" value={i.id} /><button className="secondary" style={{ padding: '4px 10px' }}>Cancel</button></form>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
