import {
  CHAPTER_STATUSES,
  canTransitionChapter,
} from '@domain/narrative/chapters';

import type { Chapter, ChapterStatus } from '@domain/narrative/chapters';

import { Badge, Button, Panel } from '@presentation/components/ui/index';
import { CHAPTER_STATUS_ACTIONS } from './chapter-ui.constants';

interface ChapterCardProps {
  readonly chapter: Chapter;
  readonly readOnly: boolean;
  readonly disabled: boolean;
  readonly action: React.ReactNode;
  readonly onEdit: () => void;
  readonly onTransition: (status: ChapterStatus) => void;
}

export function ChapterCard({
  chapter,
  readOnly,
  disabled,
  action,
  onEdit,
  onTransition,
}: ChapterCardProps) {
  return (
    <Panel
      heading={'Chapter / ' + chapter.position + '\n' + chapter.title}
      className="campaign-card"
      actions={
        <Badge
          tone={
            chapter.status === 'completed'
              ? 'success'
              : chapter.status === 'in-progress'
                ? 'info'
                : 'neutral'
          }
        >
          {chapter.status}
        </Badge>
      }
    >
      <div className="workspace-stack">
        <div className="campaign-card__metadata">
          <Badge>Position {chapter.position}</Badge>
          <span className="workspace-muted">Revision {chapter.revision}</span>
        </div>

        {chapter.description && (
          <p className="campaign-card__description">{chapter.description}</p>
        )}

        {chapter.notes && (
          <p className="campaign-card__description">{chapter.notes}</p>
        )}

        {!readOnly && (
          <div className="campaign-actions">
            {action}
            <Button disabled={disabled} onClick={onEdit}>
              Edit chapter
            </Button>
            <details className="status-choices">
              <summary>Change status</summary>
              <div className="campaign-actions">
                {CHAPTER_STATUSES.filter((status) =>
                  canTransitionChapter(chapter.status, status),
                ).map((status) => (
                  <Button
                    key={status}
                    disabled={disabled}
                    onClick={() => onTransition(status)}
                  >
                    {CHAPTER_STATUS_ACTIONS[status]}
                  </Button>
                ))}
              </div>
            </details>
          </div>
        )}
      </div>
    </Panel>
  );
}
