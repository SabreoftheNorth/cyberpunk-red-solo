
# Cyberpunk RED: Solo Companion
## Project Context

## 1. Project Identity

Name: Cyberpunk RED: Solo Companion

Repository: ~/Documents/Projects/cyberpunk-red-solo

Initial release target: v0.1.0

Application type: Local-first solo tabletop RPG companion

Ruleset: Cyberpunk RED

Primary references:

- Cyberpunk RED Core Rulebook
- Cyberpunk RED Single Player Mode

## 2. Project Vision

Cyberpunk RED: Solo Companion provides a unified environment for
playing Cyberpunk RED without a dedicated Gamemaster.

The application combines campaign management, narrative organization,
Gamemaster emulation, mechanical resolution and persistent world state.

Its purpose is to reduce administrative friction while preserving
the freedom, uncertainty and creativity of tabletop roleplaying.

The application is not:

- A replacement for the Cyberpunk RED rulebooks.
- An autonomous storytelling engine.
- An AI Gamemaster.
- A conventional computer roleplaying game.
- A replacement for Friday Night Firefight.

The player remains responsible for interpreting results, making
decisions and developing the narrative.

## 3. Relationship with Friday Night Firefight

Friday Night Firefight (FNF) is an independent tactical combat
application.

FNF v0.1.0 has been released locally with 2,052 passing automated
tests and completed owner manual acceptance.

Responsibilities of FNF:

- Tactical combat.
- Initiative and turn management.
- Battlefield management.
- Combatant management.
- Combat-related mechanical resolution.

Responsibilities of Solo Companion:

- Campaign management.
- Narrative gameplay.
- Gamemaster emulation.
- Non-combat mechanical resolution.
- Persistent campaign and world information.
- Session organization and documentation.

Both applications must remain independently usable.

Future interoperability may allow structured exchange of campaign,
character, encounter and combat outcome data.

Neither application should directly depend on the other's internal
database or implementation.

Quick and Dirty Combat is deliberately excluded from Solo Companion.

## 4. Target Play Styles

### 4.1 Authored Campaigns

The player prepares narrative structures in advance.

The application supports predefined chapters, missions, objectives,
characters, locations and story developments.

Random mechanics may be used selectively without disrupting
player-authored narrative structures.

### 4.2 Emergent Campaigns

The player discovers the campaign through gameplay.

Oracles, random tables, mission generation and mechanical resolution
provide inspiration and uncertainty.

The application records accepted developments as the campaign evolves.

### 4.3 Hybrid Campaigns

The player combines authored narrative structures with emergent
events and outcomes.

Authored and generated content may coexist within the same campaign,
mission, scene or session.

The application must not impose a single campaign style.

### 4.4 Party Composition

Support both:

- A single protagonist.
- A crew containing multiple Edgerunners.

Do not assume that solo play means controlling only one character.

Full character sheets are deferred, but lightweight participant
records must support initial gameplay requirements.

## 5. Core Gameplay Loop

The application should support the following general gameplay loop:

1. Create or resume a campaign.
2. Prepare or resume a mission.
3. Establish the current scene and objectives.
4. Determine what the characters attempt.
5. Resolve uncertainty using appropriate tools.
6. Interpret mechanical or generated results.
7. Accept, modify or disregard those results.
8. Update campaign and world state.
9. Record relevant developments in the journal.
10. Continue playing or conclude the session.

This is a flexible workflow, not a mandatory sequence.

Players may use individual tools independently.

## 6. Initial Release Scope

### 6.1 Campaign Manager

Provide campaign creation, editing, organization and resumption.

Support:

- Campaign metadata.
- Campaign descriptions and notes.
- Campaign participants.
- Campaign play styles.
- Campaign status.
- Campaign-specific world state.
- Campaign navigation.
- Archiving and controlled deletion.

Multiple campaigns must remain isolated from one another.

### 6.2 Narrative Organization

Support the following concepts:

