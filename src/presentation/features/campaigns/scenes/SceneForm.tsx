import { useState } from 'react';
import type { FormEvent } from 'react';

import { SCENE_LIMITS } from '@domain/narrative/scenes';
import type { Scene } from '@domain/narrative/scenes';
import type { Mission, MissionId } from '@domain/narrative/missions';
import type { CampaignId } from '@domain/shared';
import type { SceneCommand } from '@application/commands/scene.commands';
import type { ApplicationResult } from '@application/shared/application-result';

import { Button } from '@presentation/components/ui/index';
import { Input, Select, Textarea } from '@presentation/components/forms/index';

interface SceneFormProps {
  readonly campaignId: CampaignId;
  readonly scene: Scene | null;
  readonly missions: readonly Mission[];
  readonly scenes: readonly Scene[];
  readonly busy: boolean;
  readonly execute: (
    command: SceneCommand,
  ) => Promise<ApplicationResult<Scene>>;
  readonly onSaved: () => void;
  readonly onCancel: () => void;
}

export function SceneForm({
  campaignId,
  scene,
  missions,
  scenes,
  busy,
  execute,
  onSaved,
  onCancel,
}: SceneFormProps) {
  const [original] = useState(scene);
  const [title, setTitle] = useState(scene?.title ?? '');
  const [description, setDescription] = useState(scene?.description ?? '');
  const [missionId, setMissionId] = useState<MissionId | ''>(
    scene?.missionId ?? '',
  );
  const [outcome, setOutcome] = useState(scene?.outcome ?? '');

  function nextPosition(group: MissionId | '') {
    return Math.min(
      Number.MAX_SAFE_INTEGER,
      scenes
        .filter((item) => (item.missionId ?? '') === group)
        .reduce((maximum, item) => Math.max(maximum, item.position), 0) + 1,
    );
  }

  const [position, setPosition] = useState(
    String(scene?.position ?? nextPosition(missionId)),
  );
  const [location, setLocation] = useState(scene?.location ?? '');
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    setError(null);

    const numericPosition = Number(position);

    if (
      !Number.isSafeInteger(numericPosition) ||
      numericPosition < SCENE_LIMITS.minPosition ||
      numericPosition > SCENE_LIMITS.maxPosition
    ) {
      setError('Position must be a positive safe integer.');
      return;
    }

    const fields = {
      title,
      description,
      position: numericPosition,
      outcome,
    };

    const command: SceneCommand = original
      ? {
          type: 'scene.update',
          payload: {
            campaignId,
            sceneId: original.id,
            expectedRevision: original.revision,
            changes: {
              ...fields,
              missionId: missionId || null,
              location: location.trim() || null,
            },
          },
        }
      : {
          type: 'scene.create',
          payload: {
            campaignId,
            input: {
              ...fields,
              ...(missionId ? { missionId } : {}),
              ...(location.trim() ? { location: location.trim() } : {}),
            },
          },
        };

    const result = await execute(command);

    if (!result.ok) {
      setError(
        result.error.code === 'CONFLICT'
          ? `${result.error.message} Copy any unsaved changes before reopening this editor.`
          : result.error.message,
      );

      return;
    }

    onSaved();
  }

  return (
    <form className="workspace-stack" onSubmit={submit}>
      <h3>{original ? 'Edit scene' : 'New scene'}</h3>

      <fieldset disabled={busy} className="campaign-form-fields">
        <Input
          label="Scene title"
          value={title}
          required
          maxLength={SCENE_LIMITS.title}
          onChange={(event) => setTitle(event.target.value)}
        />

        <Select
          label="Mission assignment"
          value={missionId}
          options={[
            { value: '', label: 'Standalone scene' },
            ...missions.map((mission) => ({
              value: mission.id,
              label: `${mission.position}. ${mission.title}`,
            })),
          ]}
          onChange={(event) => {
            const value = event.target.value as MissionId | '';
            setMissionId(value);
            if (!original) setPosition(String(nextPosition(value)));
          }}
        />

        <Input
          label="Position"
          type="number"
          value={position}
          required
          min={SCENE_LIMITS.minPosition}
          max={SCENE_LIMITS.maxPosition}
          step={1}
          description="Position within the selected mission or standalone group."
          onChange={(event) => setPosition(event.target.value)}
        />

        <Textarea
          label="Description"
          value={description}
          rows={4}
          maxLength={SCENE_LIMITS.description}
          onChange={(event) => setDescription(event.target.value)}
        />

        <Textarea
          label="Outcome"
          value={outcome}
          rows={4}
          maxLength={SCENE_LIMITS.outcome}
          onChange={(event) => setOutcome(event.target.value)}
        />

        <Input
          label="Location"
          value={location}
          maxLength={SCENE_LIMITS.location}
          onChange={(event) => setLocation(event.target.value)}
        />
      </fieldset>

      {error && (
        <p className="campaign-error" role="alert">
          {error}
        </p>
      )}

      <div className="campaign-actions">
        <Button disabled={busy} onClick={onCancel}>
          Cancel
        </Button>

        <Button type="submit" variant="primary" loading={busy}>
          {original ? 'Save scene' : 'Create scene'}
        </Button>
      </div>
    </form>
  );
}
