import { useState } from 'react';
import type { FormEvent } from 'react';

import {
  MISSION_LIMITS,
  MISSION_CATEGORIES,
  MISSION_ORIGINS,
} from '@domain/narrative/missions';
import type {
  Mission,
  MissionCategory,
  MissionOrigin,
} from '@domain/narrative/missions';
import type { Chapter, ChapterId } from '@domain/narrative/chapters';
import type { CampaignId } from '@domain/shared';
import type { MissionCommand } from '@application/commands/mission.commands';
import type { ApplicationResult } from '@application/shared/application-result';

import { Button } from '@presentation/components/ui/index';
import { Input, Select, Textarea } from '@presentation/components/forms/index';

interface MissionFormProps {
  readonly campaignId: CampaignId;
  readonly mission: Mission | null;
  readonly chapters: readonly Chapter[];
  readonly missions: readonly Mission[];
  readonly busy: boolean;
  readonly execute: (
    command: MissionCommand,
  ) => Promise<ApplicationResult<Mission>>;
  readonly onSaved: () => void;
  readonly onCancel: () => void;
}

export function MissionForm({
  campaignId,
  mission,
  chapters,
  missions,
  busy,
  execute,
  onSaved,
  onCancel,
}: MissionFormProps) {
  const [original] = useState(mission);
  const [title, setTitle] = useState(mission?.title ?? '');
  const [description, setDescription] = useState(mission?.description ?? '');
  const [chapterId, setChapterId] = useState<ChapterId | ''>(
    mission?.chapterId ?? '',
  );
  const [category, setCategory] = useState<MissionCategory>(
    mission?.category ?? 'main',
  );
  const [origin, setOrigin] = useState<MissionOrigin>(
    mission?.origin ?? 'authored',
  );
  const [outcome, setOutcome] = useState(mission?.outcome ?? '');

  function nextPosition(group: ChapterId | '') {
    return Math.min(
      Number.MAX_SAFE_INTEGER,
      missions
        .filter((item) => (item.chapterId ?? '') === group)
        .reduce((maximum, item) => Math.max(maximum, item.position), 0) + 1,
    );
  }

  const [position, setPosition] = useState(
    String(mission?.position ?? nextPosition(chapterId)),
  );
  const [notes, setNotes] = useState(mission?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    setError(null);

    const numericPosition = Number(position);

    if (
      !Number.isSafeInteger(numericPosition) ||
      numericPosition < MISSION_LIMITS.minPosition ||
      numericPosition > MISSION_LIMITS.maxPosition
    ) {
      setError('Position must be a positive safe integer.');
      return;
    }

    const fields = {
      title,
      description,
      position: numericPosition,
      category,
      origin,
      outcome,
      notes,
    };

    const command: MissionCommand = original
      ? {
          type: 'mission.update',
          payload: {
            campaignId,
            missionId: original.id,
            expectedRevision: original.revision,
            changes: { ...fields, chapterId: chapterId || null },
          },
        }
      : {
          type: 'mission.create',
          payload: {
            campaignId,
            input: {
              ...fields,
              ...(chapterId ? { chapterId } : {}),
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
      <h3>{original ? 'Edit mission' : 'New mission'}</h3>

      <fieldset disabled={busy} className="campaign-form-fields">
        <Input
          label="Mission title"
          value={title}
          required
          maxLength={MISSION_LIMITS.title}
          onChange={(event) => setTitle(event.target.value)}
        />

        <Select
          label="Chapter assignment"
          value={chapterId}
          options={[
            { value: '', label: 'Standalone mission' },
            ...chapters.map((chapter) => ({
              value: chapter.id,
              label: `${chapter.position}. ${chapter.title}`,
            })),
          ]}
          onChange={(event) => {
            const value = event.target.value as ChapterId | '';
            setChapterId(value);
            if (!original) setPosition(String(nextPosition(value)));
          }}
        />

        <Select
          label="Category"
          value={category}
          options={MISSION_CATEGORIES.map((value) => ({
            value,
            label: value,
          }))}
          onChange={(event) =>
            setCategory(event.target.value as MissionCategory)
          }
        />

        <Select
          label="Origin"
          value={origin}
          options={MISSION_ORIGINS.map((value) => ({
            value,
            label: value,
          }))}
          onChange={(event) => setOrigin(event.target.value as MissionOrigin)}
        />

        <Input
          label="Position"
          type="number"
          value={position}
          required
          min={MISSION_LIMITS.minPosition}
          max={MISSION_LIMITS.maxPosition}
          step={1}
          description="Position within the selected chapter or standalone group."
          onChange={(event) => setPosition(event.target.value)}
        />

        <Textarea
          label="Description"
          value={description}
          rows={4}
          maxLength={MISSION_LIMITS.description}
          onChange={(event) => setDescription(event.target.value)}
        />

        <Textarea
          label="Outcome"
          value={outcome}
          rows={4}
          maxLength={MISSION_LIMITS.outcome}
          onChange={(event) => setOutcome(event.target.value)}
        />

        <Textarea
          label="Mission notes"
          value={notes}
          rows={5}
          maxLength={MISSION_LIMITS.notes}
          onChange={(event) => setNotes(event.target.value)}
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
          {original ? 'Save mission' : 'Create mission'}
        </Button>
      </div>
    </form>
  );
}
