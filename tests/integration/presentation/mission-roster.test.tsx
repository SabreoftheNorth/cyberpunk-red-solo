// @vitest-environment jsdom

import 'fake-indexeddb/auto';
import '../../fixtures/roster-dialog';
import '@testing-library/jest-dom/vitest';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { RosterScreen } from '@presentation/features/campaigns/RosterScreen';
import { CampaignWorkspaceProvider } from '@presentation/features/campaigns/workspace/CampaignWorkspaceProvider';
import { emptyNarrativeSelection } from '@application/campaign/workspace/narrative-workspace';
import { createDependencies } from '@composition/create-dependencies';
import { ApplicationProvider } from '@presentation/providers/ApplicationProvider';
import { MissionRoster } from '@presentation/features/campaigns/missions/MissionRoster';

import type { Campaign } from '@domain/campaign';
import type { Mission } from '@domain/narrative/missions';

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
          title,
          position,
          category: 'main',
          origin: 'authored',
          description: 'Example description',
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
      <MissionRoster campaign={owner} onBusyChange={vi.fn()} />
    </ApplicationProvider>,
  );

  return { user, ...view };
}

function titleInput() {
  return screen.getByLabelText(/^Mission title\s*\*?\s*$/i);
}

function positionInput() {
  return screen.getByLabelText(/^Position\s*\*?\s*$/i);
}

async function openCreation(user: ReturnType<typeof userEvent.setup>) {
  const button = await screen.findByRole('button', {
    name: 'New mission',
  });

  await waitFor(() => expect(button).toBeEnabled());
  await user.click(button);
}

