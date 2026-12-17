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

/** The visitor's address as set by the hosting platform (Vercel overwrites x-forwarded-for). */
export async function clientAddress() {
  const h = await headers();
  return (h.get('x-real-ip') || h.get('x-forwarded-for') || 'local').split(',')[0].trim();
}

const lockedMessage = (until: Date) =>
  `Too many wrong attempts. Try again after ${until.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' })}.`;

/**
 * Checks the password against both shared passwords. Locks the address out after repeated failures.
 * Each attempt is counted in one atomic database statement before the password is checked,
 * so many guesses sent at the same moment are all counted.
 */
export async function login(password: string): Promise<{ ok: true; role: Role } | { ok: false; error: string }> {
  const key = await clientAddress();
  const [row] = await q<{ failures: number; locked_until: Date | null }>(
    `insert into login_attempts (key, failures, locked_until) values ($1, 1, null)
     on conflict (key) do update set
       failures = case when login_attempts.locked_until is not null and login_attempts.locked_until <= now() then 1 else login_attempts.failures + 1 end,
       locked_until = case when login_attempts.locked_until is not null and login_attempts.locked_until <= now() then null else login_attempts.locked_until end
     returning failures, locked_until`,
    [key],
  );
  if (row.locked_until && row.locked_until > new Date()) return { ok: false, error: lockedMessage(row.locked_until) };

  const lock = async () => {
    const [l] = await q<{ locked_until: Date }>(
      `update login_attempts set locked_until = coalesce(locked_until, now() + make_interval(mins => $2)) where key = $1 returning locked_until`,
      [key, LOCK_MINUTES],
    );
    return l?.locked_until ?? new Date(Date.now() + LOCK_MINUTES * 60_000);
  };
  // Over the limit already (for example a burst of parallel guesses): refuse without checking the password.
  if (row.failures > MAX_FAILURES) return { ok: false, error: lockedMessage(await lock()) };

  let role: Role | null = null;
  if (process.env.MANAGER_PASSWORD_HASH && (await bcrypt.compare(password, process.env.MANAGER_PASSWORD_HASH))) role = 'manager';
  else if (process.env.STAFF_PASSWORD_HASH && (await bcrypt.compare(password, process.env.STAFF_PASSWORD_HASH))) role = 'staff';

  if (!role) {
    if (row.failures >= MAX_FAILURES) { await lock(); return { ok: false, error: `Too many wrong attempts. Locked for ${LOCK_MINUTES} minutes.` }; }
    return { ok: false, error: 'Wrong password.' };
  }
  await q('delete from login_attempts where key = $1', [key]);
  const token = await new SignJWT({ role }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime(`${HOURS}h`).sign(secret());
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: HOURS * 3600 });
  return { ok: true, role };
}

export async function logout() {
  (await cookies()).delete(COOKIE);
}
