import { describe, expect, it } from 'vitest';
import {
  beatExpression,
  chartGuidance,
  corePacing,
  createBeatChart,
  firstMiddleBeat,
  pendingHookFollowUp,
  reviseBeatChart,
  validateBeatChart,
} from '@domain/narrative/beat-charts';
import type {
  BeatChart,
  BeatType,
  BeatSource,
  ChartAction,
  FirstMiddleDecision,
  TableBeat,
} from '@domain/narrative/beat-charts';
import { resolveDice } from '@domain/dice/index';
import { resolveClosedQuestion } from '@domain/oracle/index';
import { resolveTable, selectEntry } from '@domain/tables/index';
import type { Result } from '@domain/shared';
import {
  FixedClock,
  SequentialIdGenerator,
} from '../../../fixtures/application-dependencies';

function ok<T>(r: Result<T>) {
  if (!r.ok) throw Error(r.error.message);
  return r.value;
}
const ids = new SequentialIdGenerator();
const at = new FixedClock().now();
const campaign = ids.generate('campaign');
const owner = { kind: 'draft', id: ids.generate('mission-draft') } as const;
const mission = { kind: 'mission', id: ids.generate('mission') } as const;
const chartId = ids.generate('beat-chart');
const empty = ok(createBeatChart(chartId, null, owner, at));
const hookId = ids.generate('beat');
const altId = ids.generate('beat-alternative');
const secondId = ids.generate('beat-alternative');
const hook = ok(
  reviseBeatChart(
    empty,
    { type: 'append', id: hookId, placement: { type: 'hook', mode: 'guided' } },
    at,
  ),
);
const decision = { method: 'coin', face: 'tails' } as const;
type Edit = Extract<ChartAction, { type: 'beat' }>['edit'];
function edit(c: BeatChart, edit: Edit, id = hookId) {
  return reviseBeatChart(c, { type: 'beat', id, edit }, at);
}
function append(c: BeatChart, type: BeatType, first?: FirstMiddleDecision) {
  return reviseBeatChart(
    c,
    {
      type: 'append',
      id: ids.generate('beat'),
      placement: { mode: 'guided', type, ...(first ? { first } : {}) },
    },
    at,
  );
}
function tableSource(
  role: BeatType,
  value: number,
  origin: 'selected' | 'manual' | 'automatic' = 'manual',
): TableBeat {
  const expression = beatExpression(role);
  const t = {
    id: 'test.' + role,
    category: 'Fixture',
    title: role,
    version: 1,
    source: 'Synthetic',
    expression,
    entries: Array.from({ length: expression.sides }, (_, i) => ({
      id: 'row' + (i + 1),
      min: i + 1,
      max: i + 1,
      text: role + ' ' + (i + 1),
    })),
  };
  const result =
    origin === 'selected'
      ? ok(selectEntry(t, 'row' + value))
      : ok(resolveTable(t, ok(resolveDice(expression, [value], origin))));
  return {
    kind: 'table',
    lookup: {
      role,
      record: {
        kind: 'table',
        schemaVersion: 2,
        id: ids.generate('roll'),
        occurredAt: at,
        campaignId: null,
        result: {
          ...result,
          pack: {
            packId: 'fixture',
            packTitle: 'Synthetic',
            packVersion: 3,
            classification: 'custom',
          },
        },
      },
    },
  };
}
function propose(c: BeatChart, source: BeatSource, id = altId) {
  return ok(edit(c, { type: 'offer', id, source }));
}
const select = { type: 'select', id: altId, expected: null } as const;
const authored = { kind: 'authored', text: 'The bell rings' } as const;
const selected = ok(edit(propose(hook, authored), select));

