import { describe, it, expect } from 'vitest';
import {
  createMissionDraft,
  editMissionDraft,
  offerSuggestion,
  reviewSuggestion,
  suggestedEbPerPerson,
  validateMissionDraft,
  suggestionFields,
} from '@domain/narrative/mission-builder';
import type {
  SuggestionInput,
  DraftDetails,
  GenerationEvidence,
} from '@domain/narrative/mission-builder';
import { createMission } from '@domain/narrative/missions';
import { resolveClosedQuestion } from '@domain/oracle/index';
import type { TableDefinition } from '@domain/tables/index';
import { selectEntry, resolveTable } from '@domain/tables/index';
import { resolveDice } from '@domain/dice/index';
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
const draftId = ids.generate('mission-draft');
const sid = ids.generate('mission-suggestion');
const blank = ok(createMissionDraft(draftId, null, at));
const objective = {
  id: ids.generate('proposed-objective'),
  title: 'Meet the courier',
  description: 'On the pier',
  required: false,
};
const place = {
  id: ids.generate('local-reference'),
  kind: 'location' as const,
  name: 'Pier',
  notes: 'North',
};
const expression = { count: 1, sides: 6 as const, modifier: 0 };
const pack = {
  packId: 'fixture',
  packTitle: 'Fixture',
  packVersion: 3,
  classification: 'custom' as const,
};
const table: TableDefinition = {
  id: 'jobs',
  version: 2,
  title: 'Jobs',
  category: 'Test',
  source: 'Synthetic fixture',
  expression,
  entries: [{ id: 'one', min: 1, max: 6, text: 'Courier' }],
};
const roll = ok(resolveDice(expression, [5], 'manual'));
const rolled = ok(resolveTable(table, roll));
const chosen = ok(selectEntry(table, 'one'));
const base = {
  id: ids.generate('roll'),
  schemaVersion: 2 as const,
  campaignId: null,
  occurredAt: at,
};
const evidence: GenerationEvidence = {
  ...base,
  kind: 'table',
  result: { ...chosen, pack },
};
const offer: SuggestionInput = {
  id: sid,
  field: 'employer',
  original: 'Courier',
  evidence: [evidence],
};
const pending = ok(offerSuggestion(blank, offer, at));
const use = { type: 'use' } as const;

