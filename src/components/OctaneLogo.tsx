import React from 'react';

interface OctaneLogoProps {
  size?: number;
  className?: string;
  variant?: 'icon' | 'full';
  animated?: boolean;
}

export const OctaneLogo: React.FC<OctaneLogoProps> = ({
  size = 40,
  className = '',
  variant = 'icon',
  animated = false,
}) => {
  const icon = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 transition-transform duration-300 ${animated ? 'hover:scale-105' : ''}`}
    >
      <defs>
        {/* Core Electric Cyan Gradient */}
        <linearGradient id="octane-cyan-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="50%" stopColor="#00f2fe" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>

        {/* Outer Bezel Carbon Gradient */}
        <linearGradient id="octane-rim-grad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="50%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>

        {/* Radial Cockpit HUD Glow */}
        <radialGradient id="octane-core-glow" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#00f2fe" stopOpacity="0.32" />
          <stop offset="45%" stopColor="#00f2fe" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.85" />
        </radialGradient>

        {/* Neon Glow Filter */}
        <filter id="octane-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Aerodynamic Hexagonal Shield Base */}
      <polygon
        points="50,6 88,24 88,72 50,94 12,72 12,24"
        fill="url(#octane-core-glow)"
        stroke="url(#octane-rim-grad)"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />

      {/* Inner Precision Cockpit Border */}
      <polygon
        points="50,13 81,28 81,68 50,87 19,68 19,28"
        fill="none"
        stroke="#00f2fe"
        strokeOpacity="0.25"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Dynamic Tachometer / Economy Arc */}
      <path
        d="M 28 36 A 26 26 0 1 1 72 36"
        fill="none"
        stroke="url(#octane-cyan-grad)"
        strokeWidth="4"
        strokeLinecap="round"
        filter="url(#octane-glow)"
      />

      {/* Speedometer & Economy Graduated Ticks */}
      <line x1="28" y1="36" x2="33" y2="40" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
      <line x1="34" y1="24" x2="38" y2="29" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
      <line x1="50" y1="18" x2="50" y2="24" stroke="#00f2fe" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="66" y1="24" x2="62" y2="29" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
      <line x1="72" y1="36" x2="67" y2="40" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />

      {/* Twin LED Headlight / Projector Blades */}
      <path
        d="M 26 50 L 37 50 L 41 57 L 23 57 Z"
        fill="#00f2fe"
        fillOpacity="0.8"
      />
      <path
        d="M 74 50 L 63 50 L 59 57 L 77 57 Z"
        fill="#00f2fe"
        fillOpacity="0.8"
      />

      {/* Central High-Octane Flame & Piston Core Icon */}
      <polygon
        points="50,33 55,44 65,47 57,55 59,66 50,60 41,66 43,55 35,47 45,44"
        fill="url(#octane-cyan-grad)"
        filter="url(#octane-glow)"
      />

      {/* Precision Digital Wallet Chevron Diffuser */}
      <path
        d="M 36 68 L 50 78 L 64 68"
        fill="none"
        stroke="#ffffff"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 42 74 L 50 80 L 58 74"
        fill="none"
        stroke="url(#octane-cyan-grad)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter="url(#octane-glow)"
      />
    </svg>
  );

  if (variant === 'icon') {
    return <div className={`inline-flex items-center justify-center ${className}`}>{icon}</div>;
  }

  return (
    <div className={`inline-flex items-center gap-3 min-w-0 ${className}`}>
      {icon}
      <div className="flex flex-col text-left min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-extrabold text-xl tracking-wide leading-none text-[var(--text-primary)] whitespace-nowrap">
            OCTANE
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[var(--brand-badge-bg)] text-[var(--brand-primary)] border border-[var(--brand-badge-border)] whitespace-nowrap leading-none">
            SMART WALLET
          </span>
        </div>
        <span className="text-[11px] font-semibold tracking-normal leading-tight text-[var(--text-secondary)] mt-1">
          Smart Car Wallet
        </span>
      </div>
    </div>
  );
};

// Export PawLogo alias for backwards compatibility
export const PawLogo = OctaneLogo;
