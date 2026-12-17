import 'server-only';
import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs/promises';
import path from 'node:path';

// Files go to a private Supabase Storage bucket in production (encrypted at rest, never public).
// Without Supabase settings, files are kept on disk in ./data/uploads for local development.
const useSupabase = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const bucket = process.env.SUPABASE_BUCKET || 'portal-files';
const localRoot = path.join(process.cwd(), 'data', 'uploads');

/** The on-disk path for a storage key. Refuses any key that would leave the upload folder. */
function localPath(key: string) {
  const p = path.resolve(localRoot, key);
  if (!p.startsWith(localRoot + path.sep)) throw new Error('Invalid storage key');
  return p;
}

function sb() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
}

let bucketReady: Promise<void> | null = null;
/** Makes sure the private bucket exists, creating it with the portal's limits if it is missing. */
export function ensureBucket(): Promise<void> {
  if (!useSupabase) return Promise.resolve();
  bucketReady ??= (async () => {
    const client = sb();
    const { data, error } = await client.storage.getBucket(bucket);
    if (data && !error) {
      if (data.public) throw new Error(`Storage bucket "${bucket}" is public. Make it private in Supabase.`);
      return;
    }
    const created = await client.storage.createBucket(bucket, {
      public: false,
      fileSizeLimit: 10 * 1024 * 1024,
      allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
    });
    if (created.error && !/already exists/i.test(created.error.message)) {
      throw new Error(`Storage bucket "${bucket}" is not available: ${created.error.message}`);
    }
    console.log(`Created private storage bucket "${bucket}".`);
  })().catch((e) => { bucketReady = null; throw e; });
  return bucketReady;
}

export async function putFile(key: string, data: Buffer, mime: string) {
  if (useSupabase) {
    const { error } = await sb().storage.from(bucket).upload(key, data, { contentType: mime, upsert: false });
    if (error) throw new Error('Upload failed: ' + error.message);
    return;
  }
  const p = localPath(key);
  await fs.mkdir(path.dirname(p), { recursive: true });
  // 'wx': never overwrite, so a file cannot be replaced after it has been checked (matches upsert: false above).
  await fs.writeFile(p, data, { flag: 'wx' });
}

export async function getFile(key: string): Promise<Buffer> {
  if (useSupabase) {
    const { data, error } = await sb().storage.from(bucket).download(key);
    if (error || !data) throw new Error('Download failed');
    return Buffer.from(await data.arrayBuffer());
  }
  return fs.readFile(localPath(key));
}

export async function deleteFiles(keys: string[]) {
  if (!keys.length) return;
  if (useSupabase) { await sb().storage.from(bucket).remove(keys); return; }
  await Promise.all(keys.map((k) => fs.rm(localPath(k), { force: true })));
}

import crypto from 'node:crypto';
function signingKey() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET is missing or too short');
  return s;
}
const sign = (s: string) => crypto.createHmac('sha256', signingKey()).update(s).digest('hex');

/**
 * A short-lived address the browser can upload one file to directly.
 * Production: a Supabase signed upload URL (files never pass through the app server, so there is no request size limit).
 * Development: a signed address on this app.
 */
export async function createUploadUrl(key: string): Promise<string> {
  if (useSupabase) {
    await ensureBucket();
    const { data, error } = await sb().storage.from(bucket).createSignedUploadUrl(key);
    if (error || !data) {
      console.error('createSignedUploadUrl failed', { bucket, message: error?.message });
      throw new Error('Could not prepare upload: ' + (error?.message ?? 'no data'));
    }
    return data.signedUrl;
  }
  const exp = Date.now() + 15 * 60_000;
  return `/api/local-upload?key=${encodeURIComponent(key)}&exp=${exp}&sig=${sign(key + exp)}`;
}

export function verifyLocalUpload(key: string, exp: string, sig: string) {
  const expected = Buffer.from(sign(key + exp));
  const given = Buffer.from(String(sig));
  return Number(exp) > Date.now() && given.length === expected.length && crypto.timingSafeEqual(expected, given);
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
