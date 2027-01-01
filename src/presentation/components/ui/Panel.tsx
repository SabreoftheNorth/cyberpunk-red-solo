import type { HTMLAttributes, ReactNode } from 'react';

import { classNames } from '@presentation/utils/class-names';

export interface PanelProps extends HTMLAttributes<HTMLElement> {
  readonly heading?: string;
  readonly headingIcon?: ReactNode;
  readonly description?: string;
  readonly actions?: ReactNode;
  readonly footer?: ReactNode;
  readonly accent?: boolean;
}

export function Panel({
  heading,
  headingIcon,
  description,
  actions,
  footer,
  accent = false,
  className,
  children,
  ...props
}: PanelProps) {
  const hasHeader = heading || description || actions;

  return (
    <section
      {...props}
      className={classNames(
        'ui-panel',
        accent && 'ui-panel--accent',
        className,
      )}
    >
      {hasHeader && (
        <div className="ui-panel__header">
          <div>
            {heading && (
              <h2 className="ui-panel__heading">
                {headingIcon}
                {heading}
              </h2>
            )}

            {description && (
              <p className="ui-panel__description">{description}</p>
            )}
          </div>

          {actions && <div className="ui-panel__actions">{actions}</div>}
        </div>
      )}

      <div className="ui-panel__body">{children}</div>

      {footer !== undefined && (
        <footer className="ui-panel__footer">{footer}</footer>
      )}
    </section>
  );
}
