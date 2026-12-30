import type { HTMLAttributes } from 'react';

import { classNames } from '@presentation/utils/class-names';

export type BadgeTone =
  'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  readonly tone?: BadgeTone;
}

export function Badge({
  tone = 'neutral',
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      {...props}
      className={classNames('ui-badge', `ui-badge--${tone}`, className)}
    >
      {children}
    </span>
  );
}
