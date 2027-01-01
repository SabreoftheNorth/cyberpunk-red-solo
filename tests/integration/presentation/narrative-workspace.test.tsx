// @vitest-environment jsdom

import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { beforeEach, afterEach, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createDependencies } from '@composition/create-dependencies';
import { MemoryRouter } from 'react-router-dom';
import { OverviewScreen } from '@presentation/features/overview/OverviewScreen';
import { CampaignWorkspaceProvider } from '@presentation/features/campaigns/workspace/CampaignWorkspaceProvider';
import { ApplicationProvider } from '@presentation/providers/ApplicationProvider';
import { NarrativeWorkspacePanel } from '@presentation/features/overview/NarrativeWorkspacePanel';
import { emptyNarrativeSelection } from '@application/campaign/workspace/narrative-workspace';

import type { CampaignId } from '@domain/shared';
import type { ChapterId } from '@domain/narrative/chapters';
import type { MissionId } from '@domain/narrative/missions';

let deps: ReturnType<typeof createDependencies>;

beforeEach(async () => {
  deps = createDependencies(`workspace-acceptance-${crypto.randomUUID()}`);
  await deps.database.open();
});

afterEach(async () => {
  cleanup();
  deps.database.close();
  await deps.database.delete();
});

async function campaign(name = 'Example campaign') {
  const result = await deps.campaignServices.commands.create.execute(
    { type: 'campaign.create', payload: { name, approach: 'hybrid' } },
    deps.executionContexts.create(),
  );
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}

async function chapter(campaignId: CampaignId) {
  const result = await deps.chapterServices.commands.execute.execute(
    {
      type: 'chapter.create',
      payload: { campaignId, input: { title: 'Opening chapter', position: 1 } },
    },
    deps.executionContexts.create(),
  );
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}

async function mission(campaignId: CampaignId, chapterId?: ChapterId) {
  const result = await deps.missionServices.commands.execute.execute(
    {
      type: 'mission.create',
      payload: {
        campaignId,
        input: {
          title: 'Example mission',
          position: 1,
          category: 'main',
          origin: 'authored',
          ...(chapterId ? { chapterId } : {}),
        },
      },
    },
    deps.executionContexts.create(),
  );
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}

async function scene(campaignId: CampaignId, missionId?: MissionId) {
  const result = await deps.sceneServices.commands.execute.execute(
    {
      type: 'scene.create',
      payload: {
        campaignId,
        input: {
          title: 'Example scene',
          position: 1,
          ...(missionId ? { missionId } : {}),
        },
      },
    },
    deps.executionContexts.create(),
  );
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}

async function session(campaignId: CampaignId) {
  const result = await deps.sessionServices.commands.execute.execute(
    {
      type: 'session.create',
      payload: {
        campaignId,
        input: { title: 'Opening session', number: 1 },
      },
    },
    deps.executionContexts.create(),
  );
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}

function mount(campaignId: CampaignId) {
  return render(
    <ApplicationProvider dependencies={deps}>
      <NarrativeWorkspacePanel key={campaignId} campaignId={campaignId} />
    </ApplicationProvider>,
  );
}

it('retains distinct nonempty selections across campaigns and database reopening', async () => {
  const a = await campaign('Alpha');
  const b = await campaign('Beta');
  const ca = await chapter(a.id);
  const cb = await chapter(b.id);
  const sa = { ...emptyNarrativeSelection, chapterId: ca.id };
  const sb = { ...emptyNarrativeSelection, chapterId: cb.id };

  expect(await deps.narrativeWorkspace.set(a.id, sa)).toMatchObject({
    ok: true,
  });
  expect(await deps.narrativeWorkspace.set(b.id, sb)).toMatchObject({
    ok: true,
  });

  deps.database.close();
  await deps.database.open();

  expect(await deps.narrativeWorkspace.get(a.id)).toMatchObject({
    ok: true,
    value: { selection: sa },
  });
  expect(await deps.narrativeWorkspace.get(b.id)).toMatchObject({
    ok: true,
    value: { selection: sb },
  });
});

