// @vitest-environment jsdom

import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { createDependencies } from '@composition/create-dependencies';
import { ApplicationProvider } from '@presentation/providers/ApplicationProvider';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { cleanup, render, screen } from '@testing-library/react';

import { MemoryRouter } from 'react-router-dom';

import { AppRoutes } from '@presentation/routes/AppRoutes';

import { TestCampaignWorkspaceProvider } from '../../fixtures/campaign-workspace-fixtures';

import { MODULES } from '@presentation/routes/module-registry';

import { useWorkspaceStore } from '@presentation/stores/workspace-store';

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

describe('Workspace landmark integration', () => {
  it.each(MODULES)('provides unique page landmarks for $label', (module) => {
    render(
      <MemoryRouter initialEntries={[module.path]}>
        <ApplicationProvider dependencies={dependencies}>
          <TestCampaignWorkspaceProvider>
            <AppRoutes />
          </TestCampaignWorkspaceProvider>
        </ApplicationProvider>
      </MemoryRouter>,
    );

    expect(screen.getAllByRole('banner')).toHaveLength(1);

    expect(screen.getAllByRole('main')).toHaveLength(1);

    expect(screen.getAllByRole('contentinfo')).toHaveLength(1);

    expect(
      screen.getAllByRole('heading', {
        level: 1,
      }),
    ).toHaveLength(1);
  });
});
