'use client';
import { useEffect, useRef, useState } from 'react';
import { getSection, type Field, applies } from '../../../lib/sections';

const ACCEPT = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';
const ACCEPT_XLSX = '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const MAX = 10 * 1024 * 1024;
const TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

type Errors = Record<string, string>;
const errId = (name: string) => `${name}-error`.replace(/[^a-zA-Z0-9_-]/g, '_');
const fmtSize = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

/** Checks one chosen file and returns an error message, or '' when it is fine. */
/** Some browsers give an Excel file no type, so fall back to its extension. */
const EXT: Record<string, string> = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', xlsx: XLSX };
const typeOf = (f: File) => f.type || EXT[(f.name.split('.').pop() ?? '').toLowerCase()] || '';

function fileProblem(f: File, excel = false) {
  if (f.size > MAX) return `"${f.name}" is larger than 10 MB. Please reduce it and choose it again.`;
  if (excel && typeOf(f) !== XLSX) return `"${f.name}" must be the completed Excel (.xlsx) form.`;
  if (!excel && !TYPES.includes(typeOf(f))) return `"${f.name}" must be a PDF, JPG or PNG file.`;
  return '';
}

function FileInput({ f, name, req, error, onError }: { f: Field; name: string; req: boolean; error?: string; onError: (n: string, m: string) => void }) {
  const [files, setFiles] = useState<File[]>([]);
  const multiple = f.kind === 'file' && f.multiple;
  const excel = f.kind === 'file' && !!f.excel;
  return (
    <div className={`drop ${files.length ? 'has' : ''} ${error ? 'bad' : ''}`}>
      <input id={name} name={name} type="file" accept={excel ? ACCEPT_XLSX : ACCEPT} required={req} multiple={multiple}
        aria-invalid={error ? true : undefined} aria-describedby={error ? errId(name) : undefined}
        onChange={(e) => {
          const list = Array.from(e.currentTarget.files ?? []);
          setFiles(list);
          const bad = list.map((x) => fileProblem(x, excel)).find(Boolean) ?? '';
          onError(name, bad);
        }} />
      <div className="drop-body" aria-hidden="true">
        <span className="drop-ic">
          {files.length && !error
            ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
            : <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5" /><path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15" /></svg>}
        </span>
        <span className="drop-text">
          {files.length
            ? <><b>{files.length === 1 ? files[0].name : `${files.length} files chosen`}</b><small>{fmtSize(files.reduce((a, x) => a + x.size, 0))} · tap to change</small></>
            : <><b>Choose file{multiple ? 's' : ''}</b><small>{excel ? 'Excel (.xlsx)' : 'PDF, JPG or PNG'}, up to 10 MB{multiple ? ' each. You can select several.' : ''}</small></>}
        </span>
      </div>
    </div>
  );
}

function Input({ f, prefix = '', errors, onError }: { f: Field; prefix?: string; errors: Errors; onError: (n: string, m: string) => void }) {
  const name = prefix + f.name;
  const req = 'required' in f && !!f.required;
  const error = errors[name];
  const describedBy = error ? errId(name) : undefined;
  const lab = (
    <label htmlFor={name}>
      {f.label.replace(/\s*\(optional\)\s*$/i, '')} {req ? <span className="req" aria-hidden="true">*</span> : <span className="opt">Optional</span>}
      {f.hint && <span className="hint">{f.hint}</span>}
    </label>
  );
  const err = error ? <p className="field-err" id={errId(name)}>{error}</p> : null;
  const common = { id: name, name, required: req, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy } as const;
  switch (f.kind) {
    case 'textarea': return <div className="full">{lab}<textarea {...common} maxLength={4000} />{err}</div>;
    case 'select': return <div>{lab}<select {...common} defaultValue=""><option value="" disabled>Choose…</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select>{err}</div>;
    case 'yesno': return <div>{lab}<select {...common} defaultValue=""><option value="" disabled>Choose…</option><option>Yes</option><option>No</option></select>{err}</div>;
    case 'file': return <div className="full">{lab}<FileInput f={f} name={name} req={req} error={error} onError={onError} />{err}</div>;
    case 'group': return null;
    case 'email': return <div>{lab}<input {...common} type="email" autoComplete="email" inputMode="email" maxLength={300} />{err}</div>;
    case 'tel': return <div>{lab}<input {...common} type="tel" autoComplete="tel" inputMode="tel" maxLength={300} />{err}</div>;
    default: return <div>{lab}<input {...common} type={f.kind} maxLength={300} />{err}</div>;
  }
}

