// @vitest-environment jsdom

import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';

import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { createDependencies } from '@composition/create-dependencies';

import { ApplicationProvider } from '@presentation/providers/ApplicationProvider';

import { CampaignWorkspaceProvider } from '@presentation/features/campaigns/workspace/CampaignWorkspaceProvider';

import { CampaignManagerScreen } from '@presentation/features/campaigns/CampaignManagerScreen';

import { CampaignForm } from '@presentation/features/campaigns/CampaignForm';

import { OverviewScreen } from '@presentation/features/overview/OverviewScreen';
import { CampaignContext } from '@presentation/components/navigation/CampaignContext';

import { useCampaignWorkspace } from '@presentation/features/campaigns/workspace/use-campaign-workspace';

import type { ReactNode } from 'react';

let dependencies: ReturnType<typeof createDependencies>;

beforeEach(async () => {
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

  dependencies = createDependencies(
    `campaign-workspace-test-${crypto.randomUUID()}`,
  );

  await dependencies.database.open();
});

afterEach(async () => {
  cleanup();
  await dependencies.database.delete();
});

function WorkspaceProbe() {
  const workspace = useCampaignWorkspace();

  return (
    <div>
      <output aria-label="Workspace loading">
        {String(workspace.loading)}
      </output>

      <output aria-label="Campaign count">{workspace.campaigns.length}</output>

      <output aria-label="Selected campaign ID">
        {workspace.selectedCampaign?.id ?? 'none'}
      </output>

      <output aria-label="Workspace busy">{String(workspace.busy)}</output>

      <output aria-label="Selection error">
        {workspace.selectionError?.code ?? 'none'}
      </output>
    </div>
  );
}

function renderWorkspace(children: ReactNode) {
  return render(
    <ApplicationProvider dependencies={dependencies}>
      <CampaignWorkspaceProvider>
        <MemoryRouter>
          <WorkspaceProbe />
          {children}
        </MemoryRouter>
      </CampaignWorkspaceProvider>
    </ApplicationProvider>,
  );
}

async function waitUntilReady() {
  await waitFor(() => {
    expect(screen.getByLabelText('Workspace loading')).toHaveTextContent(
      'false',
    );

    expect(screen.getByLabelText('Workspace busy')).toHaveTextContent('false');
  });
}

async function seedCampaign(name = 'Integration campaign') {
  const result = await dependencies.campaignServices.commands.create.execute(
    {
      type: 'campaign.create',
      payload: {
        name,
        approach: 'hybrid',
        setting: 'Night City',
        settingYear: 2045,
        startingLocation: 'Watson',
      },
    },
    dependencies.executionContexts.create(),
  );

  if (!result.ok) {
    throw new Error(result.error.message);
  }

  return result.value;
}

