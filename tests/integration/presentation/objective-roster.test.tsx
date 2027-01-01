// @vitest-environment jsdom

import 'fake-indexeddb/auto';
import '../../fixtures/roster-dialog';
import '@testing-library/jest-dom/vitest';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createDependencies } from '@composition/create-dependencies';
import { ApplicationProvider } from '@presentation/providers/ApplicationProvider';
import { ObjectiveRoster } from '@presentation/features/campaigns/objectives/ObjectiveRoster';

import type { Campaign } from '@domain/campaign';
import type { Mission } from '@domain/narrative/missions';
import type { Objective } from '@domain/narrative/objectives';

let deps: ReturnType<typeof createDependencies>;
let campaign: Campaign;
let otherCampaign: Campaign;
let parent: Mission;
let foreignParent: Mission;

async function seedMission(
  title = 'Example mission',
  position = 1,
  owner = campaign,
): Promise<Mission> {
  const result = await deps.missionServices.commands.execute.execute(
    {
      type: 'mission.create',
      payload: {
        campaignId: owner.id,
        input: {
          category: 'main',
          origin: 'authored',
          title,
          position,
          description: 'Example description',
          outcome: 'Example outcome',
        },
      },
    },
    deps.executionContexts.create(),
  );

  if (!result.ok) throw new Error(result.error.message);

  return result.value;
}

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

async function seedObjective(
  title = 'Example objective',
  position = 1,
  owner = campaign,
): Promise<Objective> {
  const result = await deps.objectiveServices.commands.execute.execute(
    {
      type: 'objective.create',
      payload: {
        campaignId: owner.id,
        input: {
          title,
          position,
          missionId: owner.id === campaign.id ? parent.id : foreignParent.id,
          description: 'Example description',
          outcome: 'Example outcome',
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
      <ObjectiveRoster campaign={owner} onBusyChange={vi.fn()} />
    </ApplicationProvider>,
  );

  return { user, ...view };
}

function titleInput() {
  return screen.getByLabelText(/^Objective title\s*\*?\s*$/i);
}

function positionInput() {
  return screen.getByLabelText(/^Position\s*\*?\s*$/i);
}

async function openCreation(user: ReturnType<typeof userEvent.setup>) {
  const button = await screen.findByRole('button', {
    name: 'New objective',
  });

  await waitFor(() => expect(button).toBeEnabled());
  await user.click(button);
}

beforeEach(async () => {
  deps = createDependencies(`objective-roster-${crypto.randomUUID()}`);

  await deps.database.open();

  campaign = await seedCampaign('Example campaign');
  otherCampaign = await seedCampaign('Other campaign');
  parent = await seedMission('Parent mission');
  foreignParent = await seedMission('Foreign parent', 1, otherCampaign);
});

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  deps.database.close();
  await deps.database.delete();
});

describe('Objective roster integration', () => {
  it('renders an empty objective list', async () => {
    renderRoster();

    expect(await screen.findByText('No objectives yet')).toBeInTheDocument();
  });

  it('renders persisted objective details', async () => {
    await seedObjective();

    renderRoster();

    expect(await screen.findByText('Example objective')).toBeInTheDocument();

    expect(screen.getByText('Position 1')).toBeInTheDocument();
    expect(screen.getByText('pending')).toBeInTheDocument();
    expect(screen.getByText('Example description')).toBeInTheDocument();
    expect(screen.getByText('Example outcome')).toBeInTheDocument();
  });

  it('creates objectives through the editor', async () => {
    const { user } = renderRoster();

    await openCreation(user);

    expect(positionInput()).toHaveValue(1);

    await user.type(titleInput(), 'Opening objective');
    await user.type(screen.getByLabelText('Description'), 'Opening scene');

    await user.click(screen.getByRole('button', { name: 'Create objective' }));

    expect(await screen.findByText('Objective created.')).toBeInTheDocument();

    expect(await deps.database.objectives.toArray()).toMatchObject([
      {
        campaignId: campaign.id,
        title: 'Opening objective',
        position: 1,
        description: 'Opening scene',
        status: 'pending',
        revision: 1,
      },
    ]);
  });

  it('suggests the next available position', async () => {
    await seedObjective('Existing objective', 5);

    const { user } = renderRoster();

    await openCreation(user);

    expect(positionInput()).toHaveValue(6);
  });

  it('renders objectives in narrative order', async () => {
    await seedObjective('Third objective', 3);
    await seedObjective('First objective', 1);
    await seedObjective('Second objective', 2);

    renderRoster();

    await screen.findByText('First objective');

    expect(
      screen
        .getAllByText(/^(First|Second|Third) objective$/)
        .map((element) => element.textContent),
    ).toEqual(['First objective', 'Second objective', 'Third objective']);
  });

  it('edits objective details and position', async () => {
    const original = await seedObjective();

    const { user } = renderRoster();

    await user.click(
      await screen.findByRole('button', { name: 'Edit objective' }),
    );

    await user.clear(titleInput());
    await user.type(titleInput(), 'Revised objective');
    await user.clear(positionInput());
    await user.type(positionInput(), '4');
    await user.clear(screen.getByLabelText('Description'));

    await user.click(screen.getByRole('button', { name: 'Save objective' }));

    expect(await screen.findByText('Objective updated.')).toBeInTheDocument();

    expect(await deps.database.objectives.get(original.id)).toMatchObject({
      title: 'Revised objective',
      position: 4,
      description: '',
      revision: 2,
    });
  });

  it('cancels creation without persisting changes', async () => {
    const { user } = renderRoster();

    await openCreation(user);
    await user.type(titleInput(), 'Unsaved objective');

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Discard changes' }));

    expect(await screen.findByText('No objectives yet')).toBeInTheDocument();

    expect(await deps.database.objectives.count()).toBe(0);
  });

  it('confirms status changes and permits reversal', async () => {
    const original = await seedObjective();

    const { user } = renderRoster();

    await user.click(await screen.findByText('Change status'));
    await user.click(await screen.findByRole('button', { name: 'Complete' }));

    expect(await deps.database.objectives.get(original.id)).toMatchObject({
      status: 'pending',
    });

    await user.click(
      screen.getByRole('button', { name: 'Confirm status change' }),
    );

    expect(
      await screen.findByText('Example objective: completed.'),
    ).toBeInTheDocument();

    await user.click(await screen.findByText('Change status'));
    await user.click(screen.getByRole('button', { name: 'Mark pending' }));

    await user.click(
      screen.getByRole('button', { name: 'Confirm status change' }),
    );

    expect(
      await screen.findByText('Example objective: pending.'),
    ).toBeInTheDocument();

    expect(await deps.database.objectives.get(original.id)).toMatchObject({
      status: 'pending',
      revision: 3,
    });
  });

  it('cancels status changes without modifying records', async () => {
    const original = await seedObjective();

    const { user } = renderRoster();

    await user.click(await screen.findByText('Change status'));
    await user.click(await screen.findByRole('button', { name: 'Skip' }));

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    await screen.findByText('Example objective');

    expect(await deps.database.objectives.get(original.id)).toEqual(original);
  });

  it('isolates objectives belonging to different campaigns', async () => {
    await seedObjective('First campaign objective');
    await seedObjective('Other campaign objective', 1, otherCampaign);

    renderRoster();

    expect(
      await screen.findByText('First campaign objective'),
    ).toBeInTheDocument();

    expect(
      screen.queryByText('Other campaign objective'),
    ).not.toBeInTheDocument();
  });

  it('provides read-only access to archived campaign objectives', async () => {
    await seedObjective();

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

    await screen.findByText('Example objective');

    expect(
      screen.getByText('This campaign is archived. Objectives are read-only.'),
    ).toBeInTheDocument();

    for (const name of [
      'New objective',
      'Edit objective',
      'Complete',
      'Skip',
      'Start',
    ]) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
    }
  });

  it('preserves unsaved edits during revision conflicts', async () => {
    const original = await seedObjective();

    const { user } = renderRoster();

    await user.click(
      await screen.findByRole('button', { name: 'Edit objective' }),
    );

    await user.clear(titleInput());
    await user.type(titleInput(), 'Unsaved local edit');

    const external = await deps.objectiveServices.commands.execute.execute(
      {
        type: 'objective.update',
        payload: {
          campaignId: campaign.id,
          objectiveId: original.id,
          expectedRevision: original.revision,
          changes: { title: 'External edit' },
        },
      },
      deps.executionContexts.create(),
    );

    expect(external.ok).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Save objective' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Objective revision conflict.',
    );

    expect(titleInput()).toHaveValue('Unsaved local edit');

    expect(await deps.database.objectives.get(original.id)).toMatchObject({
      title: 'External edit',
      revision: 2,
    });
  });

  it('refreshes externally created objectives', async () => {
    const { user } = renderRoster();

    await screen.findByText('No objectives yet');

    await seedObjective();

    await user.click(
      screen.getByRole('button', { name: 'Refresh objectives' }),
    );

    expect(await screen.findByText('Example objective')).toBeInTheDocument();
  });

  it('preserves objective records across roster remounts', async () => {
    await seedObjective();

    const first = renderRoster();

    await screen.findByText('Example objective');

    first.unmount();

    renderRoster();

    expect(await screen.findByText('Example objective')).toBeInTheDocument();
  });
});

