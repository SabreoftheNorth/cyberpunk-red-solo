import { Menu, Settings } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { IconButton } from '@presentation/components/ui/IconButton';
import { useWorkspaceStore } from '@presentation/stores/workspace-store';
import { AppBrand } from './AppBrand';
import { AppSidebar } from './AppSidebar';
export function AppHeader() {
  const mobileOpen = useWorkspaceStore((s) => s.mobileNavigationOpen);
  const setOpen = useWorkspaceStore((s) => s.setMobileNavigationOpen);
  return (
    <header className="shell-header" aria-label="Application header">
      <IconButton
        label="Open navigation"
        icon={<Menu size={20} />}
        variant="ghost"
        className="shell-mobile-toggle"
        aria-expanded={mobileOpen}
        onClick={() => setOpen(true)}
      />
      <AppBrand />
      <AppSidebar />
      <NavLink
        to="/settings"
        aria-label="Open settings"
        title="Settings"
        className="shell-header__settings"
      >
        <Settings size={20} />
      </NavLink>
    </header>
  );
}
