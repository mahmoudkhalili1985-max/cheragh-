export function LampMark({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <circle cx="32" cy="32" r="24" fill="#f5c56b" opacity="0.12" />
      <path d="M25 17h14M22 47h20" stroke="#f5c56b" strokeWidth="3" strokeLinecap="round" />
      <rect x="26" y="21" width="12" height="22" rx="4" fill="url(#lg)" />
      <circle cx="32" cy="32" r="5" fill="#fff7e0" />
      <path d="M32 22c-4 4-4 16 0 20" stroke="#fff" strokeWidth="1.4" fill="none" opacity="0.7" />
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe3a8" />
          <stop offset="100%" stopColor="#f5c56b" />
        </linearGradient>
      </defs>
    </svg>
  );
}