- Chapters.
- Missions.
- Objectives.
- Scenes.
- Sessions.

Chapters organize larger narrative developments.

Missions represent adventures, jobs or other meaningful narrative
units.

Objectives represent intended accomplishments.

Scenes represent individual narrative situations.

Sessions represent actual periods of play.

A session may span multiple scenes or missions.

A mission may span multiple sessions.

Chapters should be optional for campaigns that do not require them.

Narrative structure must not force linear progression.

### 6.3 Dice and Skill Checks

Provide reusable dice resolution capabilities.

Support:

- Automatic dice rolls.
- Manual dice input.
- Deterministic test inputs.
- Cyberpunk RED Skill Checks.
- Difficulty Value resolution.
- Opposed Checks.
- Applicable critical roll behavior.
- Applicable modifiers.
- Mechanical result breakdowns.
- Recorded roll history.

The exact mechanical behavior must be verified against the
Cyberpunk RED Core Rulebook before implementation.

Full character sheets are not required for initial Skill Checks.

The player must be able to provide relevant values manually.

### 6.4 Solo Oracle

Implement the three question categories described in Single Player
Mode:

- Check Questions.
- Closed Questions.
- Open Questions.

Check Questions use the appropriate Cyberpunk RED mechanics.

Closed Questions use the sourcebook's probability-based Oracle.

Open Questions use relevant random lists and tables to generate
interpretive prompts.

Support:

- Question entry.
- Probability selection where applicable.
- Automatic and manual resolution.
- Mechanical result recording.
- Player interpretation.
- Result acceptance, modification or rejection.

Generated results must not automatically become campaign facts.

### 6.5 Random Tables

Provide a reusable random table engine.

Support:

- Versioned table definitions.
- Sourcebook references.
- Dice-based selection.
- Roll ranges.
- References to other tables where required.
- Manual result selection.
- Automatic and manual rolls.
- User-created tables.
- Result history.
- Content pack validation.

Keep table execution independent of table presentation.

Do not hardcode individual sourcebook tables into UI components.

### 6.6 Mission Builder

The [Phase 4 specification](docs/phase-4/PHASE_4_1.md) governs §§6.6–6.7.
The player authors and interprets all narrative outcomes. AI-driven
story generation is excluded. Standalone preparation can be copied
explicitly into a campaign. Mission-local references remain local.

Assist players in preparing or discovering missions.

Support:

- Player-authored missions.
- Randomly generated mission prompts.
- Hybrid mission preparation.
- Editable mission details.
- Relevant NPC and faction references.
- Locations.
- Objectives.
- Complications.
- Narrative notes.

