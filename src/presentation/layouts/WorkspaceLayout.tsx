import { useEffect } from 'react';

import { Outlet, useLocation } from 'react-router-dom';

import { AppHeader } from '@presentation/components/navigation/AppHeader';

import { AppSidebar } from '@presentation/components/navigation/AppSidebar';

import { MobileNavigation } from '@presentation/components/navigation/MobileNavigation';

import { SystemStatusBar } from '@presentation/components/navigation/SystemStatusBar';

import { useWorkspaceStore } from '@presentation/stores/workspace-store';

import { classNames } from '@presentation/utils/class-names';

export function WorkspaceLayout() {
  const location = useLocation();

  const collapsed = useWorkspaceStore((state) => state.sidebarCollapsed);

  const density = useWorkspaceStore((state) => state.density);

  const setMobileOpen = useWorkspaceStore(
    (state) => state.setMobileNavigationOpen,
  );

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, setMobileOpen]);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 901px)');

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

      <AppSidebar />

      <main id="workspace-main" className="shell-main" tabIndex={-1}>
        <Outlet />
      </main>

      <SystemStatusBar />

      <MobileNavigation />
    </div>
  );
}
