# Phase 1.9 - Campaign Objectives

Status: Accepted
Acceptance date: 2026-12-31

## Implementation

- Campaign-owned objectives with mandatory parent missions.
- Required and optional objectives.
- Title, description, position, outcome and revision tracking.
- Pending, in-progress, completed, failed and skipped statuses.
- Explicit, reversible status transitions.
- Immutable parent mission ownership.
- No automatic mission or campaign progression.
- Campaign-scoped repository and application queries.
- Parent existence and campaign ownership validation.
- Optimistic revision protection.
- Atomic persistence and campaign event recording.
- Archived campaign mutation protection.
- Additive IndexedDB version 6 migration.
- Objective roster grouped by parent mission.
- Mission-scoped position suggestions.
- Creation disabled when no parent missions exist.

## Verification

- 78 test files passed.
- 1514 tests passed.
- 128 additional tests since Phase 1.8.
- Typecheck, lint, build and formatting passed.
- Owner manual acceptance: 10/10 checks passed.

## Limitations

- Parent mission reassignment is not supported.
- Permanent deletion remains deferred.
- Position ordering is explicitly managed by the player.
- Cross-tab changes require refresh.
- Roster dialogs remain interim UI until Phase 1.12.

## Rules classification

Objective management is an application convention.
It does not introduce new Cyberpunk RED mechanics or
automatically determine narrative outcomes.