describe('Solo procedure and Core pacing', () => {
  it.each([
    ['hook', 10],
    ['development', 100],
    ['cliffhanger', 100],
    ['climax', 10],
    ['resolution', 10],
  ] as const)('uses one unmodified die for %s', (type, sides) => {
    expect(beatExpression(type)).toEqual({ count: 1, sides, modifier: 0 });
    const source = tableSource(type, sides, 'automatic');
    const chart = ok(
      reviseBeatChart(
        empty,
        { type: 'append', id: hookId, placement: { mode: 'authored', type } },
        at,
      ),
    );
    expect(propose(chart, source).beats[0]?.alternatives[0]?.source).toEqual(
      source,
    );
  });
  it.each([1, 2, 3, 4, 5, 6])(
    'accepts a d6 reading of %i and preserves its origin',
    (value) => {
      const first = { method: 'd6', value, origin: 'manual' } as const;
      const kind = [1, 3, 5].includes(value) ? 'cliffhanger' : 'development';
      expect(ok(firstMiddleBeat(first))).toBe(kind);
      expect(ok(firstMiddleBeat({ ...first, origin: 'automatic' }))).toBe(kind);
      expect(ok(append(hook, kind, first)).beats[1]?.placement).toEqual({
        mode: 'guided',
        type: kind,
        first,
      });
    },
  );
  it.each([0, 7, 2.5, NaN, Infinity])('rejects %s on a d6', (value) => {
    expect(
      firstMiddleBeat({ method: 'd6', value, origin: 'automatic' }).ok,
    ).toBe(false);
  });
  it('keeps Core advice separate from both coin faces and does not fabricate a roll', () => {
    expect(corePacing('active')).toBe('development');
    expect(corePacing('cerebral')).toBe('cliffhanger');
    expect(ok(firstMiddleBeat({ method: 'coin', face: 'heads' }))).toBe(
      'cliffhanger',
    );
    expect(ok(firstMiddleBeat(decision))).toBe('development');
    expect(
      firstMiddleBeat({
        method: 'coin',
        face: 'edge',
      } as unknown as FirstMiddleDecision).ok,
    ).toBe(false);
    expect(
      ok(append(hook, 'development', decision)).beats[1]?.placement,
    ).toStrictEqual({ mode: 'guided', type: 'development', first: decision });
  });
  it('waits for the player at each position and permits an early deliberate ending', () => {
    expect(chartGuidance(empty).next).toBe('hook');
    expect(chartGuidance(hook).next).toBe('first-middle');
    expect(append(empty, 'climax').ok).toBe(false);
    expect(append(hook, 'development').ok).toBe(false);
    expect(append(hook, 'cliffhanger', decision).ok).toBe(false);
    expect(append(hook, 'resolution').ok).toBe(false);
    expect(append(hook, 'hook').ok).toBe(false);
    const middle = ok(append(hook, 'development', decision));
    expect(append(middle, 'development').ok).toBe(false);
    expect(
      append(middle, 'cliffhanger', { method: 'coin', face: 'heads' }).ok,
    ).toBe(false);
    const end = ok(append(middle, 'climax'));
    expect(chartGuidance(end).next).toBe('resolution');
    expect(append(end, 'development').ok).toBe(false);
    const chart = ok(append(end, 'resolution'));
    expect(chartGuidance(chart)).toMatchObject({ next: null, deviations: [] });
    expect(append(chart, 'resolution').ok).toBe(false);
    expect(
      chart.beats.every(
        (b) =>
          !b.alternatives.length && !b.selectedId && b.status === 'pending',
      ),
    ).toBe(true);
    expect(chart.currentId).toBeNull();
  });
  it('alternates beyond the recommended three cycles without choosing the ending', () => {
    let c = ok(append(hook, 'cliffhanger', { method: 'coin', face: 'heads' }));
    for (let count = 1; count <= 8; count++) {
      const next = count % 2 === 1 ? 'development' : 'cliffhanger';
      expect(chartGuidance(c)).toMatchObject({
        next,
        canChooseClimax: true,
        middleCount: count,
        threeCyclesReached: count >= 6,
        deviations: [],
      });
      c = ok(append(c, next));
    }
    expect(c.beats).toHaveLength(10);
  });
  it('preserves authored departures and reports them after reordering', () => {
    const c = ok(append(hook, 'development', decision));
    const id = ids.generate('beat');
    const repeat = ok(
      reviseBeatChart(
        c,
        {
          type: 'append',
          id,
          placement: { mode: 'authored', type: 'development' },
        },
        at,
      ),
    );
    expect(chartGuidance(repeat).deviations).toEqual([id]);
    const moved = ok(
      reviseBeatChart(repeat, { type: 'move', id, index: 0 }, at),
    );
    expect(chartGuidance(moved).deviations).toEqual([id, hookId]);
    expect(moved.beats[2]).toEqual(c.beats[1]);
    expect(repeat.beats[0]?.id).toBe(hookId);
  });
});

