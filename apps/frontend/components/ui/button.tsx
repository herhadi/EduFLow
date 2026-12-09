import { type ComponentPropsWithoutRef } from 'react';
import { cn } from '../../lib/cn';

const variantClass = {
  danger: 'border border-red-700 bg-red-600 text-white hover:border-red-800 hover:bg-red-700 disabled:border-slate-300 disabled:bg-slate-200 disabled:text-slate-500 dark:border-red-500 dark:bg-red-600 dark:text-white dark:hover:border-red-400 dark:hover:bg-red-500 dark:disabled:border-slate-700 dark:disabled:bg-slate-800 dark:disabled:text-slate-500',
  info: 'border border-blue-700 bg-blue-600 text-white hover:border-blue-800 hover:bg-blue-700 disabled:border-slate-300 disabled:bg-slate-200 disabled:text-slate-500 dark:border-blue-500 dark:bg-blue-600 dark:text-white dark:hover:border-blue-400 dark:hover:bg-blue-500 dark:disabled:border-slate-700 dark:disabled:bg-slate-800 dark:disabled:text-slate-500',
  ghost: 'border border-slate-300 bg-slate-100 text-slate-800 shadow-sm hover:border-slate-400 hover:bg-slate-200 hover:text-slate-950 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-500 dark:hover:bg-slate-700 dark:hover:text-white dark:disabled:border-slate-700 dark:disabled:bg-slate-900 dark:disabled:text-slate-500',
  outline: 'border border-slate-300 bg-slate-100 text-slate-800 shadow-sm hover:border-slate-400 hover:bg-slate-200 hover:text-slate-900 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-500 dark:hover:bg-slate-700 dark:hover:text-white dark:disabled:border-slate-700 dark:disabled:bg-slate-900 dark:disabled:text-slate-600',
  primary: 'bg-brand-600 text-white hover:bg-brand-700 disabled:bg-slate-200 disabled:text-slate-500',
  success: 'bg-emerald-600 text-white hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-500',
  warning: 'bg-amber-500 text-white hover:bg-amber-600 disabled:bg-slate-200 disabled:text-slate-500',
} as const;

const sizeClass = {
  sm: 'min-h-8 px-3 py-1.5 text-xs',
  md: 'min-h-9 px-3.5 py-2 text-sm',
  lg: 'min-h-11 px-5 py-2.5 text-sm',
} as const;

type ButtonProps = ComponentPropsWithoutRef<'button'> & {
  size?: keyof typeof sizeClass;
  variant?: keyof typeof variantClass;
};

export function Button({
  className,
  size = 'md',
  type = 'button',
  variant = 'primary',
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex min-h-9 min-w-0 items-center justify-center gap-2 rounded-xl font-bold leading-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60',
        variantClass[variant],
        sizeClass[size],
        className,
      )}
      type={type}
      {...props}
    />
  );
}