describe('Mission preparation', () => {
  it('starts empty and needs neither a campaign nor a roll', () => {
    expect(blank).toMatchObject({
      campaignId: null,
      revision: 1,
      origin: 'authored',
      target: null,
      suggestions: [],
      details: { title: '', category: null, twist: '', ebPerPerson: null },
    });
    expect(validateMissionDraft(blank).ok).toBe(true);
  });
  it('authors every component, including ordered proposals and local references, without generation', () => {
    const references = [
      place,
      { ...place, id: ids.generate('local-reference'), kind: 'npc' as const },
      {
        ...place,
        id: ids.generate('local-reference'),
        kind: 'faction' as const,
      },
    ];
    const details: DraftDetails = {
      title: 'The dispatch',
      category: 'gig',
      chapterId: null,
      summary: 'Find a witness',
      employer: 'A neighbor',
      missionType: 'Escort',
      focus: 'The courier',
      specifics: 'At dawn',
      complications: 'Flooding',
      twist: 'A double',
      notes: 'Lead for later',
      difficulty: 'easy',
      ebPerPerson: 650,
      rewardTerms: 'And a favor',
      objectives: [objective],
      references,
    };
    const draft = ok(editMissionDraft(blank, details, at));
    expect(draft.details).toEqual(details);
    references.reverse();
    expect(draft.details.references[0]).toEqual(place);
    const changed = ok(
      editMissionDraft(
        draft,
        { twist: '', difficulty: 'dangerous', objectives: [], references: [] },
        at,
      ),
    );
    expect(changed).toMatchObject({
      origin: 'authored',
      revision: 3,
      suggestions: [],
      details: {
        ebPerPerson: 650,
        rewardTerms: 'And a favor',
        twist: '',
        objectives: [],
        references: [],
      },
    });
    expect(draft.details.objectives).toEqual([objective]);
    expect(blank.details.title).toBe('');
  });
  it.each([
    ['easy', 500],
    ['typical', 1000],
    ['dangerous', 2000],
  ] as const)('uses Core per-person guidance for %s', (level, amount) => {
    expect(ok(suggestedEbPerPerson(level))).toBe(amount);
    expect(
      ok(
        editMissionDraft(
          blank,
          { difficulty: level, rewardTerms: 'A safe route' },
          at,
        ),
      ).details.ebPerPerson,
    ).toBeNull();
  });
  it('accepts a zero payment and preserves custom terms', () => {
    expect(
      ok(
        editMissionDraft(
          blank,
          { ebPerPerson: 0, rewardTerms: 'Information' },
          at,
        ),
      ).details.rewardTerms,
    ).toBe('Information');
    expect(suggestedEbPerPerson('unknown' as 'easy').ok).toBe(false);
  });
  it('binds only to a matching existing mission and never revises it', () => {
    const mission = ok(
      createMission(
        ids.generate('mission'),
        campaign,
        {
          title: 'Original',
          description: 'Known',
          notes: 'Notes',
          category: 'side',
          origin: 'authored',
          position: 1,
        },
        at,
      ),
    );
    const before = structuredClone(mission);
    expect(createMissionDraft(draftId, null, at, mission).ok).toBe(false);
    expect(
      createMissionDraft(draftId, ids.generate('campaign'), at, mission).ok,
    ).toBe(false);
    const draft = ok(createMissionDraft(draftId, campaign, at, mission));
    expect(draft).toMatchObject({
      target: { missionId: mission.id, baseRevision: 1 },
      details: { summary: 'Known', title: 'Original', notes: 'Notes' },
    });
    expect(validateMissionDraft({ ...draft, campaignId: null }).ok).toBe(false);
    expect(
      validateMissionDraft({
        ...draft,
        target: { missionId: mission.id, baseRevision: 0 },
      }).ok,
    ).toBe(false);
    expect(
      ok(
        editMissionDraft(
          draft,
          { title: 'Replacement', objectives: [objective] },
          at,
        ),
      ).details.title,
    ).toBe('Replacement');
    expect(mission).toEqual(before);
  });
  it.each([
    { ebPerPerson: -1 },
    { ebPerPerson: 0.1 },
    { ebPerPerson: Number.NaN },
    { ebPerPerson: Number.MAX_SAFE_INTEGER + 1 },
    { title: 'x'.repeat(121) },
    { notes: 'x'.repeat(50001) },
    { chapterId: ids.generate('chapter') },
    { objectives: [objective, objective] },
    { objectives: [{ ...objective, title: ' ' }] },
    { references: [place, place] },
    { references: [{ ...place, name: '' }] },
    { difficulty: 'extreme' },
    { category: 'bad' },
    { campaignId: campaign },
  ])('rejects invalid details %#', (changes) => {
    expect(
      editMissionDraft(blank, changes as Partial<DraftDetails>, at).ok,
    ).toBe(false);
  });
  it('preserves exact field limits, revision bounds and monotonic time', () => {
    expect(
      editMissionDraft(
        blank,
        { title: 'x'.repeat(120), notes: 'x'.repeat(50000) },
        at,
      ).ok,
    ).toBe(true);
    expect(
      editMissionDraft(
        blank,
        { notes: 'edit' },
        new FixedClock('2025-01-01T00:00:00.000Z').now(),
      ).ok,
    ).toBe(false);
    expect(
      editMissionDraft(
        { ...blank, revision: Number.MAX_SAFE_INTEGER },
        { notes: 'edit' },
        at,
      ).ok,
    ).toBe(false);
    expect(validateMissionDraft({ ...blank, schemaVersion: 2 as 1 }).ok).toBe(
      false,
    );
  });
});

