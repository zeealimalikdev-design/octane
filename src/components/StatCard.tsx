import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  subtext?: string;
  icon?: React.ReactNode;
  trend?: 'positive' | 'negative' | 'neutral';
  highlight?: boolean;
  accentColor?: 'cyan' | 'amber' | 'blue' | 'emerald' | 'rose' | 'slate' | 'sky';
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  unit,
  subtext,
  icon,
  highlight = false,
  accentColor = 'cyan',
  onClick,
}) => {
  const colorBorders = {
    cyan: 'border-[var(--brand-badge-border)] hover:border-[var(--brand-primary)]',
    amber: 'border-amber-500/40 hover:border-amber-500/70',
    blue: 'border-sky-500/40 hover:border-sky-500/70',
    sky: 'border-sky-500/40 hover:border-sky-500/70',
    emerald: 'border-emerald-500/40 hover:border-emerald-500/70',
    rose: 'border-rose-500/40 hover:border-rose-500/70',
    slate: 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]',
  };

  const accentIcons = {
    cyan: 'text-[var(--brand-primary)] bg-[var(--brand-badge-bg)]',
    amber: 'text-amber-500 bg-amber-500/10',
    blue: 'text-sky-500 bg-sky-500/10',
    sky: 'text-sky-500 bg-sky-500/10',
    emerald: 'text-emerald-500 bg-emerald-500/10',
    rose: 'text-rose-500 bg-rose-500/10',
    slate: 'text-[var(--text-secondary)] bg-[var(--bg-subsurface)]',
  };

  const valueStr = String(value);
  const valueSizeClass =
    valueStr.length > 12
      ? 'text-base sm:text-lg'
      : valueStr.length > 8
      ? 'text-lg sm:text-xl md:text-2xl'
      : 'text-xl sm:text-2xl md:text-3xl';

  return (
    <div
      onClick={onClick}
      className={`relative min-w-0 overflow-hidden p-3.5 sm:p-4 md:p-5 rounded-2xl bg-[var(--bg-surface)] border transition-all duration-200 ${
        colorBorders[accentColor]
      } ${
        highlight
          ? 'ring-1 ring-[var(--brand-primary)] shadow-lg shadow-[var(--brand-glow)]'
          : 'shadow-md shadow-black/5 dark:shadow-black/40'
      } ${onClick ? 'cursor-pointer active:scale-[0.99]' : ''}`}
    >
      <div className="flex items-start justify-between gap-2 mb-2 min-w-0">
        <span className="min-w-0 text-[11px] sm:text-xs uppercase tracking-wide text-[var(--text-secondary)] font-semibold leading-snug break-words">
          {label}
        </span>
        {icon && (
          <div className={`shrink-0 p-2 rounded-xl ${accentIcons[accentColor]}`}>
            {icon}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 mt-1 min-w-0">
        <span
          className={`${valueSizeClass} font-bold tracking-tight leading-tight text-[var(--text-primary)] font-mono tabular-nums break-words max-w-full`}
        >
          {value}
        </span>
        {unit && (
          <span className="text-xs sm:text-sm font-semibold leading-tight text-[var(--text-secondary)] whitespace-nowrap">
            {unit}
          </span>
        )}
      </div>

      {subtext && (
        <div className="mt-2 text-[11px] sm:text-xs leading-snug text-[var(--text-secondary)] font-medium break-words">
          {subtext}
        </div>
      )}
    </div>
  );
};
