// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { applicationSuccess } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';

import { CampaignManagerScreen } from '@presentation/features/campaigns/CampaignManagerScreen';
import { CampaignContext } from '@presentation/components/navigation/CampaignContext';
import { OverviewScreen } from '@presentation/features/overview/OverviewScreen';

import { createCampaignFixtures } from '../../../fixtures/campaign-fixtures';

import {
  createCampaignWorkspaceFixture,
  TestCampaignWorkspaceProvider,
} from '../../../fixtures/campaign-workspace-fixtures';

import type { CampaignWorkspaceController } from '@presentation/features/campaigns/workspace/campaign-workspace-context';

vi.mock('@presentation/features/overview/NarrativeWorkspacePanel', () => ({
  NarrativeWorkspacePanel: () => null,
}));

afterEach(cleanup);

function setup(overrides: Partial<CampaignWorkspaceController> = {}) {
  const workspace = createCampaignWorkspaceFixture(overrides);

  render(
    <TestCampaignWorkspaceProvider workspace={workspace}>
      <MemoryRouter>
        <CampaignManagerScreen />
      </MemoryRouter>
    </TestCampaignWorkspaceProvider>,
  );

  return workspace;
}

describe('Campaign Manager presentation', () => {
  it('displays the empty campaign library', () => {
    setup();

    expect(
      screen.getByText('Your campaign library is empty'),
    ).toBeInTheDocument();
  });

  it('displays the loading state', () => {
    setup({ loading: true });

    expect(screen.getByText('Loading campaigns')).toBeInTheDocument();
  });

  it('displays a library error', () => {
    setup({
      listError: createApplicationError(
        'PERSISTENCE_ERROR',
        'Campaign storage unavailable.',
      ),
    });

    expect(
      screen.getByText('Campaign storage unavailable.'),
    ).toBeInTheDocument();
  });

  it('renders campaign records', () => {
    const fixtures = createCampaignFixtures();

    setup({
      campaigns: [
        fixtures.create({ name: 'Campaign Alpha' }),
        fixtures.create({ name: 'Campaign Beta' }),
      ],
    });

    expect(
      screen.getByRole('heading', { name: 'Campaign Alpha' }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: 'Campaign Beta' }),
    ).toBeInTheDocument();
  });

  it('filters campaigns by search', async () => {
    const user = userEvent.setup();
    const fixtures = createCampaignFixtures();

    setup({
      campaigns: [
        fixtures.create({ name: 'Campaign Alpha' }),
        fixtures.create({ name: 'Campaign Beta' }),
      ],
    });

    await user.type(
      screen.getByRole('searchbox', { name: 'Search campaigns' }),
      'Alpha',
    );

    expect(
      screen.getByRole('heading', { name: 'Campaign Alpha' }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('heading', { name: 'Campaign Beta' }),
    ).not.toBeInTheDocument();
  });

  it('filters campaigns by approach', async () => {
    const user = userEvent.setup();
    const fixtures = createCampaignFixtures();

    setup({
      campaigns: [
        fixtures.create({ name: 'Authored campaign', approach: 'authored' }),
        fixtures.create({ name: 'Hybrid campaign', approach: 'hybrid' }),
      ],
    });

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Approach' }),
      'authored',
    );

    expect(
      screen.getByRole('heading', { name: 'Authored campaign' }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('heading', { name: 'Hybrid campaign' }),
    ).not.toBeInTheDocument();
  });

  it('filters campaigns by status', async () => {
    const user = userEvent.setup();

    setup({
      campaigns: [createCampaignFixtures().create()],
    });

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Status' }),
      'archived',
    );

    expect(screen.getByText('No matching campaigns')).toBeInTheDocument();
  });

  it('sorts campaigns by name', async () => {
    const user = userEvent.setup();
    const fixtures = createCampaignFixtures();

    setup({
      campaigns: [
        fixtures.create({ name: 'Zulu campaign' }),
        fixtures.create({ name: 'Alpha campaign' }),
      ],
    });

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Sort by' }),
      'name-ascending',
    );

    const headings = screen.getAllByRole('heading', {
      name: /^(Alpha|Zulu) campaign$/,
    });

    expect(headings.map((heading) => heading.textContent)).toEqual([
      'Alpha campaign',
      'Zulu campaign',
    ]);
  });

  it('dispatches a selection command', async () => {
    const user = userEvent.setup();
    const campaign = createCampaignFixtures().create();
    const execute = vi.fn(async () => applicationSuccess(campaign));

    setup({ campaigns: [campaign], execute });

    await user.click(screen.getByRole('button', { name: 'Select campaign' }));

    expect(execute).toHaveBeenCalledWith({
      type: 'workspace.select-campaign',
      payload: { campaignId: campaign.id },
    });
  });

  it('dispatches a clear selection command', async () => {
    const user = userEvent.setup();
    const campaign = createCampaignFixtures().create();
    const execute = vi.fn(async () => applicationSuccess(null));

    setup({
      campaigns: [campaign],
      selectedCampaign: campaign,
      execute,
    });

    await user.click(screen.getByRole('button', { name: 'Clear selection' }));

    expect(execute).toHaveBeenCalledWith({
      type: 'workspace.clear-campaign-selection',
      payload: null,
    });
  });

  it('provides explicit recovery for selection errors', () => {
    setup({
      selectionError: createApplicationError(
        'NOT_FOUND',
        'Selected campaign does not exist.',
      ),
    });

    expect(
      screen.getByText(/Selected campaign does not exist/),
    ).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: 'Clear selection' }),
    ).toBeEnabled();
  });

  it('exposes appropriate draft lifecycle controls', async () => {
    setup({ campaigns: [createCampaignFixtures().create()] });
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Status & archive' }));

    expect(screen.getByRole('button', { name: 'Activate' })).toBeEnabled();

    expect(screen.getByRole('button', { name: 'Archive' })).toBeEnabled();

    expect(
      screen.queryByRole('button', { name: 'Pause' }),
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole('button', { name: 'Restore campaign' }),
    ).not.toBeInTheDocument();
  });

  it('disables mutation controls while busy', () => {
    setup({
      campaigns: [createCampaignFixtures().create()],
      busy: true,
    });

    expect(screen.getByRole('button', { name: 'New campaign' })).toBeDisabled();

    expect(
      screen.getByRole('button', { name: 'Select campaign' }),
    ).toBeDisabled();

    expect(screen.getByRole('button', { name: 'Edit' })).toBeDisabled();
  });
});

