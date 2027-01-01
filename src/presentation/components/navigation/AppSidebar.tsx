import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { IconButton } from '@presentation/components/ui/IconButton';
import { useWorkspaceStore } from '@presentation/stores/workspace-store';
import { SidebarNavigation } from './SidebarNavigation';

export function AppSidebar() {
  const collapsed = useWorkspaceStore((s) => s.sidebarCollapsed);
  const toggle = useWorkspaceStore((s) => s.toggleSidebar);
  return (
    <aside
      id="desktop-sidebar"
      className="shell-sidebar"
      aria-label="Workspace sidebar"
    >
      <SidebarNavigation />
      <IconButton
        label={collapsed ? 'Show navigation labels' : 'Compact navigation'}
        title={collapsed ? 'Show navigation labels' : 'Compact navigation'}
        icon={
          collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />
        }
        variant="ghost"
        onClick={toggle}
        aria-expanded={!collapsed}
        aria-controls="desktop-sidebar"
      />
    </aside>
  );
}
