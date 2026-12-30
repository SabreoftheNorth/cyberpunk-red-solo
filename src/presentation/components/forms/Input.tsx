import { useId } from 'react';

import type { InputHTMLAttributes } from 'react';

import { FormField } from './FormField';

import { getFieldDescriptionId } from '@presentation/utils/field-description';

import { classNames } from '@presentation/utils/class-names';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  readonly label: string;
  readonly description?: string;
  readonly error?: string;
}

export function Input({
  id,
  label,
  description,
  error,
  required,
  className,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  ...props
}: InputProps) {
  const generatedId = useId();

  const fieldId = id ?? generatedId;

  const descriptionIds = classNames(
    describedBy,
    getFieldDescriptionId(fieldId, description, error),
  );

  return (
    <FormField
      id={fieldId}
      label={label}
      description={description}
      error={error}
      required={required}
    >
      <input
        {...props}
        id={fieldId}
        required={required}
        aria-invalid={error ? true : invalid}
        aria-describedby={descriptionIds || undefined}
        className={classNames(
          'ui-control',
          error && 'ui-control--invalid',
          className,
        )}
      />
    </FormField>
  );
}
