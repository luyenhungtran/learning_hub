import * as React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  BookOpen,
  Bookmark,
  History,
  LayoutDashboard,
  LibraryBig,
  ListChecks,
  NotebookPen,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { env } from '@/lib/env';

export interface NavEntry {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

export const NAV_ENTRIES: NavEntry[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/courses', label: 'Khoá học của tôi', icon: LibraryBig },
  { to: '/lessons', label: 'Tất cả bài học', icon: BookOpen },
  { to: '/quiz', label: 'Trung tâm kiểm tra', icon: ListChecks },
  { to: '/history', label: 'Lịch sử học tập', icon: History },
  { to: '/bookmarks', label: 'Đánh dấu', icon: Bookmark },
  { to: '/review', label: 'Ôn lại câu sai', icon: ShieldAlert },
  { to: '/notes', label: 'Ghi chú cá nhân', icon: NotebookPen },
  { to: '/settings', label: 'Cài đặt', icon: Settings },
];

const SECONDARY_ENTRIES: NavEntry[] = NAV_ENTRIES.slice(7);

export function NavSidebarContent({
  onNavigate,
  collapsed = false,
}: {
  onNavigate?: () => void;
  collapsed?: boolean;
}) {
  const location = useLocation();
  const primary = NAV_ENTRIES.slice(0, 7);
  const secondary = SECONDARY_ENTRIES;

  const renderEntry = (entry: NavEntry) => {
    const active = entry.end
      ? location.pathname === entry.to
      : location.pathname === entry.to || location.pathname.startsWith(`${entry.to}/`);
    return (
      <NavLink
        key={entry.to}
        to={entry.to}
        end={entry.end}
        onClick={onNavigate}
        title={collapsed ? entry.label : undefined}
        aria-label={collapsed ? entry.label : undefined}
        className={cn(
          'nav-item',
          active && 'nav-item-active',
          collapsed && 'justify-center px-0',
        )}
        aria-current={active ? 'page' : undefined}
      >
        <entry.icon className="size-4 shrink-0" />
        {!collapsed && <span className="truncate">{entry.label}</span>}
      </NavLink>
    );
  };

  return (
    <nav
      className={cn(
        'flex h-full flex-col gap-6 overflow-y-auto py-4',
        collapsed ? 'px-2' : 'px-3',
      )}
      aria-label="Điều hướng chính"
    >
      <div>
        {!collapsed && (
          <p className="px-2.5 pb-1.5 text-2xs font-semibold uppercase tracking-wider text-muted-foreground/70">
            Không gian học tập
          </p>
        )}
        <div className="space-y-0.5">{primary.map(renderEntry)}</div>
      </div>
      <div>
        {!collapsed && (
          <p className="px-2.5 pb-1.5 text-2xs font-semibold uppercase tracking-wider text-muted-foreground/70">
            Cá nhân
          </p>
        )}
        <div className="space-y-0.5">{secondary.map(renderEntry)}</div>
      </div>
      {!collapsed && (
        <div className="mt-auto rounded-lg border border-border bg-surface px-3 py-2.5 text-2xs leading-relaxed text-muted-foreground">
          <p className="font-medium text-foreground">
            {env.backend === 'supabase' ? 'Backend: Supabase' : 'Backend: PostgreSQL cục bộ (PGlite)'}
          </p>
          <p className="mt-0.5">
            {env.backend === 'supabase'
              ? 'Dữ liệu đồng bộ qua tài khoản Supabase của bạn.'
              : 'Chế độ phát triển offline — dữ liệu lưu trên máy này.'}
          </p>
        </div>
      )}
    </nav>
  );
}

export function SidebarLogo({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <NavLink
      to="/"
      className={cn('flex items-center gap-2.5 py-4', collapsed ? 'justify-center px-2' : 'px-4')}
      title={collapsed ? 'LearnHub' : undefined}
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
        LH
      </span>
      {!collapsed && (
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-sm font-semibold">LearnHub</span>
          <span className="truncate text-2xs text-muted-foreground">Không gian học cá nhân</span>
        </span>
      )}
    </NavLink>
  );
}

export { SECONDARY_ENTRIES };
