# Phase 4.2 — Mission Builder domain

1 January 2027 · Accepted by the owner with “Weak Kingsley”

The owner accepted [4.1](PHASE_4_1.md) with “Weak Kingsley”. The pure
domain in `src/domain/narrative/mission-builder` implements preparation
only. Neither a complete brief nor a used suggestion creates campaign facts.

## Operations

- `createMissionDraft` takes a supplied draft ID, campaign ID or null,
  timestamp and optional existing mission. A blank draft needs no title,
  category, chapter, employer, roll, objective or payment. A mission must
  validate and match the scope. Capture its ID and base revision and copy
  the shared briefing fields. Never copy lifecycle state into a proposal.
- `editMissionDraft` accepts a partial patch to preparation details.
  Empty text clears a text field. Null clears chapter, category, difficulty
  or cash. Ordered lists replace objective proposals or local references
  explicitly. Supply stable, distinct IDs, a title for an objective and
  a name for an NPC, faction or location. Existing mission, objective and
  scene limits govern matching fields. Standalone drafts cannot name a chapter.
- `offerSuggestion` appends an independent pending proposal to one text
  field. No generator is mandatory. Skip a step by omitting it, or offer
  a replacement with a fresh ID. Reuse already resolved results from the
  same scope. A Keep marker in history cannot fill the field.
- `reviewSuggestion` modifies pending text, rejects the proposal or uses
  its current text. Replacing any nonempty value requires its exact current
  text in `replaceExpected`. A failed check preserves the draft. A proposal
  longer than its destination can be shortened before use. Used and rejected
  decisions remain in the draft. Later edits affect the brief independently.
- `validateMissionDraft` checks metadata, field limits, associations,
  list identity, source evidence and decisions. Successful mutations return
  a detached, frozen revision. Timestamps cannot move backwards.

## Rules and conventions

Single Player Mode, Missions and Campaigns, printed pp. 27–30 (PDF 28–31)
and Mission Builder/Tracker p. 102 (PDF 103) support flexible preparation.
Job type is free text, separate from the existing mission category.
The [rules register](../../RULES_REFERENCE.md#84-mission-builder) retains
the official inputs, table dependencies and optional procedures.

Core Rulebook, Pay for Job, printed p. 381 (PDF 382) supplies the per-person
guidance returned by `suggestedEbPerPerson`. Easy, typical and dangerous
jobs suggest 500, 1,000 and 2,000 eb respectively. The player can record
a different amount, non-cash terms or both. An unspecified amount differs
from zero. Storing nonnegative whole eb is an application convention.
Changing difficulty never revises agreed compensation or awards funds.

Origin describes how the brief was prepared. New drafts start authored.
First use of an unmodified prompt on an otherwise empty brief yields
generated. Combining authored details with generation or applying an
edited prompt yields mixed. Choosing a chapter or category alone does
not count as authoring narrative. Existing missions supply their origin.

## Evidence and handoff

Ordered source snapshots retain roll identity, scope, timestamp, result,
declared pack metadata, linked steps, attempts and any recorded notes,
disposition and revised suggestion. Proposal text remains distinct from
those source records. Legacy gaps stay unknown. Phase 3 history and drafts
share the same pure table and Open Question validators. Existing application
type exports and stored shapes remain compatible.

Scope ownership of referenced chapters, current mission revisions, archive
checks, history retrieval, private pack routing, explicit standalone copying
and transactional campaign acceptance belong to 4.4. Draft schema version
1 is an in-memory contract. IndexedDB remains v11. Persistence requires
separate v12 authorization in 4.4 B. There is no new screen or live
generation workflow in this checkpoint.

## Acceptance evidence

Review the deterministic mission draft tests alongside the architecture,
linked history and table history suites. Check blank and authored preparation,
any-order generation, stale confirmation, payment independence, rejection,
invalid sources and retained originals. See the [development log](../../DEVELOPMENT_LOG.md)
for verification. The owner subsequently authorized [4.3](PHASE_4_3.md).

The schema and scope statements above describe this historical checkpoint.
The owner later authorized [v12](PHASE_4_4_B.md). See [4.6](PHASE_4_6.md)
for the integrated status.
