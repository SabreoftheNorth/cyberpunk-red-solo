// @vitest-environment jsdom

import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { createDependencies } from '@composition/create-dependencies';
import { ApplicationProvider } from '@presentation/providers/ApplicationProvider';

import { TestCampaignWorkspaceProvider } from '../../fixtures/campaign-workspace-fixtures';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { cleanup, render, screen, within } from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import { App } from '@presentation/app/App';

import { useWorkspaceStore } from '@presentation/stores/workspace-store';

let dependencies: ReturnType<typeof createDependencies>;

beforeEach(() => {
  dependencies = createDependencies(
    `solo-gameplay-test-${crypto.randomUUID()}`,
  );
  useWorkspaceStore.getState().resetWorkspace();

  window.history.replaceState(null, '', '/#/');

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
});

afterEach(async () => {
  cleanup();
  await dependencies.database.delete();
  vi.unstubAllGlobals();

  window.history.replaceState(null, '', '/');
});

describe('Production hash routing', () => {
  it('renders the root workspace', () => {
    render(
      <ApplicationProvider dependencies={dependencies}>
        <TestCampaignWorkspaceProvider>
          <App />
        </TestCampaignWorkspaceProvider>
      </ApplicationProvider>,
    );

    expect(
      screen.getByRole('heading', {
        name: 'Welcome to Night City',
        level: 1,
      }),
    ).toBeInTheDocument();
  });

  it('supports direct module URLs', () => {
    window.history.replaceState(null, '', '/#/missions');

    render(
      <ApplicationProvider dependencies={dependencies}>
        <TestCampaignWorkspaceProvider>
          <App />
        </TestCampaignWorkspaceProvider>
      </ApplicationProvider>,
    );

    expect(
      screen.getByRole('heading', {
        name: 'Missions',
        level: 1,
      }),
    ).toBeInTheDocument();
  });

  it('updates the URL when navigating', async () => {
    const user = userEvent.setup();

    render(
      <ApplicationProvider dependencies={dependencies}>
        <TestCampaignWorkspaceProvider>
          <App />
        </TestCampaignWorkspaceProvider>
      </ApplicationProvider>,
    );

    const sidebar = within(
      screen.getByRole('complementary', {
        name: 'Workspace sidebar',
      }),
    );

    await user.click(
      sidebar.getByRole('link', {
        name: 'Oracle',
      }),
    );

    expect(window.location.hash).toBe('#/oracle');
  });

  it('preserves a route across remounting', () => {
    window.history.replaceState(null, '', '/#/journal');

    const first = render(
      <ApplicationProvider dependencies={dependencies}>
        <TestCampaignWorkspaceProvider>
          <App />
        </TestCampaignWorkspaceProvider>
      </ApplicationProvider>,
    );

    first.unmount();

    render(
      <ApplicationProvider dependencies={dependencies}>
        <TestCampaignWorkspaceProvider>
          <App />
        </TestCampaignWorkspaceProvider>
      </ApplicationProvider>,
    );

    expect(
      screen.getByRole('heading', {
        name: 'Journal',
        level: 1,
      }),
    ).toBeInTheDocument();
  });

  it('handles unknown hash routes', () => {
    window.history.replaceState(null, '', '/#/unknown-workspace');

    render(
      <ApplicationProvider dependencies={dependencies}>
        <TestCampaignWorkspaceProvider>
          <App />
        </TestCampaignWorkspaceProvider>
      </ApplicationProvider>,
    );

    expect(
      screen.getByRole('heading', {
        name: 'Workspace not found',
        level: 1,
      }),
    ).toBeInTheDocument();
  });

  it('recovers from an unknown hash route', async () => {
    const user = userEvent.setup();

    window.history.replaceState(null, '', '/#/unknown-workspace');

    render(
      <ApplicationProvider dependencies={dependencies}>
        <TestCampaignWorkspaceProvider>
          <App />
        </TestCampaignWorkspaceProvider>
      </ApplicationProvider>,
    );

    await user.click(
      screen.getByRole('button', {
        name: 'Return to overview',
      }),
    );

    expect(window.location.hash).toBe('#/');

    expect(
      screen.getByRole('heading', {
        name: 'Welcome to Night City',
        level: 1,
      }),
    ).toBeInTheDocument();
  });
});
