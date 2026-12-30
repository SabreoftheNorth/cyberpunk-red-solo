import type { ReactNode } from 'react';

export interface SectionHeadingProps {
  readonly title: string;
  readonly eyebrow?: string;
  readonly description?: string;
  readonly actions?: ReactNode;
}

export function SectionHeading({
  title,
  eyebrow,
  description,
  actions,
}: SectionHeadingProps) {
  return (
    <div className="ui-section-heading">
      <div className="ui-section-heading__content">
        {eyebrow && <p className="ui-eyebrow">{eyebrow}</p>}

        <h1 className="ui-section-heading__title">{title}</h1>

        {description && (
          <p className="ui-section-heading__description">{description}</p>
        )}
      </div>

      {actions && <div className="ui-section-heading__actions">{actions}</div>}
    </div>
  );
}
