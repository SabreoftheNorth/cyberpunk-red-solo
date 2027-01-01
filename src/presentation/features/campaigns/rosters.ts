import {
  BookOpen,
  Clapperboard,
  Clock3,
  Crosshair,
  ListChecks,
  Users,
} from 'lucide-react';
import type { CampaignId } from '@domain/shared';

export const sections = {
  missions: Crosshair,
  objectives: ListChecks,
  scenes: Clapperboard,
  participants: Users,
  chapters: BookOpen,
  sessions: Clock3,
};
export type Section = keyof typeof sections;
export const sectionNames = Object.keys(sections) as Section[];
export function rosterPath(id: CampaignId, section: Section, focus?: string) {
  return (
    '/campaigns/' +
    encodeURIComponent(id) +
    '/' +
    section +
    (focus ? '?record=' + encodeURIComponent(focus) : '')
  );
}
export interface RosterNavigation {
  selected: boolean;
  focus: string | null;
  go: (section: Section, id?: string) => void;
  overview: () => void;
  library: () => void;
}