beforeEach(async () => {
  deps = createDependencies(`mission-roster-${crypto.randomUUID()}`);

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

describe('Mission roster integration', () => {
  it('renders an empty mission list', async () => {
    renderRoster();

    expect(await screen.findByText('No missions yet')).toBeInTheDocument();
  });

  it('renders persisted mission details', async () => {
    await seedMission();

    renderRoster();

    expect(await screen.findByText('Example mission')).toBeInTheDocument();

    expect(screen.getByText('Position 1')).toBeInTheDocument();
    expect(screen.getByText('planned')).toBeInTheDocument();
    expect(screen.getByText('Example description')).toBeInTheDocument();
    expect(screen.getByText('Example notes')).toBeInTheDocument();
  });

  it('creates missions through the editor', async () => {
    const { user } = renderRoster();

    await openCreation(user);

    expect(positionInput()).toHaveValue(1);

    await user.type(titleInput(), 'Opening mission');
    await user.type(screen.getByLabelText('Description'), 'Opening scene');

    await user.click(screen.getByRole('button', { name: 'Create mission' }));

    expect(await screen.findByText('Mission created.')).toBeInTheDocument();

    expect(await deps.database.missions.toArray()).toMatchObject([
      {
        campaignId: campaign.id,
        title: 'Opening mission',
        position: 1,
        description: 'Opening scene',
        status: 'planned',
        revision: 1,
      },
    ]);
  });

  it('suggests the next available position', async () => {
    await seedMission('Existing mission', 5);

    const { user } = renderRoster();

    await openCreation(user);

    expect(positionInput()).toHaveValue(6);
  });

  it('renders missions in narrative order', async () => {
    await seedMission('Third mission', 3);
    await seedMission('First mission', 1);
    await seedMission('Second mission', 2);

    renderRoster();

    await screen.findByText('First mission');

    expect(
      screen
        .getAllByText(/^(First|Second|Third) mission$/)
        .map((element) => element.textContent),
    ).toEqual(['First mission', 'Second mission', 'Third mission']);
  });

  it('edits mission details and position', async () => {
    const original = await seedMission();

    const { user } = renderRoster();

    await user.click(
      await screen.findByRole('button', { name: 'Edit mission' }),
    );

    await user.clear(titleInput());
    await user.type(titleInput(), 'Revised mission');
    await user.clear(positionInput());
    await user.type(positionInput(), '4');
    await user.clear(screen.getByLabelText('Description'));

    await user.click(screen.getByRole('button', { name: 'Save mission' }));

    expect(await screen.findByText('Mission updated.')).toBeInTheDocument();

    expect(await deps.database.missions.get(original.id)).toMatchObject({
      title: 'Revised mission',
      position: 4,
      description: '',
      revision: 2,
    });
  });

  it('cancels creation without persisting changes', async () => {
    const { user } = renderRoster();

    await openCreation(user);
    await user.type(titleInput(), 'Unsaved mission');

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Discard changes' }));

    expect(await screen.findByText('No missions yet')).toBeInTheDocument();

    expect(await deps.database.missions.count()).toBe(0);
  });

  it('confirms status changes and permits reversal', async () => {
    const original = await seedMission();

    const { user } = renderRoster();

    await user.click(await screen.findByText('Change status'));
    await user.click(await screen.findByRole('button', { name: 'Complete' }));

    expect(await deps.database.missions.get(original.id)).toMatchObject({
      status: 'planned',
    });

    await user.click(
      screen.getByRole('button', { name: 'Confirm status change' }),
    );

    expect(
      await screen.findByText('Example mission: completed.'),
    ).toBeInTheDocument();

    await user.click(await screen.findByText('Change status'));
    await user.click(screen.getByRole('button', { name: 'Mark planned' }));

    await user.click(
      screen.getByRole('button', { name: 'Confirm status change' }),
    );

    expect(
      await screen.findByText('Example mission: planned.'),
    ).toBeInTheDocument();

    expect(await deps.database.missions.get(original.id)).toMatchObject({
      status: 'planned',
      revision: 3,
    });
  });

  it('cancels status changes without modifying records', async () => {
    const original = await seedMission();

    const { user } = renderRoster();

    await user.click(await screen.findByText('Change status'));
    await user.click(await screen.findByRole('button', { name: 'Abandon' }));

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    await screen.findByText('Example mission');

    expect(await deps.database.missions.get(original.id)).toEqual(original);
  });

  it('isolates missions belonging to different campaigns', async () => {
    await seedMission('First campaign mission');
    await seedMission('Other campaign mission', 1, otherCampaign);

    renderRoster();

    expect(
      await screen.findByText('First campaign mission'),
    ).toBeInTheDocument();

    expect(
      screen.queryByText('Other campaign mission'),
    ).not.toBeInTheDocument();
  });

  it('provides read-only access to archived campaign missions', async () => {
    await seedMission();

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

    await screen.findByText('Example mission');

    expect(
      screen.getByText('This campaign is archived. Missions are read-only.'),
    ).toBeInTheDocument();

    for (const name of [
      'New mission',
      'Edit mission',
      'Complete',
      'Abandon',
      'Start',
    ]) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
    }
  });

  it('preserves unsaved edits during revision conflicts', async () => {
    const original = await seedMission();

    const { user } = renderRoster();

    await user.click(
      await screen.findByRole('button', { name: 'Edit mission' }),
    );

    await user.clear(titleInput());
    await user.type(titleInput(), 'Unsaved local edit');

    const external = await deps.missionServices.commands.execute.execute(
      {
        type: 'mission.update',
        payload: {
          campaignId: campaign.id,
          missionId: original.id,
          expectedRevision: original.revision,
          changes: { title: 'External edit' },
        },
      },
      deps.executionContexts.create(),
    );

    expect(external.ok).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Save mission' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Mission revision conflict.',
    );

    expect(titleInput()).toHaveValue('Unsaved local edit');

    expect(await deps.database.missions.get(original.id)).toMatchObject({
      title: 'External edit',
      revision: 2,
    });
  });

  it('refreshes externally created missions', async () => {
    const { user } = renderRoster();

    await screen.findByText('No missions yet');

    await seedMission();

    await user.click(screen.getByRole('button', { name: 'Refresh missions' }));

    expect(await screen.findByText('Example mission')).toBeInTheDocument();
  });

  it('preserves mission records across roster remounts', async () => {
    await seedMission();

    const first = renderRoster();

    await screen.findByText('Example mission');

    first.unmount();

    renderRoster();

    expect(await screen.findByText('Example mission')).toBeInTheDocument();
  });
});

async function seedChapter(title: string, owner = campaign) {
  const result = await deps.chapterServices.commands.execute.execute(
    {
      type: 'chapter.create',
      payload: {
        campaignId: owner.id,
        input: { title, position: 1 },
      },
    },
    deps.executionContexts.create(),
  );

  if (!result.ok) throw new Error(result.error.message);

  return result.value;
}

