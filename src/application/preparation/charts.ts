import { snapshot } from '@domain/narrative/snapshot';
import type { Scene } from '@domain/narrative/scenes';
import {
  createBeatChart,
  firstMiddleBeat,
  pendingHookFollowUp,
  reviseBeatChart,
  validateBeatChart,
} from '@domain/narrative/beat-charts';
import type {
  AlternativeId,
  BeatChart,
  BeatId,
  BeatType,
  ChartAction,
  ChartOwner,
  TableBeat,
  AuthoredBeat,
} from '@domain/narrative/beat-charts';
import { reviseEntityMetadata } from '@domain/shared';
import type { CampaignId } from '@domain/shared';
import type { RollId } from '../gameplay/roll-history';
import { withCampaignContext } from '../shared/execution-context';
import type { ExecutionContext } from '../shared/execution-context';
import type { ChartStamp, Scope, PreparationDependencies } from './contracts';
import {
  atomic,
  attempt,
  chartRow,
  checkScope,
  domain,
  draftRow,
  evidence,
  expectRevision,
  fail,
  read,
} from './operations';
import { matchesBeat } from './content';

export interface ChartKey extends ChartStamp {
  campaignId: Scope;
  owner: ChartOwner;
}
type Edit = Extract<ChartAction, { type: 'beat' }>['edit'];
export type ChartCommand =
  | Exclude<ChartAction, { type: 'beat' }>
  | {
      type: 'beat';
      id: BeatId;
      edit:
        | Exclude<Edit, { type: 'offer' | 'follow-hook' }>
        | {
            type: 'offer' | 'follow-hook';
            id: AlternativeId;
            source: AuthoredBeat;
          };
    }
  | {
      type: 'lookup' | 'hook-follow';
      id: BeatId;
      alternative: AlternativeId;
      rollId: RollId;
    }
  | {
      type: 'inspiration';
      id: BeatId;
      alternative: AlternativeId;
      text: string;
      rollIds: readonly RollId[];
    }
  | { type: 'first-middle'; id: BeatId; rollId: RollId };

async function checkOwner(
  d: PreparationDependencies,
  scope: Scope,
  owner: ChartOwner,
  write: boolean,
) {
  await checkScope(d, scope, write);
  if (owner.kind === 'draft') {
    const row = await draftRow(d, scope, owner.id);
    if (write && row.receipt)
      fail('This draft has already been accepted.', 'CONFLICT');
  } else {
    if (!scope || owner.kind !== 'mission') fail('Invalid mission owner.');
    const mission = read(await d.missions.getById(scope, owner.id));
    if (mission.id !== owner.id || mission.campaignId !== scope)
      fail('Mission belongs to another campaign.');
  }
}
async function checkScenes(d: PreparationDependencies, chart: BeatChart) {
  if (chart.campaignId)
    for (const id of new Set(chart.beats.flatMap((b) => b.sceneIds))) {
      const scene: Scene = read(await d.scenes.getById(chart.campaignId, id));
      if (scene.campaignId !== chart.campaignId || scene.id !== id)
        fail('Scene belongs to another campaign.');
    }
}
export async function saveChart(
  d: PreparationDependencies,
  c: BeatChart,
  expected: number | null,
  context: ExecutionContext,
) {
  domain(validateBeatChart(c));
  await checkScenes(d, c);
  read(await d.preparationStore.saveChart(c, expected));
  if (c.owner.kind === 'mission' && c.campaignId) {
    const event = read(
      d.eventFactory.create(
        'beat-chart.saved',
        { chartId: c.id, missionId: c.owner.id, revision: c.revision },
        withCampaignContext(context, c.campaignId),
      ),
    );
    read(await d.campaignEvents.append(event));
  }
  return c;
}
export async function transferChart(
  d: PreparationDependencies,
  chart: BeatChart,
  campaignId: CampaignId,
  owner: ChartOwner,
  context: ExecutionContext,
) {
  if (await chartRow(d, campaignId, owner))
    fail(
      'Mission already has a chart. Resolve this conflict before accepting.',
      'CONFLICT',
    );
  const meta = domain(reviseEntityMetadata(chart, d.clock.now()));
  return saveChart(
    d,
    { ...chart, ...meta, owner, campaignId },
    chart.revision,
    context,
  );
}

