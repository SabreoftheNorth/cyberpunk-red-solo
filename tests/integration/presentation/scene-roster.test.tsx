// @vitest-environment jsdom

import 'fake-indexeddb/auto';
import '../../fixtures/roster-dialog';
import '@testing-library/jest-dom/vitest';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createDependencies } from '@composition/create-dependencies';
import { ApplicationProvider } from '@presentation/providers/ApplicationProvider';
import { SceneRoster } from '@presentation/features/campaigns/scenes/SceneRoster';

import type { Campaign } from '@domain/campaign';
import type { Scene } from '@domain/narrative/scenes';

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

async function seedScene(
  title = 'Example scene',
  position = 1,
  owner = campaign,
): Promise<Scene> {
  const result = await deps.sceneServices.commands.execute.execute(
    {
      type: 'scene.create',
      payload: {
        campaignId: owner.id,
        input: {
          title,
          position,
          description: 'Example description',
          location: 'Example location',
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
      <SceneRoster campaign={owner} onBusyChange={vi.fn()} />
    </ApplicationProvider>,
  );

  return { user, ...view };
}

function titleInput() {
  return screen.getByLabelText(/^Scene title\s*\*?\s*$/i);
}

function positionInput() {
  return screen.getByLabelText(/^Position\s*\*?\s*$/i);
}

async function openCreation(user: ReturnType<typeof userEvent.setup>) {
  const button = await screen.findByRole('button', {
    name: 'New scene',
  });

  await waitFor(() => expect(button).toBeEnabled());
  await user.click(button);
}

beforeEach(async () => {
  deps = createDependencies(`scene-roster-${crypto.randomUUID()}`);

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

describe('Scene roster integration', () => {
  it('renders an empty scene list', async () => {
    renderRoster();

    expect(await screen.findByText('No scenes yet')).toBeInTheDocument();
  });

  it('renders persisted scene details', async () => {
    await seedScene();

    renderRoster();

    expect(await screen.findByText('Example scene')).toBeInTheDocument();

    expect(screen.getByText('Position 1')).toBeInTheDocument();
    expect(screen.getByText('planned')).toBeInTheDocument();
    expect(screen.getByText('Example description')).toBeInTheDocument();
    expect(screen.getByText('Example location')).toBeInTheDocument();
  });

  it('creates scenes through the editor', async () => {
    const { user } = renderRoster();

    await openCreation(user);

    expect(positionInput()).toHaveValue(1);

    await user.type(titleInput(), 'Opening scene');
    await user.type(screen.getByLabelText('Description'), 'Opening scene');

    await user.click(screen.getByRole('button', { name: 'Create scene' }));

    expect(await screen.findByText('Scene created.')).toBeInTheDocument();

    expect(await deps.database.scenes.toArray()).toMatchObject([
      {
        campaignId: campaign.id,
        title: 'Opening scene',
        position: 1,
        description: 'Opening scene',
        status: 'planned',
        revision: 1,
      },
    ]);
  });

  it('suggests the next available position', async () => {
    await seedScene('Existing scene', 5);

    const { user } = renderRoster();

    await openCreation(user);

    expect(positionInput()).toHaveValue(6);
  });

  it('renders scenes in narrative order', async () => {
    await seedScene('Third scene', 3);
    await seedScene('First scene', 1);
    await seedScene('Second scene', 2);

    renderRoster();

    await screen.findByText('First scene');

    expect(
      screen
        .getAllByText(/^(First|Second|Third) scene$/)
        .map((element) => element.textContent),
    ).toEqual(['First scene', 'Second scene', 'Third scene']);
  });

  it('edits scene details and position', async () => {
    const original = await seedScene();

    const { user } = renderRoster();

    await user.click(await screen.findByRole('button', { name: 'Edit scene' }));

    await user.clear(titleInput());
    await user.type(titleInput(), 'Revised scene');
    await user.clear(positionInput());
    await user.type(positionInput(), '4');
    await user.clear(screen.getByLabelText('Description'));

    await user.click(screen.getByRole('button', { name: 'Save scene' }));

    expect(await screen.findByText('Scene updated.')).toBeInTheDocument();

    expect(await deps.database.scenes.get(original.id)).toMatchObject({
      title: 'Revised scene',
      position: 4,
      description: '',
      revision: 2,
    });
  });

  it('cancels creation without persisting changes', async () => {
    const { user } = renderRoster();

    await openCreation(user);
    await user.type(titleInput(), 'Unsaved scene');

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Discard changes' }));

    expect(await screen.findByText('No scenes yet')).toBeInTheDocument();

    expect(await deps.database.scenes.count()).toBe(0);
  });

  it('confirms status changes and permits reversal', async () => {
    const original = await seedScene();

    const { user } = renderRoster();

    await user.click(await screen.findByText('Change status'));
    await user.click(await screen.findByRole('button', { name: 'Resolve' }));

    expect(await deps.database.scenes.get(original.id)).toMatchObject({
      status: 'planned',
    });

    await user.click(
      screen.getByRole('button', { name: 'Confirm status change' }),
    );

    expect(
      await screen.findByText('Example scene: resolved.'),
    ).toBeInTheDocument();

    await user.click(await screen.findByText('Change status'));
    await user.click(screen.getByRole('button', { name: 'Mark planned' }));

    await user.click(
      screen.getByRole('button', { name: 'Confirm status change' }),
    );

    expect(
      await screen.findByText('Example scene: planned.'),
    ).toBeInTheDocument();

    expect(await deps.database.scenes.get(original.id)).toMatchObject({
      status: 'planned',
      revision: 3,
    });
  });

  it('cancels status changes without modifying records', async () => {
    const original = await seedScene();

    const { user } = renderRoster();

    await user.click(await screen.findByText('Change status'));
    await user.click(await screen.findByRole('button', { name: 'Skip' }));

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    await screen.findByText('Example scene');

    expect(await deps.database.scenes.get(original.id)).toEqual(original);
  });

  it('isolates scenes belonging to different campaigns', async () => {
    await seedScene('First campaign scene');
    await seedScene('Other campaign scene', 1, otherCampaign);

    renderRoster();

    expect(await screen.findByText('First campaign scene')).toBeInTheDocument();

    expect(screen.queryByText('Other campaign scene')).not.toBeInTheDocument();
  });

  it('provides read-only access to archived campaign scenes', async () => {
    await seedScene();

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

    await screen.findByText('Example scene');

    expect(
      screen.getByText('This campaign is archived. Scenes are read-only.'),
    ).toBeInTheDocument();

    for (const name of [
      'New scene',
      'Edit scene',
      'Resolve',
      'Skip',
      'Start',
    ]) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
    }
  });

  it('preserves unsaved edits during revision conflicts', async () => {
    const original = await seedScene();

    const { user } = renderRoster();

    await user.click(await screen.findByRole('button', { name: 'Edit scene' }));

    await user.clear(titleInput());
    await user.type(titleInput(), 'Unsaved local edit');

    const external = await deps.sceneServices.commands.execute.execute(
      {
        type: 'scene.update',
        payload: {
          campaignId: campaign.id,
          sceneId: original.id,
          expectedRevision: original.revision,
          changes: { title: 'External edit' },
        },
      },
      deps.executionContexts.create(),
    );

    expect(external.ok).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Save scene' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Scene revision conflict.',
    );

    expect(titleInput()).toHaveValue('Unsaved local edit');

    expect(await deps.database.scenes.get(original.id)).toMatchObject({
      title: 'External edit',
      revision: 2,
    });
  });

  it('refreshes externally created scenes', async () => {
    const { user } = renderRoster();

    await screen.findByText('No scenes yet');

    await seedScene();

    await user.click(screen.getByRole('button', { name: 'Refresh scenes' }));

    expect(await screen.findByText('Example scene')).toBeInTheDocument();
  });

  it('preserves scene records across roster remounts', async () => {
    await seedScene();

    const first = renderRoster();

    await screen.findByText('Example scene');

    first.unmount();

    renderRoster();

    expect(await screen.findByText('Example scene')).toBeInTheDocument();
  });
});

async function seedMission(title: string, owner = campaign) {
  const result = await deps.missionServices.commands.execute.execute(
    {
      type: 'mission.create',
      payload: {
        campaignId: owner.id,
        input: { title, position: 1, category: 'main', origin: 'authored' },
      },
    },
    deps.executionContexts.create(),
  );

  if (!result.ok) throw new Error(result.error.message);

  return result.value;
}

describe('Scene-specific roster behavior', () => {
  it('creates assigned scenes with location and outcome', async () => {
    const mission = await seedMission('Opening mission');
    const { user } = renderRoster();

    await openCreation(user);
    await user.type(titleInput(), 'Assigned scene');

    await user.selectOptions(
      screen.getByLabelText('Mission assignment'),
      mission.id,
    );

    await user.type(screen.getByLabelText('Location'), 'Warehouse');
    await user.type(screen.getByLabelText('Outcome'), 'Contract fulfilled');

    await user.click(screen.getByRole('button', { name: 'Create scene' }));

    await screen.findByText('Scene created.');

    expect(await deps.database.scenes.toArray()).toMatchObject([
      {
        missionId: mission.id,
        location: 'Warehouse',
        outcome: 'Contract fulfilled',
        position: 1,
      },
    ]);

    expect(
      screen.getByRole('region', { name: 'Opening mission' }),
    ).toHaveTextContent('Assigned scene');
  });

  it('suggests positions within the selected group', async () => {
    await seedScene('Standalone example', 8);

    const mission = await seedMission('Opening mission');
    const { user } = renderRoster();

    await openCreation(user);

    expect(positionInput()).toHaveValue(9);

    await user.selectOptions(
      screen.getByLabelText('Mission assignment'),
      mission.id,
    );

    expect(positionInput()).toHaveValue(1);

    await user.selectOptions(screen.getByLabelText('Mission assignment'), '');

    expect(positionInput()).toHaveValue(9);
  });

  it('excludes missions from other campaigns', async () => {
    const own = await seedMission('Own mission');
    const foreign = await seedMission('Foreign mission', otherCampaign);

    const { user } = renderRoster();

    await openCreation(user);

    expect(screen.getByRole('option', { name: '1. Own mission' })).toHaveValue(
      own.id,
    );

    expect(
      screen.queryByRole('option', { name: '1. Foreign mission' }),
    ).not.toBeInTheDocument();

    expect(screen.getByLabelText('Mission assignment')).not.toHaveValue(
      foreign.id,
    );
  });

  it('reassigns and detaches scenes without changing their identity', async () => {
    const original = await seedScene();
    const first = await seedMission('First mission');
    const second = await seedMission('Second mission');

    const { user } = renderRoster();

    for (const missionId of [first.id, second.id, '']) {
      await user.click(
        await screen.findByRole('button', { name: 'Edit scene' }),
      );

      await user.selectOptions(
        screen.getByLabelText('Mission assignment'),
        missionId,
      );

      await user.click(screen.getByRole('button', { name: 'Save scene' }));

      await screen.findByText('Scene updated.');

      const stored = await deps.database.scenes.get(original.id);

      expect(stored?.missionId ?? '').toBe(missionId);
      expect(stored?.id).toBe(original.id);
      expect(await deps.database.scenes.count()).toBe(1);
    }

    expect(await deps.database.scenes.get(original.id)).not.toHaveProperty(
      'missionId',
    );

    expect(
      screen.getByRole('region', { name: 'Standalone scenes' }),
    ).toHaveTextContent(original.title);
  });

  it('displays standalone scenes in a separate group', async () => {
    await seedScene('Independent scene');

    renderRoster();

    await screen.findByText('Independent scene');

    expect(
      screen.getByRole('region', { name: 'Standalone scenes' }),
    ).toHaveTextContent('Independent scene');
  });
});
