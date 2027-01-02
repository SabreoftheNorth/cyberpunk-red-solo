
# Cyberpunk RED: Solo Companion
## Development Roadmap

## 1. Roadmap Overview

Initial release target: v0.1.0

Development model: Incremental, phase-based implementation.

The initial release establishes a complete local-first environment
for solo Cyberpunk RED gameplay outside tactical combat.

Friday Night Firefight (FNF) remains a separate application.

Each phase must be divided into manageable implementation batches
where appropriate.

The project owner must approve each implementation batch and its
acceptance before development proceeds.

This roadmap defines implementation direction, not authorization
to implement every listed feature immediately.

## 2. Current Status

Current version: 0.1.0-dev.0
Current phase: Phase 4
Current milestone: Phase 4.6 · Phase 4 accepted

See the [Phase 4 coverage matrix and final checks](docs/phase-4/PHASE_4_6.md).
See [application-wide recovery](docs/phase-3/RECOVERY.md) for the
accepted visual recovery through F. The [3.6 report](docs/phase-3/PHASE_3_6.md)
tracks the four authorized follow-up items and the manual checklist.

| Phase | Description | Status |
| --- | --- | --- |
| 0 | Project Foundations | Complete |
| 1 | Campaign Management | Accepted |
| 2 | Dice, Skill Checks and Closed Questions | Accepted |
| 3 | Random Tables, Open Questions and Content Packs | Accepted |
| 4 | Mission Builder and Beat Charts | Accepted |
| 5 | World Database | Pending |
| 6 | Investigations, Social Challenges and Clocks | Pending |
| 7 | Campaign Journal and Live Play Workspace | Pending |
| 8 | Backup, Recovery and Release Stabilization | Pending |

Implementation history and acceptance records belong in
DEVELOPMENT_LOG.md.

## 3. Phase 0 - Project Foundations

### Objective

Establish project governance, architecture, development tooling
and a reliable application foundation.

### Phase 0.1 - Repository Preparation

Status: Complete

- Create independent Solo Companion repository.
- Initialize Git on the main branch.
- Create .gitignore.
- Create references/ directory.
- Add private sourcebook PDFs.
- Verify private references are excluded from Git.

### Phase 0.2 - Foundational Documentation

Status: Accepted

Prepare and accept:

- AGENTS.md
- PROJECT_CONTEXT.md
- ROADMAP.md
- RULES_REFERENCE.md
- DEVELOPMENT_LOG.md
- START_HERE.md

### Phase 0.3 - Architectural Planning

Status: Accepted

Architectural planning established:

- Dependency selection and version compatibility.
- Repository and source directory structure.
- Module ownership and dependency boundaries.
- Domain and application architecture.
- Persistence architecture.
- Stable entity identifier strategy.
- Schema versioning strategy.
- Application command conventions.
- Campaign event conventions.
- Content pack architecture.
- Testing strategy.
- Error handling conventions.
- Application shell and navigation structure.
- Incremental Phase 0 implementation batches.

Identify architectural risks and unresolved decisions.

Do not initialize application dependencies or implement source code
during architectural planning.

### Phase 0.4 - Foundation Implementation

Status: Accepted

Implement the approved architectural foundation incrementally.

Expected scope:

- React and TypeScript initialization.
- Vite configuration.
- Tailwind CSS configuration.
- Zustand integration.
- Dexie and IndexedDB foundation.
- Zod validation foundation.
- Vitest configuration.
- Linting and type-checking configuration.
- Approved source directory structure.
- Shared architectural primitives.
- Application shell.
- Navigation foundation.
- Reusable presentation primitives.
- Error handling foundation.
- Initial persistence verification.
- Automated architecture and infrastructure tests.

Do not implement Phase 1 gameplay functionality prematurely.

### Phase 0.5 - Foundation Acceptance

Status: Accepted

Acceptance criteria:

- Approved architecture is implemented.
- Development server starts successfully.
- Application shell renders correctly.
- Navigation foundation functions correctly.
- Initial persistence infrastructure is verified.
- Automated tests pass.
- Lint checks pass.
- Type checks pass.
- Production build succeeds.
- Private references remain excluded from Git.
- Owner manual acceptance is complete.
- Documentation reflects the actual repository.
- Git commit is explicitly authorized.

## 4. Phase 1 - Campaign Management

