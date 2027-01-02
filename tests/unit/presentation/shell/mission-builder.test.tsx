// @vitest-environment jsdom

import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { createDependencies } from '@composition/create-dependencies';
import { ApplicationProvider } from '@presentation/providers/ApplicationProvider';

import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import {
  act,
  cleanup,
  render,
  fireEvent,
  waitFor,
  screen,
  within,
} from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import { MemoryRouter } from 'react-router-dom';

import { AppRoutes } from '@presentation/routes/AppRoutes';
import '../../../fixtures/roster-dialog';
import {
  createCampaignWorkspaceFixture,
  TestCampaignWorkspaceProvider,
} from '../../../fixtures/campaign-workspace-fixtures';
import { createCampaignFixtures } from '../../../fixtures/campaign-fixtures';
import { applicationFailure } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';
let app: ReturnType<typeof createDependencies>;
let c: ReturnType<ReturnType<typeof createCampaignFixtures>['create']>;
beforeEach(async () => {
  app = createDependencies('builder-' + crypto.randomUUID());
  c = createCampaignFixtures().create();
  await app.database.campaigns.add(c);
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});
afterEach(async () => {
  cleanup();
  await app.database.delete();
  vi.unstubAllGlobals();
});
function mount(url = '/builder', archived = false, selected = false) {
  const workspace = createCampaignWorkspaceFixture({
    selectedCampaign: selected ? c : null,
    campaigns: [archived ? { ...c, status: 'archived' } : c],
  });
  return render(
    <MemoryRouter initialEntries={[url]}>
      <ApplicationProvider dependencies={app}>
        <TestCampaignWorkspaceProvider workspace={workspace}>
          <AppRoutes />
        </TestCampaignWorkspaceProvider>
      </ApplicationProvider>
    </MemoryRouter>,
  );
}
async function click(name: string) {
  const el = await waitFor(() => {
    const button = screen.getByRole('button', { name });
    expect(button).toBeEnabled();
    return button;
  });
  fireEvent.click(el);
}
function change(name: string, value: string) {
  fireEvent.change(screen.getByLabelText(name), { target: { value } });
}
const campaign = () => '/builder?campaign=' + c.id;
async function author() {
  await click('New draft');
  await screen.findByLabelText('Title');
  change('Title', 'Transmission');
  change('Category', 'gig');
  change('Employer', 'Courier');
  await click('Save draft');
  await screen.findByText('Draft saved');
}
it('authors without packs, resumes after reopening, copies standalone, accepts and edits an existing mission', async () => {
  mount();
  await author();
  expect(screen.getByText(/Missing spm/)).toBeVisible();
  const source = (await app.database.missionDrafts.toArray())[0]!;
  cleanup();
  app.database.close();
  await app.database.open();
  mount('/builder?draft=' + source.draft.id);
  await screen.findByDisplayValue('Transmission');
  await click('Copy to campaign');
  change('Destination campaign', c.id);
  await click('Create campaign copy');
  fireEvent.click(await screen.findByText(/Open campaign copy/));
  await click('Review mission');
  expect(await app.database.missions.count()).toBe(0);
  await click('Accept mission');
  await screen.findByText(/View mission/);
  expect(await app.database.missionDrafts.get(source.draft.id)).toEqual(source);
  const m = (await app.database.missions.toArray())[0]!;
  cleanup();
  mount(campaign());
  await screen.findByLabelText('Starting mission');
  change('Starting mission', m.id);
  await click('Prepare changes');
  await screen.findByDisplayValue('Transmission');
  change('Title', 'New job');
  await click('Save draft');
  await click('Review mission');
  expect(
    within(await screen.findByRole('dialog')).getByText('Transmission'),
  ).toBeVisible();
  await click('Apply changes');
  await screen.findByText(/View mission/);
  expect(await app.database.missions.toArray()).toMatchObject([
    { id: m.id, title: 'New job' },
  ]);
});
it('preserves a failed history save, direct choice and explicit replacement with modified evidence', async () => {
  const pack = {
    id: 'fixture',
    title: 'Fixture',
    classification: 'custom',
    schemaVersion: 1,
    version: 1,
    tables: [
      {
        id: 'local',
        version: 1,
        title: 'Local',
        category: 'Test',
        source: 'Synthetic',
        expression: { count: 1, sides: 6, modifier: 0 },
        entries: [{ id: 'one', min: 1, max: 6, text: 'Contact' }],
      },
    ],
  };
  expect(app.tableLibrary.importJson(JSON.stringify(pack)).ok).toBe(true);
  mount();
  await author();
  change('Source', 'custom');
  change('Table', 'local');
  await click('Choose entry');
  change('Entry', 'one');
  const save = vi
    .spyOn(app.gameplay, 'save')
    .mockResolvedValueOnce(
      applicationFailure(
        createApplicationError('PERSISTENCE_ERROR', 'Offline'),
      ),
    );
  await click('Select entry');
  await click('Retry history save');
  await screen.findByText('Contact');
  expect(save.mock.calls[0]?.[0]).toEqual(save.mock.calls[1]?.[0]);
  await click('Keep');
  await click('Modify');
  change('Modified suggestion', 'Fixer');
  await click('Save modification');
  await click('Use in draft');
  expect(screen.getByLabelText('Employer')).toHaveValue('Courier');
  await click('Save and apply');
  await screen.findByDisplayValue('Fixer');
  const row = (await app.database.missionDrafts.toArray())[0]!;
  expect(row.draft.suggestions[0]).toMatchObject({
    original: 'Contact',
    text: 'Fixer',
    decision: 'used',
    evidence: [
      {
        disposition: 'Kept',
        result: { roll: null, pack: { packId: 'fixture' } },
      },
    ],
  });
});
it('retains inputs on failed writes and stale revisions, reloads explicitly and protects archived drafts', async () => {
  mount(campaign());
  await author();
  const row = (await app.database.missionDrafts.toArray())[0]!;
  change('Title', 'Mine');
  vi.spyOn(app.preparationStore, 'saveDraft').mockResolvedValueOnce(
    applicationFailure(
      createApplicationError('PERSISTENCE_ERROR', 'Disk full'),
    ),
  );
  await click('Save draft');
  await screen.findByRole('alert');
  expect(screen.getByLabelText('Title')).toHaveValue('Mine');
  expect(
    (
      await app.preparationServices.drafts.change(row.draft, {
        type: 'edit',
        changes: { title: 'Peer' },
      })
    ).ok,
  ).toBe(true);
  await click('Save draft');
  await waitFor(() =>
    expect(screen.getByRole('alert')).toHaveTextContent('Revision conflict'),
  );
  await click('Reload');
  await click('Reload saved version');
  await screen.findByDisplayValue('Peer');
  cleanup();
  mount(campaign() + '&draft=' + row.draft.id, true);
  expect(await screen.findByLabelText('Title')).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Review mission' })).toBeNull();
});
it('uses keyboard navigation and fresh closed Oracle readings', async () => {
  mount();
  const user = userEvent.setup();
  const create = await screen.findByRole('button', { name: 'New draft' });
  create.focus();
  await user.keyboard('{Enter}');
  await user.selectOptions(await screen.findByLabelText('Source'), 'closed');
  expect(await screen.findByLabelText('Question')).toBeEnabled();
  change('Question', 'Is the client honest?');
  await click('Manual');
  change('Dice readings', '51');
  await click('Ask Oracle');
  expect(await screen.findByRole('button', { name: 'Reroll' })).toBeDisabled();
  expect(screen.getByLabelText('Dice readings')).toHaveValue('');
  await click('Pass');
  await waitFor(() => expect(screen.getByText(/Passed \//)).toBeVisible());
});

it('keeps unsaved edits scoped across navigation and retries an ambiguous acceptance once', async () => {
  mount(campaign());
  await author();
  change('Title', 'In progress');
  fireEvent.click(screen.getByText('Draft library'));
  fireEvent.click(await screen.findByText('Transmission'));
  await screen.findByDisplayValue('In progress');
  await click('Save draft');
  const accept = app.preparationServices.accept;
  const spy = vi
    .spyOn(app.preparationServices, 'accept')
    .mockImplementationOnce(async (req, ctx) => {
      expect((await accept(req, ctx)).ok).toBe(true);
      return applicationFailure(
        createApplicationError('PERSISTENCE_ERROR', 'Lost response'),
      );
    });
  await click('Review mission');
  await click('Accept mission');
  await screen.findByText('Lost response');
  await click('Accept mission');
  await screen.findByText(/View mission/);
  expect(spy.mock.calls[0]).toEqual(spy.mock.calls[1]);
  expect(await app.database.missions.count()).toBe(1);
});

async function chart(scope = campaign()) {
  mount(scope);
  await author();
  fireEvent.click(await screen.findByText(/Beat Chart ↗/));
  await click('Create Beat Chart');
  await click('+ Hook');
}
async function submitChart() {
  const dialog = await screen.findByRole('dialog');
  fireEvent.click(dialog.querySelector('footer button')!);
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}
async function writeBeat(name: string, text: string) {
  await click(name);
  fireEvent.change(
    (await screen.findByRole('dialog')).querySelector('textarea')!,
    { target: { value: text } },
  );
  await submitChart();
}
it('authors, selects and completes without advancing, restores scenes and protects archived access', async () => {
  const { createScene } = await import('@domain/narrative/scenes');
  const scene = createScene(
    app.ids.generate('scene'),
    c.id,
    { title: 'Terminal', position: 1 },
    app.clock.now(),
  );
  if (!scene.ok) throw Error('Fixture');
  await app.database.scenes.add(scene.value);
  await chart();
  await click('Discover · 1d10');
  expect(await screen.findByText(/Missing spm/)).toBeVisible();
  await click('Close dialog');
  await writeBeat('Write alternative', 'Courier calls');
  await click('Select');
  await click('Set current');
  await click('Link scenes');
  fireEvent.click(await screen.findByLabelText('Terminal'));
  await submitChart();
  await writeBeat('Notes', 'Before dawn');
  await writeBeat('Complete Beat', 'Answered');
  await click('+ Climax');
  await click('+ Resolution');
  await click('Skip');
  await click('Reopen');
  await screen.findByRole('button', { name: 'Skip' });
  const chartRow = (await app.database.beatCharts.toArray())[0]!;
  expect(chartRow.currentId).toEqual(chartRow.beats[0]?.id);
  expect(chartRow.beats[0]).toMatchObject({
    notes: 'Before dawn',
    status: 'completed',
    sceneIds: [scene.value.id],
    alternatives: [{ outcome: 'Answered' }],
  });
  expect(await app.database.scenes.get(scene.value.id)).toEqual(scene.value);
  expect(await app.database.missions.count()).toBe(0);
  cleanup();
  mount(campaign() + '&chart=draft&draft=' + chartRow.owner.id, true);
  await screen.findByText('Outcome · Answered');
  expect(screen.queryByRole('button', { name: 'Reopen' })).toBeNull();
});
it('keeps redirects and their evidence through modification, passing and rerolling', async () => {
  const table = (id: string, sides: number) => ({
    id: 'spm.' + id,
    title: id,
    version: 1,
    category: 'Test',
    source: 'Synthetic',
    expression: { count: 1, sides, modifier: 0 },
    entries: Array.from({ length: sides }, (_, i) => ({
      id: 'e' + (i + 1),
      min: i + 1,
      max: i + 1,
      text: 'Option ' + (i + 1),
    })),
  });
  expect(
    app.tableLibrary.importJson(
      JSON.stringify({
        schemaVersion: 1,
        id: 'spm.private',
        version: 1,
        title: 'Fixture',
        classification: 'official',
        tables: [table('hooks', 10), table('developments', 100)],
      }),
    ).ok,
  ).toBe(true);
  await chart('/builder');
  await click('Discover · 1d10');
  await click('Manual');
  change('Die reading', '9');
  await submitChart();
  expect(screen.queryByRole('button', { name: 'Select' })).toBeNull();
  await click('Follow up · Development');
  await click('Choose entry');
  change('Entry', 'e100');
  await submitChart();
  await click('Pass');
  await click('Undo pass');
  await writeBeat('Edit', 'Reworded');
  await click('Select');
  await click('Roll another · 1d10');
  await click('Manual');
  change('Die reading', '3');
  await submitChart();
  const b = (await app.database.beatCharts.toArray())[0]?.beats[0];
  expect(b?.alternatives).toHaveLength(2);
  expect(b?.selectedId).toBe(b?.alternatives[0]?.id);
  expect(b?.alternatives[0]).toMatchObject({
    text: 'Reworded',
    source: { lookup: { record: { result: { roll: { total: 9 } } } } },
    followUp: {
      lookup: {
        record: { result: { roll: null, entry: { text: 'Option 100' } } },
      },
    },
  });
});
it('allows a manual first middle decision, extended alternation and reordering with no future rolls', async () => {
  await chart();
  await click('First middle Beat');
  await click('Manual');
  change('Die reading', '2');
  await submitChart();
  for (let i = 0; i < 3; i++) {
    await click('+ Cliffhanger');
    await click('+ Development');
  }
  await click('+ Climax');
  await click('Move earlier');
  await waitFor(async () =>
    expect(
      (await app.database.beatCharts.toArray())[0]?.beats.at(-2)?.placement
        .type,
    ).toBe('climax'),
  );
  expect(await app.database.rollHistory.count()).toBe(1);
  expect((await app.database.beatCharts.toArray())[0]?.currentId).toBeNull();
});
it('retries a failed automatic d6 history save without rolling again', async () => {
  await chart();
  const draws = vi.spyOn(app.random, 'nextInteger').mockReturnValue(3);
  vi.spyOn(app.gameplay, 'save').mockResolvedValueOnce(
    applicationFailure(
      createApplicationError('PERSISTENCE_ERROR', 'Failed roll'),
    ),
  );
  await click('First middle Beat');
  await click('Roll 1d6');
  await click('Retry save');
  await screen.findByRole('button', { name: '+ Development' });
  expect(draws).toHaveBeenCalledOnce();
  expect(await app.database.rollHistory.count()).toBe(1);
});

it('retains adjacent brief field changes made before a render', async () => {
  mount();
  await click('New draft');
  await screen.findByLabelText('Title');
  act(() => {
    change('Title', 'Continuity');
    change('Category', 'main');
    change('Employer', 'Crew');
  });
  await click('Save draft');
  await screen.findByText('Draft saved');
  expect(
    (await app.database.missionDrafts.toArray())[0]?.draft.details,
  ).toMatchObject({ title: 'Continuity', category: 'main', employer: 'Crew' });
});

it('returns to Welcome with a selected campaign and keeps standalone play scoped through navigation', async () => {
  mount('/welcome', false, true);
  const main = within(screen.getByRole('main'));
  await click('Beat Charts');
  await click('New chart draft');
  await click('Create Beat Chart');
  await click('+ Hook');
  await waitFor(async () =>
    expect((await app.database.beatCharts.toArray())[0]?.beats).toHaveLength(1),
  );
  fireEvent.click(screen.getByRole('link', { name: 'Standalone play' }));
  fireEvent.click(await main.findByRole('link', { name: /Oracle/ }));
  expect(await screen.findByLabelText('Standalone roll')).toBeChecked();
  fireEvent.keyDown(window, { altKey: true, key: '5' });
  expect(await screen.findByText('Standalone history')).toBeVisible();
  fireEvent.click(screen.getByRole('link', { name: /Resume ·/ }));
  expect(
    await main.findByRole('heading', { level: 1, name: c.name }),
  ).toBeVisible();
  fireEvent.click(screen.getByRole('link', { name: 'History' }));
  expect(await screen.findByLabelText('Standalone roll')).not.toBeChecked();
  expect((await app.database.beatCharts.toArray())[0]?.campaignId).toBeNull();
});

it('uses scoped Oracle history as draft inspiration only after review and keeps the original', async () => {
  mount();
  await author();
  change('Source', 'closed');
  change('Question', 'Is there a signal?');
  await click('Manual');
  change('Dice readings', '51');
  await click('Ask Oracle');
  await screen.findByRole('button', { name: 'Reroll' });
  cleanup();
  mount('/history?standalone=1', false, true);
  fireEvent.click(
    await screen.findByText(/Is there a signal/, {
      selector: 'summary span span',
    }),
  );
  await click('Use in preparation');
  await screen.findByLabelText('Destination');
  change('Inspiration', 'Follow the signal');
  expect(
    (await app.database.missionDrafts.toArray())[0]?.draft.details.notes,
  ).toBe('');
  await click('Use in draft');
  await screen.findByText(/Draft updated/);
  const draft = (await app.database.missionDrafts.toArray())[0]!.draft;
  expect(draft.details.notes).toBe('Follow the signal');
  expect(draft.suggestions).toHaveLength(1);
  cleanup();
  mount('/history', false, true);
  expect(await screen.findByText(/No rolls yet/)).toBeVisible();
});

it('offers a standalone table roll to a pending Beat without selecting it or advancing the chart', async () => {
  await chart('/builder');
  await screen.findByRole('button', { name: 'Write alternative' });
  fireEvent.click(screen.getByRole('link', { name: 'Random Tables' }));
  await click('Add Street Signals');
  fireEvent.click(
    await screen.findByRole('button', { name: /^Scene details/ }),
  );
  await click('Roll table');
  const latest = await screen.findByLabelText('Latest table result');
  fireEvent.click(
    await within(latest).findByRole('button', { name: 'Use in preparation' }),
  );
  await screen.findByLabelText('Destination');
  change('Destination', '1');
  await screen.findByLabelText('Beat position');
  change('Inspiration', 'Signal lost');
  await click('Offer alternative');
  await screen.findByText(/Alternative offered/);
  const [roll] = await app.database.rollHistory.toArray();
  expect(roll?.campaignId).toBeNull();
  expect(await app.database.beatCharts.toArray()).toMatchObject([
    {
      currentId: null,
      beats: [
        {
          selectedId: null,
          status: 'pending',
          alternatives: [
            {
              text: 'Signal lost',
              source: { kind: 'inspired', evidence: [{ id: roll!.id }] },
            },
          ],
        },
      ],
    },
  ]);
});

it('reviews mission-local references, copies them independently and shows edits and removals before acceptance', async () => {
  mount();
  await author();
  async function references() {
    await click('Notes');
    fireEvent.click(screen.getByText(/Mission references ·/));
  }
  await references();
  for (const [index, kind] of ['npc', 'faction', 'location'].entries()) {
    await click('+ Add reference');
    change('Reference ' + (index + 1) + ' type', kind);
    change('Reference ' + (index + 1) + ' name', 'Signal ' + kind);
  }
  change('Reference 1 notes', 'Call after midnight');
  await click('Save draft');
  await click('Copy to campaign');
  change('Destination campaign', c.id);
  await click('Create campaign copy');
  fireEvent.click(await screen.findByText(/Open campaign copy/));
  await click('Review mission');
  expect(
    await screen.findByText(/Signal npc Call after midnight/),
  ).toBeVisible();
  await click('Accept mission');
  await screen.findByText(/View mission/);
  const [prep] = await app.database.missionPreparations.toArray();
  const original = (await app.database.missionDrafts.toArray()).find(
    (r) => !r.draft.campaignId,
  )!;
  expect(prep!.details.references).toHaveLength(3);
  expect(prep!.details.references[0]?.id).not.toBe(
    original.draft.details.references[0]?.id,
  );
  cleanup();
  mount(campaign() + '&prepare=' + prep!.missionId);
  await click('Prepare changes');
  await references();
  change('Reference 1 name', 'Contact');
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
  await click('Remove reference 2');
  confirm.mockRestore();
  await click('Save draft');
  await click('Review mission');
  const review = await screen.findByRole('dialog');
  expect(review).toHaveTextContent('Contact Call after midnight');
  expect(review.querySelectorAll('del')).toHaveLength(2);
  expect(await app.database.missionPreparations.toArray()).toEqual([prep]);
  await click('Apply changes');
  await screen.findByText(/View mission/);
  expect(
    (
      await app.database.missionPreparations.toArray()
    )[0]?.details.references.map((r) => r.name),
  ).toEqual(['Contact', 'Signal location']);
  expect(await app.database.missionDrafts.get(original.draft.id)).toEqual(
    original,
  );
});
