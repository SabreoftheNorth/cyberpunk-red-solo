import { create } from 'zustand';

export type DisplayDensity = 'comfortable' | 'compact';

export interface WorkspaceState {
  readonly sidebarCollapsed: boolean;
  readonly mobileNavigationOpen: boolean;
  readonly density: DisplayDensity;

  setSidebarCollapsed: (collapsed: boolean) => void;

  toggleSidebar: () => void;

  setMobileNavigationOpen: (open: boolean) => void;

  setDensity: (density: DisplayDensity) => void;

  resetWorkspace: () => void;
}

const INITIAL_STATE = {
  sidebarCollapsed: false,
  mobileNavigationOpen: false,
  density: 'comfortable',
} as const;

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  ...INITIAL_STATE,

  setSidebarCollapsed: (collapsed) =>
    set({
      sidebarCollapsed: collapsed,
    }),

  toggleSidebar: () =>
    set((state) => ({
      sidebarCollapsed: !state.sidebarCollapsed,
    })),

  setMobileNavigationOpen: (open) =>
    set({
      mobileNavigationOpen: open,
    }),

  setDensity: (density) => set({ density }),

  resetWorkspace: () => set(INITIAL_STATE),
}));
