import React from 'react';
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
        'surface-card rounded-xl p-4 transition-colors',
        onClick && 'cursor-pointer hover:border-indigo-500/60',
        className
      )}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  variant = 'neutral',
  className,
}: {
  children: React.ReactNode;
  variant?: 'neutral' | 'indigo' | 'success' | 'warning' | 'danger';
  className?: string;
}) {
  const styles: Record<string, string> = {
    neutral: 'bg-slate-800/70 text-slate-300 border-slate-700',
    indigo: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    success: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    warning: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    danger: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium',
        styles[variant],
        className
      )}
    >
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
      <label className="text-sm font-medium text-slate-200 dark:text-slate-200 [.light_&]:text-slate-800">
        {children}
        {required && <span className="ml-1 text-rose-400">*</span>}
      </label>
      {hint && <span className="text-xs text-slate-400">{hint}</span>}
    </div>
  );
}

export const inputBaseClass =
  'w-full min-h-[44px] rounded-lg border border-slate-700/80 bg-slate-900/70 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 [.light_&]:border-slate-300 [.light_&]:bg-white [.light_&]:text-slate-900';

export const textareaBaseClass =
  'w-full rounded-lg border border-slate-700/80 bg-slate-900/70 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 [.light_&]:border-slate-300 [.light_&]:bg-white [.light_&]:text-slate-900';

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
    <div className={cn('grid gap-2', gridCols)}>
      {options.map((opt) => {
        const active = value === opt;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={cn(
              'min-h-[44px] rounded-lg border px-3 py-2 text-sm font-medium transition-all active:scale-[0.98]',
              active
                ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                : 'border-slate-700/80 bg-slate-900/50 text-slate-300 hover:border-slate-600 [.light_&]:border-slate-300 [.light_&]:bg-slate-50 [.light_&]:text-slate-700'
            )}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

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
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = selected.includes(opt);
        return (
          <button
            key={opt}
            type="button"
            onClick={() => toggle(opt)}
            className={cn(
              'min-h-[38px] rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
              active
                ? 'border-indigo-500 bg-indigo-600/20 text-indigo-300 [.light_&]:bg-indigo-600 [.light_&]:text-white'
                : 'border-slate-700 bg-slate-900/50 text-slate-300 hover:border-slate-500 [.light_&]:border-slate-300 [.light_&]:bg-white [.light_&]:text-slate-700'
            )}
          >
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
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) {
  const variants: Record<string, string> = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-50',
    secondary:
      'border border-slate-700 bg-slate-800/80 text-slate-100 hover:bg-slate-800 [.light_&]:border-slate-300 [.light_&]:bg-white [.light_&]:text-slate-800 [.light_&]:hover:bg-slate-50',
    ghost:
      'text-slate-300 hover:bg-slate-800/60 [.light_&]:text-slate-700 [.light_&]:hover:bg-slate-100',
    danger: 'bg-rose-600/90 text-white hover:bg-rose-500',
  };
  const sizes: Record<string, string> = {
    sm: 'min-h-[36px] px-3 py-1.5 text-xs',
    md: 'min-h-[44px] px-4 py-2 text-sm',
    lg: 'min-h-[48px] px-5 py-2.5 text-base',
  };

  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {children}
    </button>
  );
}
