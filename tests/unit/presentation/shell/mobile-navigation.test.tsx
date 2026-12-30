// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';

import { TestCampaignWorkspaceProvider } from '../../../fixtures/campaign-workspace-fixtures';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { cleanup, render, screen, within } from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import { MemoryRouter } from 'react-router-dom';

import { AppRoutes } from '@presentation/routes/AppRoutes';

import { useWorkspaceStore } from '@presentation/stores/workspace-store';

const originalShowModal = Object.getOwnPropertyDescriptor(
  HTMLDialogElement.prototype,
  'showModal',
);

const originalClose = Object.getOwnPropertyDescriptor(
  HTMLDialogElement.prototype,
  'close',
);

beforeEach(() => {
  useWorkspaceStore.getState().resetWorkspace();

  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(() => true),
    })),
  );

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
  vi.unstubAllGlobals();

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

function renderWorkspace() {
  render(
    <MemoryRouter>
      <TestCampaignWorkspaceProvider>
        <AppRoutes />
      </TestCampaignWorkspaceProvider>
    </MemoryRouter>,
  );
}

describe('Mobile navigation', () => {
  it('starts closed', () => {
    renderWorkspace();

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens through the navigation button', async () => {
    const user = userEvent.setup();

    renderWorkspace();

    await user.click(
      screen.getByRole('button', {
        name: 'Open navigation',
      }),
    );

    expect(
      screen.getByRole('dialog', {
        name: 'Workspace navigation',
      }),
    ).toBeInTheDocument();
  });

  it('closes through the dialog close button', async () => {
    const user = userEvent.setup();

    renderWorkspace();

    await user.click(
      screen.getByRole('button', {
        name: 'Open navigation',
      }),
    );

    await user.click(
      screen.getByRole('button', {
        name: 'Close dialog',
      }),
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('navigates and closes the drawer', async () => {
    const user = userEvent.setup();

    renderWorkspace();

    await user.click(
      screen.getByRole('button', {
        name: 'Open navigation',
      }),
    );

    const dialog = within(screen.getByRole('dialog'));

    await user.click(
      dialog.getByRole('link', {
        name: 'Missions',
      }),
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    expect(
      screen.getByRole('heading', {
        name: 'Missions',
        level: 1,
      }),
    ).toBeInTheDocument();
  });
});
