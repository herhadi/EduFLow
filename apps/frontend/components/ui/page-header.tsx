import Link from 'next/link';
import { type ReactNode } from 'react';
export function PageHeader({ action, backHref = '/dashboard', description, eyebrow, showBackLink = true, title }: { action?: ReactNode; backHref?: string; description: string; eyebrow: string; showBackLink?: boolean; title: string }) {
  return <header className='page-hero relative w-full min-w-0 rounded-2xl border p-3 sm:p-4'>
    <div className='mb-1.5 flex flex-wrap items-center justify-between gap-2'><p className='text-[11px] font-bold tracking-wide text-brand-700 uppercase dark:text-blue-300'>{eyebrow}</p>{showBackLink ? <Link className='secondary-button inline-flex min-h-8 rounded-lg px-2.5 py-1 text-xs font-semibold' href={backHref}>← Kembali ke dashboard</Link> : null}</div>
    <div className='min-w-0'><h1 className='my-1 text-xl font-bold leading-tight text-[var(--text)] sm:text-2xl'>{title}</h1><p className='max-w-4xl text-sm leading-5 text-[var(--text-soft)]'>{description}</p>{action ? <div className='mt-3 flex min-w-0 flex-wrap items-center gap-2'>{action}</div> : null}</div>
  </header>;
}