import type { ReactNode } from 'react';

import { Inbox } from 'lucide-react';

export interface EmptyStateProps {
  readonly title: string;
  readonly description: string;
  readonly icon?: ReactNode;
  readonly action?: ReactNode;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
}: EmptyStateProps) {
  return (
    <div className="ui-feedback">
      <div className="ui-feedback__icon" aria-hidden="true">
        {icon ?? <Inbox size={28} />}
      </div>

      <h2 className="ui-feedback__title">{title}</h2>

      <p className="ui-feedback__description">{description}</p>

      {action && <div className="ui-feedback__action">{action}</div>}
    </div>
  );
}
