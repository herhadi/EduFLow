import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  Database,
  Download,
  FileCheck2,
  FileText,
  History,
  HeartHandshake,
  Home,
  Mail,
  MoreHorizontal,
  Presentation,
  ShieldCheck,
  School,
  Upload,
  UserCog,
  UserRound,
  UsersRound,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import { getRoleGreetingLabels } from '../dashboards/dashboard-types';
import { cn } from '../../lib/cn';
import {
  getNavigationRoleGroups,
  getSectionFromPath,
  type NavigationItem,
} from '../../lib/navigation.config';
import { clearBrowserSession } from '../../lib/session';
import { NotificationBadge } from '../ui/notification-badge';
import { ThemeToggle } from '../ui/theme-toggle';
import { isBottomNavItemActive, type ShellUser } from './mobile-shell-utils';

export function MobileGreeting({ currentUser }: { currentUser: ShellUser }) {
  const displayName =
    currentUser?.name ?? currentUser?.username ?? 'Pengguna EduFlow';
  const displayRole = getRoleGreetingLabels(currentUser?.roles ?? []).join(
    ', '
  );

  return (
    <div className="surface-card mb-3 rounded-[1.5rem] px-4 py-3 min-[390px]:hidden">
      <p className="text-xs font-bold text-muted">Sedang login sebagai</p>
      <p className="mt-1 truncate text-sm font-black text-brand-700">
        Hai, {displayName}
      </p>
      <p className="mt-1 truncate text-[0.65rem] font-bold text-muted">
        {displayRole}
      </p>
    </div>
  );
}

