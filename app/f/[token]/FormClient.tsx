'use client';
import { useState } from 'react';
import { getSection, type Field } from '../../../lib/sections';

const ACCEPT = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';

function Input({ f, prefix = '' }: { f: Field; prefix?: string }) {
  const name = prefix + f.name;
  const req = 'required' in f && f.required;
  const lab = (
    <label htmlFor={name}>
      {f.label} {req && <span className="req">*</span>}
      {f.hint && <div className="hint">{f.hint}</div>}
    </label>
  );
  switch (f.kind) {
    case 'textarea': return <div style={{ gridColumn: '1 / -1' }}>{lab}<textarea id={name} name={name} required={req} maxLength={4000} /></div>;
    case 'select': return <div>{lab}<select id={name} name={name} required={req} defaultValue=""><option value="" disabled>Choose…</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select></div>;
    case 'yesno': return <div>{lab}<select id={name} name={name} required={req} defaultValue=""><option value="" disabled>Choose…</option><option>Yes</option><option>No</option></select></div>;
    case 'file': return <div style={{ gridColumn: '1 / -1' }}>{lab}<input id={name} name={name} type="file" accept={ACCEPT} required={req} multiple={f.multiple} /></div>;
    case 'group': return null;
    default: return <div>{lab}<input id={name} name={name} type={f.kind} required={req} maxLength={300} /></div>;
  }
}

export default function FormClient({ token, sectionId, agreements }: {
  token: string; sectionId: string; agreements: { file: string; label: string; field: string; href: string }[];
}) {
  const section = getSection(sectionId)!;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    const fd = new FormData(e.currentTarget);
    const fields: Record<string, string> = {};
    const toUpload: { field: string; file: File }[] = [];
    for (const [k, v] of fd.entries()) {
      if (v instanceof File) {
        if (v.size === 0) continue;
        if (v.size > 10 * 1024 * 1024) { setError(`"${v.name}" is larger than 10 MB. Please reduce it and try again.`); return; }
        if (!['application/pdf', 'image/jpeg', 'image/png'].includes(v.type)) { setError(`"${v.name}" must be a PDF, JPG or PNG file.`); return; }
        toUpload.push({ field: k, file: v });
      } else fields[k] = v;
    }
    setBusy(true);
    try {
      const uploaded: { field: string; key: string; name: string }[] = [];
      for (let i = 0; i < toUpload.length; i++) {
        const { field, file } = toUpload[i];
        setProgress(Math.round((i / Math.max(toUpload.length, 1)) * 100));
        const r = await fetch(`/api/upload-url/${token}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: file.type, size: file.size }) });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || 'Upload could not start.');
        const put = await fetch(j.url, { method: 'PUT', headers: { 'content-type': file.type }, body: file });
        if (!put.ok) throw new Error(`"${file.name}" failed to upload. Please try again.`);
        uploaded.push({ field, key: j.key, name: file.name });
      }
      setProgress(100);
      const r = await fetch(`/api/submit/${token}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fields, files: uploaded }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || 'Something went wrong. Please try again.');
      setDone(true);
      window.scrollTo(0, 0);
    } catch (x) {
      setError(x instanceof Error ? x.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (done) return <div className="card done"><div className="ic"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></div><h2>Thank you, your information has been submitted.</h2><p className="muted">It is saved. You cannot open it again; if you need to see it, ask a manager. You can close this page.</p></div>;

  return (
    <form onSubmit={submit} noValidate={false}>
      {section.blocks.map((b) => (
        <div className="card" key={b.title}>
          <h2>{b.title}</h2>
          {b.intro && <p className="muted">{b.intro}</p>}
          <div className="grid">
            {b.fields.map((f) => f.kind === 'group'
              ? Array.from({ length: f.count }, (_, i) => (
                  <fieldset key={f.name + i} style={{ gridColumn: '1 / -1' }}>
                    <legend>{f.label} {i + 1}</legend>
                    <div className="grid">{f.fields.map((g) => <Input key={g.name} f={g} prefix={`${f.name}.${i}.`} />)}</div>
                  </fieldset>
                ))
              : <Input key={f.name} f={f} />)}
          </div>
        </div>
      ))}
      {agreements.length > 0 && (
        <div className="card">
          <h2>Agreements</h2>
          <p className="muted">Download each agreement, fill it in and sign it, then upload the signed copy (a clear scan or photo is fine).</p>
          {agreements.map((a) => (
            <div key={a.field} style={{ marginBottom: 14 }}>
              <p style={{ margin: '8px 0' }}><a href={a.href}>Download: {a.label}</a></p>
              <Input f={{ kind: 'file', name: a.field, label: `Signed ${a.label}`, required: true }} />
            </div>
          ))}
        </div>
      )}
      {error && <div className="alert err">{error}</div>}
      <div className="card">
        <label style={{ fontWeight: 400 }}>
          <input type="checkbox" required style={{ width: 'auto', marginRight: 8 }} />
          I confirm the information is correct, and I agree to my personal data and documents being stored securely and used only to process my work permit and onboarding.
        </label>
        <div style={{ marginTop: 16 }}>
          <button type="submit" disabled={busy}>{busy ? `Uploading… ${progress}%` : 'Submit'}</button>
        </div>
      </div>
    </form>
  );
}
