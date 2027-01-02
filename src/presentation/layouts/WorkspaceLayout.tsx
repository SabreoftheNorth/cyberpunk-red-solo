import {
  PlayRoute,
  gameplayPath,
  standaloneRoute,
} from '../features/gameplay/play-route';
import { useEffect } from 'react';

import { Outlet, useLocation, useNavigate } from 'react-router-dom';

import { AppHeader } from '@presentation/components/navigation/AppHeader';

import { ContextStrip } from '@presentation/components/navigation/ContextStrip';

import { MobileNavigation } from '@presentation/components/navigation/MobileNavigation';

import { SystemStatusBar } from '@presentation/components/navigation/SystemStatusBar';

import { useWorkspaceStore } from '@presentation/stores/workspace-store';

import { classNames } from '@presentation/utils/class-names';

export function WorkspaceLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const standalone = standaloneRoute(location.pathname, location.search);
  const art = useWorkspaceStore((s) => s.artwork);
  const high = useWorkspaceStore((s) => s.highContrast);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        !e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.repeat ||
        document.querySelector('dialog[open]') ||
        e.defaultPrevented
      )
        return;
      const path = ['/', '/dice', '/oracle', '/tables', '/history'][
        Number(e.key) - 1
      ];
      if (path) {
        e.preventDefault();
        navigate(gameplayPath(path, standalone));
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [navigate, standalone]);

  const collapsed = useWorkspaceStore((state) => state.sidebarCollapsed);

  const density = useWorkspaceStore((state) => state.density);

  const setMobileOpen = useWorkspaceStore(
    (state) => state.setMobileNavigationOpen,
  );

  useEffect(() => {
    setMobileOpen(false);
    const main = document.getElementById('workspace-main');
    if (main) {
      main.scrollTop = 0;
      document.documentElement.scrollTop = 0;
      main.focus({ preventScroll: true });
    }
  }, [location.pathname, location.search, setMobileOpen]);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1040px)');

    function handleChange(event: MediaQueryListEvent) {
      if (event.matches) {
        setMobileOpen(false);
      }
    }

    media.addEventListener('change', handleChange);

    return () => {
      media.removeEventListener('change', handleChange);
    };
  }, [setMobileOpen]);

  return (
    <div
      className={classNames(
        'workspace-shell',
        art && 'with-art',
        high && 'high-contrast',
        collapsed && 'workspace-shell--collapsed',
        density === 'compact' && 'workspace-shell--compact',
      )}
    >
      <a
        href="#workspace-main"
        className="shell-skip-link"
        onClick={(event) => {
          event.preventDefault();

          document.getElementById('workspace-main')?.focus();
        }}
      >
        Skip to main content
      </a>

      <AppHeader />

      <ContextStrip />

      <main id="workspace-main" className="shell-main" tabIndex={-1}>
        <PlayRoute.Provider
          value={{
            standalone,
            setStandalone: (value) =>
              navigate(gameplayPath(location.pathname, value), {
                replace: true,
              }),
          }}
        >
          <Outlet />
        </PlayRoute.Provider>
      </main>

      <SystemStatusBar />

      <MobileNavigation />
    </div>
  );
}