export default function FormClient({ token, sectionId, agreements }: {
  token: string; sectionId: string; agreements: { file: string; label: string; field: string; uploadLabel: string; excel?: boolean; showFor?: string[]; href: string }[];
}) {
  const section = getSection(sectionId)!;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('');
  const [done, setDone] = useState(false);
  const alertRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  const setFieldError = (n: string, m: string) => setErrors((e) => { const x = { ...e }; if (m) x[n] = m; else delete x[n]; return x; });
  // Some modules (LDAP) show parts only to certain categories of people.
  const [category, setCategory] = useState('');
  const blocks = section.blocks.filter((b) => applies(b, category));
  const downloads = agreements.filter((a) => applies(a, category));
  const steps = [...blocks.map((b) => b.title), ...(downloads.length ? [section.downloadsTitle ?? 'Agreements'] : []), 'Confirm and submit'];
  const stepId = (i: number) => `step-${i + 1}`;
  // Opening a module from further down the home page should start at the top of the form.
  useEffect(() => { if (!location.hash) window.scrollTo(0, 0); }, []);

  function fail(message: string) {
    setError(message);
    requestAnimationFrame(() => alertRef.current?.focus());
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    if (Object.keys(errors).length) {
      const first = Object.keys(errors)[0];
      document.getElementById(first)?.focus();
      return fail('Some files need fixing. Look for the messages in red next to each one.');
    }
    const fd = new FormData(e.currentTarget);
    const fields: Record<string, string> = {};
    const toUpload: { field: string; file: File }[] = [];
    for (const [k, v] of fd.entries()) {
      if (v instanceof File) {
        if (v.size === 0) continue;
        const p = fileProblem(v, downloads.some((a) => a.field === k && a.excel));
        if (p) { setFieldError(k, p); document.getElementById(k)?.focus(); return fail(p); }
        toUpload.push({ field: k, file: v });
      } else fields[k] = v;
    }
    setBusy(true);
    try {
      const uploaded: { field: string; key: string; name: string }[] = [];
      for (let i = 0; i < toUpload.length; i++) {
        const { field, file } = toUpload[i];
        setStage(`Uploading ${i + 1} of ${toUpload.length}: ${file.name}`);
        setProgress(Math.round((i / Math.max(toUpload.length, 1)) * 100));
        const r = await fetch(`/api/upload-url/${token}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: typeOf(file), size: file.size }) });
        const j = await r.json().catch(() => ({ error: 'The server did not respond properly. Please try again in a few minutes.' }));
        if (!r.ok) throw new Error(j.error || 'Upload could not start.');
        const put = await fetch(j.url, { method: 'PUT', headers: { 'content-type': typeOf(file) }, body: file });
        if (!put.ok) throw new Error(`"${file.name}" failed to upload. Please try again.`);
        uploaded.push({ field, key: j.key, name: file.name });
      }
      setProgress(100);
      setStage('Saving your information…');
      const r = await fetch(`/api/submit/${token}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fields, files: uploaded }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || 'Something went wrong. Please try again.');
      setDone(true);
      window.scrollTo(0, 0);
      requestAnimationFrame(() => doneRef.current?.focus());
    } catch (x) {
      fail(x instanceof Error ? x.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
      setStage('');
    }
  }

  if (done) return (
    <div className="card done" ref={doneRef} tabIndex={-1} role="status">
      <div className="ic"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></div>
      <h2>Thank you, your information has been submitted.</h2>
      <p className="muted">It is saved. You cannot open it again; if you need to see it, ask a manager. You can close this page.</p>
      <a href="/" className="btn secondary" style={{ marginTop: 8 }}>Back to modules</a>
    </div>
  );

  return (
    <div className="formlayout">
      {steps.length > 2 && (
        <nav className="stepnav" aria-label="Form sections">
          <span className="stepnav-title">{steps.length} sections</span>
          <ol>{steps.map((s, i) => <li key={s}><a href={`#${stepId(i)}`}><span className="dot">{i + 1}</span>{s}</a></li>)}</ol>
        </nav>
      )}
      <form onSubmit={submit} aria-busy={busy}
        onChange={(e) => { const t = e.target as unknown as HTMLSelectElement; if (section.categoryField && t.name === section.categoryField) setCategory(t.value); }}>
        {blocks.map((b, bi) => (
          <section className="card formcard" key={b.title} id={stepId(bi)} aria-labelledby={`${stepId(bi)}-h`}>
            <div className="formcard-head">
              <span className="stepno">Section {bi + 1} of {steps.length}</span>
              <h2 id={`${stepId(bi)}-h`}>{b.title}</h2>
              {b.intro && <p className="muted">{b.intro}</p>}
            </div>
            <div className="grid">
              {b.fields.map((f) => f.kind === 'group'
                ? Array.from({ length: f.count }, (_, i) => (
                    <fieldset key={f.name + i} className="full">
                      <legend>{f.label} {i + 1}</legend>
                      <div className="grid">{f.fields.map((g) => <Input key={g.name} f={g} prefix={`${f.name}.${i}.`} errors={errors} onError={setFieldError} />)}</div>
                    </fieldset>
                  ))
                : <Input key={f.name} f={f} errors={errors} onError={setFieldError} />)}
            </div>
          </section>
        ))}
        {downloads.length > 0 && (
          <section className="card formcard" id={stepId(blocks.length)} aria-labelledby="agreements-h">
            <div className="formcard-head">
              <span className="stepno">Section {blocks.length + 1} of {steps.length}</span>
              <h2 id="agreements-h">{section.downloadsTitle ?? 'Agreements'}</h2>
              {section.downloadsIntro && <p className="muted">{section.downloadsIntro}</p>}
            </div>
            {downloads.map((a) => (
              <div key={a.field} className="agreement">
                <a href={a.href} className="btn secondary">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M4 19.5h16" /></svg>
                  Download: {a.label}
                </a>
                <Input f={{ kind: 'file', name: a.field, label: a.uploadLabel, required: true, excel: a.excel }} errors={errors} onError={setFieldError} />
              </div>
            ))}
          </section>
        )}
        <section className="card formcard" id={stepId(steps.length - 1)} aria-labelledby="confirm-h">
          <div className="formcard-head">
            <span className="stepno">Section {steps.length} of {steps.length}</span>
            <h2 id="confirm-h">Confirm and submit</h2>
            <p className="muted">You can only submit once. Check your answers and documents first.</p>
          </div>
          {error && <div className="alert err" role="alert" tabIndex={-1} ref={alertRef}>{error}</div>}
          <label className="consent">
            <input type="checkbox" required />
            <span>I confirm the information is correct, and I agree to my personal data and documents being stored securely and used only to process my work permit and onboarding.</span>
          </label>
          {busy && (
            <div className="upload-progress" aria-live="polite">
              <div className="bar"><span style={{ width: `${progress}%` }} /></div>
              <small>{stage}</small>
            </div>
          )}
          <div className="submitrow">
            <button type="submit" disabled={busy}>{busy ? `Uploading… ${progress}%` : 'Submit'}</button>
          </div>
        </section>
      </form>
    </div>
  );
}
