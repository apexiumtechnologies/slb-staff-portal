import { redirect } from 'next/navigation';
import Link from 'next/link';
import { q } from '../lib/db';
import { newToken, hashToken } from '../lib/tokens';
import { WORKER_SECTIONS } from '../lib/sections';

export const dynamic = 'force-dynamic';

const SELF_SERVICE = 'Self-service';

/** Opens a fresh form for one person. It closes after they submit, so they cannot see their information again. */
async function start(formData: FormData) {
  'use server';
  const section = String(formData.get('section') ?? '');
  if (!WORKER_SECTIONS.some((s) => s.id === section)) redirect('/');
  const token = newToken();
  await q(`insert into invites (token_hash, person_name, section, expires_at) values ($1, $2, $3, now() + interval '1 day')`,
    [hashToken(token), SELF_SERVICE, section]);
  redirect('/f/' + token);
}

export default function Home() {
  return (
    <main style={{ maxWidth: 760, paddingTop: 48 }}>
      <h1>Staff Documents Portal</h1>
      <p className="muted">Choose your module, follow the instructions, fill in all your information, attach your documents and submit.
        After you submit you cannot open your information again. To view it later, ask a manager.</p>
      {WORKER_SECTIONS.map((s) => (
        <form action={start} key={s.id} className="card">
          <input type="hidden" name="section" value={s.id} />
          <h2 style={{ marginTop: 0 }}>{s.title}</h2>
          {s.summary && <p className="muted">{s.summary}</p>}
          <button type="submit">Open {s.title}</button>
        </form>
      ))}
      <div className="card">
        <h2 style={{ marginTop: 0 }}>TIMESHEET</h2>
        <p className="muted">Managers only. Monthly invoices for manpower.</p>
        <Link href="/login"><button type="button" className="secondary">Managers sign in</button></Link>
      </div>
    </main>
  );
}
