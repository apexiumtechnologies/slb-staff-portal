import { q } from '../../../lib/db';
import { hashToken } from '../../../lib/tokens';
import { getSection } from '../../../lib/sections';
import { availableAgreements } from '../../../lib/agreements';
import FormClient from './FormClient';

export const dynamic = 'force-dynamic';

function Closed({ title, text }: { title: string; text: string }) {
  return (
    <main style={{ maxWidth: 560, paddingTop: 80 }}>
      <div className="card"><h1>{title}</h1><p className="muted">{text}</p></div>
    </main>
  );
}

export default async function FormPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [inv] = await q<{ person_name: string; section: string; used_at: Date | null; expires_at: Date }>(
    'select person_name, section, used_at, expires_at from invites where token_hash = $1', [hashToken(token)]);
  if (!inv) return <Closed title="Link not found" text="This link is not valid. Please ask the person who sent it for a new one." />;
  if (inv.used_at) return <Closed title="Already submitted" text="Your information has been received, so this link is now closed. Contact the person who sent it if something needs to change." />;
  if (inv.expires_at < new Date()) return <Closed title="Link expired" text="This link has expired. Please ask the person who sent it for a new one." />;
  const section = getSection(inv.section)!;
  const agreements = availableAgreements(section).map((a) => ({ ...a, href: `/api/agreement/${token}/${a.file}` }));
  return (
    <main style={{ maxWidth: 760 }}>
      <h1>{section.title}</h1>
      <p className="muted">For {inv.person_name}. Fill in every part marked <span className="req">*</span>, attach your documents and press Submit once at the end. You can only submit once, so check everything first.</p>
      <FormClient token={token} sectionId={section.id} agreements={agreements} />
    </main>
  );
}
