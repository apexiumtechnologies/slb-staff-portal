import Link from 'next/link';
import { logout, type Role } from '../lib/auth';
import { redirect } from 'next/navigation';
import { IconFolder, IconLink, IconCalendar, IconLogout } from './icons';

async function doLogout() {
  'use server';
  await logout();
  redirect('/login');
}

export default function Nav({ role, active }: { role: Role; active?: 'records' | 'links' | 'timesheets' }) {
  return (
    <header className="top">
      <div className="inner">
        <Link href="/dashboard" className="brandmark">
          <img src="/slb-logo.png" alt="SLB" />
          <span className="divider" />
          <span className="name">Staff Documents Portal<small>Managers</small></span>
        </Link>
        <nav>
          <Link href="/dashboard" className={active === 'records' ? 'active' : ''}><IconFolder size={18} /> Records</Link>
          <Link href="/dashboard/links" className={active === 'links' ? 'active' : ''}><IconLink size={18} /> Send a form link</Link>
          {role === 'manager' && <Link href="/dashboard/timesheets" className={active === 'timesheets' ? 'active' : ''}><IconCalendar size={18} /> Timesheet</Link>}
          <form action={doLogout} style={{ display: 'inline', marginLeft: 8 }}>
            <button className="secondary"><IconLogout size={17} /> Sign out</button>
          </form>
        </nav>
      </div>
    </header>
  );
}
