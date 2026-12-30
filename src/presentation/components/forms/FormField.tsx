import type { ReactNode } from 'react';

export interface FormFieldProps {
  readonly id: string;
  readonly label: string;
  readonly description?: string | undefined;
  readonly error?: string | undefined;
  readonly required?: boolean | undefined;
  readonly children: ReactNode;
}

export function FormField({
  id,
  label,
  description,
  error,
  required,
  children,
}: FormFieldProps) {
  return (
    <div className="ui-field">
      <label htmlFor={id} className="ui-field__label">
        {label}

        {required && (
          <span aria-hidden="true" className="ui-field__required">
            {' *'}
          </span>
        )}
      </label>

      {children}

      {description && (
        <p id={`${id}-description`} className="ui-field__description">
          {description}
        </p>
      )}

      {error && (
        <p id={`${id}-error`} className="ui-field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
