// @vitest-environment jsdom

import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { createDependencies } from '@composition/create-dependencies';
import { ApplicationProvider } from '@presentation/providers/ApplicationProvider';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { cleanup, render, screen, within } from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import { MemoryRouter } from 'react-router-dom';

import { AppRoutes } from '@presentation/routes/AppRoutes';

import { TestCampaignWorkspaceProvider } from '../../../fixtures/campaign-workspace-fixtures';

import { MODULES } from '@presentation/routes/module-registry';

import { useWorkspaceStore } from '@presentation/stores/workspace-store';

function renderWorkspace(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ApplicationProvider dependencies={dependencies}>
        <TestCampaignWorkspaceProvider>
          <AppRoutes />
        </TestCampaignWorkspaceProvider>
      </ApplicationProvider>
    </MemoryRouter>,
  );
}

function desktopSidebar() {
  return within(
    screen.getByRole('complementary', {
      name: 'Workspace sidebar',
    }),
  );
}

let dependencies: ReturnType<typeof createDependencies>;

beforeEach(() => {
  dependencies = createDependencies(
    `solo-gameplay-test-${crypto.randomUUID()}`,
  );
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
});

afterEach(async () => {
  cleanup();
  await dependencies.database.delete();
  vi.unstubAllGlobals();
});

