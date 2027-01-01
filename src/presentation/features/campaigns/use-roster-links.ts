import { useEffect, useState } from 'react';
import type { CampaignId } from '@domain/shared';
import type { Chapter } from '@domain/narrative/chapters';
import type { Mission } from '@domain/narrative/missions';
import type { Scene } from '@domain/narrative/scenes';
import type { Session } from '@domain/narrative/sessions';
import type { Objective } from '@domain/narrative/objectives';
import type { CampaignParticipant } from '@domain/campaign/participants';
import { createQuery } from '@application/queries/query';
import { applicationSuccess } from '@application/shared/application-result';
import { useApplication } from '@presentation/providers/use-application';
import type { NarrativeSelection } from '@application/campaign/workspace/narrative-workspace';
import type { Section } from './rosters';

export type RecordItem =
  Mission | Chapter | Objective | Scene | Session | CampaignParticipant;
export function titleOf(row: RecordItem) {
  return 'name' in row ? row.name : row.title;
}
interface Related {
  missions: readonly Mission[];
  objectives: readonly Objective[];
  chapters: readonly Chapter[];
  scenes: readonly Scene[];
  participants: readonly CampaignParticipant[];
  sessions: readonly Session[];
  selection: NarrativeSelection | null;
}
export function useRosterLinks(
  campaignId: CampaignId,
  section: Section,
  selected: boolean,
  records: readonly RecordItem[] | null,
  chapters?: readonly Chapter[],
  missions?: readonly Mission[],
  scenes?: readonly Scene[],
) {
  const app = useApplication();
  const [state, setState] = useState<{
    source?: readonly RecordItem[];
    data?: Related;
    error?: string;
  }>({});
  useEffect(() => {
    if (!records) return;
    let active = true;
    const context = () => app.executionContexts.create();
    // The active list belongs to its roster. Read only the other lists for counts and links.
    const skip = applicationSuccess([] as const);
    async function read() {
      const [m, o, c, s, p, t, w] = await Promise.all([
        missions
          ? applicationSuccess(missions)
          : section === 'missions'
            ? skip
            : app.missionServices.queries.list.execute(
                createQuery('mission.list', { campaignId }),
                context(),
              ),
        section === 'objectives'
          ? skip
          : app.objectiveServices.queries.list.execute(
              createQuery('objective.list', { campaignId }),
              context(),
            ),
        chapters
          ? applicationSuccess(chapters)
          : section === 'chapters'
            ? skip
            : app.chapterServices.queries.list.execute(
                createQuery('chapter.list', { campaignId }),
                context(),
              ),
        scenes
          ? applicationSuccess(scenes)
          : section === 'scenes'
            ? skip
            : app.sceneServices.queries.list.execute(
                createQuery('scene.list', { campaignId }),
                context(),
              ),
        section === 'participants'
          ? skip
          : app.participantServices.queries.list.execute(
              createQuery('participant.list', { campaignId }),
              context(),
            ),
        section === 'sessions'
          ? skip
          : app.sessionServices.queries.list.execute(
              createQuery('session.list', { campaignId }),
              context(),
            ),
        selected
          ? app.narrativeWorkspace.get(campaignId)
          : applicationSuccess(null),
      ]);
      if (!active || !records) return;
      if (!m.ok || !o.ok || !c.ok || !s.ok || !p.ok || !t.ok) throw Error();
      setState({
        source: records,
        data: {
          missions: m.value,
          objectives: o.value,
          chapters: c.value,
          scenes: s.value,
          participants: p.value,
          sessions: t.value,
          selection: w.ok ? (w.value?.selection ?? null) : null,
        },
        ...(!w.ok ? { error: w.error.message } : {}),
      });
    }
    void read().catch(() => {
      if (active)
        setState({
          source: records,
          error: 'Linked records unavailable. Refresh to retry.',
        });
    });
    return () => {
      active = false;
    };
  }, [app, campaignId, section, selected, records, chapters, missions, scenes]);
  return state.source === records ? state : {};
}
export function contextFor(
  item: RecordItem,
  section: Section,
  links: Related,
): NarrativeSelection | null {
  if (section === 'scenes') {
    const scene = item as Scene;
    const mission = links.missions.find((m) => m.id === scene.missionId);
    if (scene.missionId && !mission) return null;
    return {
      sceneId: scene.id,
      missionId: mission?.id ?? null,
      chapterId: mission?.chapterId ?? null,
    };
  }
  if (section === 'missions') {
    const mission = item as Mission;
    return {
      chapterId: mission.chapterId ?? null,
      missionId: mission.id,
      sceneId: null,
    };
  }
  if (section === 'chapters')
    return { chapterId: (item as Chapter).id, missionId: null, sceneId: null };
  return null;
}
export function relatedTo(
  item: RecordItem,
  section: Section,
  links: Related,
): [Section, readonly RecordItem[]][] {
  switch (section) {
    case 'missions':
      return [
        ['objectives', links.objectives.filter((o) => o.missionId === item.id)],
        ['scenes', links.scenes.filter((s) => s.missionId === item.id)],
      ];
    case 'chapters':
      return [
        ['missions', links.missions.filter((m) => m.chapterId === item.id)],
      ];
    case 'sessions': {
      const session = item as Session;
      return [
        [
          'missions',
          links.missions.filter((m) => session.missionIds.includes(m.id)),
        ],
        ['scenes', links.scenes.filter((s) => session.sceneIds.includes(s.id))],
      ];
    }
    default:
      return [];
  }
}
