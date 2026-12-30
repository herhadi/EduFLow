import { cn } from '../../lib/cn';

/**
 * Reusable section card component with consistent border and background styling.
 * Consolidates common card patterns found across dashboards.
 *
 * @example
 * <SectionCard title="Ringkasan" description="Data hari ini">
 *   <p>Content here</p>
 * </SectionCard>
 */
export function SectionCard({
  title,
  description,
  children,
  className,
  titleClassName,
  descriptionClassName,
  action,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  titleClassName?: string;
  descriptionClassName?: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200 bg-white p-5 dark:border-[var(--border)] dark:bg-[var(--surface-solid)]',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className={cn('text-base font-black text-slate-900 dark:text-[var(--text)]', titleClassName)}>
            {title}
          </h2>
          {description ? (
            <p className={cn('mt-1 text-sm text-muted', descriptionClassName)}>
              {description}
            </p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="mt-4">{children}</div>
    </div>
  );
}

/**
 * Reusable focus card component for highlighting key areas or priorities.
 * Common pattern in operator and staff dashboards.
 *
 * @example
 * <FocusCard label="Prioritas" text="Tugas utama hari ini" />
 */
export function FocusCard({
  label,
  text,
  className,
}: {
  label: string;
  text: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-blue-100 bg-white p-5 shadow-sm dark:border-[var(--border)] dark:bg-[var(--surface-solid)] dark:shadow-none',
        className
      )}
    >
      <p className="text-base font-black text-slate-900 dark:text-[var(--text)]">{label}</p>
      <p className="mt-2 text-sm leading-6 text-muted">{text}</p>
    </div>
  );
}
