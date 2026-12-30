import {
  BookOpen,
  Clock3,
  Database,
  Dice5,
  FolderOpen,
  LayoutDashboard,
  ListChecks,
  MessageCircle,
  Play,
  Settings,
  Table2,
  Target,
} from 'lucide-react';

import type { LucideIcon } from 'lucide-react';

export type ModuleGroup = 'campaign' | 'gameplay' | 'system';

export type ModuleStatus = 'available' | 'planned';

export interface ModuleDefinition {
  readonly id: string;
  readonly label: string;
  readonly path: string;
  readonly description: string;
  readonly group: ModuleGroup;
  readonly icon: LucideIcon;
  readonly status: ModuleStatus;
  readonly targetPhase: number;
  readonly requiresCampaign: boolean;
}

export const MODULES = [
  {
    id: 'overview',
    label: 'Overview',
    path: '/',
    description: 'Your campaign workspace and current progress.',
    group: 'campaign',
    icon: LayoutDashboard,
    status: 'available',
    targetPhase: 1,
    requiresCampaign: false,
  },
  {
    id: 'missions',
    label: 'Missions',
    path: '/missions',
    description: 'Manage chapters, missions, objectives and narrative beats.',
    group: 'campaign',
    icon: ListChecks,
    status: 'planned',
    targetPhase: 1,
    requiresCampaign: true,
  },
  {
    id: 'live-play',
    label: 'Live Play',
    path: '/live-play',
    description: 'Run scenes and sessions from a unified gameplay workspace.',
    group: 'campaign',
    icon: Play,
    status: 'planned',
    targetPhase: 7,
    requiresCampaign: true,
  },
  {
    id: 'journal',
    label: 'Journal',
    path: '/journal',
    description: 'Record campaign events, discoveries and session notes.',
    group: 'campaign',
    icon: BookOpen,
    status: 'planned',
    targetPhase: 7,
    requiresCampaign: true,
  },
  {
    id: 'world',
    label: 'World Database',
    path: '/world',
    description: 'Manage characters, factions, locations and relationships.',
    group: 'campaign',
    icon: Database,
    status: 'planned',
    targetPhase: 5,
    requiresCampaign: true,
  },
  {
    id: 'oracle',
    label: 'Oracle',
    path: '/oracle',
    description: 'Resolve questions and discover uncertain outcomes.',
    group: 'gameplay',
    icon: MessageCircle,
    status: 'planned',
    targetPhase: 2,
    requiresCampaign: false,
  },
  {
    id: 'dice',
    label: 'Dice & Checks',
    path: '/dice',
    description: 'Roll dice and resolve Cyberpunk RED skill checks.',
    group: 'gameplay',
    icon: Dice5,
    status: 'planned',
    targetPhase: 2,
    requiresCampaign: false,
  },
  {
    id: 'tables',
    label: 'Random Tables',
    path: '/tables',
    description: 'Explore reusable random tables and content packs.',
    group: 'gameplay',
    icon: Table2,
    status: 'planned',
    targetPhase: 3,
    requiresCampaign: false,
  },
  {
    id: 'challenges',
    label: 'Challenges',
    path: '/challenges',
    description: 'Manage investigations and social challenges.',
    group: 'gameplay',
    icon: Target,
    status: 'planned',
    targetPhase: 6,
    requiresCampaign: true,
  },
  {
    id: 'clocks',
    label: 'Clocks',
    path: '/clocks',
    description: 'Track developing situations and solo-play clocks.',
    group: 'gameplay',
    icon: Clock3,
    status: 'planned',
    targetPhase: 6,
    requiresCampaign: true,
  },
  {
    id: 'campaigns',
    label: 'Campaign Manager',
    path: '/campaigns',
    description: 'Create, select and manage local campaigns.',
    group: 'system',
    icon: FolderOpen,
    status: 'available',
    targetPhase: 1,
    requiresCampaign: false,
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/settings',
    description: 'Configure your local Solo Companion workspace.',
    group: 'system',
    icon: Settings,
    status: 'available',
    targetPhase: 0,
    requiresCampaign: false,
  },
] as const satisfies readonly ModuleDefinition[];

export type ModuleId = (typeof MODULES)[number]['id'];

export const NAVIGATION_GROUPS = [
  { id: 'campaign', label: 'Campaign' },
  { id: 'gameplay', label: 'Gameplay' },
  { id: 'system', label: 'System' },
] as const;

export function getModulesByGroup(
  group: ModuleGroup,
): readonly ModuleDefinition[] {
  return MODULES.filter((module) => module.group === group);
}

export function getModuleById(id: string): ModuleDefinition | undefined {
  return MODULES.find((module) => module.id === id);
}

export function getModuleByPath(path: string): ModuleDefinition | undefined {
  const normalized = path.replace(/\/+$/, '') || '/';

  return MODULES.find((module) => module.path === normalized);
}