it('rejects cross-campaign selections', async () => {
  const a = await campaign('Alpha');
  const b = await campaign('Beta');
  const c = await chapter(b.id);

  expect(
    await deps.narrativeWorkspace.set(a.id, {
      ...emptyNarrativeSelection,
      chapterId: c.id,
    }),
  ).toMatchObject({ ok: false });
});

it('rejects a mission with a mismatched chapter', async () => {
  const c = await campaign();
  const ch = await chapter(c.id);
  const m = await mission(c.id, ch.id);

  expect(
    await deps.narrativeWorkspace.set(c.id, {
      ...emptyNarrativeSelection,
      missionId: m.id,
    }),
  ).toMatchObject({ ok: false, error: { code: 'CONFLICT' } });
});

it('rejects a scene with a mismatched mission', async () => {
  const c = await campaign();
  const m = await mission(c.id);
  const s = await scene(c.id, m.id);

  expect(
    await deps.narrativeWorkspace.set(c.id, {
      ...emptyNarrativeSelection,
      sceneId: s.id,
    }),
  ).toMatchObject({ ok: false, error: { code: 'CONFLICT' } });
});

it('supports standalone missions and scenes without lifecycle changes', async () => {
  const c = await campaign();
  const m = await mission(c.id);
  const s = await scene(c.id);
  const events = await deps.database.campaignEvents.count();

  expect(
    await deps.narrativeWorkspace.set(c.id, {
      ...emptyNarrativeSelection,
      missionId: m.id,
    }),
  ).toMatchObject({ ok: true });

  expect(
    await deps.narrativeWorkspace.set(c.id, {
      ...emptyNarrativeSelection,
      sceneId: s.id,
    }),
  ).toMatchObject({ ok: true });

  expect(await deps.database.missions.get(m.id)).toEqual(m);
  expect(await deps.database.scenes.get(s.id)).toEqual(s);
  expect(await deps.database.campaignEvents.count()).toBe(events);
});

it('rejects workspace access to archived campaigns', async () => {
  const c = await campaign();
  const archived = await deps.campaignServices.commands.lifecycle.execute(
    {
      type: 'campaign.archive',
      payload: { campaignId: c.id, expectedRevision: c.revision },
    },
    deps.executionContexts.create(),
  );

  expect(archived.ok).toBe(true);
  expect(await deps.narrativeWorkspace.get(c.id)).toMatchObject({
    ok: false,
    error: { code: 'CONFLICT' },
  });
  expect(
    await deps.narrativeWorkspace.set(c.id, emptyNarrativeSelection),
  ).toMatchObject({ ok: false, error: { code: 'CONFLICT' } });
});

it('navigates a hierarchy and restores the selection after remounting', async () => {
  const c = await campaign();
  const ch = await chapter(c.id);
  const m = await mission(c.id, ch.id);
  const s = await scene(c.id, m.id);
  const user = userEvent.setup();
  const view = mount(c.id);

  await user.selectOptions(await screen.findByLabelText('Chapter'), ch.id);
  await waitFor(() =>
    expect(screen.getByLabelText('Chapter')).toHaveValue(ch.id),
  );

  await user.selectOptions(screen.getByLabelText('Mission'), m.id);
  await waitFor(() =>
    expect(screen.getByLabelText('Mission')).toHaveValue(m.id),
  );

  await user.selectOptions(screen.getByLabelText('Scene'), s.id);
  await waitFor(() => expect(screen.getByLabelText('Scene')).toHaveValue(s.id));

  view.unmount();
  mount(c.id);

  expect(await screen.findByLabelText('Chapter')).toHaveValue(ch.id);
  expect(screen.getByLabelText('Mission')).toHaveValue(m.id);
  expect(screen.getByLabelText('Scene')).toHaveValue(s.id);

  await user.click(
    screen.getByRole('button', { name: 'Clear narrative selection' }),
  );
  await waitFor(() => expect(screen.getByLabelText('Chapter')).toHaveValue(''));
  expect(screen.getByLabelText('Mission')).toHaveValue('');
  expect(screen.getByLabelText('Scene')).toHaveValue('');
});

