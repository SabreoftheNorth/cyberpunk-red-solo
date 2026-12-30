# Phase 1 - Campaign Management Requirements

## 1. Document Status

Date: 2026-12-30

Milestone: Phase 1.1 - Campaign Requirements and Data Model

Status: Accepted by the owner.

Application version: 0.1.0-dev.0

Foundation checkpoint: 1f107ad

Accepted foundation baseline:

- 564 passing tests.
- 40 passing test files.
- Database schema version 1.
- All Phase 0 milestones accepted.

The thirteen-batch Phase 1 roadmap is already approved.

This specification defines the proposed implementation
requirements. It does not independently authorize source-code
implementation.

## 2. Purpose

Establish persistent campaign management and narrative
organization for Cyberpunk RED solo play.

Support authored, emergent and hybrid campaigns without
requiring a particular narrative structure.

Support both individual Edgerunners and crews.

The player retains authority over narrative interpretation,
progression and resolution.

## 3. Rules Provenance

Primary references:

- Cyberpunk RED Core Rulebook.
- Cyberpunk RED Single Player Mode.

Relevant narrative guidance identified during Phase 1.1:

- Core Rulebook, printed pages 394-397:
  campaign storytelling and Beat Charts.
- Single Player Mode, printed pages 5-9:
  solo play, crew composition and progress tracking.
- Single Player Mode, printed pages 12-13:
  Oracle integration.
- Single Player Mode, printed pages 27-30:
  missions and campaigns.
- Single Player Mode, printed pages 102-103:
  mission and Beat Chart tracking forms.

Sourcebook edition and pagination verification remains
outstanding where previously documented.

The application data model, lifecycle enumerations, workspace
selection and persistence policies are APPLICATION_CONVENTION.

No new gameplay mechanic is implemented by Phase 1.1.

## 4. Functional Requirements

### CAM-001 - Independent Campaigns

Support multiple independent campaigns in one database.

Every campaign-owned record must belong to exactly one
campaign.

Changing workspace selection must not modify another
campaign's narrative progress.

### CAM-002 - Campaign Approaches

Supported approaches:

- authored
- emergent
- hybrid

These classifications describe player preferences.

They must not restrict access to future gameplay tools.

### CAM-003 - Campaign Participants

Support zero or more lightweight participant records.

An empty campaign is valid during preparation.

Support single protagonists, multiple protagonists, crew
members and companions.

Full character sheets are deferred.

### CAM-004 - Narrative Organization

Support chapters, missions, objectives and scenes.

Chapters are optional.

Missions may exist without a chapter.

Scenes may exist without a mission.

Objectives belong to a mission.

Support non-linear progression and explicit narrative ordering.

### CAM-005 - Sessions

Sessions represent actual play sessions.

Sessions are not missions.

A session may reference multiple missions and scenes.

A mission or scene may be referenced by multiple sessions.

Only one session per campaign may be in progress at a time.

Paused sessions retain their existing progress.

Ending a session must not automatically resolve narrative
records.

### CAM-006 - Player Authority

Objective resolution must not automatically resolve missions.

Mission resolution must not automatically resolve chapters.

Chapter resolution must not automatically resolve campaigns.

Multiple missions may remain in progress simultaneously.

The player controls narrative outcomes.

### CAM-007 - Workspace Selection

Support persistent campaign selection.

Campaign selection and campaign lifecycle status are separate.

Remember valid selected narrative records and current session
context where applicable.

Selection changes must not implicitly start, complete, fail
or abandon narrative records.

Invalid or missing selection references must be handled
explicitly without destructive recovery.

### CAM-008 - Lifecycle Management

Support campaign creation, editing, activation, pausing,
completion, archiving and restoration.

Archiving preserves existing campaign records.

Restoration preserves the previous lifecycle status.

Permanent campaign deletion is deferred until appropriate
dependency handling and backup safeguards exist.

The owner approved this amendment to the original Phase 1
controlled-deletion scope.

### CAM-009 - Persistence

Persist campaign records through IndexedDB repositories.

Validate records at persistence boundaries.

Preserve data across application reloads.

Use explicit, versioned database migrations.

Never automatically reset a failed database.

### CAM-010 - Integrity

Use stable branded identifiers.

Permit duplicate human-readable titles.

Validate parent existence and campaign ownership.

Detect stale revisions during persistent updates.

Commit related writes and campaign events atomically.

Reject invalid relationships without partial writes.

Preserve record identity during reordering and reassignment.

## 5. Shared Entity Conventions

Reuse the existing shared domain primitives.

Every principal entity has:

- id
- createdAt
- updatedAt
- revision

Every child entity additionally has:

- campaignId

Identifiers are stable UUIDs.

Timestamps use canonical UTC ISO representations.

Revisions are positive safe integers.

