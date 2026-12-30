import { useId } from 'react';

import type { SelectHTMLAttributes } from 'react';

import { FormField } from './FormField';

import { getFieldDescriptionId } from '@presentation/utils/field-description';

import { classNames } from '@presentation/utils/class-names';

export interface SelectOption {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean;
}

export interface SelectProps extends Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  'children' | 'multiple'
> {
  readonly label: string;
  readonly options: readonly SelectOption[];
  readonly description?: string;
  readonly error?: string;
  readonly placeholder?: string;
}

export function Select({
  id,
  label,
  options,
  description,
  error,
  placeholder,
  required,
  className,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  ...props
}: SelectProps) {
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
      <select
        {...props}
        id={fieldId}
        required={required}
        aria-invalid={error ? true : invalid}
        aria-describedby={descriptionIds || undefined}
        className={classNames(
          'ui-control',
          'ui-select',
          error && 'ui-control--invalid',
          className,
        )}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}

        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
            disabled={option.disabled}
          >
            {option.label}
          </option>
        ))}
      </select>
    </FormField>
  );
}
