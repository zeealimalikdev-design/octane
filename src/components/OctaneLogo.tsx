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
    <img
      src="/icons/octane-logo.png"
      alt="OCTANE Smart Car Wallet Logo"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-xl object-cover ring-1 ring-[var(--brand-badge-border)] shadow-md shadow-[var(--brand-glow)] bg-[#07090e] transition-transform duration-300 ${
        animated ? 'hover:scale-105' : ''
      }`}
      draggable={false}
    />
  );

  if (variant === 'icon') {
    return <div className={`inline-flex items-center justify-center shrink-0 ${className}`}>{icon}</div>;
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