### Objective

Establish persistent campaign state and narrative organization.

### Scope

- Campaign entity and lifecycle.
- Campaign creation and editing.
- Campaign selection and resumption.
- Campaign archiving and controlled deletion.
- Lightweight participant records.
- Single-protagonist and crew support.
- Chapters.
- Missions.
- Objectives.
- Scenes.
- Sessions.
- Narrative status and progression.
- Campaign-specific persistence.
- Campaign repository implementations.
- Campaign application commands.
- Campaign event foundation.
- Campaign management interfaces.

### Dependencies

- Accepted Phase 0 foundation.

### Acceptance Criteria

- Multiple campaigns can coexist independently.
- Campaign data survives application reloads.
- Campaign participants support individuals and crews.
- Chapters are optional.
- Missions and sessions support independent lifecycles.
- Objectives and scenes can be organized and updated.
- Authored and non-linear campaign structures are supported.
- Invalid entity relationships are prevented or handled explicitly.
- Destructive operations require appropriate confirmation.
- Relevant persistence and domain tests pass.

## 5. Phase 2 - Dice, Skill Checks and Closed Questions

### Objective

Establish reusable mechanical resolution and the first Solo Oracle
capabilities.

### Scope

- Reusable dice engine.
- Automatic dice rolls.
- Manual dice input.
- Deterministic random sources for testing.
- Cyberpunk RED Skill Checks.
- Difficulty Value resolution.
- Opposed Checks.
- Applicable critical roll behavior.
- Applicable modifiers.
- Luck handling where relevant to approved checks.
- Mechanical result breakdowns.
- Roll history.
- Check Questions.
- Closed Question Oracle.
- Probability categories.
- Applicable Oracle modifiers.
- Oracle interpretation and acceptance.
- Mechanical resolution interfaces.

### Dependencies

- Phase 0 foundation.
- Phase 1 campaign persistence.
- Verified Core Rulebook and Single Player Mode mechanics.

### Acceptance Criteria

- Dice mechanics are independently testable.
- Manual and automatic resolution follow the same verified rules.
- Critical roll behavior matches the applicable sourcebook.
- Skill Checks and Opposed Checks resolve correctly.
- Closed Questions use the verified Oracle procedure.
- Players can resolve checks without full character sheets.
- Generated results do not automatically establish campaign facts.
- Mechanical history remains distinguishable from narrative history.
- Rules provenance is documented.

## 6. Phase 3 - Random Tables, Open Questions and Content Packs

### Objective

Establish reusable procedural content generation.

Phase 3.5 D includes the complete supported private Single Player Mode
table library and an inventory of unsupported procedures. The [D review](docs/phase-3/PHASE_3_5_D.md) records local
verification of the 1d100 trio and remaining library. Keep private material out of Git and separate from original
starter content. See [private pack requirements](docs/phase-3/RECOVERY.md).

### Scope

- Random table domain model.
- Dice-based table selection.
- Roll ranges.
- Nested table references where required.
- Manual table result selection.
- Automatic and manual table rolls.
- Table result history.
- Versioned JSON content packs.
- Content pack validation.
- Content pack loading.
- User-created random tables.
- Open Question Oracle.
- Interpretive prompts.
- Result acceptance, modification and rejection.
- Random table and content pack interfaces.

### Dependencies

- Phase 2 dice engine.
- Verified Single Player Mode procedures.

### Acceptance Criteria

- Tables execute independently of presentation components.
- Valid tables resolve results correctly.
- Invalid tables produce recoverable validation errors.
- Circular or invalid table references are handled safely.
- User-created tables can be persisted and reused.
- Open Questions produce interpretable prompts.
- Players retain control over generated results.
- Content packs are versioned and validated.
- Content provenance is recorded.
- Content distribution respects applicable permissions.

## 7. Phase 4 - Mission Builder and Beat Charts

### Objective

Support authored, emergent and hybrid mission preparation.

### Scope

- Mission Builder.
- Sourcebook-based mission generation.
- Player-authored mission preparation.
- Hybrid mission preparation.
- Editable mission drafts.
- Mission objectives.
- Mission complications.
- Mission-related NPC and location references.
- Beat Chart domain model.
- Sourcebook-based Beat generation.
- Authored Beat Charts.
- Beat sequence management.
- Alternative narrative developments.
- Beat completion tracking.
- Mission preparation interfaces.

