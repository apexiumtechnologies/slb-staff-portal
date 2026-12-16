import Link from 'next/link';
import { IconArrow } from './icons';

/** Layered curves that echo the sweep in the logo. */
export function Waves({ className = 'waves' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 110 C 320 40, 620 170, 980 90 S 1360 40, 1440 70 V160 H0Z" fill="rgba(255,255,255,.06)" />
      <path d="M0 130 C 360 70, 700 175, 1040 115 S 1380 80, 1440 100 V160 H0Z" fill="rgba(255,255,255,.08)" />
      <path d="M0 150 C 400 110, 760 170, 1100 140 S 1400 125, 1440 135 V160 H0Z" fill="#f6f7fb" />
    </svg>
  );
}

/** Illustration for the landing page: a document folder protected by a shield. */
export function HeroArt() {
  return (
    <svg className="art" viewBox="0 0 420 360" width="100%" aria-hidden="true">
      <defs>
        <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity=".22" /><stop offset="1" stopColor="#ffffff" stopOpacity=".06" /></linearGradient>
        <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#e6e9ff" /></linearGradient>
        <linearGradient id="g3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3a4bff" /><stop offset="1" stopColor="#0013dc" /></linearGradient>
      </defs>
      <circle cx="220" cy="180" r="150" fill="url(#g1)" />
      <circle cx="220" cy="180" r="105" fill="none" stroke="rgba(255,255,255,.18)" strokeDasharray="4 8" />
      {/* back documents */}
      <g transform="rotate(-9 150 190)"><rect x="70" y="90" width="150" height="190" rx="14" fill="rgba(255,255,255,.35)" /></g>
      <g transform="rotate(6 270 190)"><rect x="210" y="80" width="150" height="190" rx="14" fill="rgba(255,255,255,.35)" /></g>
      {/* main document */}
      <rect x="135" y="70" width="170" height="220" rx="16" fill="url(#g2)" />
      <rect x="157" y="98" width="56" height="56" rx="10" fill="#dfe3ff" />
      <circle cx="185" cy="120" r="11" fill="#9aa5f5" /><path d="M167 148c3-12 33-12 36 0" fill="#9aa5f5" />
      <rect x="225" y="104" width="58" height="9" rx="4.5" fill="#c7cdfb" />
      <rect x="225" y="122" width="44" height="9" rx="4.5" fill="#dfe3ff" />
      <rect x="225" y="140" width="52" height="9" rx="4.5" fill="#dfe3ff" />
      <rect x="157" y="176" width="126" height="9" rx="4.5" fill="#dfe3ff" />
      <rect x="157" y="194" width="104" height="9" rx="4.5" fill="#dfe3ff" />
      <rect x="157" y="212" width="116" height="9" rx="4.5" fill="#dfe3ff" />
      <rect x="157" y="240" width="70" height="26" rx="8" fill="#0013dc" />
      {/* shield */}
      <g transform="translate(262 196)">
        <path d="M44 0 0 16v30c0 28 19 50 44 58 25-8 44-30 44-58V16L44 0Z" fill="url(#g3)" stroke="#fff" strokeWidth="4" />
        <path d="m27 52 12 12 23-24" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* floating chips */}
      <g transform="translate(40 60)"><rect width="92" height="34" rx="17" fill="#fff" /><circle cx="18" cy="17" r="7" fill="#0f7a43" /><rect x="32" y="13" width="46" height="8" rx="4" fill="#c7cdfb" /></g>
      <g transform="translate(320 40)"><rect width="76" height="34" rx="17" fill="#fff" /><rect x="12" y="10" width="14" height="14" rx="3" fill="#0013dc" /><rect x="34" y="13" width="30" height="8" rx="4" fill="#c7cdfb" /></g>
    </svg>
  );
}

export function PublicBar() {
  return (
    <div className="publicbar">
      <div className="inner">
        <Link href="/" className="brandmark">
          <img src="/slb-logo.png" alt="SLB" />
          <span className="divider" />
          <span className="name">Staff Documents Portal<small>Personnel records</small></span>
        </Link>
        <Link href="/" className="back" style={{ marginTop: 0 }}>All modules <IconArrow size={16} /></Link>
      </div>
    </div>
  );
}
