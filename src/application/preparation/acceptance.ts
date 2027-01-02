import {
  createEntityMetadata,
  reviseEntityMetadata,
  isValidEntityId,
} from '@domain/shared';
import { snapshot } from '@domain/narrative/snapshot';
import { canonical } from '@domain/tables/snapshots';
import { MissionCommandHandler } from '../campaign/missions/mission-command.handler';
import { ObjectiveCommandHandler } from '../campaign/objectives/objective-command.handler';
import type { ExecutionContext } from '../shared/execution-context';
import { withCampaignContext } from '../shared/execution-context';
import type { TransactionPort } from '../ports/transaction.port';
import type {
  Acceptance,
  PreparationDependencies,
  MissionPreparation,
  Receipt,
} from './contracts';
import {
  atomic,
  chartRow,
  checkScope,
  domain,
  draftRow,
  expectRevision,
  fail,
  read,
} from './operations';
import { checkChapter, checkStamp, supplement } from './drafts';
import { transferChart } from './charts';

function lastPosition(rows: readonly { position: number }[]) {
  return rows.reduce((n, row) => Math.max(n, row.position), 0);
}

// The existing handlers join this outer transaction. No inner commit may
// escape if a later objective, chart, receipt or event write fails.
export function acceptMission(
  d: PreparationDependencies,
  input: Acceptance,
  execution: ExecutionContext,
) {
  const context = snapshot(execution);
  const request: Acceptance = snapshot({
    id: input.id,
    revision: input.revision,
    campaignId: input.campaignId,
    chart: input.chart
      ? { id: input.chart.id, revision: input.chart.revision }
      : input.chart,
    objectives: input.objectives,
  });
  return atomic(d, async () => {
    const { campaignId, id, revision, objectives } = request;
    if (!isValidEntityId(campaignId) || !isValidEntityId(context.operationId))
      fail('A campaign and operation ID are required.');
    const row = await draftRow(d, campaignId, id);
    if (row.receipt) {
      if (
        row.receipt.operationId === context.operationId &&
        canonical(row.receipt.request) === canonical(request)
      )
        return row.receipt;
      fail('This draft was already accepted.', 'CONFLICT');
    }
    await checkScope(d, campaignId);
    const { draft } = row;
    expectRevision(draft.revision, revision);
    const { target, details, origin } = draft;
    const {
      title,
      summary,
      chapterId,
      category,
      notes,
      employer,
      missionType,
      focus,
      specifics,
      complications,
      twist,
      rewardTerms,
      difficulty,
      ebPerPerson,
      references,
    } = details;
    if (!category || !title.trim())
      fail('Choose a title and category before acceptance.');
    if (!Array.isArray(objectives)) fail('Choose objectives explicitly.');
    const confirmed = details.objectives.filter((o) =>
      objectives.includes(o.id),
    );
    if (confirmed.length !== objectives.length)
      fail('Review the proposed objectives.');
    await checkChapter(d, draft);
    const chart = await chartRow(d, campaignId, { kind: 'draft', id });
    checkStamp(chart, request.chart);
    const old = target
      ? await supplement(d, campaignId, target.missionId)
      : null;
    if ((old?.revision ?? null) !== row.preparationRevision)
      fail('Mission preparation changed.', 'CONFLICT');
    const transaction: TransactionPort = { run: (work) => work() };
    const handlers = { ...d, transaction };
    const missions = new MissionCommandHandler(handlers);
    const fields = { title, description: summary, category, origin, notes };
    const mission = read(
      await missions.execute(
        target
          ? {
              type: 'mission.update',
              payload: {
                campaignId,
                missionId: target.missionId,
                expectedRevision: target.baseRevision,
                changes: { ...fields, chapterId },
              },
            }
          : {
              type: 'mission.create',
              payload: {
                campaignId,
                input: {
                  ...fields,
                  ...(chapterId ? { chapterId } : {}),
                  position:
                    lastPosition(
                      read(await d.missions.listByCampaign(campaignId)),
                    ) + 1,
                },
              },
            },
        context,
      ),
    );
    const missionId = mission.id;
    if (confirmed.length) {
      const handler = new ObjectiveCommandHandler(handlers);
      let position = lastPosition(
        read(await d.objectives.listByCampaign(campaignId)).filter(
          (o) => o.missionId === missionId,
        ),
      );
      for (const o of confirmed) {
        read(
          await handler.execute(
            {
              type: 'objective.create',
              payload: {
                campaignId,
                input: {
                  missionId,
                  position: ++position,
                  title: o.title,
                  description: o.description,
                  required: o.required,
                },
              },
            },
            context,
          ),
        );
      }
    }
    const at = d.clock.now();
    const meta = domain(
      old
        ? reviseEntityMetadata(old, at)
        : createEntityMetadata(d.ids.generate('mission-preparation'), at),
    );
    const prep: MissionPreparation = {
      ...meta,
      schemaVersion: 1,
      campaignId,
      missionId,
      details: {
        employer,
        missionType,
        focus,
        specifics,
        complications,
        twist,
        rewardTerms,
        difficulty,
        ebPerPerson,
        references,
      },
      suggestions: draft.suggestions,
    };
    read(
      await d.preparationStore.savePreparation(prep, row.preparationRevision),
    );
    if (chart)
      await transferChart(
        d,
        chart,
        campaignId,
        { kind: 'mission', id: missionId },
        context,
      );
    const receipt: Receipt = {
      operationId: context.operationId,
      request,
      missionId,
    };
    read(
      await d.preparationStore.saveDraft(
        {
          ...row,
          draft: { ...draft, ...domain(reviseEntityMetadata(draft, at)) },
          receipt,
        },
        revision,
      ),
    );
    const event = read(
      d.eventFactory.create(
        'mission-preparation.accepted',
        { draftId: id, missionId, revision: prep.revision },
        withCampaignContext(context, campaignId),
      ),
    );
    read(await d.campaignEvents.append(event));
    return receipt;
  });
}