### Dependencies

- Phase 1 narrative organization.
- Phase 2 mechanical resolution.
- Phase 3 random table engine.
- Verified mission generation and Beat Chart procedures.

### Acceptance Criteria

- Missions can be authored without random generation.
- Missions can be generated using verified procedures.
- Generated mission drafts remain editable.
- Mission drafts require explicit acceptance.
- Beat Charts support authored and generated content.
- Beat Charts remain optional.
- Narrative progression is not forced by generated Beats.
- Mission data persists correctly.

Full World Database integration is deferred until Phase 5.

Do not implement a duplicate NPC or location database in Phase 4.

The owner approved mission-local names and notes with optional scene
links, persistent standalone drafts copied by explicit action, one optional
chart per mission and alternatives at each position. See the
[approved sequence and acceptance criteria](docs/phase-4/PHASE_4_1.md).
The owner authorized the [v12 migration](docs/phase-4/PHASE_4_4_B.md) at 4.4 B.

## 8. Phase 5 - World Database

### Objective

Establish persistent, reusable campaign world information.

### Scope

- NPC records.
- Faction records.
- Location records.
- Relationship records.
- Clue records.
- Stable entity identifiers.
- Entity descriptions and notes.
- Campaign-specific ownership.
- Entity search and filtering.
- Relationship navigation.
- Mission and scene references.
- Integration with Mission Builder.
- Integration with Beat Charts.
- World Database interfaces.

### Dependencies

- Phase 1 campaign domain.
- Phase 4 mission preparation.

### Acceptance Criteria

- World entities can be created, edited and retrieved.
- World records remain reusable across missions.
- Entity relationships remain consistent.
- Campaign-specific records remain isolated.
- References use stable identifiers.
- Referenced entity deletion is handled safely.
- Mission Builder integrates with world records.
- No full character sheet implementation is introduced.

## 9. Phase 6 - Investigations, Social Challenges and Solo Play Clocks

### Objective

Implement the remaining major non-combat solo gameplay systems.

### Phase 6A - Investigations

Expected scope:

- Investigation goals.
- Investigation state.
- Relevant Skill Checks.
- Difficulty Values and Opposed Checks.
- Success and failure tracking.
- Clue discovery.
- Complications.
- Player-controlled narrative outcomes.
- Fail-forward support where appropriate.

### Phase 6B - Social Challenges

Expected scope:

- Background Character interactions.
- Supporting Character interactions.
- Key Character interactions.
- Applicable Skill Checks.
- Social challenge state.
- Mechanical result tracking.
- Narrative outcome recording.

### Phase 6C - Solo Play Clocks

Expected scope:

- Clock definitions.
- Triggering conditions.
- Sourcebook-based clock resolution.
- Automatic and manual dice resolution.
- Clock progress.
- Defined consequences.
- Multiple active clocks.
- Player-controlled consequence application.

### Dependencies

- Phase 2 mechanical resolution.
- Phase 3 random table engine.
- Phase 5 World Database.
- Verified Single Player Mode procedures.

### Acceptance Criteria

- Each gameplay system follows its verified sourcebook procedure.
- Mechanical resolution remains independent of presentation.
- Investigation failure does not automatically terminate a campaign.
- Social Challenges preserve appropriate interaction complexity.
- Solo Play Clocks do not use unrelated generic clock mechanics.
- Players retain authority over narrative consequences.
- Active gameplay state persists correctly.
- All applicable boundary conditions are tested.

The exact implementation sequence within Phase 6 may be refined
during architectural planning.

## 10. Phase 7 - Campaign Journal and Live Play Workspace

### Objective

Unify previously implemented gameplay modules into a practical
environment for active solo play.

### Phase 7A - Campaign Journal

Expected scope:

- Narrative journal entries.
- Session notes.
- Mechanical activity references.
- Oracle interpretations.
- Mission developments.
- World entity references.
- Chronological browsing.
- Markdown journal export.

### Phase 7B - Live Play Workspace

Expected scope:

- Current campaign context.
- Current mission context.
- Active objectives.
- Current scene.
- Session management.
- Dice and Skill Checks.
- Oracle access.
- Random table access.
- Investigation access.
- Social Challenge access.
- Solo Play Clock access.
- World Database access.
- Journal access.
- Campaign resumption workflows.

