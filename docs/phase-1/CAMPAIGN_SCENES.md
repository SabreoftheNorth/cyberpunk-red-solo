# Campaign Scenes

Status: Accepted
Acceptance date: 2026-12-31
Roadmap batch: 1.10

## Implemented capabilities

- Campaign-owned scenes with stable identifiers and revisions.
- Optional mission assignment, reassignment and detachment.
- Optional descriptive location with explicit clearing.
- Title, description, position and outcome management.
- Planned, in-progress, resolved and skipped statuses.
- Explicit, reversible status transitions.
- Campaign isolation and parent relationship validation.
- Transactional mutations and campaign event recording.
- Optimistic revision conflict detection.
- Archived campaign read-only protection.
- Scene management UI grouped by mission assignment.
- Additive IndexedDB migration from version 6 to version 7.

## Verification

- Domain and persistence: 84 additional tests.
- Application services: 30 additional tests.
- Presentation and integration: 19 additional tests.
- Total: 1647 passing tests across 83 test files.
- Typecheck, lint, build and formatting passed.
- Owner manual acceptance: 11 of 11 checks passed.

## Application conventions

Scene lifecycle, ordering and management are application
conventions rather than additional Cyberpunk RED mechanics.

Scene resolution does not automatically advance missions.
Locations remain optional descriptive text.

## Deferred capabilities

- Session associations: Phase 1.11.
- Integrated narrative workspace: Phase 1.12.
- Beat Chart integration: Phase 4.
- World Database integration: Phase 5.
- Permanent deletion remains deferred.
