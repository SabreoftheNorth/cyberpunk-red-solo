# Phase 1.8 — Campaign Missions

Status: Accepted
Acceptance date: 2026-12-31

## Scope

- Mission domain model and validation.
- Optional chapter assignment.
- Mission categories and origins.
- Explicit mission lifecycle transitions.
- Campaign-scoped persistence and relationship integrity.
- Transactional application commands and campaign events.
- Mission management UI and chapter grouping.

## Domain

Mission statuses:
- planned
- available
- in-progress
- suspended
- completed
- failed
- abandoned

Categories: main, side, gig, custom.
Origins: authored, generated, mixed.

Missions may exist independently of chapters.
Chapter assignment can be added, changed or removed.
Multiple missions may be in progress simultaneously.
Status changes are explicit and reversible.
Mission transitions do not automatically modify parent entities.

## Persistence

Database version: 5.

The additive migration introduces the missions table while
preserving existing campaign, participant, chapter, metadata
and campaign event records.

Repository operations enforce campaign ownership, chapter
relationship integrity, revision checks and immutable identity.

Invalid stored relationships produce persistence errors.
No automatic repair or destructive reset is performed.

## Application contracts

Commands:
- mission.create
- mission.update
- mission.transition

Queries:
- mission.get
- mission.list

Events:
- mission.created
- mission.updated
- mission.status-changed

Mutations and event recording are atomic.
Archived campaigns reject mission mutations.

## Presentation

Mission management is accessible through Campaign Manager.

Standalone missions appear first, followed by populated chapter
groups in narrative order.

The editor supports all mission details, chapter assignment,
category, origin, position, outcome and notes.

New missions default to main, authored and planned.
Position suggestions are scoped to the selected group.
Reassigning an existing mission preserves its position unless
explicitly edited.

Revision conflicts preserve unsaved editor input.
Archived campaigns provide read-only access.

## Rules classification

Mission organization, categories, origins, lifecycle states,
revision tracking and chapter assignment are application
conventions, not mandatory Cyberpunk RED mechanics.

Procedural mission generation and Beat Chart mechanics remain
deferred to Phase 4.

## Verification

Previous baseline: 1217 tests across 68 files.

New tests:
- Domain, persistence and migration: 121.
- Application integration: 29.
- Presentation integration: 19.

Accepted baseline:
- 1386 passing tests.
- 73 passing test files.
- Typecheck passed.
- Lint passed.
- Production build passed (414 ms).
- Formatting verification passed.

All ten manual acceptance checks passed, as reported by the
project owner through the Weak Kingsley acceptance convention.

## Known limitations

- Dedicated Missions workspace deferred to Phase 1.12.
- Objectives, scenes and sessions are not yet integrated.
- Numeric ordering is manually editable.
- Cross-tab changes require refresh.
- Permanent deletion remains deferred.
- Browser acceptance is owner-reported, not independently
  executed by the development assistant.

## Next batch

Phase 1.9 — Objectives.
