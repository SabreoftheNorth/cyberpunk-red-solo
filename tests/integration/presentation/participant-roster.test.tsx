// @vitest-environment jsdom

import 'fake-indexeddb/auto';
import '../../fixtures/roster-dialog';
import '@testing-library/jest-dom/vitest';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { cleanup, render, screen, waitFor } from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import { createDependencies } from '@composition/create-dependencies';
import { ApplicationProvider } from '@presentation/providers/ApplicationProvider';
import { ParticipantRoster } from '@presentation/features/campaigns/participants/ParticipantRoster';

import type { Campaign } from '@domain/campaign';
import type { CampaignParticipant } from '@domain/campaign/participants';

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

async function seedParticipant(
  owner = campaign,
  name = 'Example participant',
): Promise<CampaignParticipant> {
  const result = await deps.participantServices.commands.execute.execute(
    {
      type: 'participant.create',
      payload: {
        campaignId: owner.id,
        input: {
          name,
          alias: 'Example alias',
          role: 'Netrunner',
          participationType: 'protagonist',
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
      <ParticipantRoster campaign={owner} onBusyChange={vi.fn()} />
    </ApplicationProvider>,
  );

  return { user, ...view };
}

async function openCreation(user: ReturnType<typeof userEvent.setup>) {
  const button = await screen.findByRole('button', {
    name: 'New participant',
  });

  await waitFor(() => expect(button).toBeEnabled());
  await user.click(button);
}

function nameInput() {
  return screen.getByLabelText(/^Participant name\s*\*?\s*$/i);
}

beforeEach(async () => {
  deps = createDependencies(`participant-roster-${crypto.randomUUID()}`);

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

describe('Participant roster integration', () => {
  it('renders an empty roster', async () => {
    renderRoster();

    expect(await screen.findByText('No participants yet')).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: 'New participant' }),
    ).toBeEnabled();
  });

  it('renders persisted participant details', async () => {
    await seedParticipant();

    renderRoster();

    expect(await screen.findByText('Example participant')).toBeInTheDocument();

    expect(screen.getByText('Alias: Example alias')).toBeInTheDocument();
    expect(screen.getByText('Role: Netrunner')).toBeInTheDocument();
    expect(screen.getByText('Example notes')).toBeInTheDocument();
    expect(screen.getByText('protagonist')).toBeInTheDocument();
    expect(screen.getByText('active')).toBeInTheDocument();
  });

  it('creates a participant through the editor', async () => {
    const { user } = renderRoster();

    await openCreation(user);

    await user.type(nameInput(), 'New crew member');

    await user.selectOptions(
      screen.getByLabelText('Participation type'),
      'crew-member',
    );

    await user.type(screen.getByLabelText('Role'), 'Tech');

    await user.click(
      screen.getByRole('button', { name: 'Create participant' }),
    );

    expect(await screen.findByText('Participant created.')).toBeInTheDocument();

    expect(screen.getByText('New crew member')).toBeInTheDocument();

    expect(await deps.database.participants.toArray()).toMatchObject([
      {
        campaignId: campaign.id,
        name: 'New crew member',
        role: 'Tech',
        participationType: 'crew-member',
        revision: 1,
      },
    ]);
  });

  it('edits details and clears optional fields', async () => {
    const original = await seedParticipant();

    const { user } = renderRoster();

    await user.click(
      await screen.findByRole('button', {
        name: 'Edit participant',
      }),
    );

    await user.clear(nameInput());
    await user.type(nameInput(), 'Updated participant');
    await user.clear(screen.getByLabelText('Alias'));
    await user.clear(screen.getByLabelText('Role'));

    await user.click(screen.getByRole('button', { name: 'Save participant' }));

    expect(await screen.findByText('Participant updated.')).toBeInTheDocument();

    const stored = await deps.database.participants.get(original.id);

    expect(stored).toMatchObject({
      name: 'Updated participant',
      revision: 2,
    });

    expect(stored).not.toHaveProperty('alias');
    expect(stored).not.toHaveProperty('role');
  });

  it('cancels creation without persisting a record', async () => {
    const { user } = renderRoster();

    await openCreation(user);
    await user.type(nameInput(), 'Unsaved participant');

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Discard changes' }));

    expect(await screen.findByText('No participants yet')).toBeInTheDocument();

    expect(await deps.database.participants.count()).toBe(0);
  });

  it('confirms retirement and supports reactivation', async () => {
    const original = await seedParticipant();

    const { user } = renderRoster();

    await user.click(await screen.findByText('Change status'));
    await user.click(await screen.findByRole('button', { name: 'Retire' }));

    expect(
      screen.getByText('Confirm participant status change'),
    ).toBeInTheDocument();

    expect(await deps.database.participants.get(original.id)).toMatchObject({
      status: 'active',
    });

    await user.click(
      screen.getByRole('button', {
        name: 'Confirm status change',
      }),
    );

    expect(
      await screen.findByText('Example participant: retired.'),
    ).toBeInTheDocument();

    await user.click(await screen.findByText('Change status'));
    await user.click(screen.getByRole('button', { name: 'Activate' }));

    await user.click(
      screen.getByRole('button', {
        name: 'Confirm status change',
      }),
    );

    expect(
      await screen.findByText('Example participant: active.'),
    ).toBeInTheDocument();

    expect(await deps.database.participants.get(original.id)).toMatchObject({
      status: 'active',
      revision: 3,
    });
  });

  it('cancels status transitions without changing the record', async () => {
    const original = await seedParticipant();

    const { user } = renderRoster();

    await user.click(await screen.findByText('Change status'));
    await user.click(await screen.findByRole('button', { name: 'Deactivate' }));

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(await screen.findByText('Example participant')).toBeInTheDocument();

    expect(await deps.database.participants.get(original.id)).toEqual(original);
  });

  it('isolates participants belonging to different campaigns', async () => {
    await seedParticipant(campaign, 'First campaign participant');
    await seedParticipant(otherCampaign, 'Other campaign participant');

    renderRoster();

    expect(
      await screen.findByText('First campaign participant'),
    ).toBeInTheDocument();

    expect(
      screen.queryByText('Other campaign participant'),
    ).not.toBeInTheDocument();
  });

  it('renders archived campaign participants as read-only', async () => {
    await seedParticipant();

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

    expect(await screen.findByText('Example participant')).toBeInTheDocument();

    expect(
      screen.getByText(
        'This campaign is archived. Participants are read-only.',
      ),
    ).toBeInTheDocument();

    for (const name of [
      'New participant',
      'Edit participant',
      'Retire',
      'Deactivate',
    ]) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
    }
  });

  it('preserves unsaved edits when a revision conflict occurs', async () => {
    const original = await seedParticipant();

    const { user } = renderRoster();

    await user.click(
      await screen.findByRole('button', {
        name: 'Edit participant',
      }),
    );

    await user.clear(nameInput());
    await user.type(nameInput(), 'Unsaved local edit');

    const external = await deps.participantServices.commands.execute.execute(
      {
        type: 'participant.update',
        payload: {
          campaignId: campaign.id,
          participantId: original.id,
          expectedRevision: original.revision,
          changes: { name: 'External edit' },
        },
      },
      deps.executionContexts.create(),
    );

    expect(external.ok).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Save participant' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Participant revision conflict.',
    );

    expect(nameInput()).toHaveValue('Unsaved local edit');

    expect(await deps.database.participants.get(original.id)).toMatchObject({
      name: 'External edit',
      revision: 2,
    });
  });

  it('refreshes externally created participants', async () => {
    const { user } = renderRoster();

    await screen.findByText('No participants yet');

    await seedParticipant();

    await user.click(
      screen.getByRole('button', {
        name: 'Refresh participants',
      }),
    );

    expect(await screen.findByText('Example participant')).toBeInTheDocument();
  });

  it('preserves participant records across roster remounts', async () => {
    await seedParticipant();

    const first = renderRoster();

    await screen.findByText('Example participant');

    first.unmount();

    renderRoster();

    expect(await screen.findByText('Example participant')).toBeInTheDocument();
  });
});
