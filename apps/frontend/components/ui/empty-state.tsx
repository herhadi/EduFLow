import { type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '../../lib/cn';
type EmptyStateProps = ComponentPropsWithoutRef<'div'> & { action?: ReactNode; description?: string; title: string };
export function EmptyState({ action, className, description, title, ...props }: EmptyStateProps) { return <div className={cn('min-w-0 rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-soft)] p-3 text-sm', className)} {...props}><p className='font-semibold text-[var(--text)]'>{title}</p>{description ? <p className='mt-1 leading-5 text-[var(--text-soft)]'>{description}</p> : null}{action ? <div className='mt-3'>{action}</div> : null}</div>; }
