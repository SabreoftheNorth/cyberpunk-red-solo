# Campaign Sessions

Status: Accepted
Acceptance date: 2026-12-31

## Implementation

- Session domain model, validation and lifecycle policy.
- Campaign-scoped unique session numbering.
- Optional many-to-many mission and scene associations.
- Database version 8 with additive migration.
- Transactional single-active-session enforcement.
- Optimistic revision checks and campaign ownership validation.
- Session commands, queries and campaign events.
- Session management UI and archived campaign protection.

## Application conventions

- Sessions begin in planned status.
- Planned sessions may start or be cancelled.
- Running sessions may pause, end or be cancelled.
- Paused sessions may resume, end or be cancelled.
- Ended and cancelled statuses are terminal.
- Descriptive fields remain editable after termination.
- Resume preserves the original start timestamp.
- Cancellation records an end timestamp without inventing a start.
- Session numbering permits gaps.
- Associations do not automatically change narrative lifecycle states.
- Timestamps are displayed in UTC.
- No automatic active-session switching.

## Verification

- Domain and persistence: 59 new tests.
- Application services: 21 new tests.
- Presentation: 14 new tests.
- Total: 1741 passing tests across 89 test files.
- Production build: 431 ms.
- Full verification passed.
- Manual acceptance: 12/12, owner confirmed.

## Deferred

- Narrative workspace selection: Phase 1.12.
- Journal and live play integration: Phase 7.
- Backup and recovery acceptance: Phase 8.
- Bundle optimization: Phase 8.
- Permanent deletion remains deferred.

Direct database writes bypassing repositories are unsupported
and may circumvent repository-level lifecycle constraints.
