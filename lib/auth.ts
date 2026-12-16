import 'server-only';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { q } from './db';

export type Role = 'staff' | 'manager';
const COOKIE = 'portal_session';
const HOURS = 8;
const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET is missing or too short');
  return new TextEncoder().encode(s);
}

export async function currentRole(): Promise<Role | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload.role === 'manager' || payload.role === 'staff' ? payload.role : null;
  } catch {
    return null;
  }
}

/** Use at the top of every protected page or action. Managers can do everything staff can. */
export async function requireRole(min: Role): Promise<Role> {
  const role = await currentRole();
  if (!role) redirect('/login');
  if (min === 'manager' && role !== 'manager') redirect('/dashboard');
  return role;
}

async function clientKey() {
  const h = await headers();
  return (h.get('x-forwarded-for') || h.get('x-real-ip') || 'local').split(',')[0].trim();
}

/** Checks the password against both shared passwords. Locks the address out after repeated failures. */
export async function login(password: string): Promise<{ ok: true; role: Role } | { ok: false; error: string }> {
  const key = await clientKey();
  const [row] = await q<{ failures: number; locked_until: Date | null }>('select failures, locked_until from login_attempts where key = $1', [key]);
  if (row?.locked_until && row.locked_until > new Date()) {
    return { ok: false, error: `Too many wrong attempts. Try again after ${row.locked_until.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' })}.` };
  }
  let role: Role | null = null;
  if (process.env.MANAGER_PASSWORD_HASH && (await bcrypt.compare(password, process.env.MANAGER_PASSWORD_HASH))) role = 'manager';
  else if (process.env.STAFF_PASSWORD_HASH && (await bcrypt.compare(password, process.env.STAFF_PASSWORD_HASH))) role = 'staff';

  if (!role) {
    const failures = (row?.failures ?? 0) + 1;
    const locked = failures >= MAX_FAILURES ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null;
    await q(
      `insert into login_attempts (key, failures, locked_until) values ($1, $2, $3)
       on conflict (key) do update set failures = $2, locked_until = $3`,
      [key, locked ? 0 : failures, locked],
    );
    return { ok: false, error: locked ? `Too many wrong attempts. Locked for ${LOCK_MINUTES} minutes.` : 'Wrong password.' };
  }
  await q('delete from login_attempts where key = $1', [key]);
  const token = await new SignJWT({ role }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime(`${HOURS}h`).sign(secret());
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: HOURS * 3600 });
  return { ok: true, role };
}

export async function logout() {
  (await cookies()).delete(COOKIE);
}
