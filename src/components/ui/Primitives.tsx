import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Card({
  children,
  className,
  onClick,
  tone = 'surface',
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  tone?: 'surface' | 'white' | 'mint' | 'lime';
}) {
  const toneClasses: Record<string, string> = {
    surface:
      'border border-black/10 bg-white text-[#111310] dark:border-white/10 dark:bg-[#151713] dark:text-[#f5f6f2]',
    white: 'border border-black/5 bg-white text-[#111310] shadow-sm',
    mint: 'border border-black/5 bg-[#CBE6D4] text-[#111310]',
    lime: 'border border-black/5 bg-[#CCF033] text-[#111310]',
  };

  return (
    <div
      onClick={onClick}
      className={cn(
        'rounded-[22px] p-4 sm:p-5 transition-all',
        toneClasses[tone],
        onClick &&
          'cursor-pointer hover:border-[#CCF033]/60 hover:translate-y-[-1px]',
        className
      )}
    >
      {children}
    </div>
  );
}

export type BadgeVariant =
  | 'neutral'
  | 'indigo'
  | 'blue'
  | 'success'
  | 'emerald'
  | 'mint'
  | 'lime'
  | 'warning'
  | 'amber'
  | 'danger'
  | 'rose'
  | 'violet'
  | 'teal';

export function Badge({
  children,
  variant = 'neutral',
  className,
  dot = false,
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
  dot?: boolean;
}) {
  const styles: Record<BadgeVariant, string> = {
    neutral:
      'bg-black/5 text-zinc-700 border-black/10 dark:bg-white/10 dark:text-zinc-300 dark:border-white/10',
    lime: 'bg-[#CCF033] text-[#111310] border-[#b8dc24]',
    mint: 'bg-[#CBE6D4] text-[#111310] border-[#b3d4be]',
    success: 'bg-[#CBE6D4] text-[#111310] border-[#b3d4be]',
    emerald: 'bg-emerald-500/20 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
    warning: 'bg-[#FACC15] text-[#111310] border-[#eab308]',
    amber: 'bg-[#FACC15]/25 text-amber-800 border-amber-400/40 dark:text-amber-300',
    danger: 'bg-[#EF4444] text-white border-[#dc2626]',
    rose: 'bg-[#EF4444] text-white border-[#dc2626]',
    indigo: 'bg-blue-500/20 text-blue-700 border-blue-500/30 dark:text-blue-300',
    blue: 'bg-blue-500/20 text-blue-700 border-blue-500/30 dark:text-blue-300',
    violet: 'bg-violet-500/20 text-violet-700 border-violet-500/30 dark:text-violet-300',
    teal: 'bg-teal-500/20 text-teal-700 border-teal-500/30 dark:text-teal-300',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold leading-4 whitespace-nowrap',
        styles[variant],
        className
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current shrink-0" />}
      {children}
    </span>
  );
}

export function FieldLabel({
  children,
  required,
  hint,
}: {
  children: React.ReactNode;
  required?: boolean;
  hint?: string;
}) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between gap-2">
      <label className="text-[13px] font-bold text-zinc-800 dark:text-zinc-200">
        {children}
        {required && <span className="ml-0.5 text-[#EF4444]">*</span>}
      </label>
      {hint && <span className="text-[11px] text-zinc-500 dark:text-zinc-400">{hint}</span>}
    </div>
  );
}

export const inputBaseClass =
  'w-full min-h-[44px] rounded-2xl border border-black/12 bg-white px-3.5 py-2 text-sm text-[#111310] placeholder:text-zinc-400 transition-colors focus:border-[#CCF033] focus:outline-none focus:ring-2 focus:ring-[#CCF033]/35 disabled:opacity-50 dark:border-white/12 dark:bg-[#0D0F0B] dark:text-[#f5f6f2] dark:placeholder:text-zinc-500';

export const textareaBaseClass =
  'w-full rounded-2xl border border-black/12 bg-white px-3.5 py-2.5 text-sm text-[#111310] placeholder:text-zinc-400 transition-colors focus:border-[#CCF033] focus:outline-none focus:ring-2 focus:ring-[#CCF033]/35 dark:border-white/12 dark:bg-[#0D0F0B] dark:text-[#f5f6f2] dark:placeholder:text-zinc-500';

