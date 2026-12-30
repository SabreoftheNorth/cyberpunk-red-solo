// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { cleanup, render, screen } from '@testing-library/react';

import { MemoryRouter } from 'react-router-dom';

import { AppRoutes } from '@presentation/routes/AppRoutes';

import { MODULES } from '@presentation/routes/module-registry';

import { useWorkspaceStore } from '@presentation/stores/workspace-store';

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
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Workspace landmark integration', () => {
  it.each(MODULES)('provides unique page landmarks for $label', (module) => {
    render(
      <MemoryRouter initialEntries={[module.path]}>
        <AppRoutes />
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
