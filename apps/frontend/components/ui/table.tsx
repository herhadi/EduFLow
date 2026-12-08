import { type ComponentPropsWithoutRef } from 'react';
import { cn } from '../../lib/cn';
export function TableShell({ className, ...props }: ComponentPropsWithoutRef<'div'>) { return <div className={cn('w-full min-w-0 overflow-x-auto overscroll-x-contain rounded-xl border border-[var(--border)] bg-[var(--surface-solid)]', className)} {...props} />; }
export function Table({ className, ...props }: ComponentPropsWithoutRef<'table'>) { return <table className={cn('w-full min-w-full border-collapse text-left text-sm text-[var(--text)] [&_td]:px-3 [&_td]:py-2 [&_th]:px-3 [&_th]:py-2', className)} {...props} />; }