### Phase 7C - Cross-Module Integration

Expected scope:

- Shared campaign event integration.
- Consistent application commands.
- Cross-module entity navigation.
- Mechanical activity recording.
- Active gameplay state restoration.
- Workspace usability refinement.

### Dependencies

- Accepted Phases 1 through 6.

### Acceptance Criteria

- Players can conduct a complete non-combat gameplay session.
- Frequently used tools are accessible without excessive navigation.
- Journal entries can reference relevant campaign information.
- Mechanical activity and narrative entries remain distinguishable.
- Markdown journal export produces readable output.
- Active gameplay context can be resumed after reload.
- Individual gameplay modules remain independently accessible.
- Authored, emergent and hybrid workflows are manually verified.
- Single-protagonist and crew workflows are manually verified.

## 11. Phase 8 - Backup, Recovery and Release Stabilization

### Objective

Prepare the complete initial release for reliable long-term use.

### Phase 8A - Data Portability

Expected scope:

- Versioned campaign export contracts.
- Campaign import.
- Import validation.
- Identifier conflict handling.
- Import compatibility checks.
- Complete application backup.
- Backup restoration.

### Phase 8B - Recovery and Reliability

Expected scope:

- Database migration verification.
- Invalid data handling.
- Recovery workflows.
- Failed operation handling.
- Destructive operation safeguards.
- Persistence regression testing.
- Data integrity verification.

### Phase 8C - Release Stabilization

Expected scope:

- Cross-module regression testing.
- End-to-end gameplay workflow verification.
- Accessibility review.
- Performance review.
- Offline gameplay verification.
- Interface consistency review.
- Documentation updates.
- Known limitation review.
- Owner manual acceptance.

### Phase 8D - v0.1.0 Release

Expected scope:

- Final automated verification.
- Final repository hygiene review.
- Final acceptance record.
- Release documentation.
- Approved version update.
- Approved Git commit.
- Approved release tag.

### Dependencies

- Accepted Phases 0 through 7.

### Acceptance Criteria

- Complete campaign export and import are verified.
- Backup restoration preserves supported campaign data.
- Invalid imports cannot silently corrupt existing campaigns.
- Database migration behavior is verified.
- Recovery workflows are documented.
- Normal gameplay does not require external services.
- Automated verification passes.
- Owner manual acceptance is complete.
- Known limitations are documented.
- Release authorization is granted.

Offline operation must be verified against the approved deployment
model.

PWA installation and service-worker support are not mandatory
v0.1.0 requirements unless explicitly approved.

## 12. Future Expansion Roadmap

The following are candidate expansion areas.

Their order and release versions are not yet committed.

### Character Management

- Character creation.
- Full character sheets.
- Lifepath.
- Role Abilities.
- Character progression.
- Improvement Points.

### Inventory and Equipment

- Inventory.
- Weapons and armor records.
- Equipment management.
- Ammunition records.
- Item acquisition and disposal.

### Economy and Employment

- Economy and banking.
- Fixer and Gig Manager.
- Job payments.
- Shops and vendors.
- Night Markets.

### Lifestyle and Cyberware

- Housing.
- Lifestyle expenses.
- Downtime.
- Ripperdoc services.
- Cyberware installation.

### Content Expansion

- Black Chrome.
- Additional approved sourcebooks.
- Additional optional mechanics.
- Expanded content packs.

### FNF Interoperability

- Character exchange.
- Encounter exchange.
- Combat outcome import.
- Versioned interoperability contracts.

FNF remains independently usable.

### Netrunning

- NET Architectures.
- Netrunning actions.
- Programs.
- Black ICE.
- Applicable optional Netrunning procedures.

### Platform Enhancements

- PWA support.
- Additional deployment options.
- Improved offline installation.

No deferred feature may be implemented without explicit approval.

## 13. Implementation Batch Protocol

Each implementation batch must follow this lifecycle:

1. Repository inspection.
2. Scope definition.
3. Rules verification where applicable.
4. Implementation planning.
5. Owner approval.
6. Implementation.
7. Automated verification.
8. Implementation report.
9. Owner manual acceptance.
10. Explicit commit authorization.

A batch may not expand into unrelated features.

Failed acceptance returns the batch to implementation or planning.

