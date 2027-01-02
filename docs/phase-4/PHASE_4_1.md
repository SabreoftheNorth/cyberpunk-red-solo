# Phase 4.1 — Mission Builder and Beat Charts

1 January 2027 · Plan approved · Requirements and rules review accepted by the owner with “Weak Kingsley”

The owner approved the six batches, contracts, interactions and conventions.
The starting baseline for this plan was Phase 3 commit
`4e7ff7fa5a904a6f00ca606bbb71a959e9d4dd58`, version 0.1.0-dev.0,
IndexedDB v11. The owner subsequently authorized the [v12 migration](PHASE_4_4_B.md)
at 4.4 B.

## Player experience and rules

Use [the verified registry](../../RULES_REFERENCE.md#84-mission-builder)
for MISSION-001–005 and BEAT-001–005. It records printed pages, PDF
positions, the Core pacing guidance and the specialized solo procedure.
The owner-approved application conventions below preserve player authority.

- Start with a blank brief, an existing mission, or an individual prompt.
  Any combination of authored and generated fields is valid. The player
  can postpone a twist, revisit an employer or use the Oracle repeatedly.
  A change to one field never regenerates dependent text.
- Keep, Pass, edit, interpret and reroll use Phase 3 history. Keep records
  a preference. **Use in draft** applies the chosen text only after an
  explicit action, with confirmation before replacing populated text.
  **Accept mission** or **Apply changes** separately confirms a reviewed
  diff. Saving, viewing or generating cannot change campaign facts.
- Offer a chart only on request. Prepare in advance or discover one Beat
  at a time. Show the recommended next type and explain its source.
  Never roll on navigation or completion. Preserve unrevealed future
  positions until the player requests a result.
- Allow editing, reordering, alternatives, early endings and returning
  to previous Beats. Flag departures from the guided structure as authored
  choices. Never rearrange the player's work to satisfy the guide.
  A side mission can have its own chart. The player can switch between
  missions, preserve loose ends in notes and resume either chart.

## Content compatibility

The local inventory below covers 17 primary and dependent tables. Table
IDs use the `spm.` prefix in `spm.private` (pack revision 1, schema 1).
All listed definitions are revision 1 with zero modifiers. See the
[private import instructions](../phase-3/CONTENT_PACKS.md). Entries,
book text, local extracts and private files stay outside Git and builds.

| Role | ID suffix or target grouping | Dice | SPM printed / PDF |
| --- | --- | --- | --- |
| Employer | people-of-night-city-category | 1d10 | 50 / 51 |
| Employer detail | Four people targets | 1d10 except Street/Combat Zone 2d10 | 50–51 / 51–52 |
| Job | mission-types | 1d100 | 72 / 73 |
| Optional focus aid | mission-items-category | 1d6 | 73 / 74 |
| Item detail | Four item targets | 1d10 except Street/Combat Zone 2d10 | 73 / 74 |
| Twist | plot-twists | 1d100 | 75–76 / 76–77 |
| Opening | hooks | 1d10 | 74 / 75 |
| Middle | developments, cliffhangers | 1d100 each | 74 / 75 |
| Ending | climaxes, resolutions | 1d10 each | 75 / 76 |

- Bind by explicit role, pack identity, declared classification, revisions,
  table ID and expression in an application adapter. Classification is
  self-declared. Preserve the recorded source. Never infer roles by
  translated labels or silently substitute another table.
- The optional `spm.private.links` revision 1 (schema 2) uses the
  `linked.spm.` prefix. Its two relevant selectors cover eight optional
  targets. Use the existing same-pack resolver when selected. With the
  flat library, let the player explicitly open the matching detail table
  as a separate lookup. Never synthesize a link inside a saved result.
- The flat Hook table has two category redirects (8 and 9). Offer the
  corresponding table for a second explicit choice or roll, or an
  authored interpretation. Preserve both results under the same Hook.
  The first middle Beat still has its own decision.
- Allow other lists, locations, factions, custom tables and Oracle prompts
  for details. Keep custom sources visibly distinct. Missing packs or
  wrong revisions disable only affected generation. Retain authored
  editing, readable snapshots and explicit degraded recovery safeguards.

## Contracts and integration boundaries

Use pure TypeScript domain models, existing typed IDs and revision metadata.
Application commands coordinate validation, repositories, history and
events. Keep React, Dexie, random sources and private pack IDs out of
domain rules. Reuse existing service ports and shared UI without new
dependencies.

| Contract | Ownership and minimum state |
| --- | --- |
| MissionDraft | Stable ID, revision, timestamps, standalone or campaign scope, optional existing mission and base revision. Partial title, summary, category, origin, optional chapter, notes, employer, focus, specifics, complications, optional twist, payment, proposed objectives, local references and suggestion evidence. |
| MissionPreparation | One supplementary record per prepared campaign mission. Keep employer, focus, specifics, complications, twist, payment, local references and evidence here. Existing Mission owns title, description, notes, chapter, origin, category, position, status and outcome. |
| Payment and references | Optional difficulty, proposed eb per person, negotiated or non-cash terms. Mission-local NPC, faction and place names and notes. No world record creation or balance changes. |
| BeatChart | Stable ID and revision, scope, one draft or accepted mission owner, ordered positions, optional current position. At most one chart per owner. A mission can have none. |
| Beat and BeatAlternative | Stable position and alternative IDs, Beat type, authored or generated text, evidence, selected alternative, outcome, pending/completed/skipped markers and optional scene links. Reopen explicitly. Switching proposals preserves the other alternatives and recorded outcomes. |
| Generation evidence | Ordered references to source rolls and attempts, immutable result and pack snapshots, chosen text at use time, and target field or Beat. Record an actual coin face or player choice separately from dice. Keep original interpretation and review history independent of later draft edits. |

### Application operations

1. List, load, save and resume drafts by scope. Copy standalone preparation
   only to a deliberately chosen writable campaign. Allocate fresh IDs,
   retain evidence snapshots and original scope, and leave the original
   draft and roll history in place. Never expose another scope's live history.
2. Request suggestions using TableService, DiceService and existing Oracle
   services. Reuse prepared roll IDs, timestamps, retry and interpretation
   handling. Validate fresh manual input per step. A direct entry has no
   dice. Keep failed saves bound to the original scope and result.
3. Review changes before accepting. Validate campaign ownership, chapter,
   revisions and existing field limits. A new mission starts planned.
   Editing an existing mission preserves unrelated fields and status.
   Reuse existing mission and objective command logic and events within
   one transaction. Create only confirmed objective proposals. Existing
   objectives retain their identities and independent lifecycle.
4. Atomically associate preparation and chart, record the accepted
   mission ID on the draft and prevent duplicate acceptance on retry.
   Check the accepted operation before repeating writes. Roll back on any
   failure. Preserve the draft on conflicts and show the current version.
5. Save chart edits and explicit progress separately. Validate links to
   scenes in the same campaign without changing their parent or status.
   Confirm additions to an accepted chart. Never start a session, select a
   scene, award payment or advance a mission as a side effect. Reject all
   archived campaign writes. Emit versioned campaign events for accepted
   preparation and chart mutations, without copying private table contents.

**4.4 B approved migration.** Add `missionDrafts`, `missionPreparations` and
`beatCharts` in v12. Index draft scope explicitly including standalone.
Enforce unique mission preparation and chart owner keys. Retain existing
stores, indexes, history versions and pack JSON. No backfill or inferred
facts for older missions. Validate imports and reads, surface damaged data
without repair, and test populated v11 upgrades before acceptance.

## Workspace and acceptance sequence

Preserve the accepted shell, artwork preference, typography, compact
density, contrast, keyboard focus and shared dialogs. Keep Missions as
the campaign entry point. Offer standalone preparation from first run
and without a selected campaign. Keep ordinary mission creation available.

- **Builder** keeps the editable brief beside a contextual suggestion
  panel with source, result, dice, direct selection and Oracle actions.
  Save draft, review and final acceptance are distinct. Guard unsaved edits.
- **Chart** pairs an ordered sequence with the selected Beat, alternatives,
  sources, scene links and explicit progression actions. Use a stacked
  layout on narrow screens and keyboard-accessible reordering.
- **Overview** retains scene priority with compact links to preparation
  and the current Beat. Opening either leaves narrative selection intact.

| Checkpoint | Evidence required for acceptance |
| --- | --- |
| 4.1 | Verified register, private compatibility inventory, approved boundaries, contracts and interaction specification. No production or schema changes. |
| 4.2 | Pure Mission Builder tests cover incomplete and authored drafts, mixed origin, skip, reroll, payment, non-cash terms, field limits, preservation and explicit review. |
| 4.3 | Pure chart tests cover both coin faces, all six d6 values, Hook redirects, alternation, optional early endings, more than six middle slots, alternatives, reorder, skip and reopen. |
| 4.4 A | Application services with test adapters cover scoped drafts, manual and direct selection, missing content, Oracle evidence, stale revisions, rollback and retry. No schema change. |
| 4.4 B | Obtain explicit migration authorization first. Verify populated v11 and fresh databases, unchanged legacy data, atomic acceptance, archive protection, duplicate retries, copy isolation and reload. |
| 4.5 A | Builder and draft review work from standalone and campaign entry points. No silent overwrite or promotion. |
| 4.5 B | Author and discover Beats, preserve alternatives and interrupt one chart for a side mission without forced progression. |
| 4.5 C | Integrated Missions, Overview, tables, Oracle and History. Review keyboard and responsive behavior and representative production captures at 1366×768 and 1920×1080. |
| 4.6 | Run complete authored, generated and hybrid journeys including reload, missing packs and failures. Reconcile requirements, regressions and limitations before formal owner review. |

Use synthetic public fixtures and private local checks. Run targeted tests
during implementation and full npm run verify at acceptance checkpoints.
Record each acceptance before advancing. AI storytelling, World Database,
clock automation, economy, tactical combat, FNF integration, Netrunning
and unrelated technical debt remain outside scope. Phase 5 is gated on
formal Phase 4 acceptance and separate authorization.

## Review status

The owner formally accepted Phase 4 including 4.6. See the [4.6 coverage matrix](PHASE_4_6.md)
for implementation evidence and the formal acceptance record.
