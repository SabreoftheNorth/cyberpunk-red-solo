import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';

import { IconButton } from '@presentation/components/ui/IconButton';

import { useWorkspaceStore } from '@presentation/stores/workspace-store';

import { CampaignContext } from './CampaignContext';

import { SidebarNavigation } from './SidebarNavigation';

export function AppSidebar() {
  const collapsed = useWorkspaceStore((state) => state.sidebarCollapsed);

  const toggleSidebar = useWorkspaceStore((state) => state.toggleSidebar);

  return (
    <aside
      id="desktop-sidebar"
      className="shell-sidebar"
      aria-label="Workspace sidebar"
    >
      <div className="shell-sidebar__context">
        <CampaignContext />
      </div>

      <SidebarNavigation />

      <div className="shell-sidebar__footer">
        <IconButton
          label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          icon={
            collapsed ? (
              <PanelLeftOpen size={18} />
            ) : (
              <PanelLeftClose size={18} />
            )
          }
          variant="ghost"
          onClick={toggleSidebar}
          aria-expanded={!collapsed}
          aria-controls="desktop-sidebar"
        />

        <span className="shell-sidebar__footer-label">
          {collapsed ? 'Expand' : 'Collapse sidebar'}
        </span>
      </div>
    </aside>
  );
}