export function AppTopBar({ currentUser }: { currentUser: ShellUser }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function closeMenu(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }

    document.addEventListener('mousedown', closeMenu);
    return () => document.removeEventListener('mousedown', closeMenu);
  }, []);

  async function handleLogout() {
    const refreshToken = localStorage.getItem('refreshToken');

    if (refreshToken) {
      try {
        await api.logout(refreshToken);
      } catch {
        // Token tetap dibersihkan di browser agar user keluar dari perangkat ini.
      }
    }

    clearBrowserSession();
    window.location.href = '/login';
  }

  const displayName =
    currentUser?.name ?? currentUser?.username ?? 'Pengguna EduFlow';
  const displayRole = getRoleGreetingLabels(currentUser?.roles ?? []).join(
    ', '
  );

  return (
    <header className="app-topbar px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-3 backdrop-blur-xl sm:px-6">
      <div className="flex items-center justify-between gap-3">
        <Link className="flex items-center gap-3" href="/">
          <span className="grid size-10 place-items-center overflow-hidden rounded-2xl border border-blue-100 bg-white p-1">
            <Image
              alt="Logo sekolah"
              className="h-full w-full object-contain"
              height={32}
              priority
              sizes="32px"
              src="/logo_sekolah.webp"
              width={32}
            />
          </span>
          <span>
            <span className="block text-base font-black leading-none text-ink">
              EduFlow
            </span>
            <span className="mt-1 block text-xs font-semibold text-muted">
              KBM Monitoring
            </span>
          </span>
        </Link>
        <div className="flex min-w-0 items-center gap-2">
          <div className="user-chip hidden min-w-0 rounded-2xl px-3 py-2 text-right min-[390px]:block">
            <p className="max-w-48 truncate text-xs font-black text-brand-700">
              Hai, {displayName}
            </p>
            <p className="max-w-48 truncate text-[0.65rem] font-bold text-slate-700 dark:text-slate-300">
              {displayRole}
            </p>
          </div>
          <div className="hidden sm:block">
            <ThemeToggle compact />
          </div>
          <button
            className="hidden rounded-full bg-red-600 px-3 py-2 text-xs font-black text-white transition hover:bg-red-700 sm:block"
            onClick={() => void handleLogout()}
            type="button"
          >
            Keluar
          </button>
          <div className="relative isolate sm:hidden" ref={menuRef}>
            <button
              aria-expanded={menuOpen}
              aria-label="Buka menu pengguna"
              className="secondary-button grid min-h-0 size-8 place-items-center rounded-full p-0 text-base font-black"
              onClick={() => setMenuOpen((current) => !current)}
              type="button"
            >
              ⋮
            </button>
            {menuOpen ? (
              <div className="surface-card absolute right-0 top-[calc(100%+0.5rem)] z-[220] grid w-20 gap-2.5 rounded-xl p-1.5 shadow-xl">
                <div className="grid h-8 place-items-center rounded-lg border border-blue-100 bg-white/70 dark:border-[var(--border)] dark:bg-[var(--surface-soft)]">
                  <ThemeToggle compact showLabel={false} />
                </div>
                <button
                  className="h-8 w-full rounded-lg bg-red-600 px-2 text-center text-xs font-black text-white transition hover:bg-red-700"
                  onClick={() => void handleLogout()}
                  type="button"
                >
                  Keluar
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}

export function BottomNavigation({
  notificationBadgeCount,
  pathname,
  roles,
}: {
  notificationBadgeCount: number;
  pathname: string;
  roles: string[];
}) {
  const allRoleGroups = getNavigationRoleGroups(roles);
  const roleGroups = allRoleGroups.filter((group) => group.role !== 'shared');
  const sharedGroup = allRoleGroups.find((group) => group.role === 'shared');
  const [roleOrders, setRoleOrders] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(roleGroups.map((group) => [group.role, group.items.map((item) => item.href)]))
  );
  const [openMoreHref, setOpenMoreHref] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [expandedRole, setExpandedRole] = useState<string | null>(
    roleGroups.length === 1 ? roleGroups[0]?.role ?? null : null
  );
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const navRef = useRef<HTMLDivElement>(null);
  const section = getSectionFromPath(pathname);

  useEffect(() => {
    const defaults = Object.fromEntries(roleGroups.map((group) => [
      group.role, group.items.map((item) => item.href),
    ]));
    setRoleOrders(defaults);
    let active = true;
    api.getMyNavigation().then(({ data }) => {
      if (!active || !data) return;
      const next = { ...defaults };
      for (const group of roleGroups) {
        const saved = data[group.role];
        if (!Array.isArray(saved)) continue;
        const allowed = new Set(group.items.map((item) => item.href));
        const ordered = saved.filter((href) => allowed.has(href));
        const used = new Set(ordered);
        next[group.role] = [...ordered, ...group.items.map((item) => item.href).filter((href) => !used.has(href))];
      }
      setRoleOrders(next);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [roles.join('|')]);

  const roleOrderedItems = roleGroups.flatMap((group) => {
    const byHref = new Map(group.items.map((item) => [item.href, item]));
    return (roleOrders[group.role] ?? group.items.map((item) => item.href))
      .map((href) => byHref.get(href)).filter((item): item is NavigationItem => Boolean(item));
  });
  const secondaryHomeHrefs = new Set(roleGroups.slice(1).map((group) => group.items[0]?.href).filter(Boolean));
  const primary = roleOrderedItems.filter((item) => !secondaryHomeHrefs.has(item.href)).slice(0, 4);
  const primaryHrefs = new Set(primary.map((item) => item.href));
  const more = [
    ...roleOrderedItems.filter((item) => !primaryHrefs.has(item.href)),
    ...(sharedGroup?.items ?? []),
  ];
  const layout = { primary, more };
  useEffect(() => {
    setOpenMoreHref(null);
  }, [pathname]);

  useEffect(() => {
    function closeMenu(event: MouseEvent) {
      if (!navRef.current?.contains(event.target as Node))
        setOpenMoreHref(null);
    }
    document.addEventListener('mousedown', closeMenu);
    return () => document.removeEventListener('mousedown', closeMenu);
  }, []);

  const visibleItems: NavigationItem[] = [
    ...layout.primary,
    ...(layout.more.length
      ? [
          {
            href: '/more',
            label: 'Lainnya',
            icon: 'more',
            children: layout.more,
          },
        ]
      : []),
  ];

  function reorderRoleItem(role: string, href: string, direction: -1 | 1) {
    setRoleOrders((current) => {
      const list = [...(current[role] ?? [])];
      const index = list.indexOf(href);
      const nextIndex = index + direction;
      // Beranda setiap role tetap menjadi item pertama dan tidak dapat dipindahkan.
      if (index <= 0 || nextIndex <= 0 || nextIndex >= list.length) return current;
      [list[index], list[nextIndex]] = [list[nextIndex], list[index]];
      return { ...current, [role]: list };
    });
  }

  async function saveLayout() {
    setSaving(true);
    setSaveError('');
    try {
      for (const group of roleGroups) {
        await api.updateMyNavigation({
          role: group.role, order: roleOrders[group.role] ?? group.items.map((item) => item.href),
        });
      }
      setEditing(false);
      setOpenMoreHref(null);
    } catch {
      setSaveError('Susunan belum tersimpan. Periksa koneksi lalu coba lagi.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <nav aria-label="Navigasi utama" className="mobile-bottom-nav md:w-1/2">
      <div
        ref={navRef}
        className="mobile-bottom-nav-inner"
        style={{
          gridTemplateColumns: `repeat(${visibleItems.length}, minmax(0, 1fr))`,
        }}
      >
        {visibleItems.map((item, index) => {
          const active = isBottomNavItemActive({
            href: item.href,
            pathname,
            section,
            children: item.children,
          });
          const open = openMoreHref === item.href;
          const toneClass = getBottomNavToneClass(index);
          return (
            <div className="relative" key={item.href}>
              {item.children?.length ? (
                <>
                  <button
                    aria-expanded={open}
                    className={cn(
                      'mobile-bottom-nav-item',
                      toneClass,
                      (active || open) && 'mobile-bottom-nav-item-active'
                    )}
                    onClick={() =>
                      setOpenMoreHref((current) =>
                        current === item.href ? null : item.href
                      )
                    }
                    type="button"
                  >
                    <BottomNavContent
                      item={item}
                      notificationBadgeCount={notificationBadgeCount}
                    />
                  </button>
                  {open ? (
                    <MoreNavigationMenu
                      items={item.children}
                      notificationBadgeCount={notificationBadgeCount}
                      pathname={pathname}
                      section={section}
                      toneClass={toneClass}
                      onCustomize={() => {
                        setEditing(true);
                        setOpenMoreHref(null);
                      }}
                    />
                  ) : null}
                </>
              ) : (
                <Link
                  className={cn(
                    'mobile-bottom-nav-item',
                    toneClass,
                    active && 'mobile-bottom-nav-item-active'
                  )}
                  href={item.href}
                >
                  <BottomNavContent
                    item={item}
                    notificationBadgeCount={notificationBadgeCount}
                  />
                </Link>
              )}
            </div>
          );
        })}
      </div>
      {editing ? (
        <div className="pointer-events-auto fixed inset-0 z-[500] flex items-end justify-center bg-black/50 p-3 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="mobile-nav-editor-title">
          <section className="surface-card max-h-[85dvh] w-full max-w-xl overflow-y-auto rounded-2xl p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 id="mobile-nav-editor-title" className="text-base font-black text-ink">Atur Navigasi per Role</h2>
                <p className="text-xs text-muted">Urutan menu disimpan terpisah untuk setiap role. Beranda tiap role tetap di posisi pertama.</p>
              </div>
              <button aria-label="Tutup pengaturan navigasi" title="Tutup" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-300 bg-red-50 text-red-700 transition hover:border-red-400 hover:bg-red-100 dark:border-red-500/70 dark:bg-red-950/60 dark:text-red-300 dark:hover:border-red-400 dark:hover:bg-red-900/70" onClick={() => setEditing(false)} type="button"><X size={19} strokeWidth={3} aria-hidden="true" /></button>
            </div>
            <div className="grid gap-3">
              {roleGroups.map((group) => {
                const ordered = roleOrders[group.role] ?? group.items.map((item) => item.href);
                const byHref = new Map(group.items.map((item) => [item.href, item]));
                const items = ordered.map((href) => byHref.get(href)).filter((item): item is NavigationItem => Boolean(item));
                return (
                  <section key={group.role} className="rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-3">
                    <button
                      aria-expanded={expandedRole === group.role}
                      aria-controls={`mobile-nav-role-${group.role}`}
                      className="flex w-full items-center justify-between gap-2 text-left"
                      onClick={() => setExpandedRole((current) => current === group.role ? null : group.role)}
                      type="button"
                    >
                      <span className="text-sm font-bold text-ink">{group.label}</span>
                      <span className="flex items-center gap-2">
                        <span className="text-xs text-muted">{items.length} menu</span>
                        <ChevronDown size={16} className={cn('text-muted transition-transform', expandedRole === group.role && 'rotate-180')} aria-hidden="true" />
                      </span>
                    </button>
                    {expandedRole === group.role ? <div id={`mobile-nav-role-${group.role}`} className="mt-3 grid gap-2">
                      {items.map((entry, index) => (
                        <div key={entry.href} className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-sm text-ink">
                          <span className="min-w-0 flex-1 truncate font-semibold">{entry.label}</span>
                          {index === 0 ? <span className="text-[10px] text-muted">Beranda · Tetap</span> : (
                            <div className="flex items-center gap-1">
                              <button aria-label={`Pindahkan ${entry.label} ke atas`} className="secondary-button rounded-md px-1.5 py-1 text-[10px]" disabled={index === 1} onClick={() => reorderRoleItem(group.role, entry.href, -1)} type="button">Naik</button>
                              <button aria-label={`Pindahkan ${entry.label} ke bawah`} className="secondary-button rounded-md px-1.5 py-1 text-[10px]" disabled={index === items.length - 1} onClick={() => reorderRoleItem(group.role, entry.href, 1)} type="button">Turun</button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div> : null}
                  </section>
                );
              })}
              {sharedGroup ? <p className="rounded-lg border border-dashed border-[var(--border)] p-3 text-xs text-muted"><strong>Fitur Sekolah</strong> — menu global seperti Bagan Organisasi dan Kalender Pendidikan selalu ditampilkan setelah seluruh menu role dan tidak termasuk preferensi role.</p> : null}
            </div>
            <p className="mt-3 text-xs text-muted">Navbar menggabungkan menu berdasarkan prioritas role. Empat menu pertama tampil langsung; sisanya berada di Lainnya.</p>
            {saveError ? <p className="mt-2 text-sm font-semibold text-red-600">{saveError}</p> : null}
            <div className="mt-4 flex justify-end gap-2">
              <button className="rounded-lg border-2 border-slate-400 bg-slate-200 px-4 py-2 text-sm font-bold text-slate-900 transition hover:border-slate-500 hover:bg-slate-300 dark:border-slate-400 dark:bg-slate-600 dark:text-white dark:hover:border-slate-300 dark:hover:bg-slate-500" onClick={() => setEditing(false)} type="button">Batal</button>
              <button className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-green-700 dark:hover:bg-green-600" disabled={saving || roleGroups.length === 0} onClick={() => void saveLayout()} type="button">{saving ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </section>
        </div>
      ) : null}
    </nav>
  );
}

function BottomNavContent({
  item,
  notificationBadgeCount,
}: {
  item: NavigationItem;
  notificationBadgeCount: number;
}) {
  return (
    <>
      <span className="mobile-bottom-nav-icon">
        <NavigationIcon icon={item.icon} />
        {item.badge === 'notifications' ? (
          <NotificationBadge count={notificationBadgeCount} />
        ) : null}
      </span>
      <span className="mobile-bottom-nav-label">{item.label}</span>
    </>
  );
}

function MoreNavigationMenu({
  items,
  notificationBadgeCount,
  pathname,
  section,
  toneClass,
  onCustomize,
}: {
  items: NavigationItem[];
  notificationBadgeCount: number;
  pathname: string;
  section: string | null;
  toneClass: string;
  onCustomize: () => void;
}) {
  const menuRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const menu = menuRef.current;
    const activeItem = menu?.querySelector<HTMLElement>('[data-active-menu-item="true"]');
    if (!menu || !activeItem) return;

    // offsetTop tidak selalu relatif terhadap menu (tergantung offsetParent).
    // Gunakan posisi visual agar perhitungan tetap benar setiap menu dipasang ulang.
    const menuRect = menu.getBoundingClientRect();
    const activeRect = activeItem.getBoundingClientRect();
    const itemTop = activeRect.top - menuRect.top + menu.scrollTop;
    const targetTop = itemTop - (menu.clientHeight - activeItem.clientHeight) / 2;
    menu.scrollTop = Math.max(0, Math.min(targetTop, menu.scrollHeight - menu.clientHeight));
  }, [pathname, items]);

  return (
    <div className="mobile-bottom-nav-menu" ref={menuRef}>
      <button
        className="mb-2 w-full rounded-lg border border-blue-700 bg-blue-700 px-3 py-2 text-center text-xs font-bold text-white transition-colors hover:bg-blue-800 dark:border-blue-600 dark:bg-blue-800 dark:hover:bg-blue-700"
        onClick={onCustomize}
        type="button"
      >
        Atur Navigasi
      </button>
      <div className="grid gap-1">
        {items.map((child, index) => {
          const active = isBottomNavItemActive({
            href: child.href,
            pathname,
            section,
            children: child.children,
          });
          const itemToneClass = getBottomNavToneClass(index);

          return (
            <div className="grid gap-1" key={child.href}>
              {child.group && (index === 0 || items[index - 1]?.group !== child.group) ? (
                <p className="px-2 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-muted">
                  {child.group}
                </p>
              ) : null}
              <Link
                className={cn(
                  'mobile-bottom-nav-menu-item',
                  itemToneClass,
                  active && 'mobile-bottom-nav-menu-item-active'
                )}
                data-active-menu-item={active ? 'true' : undefined}
                href={child.href}
              >
                <span className="mobile-bottom-nav-menu-icon">
                  <NavigationIcon icon={child.icon} />
                  {child.badge === 'notifications' ? (
                    <NotificationBadge count={notificationBadgeCount} />
                  ) : null}
                </span>
                <span className="min-w-0 flex-1 whitespace-normal break-words leading-snug" title={child.label}>{child.label}</span>
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function getBottomNavToneClass(index: number) {
  const tones = [
    'mobile-bottom-nav-tone-blue',
    'mobile-bottom-nav-tone-emerald',
    'mobile-bottom-nav-tone-cyan',
    'mobile-bottom-nav-tone-amber',
    'mobile-bottom-nav-tone-violet',
  ];

  return tones[index % tones.length];
}

function NavigationIcon({ icon }: { icon?: string }) {
  const Icon = icon ? navigationIcons[icon] : null;

  if (Icon) {
    return <Icon aria-hidden="true" className="size-4" strokeWidth={2.4} />;
  }

  if (icon === 'telegram') {
    return (
      <svg
        aria-hidden="true"
        className="size-4"
        fill="none"
        viewBox="0 0 24 24"
      >
        <path
          d="M20.5 4.5 3.8 11.2c-.9.4-.9 1.6.1 1.9l4.2 1.3 1.6 5c.3.9 1.5 1.1 2 .3l2.4-3.1 4.5 3.3c.8.6 1.9.1 2.1-.9l2-13c.2-1-.8-1.8-1.7-1.5Z"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
        <path
          d="m8.2 14.4 8.4-6.1-6.9 8.2"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
      </svg>
    );
  }

  return <>{icon}</>;
}

const navigationIcons: Record<string, typeof Home> = {
  access: UserCog,
  calendar: CalendarDays,
  school: School,
  activity: Activity,
  attendance: CheckSquare,
  audit: ShieldCheck,
  'clipboard-check': ClipboardCheck,
  'clipboard-list': ClipboardList,
  database: Database,
  document: FileText,
  download: Download,
  grades: BarChart3,
  history: History,
  'heart-handshake': HeartHandshake,
  home: Home,
  kbm: BookOpen,
  message: Mail,
  more: MoreHorizontal,
  permit: FileCheck2,
  profile: UserRound,
  report: BarChart3,
  review: ClipboardCheck,
  schedule: CalendarDays,
  students: UsersRound,
  teacher: Presentation,
  upload: Upload,
};
