import 'fake-indexeddb/auto';
import { beforeEach, afterEach, it, expect } from 'vitest';
import { createDependencies } from '@composition/create-dependencies';
import { emptyNarrativeSelection } from '@application/campaign/workspace/narrative-workspace';
let deps: ReturnType<typeof createDependencies>;
beforeEach(async () => {
  deps = createDependencies(`narrative-${crypto.randomUUID()}`);
  await deps.database.open();
});
afterEach(async () => {
  await deps.database.delete();
});
async function campaign() {
  const result = await deps.campaignServices.commands.create.execute(
    { type: 'campaign.create', payload: { name: 'Test', approach: 'hybrid' } },
    deps.executionContexts.create(),
  );
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}
it('loads empty context without starting a session', async () => {
  const c = await campaign();
  expect(await deps.narrativeWorkspace.get(c.id)).toEqual({
    ok: true,
    value: { selection: emptyNarrativeSelection, activeSession: null },
  });
});
it('persists separate campaign metadata without events', async () => {
  const a = await campaign();
  const b = await campaign();
  expect(
    await deps.narrativeWorkspace.set(a.id, emptyNarrativeSelection),
  ).toMatchObject({ ok: true });
  expect(
    await deps.narrativeWorkspace.set(b.id, emptyNarrativeSelection),
  ).toMatchObject({ ok: true });
  expect(await deps.database.metadata.count()).toBe(2);
  expect(await deps.database.campaignEvents.count()).toBe(2);
});
it('rejects missing chapter without overwriting selection', async () => {
  const c = await campaign();
  await deps.narrativeWorkspace.set(c.id, emptyNarrativeSelection);
  expect(
    await deps.narrativeWorkspace.set(c.id, {
      ...emptyNarrativeSelection,
      chapterId: deps.ids.generate('chapter'),
    }),
  ).toMatchObject({ ok: false });
  expect(await deps.narrativeSelection.get(c.id)).toEqual({
    ok: true,
    value: emptyNarrativeSelection,
  });
});
it('reports corrupt metadata and permits explicit reset', async () => {
  const c = await campaign();
  await deps.database.metadata.put({
    key: `workspace.narrative.${c.id}`,
    value: 'bad',
    updatedAt: deps.clock.now(),
  });
  expect(await deps.narrativeWorkspace.get(c.id)).toMatchObject({
    ok: false,
    error: { code: 'PERSISTENCE_ERROR' },
  });
  expect(
    await deps.narrativeWorkspace.set(c.id, emptyNarrativeSelection),
  ).toMatchObject({ ok: true });
});
