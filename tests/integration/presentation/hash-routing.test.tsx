// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';

import { TestCampaignWorkspaceProvider } from '../../fixtures/campaign-workspace-fixtures';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { cleanup, render, screen, within } from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import { App } from '@presentation/app/App';

import { useWorkspaceStore } from '@presentation/stores/workspace-store';

beforeEach(() => {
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

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();

  window.history.replaceState(null, '', '/');
});

describe('Production hash routing', () => {
  it('renders the root workspace', () => {
    render(
      <TestCampaignWorkspaceProvider>
        <App />
      </TestCampaignWorkspaceProvider>,
    );

    expect(
      screen.getByRole('heading', {
        name: 'Overview',
        level: 1,
      }),
    ).toBeInTheDocument();
  });

  it('supports direct module URLs', () => {
    window.history.replaceState(null, '', '/#/missions');

    render(
      <TestCampaignWorkspaceProvider>
        <App />
      </TestCampaignWorkspaceProvider>,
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
      <TestCampaignWorkspaceProvider>
        <App />
      </TestCampaignWorkspaceProvider>,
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
      <TestCampaignWorkspaceProvider>
        <App />
      </TestCampaignWorkspaceProvider>,
    );

    first.unmount();

    render(
      <TestCampaignWorkspaceProvider>
        <App />
      </TestCampaignWorkspaceProvider>,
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
      <TestCampaignWorkspaceProvider>
        <App />
      </TestCampaignWorkspaceProvider>,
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
      <TestCampaignWorkspaceProvider>
        <App />
      </TestCampaignWorkspaceProvider>,
    );

    await user.click(
      screen.getByRole('button', {
        name: 'Return to overview',
      }),
    );

    expect(window.location.hash).toBe('#/');

    expect(
      screen.getByRole('heading', {
        name: 'Overview',
        level: 1,
      }),
    ).toBeInTheDocument();
  });
});
