// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';

import { act, cleanup, render, screen } from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { StrictMode } from 'react';

import {
  applicationFailure,
  applicationSuccess,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

const { initializeDatabase, restoreContent } = vi.hoisted(() => ({
  initializeDatabase: vi.fn<() => Promise<ApplicationResult<unknown>>>(),
  restoreContent: vi.fn<() => Promise<ApplicationResult<unknown>>>(),
}));

vi.mock('@infrastructure/persistence/database/database-lifecycle', () => ({
  openDatabase: initializeDatabase,
}));

const mockPacks = vi.hoisted(() => ({ restore: () => restoreContent() }));
vi.mock('@composition/create-dependencies', () => ({
  createDependencies: () => ({
    database: {},
    contentPersistence: mockPacks,
  }),
}));

vi.mock('@presentation/app/App', () => ({
  App: () => (
    <main aria-label="Application workspace">
      <h1>Workspace ready</h1>
    </main>
  ),
}));

import { ApplicationRoot } from '@composition/ApplicationRoot';

function deferred<T>() {
  let resolve!: (value: T) => void;

  const promise = new Promise<T>((complete) => {
    resolve = complete;
  });

  return {
    promise,
    resolve,
  };
}

function storageFailure(message = 'Database unavailable.') {
  return applicationFailure(
    createApplicationError('PERSISTENCE_ERROR', message),
  );
}

beforeEach(() => {
  initializeDatabase.mockReset();
  restoreContent.mockReset();
  restoreContent.mockResolvedValue(applicationSuccess(undefined));
});

afterEach(cleanup);

describe('Application root startup integration', () => {
  it('restores content after opening storage', async () => {
    const pending = deferred<ApplicationResult<unknown>>();
    initializeDatabase.mockReturnValue(pending.promise);

    render(<ApplicationRoot />);
    expect(restoreContent).not.toHaveBeenCalled();

    await act(async () => {
      pending.resolve(applicationSuccess(undefined));
    });

    expect(
      await screen.findByRole('heading', {
        name: 'Workspace ready',
      }),
    ).toBeInTheDocument();

    expect(restoreContent).toHaveBeenCalledTimes(1);
  });

  it('blocks workspace access when content restoration fails', async () => {
    initializeDatabase.mockResolvedValue(applicationSuccess(undefined));
    restoreContent.mockResolvedValue(storageFailure('Invalid stored pack.'));

    render(<ApplicationRoot />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid stored pack.',
    );

    expect(
      screen.queryByRole('heading', {
        name: 'Workspace ready',
      }),
    ).not.toBeInTheDocument();
  });

  it('retries failed content restoration', async () => {
    const user = userEvent.setup();
    initializeDatabase.mockResolvedValue(applicationSuccess(undefined));
    restoreContent
      .mockResolvedValueOnce(storageFailure('Restoration failed.'))
      .mockResolvedValueOnce(applicationSuccess(undefined));

    render(<ApplicationRoot />);

    await user.click(
      await screen.findByRole('button', {
        name: 'Retry',
      }),
    );

    expect(
      await screen.findByRole('heading', {
        name: 'Workspace ready',
      }),
    ).toBeInTheDocument();

    expect(restoreContent).toHaveBeenCalledTimes(2);
  });

  it('renders the initialization screen while opening storage', () => {
    const pending = deferred<ApplicationResult<unknown>>();

    initializeDatabase.mockReturnValue(pending.promise);

    render(<ApplicationRoot />);

    expect(screen.getByRole('status')).toBeInTheDocument();

    expect(
      screen.getByRole('heading', {
        name: 'Opening local database',
      }),
    ).toBeInTheDocument();
  });

  it('does not expose the workspace before initialization', () => {
    const pending = deferred<ApplicationResult<unknown>>();

    initializeDatabase.mockReturnValue(pending.promise);

    render(<ApplicationRoot />);

    expect(
      screen.queryByRole('heading', {
        name: 'Workspace ready',
      }),
    ).not.toBeInTheDocument();
  });

  it('opens the workspace after successful initialization', async () => {
    initializeDatabase.mockResolvedValue(applicationSuccess(undefined));

    render(<ApplicationRoot />);

    expect(
      await screen.findByRole('heading', {
        name: 'Workspace ready',
      }),
    ).toBeInTheDocument();

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('renders a storage error when initialization fails', async () => {
    initializeDatabase.mockResolvedValue(storageFailure());

    render(<ApplicationRoot />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Database unavailable.',
    );

    expect(
      screen.getByRole('heading', {
        name: 'Initialization failed',
      }),
    ).toBeInTheDocument();
  });

  it('explicitly states that no automatic reset occurred', async () => {
    initializeDatabase.mockResolvedValue(storageFailure());

    render(<ApplicationRoot />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No automatic database reset has been performed.',
    );
  });

  it('keeps the workspace inaccessible after storage failure', async () => {
    initializeDatabase.mockResolvedValue(storageFailure());

    render(<ApplicationRoot />);

    await screen.findByRole('alert');

    expect(
      screen.queryByRole('heading', {
        name: 'Workspace ready',
      }),
    ).not.toBeInTheDocument();
  });

  it('provides an accessible retry button', async () => {
    initializeDatabase.mockResolvedValue(storageFailure());

    render(<ApplicationRoot />);

    expect(
      await screen.findByRole('button', {
        name: 'Retry',
      }),
    ).toBeEnabled();
  });

  it('recovers from failure through the retry button', async () => {
    const user = userEvent.setup();

    initializeDatabase
      .mockResolvedValueOnce(storageFailure())
      .mockResolvedValueOnce(applicationSuccess(undefined));

    render(<ApplicationRoot />);

    await user.click(
      await screen.findByRole('button', {
        name: 'Retry',
      }),
    );

    expect(
      await screen.findByRole('heading', {
        name: 'Workspace ready',
      }),
    ).toBeInTheDocument();

    expect(initializeDatabase).toHaveBeenCalledTimes(2);
  });

  it('returns to the loading screen during retry', async () => {
    const user = userEvent.setup();

    const pending = deferred<ApplicationResult<unknown>>();

    initializeDatabase
      .mockResolvedValueOnce(storageFailure())
      .mockReturnValueOnce(pending.promise);

    render(<ApplicationRoot />);

    await user.click(
      await screen.findByRole('button', {
        name: 'Retry',
      }),
    );

    expect(screen.getByRole('status')).toBeInTheDocument();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await act(async () => {
      pending.resolve(applicationSuccess(undefined));
    });

    expect(
      screen.getByRole('heading', {
        name: 'Workspace ready',
      }),
    ).toBeInTheDocument();
  });

  it('allows another retry after repeated failures', async () => {
    const user = userEvent.setup();

    initializeDatabase
      .mockResolvedValueOnce(storageFailure('First failure.'))
      .mockResolvedValueOnce(storageFailure('Second failure.'))
      .mockResolvedValueOnce(applicationSuccess(undefined));

    render(<ApplicationRoot />);

    await user.click(
      await screen.findByRole('button', {
        name: 'Retry',
      }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Second failure.',
    );

    await user.click(
      screen.getByRole('button', {
        name: 'Retry',
      }),
    );

    expect(
      await screen.findByRole('heading', {
        name: 'Workspace ready',
      }),
    ).toBeInTheDocument();

    expect(initializeDatabase).toHaveBeenCalledTimes(3);
  });

  it('renders unexpected initialization exceptions as errors', async () => {
    initializeDatabase.mockRejectedValue(
      new Error('Unexpected startup exception.'),
    );

    render(<ApplicationRoot />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Unexpected startup exception.',
    );
  });

  it('initializes correctly under React StrictMode', async () => {
    initializeDatabase.mockResolvedValue(applicationSuccess(undefined));

    render(
      <StrictMode>
        <ApplicationRoot />
      </StrictMode>,
    );

    expect(
      await screen.findByRole('heading', {
        name: 'Workspace ready',
      }),
    ).toBeInTheDocument();
  });
});
it('requires explicit consent before opening the limited library', async () => {
  const { createDependencies } =
    await import('@composition/create-dependencies');
  const packs = createDependencies().contentPersistence;
  const proceed = vi.fn(() => true);
  Object.assign(packs, {
    recoveryMessage: 'broken',
    continueValidated: proceed,
  });
  try {
    initializeDatabase.mockResolvedValue(applicationSuccess(undefined));
    restoreContent.mockResolvedValue(
      storageFailure('Unavailable packs: broken'),
    );
    render(<ApplicationRoot />);
    const button = await screen.findByText('Continue with validated packs');
    expect(proceed).not.toHaveBeenCalled();
    expect(screen.queryByText('Workspace ready')).toBeNull();
    await userEvent.setup().click(button);
    expect(proceed).toHaveBeenCalledOnce();
    expect(screen.getByText('Workspace ready')).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('broken');
  } finally {
    packs.recoveryMessage = '';
  }
});
