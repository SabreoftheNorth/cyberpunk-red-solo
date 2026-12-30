import { beforeEach, describe, expect, it } from 'vitest';

import { useWorkspaceStore } from '@presentation/stores/workspace-store';

beforeEach(() => {
  useWorkspaceStore.getState().resetWorkspace();
});

describe('Workspace store', () => {
  it('starts with an expanded sidebar', () => {
    expect(useWorkspaceStore.getState().sidebarCollapsed).toBe(false);
  });

  it('starts with closed mobile navigation', () => {
    expect(useWorkspaceStore.getState().mobileNavigationOpen).toBe(false);
  });

  it('defaults to comfortable density', () => {
    expect(useWorkspaceStore.getState().density).toBe('comfortable');
  });

  it('collapses the sidebar explicitly', () => {
    useWorkspaceStore.getState().setSidebarCollapsed(true);

    expect(useWorkspaceStore.getState().sidebarCollapsed).toBe(true);
  });

  it('toggles the sidebar', () => {
    const store = useWorkspaceStore.getState();

    store.toggleSidebar();

    expect(useWorkspaceStore.getState().sidebarCollapsed).toBe(true);

    store.toggleSidebar();

    expect(useWorkspaceStore.getState().sidebarCollapsed).toBe(false);
  });

  it('opens mobile navigation', () => {
    useWorkspaceStore.getState().setMobileNavigationOpen(true);

    expect(useWorkspaceStore.getState().mobileNavigationOpen).toBe(true);
  });

  it('closes mobile navigation', () => {
    const store = useWorkspaceStore.getState();

    store.setMobileNavigationOpen(true);
    store.setMobileNavigationOpen(false);

    expect(useWorkspaceStore.getState().mobileNavigationOpen).toBe(false);
  });

  it('supports compact density', () => {
    useWorkspaceStore.getState().setDensity('compact');

    expect(useWorkspaceStore.getState().density).toBe('compact');
  });

  it('keeps desktop and mobile navigation independent', () => {
    useWorkspaceStore.getState().setSidebarCollapsed(true);

    expect(useWorkspaceStore.getState().mobileNavigationOpen).toBe(false);
  });

  it('resets all workspace preferences', () => {
    const store = useWorkspaceStore.getState();

    store.setSidebarCollapsed(true);
    store.setMobileNavigationOpen(true);
    store.setDensity('compact');

    store.resetWorkspace();

    expect(useWorkspaceStore.getState()).toMatchObject({
      sidebarCollapsed: false,
      mobileNavigationOpen: false,
      density: 'comfortable',
    });
  });
});
