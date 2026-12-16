import { q } from '../../../lib/db';
import { hashToken } from '../../../lib/tokens';
import { getSection } from '../../../lib/sections';
import { availableAgreements } from '../../../lib/agreements';
import FormClient from './FormClient';
import { PublicBar } from '../../brand';
import { SectionIcon, IconFile } from '../../icons';

export const dynamic = 'force-dynamic';

function Closed({ title, text }: { title: string; text: string }) {
  return (
    <>
      <PublicBar />
      <main id="main" style={{ maxWidth: 560, paddingTop: 64 }}>
        <div className="card done"><div className="ic"><IconFile size={30} /></div><h1>{title}</h1><p className="muted">{text}</p><a href="/" className="btn secondary" style={{ marginTop: 8 }}>Back to modules</a></div>
      </main>
    </>
  );
}

export default async function FormPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [inv] = await q<{ person_name: string; section: string; used_at: Date | null; expires_at: Date }>(
    'select person_name, section, used_at, expires_at from invites where token_hash = $1', [hashToken(token)]);
  if (!inv) return <Closed title="Form not found" text="This form is not valid. Go back to the home page and open your module again." />;
  if (inv.used_at) return <Closed title="Submitted" text="Your information has been received and saved. You cannot open it again. If you need to see it or change something, ask a manager." />;
  if (inv.expires_at < new Date()) return <Closed title="Form expired" text="This form was open too long without being submitted. Go back to the home page and open your module again." />;
  const section = getSection(inv.section)!;
  const agreements = availableAgreements(section).map((a) => ({ ...a, href: `/api/agreement/${token}/${a.file}` }));
  return (
    <>
    <PublicBar />
    <main id="main" style={{ maxWidth: 1080 }}>
      <div className="formhead">
        <div className="icon"><SectionIcon id={section.id} size={28} /></div>
        <div><span className="eyebrow">Module</span><h1 style={{ margin: '2px 0 0' }}>{section.title}</h1></div>
      </div>
      <p className="muted">{inv.person_name === 'Self-service' ? '' : `For ${inv.person_name}. `}Fill in every part marked <span className="req">*</span>, attach your documents and press Submit once at the end. You can only submit once, so check everything first.</p>
      <FormClient token={token} sectionId={section.id} agreements={agreements} />
    </main>
    </>
  );
}
