// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import { Dialog } from '@presentation/components/overlays/index';

const originalShowModal = Object.getOwnPropertyDescriptor(
  HTMLDialogElement.prototype,
  'showModal',
);

const originalClose = Object.getOwnPropertyDescriptor(
  HTMLDialogElement.prototype,
  'close',
);

beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    },
  });

  Object.defineProperty(HTMLDialogElement.prototype, 'close', {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    },
  });
});

afterEach(() => {
  cleanup();

  if (originalShowModal) {
    Object.defineProperty(
      HTMLDialogElement.prototype,
      'showModal',
      originalShowModal,
    );
  } else {
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  }

  if (originalClose) {
    Object.defineProperty(HTMLDialogElement.prototype, 'close', originalClose);
  } else {
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
  }
});

describe('Dialog', () => {
  it('opens when requested', () => {
    render(
      <Dialog open title="Confirmation" onClose={vi.fn()}>
        Example content
      </Dialog>,
    );

    expect(
      screen.getByRole('dialog', {
        name: 'Confirmation',
      }),
    ).toHaveAttribute('open');
  });

  it('remains closed when not requested', () => {
    render(
      <Dialog open={false} title="Confirmation" onClose={vi.fn()}>
        Example content
      </Dialog>,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('provides an accessible description', () => {
    render(
      <Dialog
        open
        title="Confirmation"
        description="Confirm the operation."
        onClose={vi.fn()}
      >
        Example content
      </Dialog>,
    );

    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(
      'Confirm the operation.',
    );
  });

  it('invokes the close callback', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <Dialog open title="Confirmation" onClose={onClose}>
        Example content
      </Dialog>,
    );

    await user.click(
      screen.getByRole('button', {
        name: 'Close dialog',
      }),
    );

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('handles native cancellation events', () => {
    const onClose = vi.fn();

    render(
      <Dialog open title="Confirmation" onClose={onClose}>
        Example content
      </Dialog>,
    );

    fireEvent(
      screen.getByRole('dialog'),
      new Event('cancel', {
        cancelable: true,
      }),
    );

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders footer actions', () => {
    render(
      <Dialog
        open
        title="Confirmation"
        onClose={vi.fn()}
        footer={<button>Confirm</button>}
      >
        Example content
      </Dialog>,
    );

    expect(
      screen.getByRole('button', {
        name: 'Confirm',
      }),
    ).toBeInTheDocument();
  });

  it('responds to controlled closing', () => {
    const onClose = vi.fn();

    const { rerender } = render(
      <Dialog open title="Confirmation" onClose={onClose}>
        Example content
      </Dialog>,
    );

    rerender(
      <Dialog open={false} title="Confirmation" onClose={onClose}>
        Example content
      </Dialog>,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
