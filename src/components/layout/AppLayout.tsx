import * as React from 'react';
import { useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { AppTopbar } from './AppTopbar';
import { NavSidebarContent, SidebarLogo } from './NavSidebar';

const NAV_COLLAPSED_KEY = 'learnhub:nav-collapsed';

function readCollapsed(): boolean {
  try {
    return window.localStorage.getItem(NAV_COLLAPSED_KEY) === '1';
  } catch {
    return false;
  }
}

/** Lesson routes own their full-width, multi-column layout. */
function isLessonReadingRoute(pathname: string): boolean {
  return /^\/lessons\/[^/]+\/?$/.test(pathname);
}

/**
 * Application shell: sticky sidebar on desktop, slide-over drawer on mobile.
 * Reading routes render edge-to-edge; every other route keeps a comfortable
 * max-width column.
 */
export function AppLayout({ children }: { children: React.ReactNode }) {
  const [navOpen, setNavOpen] = React.useState(false);
  const [navCollapsed, setNavCollapsed] = React.useState(readCollapsed);
  const location = useLocation();
  const fullBleed = isLessonReadingRoute(location.pathname);

  // Close the mobile drawer whenever the route changes.
  React.useEffect(() => {
    setNavOpen(false);
  }, [location.pathname]);

  React.useEffect(() => {
    if (!navOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNavOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navOpen]);

  const toggleNav = React.useCallback(() => {
    setNavCollapsed((previous) => {
      const next = !previous;
      try {
        window.localStorage.setItem(NAV_COLLAPSED_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage failures — the state still works for this session.
      }
      return next;
    });
  }, []);

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar — in normal flow so the reading area can reclaim its width. */}
      <aside
        className="sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-sidebar transition-[width] duration-200 lg:flex"
        style={{ width: navCollapsed ? 64 : 200 }}
      >
        <SidebarLogo collapsed={navCollapsed} />
        <div className="min-h-0 flex-1">
          <NavSidebarContent collapsed={navCollapsed} />
        </div>
      </aside>

      {/* Mobile drawer */}
      {navOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="absolute inset-0 bg-background/70 backdrop-blur-sm"
            onClick={() => setNavOpen(false)}
            aria-hidden
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-border bg-sidebar shadow-2xl animate-slide-up">
            <div className="flex items-center justify-between pr-2">
              <SidebarLogo />
              <button
                type="button"
                onClick={() => setNavOpen(false)}
                className="rounded p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                aria-label="Đóng menu"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <NavSidebarContent onNavigate={() => setNavOpen(false)} />
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <AppTopbar
          onOpenNav={() => setNavOpen(true)}
          navCollapsed={navCollapsed}
          onToggleNav={toggleNav}
        />
        <main className="min-w-0 flex-1">
          {fullBleed ? (
            children
          ) : (
            <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
          )}
        </main>
      </div>
    </div>
  );
}
