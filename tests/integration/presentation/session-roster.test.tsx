// @vitest-environment jsdom

import 'fake-indexeddb/auto';
import '../../fixtures/roster-dialog';
import '@testing-library/jest-dom/vitest';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createDependencies } from '@composition/create-dependencies';
import { ApplicationProvider } from '@presentation/providers/ApplicationProvider';
import { SessionRoster } from '@presentation/features/campaigns/sessions/SessionRoster';

import type { Campaign } from '@domain/campaign';
import type { Session } from '@domain/narrative/sessions';

let deps: ReturnType<typeof createDependencies>;
let campaign: Campaign;
let otherCampaign: Campaign;

async function seedCampaign(name: string): Promise<Campaign> {
  const result = await deps.campaignServices.commands.create.execute(
    {
      type: 'campaign.create',
      payload: { name, approach: 'hybrid' },
    },
    deps.executionContexts.create(),
  );

  if (!result.ok) throw new Error(result.error.message);

  return result.value;
}

async function seedSession(
  title = 'Example session',
  number = 1,
  owner = campaign,
): Promise<Session> {
  const result = await deps.sessionServices.commands.execute.execute(
    {
      type: 'session.create',
      payload: {
        campaignId: owner.id,
        input: {
          title,
          number,
          summary: 'Example summary',
          notes: 'Example notes',
        },
      },
    },
    deps.executionContexts.create(),
  );

  if (!result.ok) throw new Error(result.error.message);

  return result.value;
}

function renderRoster(owner = campaign) {
  const user = userEvent.setup();

  const view = render(
    <ApplicationProvider dependencies={deps}>
      <SessionRoster campaign={owner} onBusyChange={vi.fn()} />
    </ApplicationProvider>,
  );

  return { user, ...view };
}

function titleInput() {
  return screen.getByLabelText(/^Session title\s*\*?\s*$/i);
}

function numberInput() {
  return screen.getByLabelText(/^Session number\s*\*?\s*$/i);
}

async function openCreation(user: ReturnType<typeof userEvent.setup>) {
  const button = await screen.findByRole('button', {
    name: 'New session',
  });

  await waitFor(() => expect(button).toBeEnabled());
  await user.click(button);
}

beforeEach(async () => {
  deps = createDependencies(`session-roster-${crypto.randomUUID()}`);

  await deps.database.open();

  campaign = await seedCampaign('Example campaign');
  otherCampaign = await seedCampaign('Other campaign');
});

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  deps.database.close();
  await deps.database.delete();
});