Creation begins at revision 1.

Successful modifications increment the revision.

Domain logic must not directly access browser APIs, system
time, random sources or persistence.

Optional fields must have explicit TypeScript semantics.

Persistence schemas must validate runtime values.

## 6. Principal Entity Models

These are conceptual field contracts.

Exact TypeScript signatures, validation limits and lifecycle
transition matrices are finalized in their implementation
batches.

### 6.1 Campaign

Implementation batch: 1.2

Fields:

- id
- name
- description
- approach
- status
- setting
- settingYear (optional)
- startingLocation (optional)
- notes
- archivedFromStatus (conditional)
- createdAt
- updatedAt
- revision

Approaches:

- authored
- emergent
- hybrid

Lifecycle statuses:

- draft
- active
- paused
- completed
- archived

The archivedFromStatus field records the previous non-archived
status when archiving.

A campaign must not contain campaign-specific hardcoded data.

### 6.2 Campaign Participant

Implementation batch: 1.6

Fields:

- id
- campaignId
- name
- alias (optional)
- role (optional)
- participationType
- status
- notes
- createdAt
- updatedAt
- revision

Participation types:

- protagonist
- crew-member
- companion

Participant lifecycle vocabulary will be finalized in 1.6.

Participant status does not implement character health,
combat or death mechanics.

### 6.3 Chapter

Implementation batch: 1.7

Fields:

- id
- campaignId
- title
- description
- position
- status
- notes
- createdAt
- updatedAt
- revision

Lifecycle statuses:

- planned
- in-progress
- completed
- skipped

### 6.4 Mission

Implementation batch: 1.8

Fields:

- id
- campaignId
- chapterId (optional)
- title
- description
- category
- origin
- status
- position
- outcome
- notes
- createdAt
- updatedAt
- revision

Categories:

- main
- side
- gig
- custom

Origins:

- authored
- generated
- mixed

Lifecycle statuses:

- planned
- available
- in-progress
- suspended
- completed
- failed
- abandoned

Changing chapter association preserves mission identity,
objectives, scenes and historical references.

Generated origin does not imply that procedural generation
is implemented during Phase 1.

### 6.5 Objective

Implementation batch: 1.9

Fields:

- id
- campaignId
- missionId
- title
- description
- required
- status
- position
- outcome
- createdAt
- updatedAt
- revision

Lifecycle statuses:

- pending
- in-progress
- completed
- failed
- skipped

Required objectives describe player-defined importance.

They do not enforce automatic mission completion or failure.

### 6.6 Scene

Implementation batch: 1.10

Fields:

- id
- campaignId
- missionId (optional)
- title
- description
- location (optional)
- status
- position
- outcome
- createdAt
- updatedAt
- revision

Lifecycle statuses:

- planned
- in-progress
- resolved
- skipped

Location remains lightweight descriptive data until the
World Database phase.

Scenes are not equivalent to Beat Chart entries.

### 6.7 Session

Implementation batch: 1.11

Fields:

- id
- campaignId
- title
- number
- status
- startedAt (conditional)
- endedAt (conditional)
- summary
- notes
- createdAt
- updatedAt
- revision

Lifecycle statuses:

- planned
- in-progress
- paused
- ended
- cancelled

Session timestamps describe real play time rather than
fictional campaign chronology.

Session-to-mission and session-to-scene associations must
support many-to-many relationships.

Association representation is finalized in batch 1.11.

## 7. Relationship Constraints

Campaigns may have zero or more participants, chapters,
missions, scenes and sessions.

A mission may reference zero or one chapter.

An objective references exactly one mission.

A scene may reference zero or one mission.

A session may reference zero or more missions and scenes.

Every referenced entity must exist and belong to the same
campaign.

A campaign-owned record must not be reassigned to another
campaign through an ordinary edit operation.

Reordering must preserve identifiers.

Ordering scope:

- Chapters: campaign.
- Missions: chapter or standalone campaign group.
- Objectives: mission.
- Scenes: mission or standalone campaign group.
- Sessions: campaign session numbering.

Exact ordering normalization and conflict handling are
defined in the corresponding implementation batches.

## 8. Workspace Context

Conceptual workspace selection:

- selectedCampaignId
- selectedChapterId
- selectedMissionId
- selectedSceneId
- currentSessionId

Each field may be absent when no corresponding selection
exists.

Campaign selection must be persisted.

Campaign-specific narrative selection should be retained
independently when switching between campaigns.

A selected chapter or mission must belong to the selected
campaign.

A selected mission's chapter association must remain
consistent with the workspace context.

A selected scene must belong to the selected campaign and
must be consistent with any selected mission.

Session context must not implicitly alter session lifecycle.

The exact persisted workspace representation is finalized
during application services and workspace integration.