it('recovers from corrupt selection metadata through the UI', async () => {
  const c = await campaign();
  await deps.database.metadata.put({
    key: `workspace.narrative.${c.id}`,
    value: 'invalid-json',
    updatedAt: deps.clock.now(),
  });

  const user = userEvent.setup();
  mount(c.id);

  expect(await screen.findByRole('alert')).toBeInTheDocument();
  const clear = screen.getByRole('button', {
    name: 'Clear narrative selection',
  });
  await waitFor(() => expect(clear).toBeEnabled());
  await user.click(clear);

  expect(await screen.findByLabelText('Chapter')).toHaveValue('');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('reflects active session lifecycle after refreshing', async () => {
  const c = await campaign();
  const s = await session(c.id);
  const user = userEvent.setup();
  mount(c.id);

  expect(await screen.findByText('Active session: None')).toBeInTheDocument();

  const started = await deps.sessionServices.commands.execute.execute(
    {
      type: 'session.transition',
      payload: {
        campaignId: c.id,
        sessionId: s.id,
        expectedRevision: s.revision,
        status: 'in-progress',
      },
    },
    deps.executionContexts.create(),
  );

  if (!started.ok) throw new Error(started.error.message);

  await user.click(screen.getByRole('button', { name: 'Refresh workspace' }));
  expect(
    await screen.findByText('Active session: #1 Opening session'),
  ).toBeInTheDocument();

  const ended = await deps.sessionServices.commands.execute.execute(
    {
      type: 'session.transition',
      payload: {
        campaignId: c.id,
        sessionId: s.id,
        expectedRevision: started.value.revision,
        status: 'ended',
      },
    },
    deps.executionContexts.create(),
  );

  if (!ended.ok) throw new Error(ended.error.message);

  await user.click(screen.getByRole('button', { name: 'Refresh workspace' }));
  expect(await screen.findByText('Active session: None')).toBeInTheDocument();
});

it('restores the campaign hub and scoped outcomes without advancing an independent session or story', async () => {
  const c = await campaign();
  const m = await mission(c.id);
  const s = await scene(c.id, m.id);
  const independent = await session(c.id);
  const selection = { chapterId: null, missionId: m.id, sceneId: s.id };
  expect(
    (
      await deps.campaignServices.commands.select.execute(
        { type: 'workspace.select-campaign', payload: { campaignId: c.id } },
        deps.executionContexts.create(),
      )
    ).ok,
  ).toBe(true);
  expect((await deps.narrativeWorkspace.set(c.id, selection)).ok).toBe(true);
  const events = await deps.database.campaignEvents.count();
  for (const scope of [null, c.id]) {
    const record = deps.gameplay.prepare(
      {
        kind: 'closed',
        result: {
          question: scope ? 'Is the gate open?' : 'Standalone question',
          probability: '50/50',
          roll: 90,
          origin: 'manual',
          outcome: 'yes',
        },
      },
      scope,
    );
    expect((await deps.gameplay.save(record)).ok).toBe(true);
  }
  deps.database.close();
  await deps.database.open();
  render(
    <MemoryRouter>
      <ApplicationProvider dependencies={deps}>
        <CampaignWorkspaceProvider>
          <OverviewScreen />
        </CampaignWorkspaceProvider>
      </ApplicationProvider>
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole('heading', { name: s.title, level: 1 }),
  ).toBeVisible();
  expect(screen.getByRole('heading', { name: m.title })).toBeVisible();
  expect(await screen.findByText('Is the gate open?')).toBeVisible();
  expect(screen.queryByText('Standalone question')).toBeNull();
  expect(await deps.database.sessions.get(independent.id)).toEqual(independent);
  expect(await deps.database.campaigns.get(c.id)).toEqual(c);
  expect(await deps.database.missions.get(m.id)).toEqual(m);
  expect(await deps.database.scenes.get(s.id)).toEqual(s);
  expect(await deps.database.campaignEvents.count()).toBe(events);
  expect(await deps.narrativeWorkspace.get(c.id)).toMatchObject({
    ok: true,
    value: { selection },
  });
});