async function toAction(
  d: PreparationDependencies,
  c: BeatChart,
  cmd: ChartCommand,
): Promise<ChartAction> {
  switch (cmd.type) {
    case 'append':
      if (
        cmd.placement.mode === 'guided' &&
        cmd.placement.first?.method === 'd6'
      )
        fail('Choose a saved d6 reading for the first middle Beat.');
      return cmd;
    case 'current':
    case 'move':
      return cmd;
    case 'beat':
      if (
        (cmd.edit.type === 'offer' || cmd.edit.type === 'follow-hook') &&
        cmd.edit.source.kind !== 'authored'
      )
        fail('Select saved evidence for generated content.');
      return cmd as ChartAction;
    case 'first-middle': {
      const record = read(await d.gameplay.list(c.campaignId)).find(
        (r) => r.id === cmd.rollId && r.campaignId === c.campaignId,
      );
      if (
        record?.kind !== 'dice' ||
        record.result.expression.count !== 1 ||
        record.result.expression.sides !== 6 ||
        record.result.expression.modifier !== 0
      )
        fail('Select an unmodified 1d6 in this scope.');
      const first = {
        method: 'd6' as const,
        value: record.result.total,
        origin: record.result.origin,
      };
      return {
        type: 'append',
        id: cmd.id,
        placement: {
          mode: 'guided',
          type: domain(firstMiddleBeat(first)),
          first,
        },
      };
    }
    case 'inspiration':
      return {
        type: 'beat',
        id: cmd.id,
        edit: {
          type: 'offer',
          id: cmd.alternative,
          source: {
            kind: 'inspired',
            text: cmd.text,
            evidence: await evidence(d, c.campaignId, cmd.rollIds),
          },
        },
      };
    case 'lookup':
    case 'hook-follow': {
      const position = c.beats.find((b) => b.id === cmd.id);
      if (!position) fail('Unknown Beat.');
      const previous = position.alternatives.find(
        (a) => a.id === cmd.alternative,
      );
      const role: BeatType | null =
        cmd.type === 'lookup'
          ? position.placement.type
          : previous
            ? pendingHookFollowUp(previous)
            : null;
      if (!role) fail('No pending Hook redirect.');
      const [record] = await evidence(d, c.campaignId, [cmd.rollId]);
      if (
        !record ||
        record.kind !== 'table' ||
        !matchesBeat(role, record.result)
      )
        fail(
          'Expected a verified ' +
            role +
            ' lookup. Other results can be used as inspiration.',
        );
      const source: TableBeat = { kind: 'table', lookup: { role, record } };
      return {
        type: 'beat',
        id: cmd.id,
        edit:
          cmd.type === 'lookup'
            ? { type: 'offer', id: cmd.alternative, source }
            : { type: 'follow-hook', id: cmd.alternative, source },
      };
    }
  }
}

export class ChartService {
  constructor(private readonly d: PreparationDependencies) {}
  get(scope: Scope, input: ChartOwner) {
    const owner = snapshot(input);
    return attempt(async () => {
      await checkOwner(this.d, scope, owner, false);
      return chartRow(this.d, scope, owner);
    });
  }
  create(scope: Scope, input: ChartOwner, context: ExecutionContext) {
    const owner = snapshot(input);
    const d = this.d;
    return atomic(d, async () => {
      await checkOwner(d, scope, owner, true);
      if (await chartRow(d, scope, owner))
        fail('Owner already has a chart.', 'CONFLICT');
      const chart = domain(
        createBeatChart(
          d.ids.generate('beat-chart'),
          scope,
          owner,
          d.clock.now(),
        ),
      );
      return saveChart(d, chart, null, context);
    });
  }
  change(
    input: ChartKey,
    actionInput: ChartCommand,
    context: ExecutionContext,
  ) {
    const { id, revision, campaignId, owner } = input;
    const key = snapshot({ id, revision, campaignId, owner });
    const command = snapshot(actionInput);
    const d = this.d;
    return atomic(d, async () => {
      await checkOwner(d, key.campaignId, key.owner, true);
      const c = await chartRow(d, key.campaignId, key.owner);
      if (!c || key.id !== c.id) fail('Chart unavailable.', 'NOT_FOUND');
      expectRevision(c.revision, key.revision);
      const action = await toAction(d, c, command);
      const next = domain(reviseBeatChart(c, action, d.clock.now()));
      return saveChart(d, next, c.revision, context);
    });
  }
}
