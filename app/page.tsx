import { redirect } from 'next/navigation';
import Link from 'next/link';
import { q } from '../lib/db';
import { newToken, hashToken } from '../lib/tokens';
import { WORKER_SECTIONS, allFields, type Section } from '../lib/sections';
import { SectionIcon, IconArrow, IconCheck, IconForm, IconUpload, IconShield, IconLock } from './icons';
import { Waves, HeroArt } from './brand';

export const dynamic = 'force-dynamic';

const SELF_SERVICE = 'Self-service';

/** Opens a fresh form for one person. It closes after they submit, so they cannot see their information again. */
async function start(formData: FormData) {
  'use server';
  const section = String(formData.get('section') ?? '');
  if (!WORKER_SECTIONS.some((s) => s.id === section)) redirect('/');
  const token = newToken();
  await q(`insert into invites (token_hash, person_name, section, expires_at) values ($1, $2, $3, now() + interval '1 day')`,
    [hashToken(token), SELF_SERVICE, section]);
  redirect('/f/' + token);
}

/** The documents a module asks for, shown on its card. */
function documents(s: Section) {
  return allFields(s).filter((f) => f.kind === 'file').map((f) => f.label.replace(/\s*\(.*\)$/, ''));
}

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="inner">
          <div className="bar">
            <img src="/slb-logo-white.png" alt="SLB" />
            <Link href="/login" className="btn ghost"><IconLock size={18} /> Managers sign in</Link>
          </div>
          <div className="grid2">
            <div>
              <span className="eyebrow">Personnel records</span>
              <h1>Staff Documents Portal</h1>
              <p className="lead">Submit your visa, work permit and access documents in one place. Choose your module below, follow the instructions and submit. Your information is stored privately and only managers can open it.</p>
              <div className="chips">
                <span className="chip"><IconShield size={16} /> Private storage</span>
                <span className="chip"><IconCheck size={16} /> No account needed</span>
                <span className="chip"><IconUpload size={16} /> PDF, JPG or PNG</span>
              </div>
            </div>
            <HeroArt />
          </div>
        </div>
        <Waves />
      </section>

      <div className="steps">
        <div className="wrap">
          <div className="step"><div className="num"><IconForm /></div><div><b>1. Choose your module</b><span>E-VISA, TWP FOR STA, TWP FOR CONSULTANTS or LDAP.</span></div></div>
          <div className="step"><div className="num"><IconUpload /></div><div><b>2. Fill in and attach</b><span>Complete every field marked * and upload each document.</span></div></div>
          <div className="step"><div className="num"><IconCheck /></div><div><b>3. Submit once</b><span>After you submit, the form closes. Ask a manager to view it.</span></div></div>
        </div>
      </div>

      <main id="main">
        <div className="section-head">
          <div>
            <span className="eyebrow">Modules</span>
            <h2 style={{ fontSize: 26, margin: '6px 0 0' }}>Select the module that applies to you</h2>
          </div>
          <p className="muted" style={{ margin: 0 }}>Have your documents ready before you start.</p>
        </div>

        <div className="modules">
          {WORKER_SECTIONS.map((s) => {
            const docs = documents(s);
            return (
              <form action={start} key={s.id} className="module">
                <input type="hidden" name="section" value={s.id} />
                <div className="icon"><SectionIcon id={s.id} size={26} /></div>
                <h2>{s.title}</h2>
                <p className="muted">{s.summary}</p>
                <ul>
                  {docs.slice(0, 4).map((d) => <li key={d}><IconCheck size={16} />{d}</li>)}
                  {docs.length > 4 && <li><IconCheck size={16} />and {docs.length - 4} more</li>}
                </ul>
                <div className="foot">
                  <span className="meta">{docs.length} document{docs.length === 1 ? '' : 's'}</span>
                  <button type="submit">Start <IconArrow size={18} /></button>
                </div>
              </form>
            );
          })}
        </div>

        <div className="modules" style={{ gridTemplateColumns: '1fr', marginTop: 18 }}>
          <div className="module managers">
            <div className="icon"><SectionIcon id="timesheet" size={26} /></div>
            <h2>TIMESHEET</h2>
            <p>Monthly timesheets and manpower invoices. Managers only.</p>
            <div className="foot">
              <span className="meta" style={{ color: 'rgba(255,255,255,.7)' }}>Password required</span>
              <Link href="/login" className="btn" style={{ background: '#fff', color: 'var(--brand-700)' }}><IconLock size={18} /> Managers sign in</Link>
            </div>
          </div>
        </div>

        <div className="trust">
          <div className="icon"><IconShield size={26} /></div>
          <div>
            <b>Your information is protected</b>
            <div className="muted">Documents go straight to private, encrypted storage. Once you submit, you cannot open the form again. Only managers can view or download records.</div>
          </div>
        </div>
      </main>
      <footer className="site-foot">Staff Documents Portal · Built and maintained by Apexium Technologies</footer>
    </>
  );
}
