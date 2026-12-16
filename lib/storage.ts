import 'server-only';
import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs/promises';
import path from 'node:path';

// Files go to a private Supabase Storage bucket in production (encrypted at rest, never public).
// Without Supabase settings, files are kept on disk in ./data/uploads for local development.
const useSupabase = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const bucket = process.env.SUPABASE_BUCKET || 'portal-files';
const localRoot = path.join(process.cwd(), 'data', 'uploads');

function sb() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
}

export async function putFile(key: string, data: Buffer, mime: string) {
  if (useSupabase) {
    const { error } = await sb().storage.from(bucket).upload(key, data, { contentType: mime, upsert: false });
    if (error) throw new Error('Upload failed: ' + error.message);
    return;
  }
  const p = path.join(localRoot, key);
  await fs.mkdir(path.dirname(p), { recursive: true });
  await fs.writeFile(p, data);
}

export async function getFile(key: string): Promise<Buffer> {
  if (useSupabase) {
    const { data, error } = await sb().storage.from(bucket).download(key);
    if (error || !data) throw new Error('Download failed');
    return Buffer.from(await data.arrayBuffer());
  }
  return fs.readFile(path.join(localRoot, key));
}

export async function deleteFiles(keys: string[]) {
  if (!keys.length) return;
  if (useSupabase) { await sb().storage.from(bucket).remove(keys); return; }
  await Promise.all(keys.map((k) => fs.rm(path.join(localRoot, k), { force: true })));
}

import crypto from 'node:crypto';
const sign = (s: string) => crypto.createHmac('sha256', process.env.SESSION_SECRET || 'dev').update(s).digest('hex');

/**
 * A short-lived address the browser can upload one file to directly.
 * Production: a Supabase signed upload URL (files never pass through the app server, so there is no request size limit).
 * Development: a signed address on this app.
 */
export async function createUploadUrl(key: string): Promise<string> {
  if (useSupabase) {
    const { data, error } = await sb().storage.from(bucket).createSignedUploadUrl(key);
    if (error || !data) throw new Error('Could not prepare upload');
    return data.signedUrl;
  }
  const exp = Date.now() + 15 * 60_000;
  return `/api/local-upload?key=${encodeURIComponent(key)}&exp=${exp}&sig=${sign(key + exp)}`;
}

export function verifyLocalUpload(key: string, exp: string, sig: string) {
  return Number(exp) > Date.now() && crypto.timingSafeEqual(Buffer.from(sign(key + exp)), Buffer.from(sig.padEnd(64).slice(0, 64)));
}

/** Size and first bytes of a stored file, to check it after a direct upload. */
export async function inspectFile(key: string): Promise<{ size: number; head: Buffer } | null> {
  try {
    const buf = await getFile(key);
    return { size: buf.length, head: buf.subarray(0, 16) };
  } catch {
    return null;
  }
}
