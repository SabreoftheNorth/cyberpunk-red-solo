import { useState } from 'react';
import type { FormEvent } from 'react';

import { OBJECTIVE_LIMITS } from '@domain/narrative/objectives';
import type { Objective } from '@domain/narrative/objectives';
import type { Mission, MissionId } from '@domain/narrative/missions';
import type { CampaignId } from '@domain/shared';
import type { ObjectiveCommand } from '@application/commands/objective.commands';
import type { ApplicationResult } from '@application/shared/application-result';

import { Button } from '@presentation/components/ui/index';
import { Input, Select, Textarea } from '@presentation/components/forms/index';

interface ObjectiveFormProps {
  readonly campaignId: CampaignId;
  readonly objective: Objective | null;
  readonly missions: readonly Mission[];
  readonly objectives: readonly Objective[];
  readonly busy: boolean;
  readonly execute: (
    command: ObjectiveCommand,
  ) => Promise<ApplicationResult<Objective>>;
  readonly onSaved: () => void;
  readonly onCancel: () => void;
}

export function ObjectiveForm({
  campaignId,
  objective,
  missions,
  objectives,
  busy,
  execute,
  onSaved,
  onCancel,
}: ObjectiveFormProps) {
  const [original] = useState(objective);
  const [title, setTitle] = useState(objective?.title ?? '');
  const [description, setDescription] = useState(objective?.description ?? '');
  const [missionId, setMissionId] = useState<MissionId | ''>(
    objective?.missionId ?? missions[0]?.id ?? '',
  );
  const [required, setRequired] = useState(objective?.required ?? true);
  const [outcome, setOutcome] = useState(objective?.outcome ?? '');

  function nextPosition(group: MissionId | '') {
    return Math.min(
      Number.MAX_SAFE_INTEGER,
      objectives
        .filter((item) => (item.missionId ?? '') === group)
        .reduce((maximum, item) => Math.max(maximum, item.position), 0) + 1,
    );
  }

  const [position, setPosition] = useState(
    String(objective?.position ?? nextPosition(missionId)),
  );
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    setError(null);

    const numericPosition = Number(position);

    if (
      !Number.isSafeInteger(numericPosition) ||
      numericPosition < OBJECTIVE_LIMITS.minPosition ||
      numericPosition > OBJECTIVE_LIMITS.maxPosition
    ) {
      setError('Position must be a positive safe integer.');
      return;
    }

    if (!missionId) {
      setError('Select a parent mission.');
      return;
    }

    const fields = {
      title,
      description,
      position: numericPosition,
      required,
      outcome,
    };

    const command: ObjectiveCommand = original
      ? {
          type: 'objective.update',
          payload: {
            campaignId,
            objectiveId: original.id,
            expectedRevision: original.revision,
            changes: fields,
          },
        }
      : {
          type: 'objective.create',
          payload: {
            campaignId,
            input: {
              ...fields,
              missionId,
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
      <h3>{original ? 'Edit objective' : 'New objective'}</h3>

      <fieldset disabled={busy} className="campaign-form-fields">
        <Input
          label="Objective title"
          value={title}
          required
          maxLength={OBJECTIVE_LIMITS.title}
          onChange={(event) => setTitle(event.target.value)}
        />

        <Select
          label="Mission assignment"
          disabled={original !== null}
          required
          value={missionId}
          options={[
            { value: '', label: 'Select a mission' },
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

        <Select
          label="Importance"
          value={required ? 'required' : 'optional'}
          options={[
            { value: 'required', label: 'Required' },
            { value: 'optional', label: 'Optional' },
          ]}
          onChange={(event) => setRequired(event.target.value === 'required')}
        />

        <Input
          label="Position"
          type="number"
          value={position}
          required
          min={OBJECTIVE_LIMITS.minPosition}
          max={OBJECTIVE_LIMITS.maxPosition}
          step={1}
          description="Position within the selected mission."
          onChange={(event) => setPosition(event.target.value)}
        />

        <Textarea
          label="Description"
          value={description}
          rows={4}
          maxLength={OBJECTIVE_LIMITS.description}
          onChange={(event) => setDescription(event.target.value)}
        />

        <Textarea
          label="Outcome"
          value={outcome}
          rows={4}
          maxLength={OBJECTIVE_LIMITS.outcome}
          onChange={(event) => setOutcome(event.target.value)}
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
          {original ? 'Save objective' : 'Create objective'}
        </Button>
      </div>
    </form>
  );
}