describe('Mission-specific roster behavior', () => {
  it('creates assigned missions with category, origin and outcome', async () => {
    const chapter = await seedChapter('Opening chapter');
    const { user } = renderRoster();

    await openCreation(user);
    await user.type(titleInput(), 'Assigned mission');

    await user.selectOptions(
      screen.getByLabelText('Chapter assignment'),
      chapter.id,
    );

    await user.selectOptions(screen.getByLabelText('Category'), 'gig');
    await user.selectOptions(screen.getByLabelText('Origin'), 'mixed');
    await user.type(screen.getByLabelText('Outcome'), 'Contract fulfilled');

    await user.click(screen.getByRole('button', { name: 'Create mission' }));

    await screen.findByText('Mission created.');

    expect(await deps.database.missions.toArray()).toMatchObject([
      {
        chapterId: chapter.id,
        category: 'gig',
        origin: 'mixed',
        outcome: 'Contract fulfilled',
        position: 1,
      },
    ]);

    expect(
      screen.getByRole('region', { name: 'Opening chapter' }),
    ).toHaveTextContent('Assigned mission');
  });

  it('suggests positions within the selected group', async () => {
    await seedMission('Standalone example', 8);

    const chapter = await seedChapter('Opening chapter');
    const { user } = renderRoster();

    await openCreation(user);

    expect(positionInput()).toHaveValue(9);

    await user.selectOptions(
      screen.getByLabelText('Chapter assignment'),
      chapter.id,
    );

    expect(positionInput()).toHaveValue(1);

    await user.selectOptions(screen.getByLabelText('Chapter assignment'), '');

    expect(positionInput()).toHaveValue(9);
  });

  it('excludes chapters from other campaigns', async () => {
    const own = await seedChapter('Own chapter');
    const foreign = await seedChapter('Foreign chapter', otherCampaign);

    const { user } = renderRoster();

    await openCreation(user);

    expect(screen.getByRole('option', { name: '1. Own chapter' })).toHaveValue(
      own.id,
    );

    expect(
      screen.queryByRole('option', { name: '1. Foreign chapter' }),
    ).not.toBeInTheDocument();

    expect(screen.getByLabelText('Chapter assignment')).not.toHaveValue(
      foreign.id,
    );
  });

  it('reassigns and detaches missions without changing their identity', async () => {
    const original = await seedMission();
    const first = await seedChapter('First chapter');
    const second = await seedChapter('Second chapter');

    const { user } = renderRoster();

    for (const chapterId of [first.id, second.id, '']) {
      await user.click(
        await screen.findByRole('button', { name: 'Edit mission' }),
      );

      await user.selectOptions(
        screen.getByLabelText('Chapter assignment'),
        chapterId,
      );

      await user.click(screen.getByRole('button', { name: 'Save mission' }));

      await screen.findByText('Mission updated.');

      const stored = await deps.database.missions.get(original.id);

      expect(stored?.chapterId ?? '').toBe(chapterId);
      expect(stored?.id).toBe(original.id);
      expect(await deps.database.missions.count()).toBe(1);
    }

    expect(await deps.database.missions.get(original.id)).not.toHaveProperty(
      'chapterId',
    );

    expect(
      screen.getByRole('region', { name: 'Standalone missions' }),
    ).toHaveTextContent(original.title);
  });

  it('displays standalone missions in a separate group', async () => {
    await seedMission('Independent mission');

    renderRoster();

    await screen.findByText('Independent mission');

    expect(
      screen.getByRole('region', { name: 'Standalone missions' }),
    ).toHaveTextContent('Independent mission');
  });
});

async function browse(path = '/missions') {
  const result = await deps.campaignServices.commands.select.execute(
    { type: 'workspace.select-campaign', payload: { campaignId: campaign.id } },
    deps.executionContexts.create(),
  );
  if (!result.ok) throw Error(result.error.message);
  render(
    <ApplicationProvider dependencies={deps}>
      <CampaignWorkspaceProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/missions" element={<RosterScreen />} />
            <Route
              path="/campaigns/:campaignId/:section"
              element={<RosterScreen />}
            />
            <Route path="/" element={<p>Back at Overview</p>} />
          </Routes>
        </MemoryRouter>
      </CampaignWorkspaceProvider>
    </ApplicationProvider>,
  );
  return userEvent.setup();
}

