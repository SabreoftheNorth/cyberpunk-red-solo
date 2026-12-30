# Phase 1.7 — Campaign Chapters

Status: Accepted

## Domain

- Optional campaign-scoped chapters.
- Stable identifiers, timestamps and revision tracking.
- Title, description, position and notes.
- Statuses: planned, in-progress, completed, skipped.
- Reversible status transitions.
- Positive safe integer positions.
- Duplicate titles and positions permitted.
- Deterministic ordering by position, creation timestamp and ID.
- No automatic campaign progression or permanent deletion.

## Persistence

Database version 4 introduces the chapters table through
an additive migration.

Repositories enforce campaign ownership, parent existence,
record validation and optimistic revision checks.

Existing campaign, participant, metadata and event records
are preserved.

## Application Services

Commands:
- chapter.create
- chapter.update
- chapter.transition

Queries:
- chapter.get
- chapter.list

Events:
- chapter.created
- chapter.updated
- chapter.status-changed

Chapter mutations and event recording are transactional.
Event payloads use canonical persisted chapter identifiers.

Archived campaigns permit queries but reject mutations.
Chapter operations do not change campaign lifecycle or
workspace selection.

## Presentation

The Campaign Manager exposes a Chapters action on campaign cards.

Chapter management supports:
- Creation and editing.
- Suggested next position.
- Explicit numeric reordering.
- Confirmed status transitions.
- Read-only archived campaign access.
- Loading, empty, error and conflict states.
- Manual refresh.

## Rules Classification

Chapter ordering, lifecycle statuses and reversible transitions
are application conventions, not official Cyberpunk RED mechanics.

Narrative progression remains under player control.

## Verification

- Domain and persistence: 55 new tests.
- Application integration: 18 new tests.
- Presentation integration: 14 new tests.
- Total: 87 new tests.
- Full project: 1,217 passing tests across 68 files.
- Production build: 482ms.
- Typecheck, lint and formatting verification passed.
- All ten manual browser acceptance checks passed, owner-reported.

## Known Limitations

- Numeric ordering rather than drag-and-drop.
- No automatic cross-tab synchronization.
- Revision conflicts require manual editor recovery.
- Campaign Manager dialog is an interim narrative entry point.
- Mission relationships and narrative workspace selection are deferred.
- Permanent deletion remains deferred.
- Browser acceptance is owner-reported, not automated E2E testing.

## Acceptance

Phase 1.7 accepted following full automated verification
and owner manual acceptance ("Weak Kingsley").

Next batch: Phase 1.8 — Missions.