The [rules register](RULES_REFERENCE.md#84-mission-builder) records verified
procedures. Builder Notes supports mission-local NPC, faction and location
references. They are copied with new IDs and reviewed at acceptance.

Generated mission drafts must remain editable before acceptance.

### 6.7 Beat Charts

Provide tools for organizing mission Beats according to the
applicable sourcebook guidance.

Support:

- Authored Beat Charts.
- Random Beat generation.
- Editable Beat sequences.
- Narrative progression.
- Branching or alternative developments.
- Beat completion tracking.

Do not assume every mission requires a Beat Chart.

Beat Charts assist narrative planning and progression rather than
automatically controlling the story.

### 6.8 World Database

Maintain persistent campaign information.

Initial entity categories:

- NPCs.
- Factions.
- Locations.
- Relationships.
- Clues.

Support:

- Stable entity identifiers.
- Descriptions and notes.
- Relationships between entities.
- Campaign-specific information.
- Search and filtering.
- References from missions, scenes and journal entries.
- Player-authored and generated records.

World records must remain independent of individual missions so
they can be reused throughout a campaign.

### 6.9 Investigations

Implement investigation tools based on Single Player Mode.

Support:

- Investigation goals.
- Planned or emergent discoveries.
- Relevant Skill Checks.
- Difficulty Values and Opposed Checks.
- Success and failure tracking.
- Clue discovery.
- Complications.
- Fail-forward opportunities.
- Player-controlled narrative resolution.

Do not automatically prevent campaign progression because an
investigation fails.

Preserve the player's ability to choose alternative developments.

### 6.10 Social Challenges

Implement social challenge tools based on Single Player Mode.

Support appropriate interaction complexity for:

- Background Characters.
- Supporting Characters.
- Key Characters.

Provide relevant Skill Check resolution, challenge tracking and
narrative outcome recording.

Do not introduce a universal numerical relationship or reputation
system as an official Cyberpunk RED mechanic.

### 6.11 Solo Play Clocks

Implement the Solo Play Clock mechanics described in Single Player
Mode.

Support:

- Clock creation.
- Defined triggering conditions.
- Defined consequences.
- Automatic and manual dice resolution.
- Progress tracking.
- Multiple active clocks.
- Player-controlled consequence application.

Verify the actual sourcebook procedure before implementing clock
resolution.

Do not substitute generic progress-clock mechanics from unrelated
tabletop RPG systems.

### 6.12 Campaign Journal

Provide persistent narrative and gameplay records.

Support:

- Session notes.
- Narrative entries.
- Mechanical results.
- Oracle interpretations.
- Mission developments.
- Character and world references.
- Chronological browsing.
- Markdown export.

Automatically recorded mechanical activity must remain distinguishable
from player-authored narrative entries.

The journal should not require the player to document every action.

### 6.13 Live Play Workspace

Provide an integrated workspace for active gameplay.

Bring together relevant information and operations from:

- Current campaign.
- Current mission.
- Active objectives.
- Current scene.
- Session information.
- Dice and Skill Checks.
- Oracle.
- Random Tables.
- Active investigations.
- Social Challenges.
- Solo Play Clocks.
- World Database.
- Campaign Journal.

The workspace should minimize unnecessary navigation during play.

Individual modules must remain independently accessible.

### 6.14 Persistence and Data Management

Provide local-first persistence.

Support:

- Campaign saving and loading.
- Versioned database schemas.
- Validated import and export.
- Backup creation.
- Backup restoration.
- Migration handling.
- Recovery from invalid or incompatible data.
- Explicit confirmation of destructive operations.

The application must not require an account, internet connection
or external service for normal gameplay.

## 7. Deferred Features

The following features are outside the v0.1.0 implementation scope.

### 7.1 Character Management

- Full character sheets.
- Character creation.
- Character progression.
- Improvement Points.
- Lifepath management.
- Complete Role Ability implementation.

### 7.2 Equipment and Economy

- Inventory management.
- Equipment management.
- Economy and banking.
- Shops and vendors.
- Night Markets.
- Fixer and Gig Manager.

### 7.3 Lifestyle and Cyberware

- Ripperdoc services.
- Cyberware installation.
- Housing.
- Lifestyle expenses.
- Downtime systems.

### 7.4 Expansion Content

- Black Chrome content packs.
- Additional sourcebook content.
- Additional optional mechanics.

### 7.5 External Integration

- FNF interoperability.
- Shared character exchange.
- Combat encounter exchange.
- Combat outcome import.

### 7.6 Netrunning

- NET Architecture management.
- Netrunning mechanical resolution.
- Programs and Black ICE.
- Quick and Dirty Netrunning.

These features must not be implemented prematurely.

Architectural boundaries should accommodate future expansion
without requiring speculative implementations.

## 8. Technical Architecture

Use a modular monolith.

Organize responsibilities into the following layers:

### 8.1 Domain

Contains:

- Entities and value objects.
- Gameplay rules.
- Domain invariants.
- Mechanical resolution.
- Domain-level operations.

The domain must not depend on React, Zustand, Dexie or browser APIs.

### 8.2 Application

Contains:

- Application use cases.
- Explicit application commands.
- Workflow coordination.
- Persistence interfaces.
- Campaign event coordination.

The application layer coordinates domain operations without
embedding presentation concerns.

### 8.3 Presentation

Contains:

- React components.
- Application navigation.
- Feature interfaces.
- Workspace layouts.
- Forms.
- Presentation state.

Presentation components must not independently implement
authoritative gameplay mechanics.

### 8.4 Infrastructure

Contains:

- IndexedDB persistence.
- Dexie database implementations.
- Repository implementations.
- Schema migrations.
- Import and export adapters.
- Browser-specific services.

Infrastructure implements technical capabilities required by the
application.

### 8.5 Content

Contains:

- Versioned content pack definitions.
- Random table definitions.
- Rules reference metadata.
- Content validation.
- Content loading.

Content must remain distinguishable from executable mechanics
and campaign-specific state.

## 9. Proposed Technology Stack

- React: presentation framework.
- TypeScript: application language.
- Vite: development and build tooling.
- Tailwind CSS: styling.
- Zustand: presentation and application-facing state.
- Dexie: IndexedDB access.
- Zod: runtime data validation.
- Vitest: automated testing.
- JSON: structured content and exchange formats.
- Markdown: journal export and project documentation.
- Git: version control.

PWA support is deferred.

Dependency versions and supporting tooling must be evaluated during
Phase 0 architectural planning.

## 10. Data Architecture Principles

Use stable entity identifiers.

Use explicit campaign ownership for campaign-specific records.

Use versioned schemas for persisted data.

Use versioned contracts for imported and exported data.

Keep generated suggestions separate from accepted campaign facts.

Record sufficient mechanical information to explain results.

Use shared campaign events where appropriate to coordinate
cross-module behavior.

Shared campaign events do not require full event sourcing.

Define clear ownership of persisted state.

Avoid maintaining multiple conflicting authoritative copies
of campaign data.

Preserve data integrity during multi-record operations.

Do not introduce automatic destructive migrations.

## 11. Rules Fidelity and Provenance

Distinguish between:

- Official mechanics.
- Official optional mechanics.
- Application conventions.
- House rules.

Verify mechanics against the actual sourcebooks before implementation.

Maintain sourcebook references in RULES_REFERENCE.md and relevant
implementation documentation.

Application conventions must not be presented as official rules.

House rules require explicit owner approval.

The application must preserve player control over the use and
interpretation of official optional mechanics.

## 12. User Experience Direction

The application should feel like a dedicated gameplay environment
rather than a collection of unrelated administrative forms.

Prioritize:

- Clear information hierarchy.
- Fast access to frequently used gameplay tools.
- Consistent interaction patterns.
- Readable mechanical breakdowns.
- Low-friction narrative recording.
- Easy campaign resumption.
- Keyboard-friendly interactions.
- Clear feedback and recoverable errors.
- Accessibility.
- Desktop-oriented gameplay with adaptable layouts.

The visual identity should reflect the Time of the Red without
compromising readability or usability.

Detailed visual design remains subject to owner approval.

Do not directly copy the interface of Cyberpunk 2077 or FNF.

## 13. Non-Functional Requirements

### Reliability

Campaign information must persist reliably between sessions.

### Privacy

Campaign data remains local by default.

### Offline Operation

Normal gameplay must not depend on remote services.

### Maintainability

Gameplay mechanics must be independently testable.

### Extensibility

Future modules should integrate through established architectural
boundaries.

### Performance

Routine gameplay operations should remain responsive without
unnecessary processing or rendering.

### Portability

Campaign information must be exportable through documented,
versioned formats.

### Transparency

The player must be able to understand how mechanical results
were produced.

## 14. Initial Release Acceptance

Version 0.1.0 is considered ready only when:

- All approved initial-release modules are implemented.
- Relevant mechanics have been verified against sourcebooks.
- Campaign data persists correctly.
- Authored, emergent and hybrid play are supported.
- Single protagonists and crews are supported.
- Automatic and manual dice workflows function correctly.
- Backup and recovery workflows are verified.
- Import and export contracts are validated.
- Normal gameplay does not require external services.
- Automated verification passes.
- Known limitations are documented.
- Owner manual acceptance is complete.

Detailed implementation milestones and acceptance criteria belong
in ROADMAP.md.

## 15. Project Governance

AGENTS.md defines development instructions.

PROJECT_CONTEXT.md defines product requirements and constraints.

ROADMAP.md defines implementation sequencing.

RULES_REFERENCE.md defines rules provenance and verification.

DEVELOPMENT_LOG.md records implementation history and decisions.

START_HERE.md provides the current development entry point.

Changes to established product scope or architectural constraints
require owner approval.

## Phase 0 Foundation Implementation Snapshot

Snapshot date: 2026-12-30

Application version: 0.1.0-dev.0

All nine Phase 0.4 implementation batches are accepted.
Phase 0.5 final foundation acceptance is complete.

This snapshot supersedes earlier descriptions of the repository
as uninitialized or containing documentation only.

### Verified Technology Baseline

| Technology | Installed Version |
| --- | --- |
| Node.js | 26.15.1 |
| npm | 12.2.3 |
| React | 19.3.1 |
| React DOM | 19.3.1 |
| TypeScript | 5.9.3 |
| Vite | 8.4.6 |
| Tailwind CSS | 4.3.5 |
| Zustand | 5.1.1 |
| Dexie | 4.4.7 |
| Zod | 4.6.7 |
| React Router DOM | 7.18.8 |
| Lucide React | 1.97.0 |
| Vitest | 5.1.2 |
| ESLint | 9.39.5 |
| Prettier | 3.10.3 |

The package lockfile remains the authoritative dependency
resolution record.

TypeScript 5.9.3 is intentionally pinned because the original
TypeScript 7 installation was incompatible with the selected
TypeScript ESLint tooling.

### Implemented Architecture

The application uses a layer-first modular monolith.

- Domain: shared framework-independent domain primitives.
- Application: commands, queries, execution contexts, ports,
  application errors and campaign events.
- Infrastructure: IndexedDB persistence, Dexie repositories,
  runtime schemas, transactions and system adapters.
- Content: reserved architectural layer for future content packs.
- Presentation: React components, routes, features, layouts,
  workspace state and styles.
- Composition: dependency construction and application startup.

The composition layer is responsible for connecting concrete
infrastructure implementations to application-facing contracts.

Architecture policy is enforced through ESLint restrictions
and automated source dependency inspection.

### Implemented Domain Foundation

- Branded UUID entity identifiers.
- Canonical UTC timestamps.
- Entity metadata and revision tracking.
- Campaign ownership validation.
- Typed domain errors.
- Result-based operation outcomes.
- Shared text, number and choice validation.

### Implemented Application Foundation

- Command and query contracts.
- Typed application errors and results.
- Operation and campaign execution contexts.
- Clock, identifier and randomness ports.
- Transaction port.
- Versioned campaign event envelopes.
- Campaign event construction and repository contracts.
- Deterministic dependency fixtures for automated tests.

### Implemented Persistence Foundation

Database name: cyberpunk-red-solo

Database schema version: 1

Current tables:

- metadata
- campaignEvents

Implemented capabilities:

- Runtime record validation.
- Database initialization and status inspection.
- Transactional operations and rollback.
- Campaign event persistence and retrieval.
- Typed persistence failure reporting.
- Startup failure handling and retry.

No campaign entity repository exists yet.

No backup, restoration or external campaign import workflow
exists yet.

### Implemented Presentation Foundation

The visual identity uses charcoal surfaces, restrained signal-red
accents, amber warnings and muted semantic status colors.

The interface is desktop-oriented with responsive navigation.

Implemented presentation capabilities:

- Shared design tokens.
- Reusable buttons, panels, badges and status indicators.
- Accessible form controls and validation feedback.
- Progress indicators.
- Empty, loading and error states.
- Native dialog-based overlays.
- Responsive application shell.
- Collapsible desktop sidebar.
- Mobile navigation.
- Hash-based application routing.
- Unknown-route recovery.
- Temporary workspace display preferences.
- Development-only design system showcase.

The application shell contains module entry points for:

- Overview.
- Campaign Manager.
- Missions.
- Live Play.
- Journal.
- World Database.
- Oracle.
- Dice and Checks.
- Random Tables.
- Challenges.
- Clocks.
- Settings.

Planned gameplay modules remain explicit placeholders.

The Overview and Settings interfaces are functional foundation
interfaces, not evidence of implemented campaign gameplay.

### Development and Production Environments

Development server:

http://127.0.0.1:5173

Production preview:

http://127.0.0.1:4173

IndexedDB is origin-specific. Development and preview databases
are independent because their ports differ.

The application is local-first but does not yet provide
service-worker-based offline installation.

### Confirmed Quality Baseline

Audit date: 2026-12-30

- Automated tests: 564 passed.
- Test files: 40 passed.
- TypeScript: passed.
- ESLint: passed with zero warnings and errors.
- Production build: passed.
- Formatting: passed.
- npm audit: zero reported vulnerabilities.

Repository measurements before documentation reconciliation:

- Application source: 5,304 lines.
- Tests and fixtures: 5,617 lines.
- Foundational documentation: 3,870 lines.
- Production output: approximately 504 KB on disk.

These measurements are historical snapshots, not development
targets or guarantees of future security.

### Historical Phase 0 technical debt and known limitations

Current assessment at 3.5 B follows. TD-001 through TD-004 have been
addressed for campaign records by Phase 1 services, relationships,
revision checks and persistent selection. TD-006 is superseded by
schema v10. TD-012 is partially addressed for the specific mechanical
sections listed in RULES_REFERENCE.md. Retain TD-005, TD-007–011
and TD-013–015 for follow-up. See [remaining audit risks](docs/phase-3/RECOVERY.md).
The original register follows.

| ID | Limitation | Proposed Resolution |
| --- | --- | --- |
| TD-001 | Campaign entity and repository absent | Phase 1 |
| TD-002 | Persistent active campaign selection absent | Phase 1 |
| TD-003 | Campaign referential integrity absent | Phase 1 |
| TD-004 | Entity revisions do not enforce concurrent update protection | Phase 1 |
| TD-005 | Transactions currently include all database tables | Review in Phase 1 |
| TD-006 | Only the initial database schema exists | First schema expansion |
| TD-007 | Backup and restoration absent | Phase 8 |
| TD-008 | IndexedDB storage eviction risk | Phase 8 |
| TD-009 | Complete browser end-to-end suite absent | Before v0.1.0 |
| TD-010 | Architecture scanner has incomplete static-analysis coverage | Incremental |
| TD-011 | Comprehensive accessibility audit outstanding | Before v0.1.0 |
| TD-012 | Sourcebook edition and pagination verification incomplete | Before relevant rules implementation |
| TD-013 | JSON event validation has edge cases | Before external imports |
| TD-014 | Identical event timestamps do not guarantee causal ordering | Before ordered event consumers |
| TD-015 | PWA and service-worker installation absent | Future expansion |

Additional implementation boundaries:

- Workspace display preferences are temporary.
- Campaign event records do not yet have enforced campaign
  foreign-key relationships.
- Integration tests use simulated IndexedDB where applicable.
- DOM-based tests do not replace real-browser verification.
- Database readiness indicators reflect startup initialization,
  not continuous storage health monitoring.
- Application version display is currently maintained manually.

These limitations must not be represented as completed features.

Resolution targets are proposed planning guidance and remain
subject to approval during the relevant implementation phase.

### Product Scope Preservation

Friday Night Firefight remains an independent application.

The Solo Companion does not currently implement tactical combat,
Quick and Dirty Combat, Netrunning, full character sheets,
inventory, economy or Black Chrome content.

No campaign-specific narrative or character data is hardcoded.

Authored, emergent and hybrid campaigns remain supported
product requirements rather than implemented campaign features.

## Formal Phase 0 Acceptance

Date: 2026-12-30

Owner confirmation: Weak Kingsley.

Phase 0.5 is accepted. All Phase 0 milestones are complete.

The owner has approved the thirteen-batch Phase 1 roadmap
and authorized the final Phase 0 documentation checkpoint commit.

Confirmed foundation baseline:

- 564 passing tests across 40 test files.
- TypeScript compilation passed.
- ESLint passed with zero errors and warnings.
- Production build passed.
- Formatting verification passed.
- Git whitespace validation passed.
- npm audit reported zero vulnerabilities.
- Applicable manual acceptance was confirmed by the owner.

Application version remains 0.1.0-dev.0.

This is a foundation milestone, not the v0.1.0 release.

The next milestone is Phase 1.1 - Campaign Requirements
and Data Model.

Phase 1 source-code implementation requires subsequent
approval of the relevant requirements and implementation batch.

Known technical limitations and outstanding sourcebook
verification remain documented and are not waived by acceptance.

## Phase 1.1 Campaign Architecture Specification

The proposed campaign data model and integrity requirements
are documented in:

    docs/phase-1/CAMPAIGN_REQUIREMENTS.md

The specification covers campaign ownership, narrative
organization, lifecycle management, workspace selection,
persistence and migration requirements.

Status: Accepted by the owner.

## Phase 1.2 Campaign Domain Implementation

Status: Accepted by the owner.

Implementation contract:

    docs/phase-1/CAMPAIGN_DOMAIN.md

The campaign domain now provides typed entity contracts,
validation, creation, editing, lifecycle transitions,
archiving and restoration.

All operations preserve domain independence and use
caller-supplied identifiers and timestamps.

Persistent campaign storage, repository conflict
detection and workspace selection remain outstanding.

Database schema version remains 1.

## Phase 1.3 Campaign Persistence Implementation

Status: Implemented, pending final acceptance.

Implementation contract:

    docs/phase-1/CAMPAIGN_PERSISTENCE.md

Database version 2 introduces persistent campaigns.

Campaign repository operations and optimistic revision
protection are implemented.

Production transaction integration supports atomic
campaign and event writes.

Application services and workspace selection remain
outstanding.

## Phase 1.3 Acceptance and Phase 1.4 Authorization

Phase 1.3 Campaign Persistence is formally accepted
by the owner.

Final verification:

- 860 passing tests across 48 test files.
- Type checking, linting, build and formatting passed.
- Git whitespace validation passed.
- Database logical version 2.
- All seven manual browser acceptance checks completed.

Phase 1.4 Campaign Application Services is authorized.

Campaign domain operations, repository contracts and
transactional integrity must be preserved.

Permanent deletion remains deferred.

No Git commit has been authorized.

## Phase 1.4 Campaign Application Services Implementation

Status: Implemented, pending final acceptance.

Campaign application commands, queries, transactional
events, revision protection and persistent workspace
selection are implemented.

Production composition exposes campaignServices and
workspaceSelection.

Database version remains 2.

Campaign selection is independent of lifecycle status.
Archiving the selected campaign clears selection atomically.

Remaining limitations include simulated IndexedDB testing,
broad transaction scope, in-memory filtering and deferred
presentation integration.

## Phase 1.4 Acceptance and Phase 1.5 Authorization

Phase 1.4 accepted by the owner.

Final verification:
- 1000 passing tests across 56 test files.
- All seven manual regression checks passed.
- Database version remains 2.
- No new dependencies or Git commits.

Phase 1.5 Campaign Management UI is authorized.

## Phase 1.5 Acceptance

Phase 1.5 (Campaign Management UI) is accepted.

Campaign creation, editing, lifecycle management, library filtering,
persistent selection, and shell integration are operational.

Verification: 1023 passing tests across 58 files.
Full verification and owner browser acceptance passed.

Implementation reference:
`docs/phase-1/CAMPAIGN_MANAGEMENT_UI.md`

Next batch: Phase 1.6 — Campaign Participants.

## Phase 1.6 Acceptance

Campaign participants are implemented and accepted.

Database version: 3.
Verification baseline: 1,130 tests across 63 files.

Participant records are campaign-scoped, revisioned and managed
through the Campaign Manager roster dialog. Archived campaigns
remain readable but reject participant mutations.

See docs/phase-1/CAMPAIGN_PARTICIPANTS.md for implementation
details and known limitations.

## Phase 1.7 Acceptance

Campaign chapters are implemented and accepted.

Database version: 4.
Verification baseline: 1,217 tests across 68 files.

Chapters are optional, campaign-scoped, revisioned and explicitly
ordered. Narrative status changes remain under player control.

See docs/phase-1/CAMPAIGN_CHAPTERS.md.

### Phase 1.8 — Missions acceptance (2026-12-31)

Phase 1.8 is accepted. Mission domain, persistence, application
services and management UI are implemented and verified.

Baseline: 1386 passing tests across 73 files, database version 5.
All ten owner manual acceptance checks passed.

Mission lifecycle and organization are application conventions.
Procedural mission generation remains deferred to Phase 4.

Reference: `docs/phase-1/CAMPAIGN_MISSIONS.md`.

Next: Phase 1.9 — Objectives.

## Phase 1.9 - Objectives acceptance

Accepted on 2026-12-31.
Database version 6. All 1514 tests across 78 files passed.
Owner manual acceptance completed successfully.
See docs/phase-1/CAMPAIGN_OBJECTIVES.md.

Next batch: Phase 1.10 - Scenes.

### Scene management baseline

Phase 1.10 accepted. Scenes support optional mission assignment,
optional location, explicit ordering and reversible lifecycle
transitions. Scene resolution does not automatically advance
missions. Database schema version 7 is the current baseline.

## Phase 1.11 checkpoint — 2026-12-31

Campaign Sessions accepted. Database v8.
1741 tests across 89 files passed full verification.
Owner manual acceptance: 12/12.
See docs/phase-1/CAMPAIGN_SESSIONS.md for implementation,
application conventions and deferred work.

Next: Phase 1.12 — Campaign Workspace Integration.


## Phase 1.12–1.13 Consolidated Checkpoint

- Phase 1.12 accepted: manual acceptance 12/12.
- All Phase 1 implementation batches accepted.
- Verification baseline: 1,753 tests across 91 files.
- Database schema version 8.
- Workspace selection is an application convention.
- Phase 1.13 accepted. Phase 1 complete.

See `docs/phase-1/CAMPAIGN_WORKSPACE.md` and
`docs/phase-1/PHASE_1_ACCEPTANCE.md`.

Next: Phase 2 — Dice, Skill Checks and Closed Questions Oracle.


## Historical Phase 2 verification and handoff

Date: 2026-12-31

Phase 2 implementation and automated verification complete.

- 2368 passing tests across 99 test files.
- Production build: 474 ms.
- Database schema version 9.

Reference: docs/phase-2/PHASE_2_ACCEPTANCE.md

Owner acceptance was pending at this checkpoint. The owner subsequently
confirmed Phase 2 functional acceptance. See the current handoff below.

This entry supersedes earlier conflicting milestone statements.
Existing architectural and rules constraints remain applicable.
No additional Git commit is authorized.

## Current handoff · 2027-01-02 · Phase 4 formally accepted

The owner confirmed “Weak Kingsley” for [Phase 4](docs/phase-4/PHASE_4_6.md),
including Mission Builder, Beat Charts, Standalone Play and workspace integration.
Phases 0–4 are accepted. The verified baseline is 0.1.0-dev.0, IndexedDB
v12 and 2,585 passing tests across 113 files. Preserve the documented
limitations, private library and design archive. AI storytelling stays
excluded. The owner authorized the local Phase 4 checkpoint only.
No push or Phase 5 work is authorized.