describe('Application shell', () => {
  it('renders the overview by default', () => {
    renderWorkspace();

    expect(
      screen.getByRole('heading', {
        name: 'Overview',
        level: 1,
      }),
    ).toBeInTheDocument();
  });

  it('renders the application header', () => {
    renderWorkspace();

    expect(
      screen.getByRole('banner', { name: 'Application header' }),
    ).toBeInTheDocument();
  });

  it('renders the desktop sidebar', () => {
    renderWorkspace();

    expect(
      screen.getByRole('complementary', {
        name: 'Workspace sidebar',
      }),
    ).toBeInTheDocument();
  });

  it('provides one main landmark', () => {
    renderWorkspace();

    expect(screen.getAllByRole('main')).toHaveLength(1);
  });

  it('renders the system status bar', () => {
    renderWorkspace();

    expect(screen.getByRole('contentinfo')).toHaveTextContent('System ready');
  });

  it('shows the absence of an active campaign', () => {
    renderWorkspace();

    expect(
      screen.getByRole('heading', {
        name: 'No active campaign',
      }),
    ).toBeInTheDocument();
  });

  it('renders every registered navigation link', () => {
    renderWorkspace();

    for (const module of MODULES) {
      expect(
        desktopSidebar().getByRole('link', { name: module.label }),
      ).toBeInTheDocument();
    }
  });

  it('marks the current route as active', () => {
    renderWorkspace('/missions');

    expect(
      desktopSidebar().getByRole('link', { name: 'Missions' }),
    ).toHaveAttribute('aria-current', 'page');
  });

  it('does not mark unrelated routes as active', () => {
    renderWorkspace('/missions');

    expect(
      desktopSidebar().getByRole('link', { name: 'Overview' }),
    ).not.toHaveAttribute('aria-current', 'page');
  });

  it('navigates between workspace modules', async () => {
    const user = userEvent.setup();

    renderWorkspace();

    await user.click(desktopSidebar().getByRole('link', { name: 'Oracle' }));

    expect(
      screen.getByRole('heading', {
        name: 'Oracle',
        level: 1,
      }),
    ).toBeInTheDocument();
  });

  it('preserves the header during navigation', async () => {
    const user = userEvent.setup();

    renderWorkspace();

    const header = screen.getByRole('banner', { name: 'Application header' });

    await user.click(desktopSidebar().getByRole('link', { name: 'Journal' }));

    expect(screen.getByRole('banner', { name: 'Application header' })).toBe(
      header,
    );
  });

  it('navigates to campaign management', async () => {
    const user = userEvent.setup();

    renderWorkspace();

    await user.click(
      screen.getByRole('button', {
        name: 'Campaign manager',
      }),
    );

    expect(
      screen.getByRole('heading', {
        name: 'Campaign Manager',
        level: 1,
      }),
    ).toBeInTheDocument();
  });

  it('opens settings from the header', async () => {
    const user = userEvent.setup();

    renderWorkspace();

    await user.click(
      screen.getByRole('link', {
        name: 'Open settings',
      }),
    );

    expect(
      screen.getByRole('heading', {
        name: 'Settings',
        level: 1,
      }),
    ).toBeInTheDocument();
  });

  it('collapses the desktop sidebar', async () => {
    const user = userEvent.setup();

    renderWorkspace();

    await user.click(
      screen.getByRole('button', {
        name: 'Collapse sidebar',
      }),
    );

    expect(useWorkspaceStore.getState().sidebarCollapsed).toBe(true);

    expect(
      screen.getByRole('button', {
        name: 'Expand sidebar',
      }),
    ).toBeInTheDocument();
  });

  it('preserves sidebar state across routes', async () => {
    const user = userEvent.setup();

    renderWorkspace();

    await user.click(
      screen.getByRole('button', {
        name: 'Collapse sidebar',
      }),
    );

    await user.click(desktopSidebar().getByRole('link', { name: 'Missions' }));

    expect(useWorkspaceStore.getState().sidebarCollapsed).toBe(true);
  });

  it('provides a working skip link', async () => {
    const user = userEvent.setup();

    renderWorkspace();

    await user.click(
      screen.getByRole('link', {
        name: 'Skip to main content',
      }),
    );

    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('handles unknown routes', () => {
    renderWorkspace('/does-not-exist');

    expect(
      screen.getByRole('heading', {
        name: 'Workspace not found',
        level: 1,
      }),
    ).toBeInTheDocument();
  });

  it('recovers from unknown routes', async () => {
    const user = userEvent.setup();

    renderWorkspace('/does-not-exist');

    await user.click(
      screen.getByRole('button', {
        name: 'Return to overview',
      }),
    );

    expect(
      screen.getByRole('heading', {
        name: 'Overview',
        level: 1,
      }),
    ).toBeInTheDocument();
  });
});

describe('Planned modules', () => {
  const plannedModules = MODULES.filter(
    (module) => module.status === 'planned',
  );

  it.each(plannedModules)('provides a dedicated $label workspace', (module) => {
    renderWorkspace(module.path);

    expect(
      screen.getByRole('heading', {
        name: module.label,
        level: 1,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText(`${module.label} is not available yet`),
    ).toBeInTheDocument();
  });
});

describe('Settings screen', () => {
  it('displays workspace preferences', () => {
    renderWorkspace('/settings');

    expect(
      screen.getByRole('combobox', {
        name: 'Display density',
      }),
    ).toHaveValue('comfortable');
  });

  it('changes display density', async () => {
    const user = userEvent.setup();

    renderWorkspace('/settings');

    await user.selectOptions(
      screen.getByRole('combobox', {
        name: 'Display density',
      }),
      'compact',
    );

    expect(useWorkspaceStore.getState().density).toBe('compact');
  });

  it('updates sidebar preferences', async () => {
    const user = userEvent.setup();

    renderWorkspace('/settings');

    await user.click(
      screen.getByRole('checkbox', {
        name: 'Collapse desktop sidebar',
      }),
    );

    expect(useWorkspaceStore.getState().sidebarCollapsed).toBe(true);
  });

  it('resets workspace preferences', async () => {
    const user = userEvent.setup();

    renderWorkspace('/settings');

    await user.selectOptions(
      screen.getByRole('combobox', {
        name: 'Display density',
      }),
      'compact',
    );

    await user.click(
      screen.getByRole('button', {
        name: 'Reset preferences',
      }),
    );

    expect(
      screen.getByRole('combobox', {
        name: 'Display density',
      }),
    ).toHaveValue('comfortable');
  });
});

describe('Available gameplay modules', () => {
  it('resolves and persists a manual generic dice roll', async () => {
    const user = userEvent.setup();
    renderWorkspace('/dice');
    await user.selectOptions(screen.getByLabelText('Check type'), 'dice');
    await user.click(screen.getByLabelText('Manual dice'));
    const reading = screen.getByLabelText('Dice values (comma separated)');
    expect(reading).toHaveDisplayValue('');
    await user.type(reading, '3,4');
    await user.click(screen.getByRole('button', { name: 'Resolve roll' }));
    expect(await screen.findByText(/^Total 7 \(3, 4\) ·/)).toBeInTheDocument();
    const result = await dependencies.gameplay.list(null);
    expect(result.ok && result.value.map((r) => r.kind)).toEqual(['dice']);
  });
  it('resolves and persists a manual closed question', async () => {
    const user = userEvent.setup();
    renderWorkspace('/oracle');
    await user.type(screen.getByLabelText('Question'), 'Is the door open?');
    await user.click(screen.getByLabelText('Manual dice'));
    const reading = screen.getByLabelText('d100 result');
    expect(reading).toHaveDisplayValue('');
    await user.type(reading, '50');
    await user.click(screen.getByRole('button', { name: 'Resolve roll' }));
    expect(
      await screen.findByText(/^Is the door open\? — .* ·/),
    ).toBeInTheDocument();
    const result = await dependencies.gameplay.list(null);
    expect(result.ok && result.value.map((r) => r.kind)).toEqual(['closed']);
  });
});

describe('Random table workspace', () => {
  it('explains how to install content in an empty library', () => {
    renderWorkspace('/tables');
    expect(screen.getByText(/Your library is empty/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Roll table' })).toBeDisabled();
  });
  it('selects a table card and persists a manual result', async () => {
    const user = userEvent.setup();
    const imported = await dependencies.contentPersistence.importJson(
      JSON.stringify({
        schemaVersion: 1,
        id: 'demo-inspiration',
        version: 1,
        title: 'Demo inspiration (not official)',
        classification: 'custom',
        tables: [
          {
            id: 'demo-verbs',
            version: 1,
            title: 'Verbs',
            category: 'Demo oracle',
            source:
              'Original synthetic demonstration, not official RED content',
            expression: { count: 1, sides: 6, modifier: 0 },
            entries: [
              { id: 'e1', min: 1, max: 1, text: 'Observe' },
              { id: 'e2', min: 2, max: 2, text: 'Search' },
              { id: 'e3', min: 3, max: 3, text: 'Follow' },
              { id: 'e4', min: 4, max: 4, text: 'Negotiate' },
              { id: 'e5', min: 5, max: 5, text: 'Repair' },
              { id: 'e6', min: 6, max: 6, text: 'Escape' },
            ],
          },
          {
            id: 'demo-nouns',
            version: 1,
            title: 'Nouns',
            category: 'Demo oracle',
            source:
              'Original synthetic demonstration, not official RED content',
            expression: { count: 1, sides: 6, modifier: 0 },
            entries: [
              { id: 'e1', min: 1, max: 1, text: 'Courier' },
              { id: 'e2', min: 2, max: 2, text: 'Terminal' },
              { id: 'e3', min: 3, max: 3, text: 'Alley' },
              { id: 'e4', min: 4, max: 4, text: 'Package' },
              { id: 'e5', min: 5, max: 5, text: 'Witness' },
              { id: 'e6', min: 6, max: 6, text: 'Vehicle' },
            ],
          },
          {
            id: 'demo-adjectives',
            version: 1,
            title: 'Adjectives',
            category: 'Demo oracle',
            source:
              'Original synthetic demonstration, not official RED content',
            expression: { count: 1, sides: 6, modifier: 0 },
            entries: [
              { id: 'e1', min: 1, max: 1, text: 'Quiet' },
              { id: 'e2', min: 2, max: 2, text: 'Broken' },
              { id: 'e3', min: 3, max: 3, text: 'Hidden' },
              { id: 'e4', min: 4, max: 4, text: 'Unusual' },
              { id: 'e5', min: 5, max: 5, text: 'Urgent' },
              { id: 'e6', min: 6, max: 6, text: 'Unfamiliar' },
            ],
          },
        ],
      }),
    );
    expect(imported.ok).toBe(true);
    renderWorkspace('/tables');
    await user.click(screen.getByRole('button', { name: /^Verbs/ }));
    await user.click(screen.getByText(/^Roll settings/));
    await user.click(screen.getByLabelText('Manual table dice'));
    await user.type(
      screen.getByLabelText('Dice values (comma separated)'),
      '1',
    );
    await user.click(screen.getByRole('button', { name: 'Roll table' }));
    expect(await screen.findByText(/^Verbs: Observe ·/)).toBeInTheDocument();
    const result = await dependencies.gameplay.list(null);
    expect(result.ok && result.value.map((r) => r.kind)).toEqual(['table']);
  });
});
