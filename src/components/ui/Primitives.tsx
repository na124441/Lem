import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Card({
  children,
  className,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'rounded-xl border border-stone-200/90 bg-white p-4 shadow-[0_1px_3px_rgba(24,24,27,0.04)] dark:border-zinc-800 dark:bg-zinc-900/90',
        onClick &&
          'cursor-pointer transition-all hover:border-blue-300 hover:shadow-sm dark:hover:border-blue-700',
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
  dot = true,
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
  dot?: boolean;
}) {
  const dotColors: Record<BadgeVariant, string> = {
    neutral: 'bg-stone-400',
    indigo: 'bg-indigo-500',
    blue: 'bg-blue-500',
    success: 'bg-emerald-500',
    emerald: 'bg-emerald-500',
    warning: 'bg-amber-500',
    amber: 'bg-amber-500',
    danger: 'bg-rose-500',
    rose: 'bg-rose-500',
    violet: 'bg-violet-500',
    teal: 'bg-teal-500',
  };

  const textStyles: Record<BadgeVariant, string> = {
    neutral:
      'border-stone-200 bg-stone-100/80 text-stone-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
    indigo:
      'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-300',
    blue:
      'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300',
    success:
      'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300',
    emerald:
      'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300',
    warning:
      'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300',
    amber:
      'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300',
    danger:
      'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300',
    rose:
      'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300',
    violet:
      'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900/60 dark:bg-violet-950/50 dark:text-violet-300',
    teal:
      'border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-900/60 dark:bg-teal-950/50 dark:text-teal-300',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold leading-4 whitespace-nowrap',
        textStyles[variant],
        className
      )}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', dotColors[variant])} />}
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
      <label className="text-[13px] font-semibold text-zinc-800 dark:text-zinc-200">
        {children}
        {required && <span className="ml-0.5 text-rose-600 dark:text-rose-400">*</span>}
      </label>
      {hint && <span className="text-[11px] text-zinc-500 dark:text-zinc-400">{hint}</span>}
    </div>
  );
}

export const inputBaseClass =
  'w-full min-h-[42px] rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-stone-100 disabled:text-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-blue-500 dark:focus:ring-blue-500/20 dark:disabled:bg-zinc-900';

export const textareaBaseClass =
  'w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-blue-500 dark:focus:ring-blue-500/20';

function getActiveSegmentColor(opt: string): string {
  switch (opt) {
    case 'Yes':
    case 'Feasible':
    case 'Completed':
    case 'Low':
      return 'bg-emerald-600 text-white shadow-xs dark:bg-emerald-600';
    case 'No':
    case 'Infeasible':
    case 'Critical':
      return 'bg-rose-600 text-white shadow-xs dark:bg-rose-600';
    case 'High':
    case 'Follow-up Required':
    case 'Needs Research':
    case 'Maybe':
      return 'bg-amber-500 text-white shadow-xs dark:bg-amber-600';
    case 'Medium':
      return 'bg-blue-600 text-white shadow-xs dark:bg-blue-600';
    default:
      return 'bg-blue-600 text-white shadow-xs dark:bg-blue-600';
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
        'grid gap-1 rounded-xl border border-stone-200/80 bg-stone-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-900',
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
              'min-h-[38px] rounded-lg px-2.5 py-1.5 text-[13px] font-semibold transition-all active:scale-[0.98]',
              active
                ? getActiveSegmentColor(opt)
                : 'text-zinc-600 hover:bg-white/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-200'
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
  'border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-700 dark:bg-blue-950/60 dark:text-blue-200',
  'border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-700 dark:bg-teal-950/60 dark:text-teal-200',
  'border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-700 dark:bg-violet-950/60 dark:text-violet-200',
  'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200',
  'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200',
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
              'inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
              active
                ? activeStyle
                : 'border-stone-200 bg-white text-zinc-700 hover:border-stone-300 hover:bg-stone-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-700'
            )}
          >
            {active && <Check className="h-3 w-3 shrink-0" />}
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
  variant?: 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger' | 'emerald';
  size?: 'sm' | 'md' | 'lg';
}) {
  const variants: Record<string, string> = {
    primary:
      'bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 disabled:opacity-45',
    accent:
      'bg-blue-600 text-white hover:bg-blue-700 shadow-xs dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-45',
    emerald:
      'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs disabled:opacity-45',
    secondary:
      'border border-stone-200 bg-white text-zinc-800 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:bg-stone-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800',
    ghost:
      'text-zinc-600 hover:bg-stone-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100',
    danger:
      'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-900/60',
  };
  const sizes: Record<string, string> = {
    sm: 'min-h-[34px] px-3 py-1 text-xs',
    md: 'min-h-[40px] px-4 py-2 text-[13px]',
    lg: 'min-h-[44px] px-4.5 py-2 text-sm',
  };

  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/25 disabled:cursor-not-allowed whitespace-nowrap',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {children}
    </button>
  );
}
