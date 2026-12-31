import Image from 'next/image';
import Link from 'next/link';
import { ReactNode } from 'react';
import { ThemeToggle } from '../ui/theme-toggle';

type LoginLayoutProps = {
  portalLabel: string;
  asideEyebrow?: string;
  asideTitle: string;
  asideDescription: string;
  features: [string, string][];
  children: ReactNode;
  footerText?: string;
};

export function LoginLayout({
  portalLabel,
  asideEyebrow,
  asideTitle,
  asideDescription,
  features,
  children,
  footerText = '© 2026 EduFlow. All Rights Reserved.',
}: LoginLayoutProps) {
  return (
    <main className="login-page relative isolate min-h-dvh overflow-hidden px-4 py-5 text-slate-900 sm:py-6">
      <div aria-hidden="true" className="login-backdrop absolute inset-0 -z-20" />
      <div aria-hidden="true" className="login-pattern absolute inset-0 -z-10" />
      <div className="mx-auto flex min-h-[calc(100dvh-2.5rem)] max-w-5xl flex-col sm:min-h-[calc(100dvh-3rem)]">
        <header className="mb-6 flex items-center justify-between gap-3 sm:mb-8">
          <Link className="flex min-w-0 items-center gap-3" href="/">
            <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-2xl border border-white/50 bg-white p-1 shadow-sm">
              <Image alt="Logo sekolah" className="h-full w-full object-contain" height={36} priority sizes="36px" src="/logo_sekolah.webp" width={36} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-lg font-black leading-none text-slate-900 dark:text-white">EduFlow</span>
              <span className="mt-1 block text-xs font-semibold text-brand-700 dark:text-blue-100">{portalLabel}</span>
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle compact />
            <Link className="rounded-full border border-brand-200 bg-white/70 px-3 py-2 text-xs font-black text-brand-700 shadow-sm backdrop-blur transition hover:bg-white dark:border-white/30 dark:bg-white/15 dark:text-white dark:shadow-none dark:hover:bg-white/25 sm:px-4" href="/">← Landing</Link>
          </div>
        </header>

        <div className="grid flex-1 items-center gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(380px,460px)]">
          <aside className="hidden min-w-0 lg:block">
            <div className="max-w-xl">
              {asideEyebrow ? <p className="text-xs font-black uppercase tracking-[0.14em] text-brand-700 dark:text-blue-200">{asideEyebrow}</p> : null}
              <h1 className="mt-3 text-5xl font-black leading-tight tracking-tight text-slate-950 dark:text-white">{asideTitle}</h1>
              <p className="mt-4 max-w-lg text-base font-semibold leading-8 text-slate-600 dark:text-blue-100/90">{asideDescription}</p>
              <div className="mt-8 grid max-w-lg grid-cols-3 gap-3">
                {features.map(([title, description]) => (
                  <div className="rounded-2xl border border-white/70 bg-white/70 p-4 shadow-sm backdrop-blur dark:border-white/20 dark:bg-white/12" key={title}>
                    <p className="text-sm font-black text-slate-900 dark:text-white">{title}</p>
                    <p className="mt-1 text-xs font-semibold leading-5 text-slate-500 dark:text-blue-100/85">{description}</p>
                  </div>
                ))}
              </div>
            </div>
          </aside>

          <div className="mx-auto flex w-full max-w-md flex-col justify-center lg:mx-0 lg:justify-self-end">
            {children}
            <p className="mt-5 text-center text-xs leading-5 text-muted">{footerText}</p>
          </div>
        </div>
      </div>
    </main>
  );
}