describe('Explicit suggestion use', () => {
  it.each(suggestionFields)(
    'can start with %s and replace it independently',
    (field) => {
      const proposed = ok(offerSuggestion(blank, { ...offer, field }, at));
      expect(proposed.details).toEqual(blank.details);
      const generated = ok(reviewSuggestion(proposed, sid, use, at));
      expect(generated.origin).toBe('generated');
      expect(generated.details[field]).toBe('Courier');
      const modified = ok(
        editMissionDraft(generated, { [field]: 'Manual' }, at),
      );
      expect(modified.origin).toBe('mixed');
      expect(modified.suggestions[0]).toMatchObject({
        ...offer,
        field,
        text: 'Courier',
        decision: 'used',
      });
      expect(reviewSuggestion(modified, sid, { type: 'reject' }, at).ok).toBe(
        false,
      );
    },
  );
  it('requires confirmation matching the latest authored text, even after modifying a suggestion', () => {
    const draft = ok(
      editMissionDraft(
        pending,
        { employer: 'Written', notes: 'Leave intact' },
        at,
      ),
    );
    const modified = ok(
      reviewSuggestion(
        draft,
        sid,
        { type: 'modify', text: 'A masked courier' },
        at,
      ),
    );
    expect(modified.details).toEqual(draft.details);
    expect(reviewSuggestion(modified, sid, use, at)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });
    const confirm = { ...use, replaceExpected: 'Written' };
    const newer = ok(editMissionDraft(modified, { employer: 'Changed' }, at));
    expect(reviewSuggestion(newer, sid, confirm, at).ok).toBe(false);
    const applied = ok(reviewSuggestion(modified, sid, confirm, at));
    expect(applied).toMatchObject({
      origin: 'mixed',
      details: { employer: 'A masked courier', notes: 'Leave intact' },
      suggestions: [{ ...offer, text: 'A masked courier', decision: 'used' }],
    });
  });
  it('rejects without filling fields and preserves earlier attempts on a new offer', () => {
    const rejected = ok(reviewSuggestion(pending, sid, { type: 'reject' }, at));
    expect(rejected.details).toEqual(blank.details);
    expect(reviewSuggestion(rejected, sid, use, at).ok).toBe(false);
    expect(offerSuggestion(rejected, offer, at).ok).toBe(false);
    const next = ok(
      offerSuggestion(
        rejected,
        {
          ...offer,
          id: ids.generate('mission-suggestion'),
          evidence: [{ ...evidence, id: ids.generate('roll') }],
        },
        at,
      ),
    );
    expect(next.suggestions.map((s) => s.decision)).toEqual([
      'rejected',
      'pending',
    ]);
  });
  it('rejects missing, foreign or inconsistent source evidence', () => {
    for (const records of [
      [],
      [evidence, evidence],
      [{ ...evidence, campaignId: campaign }],
      [
        {
          ...evidence,
          result: { ...chosen, pack: { ...pack, packVersion: 0 } },
        },
      ],
      [{ ...evidence, result: { ...chosen, pack, roll } }],
      [
        {
          ...evidence,
          result: { ...rolled, pack, roll: { ...roll, total: 2 } },
        },
      ],
    ]) {
      expect(
        offerSuggestion(blank, { ...offer, evidence: records }, at).ok,
      ).toBe(false);
    }
    expect(
      reviewSuggestion(pending, sid, { type: 'modify', text: ' ' }, at).ok,
    ).toBe(false);
  });
  it('retains nested manual and selected results, ordered Oracle attempts and separate interpretations', () => {
    const linked = ok(
      resolveTable(
        {
          ...table,
          id: 'outer',
          entries: [
            {
              id: 'link',
              min: 1,
              max: 6,
              text: 'Follow',
              link: { mode: 'optional', tableId: 'jobs', version: 2 },
            },
          ],
        },
        roll,
      ),
    );
    const attempt = { ...linked, pack: { ...pack }, steps: [chosen] };
    const open: GenerationEvidence = {
      ...base,
      kind: 'open',
      interpretation: 'Player note',
      suggestion: 'Edited separately',
      disposition: 'Passed',
      result: {
        question: 'Who?',
        interpretation: 'First thought',
        prompts: [
          {
            packId: pack.packId,
            classification: pack.classification,
            attempts: [attempt, { ...linked, pack, skipped: true }],
          },
        ],
      },
    };
    const closed: GenerationEvidence = {
      ...base,
      id: ids.generate('roll'),
      kind: 'closed',
      result: ok(
        resolveClosedQuestion(
          { question: 'Is it urgent?', probability: 'likely' },
          64,
          'automatic',
        ),
      ),
    };
    const evidence = [open, closed];
    const original = structuredClone(evidence);
    const draft = ok(offerSuggestion(blank, { ...offer, evidence }, at));
    attempt.pack.packVersion = 99;
    attempt.steps.length = 0;
    evidence.reverse();
    const used = ok(reviewSuggestion(draft, sid, use, at));
    expect(used.suggestions[0]?.evidence).toStrictEqual(original);
    expect(Object.isFrozen(used.suggestions[0]?.evidence[0]?.result)).toBe(
      true,
    );
    expect(offerSuggestion(blank, { ...offer, evidence }, at).ok).toBe(false);
  });
  it('keeps legacy provenance unknown rather than consulting installed packs', () => {
    const old = {
      ...base,
      schemaVersion: 1 as const,
      kind: 'table' as const,
      result: rolled,
    };
    expect(
      ok(offerSuggestion(blank, { ...offer, evidence: [old] }, at))
        .suggestions[0]?.evidence,
    ).toStrictEqual([old]);
  });
});

