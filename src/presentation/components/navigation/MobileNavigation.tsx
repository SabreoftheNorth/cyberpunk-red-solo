import { Dialog } from '@presentation/components/overlays/Dialog';

import { useWorkspaceStore } from '@presentation/stores/workspace-store';

import { CampaignContext } from './CampaignContext';

import { SidebarNavigation } from './SidebarNavigation';

export function MobileNavigation() {
  const open = useWorkspaceStore((state) => state.mobileNavigationOpen);

  const setOpen = useWorkspaceStore((state) => state.setMobileNavigationOpen);

  function close() {
    setOpen(false);
  }

  return (
    <Dialog open={open} title="Workspace navigation" onClose={close}>
      <div className="shell-mobile-navigation">
        <CampaignContext />

        <SidebarNavigation onNavigate={close} />
      </div>
    </Dialog>
  );
}
