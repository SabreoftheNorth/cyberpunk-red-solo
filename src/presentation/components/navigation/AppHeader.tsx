import { Menu, Settings } from 'lucide-react';

import { Link, useLocation } from 'react-router-dom';

import { IconButton } from '@presentation/components/ui/IconButton';

import { StatusIndicator } from '@presentation/components/ui/StatusIndicator';

import { getModuleByPath } from '@presentation/routes/module-registry';

import { useWorkspaceStore } from '@presentation/stores/workspace-store';

import { AppBrand } from './AppBrand';

export function AppHeader() {
  const location = useLocation();

  const module = getModuleByPath(location.pathname);

  const mobileOpen = useWorkspaceStore((state) => state.mobileNavigationOpen);

  const setMobileOpen = useWorkspaceStore(
    (state) => state.setMobileNavigationOpen,
  );

  const currentLabel =
    module?.label ??
    (location.pathname === '/design-system'
      ? 'Design System'
      : 'Unknown route');

  return (
    <header className="shell-header" aria-label="Application header">
      <div className="shell-header__identity">
        <IconButton
          label="Open navigation"
          icon={<Menu size={20} />}
          variant="ghost"
          className="shell-mobile-toggle"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(true)}
        />

        <AppBrand />
      </div>

      <div className="shell-header__breadcrumb" aria-label="Current workspace">
        <span>Workspace</span>
        <span aria-hidden="true">/</span>
        <span>{currentLabel}</span>
      </div>

      <div className="shell-header__actions">
        <span className="shell-header__status">
          <StatusIndicator label="Local system" tone="success" />
        </span>

        <Link
          to="/settings"
          aria-label="Open settings"
          title="Settings"
          className="shell-header__settings"
        >
          <Settings size={19} aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
