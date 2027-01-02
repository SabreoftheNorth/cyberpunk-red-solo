# Phase 4.4 A — Application orchestration

2 January 2027 · Accepted by the owner with “Weak Kingsley”

The owner accepted [4.3](PHASE_4_3.md) with “Weak Kingsley”.
This checkpoint implements the [approved application operations](PHASE_4_1.md#application-operations)
in `src/application/preparation`. The application remains at 0.1.0-dev.0
with IndexedDB v11. Production persistence and screens are separate checkpoints.

## Using the services

- Use DraftService to list or load scoped drafts, begin a blank brief or
  edit an existing mission, and query its supplemental preparation.
  An explicit standalone copy allocates new IDs, remaps chart selections
  and preserves the source scope in evidence. It leaves history in place.
- Call availability before offering a role. The adapter checks the 17
  [private table signatures](PHASE_4_1.md#content-compatibility), including
  the eight detail targets. The optional linked pack has two selectors.
  Check identity, revisions, declared classification, dice, table validity
  and expected optional links. Metadata cannot authenticate entry text.
  Missing or incompatible sources leave authored play available. A custom
  lookup requires both pack and table IDs. There is no fallback pack.
- Call prepareGeneration for one requested operation. Keep its record
  and retry save() on failure. Review and interpret saved results through
  the existing GameplayService. Use saved roll IDs in the same scope for
  draft offers and Beat evidence. Direct selection retains a null roll.
  Open Question rerolls preserve previous attempts. Use detail for an
  explicit flat follow-up and retain both roll IDs. Use follow for linked
  results with the existing table engine's depth and cycle checks.
- Offering a suggestion preserves the original. Review can modify, reject
  or use it. Replacing populated text requires the expected old text.
  No suggestion, disposition or interpretation accepts a mission.
- ChartService loads, creates and revises one chart per owner. Supply a
  saved 1d6 for guided parity or an explicit coin observation. Hook redirects
  require another player decision. Submit a compatible lookup to hook-follow
  or author a response. Use inspiration for custom or Oracle evidence.
  Selection, progress and scene associations are explicit. Scene ownership
  is checked without changing scenes, missions or objectives.

The underlying guidance comes from Core Rulebook pp. 381 and 395–408 and
Single Player Mode pp. 27–30, 50–51 and 72–76. See the
[rules register](../../RULES_REFERENCE.md#84-mission-builder). Draft review,
evidence snapshots, copying, revision checks and receipts are application
conventions.

## Acceptance and persistence boundary

After reviewing changes call acceptMission with the campaign, draft ID
and revision, chart ID and revision or explicit absence, and only confirmed
proposal IDs. Reuse the same execution context on retry. A matching receipt
on that draft returns the original mission ID. Changed requests conflict.
Reload on stale revisions and review again. An existing mission chart
cannot be silently replaced by a draft chart.

The outer TransactionPort owns the commit. Existing mission and objective
handlers join it. It covers campaign checks, mission creation or update,
confirmed objectives, preparation, optional chart transfer, receipt and
versioned campaign events. A failed result aborts all writes. New events
carry identifiers and revisions without private table text.

PreparationRepository requires scoped reads, insert-only writes for null
expected revisions, revision comparisons on updates and uniqueness by
mission and chart owner. The test adapter snapshots in-memory records
alongside isolated fake IndexedDB v11 transactions. This exercises rollback
and retries. Durable reload, concurrent writers, real store constraints
and populated database upgrades still require 4.4 B verification.

## Owner review

Review the scenarios in [the integration tests](../../tests/integration/application/preparation.test.ts),
especially explicit objective selection, stale edits, late event failure,
standalone copy, Hook follow-up and ambiguous history save. There is no
new screen to operate in this checkpoint. See the
[development log](../../DEVELOPMENT_LOG.md) for results.

The owner accepted this checkpoint and explicitly authorized the additive
v12 migration. See [4.4 B](PHASE_4_4_B.md) for production verification.

The schema and scope statements above describe this historical checkpoint.
The owner later authorized [v12](PHASE_4_4_B.md). See [4.6](PHASE_4_6.md)
for the integrated status.
