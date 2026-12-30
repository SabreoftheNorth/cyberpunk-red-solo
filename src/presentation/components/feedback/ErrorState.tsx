import type { ReactNode } from 'react';

import { TriangleAlert } from 'lucide-react';

import { Button } from '@presentation/components/ui/Button';

export interface ErrorStateProps {
  readonly title?: string;
  readonly description: string;
  readonly onRetry?: () => void;
  readonly action?: ReactNode;
}

export function ErrorState({
  title = 'Operation failed',
  description,
  onRetry,
  action,
}: ErrorStateProps) {
  return (
    <div className="ui-feedback ui-feedback--error" role="alert">
      <div className="ui-feedback__icon" aria-hidden="true">
        <TriangleAlert size={28} />
      </div>

      <h2 className="ui-feedback__title">{title}</h2>

      <p className="ui-feedback__description">{description}</p>

      {(onRetry || action) && (
        <div className="ui-feedback__action">
          {onRetry && <Button onClick={onRetry}>Retry</Button>}

          {action}
        </div>
      )}
    </div>
  );
}
