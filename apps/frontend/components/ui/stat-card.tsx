import Link from 'next/link';
import { cn } from '../../lib/cn';
import { formatNumber } from '../../lib/format';

/**
 * Reusable stat/metric card component for dashboards.
 * Consolidates patterns from TeacherMiniStat, SnapshotMetric, and MetricCard.
 *
 * @example
 * // Regular variant (SnapshotMetric style)
 * <StatCard label="Agenda" value={10} detail="5 selesai" />
 *
 * // Compact variant (TeacherMiniStat style)
 * <StatCard label="Agenda harian" value={10} variant="compact" href="/teacher/attendance" />
 */
export function StatCard({
  label,
  value,
  detail,
  tone = 'neutral',
  variant = 'regular',
  href,
  className,
}: {
  label: string;
  value: number;
  detail?: string;
  tone?: 'neutral' | 'primary' | 'success' | 'warning' | 'danger';
  variant?: 'compact' | 'regular';
  href?: string;
  className?: string;
}) {
  const toneClass = {
    neutral:
      'border-slate-200 bg-slate-50 text-slate-700 dark:border-[var(--border)] dark:bg-[var(--surface-soft)] dark:text-[var(--text)]',
    primary:
      'border-blue-100 bg-blue-50 text-brand-700 dark:border-blue-400/20 dark:bg-blue-400/10 dark:text-blue-100',
    success:
      'border-emerald-100 bg-emerald-50 text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-100',
    warning:
      'border-amber-100 bg-amber-50 text-amber-700 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-100',
    danger:
      'border-rose-100 bg-rose-50 text-rose-700 dark:border-rose-400/20 dark:bg-rose-400/10 dark:text-rose-100',
  }[tone];

  const variantClasses = {
    compact: 'rounded-xl px-2.5 py-1.5',
    regular: 'rounded-xl p-3',
  }[variant];

  const content =
    variant === 'compact' ? (
      <>
        <p className="text-lg font-black leading-none">{formatNumber(value)}</p>
        <p className="mt-0.5 text-[10px] font-black leading-tight">{label}</p>
      </>
    ) : (
      <>
        <p className="text-[11px] font-bold text-muted">{label}</p>
        <p className="mt-1 text-xl font-black tabular-nums text-slate-900 dark:text-[var(--text)]">
          {formatNumber(value)}
        </p>
        {detail ? (
          <p className="mt-1 text-[11px] font-semibold text-muted">{detail}</p>
        ) : null}
      </>
    );

  const baseClasses = cn(
    variantClasses,
    toneClass,
    href &&
      'transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2',
    className
  );

  return href ? (
    <Link
      aria-label={label + ': ' + value + (detail ? '. ' + detail : '') + '. Buka detail terkait'}
      className={baseClasses}
      href={href}
    >
      {content}
    </Link>
  ) : (
    <div className={baseClasses}>{content}</div>
  );
}
