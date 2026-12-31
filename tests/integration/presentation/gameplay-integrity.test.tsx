// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createDependencies } from '@composition/create-dependencies';
import { ApplicationProvider } from '@presentation/providers/ApplicationProvider';
import { GameplayScreen } from '@presentation/features/gameplay/GameplayScreen';
import {
  OracleWorkspace,
  TableWorkspace,
} from '@presentation/features/gameplay/TableWorkspace';
import { createCampaignFixtures } from '../../fixtures/campaign-fixtures';
import {
  createCampaignWorkspaceFixture,
  TestCampaignWorkspaceProvider,
} from '../../fixtures/campaign-workspace-fixtures';
import type { CampaignWorkspaceState } from '@presentation/features/campaigns/workspace/campaign-workspace-context';
import { applicationFailure } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';

let app: ReturnType<typeof createDependencies>;
const fixture = createCampaignFixtures();
const a = fixture.create({ name: 'Alpha' }),
  b = fixture.create({ name: 'Bravo' });
beforeEach(async () => {
  app = createDependencies('play-' + crypto.randomUUID());
  await app.database.campaigns.bulkAdd([a, b]);
});
afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await app.database.delete();
});
function view(page = 'dice', workspace: Partial<CampaignWorkspaceState> = {}) {
  return (
    <ApplicationProvider dependencies={app}>
      <TestCampaignWorkspaceProvider
        workspace={createCampaignWorkspaceFixture(workspace)}
      >
        {page === 'dice' ? (
          <GameplayScreen oracle={false} />
        ) : page === 'oracle' ? (
          <OracleWorkspace />
        ) : page === 'tables' ? (
          <TableWorkspace />
        ) : null}
      </TestCampaignWorkspaceProvider>
    </ApplicationProvider>
  );
}
const input = (label: string) => screen.getByLabelText(label);
const enter = (label: string, value: string) =>
  fireEvent.change(input(label), { target: { value } });
const click = (text: string) =>
  fireEvent.click(screen.getByRole('button', { name: text }));
