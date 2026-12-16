'use client';
import { useState } from 'react';

export default function CopyLink({ url, person }: { url: string; person: string }) {
  const [copied, setCopied] = useState(false);
  const msg = `Hello ${person}, please fill in your details and upload your documents here: ${url}\nThe link works once, so please complete everything before you submit.`;
  return (
    <>
      <div className="linkbox">{url}</div>
      <div className="row" style={{ marginTop: 12 }}>
        <button type="button" onClick={() => { navigator.clipboard.writeText(url); setCopied(true); }}>{copied ? 'Copied' : 'Copy link'}</button>
        <a className="btn secondary" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
      </div>
    </>
  );
}
