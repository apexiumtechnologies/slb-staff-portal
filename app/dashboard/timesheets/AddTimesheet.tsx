'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AddTimesheet() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const files = fd.getAll('files').filter((f): f is File => f instanceof File && f.size > 0);
    setBusy(true); setMsg(null);
    try {
      const uploaded: { key: string; name: string }[] = [];
      for (const file of files) {
        if (file.size > 10 * 1024 * 1024) throw new Error(`"${file.name}" is larger than 10 MB.`);
        const r = await fetch('/api/timesheets/upload-url', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: file.type, size: file.size }) });
        const j = await r.json().catch(() => ({ error: 'The server did not respond properly. Please try again in a few minutes.' }));
        if (!r.ok) throw new Error(j.error);
        const put = await fetch(j.url, { method: 'PUT', headers: { 'content-type': file.type }, body: file });
        if (!put.ok) throw new Error(`"${file.name}" failed to upload.`);
        uploaded.push({ key: j.key, name: file.name });
      }
      const r = await fetch('/api/timesheets', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ month: fd.get('month'), title: fd.get('title'), notes: fd.get('notes'), files: uploaded }) });
      const j = await r.json().catch(() => ({ error: 'The server did not respond properly. Please try again in a few minutes.' }));
      if (!r.ok) throw new Error(j.error);
      form.reset();
      setMsg({ ok: true, text: 'Saved.' });
      router.refresh();
    } catch (x) {
      setMsg({ ok: false, text: x instanceof Error ? x.message : 'Could not save.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>Add a timesheet or invoice</h2>
      <div className="grid">
        <div><label htmlFor="month">Month</label><input id="month" name="month" type="month" required /></div>
        <div><label htmlFor="title">Title</label><input id="title" name="title" required placeholder="For example: Field operators, November invoice" /></div>
        <div style={{ gridColumn: '1 / -1' }}><label htmlFor="notes">Notes (optional)</label><textarea id="notes" name="notes" /></div>
        <div style={{ gridColumn: '1 / -1' }}><label htmlFor="files">Files (PDF, Excel, JPG or PNG, up to 10 MB each)</label>
          <input id="files" name="files" type="file" multiple required accept=".pdf,.xlsx,.jpg,.jpeg,.png" /></div>
      </div>
      {msg && <div className={`alert ${msg.ok ? 'ok' : 'err'}`}>{msg.text}</div>}
      <div style={{ marginTop: 12 }}><button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button></div>
    </form>
  );
}