describe('Campaign workspace persistence integration', () => {
  it('loads an empty database', async () => {
    renderWorkspace(<CampaignManagerScreen />);

    await waitUntilReady();

    expect(screen.getByLabelText('Campaign count')).toHaveTextContent('0');

    expect(screen.getByLabelText('Selected campaign ID')).toHaveTextContent(
      'none',
    );
  });

  it('loads previously persisted campaigns', async () => {
    const campaign = await seedCampaign();

    renderWorkspace(<CampaignManagerScreen />);

    await waitUntilReady();

    expect(
      screen.getByRole('heading', { name: campaign.name }),
    ).toBeInTheDocument();

    expect(screen.getByLabelText('Campaign count')).toHaveTextContent('1');
  });

  it('creates a campaign through the real form', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();

    renderWorkspace(
      <CampaignForm campaign={null} onSaved={onSaved} onCancel={vi.fn()} />,
    );

    await waitUntilReady();

    await user.type(
      screen.getByLabelText(/^Campaign name\s*\*?\s*$/i),
      'Created through the UI',
    );

    await user.selectOptions(
      screen.getByLabelText(/^Campaign approach\s*\*?\s*$/i),
      'authored',
    );

    await user.type(screen.getByLabelText(/^Setting\s*\*?\s*$/i), 'Night City');

    await user.type(screen.getByLabelText(/^Setting year\s*\*?\s*$/i), '2045');

    await user.click(screen.getByRole('button', { name: 'Create campaign' }));

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledOnce();
    });

    const result = await dependencies.campaigns.list();

    expect(result.ok).toBe(true);

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value).toHaveLength(1);

    expect(result.value[0]).toMatchObject({
      name: 'Created through the UI',
      approach: 'authored',
      setting: 'Night City',
      settingYear: 2045,
      status: 'draft',
      revision: 1,
    });

    expect(screen.getByLabelText('Campaign count')).toHaveTextContent('1');

    expect(screen.getByLabelText('Selected campaign ID')).toHaveTextContent(
      'none',
    );
  });

  it('edits a campaign and clears optional fields', async () => {
    const user = userEvent.setup();
    const campaign = await seedCampaign();
    const onSaved = vi.fn();

    renderWorkspace(
      <CampaignForm campaign={campaign} onSaved={onSaved} onCancel={vi.fn()} />,
    );

    await waitUntilReady();

    const name = screen.getByLabelText(/^Campaign name\s*\*?\s*$/i);

    await user.clear(name);
    await user.type(name, 'Updated campaign');

    await user.clear(screen.getByLabelText(/^Setting year\s*\*?\s*$/i));
    await user.clear(screen.getByLabelText(/^Starting location\s*\*?\s*$/i));

    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledOnce();
    });

    const result = await dependencies.campaigns.getById(campaign.id);

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value.name).toBe('Updated campaign');
    expect(result.value.revision).toBe(2);
    expect(result.value.settingYear).toBeUndefined();
    expect(result.value.startingLocation).toBeUndefined();
  });

  it('preserves unsaved input after a revision conflict', async () => {
    const user = userEvent.setup();
    const campaign = await seedCampaign();
    const onSaved = vi.fn();

    renderWorkspace(
      <CampaignForm campaign={campaign} onSaved={onSaved} onCancel={vi.fn()} />,
    );

    await waitUntilReady();

    const externalUpdate =
      await dependencies.campaignServices.commands.update.execute(
        {
          type: 'campaign.update',
          payload: {
            campaignId: campaign.id,
            expectedRevision: campaign.revision,
            changes: { name: 'Externally updated' },
          },
        },
        dependencies.executionContexts.create(),
      );

    expect(externalUpdate.ok).toBe(true);

    const name = screen.getByLabelText(/^Campaign name\s*\*?\s*$/i);

    await user.clear(name);
    await user.type(name, 'Unsaved local changes');

    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Copy any unsaved changes',
    );

    expect(name).toHaveValue('Unsaved local changes');
    expect(onSaved).not.toHaveBeenCalled();

    const stored = await dependencies.campaigns.getById(campaign.id);

    if (!stored.ok) throw new Error(stored.error.message);

    expect(stored.value.name).toBe('Externally updated');
    expect(stored.value.revision).toBe(2);
  });

  it('persists selection across workspace remounts', async () => {
    const user = userEvent.setup();
    const campaign = await seedCampaign();

    const first = renderWorkspace(
      <>
        <CampaignContext />
        <CampaignManagerScreen />
      </>,
    );

    await waitUntilReady();

    await user.click(screen.getByRole('button', { name: 'Select campaign' }));

    await waitFor(() => {
      expect(screen.getByLabelText('Selected campaign ID')).toHaveTextContent(
        campaign.id,
      );
    });

    expect(
      screen.getByRole('link', {
        name: `Manage campaigns. ${campaign.name}`,
      }),
    ).toBeInTheDocument();

    first.unmount();

    renderWorkspace(
      <>
        <CampaignContext />
        <CampaignManagerScreen />
      </>,
    );

    await waitUntilReady();

    expect(screen.getByLabelText('Selected campaign ID')).toHaveTextContent(
      campaign.id,
    );
  });

  it('persists explicit selection clearing', async () => {
    const user = userEvent.setup();
    const campaign = await seedCampaign();

    const selected =
      await dependencies.campaignServices.commands.select.execute(
        {
          type: 'workspace.select-campaign',
          payload: { campaignId: campaign.id },
        },
        dependencies.executionContexts.create(),
      );

    expect(selected.ok).toBe(true);

    renderWorkspace(<CampaignManagerScreen />);

    await waitUntilReady();

    await user.click(screen.getByRole('button', { name: 'Clear selection' }));

    await waitFor(() => {
      expect(screen.getByLabelText('Selected campaign ID')).toHaveTextContent(
        'none',
      );
    });

    expect(
      await dependencies.workspaceSelection.getSelectedCampaignId(),
    ).toEqual({ ok: true, value: null });
  });

  it('archives through confirmation and clears selection', async () => {
    const user = userEvent.setup();
    const campaign = await seedCampaign();

    const selected =
      await dependencies.campaignServices.commands.select.execute(
        {
          type: 'workspace.select-campaign',
          payload: { campaignId: campaign.id },
        },
        dependencies.executionContexts.create(),
      );

    expect(selected.ok).toBe(true);

    renderWorkspace(<CampaignManagerScreen />);

    await waitUntilReady();

    await user.click(screen.getByRole('button', { name: 'Status & archive' }));
    await user.click(screen.getByRole('button', { name: 'Archive' }));

    const dialog = await screen.findByRole('dialog');

    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));

    await waitFor(async () => {
      const stored = await dependencies.campaigns.getById(campaign.id);

      expect(stored.ok && stored.value.status).toBe('archived');
    });

    await waitUntilReady();

    expect(screen.getByLabelText('Selected campaign ID')).toHaveTextContent(
      'none',
    );

    expect(
      await dependencies.workspaceSelection.getSelectedCampaignId(),
    ).toEqual({ ok: true, value: null });

    const events = await dependencies.campaignEvents.listByCampaign(
      campaign.id,
    );

    if (!events.ok) throw new Error(events.error.message);

    expect(events.value.map((event) => event.type)).toContain(
      'campaign.archived',
    );
  });
});

