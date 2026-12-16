import { redirect } from 'next/navigation';
import { login, currentRole } from '../../lib/auth';
import { audit } from '../../lib/db';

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
    <main style={{ maxWidth: 420, paddingTop: 80 }}>
      <div className="card">
        <h1>Staff Documents Portal</h1>
        <p className="muted">Managers only. Ask a manager for the password.</p>
        {e && <div className="alert err">{e}</div>}
        <form action={doLogin}>
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus />
          <div style={{ marginTop: 16 }}><button type="submit">Sign in</button></div>
        </form>
      </div>
    </main>
  );
}
