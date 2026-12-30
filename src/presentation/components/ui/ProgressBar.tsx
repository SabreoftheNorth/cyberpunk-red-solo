import { classNames } from '@presentation/utils/class-names';

import { normalizeProgress } from '@presentation/utils/normalize-progress';

export type ProgressTone = 'accent' | 'success' | 'warning' | 'danger' | 'info';

export interface ProgressBarProps {
  readonly value: number;
  readonly max?: number;
  readonly label: string;
  readonly tone?: ProgressTone;
  readonly showValue?: boolean;
}

export function ProgressBar({
  value,
  max = 100,
  label,
  tone = 'accent',
  showValue = true,
}: ProgressBarProps) {
  const progress = normalizeProgress(value, max);

  return (
    <div className="ui-progress">
      <div className="ui-progress__header">
        <span>{label}</span>

        {showValue && (
          <span className="ui-mono">
            {progress.value} / {progress.max}
          </span>
        )}
      </div>

      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={progress.max}
        aria-valuenow={progress.value}
        className="ui-progress__track"
      >
        <div
          className={classNames(
            'ui-progress__fill',
            `ui-progress__fill--${tone}`,
          )}
          style={{
            width: `${progress.percentage}%`,
          }}
        />
      </div>
    </div>
  );
}
