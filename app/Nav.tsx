import Link from 'next/link';
import { logout, type Role } from '../lib/auth';
import { redirect } from 'next/navigation';

async function doLogout() {
  'use server';
  await logout();
  redirect('/login');
}

export default function Nav({ role }: { role: Role }) {
  return (
    <header className="top">
      <span className="brand">Staff Documents Portal</span>
      <nav>
        <Link href="/dashboard">Records</Link>
        <Link href="/dashboard/links">Send a form link</Link>
        {role === 'manager' && <Link href="/dashboard/timesheets">Timesheets</Link>}
        <form action={doLogout} style={{ display: 'inline' }}>
          <button className="secondary" style={{ marginLeft: 16, padding: '6px 12px' }}>Sign out</button>
        </form>
      </nav>
    </header>
  );
}