describe('Hook follow-ups and immutable sources', () => {
  it.each([
    [8, 'cliffhanger'],
    [9, 'development'],
  ] as const)('routes Hook %i into the same position', (value, target) => {
    const source = tableSource('hook', value, 'selected');
    const pending = propose(hook, source);
    const alt = pending.beats[0]?.alternatives[0];
    if (!alt) throw Error('Missing alternative');
    expect(pendingHookFollowUp(alt)).toBe(target);
    expect(edit(pending, select).ok).toBe(false);
    expect(
      edit(pending, {
        type: 'follow-hook',
        id: altId,
        source: tableSource('climax', 1),
      }).ok,
    ).toBe(false);
    const followUp = tableSource(target, 100);
    const resolved = ok(
      edit(pending, { type: 'follow-hook', id: altId, source: followUp }),
    );
    expect(
      edit(resolved, { type: 'follow-hook', id: altId, source: authored }).ok,
    ).toBe(false);
    const c = ok(edit(resolved, select));
    expect(c.beats).toHaveLength(1);
    expect(c.beats[0]?.alternatives[0]).toMatchObject({
      source,
      followUp,
      text: target + ' 100',
    });
    expect(source.lookup.record.result.roll).toBeNull();
    expect(chartGuidance(c).next).toBe('first-middle');
  });
  it('accepts a player interpretation of a rolled redirect and refuses a follow-up on other Hooks', () => {
    const c = propose(hook, tableSource('hook', 9, 'automatic'));
    const follow = {
      type: 'follow-hook',
      id: altId,
      source: authored,
    } as const;
    expect(
      ok(edit(ok(edit(c, follow)), select)).beats[0]?.alternatives[0],
    ).toMatchObject({ text: authored.text, followUp: authored });
    expect(edit(propose(hook, tableSource('hook', 10)), follow).ok).toBe(false);
  });
  it('keeps Oracle interpretation and generated evidence detached from later edits', () => {
    const result = ok(
      resolveClosedQuestion(
        { question: 'Is someone watching?', probability: 'likely' },
        55,
        'manual',
      ),
    );
    const record = {
      kind: 'closed',
      id: ids.generate('roll'),
      campaignId: null,
      occurredAt: at,
      schemaVersion: 2,
      result,
      interpretation: 'A neighbor',
    } as const;
    const c = propose(hook, {
      kind: 'inspired',
      text: 'A watcher',
      evidence: [record],
    });
    const edited = ok(
      edit(c, {
        type: 'edit',
        id: altId,
        expected: 'A watcher',
        text: 'A silent watcher',
      }),
    );
    Object.assign(result, { roll: 1 });
    expect(edited.beats[0]?.alternatives[0]).toMatchObject({
      text: 'A silent watcher',
      source: {
        text: 'A watcher',
        evidence: [{ interpretation: 'A neighbor', result: { roll: 55 } }],
      },
    });
    expect(
      edit(edited, {
        type: 'edit',
        id: altId,
        expected: 'A watcher',
        text: 'Stale',
      }).ok,
    ).toBe(false);
  });
  it('refuses incompatible roles, dice, scope and damaged snapshots', () => {
    const wrong = tableSource('development', 1);
    const source = tableSource('hook', 1);
    for (const bad of [
      wrong,
      { ...wrong, lookup: { ...wrong.lookup, role: 'hook' } },
      {
        ...source,
        lookup: {
          ...source.lookup,
          record: { ...source.lookup.record, campaignId: campaign },
        },
      },
      {
        ...source,
        lookup: {
          ...source.lookup,
          record: { ...source.lookup.record, schemaVersion: 1 },
        },
      },
    ] as const) {
      expect(edit(hook, { type: 'offer', id: altId, source: bad }).ok).toBe(
        false,
      );
    }
    const damaged = tableSource('hook', 3);
    Object.assign(damaged.lookup.record.result.roll ?? {}, { total: 4 });
    expect(edit(hook, { type: 'offer', id: altId, source: damaged }).ok).toBe(
      false,
    );
  });
});

