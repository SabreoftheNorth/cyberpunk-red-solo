import { classNames } from '@presentation/utils/class-names';

export type StatusTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

export interface StatusIndicatorProps {
  readonly label: string;
  readonly tone?: StatusTone;
  readonly live?: boolean;
}

export function StatusIndicator({
  label,
  tone = 'neutral',
  live = false,
}: StatusIndicatorProps) {
  return (
    <span
      role={live ? 'status' : undefined}
      className={classNames('ui-status', `ui-status--${tone}`)}
    >
      <span aria-hidden="true" className="ui-status__dot" />

      {label}
    </span>
  );
}