## 9. Persistence Architecture

Current database:

- Name: cyberpunk-red-solo.
- Version: 1.
- Tables: metadata, campaignEvents.

Batch 1.2 introduces pure campaign domain logic.

Batch 1.3 introduces database schema version 2.

Proposed version 2 tables:

- metadata
- campaignEvents
- campaigns

Preserve all existing version 1 records.

Do not modify the historical version 1 migration.

Introduce subsequent tables incrementally.

Every schema expansion must include migration regression
tests.

Repositories must validate stored records.

Persistent updates must check expected revisions within
the relevant transaction.

Repository conflicts must be surfaced explicitly.

Campaign mutations and corresponding event writes must
commit together where required.

Existing campaign events without a campaign record must
not be silently discarded during migration.

No database reset is permitted as an automatic recovery
mechanism.

## 10. Architecture Boundaries

Domain:

- Pure entities.
- Validation.
- Lifecycle transitions.
- Invariants.

Application:

- Repository ports.
- Commands and queries.
- Transaction orchestration.
- Relationship validation.
- Campaign event creation.

Infrastructure:

- Dexie schemas and migrations.
- Repository implementations.
- Runtime record validation.
- Persistent workspace storage.

Presentation:

- Campaign management interfaces.
- Narrative organization.
- Workspace navigation.
- User-facing validation and feedback.

Composition:

- Dependency construction.
- Concrete service wiring.

Zustand must not replace IndexedDB as the authoritative
campaign data store.

## 11. Scope Exclusions

Phase 1 does not implement:

- Dice resolution.
- Skill Checks.
- Oracle resolution.
- Random table engines.
- Procedural mission generation.
- Beat Chart generation.
- Investigations.
- Social challenges.
- Solo Play Clocks.
- Full campaign journal.
- Full Live Play workspace.
- Tactical combat.
- Quick and Dirty Combat.
- Netrunning.
- Full character sheets.
- Inventory and economy.
- Black Chrome content.
- Permanent campaign deletion.

Friday Night Firefight remains a separate application.

## 12. Approved Implementation Sequence

1.1 - Campaign Requirements and Data Model.
1.2 - Campaign Domain.
1.3 - Campaign Persistence.
1.4 - Campaign Application Services.
1.5 - Campaign Management UI.
1.6 - Campaign Participants.
1.7 - Chapters.
1.8 - Missions.
1.9 - Objectives.
1.10 - Scenes.
1.11 - Sessions.
1.12 - Campaign Workspace Integration.
1.13 - Campaign Management Acceptance.

Do not implement later batches prematurely.

## 13. Verification Requirements

Relevant tests must cover:

- Entity creation and validation.
- Lifecycle transitions.
- Invalid lifecycle transitions.
- Stable identifiers.
- Revision updates.
- Stale revision conflicts.
- Campaign isolation.
- Invalid parent references.
- Persistence round trips.
- Database migration preservation.
- Transaction rollback.
- Campaign event integrity.
- Workspace selection restoration.
- Archive and restore behavior.
- Narrative ordering.
- Session independence.
- Application error handling.
- Presentation interactions.
- Architecture dependency boundaries.

Use synthetic test fixtures.

Do not hardcode The Kiji Connection or any other personal
campaign into application defaults.

No arbitrary test-count target is imposed.

## 14. Phase 1 Acceptance Criteria

Phase 1 is complete when:

- Multiple independent campaigns can be created and edited.
- Campaign data survives application reloads.
- Campaign selection survives application reloads.
- Campaigns can be archived and restored safely.
- Participants support individuals and crews.
- Chapters remain optional.
- Missions can exist without chapters.
- Scenes can exist without missions.
- Objectives and scenes can be organized and resolved.
- Sessions remain independent of mission lifecycles.
- Session associations support multiple narrative records.
- Invalid cross-campaign relationships are rejected.
- Stale updates are detected.
- Existing database records survive migrations.
- Relevant automated verification passes.
- Applicable manual acceptance passes.
- The owner formally accepts Phase 1.

Permanent deletion is excluded from these criteria under
the approved scope amendment.

## 15. Outstanding Implementation Decisions

Finalize in the relevant batches:

- Exact field validation limits.
- Complete lifecycle transition matrices.
- Explicit correction and reopening policies.
- Participant status vocabulary.
- Repository method signatures.
- Persistent workspace schema.
- Ordering normalization.
- Session association representation.
- Detailed campaign event vocabulary.
- Presentation layouts and interaction design.

These are bounded implementation decisions, not permission
to change the accepted product scope.

## 16. Authorization

This specification is accepted.

The owner has authorized Phase 1.2 Campaign Domain
implementation.

Subsequent implementation batches require separate
authorization.

No Git commit, dependency installation, database migration
or destructive operation is authorized by this document.