describe('Player-controlled chart operations', () => {
  it('never selects a generated alternative implicitly or discards earlier outcomes', () => {
    const second = tableSource('hook', 4);
    const c = propose(selected, second, secondId);
    expect(c.beats[0]?.selectedId).toBe(altId);
    const finished = ok(
      edit(c, { type: 'complete', outcome: 'Reached the roof' }),
    );
    const change = { type: 'select', id: secondId, expected: altId } as const;
    expect(edit(finished, change).ok).toBe(false);
    const reopened = ok(edit(finished, { type: 'reopen' }));
    expect(edit(reopened, { ...change, expected: null }).ok).toBe(false);
    const changed = ok(edit(reopened, change));
    expect(changed.beats[0]?.alternatives.map((a) => a.outcome)).toEqual([
      'Reached the roof',
      '',
    ]);
    expect(changed.beats[0]?.selectedId).toBe(secondId);
    expect(changed.beats[0]?.alternatives[1]?.source).toEqual(second);
    expect(
      edit(changed, {
        type: 'select',
        id: ids.generate('beat-alternative'),
        expected: secondId,
      }).ok,
    ).toBe(false);
  });
  it('keeps completion, scenes and the current position independent', () => {
    const sceneIds = [ids.generate('scene')];
    const c = ok(createBeatChart(chartId, campaign, mission, at));
    const planned = ok(
      reviseBeatChart(
        c,
        {
          type: 'append',
          id: hookId,
          placement: { mode: 'guided', type: 'hook' },
        },
        at,
      ),
    );
    const active = ok(
      reviseBeatChart(planned, { type: 'current', id: hookId }, at),
    );
    const linked = ok(edit(active, { type: 'scenes', sceneIds }));
    const noted = ok(edit(linked, { type: 'notes', notes: 'Loose thread' }));
    const done = ok(
      edit(ok(edit(propose(noted, authored), select)), { type: 'complete' }),
    );
    expect(done).toMatchObject({
      owner: mission,
      currentId: hookId,
      beats: [{ status: 'completed', notes: 'Loose thread', sceneIds }],
    });
    expect(done.beats).toHaveLength(1);
    expect(active.beats[0]?.sceneIds).toEqual([]);
    expect(edit(hook, { type: 'scenes', sceneIds }).ok).toBe(false);
    expect(
      edit(linked, { type: 'scenes', sceneIds: [...sceneIds, ...sceneIds] }).ok,
    ).toBe(false);
    expect(
      edit(linked, { type: 'offer', id: altId, source: tableSource('hook', 1) })
        .ok,
    ).toBe(false);
  });
  it('skips and reopens an undiscovered Beat without generating content', () => {
    expect(edit(hook, { type: 'complete' }).ok).toBe(false);
    const skipped = ok(edit(hook, { type: 'skip' }));
    expect(edit(skipped, { type: 'complete' }).ok).toBe(false);
    const reopened = ok(edit(skipped, { type: 'reopen' }));
    expect(reopened.beats).toEqual(hook.beats);
    expect(reopened.revision).toBe(hook.revision + 2);
    expect(edit(reopened, { type: 'reopen' }).ok).toBe(false);
  });
  it('validates identity, versions, ownership, revisions and position boundaries', () => {
    expect(createBeatChart(chartId, null, mission, at).ok).toBe(false);
    expect(
      reviseBeatChart(hook, { type: 'current', id: ids.generate('beat') }, at)
        .ok,
    ).toBe(false);
    for (const index of [-1, 1, 0.1])
      expect(
        reviseBeatChart(hook, { type: 'move', id: hookId, index }, at).ok,
      ).toBe(false);
    expect(
      reviseBeatChart(
        hook,
        {
          type: 'append',
          id: hookId,
          placement: { mode: 'authored', type: 'hook' },
        },
        at,
      ).ok,
    ).toBe(false);
    expect(
      edit(selected, { type: 'offer', id: altId, source: authored }).ok,
    ).toBe(false);
    expect(
      edit(hook, {
        type: 'offer',
        id: altId,
        source: { kind: 'authored', text: ' ' },
      }).ok,
    ).toBe(false);
    expect(
      edit({ ...hook, revision: Number.MAX_SAFE_INTEGER }, { type: 'skip' }).ok,
    ).toBe(false);
    expect(
      reviseBeatChart(
        hook,
        { type: 'current', id: null },
        new FixedClock('2025-01-01T00:00:00.000Z').now(),
      ).ok,
    ).toBe(false);
    for (const level of ['chart', 'beat', 'alternative']) {
      const copy = structuredClone(selected);
      const value =
        level === 'chart'
          ? copy
          : level === 'beat'
            ? copy.beats[0]
            : copy.beats[0]?.alternatives[0];
      Object.assign(value ?? {}, { schemaVersion: 2 });
      expect(validateBeatChart(copy).ok).toBe(false);
    }
  });
});

it('counts six authored developments as positions, not three alternating cycles', () => {
  let chart = hook;
  for (let i = 0; i < 6; i++) {
    chart = ok(
      reviseBeatChart(
        chart,
        {
          type: 'append',
          id: ids.generate('beat'),
          placement: { mode: 'authored', type: 'development' },
        },
        at,
      ),
    );
  }
  const advice = chartGuidance(chart);
  expect(advice.middleCount).toBe(6);
  expect(advice.threeCyclesReached).toBe(false);
  expect(advice.deviations).toHaveLength(5);
});
it('keeps a direct choice distinct from a rolled one after editing and reordering', () => {
  const choice = tableSource('hook', 1, 'selected');
  const c = ok(edit(propose(hook, choice), select));
  const edited = ok(
    edit(c, {
      type: 'edit',
      id: altId,
      expected: 'hook 1',
      text: 'An original opening',
    }),
  );
  const end = ok(append(edited, 'climax'));
  const changed = ok(
    reviseBeatChart(end, { type: 'move', id: hookId, index: 1 }, at),
  );
  expect(changed.beats[1]).toMatchObject({
    id: hookId,
    selectedId: altId,
    alternatives: [{ text: 'An original opening', source: choice }],
  });
  expect(choice.lookup.record.result.roll).toBeNull();
  expect(c.beats[0]?.alternatives[0]?.text).toBe('hook 1');
  expect(chartGuidance(changed).deviations).toHaveLength(2);
});