describe('Objective parent selection', () => {
  it('requires a mission before creation', async () => {
    await deps.database.missions.clear();
    renderRoster();
    expect(
      await screen.findByText('Create a mission before adding objectives.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'New objective' }),
    ).toBeDisabled();
  });

  it('creates optional objectives in the selected mission', async () => {
    const second = await seedMission('Second parent');
    await seedObjective('Existing objective', 5);
    const { user } = renderRoster();
    await openCreation(user);
    expect(positionInput()).toHaveValue(6);
    await user.selectOptions(
      screen.getByLabelText(/Mission assignment/),
      second.id,
    );
    expect(positionInput()).toHaveValue(1);
    await user.selectOptions(screen.getByLabelText('Importance'), 'optional');
    await user.type(titleInput(), 'Optional objective');
    await user.click(screen.getByRole('button', { name: 'Create objective' }));
    await screen.findByText('Objective created.');
    expect(
      screen.getByRole('region', { name: 'Second parent' }),
    ).toHaveTextContent('Optional objective');
    expect(await deps.database.objectives.toArray()).toContainEqual(
      expect.objectContaining({
        missionId: second.id,
        required: false,
        title: 'Optional objective',
      }),
    );
  });

  it('prevents parent reassignment during editing', async () => {
    await seedObjective();
    const { user } = renderRoster();
    await user.click(
      await screen.findByRole('button', { name: 'Edit objective' }),
    );
    expect(screen.getByLabelText(/Mission assignment/)).toBeDisabled();
    expect(screen.getByLabelText(/Mission assignment/)).toHaveValue(parent.id);
  });
});
