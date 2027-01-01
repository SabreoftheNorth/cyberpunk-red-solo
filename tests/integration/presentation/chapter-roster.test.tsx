// @vitest-environment jsdom

import 'fake-indexeddb/auto';
import '../../fixtures/roster-dialog';
import '@testing-library/jest-dom/vitest';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createDependencies } from '@composition/create-dependencies';
import { ApplicationProvider } from '@presentation/providers/ApplicationProvider';
import { ChapterRoster } from '@presentation/features/campaigns/chapters/ChapterRoster';

import type { Campaign } from '@domain/campaign';
import type { Chapter } from '@domain/narrative/chapters';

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

async function seedChapter(
  title = 'Example chapter',
  position = 1,
  owner = campaign,
): Promise<Chapter> {
  const result = await deps.chapterServices.commands.execute.execute(
    {
      type: 'chapter.create',
      payload: {
        campaignId: owner.id,
        input: {
          title,
          position,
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
      <ChapterRoster campaign={owner} onBusyChange={vi.fn()} />
    </ApplicationProvider>,
  );

  return { user, ...view };
}

function titleInput() {
  return screen.getByLabelText(/^Chapter title\s*\*?\s*$/i);
}

function positionInput() {
  return screen.getByLabelText(/^Position\s*\*?\s*$/i);
}

async function openCreation(user: ReturnType<typeof userEvent.setup>) {
  const button = await screen.findByRole('button', {
    name: 'New chapter',
  });

  await waitFor(() => expect(button).toBeEnabled());
  await user.click(button);
}

beforeEach(async () => {
  deps = createDependencies(`chapter-roster-${crypto.randomUUID()}`);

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

describe('Chapter roster integration', () => {
  it('renders an empty chapter list', async () => {
    renderRoster();

    expect(await screen.findByText('No chapters yet')).toBeInTheDocument();
  });

  it('renders persisted chapter details', async () => {
    await seedChapter();

    renderRoster();

    expect(await screen.findByText('Example chapter')).toBeInTheDocument();

    expect(screen.getByText('Position 1')).toBeInTheDocument();
    expect(screen.getByText('planned')).toBeInTheDocument();
    expect(screen.getByText('Example description')).toBeInTheDocument();
    expect(screen.getByText('Example notes')).toBeInTheDocument();
  });

  it('creates chapters through the editor', async () => {
    const { user } = renderRoster();

    await openCreation(user);

    expect(positionInput()).toHaveValue(1);

    await user.type(titleInput(), 'Opening chapter');
    await user.type(screen.getByLabelText('Description'), 'Opening scene');

    await user.click(screen.getByRole('button', { name: 'Create chapter' }));

    expect(await screen.findByText('Chapter created.')).toBeInTheDocument();

    expect(await deps.database.chapters.toArray()).toMatchObject([
      {
        campaignId: campaign.id,
        title: 'Opening chapter',
        position: 1,
        description: 'Opening scene',
        status: 'planned',
        revision: 1,
      },
    ]);
  });

  it('suggests the next available position', async () => {
    await seedChapter('Existing chapter', 5);

    const { user } = renderRoster();

    await openCreation(user);

    expect(positionInput()).toHaveValue(6);
  });

  it('renders chapters in narrative order', async () => {
    await seedChapter('Third chapter', 3);
    await seedChapter('First chapter', 1);
    await seedChapter('Second chapter', 2);

    renderRoster();

    await screen.findByText('First chapter');

    expect(
      screen
        .getAllByText(/^(First|Second|Third) chapter$/)
        .map((element) => element.textContent),
    ).toEqual(['First chapter', 'Second chapter', 'Third chapter']);
  });

  it('edits chapter details and position', async () => {
    const original = await seedChapter();

    const { user } = renderRoster();

    await user.click(
      await screen.findByRole('button', { name: 'Edit chapter' }),
    );

    await user.clear(titleInput());
    await user.type(titleInput(), 'Revised chapter');
    await user.clear(positionInput());
    await user.type(positionInput(), '4');
    await user.clear(screen.getByLabelText('Description'));

    await user.click(screen.getByRole('button', { name: 'Save chapter' }));

    expect(await screen.findByText('Chapter updated.')).toBeInTheDocument();

    expect(await deps.database.chapters.get(original.id)).toMatchObject({
      title: 'Revised chapter',
      position: 4,
      description: '',
      revision: 2,
    });
  });

  it('cancels creation without persisting changes', async () => {
    const { user } = renderRoster();

    await openCreation(user);
    await user.type(titleInput(), 'Unsaved chapter');

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Discard changes' }));

    expect(await screen.findByText('No chapters yet')).toBeInTheDocument();

    expect(await deps.database.chapters.count()).toBe(0);
  });

  it('confirms status changes and permits reversal', async () => {
    const original = await seedChapter();

    const { user } = renderRoster();

    await user.click(await screen.findByText('Change status'));
    await user.click(await screen.findByRole('button', { name: 'Complete' }));

    expect(await deps.database.chapters.get(original.id)).toMatchObject({
      status: 'planned',
    });

    await user.click(
      screen.getByRole('button', { name: 'Confirm status change' }),
    );

    expect(
      await screen.findByText('Example chapter: completed.'),
    ).toBeInTheDocument();

    await user.click(await screen.findByText('Change status'));
    await user.click(screen.getByRole('button', { name: 'Mark planned' }));

    await user.click(
      screen.getByRole('button', { name: 'Confirm status change' }),
    );

    expect(
      await screen.findByText('Example chapter: planned.'),
    ).toBeInTheDocument();

    expect(await deps.database.chapters.get(original.id)).toMatchObject({
      status: 'planned',
      revision: 3,
    });
  });

  it('cancels status changes without modifying records', async () => {
    const original = await seedChapter();

    const { user } = renderRoster();

    await user.click(await screen.findByText('Change status'));
    await user.click(await screen.findByRole('button', { name: 'Skip' }));

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    await screen.findByText('Example chapter');

    expect(await deps.database.chapters.get(original.id)).toEqual(original);
  });

  it('isolates chapters belonging to different campaigns', async () => {
    await seedChapter('First campaign chapter');
    await seedChapter('Other campaign chapter', 1, otherCampaign);

    renderRoster();

    expect(
      await screen.findByText('First campaign chapter'),
    ).toBeInTheDocument();

    expect(
      screen.queryByText('Other campaign chapter'),
    ).not.toBeInTheDocument();
  });

  it('provides read-only access to archived campaign chapters', async () => {
    await seedChapter();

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

    await screen.findByText('Example chapter');

    expect(
      screen.getByText('This campaign is archived. Chapters are read-only.'),
    ).toBeInTheDocument();

    for (const name of [
      'New chapter',
      'Edit chapter',
      'Complete',
      'Skip',
      'Start',
    ]) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
    }
  });

  it('preserves unsaved edits during revision conflicts', async () => {
    const original = await seedChapter();

    const { user } = renderRoster();

    await user.click(
      await screen.findByRole('button', { name: 'Edit chapter' }),
    );

    await user.clear(titleInput());
    await user.type(titleInput(), 'Unsaved local edit');

    const external = await deps.chapterServices.commands.execute.execute(
      {
        type: 'chapter.update',
        payload: {
          campaignId: campaign.id,
          chapterId: original.id,
          expectedRevision: original.revision,
          changes: { title: 'External edit' },
        },
      },
      deps.executionContexts.create(),
    );

    expect(external.ok).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Save chapter' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Chapter revision conflict.',
    );

    expect(titleInput()).toHaveValue('Unsaved local edit');

    expect(await deps.database.chapters.get(original.id)).toMatchObject({
      title: 'External edit',
      revision: 2,
    });
  });

  it('refreshes externally created chapters', async () => {
    const { user } = renderRoster();

    await screen.findByText('No chapters yet');

    await seedChapter();

    await user.click(screen.getByRole('button', { name: 'Refresh chapters' }));

    expect(await screen.findByText('Example chapter')).toBeInTheDocument();
  });

  it('preserves chapter records across roster remounts', async () => {
    await seedChapter();

    const first = renderRoster();

    await screen.findByText('Example chapter');

    first.unmount();

    renderRoster();

    expect(await screen.findByText('Example chapter')).toBeInTheDocument();
  });
});
