// Nano-hex emblem: a liquid core inside an assembling hexagon.
export default function Logo({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="logo">
      <defs>
        <linearGradient id="lg-vault" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--primary)" />
          <stop offset="1" stopColor="var(--secondary)" />
        </linearGradient>
      </defs>
      <path className="logo-hex" d="M32 4 56 18v28L32 60 8 46V18Z" fill="none" stroke="url(#lg-vault)" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M32 15 46 23v18l-14 8-14-8V23Z" fill="none" stroke="url(#lg-vault)" strokeWidth="1.6" opacity=".45" />
      <path className="logo-core" d="M24 24h13l4 4v13H24Z" fill="url(#lg-vault)" />
    </svg>
  );
}
