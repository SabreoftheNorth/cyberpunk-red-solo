# Phase 1.6 — Campaign Participants

Status: Accepted

## Scope

Campaign-scoped participant records supporting solo protagonists,
multiple protagonists, crew members and companions.

## Domain

- Stable participant identifiers and campaign ownership.
- Name, optional alias, optional role, participation type and notes.
- Participation types: protagonist, crew-member, companion.
- Statuses: active, inactive, retired.
- Reversible status transitions.
- Revision tracking and validated timestamps.
- Duplicate participant names permitted.
- No permanent deletion or cross-campaign reassignment.

## Persistence

Database version 3 introduces the participants table through an
additive migration.

Participant repositories enforce campaign ownership, parent
existence, record validation and optimistic revision checks.

Existing campaign, metadata and event records are preserved.

## Application Services

Commands:
- participant.create
- participant.update
- participant.transition

Queries:
- participant.get
- participant.list

Events:
- participant.created
- participant.updated
- participant.status-changed

Participant mutations and event recording are transactional.
Archived campaigns permit participant queries but reject mutations.

Participant operations do not change campaign lifecycle,
campaign revision or workspace selection.

## Presentation

The Campaign Manager exposes a Participants action on campaign cards.

The participant roster provides:
- Campaign-scoped participant listing.
- Creation and editing.
- Optional field clearing.
- Participation type and status indicators.
- Confirmed status transitions.
- Read-only archived campaign access.
- Loading, empty, error and conflict states.
- Manual refresh.

The roster uses a single dialog with inline editing and confirmation.

## Rules Classification

Participant classifications and lifecycle statuses are application
conventions, not official Cyberpunk RED mechanical conditions.

Participant roles are descriptive text, not mechanical Role Abilities.

No character statistics, health, combat conditions, death mechanics,
equipment or advancement systems are introduced.

## Verification

- Domain: 23 new tests.
- Persistence and migration: 43 new tests.
- Application integration: 29 new tests.
- Presentation integration: 12 new tests.
- Total: 107 new tests.
- Full project: 1,130 passing tests across 63 files.
- Typecheck, lint, build and formatting verification passed.
- All ten manual browser acceptance checks passed, owner-reported.

## Known Limitations

- No automatic cross-tab roster synchronization.
- Revision conflicts require manual editor recovery.
- Archived status displayed by an open roster may become stale;
  application services remain authoritative.
- Full character sheets and progression remain deferred.
- Permanent deletion remains deferred.
- Browser acceptance is owner-reported, not automated E2E testing.

## Acceptance

Phase 1.6 accepted following full automated verification and
owner manual acceptance ("Weak Kingsley").

Next batch: Phase 1.7 — Chapters.
