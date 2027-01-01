import { useEffect, useId, useRef } from 'react';

import type { ReactNode } from 'react';

import { X } from 'lucide-react';

import { IconButton } from '@presentation/components/ui/IconButton';

export interface DialogProps {
  readonly open: boolean;
  readonly title: string;
  readonly description?: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
  readonly footer?: ReactNode;
}

export function Dialog({
  open,
  title,
  description,
  onClose,
  children,
  footer,
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (open && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>('[data-dialog-focus]')?.focus();
    }

    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="ui-dialog"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={() => {
        if (open) {
          onClose();
        }
      }}
    >
      <header className="ui-dialog__header">
        <div>
          <h2 id={titleId} className="ui-dialog__title">
            {title}
          </h2>

          {description && (
            <p id={descriptionId} className="ui-dialog__description">
              {description}
            </p>
          )}
        </div>

        <IconButton
          label="Close dialog"
          icon={<X size={18} />}
          variant="ghost"
          size="sm"
          onClick={onClose}
        />
      </header>

      <div className="ui-dialog__body">{children}</div>

      {footer !== undefined && (
        <footer className="ui-dialog__footer">{footer}</footer>
      )}
    </dialog>
  );
}
