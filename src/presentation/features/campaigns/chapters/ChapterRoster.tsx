import { RosterView } from '../RosterView';
import { RosterDialog } from '../RosterDialog';
import type { RosterNavigation } from '../rosters';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Campaign } from '@domain/campaign';

import type { Chapter, ChapterStatus } from '@domain/narrative/chapters';

import type { ChapterCommand } from '@application/commands/chapter.commands';

import type { ApplicationResult } from '@application/shared/application-result';

import { applicationFailure } from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

import { createQuery } from '@application/queries/query';

import { Button } from '@presentation/components/ui/index';

import { useApplication } from '@presentation/providers/use-application';

import { ChapterCard } from './ChapterCard';
import { CHAPTER_STATUS_ACTIONS } from './chapter-ui.constants';

import { ChapterForm } from './ChapterForm';

type EditorState =
  | { readonly mode: 'create' }
  | {
      readonly mode: 'edit';
      readonly chapter: Chapter;
    }
  | null;

interface PendingTransition {
  readonly chapter: Chapter;
  readonly status: ChapterStatus;
}

interface ChapterRosterProps {
  readonly campaign: Campaign;
  readonly navigation?: RosterNavigation;
  readonly onBusyChange?: (busy: boolean) => void;
}

export function ChapterRoster({
  campaign,
  onBusyChange,
  navigation,
}: ChapterRosterProps) {
  const { chapterServices, executionContexts } = useApplication();

  const campaignId = campaign.id;
  const readOnly = campaign.status === 'archived';

  const [chapters, setChapters] = useState<readonly Chapter[]>([]);

  const [focus, pick] = useState<string | null>(null);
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
      const result = await chapterServices.queries.list.execute(
        createQuery('chapter.list', { campaignId }),
        executionContexts.create(),
      );

      if (version !== requestVersion.current) return;

      if (result.ok) {
        setChapters(result.value);
      } else {
        setLoadError(result.error.message);
      }
    } catch {
      if (version !== requestVersion.current) return;

      setLoadError('Unable to load campaign chapters.');
    } finally {
      if (version === requestVersion.current) {
        setLoading(false);
      }
    }
  }, [campaignId, chapterServices, executionContexts]);

  useEffect(() => {
    void refresh();

    return () => {
      requestVersion.current += 1;
    };
  }, [refresh]);

  async function execute(
    command: ChapterCommand,
  ): Promise<ApplicationResult<Chapter>> {
    if (readOnly || mutationLock.current) {
      return applicationFailure(
        createApplicationError(
          'CONFLICT',
          readOnly
            ? 'Archived campaigns cannot be modified.'
            : 'Another chapter operation is in progress.',
        ),
      );
    }

    mutationLock.current = true;
    setBusy(true);
    onBusyChange?.(true);
    setError(null);
    setNotice(null);

    try {
      const result = await chapterServices.commands.execute.execute(
        command,
        executionContexts.create(),
      );

      if (result.ok) pick(result.value.id);
      if (result.ok || result.error.code === 'CONFLICT') {
        await refresh();
      }

      return result;
    } catch {
      return applicationFailure(
        createApplicationError(
          'UNEXPECTED_ERROR',
          'The chapter operation could not be completed.',
        ),
      );
    } finally {
      mutationLock.current = false;
      setBusy(false);
      onBusyChange?.(false);
    }
  }

  async function confirmTransition() {
    if (!pending || busy) return;

    const result = await execute({
      type: 'chapter.transition',
      payload: {
        campaignId,
        chapterId: pending.chapter.id,
        expectedRevision: pending.chapter.revision,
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

  return (
    <>
      <RosterView
        section="chapters"
        records={chapters}
        navigation={navigation}
        campaign={campaign}
        loading={loading}
        loadError={loadError}
        busy={busy}
        error={error}
        notice={notice}
        refresh={() => void refresh()}
        focus={focus}
        pick={pick}
        create={() => {
          setError(null);
          setNotice(null);
          setEditor({ mode: 'create' });
        }}
      >
        {(chapter, action) => (
          <ChapterCard
            key={chapter.id}
            action={action}
            chapter={chapter}
            readOnly={readOnly}
            disabled={busy}
            onEdit={() => {
              setError(null);
              setNotice(null);
              setEditor({ mode: 'edit', chapter });
            }}
            onTransition={(status) => {
              setError(null);
              setNotice(null);
              setPending({ chapter, status });
            }}
          />
        )}
      </RosterView>
      {editor && !readOnly && (
        <RosterDialog
          title={editor.mode === 'edit' ? 'Edit chapter' : 'New chapter'}
          busy={busy}
          close={() => setEditor(null)}
        >
          {(cancel) => (
            <ChapterForm
              key={editor.mode === 'edit' ? editor.chapter.id : 'new'}
              campaignId={campaignId}
              chapter={editor.mode === 'edit' ? editor.chapter : null}
              suggestedPosition={Math.min(
                Number.MAX_SAFE_INTEGER,
                chapters.reduce(
                  (maximum, chapter) => Math.max(maximum, chapter.position),
                  0,
                ) + 1,
              )}
              busy={busy}
              execute={execute}
              onCancel={cancel}
              onSaved={() => {
                setNotice(
                  editor.mode === 'edit'
                    ? 'Chapter updated.'
                    : 'Chapter created.',
                );
                setEditor(null);
              }}
            />
          )}
        </RosterDialog>
      )}
      {pending && !readOnly && (
        <RosterDialog
          title="Confirm chapter status change"
          busy={busy}
          close={() => setPending(null)}
        >
          {() => (
            <div className="workspace-stack">
              <p>
                {CHAPTER_STATUS_ACTIONS[pending.status]} {pending.chapter.title}
                ?
              </p>

              <p className="workspace-muted">
                Chapter records will be preserved. Status changes can be
                reversed.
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
          )}
        </RosterDialog>
      )}
    </>
  );
}