it('keeps browsing separate from selecting a linked scene and derives its parents without progression', async () => {
  const chapter = await deps.chapterServices.commands.execute.execute(
    {
      type: 'chapter.create',
      payload: {
        campaignId: campaign.id,
        input: { title: 'Radio silence', position: 1 },
      },
    },
    deps.executionContexts.create(),
  );
  if (!chapter.ok) throw Error(chapter.error.message);
  const m = await deps.missionServices.commands.execute.execute(
    {
      type: 'mission.create',
      payload: {
        campaignId: campaign.id,
        input: {
          title: 'Signal trace',
          category: 'main',
          origin: 'authored',
          position: 1,
          chapterId: chapter.value.id,
        },
      },
    },
    deps.executionContexts.create(),
  );
  if (!m.ok) throw Error(m.error.message);
  const s = await deps.sceneServices.commands.execute.execute(
    {
      type: 'scene.create',
      payload: {
        campaignId: campaign.id,
        input: { title: 'At the tower', position: 1, missionId: m.value.id },
      },
    },
    deps.executionContexts.create(),
  );
  if (!s.ok) throw Error(s.error.message);
  const user = await browse();
  const events = await deps.database.campaignEvents.count();
  await user.click(await screen.findByRole('button', { name: /At the tower/ }));
  expect(
    await screen.findByRole('heading', { name: /At the tower/ }),
  ).toBeVisible();
  expect(await deps.narrativeWorkspace.get(campaign.id)).toMatchObject({
    ok: true,
    value: { selection: emptyNarrativeSelection },
  });
  await user.click(await screen.findByRole('button', { name: 'Select scene' }));
  expect(await screen.findByText('Back at Overview')).toBeVisible();
  expect(await deps.narrativeWorkspace.get(campaign.id)).toMatchObject({
    ok: true,
    value: {
      selection: {
        sceneId: s.value.id,
        missionId: m.value.id,
        chapterId: chapter.value.id,
      },
    },
  });
  expect(await deps.database.missions.get(m.value.id)).toEqual(m.value);
  expect(await deps.database.scenes.get(s.value.id)).toEqual(s.value);
  expect(await deps.database.campaignEvents.count()).toBe(events);
  expect(await deps.database.sessions.count()).toBe(0);
});
it('does not substitute a local record for a foreign linked ID or change the selected campaign', async () => {
  const foreign = await seedMission('Foreign mission', 1, otherCampaign);
  const local = await seedMission('Local mission');
  const user = await browse(
    '/campaigns/' + otherCampaign.id + '/missions?record=' + local.id,
  );
  expect(await screen.findByText('Record unavailable')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Edit mission' })).toBeNull();
  await user.click(screen.getByRole('button', { name: /Foreign mission/ }));
  expect(
    screen.getByRole('heading', { name: /Foreign mission/ }),
  ).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Select mission' })).toBeNull();
  expect(await deps.workspaceSelection.getSelectedCampaignId()).toEqual({
    ok: true,
    value: campaign.id,
  });
  expect(await deps.database.missions.get(foreign.id)).toEqual(foreign);
});
it('requires confirmation before clearing story context', async () => {
  const mission = await seedMission();
  const selection = { ...emptyNarrativeSelection, missionId: mission.id };
  expect((await deps.narrativeWorkspace.set(campaign.id, selection)).ok).toBe(
    true,
  );
  const user = await browse();
  await screen.findByRole('button', { name: 'Return to overview' });
  await user.click(
    screen.getByRole('button', { name: 'Clear narrative selection' }),
  );
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(await deps.narrativeWorkspace.get(campaign.id)).toMatchObject({
    ok: true,
    value: { selection },
  });
  await user.click(
    screen.getByRole('button', { name: 'Clear narrative selection' }),
  );
  await user.click(screen.getByRole('button', { name: 'Clear selection' }));
  await screen.findByText('Back at Overview');
  expect(await deps.narrativeWorkspace.get(campaign.id)).toMatchObject({
    ok: true,
    value: { selection: emptyNarrativeSelection },
  });
});
it('keeps a dirty editor intact when the player rejects discard', async () => {
  const original = await seedMission();
  const { user } = renderRoster();
  await user.click(await screen.findByRole('button', { name: 'Edit mission' }));
  expect(titleInput()).toHaveFocus();
  await user.type(titleInput(), ' draft');
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  await user.click(screen.getByRole('button', { name: 'Keep editing' }));
  expect(titleInput()).toHaveValue(original.title + ' draft');
  expect(await deps.database.missions.get(original.id)).toEqual(original);
});
