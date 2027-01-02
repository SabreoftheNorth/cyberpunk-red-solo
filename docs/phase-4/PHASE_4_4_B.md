# Phase 4.4 B — Production persistence and schema migration record

2 January 2027 · Accepted by the owner with “Weak Kingsley” · Application 0.1.0-dev.0

The owner accepted [4.4 A](PHASE_4_4_A.md) with “Weak Kingsley” and
explicitly authorized the additive IndexedDB v12 migration specified in
[4.1](PHASE_4_1.md). The existing rules register and visual design stand.
Storage, revisions, receipts and events are application conventions.

## IndexedDB v11 → v12

[Version 12](../../src/infrastructure/persistence/migrations/version-12.ts)
registers only three new stores. Fresh installations use the same sequence
as upgrades. No upgrade callback, legacy row transformation, inferred
mission facts, history conversion, pack repair or index replacement occurs.

| Store | Primary key | Index | Purpose |
| --- | --- | --- | --- |
| missionDrafts | draft.id | scopeKey | Versioned draft, expected preparation revision and optional acceptance receipt |
| missionPreparations | id | unique missionId | Supplemental mission details, local references and reviewed suggestion snapshots |
| beatCharts | id | unique [owner.kind+owner.id] | One optional chart for a draft or accepted mission, including alternatives, selections, outcomes, cursor and scene links |

IDs are globally unique. Scope uses `standalone` or `campaign:<id>` because
IndexedDB omits null index values. Scoped reads check ownership. The
repository validates returned records and rejects damaged data without
repair. Historical evidence stays embedded in preparation and chart
snapshots even if a source pack becomes unavailable. Opening an editor for
a legacy mission creates a separate draft. Only explicit acceptance edits
the existing mission.

Close older builds before upgrading. A v11 client cannot open a newer
database. No downgrade or automatic reset is provided. If an upgrade
fails, retain the database and investigate the reported error. Never
clear site data as a migration step.

## Application integration

`createDependencies` exposes `preparationServices` for drafts, charts,
availability, generation and acceptance. The production
[repository](../../src/infrastructure/persistence/repositories/dexie-preparation-repository.ts)
checks parent ownership, archive state, insertion versus update, revision
and owner uniqueness within Dexie transactions. Standalone copying uses
new entity IDs and preserves source evidence and the original records.

The existing DexieTransaction covers all registered stores. Acceptance
joins the mission and objective handlers, supplemental record, optional
chart transfer, draft receipt and event writes in one transaction.
A failed result or exception rolls back the unit. The existing event
store records mission and objective changes, `mission-preparation.accepted`
and mission-owned `beat-chart.saved` events with operation IDs. Preparation
events omit table text. Draft edits leave campaign events untouched.

Retry uncertain acceptance with the original operation ID and reviewed
request. An identical replay returns the saved mission ID. A different
request against an accepted draft conflicts. A stale editor must reload
and review changes. Other preparation writes use revision checks. Reload
before retrying an unconfirmed edit. For uncertain roll saves, retain the
prepared history operation and retry its save method.

## Verification and owner checklist

- [Migration tests](../../tests/integration/persistence/preparation-migration.test.ts)
  compare all eleven prior stores, rows, primary keys and indexes on
  populated v11 fixtures with two campaigns, linked narrative data, v1
  and v2 history, imported content and an optional damaged pack.
- [Application tests](../../tests/integration/application/preparation.test.ts)
  exercise both repository implementations. Review explicit copying,
  archived campaigns, stale revisions, rollback and lost acknowledgements.
- The persistence suite also exercises competing connections, a final
  event write failure during an existing mission edit, recovery after
  reopening, unique constraints and evidence without an installed pack.
- A separate headless Brave check used a temporary profile, synthetic
  v11 database and a production bundle of the application services. After
  a page reload it verified old metadata, standalone draft, two alternatives,
  completion and outcome. Replaying the request left one mission, one
  objective, one preparation and four associated events.
- Confirm the additive migration and acceptance behavior. Full results
  are in the [development log](../../DEVELOPMENT_LOG.md).

## Limits

Automated migration fixtures use fake IndexedDB with the production Dexie
repositories. The browser check covered Brave only. Real player databases
were never used. IndexedDB remains local to the browser profile and origin.
Only saved state survives reload. Browser storage eviction, backups and
cross-device synchronization are outside this checkpoint. See [4.5 A](PHASE_4_5_A.md)
for the subsequent Builder presentation checkpoint.

## Upgrade recheck · 4.6

A temporary Brave profile ran the production build from 4e7ff7f, then
loaded the Phase 4 build at the same isolated loopback origin. The browser
reported native versions 110 and 120 (Dexie v11 and v12). All eleven prior
store contents matched after reload, including two campaigns, a scene,
two rolls, an installed pack, events and metadata. The automated fixtures
add populated coverage of the remaining stores and index comparisons.
No new migration. See the [integration report](PHASE_4_6.md).
