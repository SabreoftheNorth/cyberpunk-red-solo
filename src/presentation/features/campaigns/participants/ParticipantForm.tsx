import { useState } from 'react';
import type { FormEvent } from 'react';

import {
  PARTICIPATION_TYPES,
  PARTICIPANT_LIMITS,
} from '@domain/campaign/participants';

import type {
  CampaignParticipant,
  ParticipationType,
} from '@domain/campaign/participants';

import type { CampaignId } from '@domain/shared';

import type { ParticipantCommand } from '@application/commands/participant.commands';

import type { ApplicationResult } from '@application/shared/application-result';

import { Button } from '@presentation/components/ui/index';
import { Input, Select, Textarea } from '@presentation/components/forms/index';

interface ParticipantFormProps {
  readonly campaignId: CampaignId;
  readonly participant: CampaignParticipant | null;
  readonly busy: boolean;
  readonly execute: (
    command: ParticipantCommand,
  ) => Promise<ApplicationResult<CampaignParticipant>>;
  readonly onSaved: () => void;
  readonly onCancel: () => void;
}

export function ParticipantForm({
  campaignId,
  participant,
  busy,
  execute,
  onSaved,
  onCancel,
}: ParticipantFormProps) {
  const [original] = useState(participant);
  const [name, setName] = useState(participant?.name ?? '');
  const [alias, setAlias] = useState(participant?.alias ?? '');
  const [role, setRole] = useState(participant?.role ?? '');
  const [participationType, setParticipationType] = useState<ParticipationType>(
    participant?.participationType ?? 'protagonist',
  );
  const [notes, setNotes] = useState(participant?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    setError(null);

    const fields = { name, participationType, notes };

    const command: ParticipantCommand = original
      ? {
          type: 'participant.update',
          payload: {
            campaignId,
            participantId: original.id,
            expectedRevision: original.revision,
            changes: {
              ...fields,
              alias: alias.trim() ? alias : null,
              role: role.trim() ? role : null,
            },
          },
        }
      : {
          type: 'participant.create',
          payload: {
            campaignId,
            input: {
              ...fields,
              ...(alias.trim() ? { alias } : {}),
              ...(role.trim() ? { role } : {}),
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
      <h3>{original ? 'Edit participant' : 'New participant'}</h3>

      <fieldset disabled={busy} className="campaign-form-fields">
        <Input
          label="Participant name"
          value={name}
          required
          maxLength={PARTICIPANT_LIMITS.name}
          onChange={(event) => setName(event.target.value)}
        />

        <Input
          label="Alias"
          value={alias}
          maxLength={PARTICIPANT_LIMITS.alias}
          onChange={(event) => setAlias(event.target.value)}
        />

        <Input
          label="Role"
          value={role}
          maxLength={PARTICIPANT_LIMITS.role}
          onChange={(event) => setRole(event.target.value)}
        />

        <Select
          label="Participation type"
          value={participationType}
          options={PARTICIPATION_TYPES.map((value) => ({
            value,
            label: value.replaceAll('-', ' '),
          }))}
          onChange={(event) =>
            setParticipationType(event.target.value as ParticipationType)
          }
        />

        <Textarea
          label="Participant notes"
          value={notes}
          rows={5}
          maxLength={PARTICIPANT_LIMITS.notes}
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
          {original ? 'Save participant' : 'Create participant'}
        </Button>
      </div>
    </form>
  );
}