describe('C2 campaign journeys', () => {
  it('opens the sample and standalone tools without seeding campaign records', async () => {
    const user = userEvent.setup();
    renderWorkspace(<OverviewScreen />);
    await waitUntilReady();
    for (const path of ['dice', 'oracle', 'tables'])
      expect(
        screen
          .getAllByRole('link')
          .some((a) => a.getAttribute('href') === '/' + path),
      ).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Try sample scene' }));
    expect(
      screen.getByRole('heading', { name: 'Rooftop Relay' }),
    ).toBeVisible();
    expect(
      screen.getByText(/standalone history/i, { selector: 'p' }),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Leave sample' }));
    expect(await dependencies.database.campaigns.count()).toBe(0);
    expect(await dependencies.database.sessions.count()).toBe(0);
    expect(await dependencies.database.campaignEvents.count()).toBe(0);
  });
  it('creates and opens a draft by name, without activating it or starting a session', async () => {
    const user = userEvent.setup();
    const view = renderWorkspace(<OverviewScreen />);
    await waitUntilReady();
    await user.click(screen.getByRole('button', { name: 'New campaign' }));
    const field = screen.getByLabelText(/Campaign name/);
    expect(field).toHaveFocus();
    await user.type(field, 'Open Circuit');
    await user.click(screen.getByRole('button', { name: 'Create & open' }));
    expect(
      await screen.findByRole('heading', { name: 'Open Circuit', level: 1 }),
    ).toBeVisible();
    const [campaign] = await dependencies.database.campaigns.toArray();
    expect(campaign).toMatchObject({
      name: 'Open Circuit',
      status: 'draft',
      revision: 1,
    });
    expect(
      await dependencies.workspaceSelection.getSelectedCampaignId(),
    ).toEqual({ ok: true, value: campaign?.id });
    view.unmount();
    dependencies.database.close();
    await dependencies.database.open();
    renderWorkspace(<OverviewScreen />);
    expect(
      await screen.findByRole('heading', { name: 'Open Circuit', level: 1 }),
    ).toBeVisible();
    expect(await dependencies.database.campaigns.toArray()).toEqual([campaign]);
    expect(await dependencies.database.sessions.count()).toBe(0);
  });
  it('keeps a returning player standalone and previews records without selecting them', async () => {
    const user = userEvent.setup();
    await seedCampaign('Northern Lights');
    await seedCampaign('Desert Rain');
    const original = await dependencies.database.campaigns.toArray();
    const view = renderWorkspace(<OverviewScreen />);
    await waitUntilReady();
    expect(
      screen.getByRole('button', { name: 'Campaign library' }),
    ).toBeVisible();
    view.unmount();
    renderWorkspace(<CampaignManagerScreen />);
    await waitUntilReady();
    for (const c of original) {
      const row = screen.getByRole('button', { name: c.name });
      row.focus();
      await user.keyboard('{Enter}');
      expect(row).toHaveAttribute('aria-pressed', 'true');
    }
    expect(
      await dependencies.workspaceSelection.getSelectedCampaignId(),
    ).toEqual({ ok: true, value: null });
    expect(await dependencies.database.campaigns.toArray()).toEqual(original);
  });
  it('restores an archived campaign only on confirmation and leaves selection clear', async () => {
    const user = userEvent.setup();
    const c = await seedCampaign();
    const archived =
      await dependencies.campaignServices.commands.lifecycle.execute(
        {
          type: 'campaign.archive',
          payload: { campaignId: c.id, expectedRevision: c.revision },
        },
        dependencies.executionContexts.create(),
      );
    expect(archived.ok).toBe(true);
    renderWorkspace(<CampaignManagerScreen />);
    await waitUntilReady();
    expect(
      screen.queryByRole('button', { name: 'Select campaign' }),
    ).toBeNull();
    expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Sessions' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Restore campaign' }));
    expect(await dependencies.database.campaigns.get(c.id)).toMatchObject({
      status: 'archived',
    });
    await user.click(screen.getByRole('button', { name: 'Confirm' }));
    await screen.findByRole('button', { name: 'Select campaign' });
    expect(await dependencies.database.campaigns.get(c.id)).toMatchObject({
      name: c.name,
      status: 'draft',
      id: c.id,
    });
    expect(
      await dependencies.workspaceSelection.getSelectedCampaignId(),
    ).toEqual({ ok: true, value: null });
  });
});