Do not mark a phase complete merely because its code compiles.

## 14. Standard Verification Gate

Before requesting owner acceptance, run the applicable:

- Automated tests.
- Lint checks.
- Type checks.
- Production build.
- Persistence verification.
- Architecture boundary checks.
- Rules regression tests.
- Git status review.

Report actual verification results.

Do not impose arbitrary automated test-count targets.

Test coverage should reflect behavioral correctness and risk.

## 15. Phase Completion Gate

A phase is complete only when:

- Approved scope is implemented.
- Applicable rules are verified.
- Required automated verification passes.
- Required manual acceptance passes.
- Known limitations are documented.
- Relevant documentation is updated.
- Owner acceptance is recorded.

Implementation completion and owner acceptance are separate states.

Git commits and release tags require explicit authorization.

## 16. Roadmap Change Policy

This roadmap may be refined as implementation reveals new
requirements, dependencies or technical constraints.

Changes must:

- Identify the affected scope.
- Explain the reason.
- Identify relevant dependencies.
- Describe potential risks.
- Receive owner approval.

Do not silently expand the initial release scope.

Prefer completing a reliable initial release over implementing
speculative future features.


## 17. Approved Phase 0 Implementation Amendment

Date: 2026-12-30

Status: Owner Approved

Phase 0.1: Accepted.
Phase 0.2: Accepted.
Phase 0.3: Architecture approved.
Phase 0.4: Accepted.
Phase 0.5: Accepted.

Phase 0.4 is divided into the following implementation batches:

| Batch | Description |
| --- | --- |
| 0.4.1 | Project Initialization |
| 0.4.2 | Development Tooling |
| 0.4.3 | Architecture Foundation |
| 0.4.4 | Shared Domain Primitives |
| 0.4.5 | Application Foundation |
| 0.4.6 | Persistence Foundation |
| 0.4.7 | Presentation Foundation |
| 0.4.8 | Application Shell |
| 0.4.9 | Foundation Integration |

The primary development workflow is ChatGPT and owner-operated
terminal commands using quoted heredocs and guarded patches.

Codex is optional rather than mandatory.

All existing phase boundaries and acceptance requirements
remain applicable.

Sourcebook verification tasks not completed during architectural
planning remain outstanding and must be completed before the
relevant sourcebook-dependent implementation.

This amendment supersedes conflicting earlier Phase 0 status
and workflow instructions.

## 18. Foundation Acceptance and Phase 1 Planning Amendment

Date: 2026-12-30

### Phase 0.4 Implementation Acceptance

| Batch | Description | Status |
| --- | --- | --- |
| 0.4.1 | Project Initialization | Accepted |
| 0.4.2 | Development Tooling | Accepted |
| 0.4.3 | Architecture Foundation | Accepted |
| 0.4.4 | Shared Domain Primitives | Accepted |
| 0.4.5 | Application Foundation | Accepted |
| 0.4.6 | Persistence Foundation | Accepted |
| 0.4.7 | Presentation Foundation | Accepted |
| 0.4.8 | Application Shell | Accepted |
| 0.4.9 | Foundation Integration | Accepted |

Confirmed final implementation regression baseline:

564 passing tests across 40 test files.

### Phase 0.5 Acceptance Activities

| Activity | Description |
| --- | --- |
| 0.5.1 | Repository and dependency audit |
| 0.5.2 | Architecture and technical debt review |
| 0.5.3 | Deferred documentation reconciliation |
| 0.5.4 | Phase 1 requirements and implementation planning |
| 0.5.5 | Final verification and checkpoint approval |

### Proposed Phase 1 Implementation Batches

Status: Approved by the owner.

| Batch | Description |
| --- | --- |
| 1.1 | Campaign Requirements and Data Model |
| 1.2 | Campaign Domain |
| 1.3 | Campaign Persistence |
| 1.4 | Campaign Application Services |
| 1.5 | Campaign Management UI |
| 1.6 | Campaign Participants |
| 1.7 | Chapters |
| 1.8 | Missions |
| 1.9 | Objectives |
| 1.10 | Scenes |
| 1.11 | Sessions |
| 1.12 | Campaign Workspace Integration |
| 1.13 | Campaign Management Acceptance |

### Proposed Phase 1 Requirements

Campaign management must preserve:

