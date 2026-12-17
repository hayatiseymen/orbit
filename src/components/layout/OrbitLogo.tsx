export function OrbitLogo({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="orbit-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1c1c21" />
          <stop offset="100%" stopColor="#09090b" />
        </linearGradient>
        <linearGradient id="orbit-border" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3f3f46" />
          <stop offset="100%" stopColor="#18181b" />
        </linearGradient>
        <radialGradient id="orbit-glow" cx="70%" cy="30%" r="45%">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="512" height="512" rx="116" fill="url(#orbit-bg)" />
      <rect width="512" height="512" rx="116" fill="url(#orbit-glow)" />
      <rect
        x="10"
        y="10"
        width="492"
        height="492"
        rx="106"
        fill="none"
        stroke="url(#orbit-border)"
        strokeWidth="10"
      />

      <path
        d="M 125 291 A 136 136 0 0 1 303 128"
        fill="none"
        stroke="#e4e4e7"
        strokeWidth="24"
        strokeLinecap="round"
      />
      <path
        d="M 387 221 A 136 136 0 0 1 209 384"
        fill="none"
        stroke="#71717a"
        strokeWidth="24"
        strokeLinecap="round"
      />

      <circle cx="256" cy="256" r="46" fill="none" stroke="#fafafa" strokeWidth="26" />
      <circle cx="352" cy="160" r="26" fill="#10b981" />
      <circle cx="160" cy="352" r="22" fill="#fafafa" />
    </svg>
  );
}