function getActiveSegmentColor(opt: string): string {
  switch (opt) {
    case 'Yes':
    case 'Feasible':
    case 'Completed':
    case 'Low':
      return 'bg-[#CCF033] text-[#111310] shadow-xs';
    case 'No':
    case 'Infeasible':
    case 'Critical':
      return 'bg-[#EF4444] text-white shadow-xs';
    case 'High':
    case 'Follow-up Required':
    case 'Needs Research':
    case 'Maybe':
      return 'bg-[#FACC15] text-[#111310] shadow-xs';
    default:
      return 'bg-[#CBE6D4] text-[#111310] shadow-xs';
  }
}

export function ToggleGroup<T extends string>({
  options,
  value,
  onChange,
  columns = 3,
}: {
  options: readonly T[];
  value: T;
  onChange: (val: T) => void;
  columns?: 2 | 3 | 4;
}) {
  const gridCols =
    columns === 2
      ? 'grid-cols-2'
      : columns === 4
        ? 'grid-cols-2 sm:grid-cols-4'
        : 'grid-cols-3';

  return (
    <div
      className={cn(
        'grid gap-1 rounded-full border border-black/10 bg-black/5 p-1 dark:border-white/10 dark:bg-[#0B0D0A]',
        gridCols
      )}
    >
      {options.map((opt) => {
        const active = value === opt;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={cn(
              'min-h-[38px] rounded-full px-3 py-1.5 text-[12px] font-bold transition-all active:scale-[0.98]',
              active
                ? getActiveSegmentColor(opt)
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
            )}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

const CHIP_PALETTES = [
  'border-[#b8dc24] bg-[#CCF033] text-[#111310]',
  'border-[#b3d4be] bg-[#CBE6D4] text-[#111310]',
  'border-[#eab308] bg-[#FACC15] text-[#111310]',
  'border-white/80 bg-white text-[#111310]',
];

export function MultiChipSelect<T extends string>({
  options,
  selected,
  onChange,
}: {
  options: readonly T[];
  selected: T[];
  onChange: (next: T[]) => void;
}) {
  const toggle = (item: T) => {
    if (selected.includes(item)) {
      onChange(selected.filter((x) => x !== item));
    } else {
      onChange([...selected, item]);
    }
  };

  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt, idx) => {
        const active = selected.includes(opt);
        const activeStyle = CHIP_PALETTES[idx % CHIP_PALETTES.length];
        return (
          <button
            key={opt}
            type="button"
            onClick={() => toggle(opt)}
            className={cn(
              'inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-bold transition-colors',
              active
                ? activeStyle
                : 'border-black/10 bg-white text-zinc-700 hover:bg-black/5 dark:border-white/12 dark:bg-[#1B1E19] dark:text-zinc-300 dark:hover:bg-[#232720]'
            )}
          >
            {active && <Check className="h-3 w-3 shrink-0 stroke-[2.5]" />}
            {opt}
          </button>
        );
      })}
    </div>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger' | 'emerald' | 'mint';
  size?: 'sm' | 'md' | 'lg';
}) {
  const variants: Record<string, string> = {
    primary:
      'bg-[#111310] text-white hover:bg-zinc-800 dark:bg-white dark:text-[#111310] dark:hover:bg-zinc-200 disabled:opacity-45',
    accent:
      'bg-[#CCF033] text-[#111310] hover:bg-[#d7f554] shadow-xs disabled:opacity-45',
    emerald:
      'bg-[#CCF033] text-[#111310] hover:bg-[#d7f554] shadow-xs disabled:opacity-45',
    mint:
      'bg-[#CBE6D4] text-[#111310] hover:bg-[#bdddca] shadow-xs disabled:opacity-45',
    secondary:
      'border border-black/12 bg-white text-[#111310] hover:bg-zinc-50 dark:border-white/12 dark:bg-[#1C1F1A] dark:text-zinc-100 dark:hover:bg-[#242821]',
    ghost:
      'text-zinc-600 hover:bg-black/5 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white',
    danger:
      'bg-[#EF4444] text-white hover:bg-rose-600',
  };
  const sizes: Record<string, string> = {
    sm: 'min-h-[34px] px-3.5 py-1 text-xs',
    md: 'min-h-[42px] px-4.5 py-2 text-[13px]',
    lg: 'min-h-[46px] px-5 py-2.5 text-sm',
  };

  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-full font-bold transition-all active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-[#CCF033]/50 disabled:cursor-not-allowed whitespace-nowrap',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {children}
    </button>
  );
}
