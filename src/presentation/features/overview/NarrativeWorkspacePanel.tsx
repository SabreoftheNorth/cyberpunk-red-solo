import { SceneHub } from './SceneHub';
import type { Campaign } from '@domain/campaign';
import { useWorkspaceStore } from '@presentation/stores/workspace-store';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CampaignId } from '@domain/shared';
import type { Chapter } from '@domain/narrative/chapters';
import type { Mission } from '@domain/narrative/missions';
import type { Scene } from '@domain/narrative/scenes';
import type { Objective } from '@domain/narrative/objectives';
import type {
  NarrativeSelection,
  NarrativeWorkspace,
} from '@application/campaign/workspace/narrative-workspace';
import { emptyNarrativeSelection } from '@application/campaign/workspace/narrative-workspace';
import { useApplication } from '@presentation/providers/use-application';
import { Button, Panel, Badge } from '@presentation/components/ui/index';
import { createQuery } from '@application/queries/query';

export function NarrativeWorkspacePanel({
  campaignId,
  campaign,
}: {
  readonly campaign?: Campaign | undefined;
  readonly campaignId: CampaignId;
}) {
  const deps = useApplication();
  const [data, setData] = useState<NarrativeWorkspace | null>(null);
  const [chapters, setChapters] = useState<readonly Chapter[]>([]);
  const [missions, setMissions] = useState<readonly Mission[]>([]);
  const [scenes, setScenes] = useState<readonly Scene[]>([]);
  const [objectives, setObjectives] = useState<readonly Objective[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  const version = useRef(0);
  const lock = useRef(false);
  const refresh = useCallback(async () => {
    const request = ++version.current;
    setBusy(true);
    setError('');

    try {
      const [w, c, m, s, o] = await Promise.all([
        deps.narrativeWorkspace.get(campaignId),
        deps.chapterServices.queries.list.execute(
          createQuery('chapter.list', { campaignId }),
          deps.executionContexts.create(),
        ),
        deps.missionServices.queries.list.execute(
          createQuery('mission.list', { campaignId }),
          deps.executionContexts.create(),
        ),
        deps.sceneServices.queries.list.execute(
          createQuery('scene.list', { campaignId }),
          deps.executionContexts.create(),
        ),
        deps.objectiveServices.queries.list.execute(
          createQuery('objective.list', { campaignId }),
          deps.executionContexts.create(),
        ),
      ]);
      if (request !== version.current) return;
      if (!w.ok) throw new Error(w.error.message);
      if (!c.ok) throw new Error(c.error.message);
      if (!m.ok) throw new Error(m.error.message);
      if (!s.ok) throw new Error(s.error.message);
      if (!o.ok) throw new Error(o.error.message);
      setData(w.value);
      useWorkspaceStore.getState().refreshContext();
      setChapters(c.value);
      setMissions(m.value);
      setScenes(s.value);
      setObjectives(o.value);
    } catch (e) {
      if (request === version.current) {
        setData(null);
        setError(e instanceof Error ? e.message : 'Workspace unavailable.');
      }
    } finally {
      if (request === version.current) setBusy(false);
    }
  }, [deps, campaignId]);
  const invalidateRequest = useCallback(() => {
    version.current++;
  }, []);

  useEffect(() => {
    void refresh();
    return invalidateRequest;
  }, [refresh, invalidateRequest]);
  async function select(selection: NarrativeSelection) {
    if (lock.current || busy) return;
    lock.current = true;
    setBusy(true);
    setError('');
    const request = version.current;
    try {
      const result = await deps.narrativeWorkspace.set(campaignId, selection);
      if (request !== version.current) return;
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      await refresh();
    } catch {
      if (request === version.current)
        setError('Selection could not be saved.');
    } finally {
      lock.current = false;
      if (request === version.current) setBusy(false);
    }
  }
  const selection = data?.selection ?? emptyNarrativeSelection;
  const selectedMission = missions.find((m) => m.id === selection.missionId);
  const selectedObjectives = objectives.filter(
    (o) => o.missionId === selection.missionId,
  );
  const controls = (
    <Panel
      heading={campaign ? 'Selection' : 'Narrative workspace'}
      actions={
        <Button disabled={busy} onClick={() => void refresh()}>
          Refresh workspace
        </Button>
      }
    >
      <div className="workspace-stack context-picker">
        {busy && <p role="status">Loading narrative workspace…</p>}
        {error && <p role="alert">{error}</p>}
        {data && (
          <>
            <p>
              {chapters.length} chapters ·{' '}
              {missions.filter((m) => m.status === 'completed').length}/
              {missions.length} missions completed · {scenes.length} scenes
            </p>
            <p>
              Active session:{' '}
              {data.activeSession
                ? `#${data.activeSession.number} ${data.activeSession.title}`
                : 'None'}
            </p>
            <label>
              Chapter{' '}
              <select
                className="ui-control ui-select"
                disabled={busy}
                value={selection.chapterId ?? ''}
                onChange={(e) =>
                  void select({
                    chapterId:
                      chapters.find((c) => c.id === e.target.value)?.id ?? null,
                    missionId: null,
                    sceneId: null,
                  })
                }
              >
                <option value="">No chapter</option>
                {chapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Mission{' '}
              <select
                className="ui-control ui-select"
                disabled={busy}
                value={selection.missionId ?? ''}
                onChange={(e) => {
                  const m = missions.find((item) => item.id === e.target.value);
                  void select({
                    chapterId: m?.chapterId ?? selection.chapterId,
                    missionId: m?.id ?? null,
                    sceneId: null,
                  });
                }}
              >
                <option value="">No mission</option>
                {missions
                  .filter((m) => (m.chapterId ?? null) === selection.chapterId)
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Scene{' '}
              <select
                className="ui-control ui-select"
                disabled={busy}
                value={selection.sceneId ?? ''}
                onChange={(e) =>
                  void select({
                    ...selection,
                    sceneId:
                      scenes.find((s) => s.id === e.target.value)?.id ?? null,
                  })
                }
              >
                <option value="">No scene</option>
                {scenes
                  .filter((s) => (s.missionId ?? null) === selection.missionId)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
              </select>
            </label>
            {selectedMission && !campaign && (
              <>
                <h2>{selectedMission.title}</h2>
                <Badge>{selectedMission.status}</Badge>
                <p>{selectedMission.description}</p>
                <p>
                  Objectives:{' '}
                  {
                    selectedObjectives.filter((o) => o.status === 'completed')
                      .length
                  }
                  /{selectedObjectives.length} completed
                </p>
                <ul>
                  {selectedObjectives.map((o) => (
                    <li key={o.id}>
                      {o.title} — {o.status}
                      {o.required ? ' (required)' : ''}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
        <Button
          disabled={busy}
          onClick={() => void select(emptyNarrativeSelection)}
        >
          Clear narrative selection
        </Button>
      </div>
    </Panel>
  );

  if (campaign && !data && busy)
    return <p role="status">Loading story context…</p>;
  if (!campaign || !data) return controls;
  return (
    <SceneHub
      busy={busy}
      campaign={campaign}
      scene={scenes.find((s) => s.id === selection.sceneId)}
      mission={selectedMission}
      objectives={selectedObjectives}
    >
      {controls}
    </SceneHub>
  );
}