it('assembles a generated campaign brief in any order, leaves optional steps out and supports re-generation', () => {
  let draft = ok(createMissionDraft(draftId, campaign, at));
  const automatic = ok(
    resolveTable(table, ok(resolveDice(expression, [2], 'automatic'))),
  );
  for (const field of ['focus', 'missionType', 'employer', 'focus'] as const) {
    const id = ids.generate('mission-suggestion');
    const input: SuggestionInput = {
      id,
      field,
      original: 'Courier',
      evidence: [
        {
          ...base,
          id: ids.generate('roll'),
          campaignId: campaign,
          kind: 'table',
          result: { ...automatic, pack },
        },
      ],
    };
    draft = ok(offerSuggestion(draft, input, at));
    draft = ok(
      reviewSuggestion(
        draft,
        id,
        { type: 'use', replaceExpected: draft.details[field] },
        at,
      ),
    );
  }
  expect(draft.suggestions).toHaveLength(4);
  expect(draft).toMatchObject({
    origin: 'generated',
    details: { focus: 'Courier', twist: '', difficulty: null },
  });
  expect(
    ok(editMissionDraft(draft, { category: 'gig', focus: 'Courier' }, at))
      .origin,
  ).toBe('generated');
  expect(ok(editMissionDraft(draft, { notes: 'My own lead' }, at)).origin).toBe(
    'mixed',
  );
  expect(offerSuggestion(draft, offer, at).ok).toBe(false);
});
it('preserves a long pending prompt until the player narrows it to fit the target', () => {
  const draft = ok(
    offerSuggestion(
      blank,
      { ...offer, original: 'x'.repeat(121), field: 'title' },
      at,
    ),
  );
  expect(reviewSuggestion(draft, sid, use, at).ok).toBe(false);
  const short = ok(
    reviewSuggestion(draft, sid, { type: 'modify', text: 'Short title' }, at),
  );
  const result = ok(reviewSuggestion(short, sid, use, at));
  expect(result.origin).toBe('mixed');
  expect(result.suggestions[0]?.original).toHaveLength(121);
  expect(result.details.title).toBe('Short title');
});