describe('Selected campaign shell integration', () => {
  it('displays the selected campaign in navigation', () => {
    const campaign = createCampaignFixtures().create({
      name: 'Selected campaign example',
    });

    render(
      <TestCampaignWorkspaceProvider
        workspace={createCampaignWorkspaceFixture({
          selectedCampaign: campaign,
        })}
      >
        <MemoryRouter>
          <CampaignContext />
        </MemoryRouter>
      </TestCampaignWorkspaceProvider>,
    );

    const link = screen.getByRole('link', {
      name: /Manage campaigns/,
    });

    expect(link).toHaveAttribute('href', '/campaigns');

    expect(within(link).getByText(campaign.name)).toBeInTheDocument();
  });

  it('displays campaign details on the overview', () => {
    const campaign = createCampaignFixtures().create({
      name: 'Overview campaign',
      description: 'An example campaign description.',
      setting: 'Night City',
      settingYear: 2045,
    });

    render(
      <TestCampaignWorkspaceProvider
        workspace={createCampaignWorkspaceFixture({
          selectedCampaign: campaign,
        })}
      >
        <MemoryRouter>
          <OverviewScreen />
        </MemoryRouter>
      </TestCampaignWorkspaceProvider>,
    );

    expect(
      screen.getByRole('heading', { name: campaign.name }),
    ).toBeInTheDocument();

    expect(screen.getByText(campaign.description)).toBeInTheDocument();

    expect(screen.getByText('Night City / 2045')).toBeInTheDocument();
  });
});
