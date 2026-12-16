import 'server-only';
import { Pool } from 'pg';

// Vercel's Supabase integration provides POSTGRES_URL; DATABASE_URL still wins if set.
const raw = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
// Drop sslmode from the URL so the ssl option below applies (Supabase's pooler certificate).
const connectionString = raw.replace(/([?&])sslmode=[^&]*&?/, '$1').replace(/[?&]$/, '');

const g = globalThis as unknown as { __pool?: Pool };
export const pool =
  g.__pool ??
  new Pool({
    connectionString,
    ssl: connectionString.includes('localhost') ? undefined : { rejectUnauthorized: false },
    max: 5,
  });
if (process.env.NODE_ENV !== 'production') g.__pool = pool;

export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const r = await pool.query(text, params);
  return r.rows as T[];
}

export async function audit(role: string, action: string, target?: string) {
  await q('insert into audit_log (role, action, target) values ($1, $2, $3)', [role, action, target ?? null]);
}
