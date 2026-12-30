import { useId } from 'react';

import type { TextareaHTMLAttributes } from 'react';

import { FormField } from './FormField';

import { getFieldDescriptionId } from '@presentation/utils/field-description';

import { classNames } from '@presentation/utils/class-names';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  readonly label: string;
  readonly description?: string;
  readonly error?: string;
}

export function Textarea({
  id,
  label,
  description,
  error,
  required,
  rows = 4,
  className,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  ...props
}: TextareaProps) {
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
      <textarea
        {...props}
        id={fieldId}
        rows={rows}
        required={required}
        aria-invalid={error ? true : invalid}
        aria-describedby={descriptionIds || undefined}
        className={classNames(
          'ui-control',
          'ui-textarea',
          error && 'ui-control--invalid',
          className,
        )}
      />
    </FormField>
  );
}
