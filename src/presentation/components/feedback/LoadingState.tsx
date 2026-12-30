import { LoaderCircle } from 'lucide-react';

export interface LoadingStateProps {
  readonly title?: string;
  readonly description?: string;
}

export function LoadingState({
  title = 'Loading',
  description,
}: LoadingStateProps) {
  return (
    <div className="ui-feedback" role="status" aria-live="polite">
      <div className="ui-feedback__icon" aria-hidden="true">
        <LoaderCircle size={28} className="ui-spinner" />
      </div>

      <h2 className="ui-feedback__title">{title}</h2>

      {description && <p className="ui-feedback__description">{description}</p>}
    </div>
  );
}
