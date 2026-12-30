import type { ReactNode } from 'react';

import { Button } from './Button';

import type { ButtonProps } from './Button';

import { classNames } from '@presentation/utils/class-names';

export interface IconButtonProps extends Omit<
  ButtonProps,
  'children' | 'leadingIcon' | 'trailingIcon'
> {
  readonly label: string;
  readonly icon: ReactNode;
}

export function IconButton({
  label,
  icon,
  className,
  ...props
}: IconButtonProps) {
  return (
    <Button
      {...props}
      aria-label={label}
      title={label}
      className={classNames('ui-icon-button', className)}
    >
      {icon}
    </Button>
  );
}