const manual = () => fireEvent.click(input('Manual dice'));
const resolve = () => click('Resolve roll');
const standalone = () => fireEvent.click(input('Standalone roll'));
const failure = applicationFailure(
  createApplicationError('PERSISTENCE_ERROR', 'Simulated storage failure'),
);
function install() {
  const result = app.tableLibrary.importJson(
    JSON.stringify({
      schemaVersion: 1,
      id: 'fixture',
      version: 1,
      title: 'Fixture',
      classification: 'custom',
      tables: ['Verb', 'Noun', 'Adjective'].map((title, i) => ({
        id: 'table' + i,
        title,
        source: 'Synthetic',
        category: 'Test',
        version: 1,
        expression: { count: 1, sides: 6, modifier: 0 },
        entries: [{ id: 'e', min: 1, max: 6, text: 'Fixture ' + i }],
      })),
    }),
  );
  expect(result.ok).toBe(true);
}
it.each(['01', '10'])(
  'requires an explicit extra d10 for %s and clears readings after each check',
  async (initial) => {
    render(view());
    manual();
    const name = 'Character initial d10';
    expect(input(name)).toHaveValue(null);
    resolve();
    expect(await screen.findByRole('alert')).toBeVisible();
    enter(name, initial);
    expect(input('Character additional d10')).toHaveValue(null);
    resolve();
    expect(await screen.findByRole('alert')).toBeVisible();
    enter('Character additional d10', '6');
    enter(name, '3');
    expect(screen.queryByLabelText('Character additional d10')).toBeNull();
    enter(name, initial);
    expect(input('Character additional d10')).toHaveValue(null);
    enter('Character additional d10', '4');
    resolve();
    await screen.findByText(/vs DV 15 ·/);
    expect(input(name)).toHaveValue(null);
    resolve();
    expect(await screen.findByRole('alert')).toBeVisible();
    expect(await app.database.rollHistory.toArray()).toMatchObject([
      {
        kind: 'dv',
        result: { check: { dice: { initial: +initial, additional: 4 } } },
      },
    ]);
  },
);
it('isolates both opposed readings and never borrows a standard critical die', async () => {
  render(view());
  manual();
  enter('Character initial d10', '10');
  enter('Character additional d10', '9');
  enter('Check type', 'opposed');
  expect(input('Attacker initial d10')).toHaveValue(null);
  enter('Attacker initial d10', '01');
  enter('Defender initial d10', '10');
  enter('Attacker additional d10', '1');
  resolve();
  expect(await screen.findByRole('alert')).toBeVisible();
  enter('Defender additional d10', '7');
  enter('Defender initial d10', '1');
  expect(input('Defender additional d10')).toHaveValue(null);
  enter('Defender additional d10', '10');
  resolve();
  await screen.findByText(/wins: .* ·/);
  expect(input('Attacker initial d10')).toHaveValue(null);
  expect(input('Defender initial d10')).toHaveValue(null);
  expect(await app.database.rollHistory.toArray()).toMatchObject([
    {
      kind: 'opposed',
      result: {
        attacker: { dice: { initial: 1, additional: 1 } },
        defender: { dice: { initial: 1, additional: 10 } },
      },
    },
  ]);
});
it('isolates current results, drafts and history across selections and failed history reads', async () => {
  const ui = render(view('dice', { selectedCampaign: a }));
  manual();
  enter('Character initial d10', '4');
  resolve();
  await screen.findByText(/18 vs DV 15 ·/);
  enter('Character initial d10', '7');
  vi.spyOn(app.gameplay, 'list').mockResolvedValueOnce(failure);
  standalone();
  expect(screen.queryAllByText(/18 vs DV/)).toHaveLength(0);
  await screen.findByText(/Simulated storage failure/);
  manual();
  enter('Character initial d10', '3');
  standalone();
  expect(input('Character initial d10')).toHaveValue(7);
  ui.rerender(view('dice', { selectedCampaign: b }));
  expect(screen.queryAllByText(/18 vs DV/)).toHaveLength(0);
  expect(input('Manual dice')).not.toBeChecked();
  standalone();
  expect(input('Character initial d10')).toHaveValue(3);
  ui.rerender(view('away'));
  ui.rerender(view('dice', { selectedCampaign: a }));
  expect(input('Character initial d10')).toHaveValue(7);
  await screen.findByText(/18 vs DV 15 ·/);
});
it('does not guess standalone while campaign selection is loading or failed', async () => {
  const list = vi.spyOn(app.gameplay, 'list');
  const ui = render(view('dice', { loading: true }));
  expect(screen.queryByText('Resolve roll')).toBeNull();
  ui.rerender(
    view('tables', {
      selectionError: createApplicationError(
        'PERSISTENCE_ERROR',
        'Selection failed',
      ),
    }),
  );
  expect(screen.queryByText('Roll table')).toBeNull();
  expect(list).not.toHaveBeenCalled();
  ui.rerender(view('dice', { selectedCampaign: b }));
  await waitFor(() => expect(list).toHaveBeenCalledWith(b.id));
});
it('protects both questions, manual values and configured requests across navigation and preset cancellation', async () => {
  install();
  const ui = render(view('oracle'));
  enter('Question', 'Is it safe?');
  manual();
  enter('d100 result', '25');
  click('Open Questions');
  enter('Open question', 'What changed?');
  fireEvent.click(screen.getByText('Verb'));
  click('Add table');
  fireEvent.click(input('Manual prompt dice'));
  enter('Prompt 1 dice values', '4');
  ui.rerender(view('away'));
  ui.rerender(view('oracle'));
  expect(input('Open question')).toHaveValue('What changed?');
  click('Closed Questions');
  expect(input('Question')).toHaveValue('Is it safe?');
  expect(input('d100 result')).toHaveValue(25);
  click('Open Questions');
  expect(input('Prompt 1 dice values')).toHaveValue('4');
  click('Verb / Noun / Adjective');
  click('Cancel replacement');
  expect(input('Prompt 1 dice values')).toHaveValue('4');
  click('Verb / Noun / Adjective');
  click('Replace configured prompts');
  expect(input('Prompt 1 dice values')).toHaveValue('');
  expect(input('Prompt 3 dice values')).toHaveValue('');
});
it('retries the original automatic roll after an ambiguous commit, even after leaving the route', async () => {
  const original = app.gameplay.save.bind(app.gameplay);
  const save = vi
    .spyOn(app.gameplay, 'save')
    .mockImplementationOnce(async (record) => {
      const result = await original(record);
      if (!result.ok) throw Error(result.error.message);
      throw Error('Lost acknowledgement');
    });
  const roll = vi.spyOn(app.gameplay.checks, 'dv');
  const ui = render(view('dice', { selectedCampaign: a }));
  resolve();
  await screen.findByText('Lost acknowledgement');
  expect(screen.getByText('Resolve roll')).toBeDisabled();
  ui.rerender(view('away'));
  ui.rerender(view('dice', { selectedCampaign: b }));
  expect(screen.queryByText('Retry saving original roll')).toBeNull();
  expect(screen.getByText('Resolve roll')).toBeEnabled();
  ui.rerender(view('dice', { selectedCampaign: a }));
  click('Retry saving original roll');
  await waitFor(() =>
    expect(screen.queryByText('Retry saving original roll')).toBeNull(),
  );
  expect(roll).toHaveBeenCalledTimes(1);
  expect(save).toHaveBeenCalledTimes(2);
  expect(save.mock.calls[0]?.[0]).toBe(save.mock.calls[1]?.[0]);
  expect(await app.database.rollHistory.toArray()).toEqual([
    save.mock.calls[0]?.[0],
  ]);
});
it('keeps late failed table saves and retries in the original campaign', async () => {
  install();
  let finish!: () => void;
  const pending = new Promise<void>((r) => {
    finish = r;
  });
  const save = vi
    .spyOn(app.gameplay, 'save')
    .mockImplementationOnce(async () => {
      await pending;
      return failure;
    });
  const ui = render(view('tables', { selectedCampaign: a }));
  fireEvent.click(screen.getByText('Noun'));
  click('Roll table');
  standalone();
  expect(screen.queryByText('Fixture 1')).toBeNull();
  await act(async () => {
    finish();
    await pending;
  });
  expect(screen.queryByText(/Simulated storage failure/)).toBeNull();
  ui.rerender(view('away'));
  ui.rerender(view('tables', { selectedCampaign: a }));
  standalone();
  expect(await screen.findByText(/Simulated storage failure/)).toBeVisible();
  click('Retry saving original result');
  await screen.findByText(/Noun: Fixture 1 ·/);
  expect(save.mock.calls[0]?.[0]).toBe(save.mock.calls[1]?.[0]);
  expect(await app.database.rollHistory.toArray()).toMatchObject([
    { kind: 'table', campaignId: a.id },
  ]);
});
it('keeps unsaved notes separate, shows a stale edit conflict and permits explicit reconciliation', async () => {
  const ui = render(view('dice', { selectedCampaign: a }));
  manual();
  enter('Character initial d10', '5');
  resolve();
  fireEvent.click(await screen.findByText(/19 vs DV 15 ·/));
  enter('Narrative interpretation', 'My draft');
  standalone();
  expect(screen.queryByDisplayValue('My draft')).toBeNull();
  ui.rerender(view('away'));
  ui.rerender(view('dice', { selectedCampaign: a }));
  standalone();
  expect(await screen.findByDisplayValue('My draft')).toBeVisible();
  const [record] = await app.database.rollHistory.toArray();
  if (!record) throw Error('Missing roll');
  expect(
    (await app.gameplay.interpret(record.id, a.id, 'Other tab', '')).ok,
  ).toBe(true);
  click('Save interpretation');
  await screen.findByText('Saved text: Other tab');
  expect(input('Narrative interpretation')).toHaveValue('My draft');
  expect(screen.getByText('Save interpretation')).toBeDisabled();
  expect((await app.database.rollHistory.get(record.id))?.interpretation).toBe(
    'Other tab',
  );
  click('Keep editing my draft against this version');
  enter('Narrative interpretation', 'Merged');
  click('Save interpretation');
  await waitFor(async () =>
    expect(
      (await app.database.rollHistory.get(record.id))?.interpretation,
    ).toBe('Merged'),
  );
  expect((await app.database.rollHistory.get(record.id))?.result).toEqual(
    record.result,
  );
});
it('ignores out-of-order history responses and supports retry after a rejected read', async () => {
  const list = app.gameplay.list.bind(app.gameplay);
  const rolled = app.gameplay.dice.manual(
    { count: 1, sides: 6, modifier: 0 },
    [6],
  );
  if (!rolled.ok) throw Error(rolled.error.message);
  await app.gameplay.record({ kind: 'dice', result: rolled.value }, a.id);
  let finish!: () => void;
  const pending = new Promise<void>((r) => {
    finish = r;
  });
  const original = await list(a.id);
  vi.spyOn(app.gameplay, 'list')
    .mockImplementationOnce(async () => {
      await pending;
      return original;
    })
    .mockRejectedValueOnce(Error('Read interrupted'));
  const ui = render(view('dice', { selectedCampaign: a }));
  ui.rerender(view('dice', { selectedCampaign: b }));
  await screen.findByText('Read interrupted');
  await act(async () => {
    finish();
    await pending;
  });
  expect(screen.queryByText(/Total 6/)).toBeNull();
  click('Retry history');
  await waitFor(() =>
    expect(screen.queryByText('Loading history…')).toBeNull(),
  );
  expect(screen.queryByText('Read interrupted')).toBeNull();
  expect(screen.queryByText(/Total 6/)).toBeNull();
});
it('retains prompt attempts and reroll dice across navigation and retries without regenerating', async () => {
  install();
  const ui = render(view('oracle'));
  click('Open Questions');
  enter('Open question', 'A clue?');
  fireEvent.click(screen.getByText('Verb'));
  click('Add table');
  fireEvent.click(input('Manual prompt dice'));
  enter('Prompt 1 dice values', '1');
  click('Generate prompts');
  await screen.findByText(/A clue\? ·/);
  expect(input('Prompt 1 dice values')).toHaveValue('');
  const label = 'Reroll dice values (comma separated)';
  enter(label, '6');
  ui.rerender(view('away'));
  ui.rerender(view('oracle'));
  expect(input(label)).toHaveValue('6');
  const save = vi.spyOn(app.gameplay, 'save').mockResolvedValueOnce(failure);
  const reroll = vi.spyOn(app.openQuestions, 'reroll');
  click('Reroll prompt 1');
  await screen.findByText(/Simulated storage failure/);
  click('Retry saving original result');
  await waitFor(() =>
    expect(screen.queryByText('Retry saving original result')).toBeNull(),
  );
  expect(reroll).toHaveBeenCalledTimes(1);
  expect(save.mock.calls[0]?.[0]).toBe(save.mock.calls[1]?.[0]);
  const rolls = await app.database.rollHistory.toArray();
  expect(
    rolls.map((r) =>
      r.kind === 'open'
        ? r.result.prompts[0]?.attempts.map((a) => a.roll.total)
        : [],
    ),
  ).toEqual(expect.arrayContaining([[1], [1, 6]]));
  expect(rolls).toHaveLength(2);
});
it('does not reuse hidden readings after resolving an automatic check', async () => {
  render(view());
  manual();
  enter('Character initial d10', '10');
  enter('Character additional d10', '7');
  manual();
  resolve();
  await screen.findByText(/vs DV 15 ·/);
  manual();
  expect(input('Character initial d10')).toHaveValue(null);
  enter('Character initial d10', '10');
  expect(input('Character additional d10')).toHaveValue(null);
  enter('Character additional d10', '11');
  resolve();
  expect(await screen.findByRole('alert')).toHaveTextContent(/additional d10/);
  expect(await app.database.rollHistory.count()).toBe(1);
});
it('keeps closed questions, manual dice and results in their originating scope', async () => {
  const ui = render(view('oracle', { selectedCampaign: a }));
  enter('Question', 'Can Alpha see?');
  manual();
  enter('d100 result', '25');
  resolve();
  await screen.findByText(/Can Alpha see\? — .* ·/);
  enter('Question', 'Alpha draft');
  enter('d100 result', '11');
  standalone();
  expect(input('Question')).toHaveValue('');
  expect(screen.queryByText(/Can Alpha/)).toBeNull();
  enter('Question', 'Standalone draft');
  ui.rerender(view('oracle', { selectedCampaign: b }));
  expect(input('Question')).toHaveValue('');
  ui.rerender(view('oracle', { selectedCampaign: a }));
  expect(input('Question')).toHaveValue('Standalone draft');
  standalone();
  expect(input('Question')).toHaveValue('Alpha draft');
  expect(input('d100 result')).toHaveValue(11);
  await screen.findByText(/Can Alpha see\? — .* ·/);
});
it('preserves an interpretation when saving fails and the route changes', async () => {
  const ui = render(view('dice'));
  manual();
  enter('Character initial d10', '5');
  resolve();
  fireEvent.click(await screen.findByText(/19 vs DV 15 ·/));
  enter('Narrative interpretation', 'Unsaved note');
  vi.spyOn(app.gameplay, 'interpret').mockRejectedValueOnce(
    Error('Write interrupted'),
  );
  click('Save interpretation');
  await screen.findByText('Write interrupted');
  ui.rerender(view('away'));
  ui.rerender(view('dice'));
  expect(await screen.findByDisplayValue('Unsaved note')).toBeVisible();
  click('Save interpretation');
  expect(await screen.findByText('Saved.')).toBeVisible();
  expect(await app.database.rollHistory.toArray()).toMatchObject([
    { interpretation: 'Unsaved note' },
  ]);
});
