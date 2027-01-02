# Phase 4.3 — Beat Chart domain

1 January 2027 · Accepted by the owner with “Weak Kingsley” on 2 January 2027

The owner accepted [4.2](PHASE_4_2.md) with “Weak Kingsley”. This batch
implements the in-memory domain under `src/domain/narrative/beat-charts`.
See the [approved specification](PHASE_4_1.md) and
[verified procedures](../../RULES_REFERENCE.md#85-beat-charts).

## Official guidance

- Core Rulebook, Beat Charts, printed pp. 395–408 (PDF 396–409). Start
  with a Hook, alternate Developments and Cliffhangers, and finish with a
  Climax followed by a Resolution. Use contrasting pacing next to an
  active or cerebral opening or finale. Core pacing advice stays separate
  from the solo first-middle decision.
- Single Player Mode, printed pp. 28–30 (PDF 29–31). A known Hook can be
  authored. A supplied d6 reading or coin face determines the first guided
  middle position. Odd or heads gives a Cliffhanger, even or tails gives a
  Development. Each later middle Beat alternates. Requesting the next Beat
  at the previous Beat's end or looking ahead is the player's choice.
- SPM Random Beat Chart, printed pp. 74–75 (PDF 75–76). Hook, Climax and
  Resolution each use 1d10. Each middle table uses 1d100. All rolls are
  unmodified. No critical dice apply. Hook 8 calls for a Cliffhanger and
  Hook 9 a Development as the opening itself (Core p. 398, PDF 399).
  A second explicit lookup or player interpretation resolves the proposal.
  Both sources stay together. This leaves the first middle decision open.
- Three cycles are advisory. The six middle spaces on SPM p. 103 (PDF 104)
  impose no cap. The player can request the ending early or continue past
  three cycles. Rolling for the ending is optional. Solo Play Clock
  automation remains deferred to 6C.

## Application conventions

`createBeatChart` takes a supplied ID, campaign or standalone scope, one
draft or mission owner and timestamp. A mission owner requires campaign
scope. Charts, Beat positions and alternatives each use contract version
1. The chart owns the revision, ordering and optional current position.
The pure update operation `reviseBeatChart` returns a detached, frozen
revision or a domain error. The Mission Builder and Beat Charts share the
same immutable copy helper and roll evidence validation.

| Action | Behavior |
| --- | --- |
| Append | Add an empty pending position. Guided placement checks the previous type and any first-middle observation. Authored placement permits departures. |
| Move or set current | Move by stable ID to a zero-based index, or explicitly set or clear the current ID. Reordering preserves observations, alternatives, outcomes and selection. |
| Offer | Add an authored option, a resolved role-table result or a player interpretation backed by table or Oracle snapshots. Each reroll is a separate option. No automatic selection. |
| Follow Hook | Supply the matching middle table result or an authored interpretation. An unresolved redirect cannot be selected or completed. |
| Select or edit | Compare the expected selection or current text before changing it. Editable text remains separate from original source data. |
| Complete, skip, reopen | Completion requires a selected option. Its outcome belongs to that option. An undiscovered position may be skipped. Reopen before changing content or selection. |
| Notes and scenes | Annotate the position and explicitly set its scene links. Standalone charts cannot link campaign scenes. No scene, mission, objective or session is changed. |

`chartGuidance` reads the planned order, independent of play status.
It reports the suggested next step, availability of a deliberate Climax,
the middle count, a reminder after six consecutive alternating middle
positions and IDs of departures from the sequence. A move may create a
departure even for a previously guided Beat. Guidance never rewrites
history, advances the cursor, generates a result or completes another Beat.

## Handoff and checks

The domain consumes resolved results. It checks the supplied role, dice
expression, scope, table snapshot, provenance and Hook follow-up. Direct
choices preserve their null roll. Coin observations store the supplied
face. Free inspiration can include custom sources and Oracle attempts.
There are no private entries in source or fixtures.

[Application services in 4.4 A](PHASE_4_4_A.md) bind roles to the approved private
table and pack revisions, obtain observations, verify owner and scene
relationships, enforce one chart per owner and coordinate player review.
Historical standalone evidence may survive a future explicit copy into a
campaign. Newly offered evidence must match the chart's current scope.

The domain tests exercise all die faces and both coin faces, category
expressions, Hook redirects, optional endings, authored departures,
alternation beyond six slots, stale edits, preservation of evidence and
outcomes, links, scope, versions and revision limits. See the
[development log](../../DEVELOPMENT_LOG.md) for checkpoint results.
No UI, application services or persisted schema changes are included.
IndexedDB stays at v11. Explicit v12 authorization is required at 4.4 B.

The schema and scope statements above describe this historical checkpoint.
The owner later authorized [v12](PHASE_4_4_B.md). See [4.6](PHASE_4_6.md)
for the integrated status.
