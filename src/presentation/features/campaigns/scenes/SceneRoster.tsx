import { useCallback, useEffect, useRef, useState } from 'react';

import type { Campaign } from '@domain/campaign';

import type { Scene, SceneStatus } from '@domain/narrative/scenes';
import type { Mission } from '@domain/narrative/missions';

import type { SceneCommand } from '@application/commands/scene.commands';

import type { ApplicationResult } from '@application/shared/application-result';

import { applicationFailure } from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

import { createQuery } from '@application/queries/query';

import { Button } from '@presentation/components/ui/index';

import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@presentation/components/feedback/index';

import { useApplication } from '@presentation/providers/use-application';

import { SceneCard } from './SceneCard';
import { SCENE_STATUS_ACTIONS } from './scene-ui.constants';

import { SceneForm } from './SceneForm';

type EditorState =
  | { readonly mode: 'create' }
  | {
      readonly mode: 'edit';
      readonly scene: Scene;
    }
  | null;

interface PendingTransition {
  readonly scene: Scene;
  readonly status: SceneStatus;
}

interface SceneRosterProps {
  readonly campaign: Campaign;
  readonly onBusyChange: (busy: boolean) => void;
}

export function SceneRoster({ campaign, onBusyChange }: SceneRosterProps) {
  const { sceneServices, missionServices, executionContexts } =
    useApplication();

  const campaignId = campaign.id;
  const readOnly = campaign.status === 'archived';

  const [scenes, setScenes] = useState<readonly Scene[]>([]);
  const [missions, setMissions] = useState<readonly Mission[]>([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editor, setEditor] = useState<EditorState>(null);
  const [pending, setPending] = useState<PendingTransition | null>(null);

  const requestVersion = useRef(0);
  const mutationLock = useRef(false);

  const refresh = useCallback(async () => {
    const version = ++requestVersion.current;

    setLoading(true);
    setLoadError(null);

    try {
      const [result, missionResult] = await Promise.all([
        sceneServices.queries.list.execute(
          createQuery('scene.list', { campaignId }),
          executionContexts.create(),
        ),
        missionServices.queries.list.execute(
          createQuery('mission.list', { campaignId }),
          executionContexts.create(),
        ),
      ]);

      if (version !== requestVersion.current) return;

      if (!result.ok) {
        setLoadError(result.error.message);
      } else if (!missionResult.ok) {
        setLoadError(missionResult.error.message);
      } else {
        setScenes(result.value);
        setMissions(missionResult.value);
      }
    } catch {
      if (version !== requestVersion.current) return;

      setLoadError('Unable to load campaign scenes.');
    } finally {
      if (version === requestVersion.current) {
        setLoading(false);
      }
    }
  }, [campaignId, sceneServices, missionServices, executionContexts]);

  useEffect(() => {
    void refresh();

    return () => {
      requestVersion.current += 1;
    };
  }, [refresh]);

  async function execute(
    command: SceneCommand,
  ): Promise<ApplicationResult<Scene>> {
    if (readOnly || mutationLock.current) {
      return applicationFailure(
        createApplicationError(
          'CONFLICT',
          readOnly
            ? 'Archived campaigns cannot be modified.'
            : 'Another scene operation is in progress.',
        ),
      );
    }

    mutationLock.current = true;
    setBusy(true);
    onBusyChange(true);
    setError(null);
    setNotice(null);

    try {
      const result = await sceneServices.commands.execute.execute(
        command,
        executionContexts.create(),
      );

      if (result.ok || result.error.code === 'CONFLICT') {
        await refresh();
      }

      return result;
    } catch {
      return applicationFailure(
        createApplicationError(
          'UNEXPECTED_ERROR',
          'The scene operation could not be completed.',
        ),
      );
    } finally {
      mutationLock.current = false;
      setBusy(false);
      onBusyChange(false);
    }
  }

  async function confirmTransition() {
    if (!pending || busy) return;

    const result = await execute({
      type: 'scene.transition',
      payload: {
        campaignId,
        sceneId: pending.scene.id,
        expectedRevision: pending.scene.revision,
        status: pending.status,
      },
    });

    setPending(null);

    if (!result.ok) {
      setError(result.error.message);
      return;
    }

    setNotice(`${result.value.title}: ${result.value.status}.`);
  }

  if (editor && !readOnly) {
    return (
      <SceneForm
        key={editor.mode === 'edit' ? editor.scene.id : 'new'}
        campaignId={campaignId}
        scene={editor.mode === 'edit' ? editor.scene : null}
        missions={missions}
        scenes={scenes}
        busy={busy}
        execute={execute}
        onCancel={() => {
          if (!busy) setEditor(null);
        }}
        onSaved={() => {
          setNotice(
            editor.mode === 'edit' ? 'Scene updated.' : 'Scene created.',
          );
          setEditor(null);
        }}
      />
    );
  }

  if (pending && !readOnly) {
    return (
      <div className="workspace-stack">
        <h3>Confirm scene status change</h3>

        <p>
          {SCENE_STATUS_ACTIONS[pending.status]} {pending.scene.title}?
        </p>

        <p className="workspace-muted">
          Scene records will be preserved. Status changes can be reversed.
        </p>

        <div className="campaign-actions">
          <Button disabled={busy} onClick={() => setPending(null)}>
            Cancel
          </Button>

          <Button
            variant="primary"
            loading={busy}
            onClick={() => void confirmTransition()}
          >
            Confirm status change
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="workspace-stack">
      <p className="workspace-muted">{scenes.length} scene(s)</p>

      {readOnly && (
        <p className="workspace-muted">
          This campaign is archived. Scenes are read-only.
        </p>
      )}

      <div className="campaign-actions">
        <Button disabled={busy || loading} onClick={() => void refresh()}>
          Refresh scenes
        </Button>

        {!readOnly && (
          <Button
            variant="primary"
            disabled={busy || loading || loadError !== null}
            onClick={() => {
              setError(null);
              setNotice(null);
              setEditor({ mode: 'create' });
            }}
          >
            New scene
          </Button>
        )}
      </div>

      {error && (
        <p className="campaign-error" role="alert">
          {error}
        </p>
      )}

      {notice && (
        <p className="campaign-notice" role="status">
          {notice}
        </p>
      )}

      {loading ? (
        <LoadingState title="Loading scenes" />
      ) : loadError ? (
        <ErrorState
          title="Scenes unavailable"
          description={loadError}
          onRetry={() => void refresh()}
        />
      ) : scenes.length === 0 ? (
        <EmptyState
          title="No scenes yet"
          description={
            readOnly
              ? 'This campaign has no scene records.'
              : 'Create standalone scenes or assign them to missions.'
          }
        />
      ) : (
        <div className="workspace-stack">
          {[
            {
              id: 'standalone',
              title: 'Standalone scenes',
              records: scenes.filter((scene) => !scene.missionId),
            },
            ...missions.map((mission) => ({
              id: mission.id,
              title: mission.title,
              records: scenes.filter((scene) => scene.missionId === mission.id),
            })),
          ]
            .filter((group) => group.records.length > 0)
            .map((group) => (
              <section
                key={group.id}
                className="workspace-stack"
                aria-label={group.title}
              >
                <h3>{group.title}</h3>
                {group.records.map((scene) => (
                  <SceneCard
                    key={scene.id}
                    scene={scene}
                    readOnly={readOnly}
                    disabled={busy}
                    onEdit={() => {
                      setError(null);
                      setNotice(null);
                      setEditor({ mode: 'edit', scene });
                    }}
                    onTransition={(status) => {
                      setError(null);
                      setNotice(null);
                      setPending({ scene, status });
                    }}
                  />
                ))}
              </section>
            ))}
        </div>
      )}
    </div>
  );
}
