import { type ComponentPropsWithoutRef } from 'react';
import { cn } from '../../lib/cn';
export function FormField({ children, className, label, hint, ...props }: ComponentPropsWithoutRef<'label'> & { hint?: string; label: string }) { return <label className={cn('grid min-w-0 gap-1.5 text-sm font-semibold text-[var(--text)]', className)} {...props}><span>{label}</span>{children}{hint ? <span className='text-xs font-normal text-[var(--text-soft)]'>{hint}</span> : null}</label>; }
export const fieldClass = 'min-h-10 min-w-0 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] px-3 py-2 text-sm font-normal text-[var(--text)] outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15';