- Multiple independent campaigns.
- Authored, emergent and hybrid campaign modes.
- Single-protagonist and crew support.
- Lightweight participant records without full character sheets.
- Optional chapters.
- Missions that do not require chapter assignment.
- Independent mission and session lifecycles.
- Objectives and scenes.
- Campaign creation, editing, archiving and resumption.
- Explicitly confirmed destructive operations.
- Persistent active campaign selection.
- Campaign-specific ownership and relationship validation.
- Stable identifiers and transactional persistence.

Sessions should be campaign-level records capable of referencing
multiple narrative developments.

Exact entity fields, lifecycle transitions, relationship
cardinalities and deletion policies require Phase 1.1 approval.

### Proposed Persistence Strategy

The first campaign persistence expansion is expected to introduce
database schema version 2.

Preserve existing version 1 records.

Subsequent schema expansions must use explicit migrations.

The exact table definitions and migration strategy remain subject
to implementation planning.

No destructive database reset is permitted.

### Scope Boundaries

Phase 1 must not implement:

- Dice resolution.
- Skill Check resolution.
- Oracle mechanics.
- Random table engines.
- Procedural mission generation.
- Beat Chart generation.
- Tactical combat.
- Quick and Dirty Combat.
- Netrunning.
- Full character sheets.
- Inventory or economy systems.

Phase 1 must preserve the approved modular architecture.

No campaign-specific story data may be hardcoded.

### Authorization

This amendment records a proposed implementation sequence.
It does not authorize Phase 1 source-code implementation.

Phase 0.5 acceptance and owner approval of Phase 1.1 are required
before Phase 1 implementation begins.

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

## Phase 1.1 Requirements Specification

Detailed proposed requirements:

    docs/phase-1/CAMPAIGN_REQUIREMENTS.md

The approved thirteen-batch implementation sequence remains
unchanged.

Permanent campaign deletion is deferred until appropriate
dependency handling and backup safeguards exist.

The owner has approved this scope amendment.

## Phase 1.2 Implementation Checkpoint

Status: Functional implementation complete.

Checkpoints A, B and C are accepted by the owner.

Checkpoint D covers final domain verification,
documentation and milestone acceptance.

Owner-confirmed test baseline: 731 passing tests.

Phase 1.3 remains unauthorized until Phase 1.2
receives final acceptance and explicit authorization
for campaign persistence.

## Phase 1.2 Acceptance and Phase 1.3 Authorization

Date: 2026-12-30

Owner confirmation: Weak Kingsley.

Phase 1.2 Campaign Domain is accepted.

Accepted verification baseline:

- 731 passing tests across 44 test files.
- 51 passing architecture tests.
- Full verification and whitespace checks passed.
- Database schema version 1.

Phase 1.3 Campaign Persistence is authorized.

Authorized scope:

- Campaign persistence schema and repository port.
- Database version 2 migration.
- Dexie campaign repository.
- Persistent revision conflict detection.
- Composition integration and persistence tests.

Existing database records must be preserved.

Permanent deletion remains deferred.

Phase 1.4 and subsequent milestones require separate
authorization.

No additional Git commit is authorized.

This entry supersedes earlier conflicting milestone
and authorization statements.

## Phase 1.3 Campaign Persistence Implementation

Status: Functional implementation complete.

Checkpoints A through D passed automated verification.

Checkpoint E covers identifier integrity, browser
acceptance, documentation and final verification.

Phase 1.4 remains unauthorized until final acceptance.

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

Phase 1.4 functional implementation is complete.

Checkpoints A through F passed.

Checkpoint G covers final verification and owner acceptance.

Phase 1.5 Campaign Management UI remains unauthorized
until Phase 1.4 is formally accepted.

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

- Phase 1.6 Campaign Participants: accepted.
- Domain, persistence, application and presentation completed.
- Automated verification and manual browser acceptance passed.
- Next: Phase 1.7 Chapters.

## Phase 1.7 Acceptance

- Phase 1.7 Chapters: accepted.
- Domain, persistence, application and presentation completed.
- Automated verification and manual browser acceptance passed.
- Next: Phase 1.8 Missions.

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

### Phase 1.10 acceptance

Accepted on 2026-12-31.
Scene domain, persistence, application services and UI complete.
1647 tests across 83 files passed.
Database schema version 7.
Next: Phase 1.11 Sessions.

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
