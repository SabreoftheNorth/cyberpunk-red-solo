import { useState } from 'react';
import type { FormEvent } from 'react';

import { CHAPTER_LIMITS } from '@domain/narrative/chapters';
import type { Chapter } from '@domain/narrative/chapters';
import type { CampaignId } from '@domain/shared';
import type { ChapterCommand } from '@application/commands/chapter.commands';
import type { ApplicationResult } from '@application/shared/application-result';

import { Button } from '@presentation/components/ui/index';
import { Input, Textarea } from '@presentation/components/forms/index';

interface ChapterFormProps {
  readonly campaignId: CampaignId;
  readonly chapter: Chapter | null;
  readonly suggestedPosition: number;
  readonly busy: boolean;
  readonly execute: (
    command: ChapterCommand,
  ) => Promise<ApplicationResult<Chapter>>;
  readonly onSaved: () => void;
  readonly onCancel: () => void;
}

export function ChapterForm({
  campaignId,
  chapter,
  suggestedPosition,
  busy,
  execute,
  onSaved,
  onCancel,
}: ChapterFormProps) {
  const [original] = useState(chapter);
  const [title, setTitle] = useState(chapter?.title ?? '');
  const [description, setDescription] = useState(chapter?.description ?? '');
  const [position, setPosition] = useState(
    String(chapter?.position ?? suggestedPosition),
  );
  const [notes, setNotes] = useState(chapter?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    setError(null);

    const numericPosition = Number(position);

    if (
      !Number.isSafeInteger(numericPosition) ||
      numericPosition < CHAPTER_LIMITS.minPosition ||
      numericPosition > CHAPTER_LIMITS.maxPosition
    ) {
      setError('Position must be a positive safe integer.');
      return;
    }

    const fields = {
      title,
      description,
      position: numericPosition,
      notes,
    };

    const command: ChapterCommand = original
      ? {
          type: 'chapter.update',
          payload: {
            campaignId,
            chapterId: original.id,
            expectedRevision: original.revision,
            changes: fields,
          },
        }
      : {
          type: 'chapter.create',
          payload: {
            campaignId,
            input: fields,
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
      <h3>{original ? 'Edit chapter' : 'New chapter'}</h3>

      <fieldset disabled={busy} className="campaign-form-fields">
        <Input
          label="Chapter title"
          value={title}
          required
          maxLength={CHAPTER_LIMITS.title}
          onChange={(event) => setTitle(event.target.value)}
        />

        <Input
          label="Position"
          type="number"
          value={position}
          required
          min={CHAPTER_LIMITS.minPosition}
          max={CHAPTER_LIMITS.maxPosition}
          step={1}
          description="Chapters are displayed in ascending position order."
          onChange={(event) => setPosition(event.target.value)}
        />

        <Textarea
          label="Description"
          value={description}
          rows={4}
          maxLength={CHAPTER_LIMITS.description}
          onChange={(event) => setDescription(event.target.value)}
        />

        <Textarea
          label="Chapter notes"
          value={notes}
          rows={5}
          maxLength={CHAPTER_LIMITS.notes}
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
          {original ? 'Save chapter' : 'Create chapter'}
        </Button>
      </div>
    </form>
  );
}
