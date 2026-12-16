import { NextResponse } from 'next/server';
import fs from 'node:fs/promises';
import path from 'node:path';
import { q } from '../../../../../lib/db';
import { hashToken } from '../../../../../lib/tokens';
import { getSection } from '../../../../../lib/sections';
import { AGREEMENTS_DIR, availableAgreements } from '../../../../../lib/agreements';

// The blank agreements are the client's private documents, so they are only served to someone holding a live form link.
export async function GET(_req: Request, { params }: { params: Promise<{ token: string; file: string }> }) {
  const { token, file } = await params;
  const [inv] = await q<{ section: string }>(
    'select section from invites where token_hash = $1 and used_at is null and expires_at > now()', [hashToken(token)]);
  const section = inv && getSection(inv.section);
  const a = section && availableAgreements(section).find((x) => x.file === file);
  if (!a) return new NextResponse('Not found', { status: 404 });
  const data = await fs.readFile(path.join(AGREEMENTS_DIR, a.file));
  return new NextResponse(new Uint8Array(data), {
    headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${a.file}"`, 'Cache-Control': 'private, no-store' },
  });
}