describe('Session roster integration', () => {
  it('renders an empty session list', async () => {
    renderRoster();

    expect(await screen.findByText('No sessions yet')).toBeInTheDocument();
  });

  it('renders persisted session details', async () => {
    await seedSession();

    renderRoster();

    expect(await screen.findByText('Example session')).toBeInTheDocument();

    expect(screen.getByText('Session 1')).toBeInTheDocument();
    expect(screen.getByText('planned')).toBeInTheDocument();
    expect(screen.getByText('Example summary')).toBeInTheDocument();
    expect(screen.getByText('Example notes')).toBeInTheDocument();
  });

  it('creates sessions through the editor', async () => {
    const { user } = renderRoster();

    await openCreation(user);

    expect(numberInput()).toHaveValue(1);

    await user.type(titleInput(), 'Opening session');
    await user.type(screen.getByLabelText('Summary'), 'Opening session');

    await user.click(screen.getByRole('button', { name: 'Create session' }));

    expect(await screen.findByText('Session created.')).toBeInTheDocument();

    expect(await deps.database.sessions.toArray()).toMatchObject([
      {
        campaignId: campaign.id,
        title: 'Opening session',
        number: 1,
        summary: 'Opening session',
        status: 'planned',
        revision: 1,
      },
    ]);
  });

  it('suggests the next available number', async () => {
    await seedSession('Existing session', 5);

    const { user } = renderRoster();

    await openCreation(user);

    expect(numberInput()).toHaveValue(6);
  });

  it('renders sessions in narrative order', async () => {
    await seedSession('Third session', 3);
    await seedSession('First session', 1);
    await seedSession('Second session', 2);

    renderRoster();

    await screen.findByText('First session');

    expect(
      screen
        .getAllByText(/^(First|Second|Third) session$/)
        .map((element) => element.textContent),
    ).toEqual(['First session', 'Second session', 'Third session']);
  });

  it('edits session details and number', async () => {
    const original = await seedSession();

    const { user } = renderRoster();

    await user.click(
      await screen.findByRole('button', { name: 'Edit session' }),
    );

    await user.clear(titleInput());
    await user.type(titleInput(), 'Revised session');
    await user.clear(numberInput());
    await user.type(numberInput(), '4');
    await user.clear(screen.getByLabelText('Summary'));

    await user.click(screen.getByRole('button', { name: 'Save session' }));

    expect(await screen.findByText('Session updated.')).toBeInTheDocument();

    expect(await deps.database.sessions.get(original.id)).toMatchObject({
      title: 'Revised session',
      number: 4,
      summary: '',
      revision: 2,
    });
  });

  it('cancels creation without persisting changes', async () => {
    const { user } = renderRoster();

    await openCreation(user);
    await user.type(titleInput(), 'Unsaved session');

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Discard changes' }));

    expect(await screen.findByText('No sessions yet')).toBeInTheDocument();

    expect(await deps.database.sessions.count()).toBe(0);
  });

  it('starts and ends a session', async () => {
    const original = await seedSession();
    const { user } = renderRoster();
    await user.click(await screen.findByText('Change status'));
    await user.click(await screen.findByRole('button', { name: 'Start' }));
    await user.click(
      screen.getByRole('button', { name: 'Confirm status change' }),
    );
    await screen.findByText('Example session: in-progress.');
    await user.click(await screen.findByText('Change status'));
    await user.click(screen.getByRole('button', { name: 'End' }));
    await user.click(
      screen.getByRole('button', { name: 'Confirm status change' }),
    );
    await screen.findByText('Example session: ended.');
    expect(await deps.database.sessions.get(original.id)).toMatchObject({
      status: 'ended',
      revision: 3,
    });
  });
  it('cancels status changes without modifying records', async () => {
    const original = await seedSession();

    const { user } = renderRoster();

    await user.click(await screen.findByText('Change status'));
    await user.click(
      await screen.findByRole('button', { name: 'Cancel session' }),
    );

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    await screen.findByText('Example session');

    expect(await deps.database.sessions.get(original.id)).toEqual(original);
  });

  it('isolates sessions belonging to different campaigns', async () => {
    await seedSession('First campaign session');
    await seedSession('Other campaign session', 1, otherCampaign);

    renderRoster();

    expect(
      await screen.findByText('First campaign session'),
    ).toBeInTheDocument();

    expect(
      screen.queryByText('Other campaign session'),
    ).not.toBeInTheDocument();
  });

  it('provides read-only access to archived campaign sessions', async () => {
    await seedSession();

    const archived = await deps.campaignServices.commands.lifecycle.execute(
      {
        type: 'campaign.archive',
        payload: {
          campaignId: campaign.id,
          expectedRevision: campaign.revision,
        },
      },
      deps.executionContexts.create(),
    );

    if (!archived.ok) throw new Error(archived.error.message);

    renderRoster(archived.value);

    await screen.findByText('Example session');

    expect(
      screen.getByText('This campaign is archived. Sessions are read-only.'),
    ).toBeInTheDocument();

    for (const name of [
      'New session',
      'Edit session',
      'End',
      'Cancel session',
      'Start',
    ]) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
    }
  });

  it('preserves unsaved edits during revision conflicts', async () => {
    const original = await seedSession();

    const { user } = renderRoster();

    await user.click(
      await screen.findByRole('button', { name: 'Edit session' }),
    );

    await user.clear(titleInput());
    await user.type(titleInput(), 'Unsaved local edit');

    const external = await deps.sessionServices.commands.execute.execute(
      {
        type: 'session.update',
        payload: {
          campaignId: campaign.id,
          sessionId: original.id,
          expectedRevision: original.revision,
          changes: { title: 'External edit' },
        },
      },
      deps.executionContexts.create(),
    );

    expect(external.ok).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Save session' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Session revision conflict.',
    );

    expect(titleInput()).toHaveValue('Unsaved local edit');

    expect(await deps.database.sessions.get(original.id)).toMatchObject({
      title: 'External edit',
      revision: 2,
    });
  });

  it('refreshes externally created sessions', async () => {
    const { user } = renderRoster();

    await screen.findByText('No sessions yet');

    await seedSession();

    await user.click(screen.getByRole('button', { name: 'Refresh sessions' }));

    expect(await screen.findByText('Example session')).toBeInTheDocument();
  });

  it('preserves session records across roster remounts', async () => {
    await seedSession();

    const first = renderRoster();

    await screen.findByText('Example session');

    first.unmount();

    renderRoster();

    expect(await screen.findByText('Example session')).toBeInTheDocument();
  });
});
