import { redirect } from 'next/navigation';
import Link from 'next/link';
import { login, currentRole } from '../../lib/auth';
import { audit } from '../../lib/db';
import { Waves } from '../brand';
import { IconLock, IconShield, IconFolder, IconCalendar } from '../icons';

async function doLogin(formData: FormData) {
  'use server';
  const r = await login(String(formData.get('password') ?? ''));
  if (!r.ok) redirect('/login?e=' + encodeURIComponent(r.error));
  await audit(r.role, 'login');
  redirect('/dashboard');
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  if (await currentRole()) redirect('/dashboard');
  const { e } = await searchParams;
  return (
    <div className="auth">
      <aside className="side">
        <img src="/slb-logo-white.png" alt="SLB" />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <h2>Personnel records, in one secure place.</h2>
          <p>Search submissions, download documents and keep monthly timesheets for every module.</p>
          <div style={{ display: 'grid', gap: 12, marginTop: 28 }}>
            <span className="chip" style={{ width: 'fit-content' }}><IconFolder size={16} /> E-VISA, TWP and LDAP records</span>
            <span className="chip" style={{ width: 'fit-content' }}><IconCalendar size={16} /> Monthly timesheets</span>
            <span className="chip" style={{ width: 'fit-content' }}><IconShield size={16} /> Private, encrypted storage</span>
          </div>
        </div>
        <span />
        <Waves className="waves" />
      </aside>
      <main className="form" id="main">
        <div className="box">
          <img className="logo-sm" src="/slb-logo.png" alt="SLB" />
          <div className="lockbadge"><IconLock size={26} /></div>
          <h1>Managers sign in</h1>
          <p className="muted">Enter the managers&apos; password. If you don&apos;t have it, ask a manager.</p>
          {e && <div className="alert err">{e}</div>}
          <form action={doLogin}>
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus placeholder="••••••••" />
            <button type="submit">Sign in</button>
          </form>
          <Link href="/" className="back">← Back to modules</Link>
        </div>
      </main>
    </div>
  );
}
