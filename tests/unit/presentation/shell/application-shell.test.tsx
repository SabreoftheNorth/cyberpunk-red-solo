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
        name: 'Welcome to Night City',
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
    expect(screen.getByText('No campaign required')).toBeVisible();

    expect(
      screen.getByRole('heading', {
        name: 'Standalone play',
      }),
    ).toBeInTheDocument();
  });

  it('renders every registered navigation link', async () => {
    const user = userEvent.setup();
    renderWorkspace();

    await user.click(
      desktopSidebar().getByRole('button', { name: 'More destinations' }),
    );
    for (const module of MODULES) {
      expect(
        desktopSidebar().getByRole('link', { name: module.label }),
      ).toBeInTheDocument();
    }
  });

  it('marks the current route as active', async () => {
    const user = userEvent.setup();
    renderWorkspace('/missions');

    await user.click(
      desktopSidebar().getByRole('button', { name: 'More destinations' }),
    );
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

    await user.click(
      desktopSidebar().getByRole('button', { name: 'More destinations' }),
    );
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
        name: 'Campaigns',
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
        name: 'Compact navigation',
      }),
    );

    expect(useWorkspaceStore.getState().sidebarCollapsed).toBe(true);

    expect(
      screen.getByRole('button', {
        name: 'Show navigation labels',
      }),
    ).toBeInTheDocument();
  });

  it('preserves sidebar state across routes', async () => {
    const user = userEvent.setup();

    renderWorkspace();

    await user.click(
      screen.getByRole('button', {
        name: 'Compact navigation',
      }),
    );

    await user.click(
      desktopSidebar().getByRole('button', { name: 'More destinations' }),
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
        name: 'Welcome to Night City',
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
        name: 'Compact desktop navigation',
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
it('discloses planned routes separately and restores focus on Escape', async () => {
  const user = userEvent.setup();
  renderWorkspace();
  const trigger = desktopSidebar().getByRole('button', {
    name: 'More destinations',
  });
  expect(desktopSidebar().queryByRole('link', { name: 'Journal' })).toBeNull();
  await user.click(trigger);
  expect(desktopSidebar().getByText(/Planned · unavailable/)).toBeVisible();
  await user.tab();
  await user.keyboard('{Escape}');
  expect(trigger).toHaveFocus();
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
});
it('opens History by shortcut and resets artwork and contrast preferences', async () => {
  const user = userEvent.setup();
  renderWorkspace('/settings');
  await user.click(screen.getByLabelText('High contrast'));
  await user.click(screen.getByLabelText('Hide scene artwork'));
  expect(useWorkspaceStore.getState()).toMatchObject({
    artwork: false,
    highContrast: true,
  });
  await user.click(screen.getByText('Reset preferences'));
  expect(useWorkspaceStore.getState()).toMatchObject({
    artwork: true,
    highContrast: false,
  });
  await user.keyboard('{Alt>}5{/Alt}');
  expect(
    await screen.findByRole('heading', { name: 'History', level: 1 }),
  ).toBeInTheDocument();
  expect(
    desktopSidebar().getByRole('link', { name: 'History' }),
  ).toHaveAttribute('aria-current', 'page');
});
it('carries a note between tool history and the shared history destination', async () => {
  const user = userEvent.setup();
  renderWorkspace('/dice');
  await user.click(screen.getByRole('button', { name: 'Resolve roll' }));
  const entry = await screen.findByText(/vs DV 15 ·/);
  await user.click(entry);
  await user.type(screen.getByLabelText('Narrative interpretation'), 'Signal');
  await user.click(desktopSidebar().getByRole('link', { name: 'History' }));
  expect(await screen.findByDisplayValue('Signal')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Save interpretation' }));
  expect(await screen.findByText('Saved.')).toBeVisible();
  await user.click(
    desktopSidebar().getByRole('link', { name: 'Dice & Checks' }),
  );
  expect(await screen.findByDisplayValue('Signal')).toBeVisible();
});

describe('Table sources', () => {
  it('navigates the catalog as one keyboard stop without selecting on focus', async () => {
    const user = userEvent.setup();
    await dependencies.contentPersistence.installStarter();
    renderWorkspace('/tables');
    screen.getByLabelText('Category').focus();
    await user.tab();
    expect(screen.getByRole('button', { name: /^Verbs/ })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('button', { name: /^Nouns/ })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Roll table' })).toBeDisabled();
    await user.keyboard('{Enter}{Tab}');
    expect(screen.getByText('View entries')).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Roll table' })).toBeEnabled();
  });

  it('offers original prompts explicitly, previews entries and preserves an empty history until rolling', async () => {
    const user = userEvent.setup();
    renderWorkspace('/tables');
    expect(await dependencies.database.contentPacks.count()).toBe(0);
    await user.click(
      screen.getByRole('button', { name: 'Add Street Signals' }),
    );
    await user.click(
      await screen.findByRole('button', { name: /^Scene details/ }),
    );
    expect(
      screen.getByText('Street Signals · Original · unofficial'),
    ).toBeVisible();
    await user.click(screen.getByText('View entries'));
    expect(screen.getByText(/Every clock/)).toBeVisible();
    expect(await dependencies.gameplay.list(null)).toMatchObject({
      ok: true,
      value: [],
    });
    await user.click(screen.getByLabelText('Manual table dice'));
    await user.type(
      screen.getByLabelText('Dice values (comma separated)'),
      '6',
    );
    await user.click(screen.getByRole('button', { name: /^Verbs/ }));
    expect(screen.getByLabelText('Dice values (comma separated)')).toHaveValue(
      '',
    );
    await user.type(screen.getByLabelText('Search tables'), 'nouns');
    expect(screen.getByRole('button', { name: 'Roll table' })).toBeDisabled();
    expect(await dependencies.database.contentPacks.count()).toBe(1);
  });
  it('keeps file management in Settings and reports invalid imports without replacing packs', async () => {
    const user = userEvent.setup();
    await dependencies.contentPersistence.installStarter();
    renderWorkspace('/settings');
    await user.click(screen.getByRole('button', { name: 'Content packs' }));
    const input = screen.getByLabelText('Import JSON content pack');
    await user.upload(
      input,
      new File(['{'], 'bad.json', { type: 'application/json' }),
    );
    expect(await screen.findByText('Invalid JSON.')).toBeVisible();
    expect(await dependencies.database.contentPacks.count()).toBe(1);
    await user.click(screen.getByText('Browse tables'));
    expect(screen.queryByLabelText('Import JSON content pack')).toBeNull();
    expect(screen.getByRole('button', { name: /^Verbs/ })).toBeVisible();
  });
  it('offers no substitute or install when the only pack is unavailable', async () => {
    await dependencies.database.contentPacks.add({ id: 'broken', text: '{' });
    expect((await dependencies.contentPersistence.restore()).ok).toBe(false);
    expect(dependencies.contentPersistence.continueValidated()).toBe(true);
    renderWorkspace('/tables');
    expect(screen.queryByText('Add Street Signals')).toBeNull();
    expect(
      screen.getByText('No validated tables are available.'),
    ).toBeVisible();
    expect((await dependencies.contentPersistence.installStarter()).ok).toBe(
      false,
    );
    expect(await dependencies.database.contentPacks.toArray()).toEqual([
      { id: 'broken', text: '{' },
    ]);
  });
});

it('finds the saved Oracle note by text and type and persists choices independently', async () => {
  const user = userEvent.setup();
  renderWorkspace('/oracle');
  await user.type(screen.getByLabelText('Question'), 'Is it clear?');
  await user.click(screen.getByRole('button', { name: 'Resolve roll' }));
  await user.click(await screen.findByRole('button', { name: 'Keep' }));
  await user.type(
    screen.getByLabelText('Narrative interpretation'),
    'A hidden exit',
  );
  await user.click(screen.getByText('Save interpretation'));
  await screen.findByText('Saved.');
  await user.click(desktopSidebar().getByRole('link', { name: 'History' }));
  await user.type(screen.getByLabelText('Search history'), 'HIDDEN');
  expect(await screen.findByText('Kept')).toBeVisible();
  await user.selectOptions(screen.getByLabelText('Show'), 'open');
  expect(screen.getByText('No matching rolls.')).toBeVisible();
  await user.selectOptions(screen.getByLabelText('Show'), 'closed');
  await user.click(screen.getByText('Pass'));
  expect(await screen.findByText('Passed')).toBeVisible();
  expect(await dependencies.database.rollHistory.toArray()).toMatchObject([
    {
      kind: 'closed',
      interpretation: 'A hidden exit',
      disposition: 'Passed',
      result: { question: 'Is it clear?' },
    },
  ]);
});

it('chooses without dice and resumes a linked manual lookup after reopening history', async () => {
  const user = userEvent.setup();
  const table = {
    id: 'route',
    version: 1,
    title: 'Routes',
    source: 'Fixture',
    category: 'Test',
    expression: { count: 1, sides: 6, modifier: 0 },
  };
  const entry = { id: 'a', min: 1, max: 6, text: 'Detour' };
  const pack = {
    schemaVersion: 2,
    id: 'routes',
    title: 'Waypoints',
    version: 4,
    classification: 'custom',
    tables: [
      {
        ...table,
        entries: [
          {
            ...entry,
            link: {
              mode: 'conditional',
              condition: 'Is the gate open?',
              tableId: 'exit',
              version: 1,
            },
          },
        ],
      },
      {
        ...table,
        id: 'exit',
        title: 'Exit',
        entries: [{ ...entry, text: 'Pier' }],
      },
    ],
  };
  expect(
    (await dependencies.contentPersistence.importJson(JSON.stringify(pack))).ok,
  ).toBe(true);
  const view = renderWorkspace('/tables');
  await user.click(screen.getByRole('button', { name: /^Routes/ }));
  await user.click(screen.getByText('View entries'));
  await user.click(
    screen.getByRole('button', { name: 'Choose entry 1 without rolling' }),
  );
  expect(await screen.findByText('Player-selected · no dice')).toBeVisible();
  await screen.findByText('Save interpretation');
  view.unmount();
  renderWorkspace('/history');
  await user.click(await screen.findByText(/Routes · Player-selected/));
  await user.click(screen.getByText('Continue follow-up'));
  expect(await screen.findByText('Is the gate open?')).toBeVisible();
  await user.click(screen.getByLabelText('Manual table dice'));
  await user.click(screen.getByText('Condition met · Use manual dice'));
  expect(await screen.findByRole('alert')).toBeVisible();
  expect(await dependencies.database.rollHistory.count()).toBe(1);
  await user.type(screen.getByLabelText(/Follow-up dice values/), '4');
  await user.click(screen.getByText('Condition met · Use manual dice'));
  await screen.findByText(/Routes: Pier/);
  const latest = within(
    screen.getByRole('region', { name: 'Latest table result' }),
  );
  await user.click(latest.getByText('Modify suggestion'));
  await user.type(latest.getByLabelText('Modified suggestion'), 'Dock three');
  await user.click(latest.getByText('Save suggestion'));
  await latest.findByText('Player-modified suggestion');
  await user.click(latest.getByText('Keep'));
  await screen.findByText('Kept');
  const rows = await dependencies.database.rollHistory.toArray();
  expect(rows).toHaveLength(2);
  expect(rows.find((r) => r.disposition)).toMatchObject({
    suggestion: 'Dock three',
    disposition: 'Kept',
    result: {
      origin: 'selected',
      roll: null,
      pack: { packVersion: 4 },
      steps: [
        { roll: { origin: 'manual', total: 4 }, entry: { text: 'Pier' } },
      ],
    },
  });
});
