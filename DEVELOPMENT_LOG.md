
# Cyberpunk RED: Solo Companion
## Development Log

## 1. Project Status

| Field | Value |
| --- | --- |
| Project | Cyberpunk RED: Solo Companion |
| Repository | ~/Documents/Projects/cyberpunk-red-solo |
| Branch | main |
| Current Version | Pre-release |
| Target Version | v0.1.0 |
| Current Phase | Phase 0 |
| Current Milestone | Phase 0.2 |
| Application Implementation | Not Started |
| Architecture Status | Pending Planning |
| Latest Accepted Implementation | None |
| Next Milestone | Phase 0.3 |

## 2. Development Responsibilities

### Project Owner

Responsibilities:

- Product direction.
- Feature requirements.
- Scope approval.
- Gameplay decisions.
- Architectural approval.
- Manual acceptance testing.
- Commit and release authorization.

### ChatGPT

Responsibilities:

- Product planning.
- Architectural guidance.
- Implementation sequencing.
- Codex prompt preparation.
- Implementation report review.
- Rules interpretation assistance.
- Acceptance test preparation.
- Development continuity.

### Codex

Responsibilities:

- Repository inspection.
- Technical planning.
- Sourcebook consultation.
- Approved implementation.
- Automated testing.
- Technical verification.
- Implementation reporting.
- Documentation maintenance.

Codex must follow AGENTS.md.

The project owner retains final decision-making authority.

## 3. Related Project

Friday Night Firefight (FNF)

Status: v0.1.0 locally released.

Latest reported automated verification:

- 2,052 passing tests.
- Owner manual acceptance completed.

FNF remains an independent tactical combat application.

Solo Companion development must not modify the FNF repository
unless explicitly authorized.

Future interoperability is deferred.

## 4. Development History

### 2026-12-30 - Project Initialization

Milestone: Phase 0.1

Status: Accepted

Completed:

- Established Solo Companion as an independent project.
- Defined the initial v0.1.0 product direction.
- Created the project repository.
- Initialized Git on the main branch.
- Created .gitignore.
- Created references/ directory.
- Added private sourcebook PDFs.
- Verified references/ is ignored by Git.

Reference files:

- Cyberpunk RED Core Compressed.pdf
- Cyberpunk Red Singleplayer mode (Mike Pondsmith) (z-library.sk, 1lib.sk, z-lib.sk).pdf

Repository verification reported by owner:

- .gitignore exists.
- references/ exists.
- Private reference files are excluded from Git.
- No application dependencies have been initialized.
- No application source code has been implemented.

Known limitations:

- No architecture has been finalized.
- No automated test infrastructure exists.
- No gameplay mechanics have been implemented.

### 2026-12-30 - Foundational Documentation

Milestone: Phase 0.2

Status: In Progress

Prepared documents:

- AGENTS.md
- PROJECT_CONTEXT.md
- ROADMAP.md
- RULES_REFERENCE.md
- DEVELOPMENT_LOG.md
- START_HERE.md

Purpose:

- Establish development governance.
- Establish product requirements.
- Establish implementation sequencing.
- Establish rules verification procedures.
- Establish development history.
- Establish development resumption procedures.

Completion requirements:

- All six documents exist in the repository.
- Owner reviews and accepts the documents.
- Repository contents are verified.
- Private references remain excluded from Git.
- Current milestone status is updated.

No application code or dependencies are introduced during
this milestone.

### Phase 0.3 - Architectural Planning

Status: Pending

Next planned milestone.

Codex must inspect the actual repository and prepare an
architecture proposal before implementation begins.

No implementation is authorized by this entry.

## 5. Architectural Decision Register

### ADR-001 - Independent Applications

Status: Established

Decision:

Solo Companion and Friday Night Firefight remain independent
applications.

Rationale:

- Separate narrative and tactical responsibilities.
- Avoid tight coupling.
- Preserve independent development and usage.
- Allow future structured interoperability.

### ADR-002 - Modular Monolith

Status: Proposed

Decision:

Use a modular monolith with explicit domain, application,
presentation, infrastructure and content boundaries.

Rationale:

- Maintainable feature separation.
- Independently testable gameplay mechanics.
- Avoid unnecessary distributed architecture.
- Support incremental expansion.

Detailed architecture remains subject to Phase 0.3 approval.

### ADR-003 - Local-First Architecture

Status: Established

Decision:

Normal gameplay must not require an account, internet connection
or external service.

Rationale:

- Campaign privacy.
- Reliable solo gameplay.
- Player ownership of campaign information.
- Reduced external dependencies.

### ADR-004 - Proposed Technology Stack

Status: Proposed

Candidate technologies:

- React.
- TypeScript.
- Vite.
- Tailwind CSS.
- Zustand.
- Dexie.
- IndexedDB.
- Zod.
- Vitest.
- JSON.
- Markdown.
- Git.

Exact dependency versions and technical configuration remain
subject to architectural planning.

### ADR-005 - Rules Fidelity

Status: Established

Decision:

Use the Cyberpunk RED Core Rulebook and Cyberpunk RED Single
Player Mode as the primary rules references.

Official mechanics, optional mechanics, application conventions
and house rules must remain distinguishable.

### ADR-006 - Player-Controlled Narrative

Status: Established

Decision:

Generated suggestions do not automatically become accepted
campaign facts.

The player retains authority over narrative interpretation
and campaign developments.

### ADR-007 - Initial Release Boundaries

Status: Established

Decision:

Prioritize campaign management and non-combat solo gameplay
for v0.1.0.

Defer full character management, inventory, economy, lifestyle,
cyberware, Netrunning and FNF interoperability.

Quick and Dirty Combat is excluded.

### ADR-008 - Versioned Data Contracts

Status: Proposed

Decision:

Use stable identifiers, versioned persistence schemas and
versioned import/export contracts.

Detailed implementation remains subject to Phase 0.3 approval.

### ADR-009 - Incremental Development

Status: Established

Decision:

Implement the application through bounded, owner-approved
development batches.

Automated verification and manual acceptance are required.

Do not advance into unrelated batches without approval.

### ADR-010 - Shared Campaign Events

Status: Proposed

Decision:

Use shared campaign events where appropriate for cross-module
coordination.

Do not introduce full event sourcing unless separately justified
and approved.

## 6. Verification Baseline

No application verification commands have been established yet.

| Verification | Current Status |
| --- | --- |
| Automated Tests | Not Configured |
| Lint | Not Configured |
| Type Checking | Not Configured |
| Production Build | Not Configured |
| Persistence Tests | Not Configured |
| Manual Application Acceptance | Not Started |

Update this baseline after each accepted implementation batch.

Do not record hypothetical test results as actual results.

## 7. Open Technical Decisions

The following decisions remain unresolved:

- Final dependency versions.
- Package manager.
- Source directory structure.
- Module dependency rules.
- Entity identifier implementation.
- Database schema architecture.
- Repository interface conventions.
- Application command conventions.
- Campaign event representation.
- State ownership boundaries.
- Content pack schemas.
- Testing configuration.
- Error handling conventions.
- Application shell structure.
- Navigation structure.
- Initial deployment model.
- Visual design system.

Resolve these through Phase 0.3 architectural planning.

## 8. Known Issues and Risks

### RISK-001 - Rules Interpretation

Status: Open

Incorrect interpretation of sourcebook mechanics could produce
incorrect gameplay behavior.

Mitigation:

- Inspect actual sourcebooks.
- Maintain mechanical provenance.
- Test applicable boundary conditions.
- Require owner acceptance.

### RISK-002 - Scope Expansion

Status: Open

Future features could delay the initial release.

Mitigation:

- Follow ROADMAP.md.
- Maintain explicit phase boundaries.
- Require approval for scope changes.

### RISK-003 - Persistence and Data Integrity

Status: Open

Campaign information may accumulate over extended gameplay.

Mitigation:

- Versioned schemas.
- Validated persistence.
- Migration testing.
- Backup and recovery workflows.

### RISK-004 - Premature Architecture

Status: Open

Speculative future requirements could introduce unnecessary
complexity.

Mitigation:

- Implement only approved requirements.
- Establish practical module boundaries.
- Avoid unnecessary abstraction.

### RISK-005 - Sourcebook Distribution

Status: Open

Private sourcebooks or extracted content could accidentally
enter version control.

Mitigation:

- Maintain Git exclusions.
- Review Git status.
- Keep private references local.
- Verify content distribution permissions.

### RISK-006 - Cross-Module Integration

Status: Open

Independently developed modules may develop incompatible
data ownership or interaction patterns.

Mitigation:

- Establish architectural contracts early.
- Use stable entity identifiers.
- Define explicit application commands.
- Test cross-module integration.

## 9. Implementation Entry Template

Use the following format for future development entries.

### YYYY-MM-DD - [Milestone Title]

Milestone:

Status:

#### Objective

Describe the approved implementation objective.

#### Approved Scope

- List approved implementation responsibilities.

#### Implementation Summary

- Summarize actual implementation changes.

#### Files Changed

- List relevant created, modified or removed files.

#### Rules References

- Record applicable mechanic IDs.
- Record applicable sourcebook references.
- Record approved interpretations.

Use "Not applicable" for non-mechanical implementation.

#### Architectural Decisions

- Record new or modified architectural decisions.

#### Automated Verification

| Verification | Result |
| --- | --- |
| Tests | |
| Lint | |
| Type Checking | |
| Build | |
| Additional Verification | |

#### Manual Acceptance

Status: Pending

- Record owner acceptance checks.
- Record observed behavior.
- Record acceptance failures where applicable.

#### Known Issues and Limitations

- Record unresolved problems and limitations.

#### Git Status

- Record relevant repository status.
- Record commit hash only after an authorized commit.

#### Next Milestone

Identify the next proposed development milestone.

This entry does not authorize subsequent implementation.

## 10. Acceptance Record Template

### Acceptance - [Milestone]

Date:

Milestone:

Automated verification:

Manual acceptance:

Known limitations:

Owner decision:

Commit authorization:

Commit hash:

Next approved action:

## 11. Log Maintenance Rules

- Record actual development outcomes.
- Preserve chronological development history.
- Do not silently remove failed implementation records.
- Record corrections when previous entries become inaccurate.
- Distinguish proposed decisions from accepted decisions.
- Distinguish implementation completion from owner acceptance.
- Record actual verification results.
- Keep entries concise but technically useful.
- Update the current project status after accepted milestones.
- Record commit hashes only after successful authorized commits.

Do not mark future work as complete.

Do not infer owner acceptance from successful automated tests.

## 12. Current Development Handoff

Current milestone:

Phase 0.2 - Foundational Documentation.

Next proposed milestone:

Phase 0.3 - Architectural Planning.

Required next actions:

1. Verify all six foundational documents exist.
2. Verify private reference files remain ignored.
3. Obtain owner acceptance of foundational documentation.
4. Update milestone status.
5. Open Codex in Plan Mode.
6. Inspect the actual repository.
7. Prepare the Phase 0 architecture proposal.
8. Review the proposal before authorizing implementation.

No application implementation is currently authorized.


## 13. Architecture Approval and Workflow Amendment

### 2026-12-30 - Phase 0.2 Acceptance

Status: Accepted

Repository verification confirmed:

- All six foundational documents exist.
- Foundational documentation contains 3,476 lines before amendments.
- Private references remain excluded from Git.
- No application source code exists.
- No application dependencies have been initialized.

Development environment reported by owner:

- Node.js: v26.15.1
- npm: 12.2.3
- Git: 2.98.0

### 2026-12-30 - Phase 0.3 Architectural Planning

Status: Architecture Approved

The project owner approved:

- Proposed technology stack.
- Modular monolith architecture.
- Layer-first directory organization.
- Domain, application, infrastructure, content and presentation
  boundaries.
- UUID-based entity identifiers.
- Explicit campaign ownership.
- ISO 8601 UTC timestamps.
- Dexie and IndexedDB persistence.
- Zod runtime validation.
- Zustand for temporary application-facing and UI state.
- Versioned persistence and exchange schemas.
- Typed application commands and campaign events.
- Transactional multi-record operations.
- Typed application errors.
- Desktop-oriented application shell direction.
- Incremental implementation batches.
- ChatGPT and Nano as the primary development workflow.

The approved technology stack includes:

- React
- TypeScript
- Vite
- Tailwind CSS
- Zustand
- Dexie
- IndexedDB
- Zod
- Vitest
- React Router
- Lucide React
- ESLint
- Prettier

Dependency versions remain subject to compatibility verification.

### Approved Implementation Batches

| Batch | Description | Status |
| --- | --- | --- |
| 0.4.1 | Project Initialization | Authorized |
| 0.4.2 | Development Tooling | Pending |
| 0.4.3 | Architecture Foundation | Pending |
| 0.4.4 | Shared Domain Primitives | Pending |
| 0.4.5 | Application Foundation | Pending |
| 0.4.6 | Persistence Foundation | Pending |
| 0.4.7 | Presentation Foundation | Pending |
| 0.4.8 | Application Shell | Pending |
| 0.4.9 | Foundation Integration | Pending |

### Architectural Decision Updates

The following previously proposed decisions are now approved:

- ADR-002: Modular Monolith.
- ADR-004: Proposed Technology Stack.
- ADR-008: Versioned Data Contracts.
- ADR-010: Shared Campaign Events.

Exact implementation details remain subject to individual batch
planning and acceptance.

### ADR-011 - Primary Development Workflow

Status: Accepted

Decision:

Use ChatGPT, Nano and owner-operated terminal commands as the
primary development workflow.

Codex remains optional.

Rationale:

- Preserve Codex usage allowance.
- Maintain incremental owner-controlled development.
- Reserve repository-aware automation for tasks that benefit
  substantially from it.

### Outstanding Verification

- Dependency compatibility.
- Sourcebook edition and revision identification.
- Printed and PDF pagination verification.
- Detailed sourcebook mechanical verification.

Sourcebook-dependent implementation remains prohibited until
the relevant mechanics have been verified.

### Current Handoff

Current milestone: Phase 0.4.1

Authorized scope:

- Initialize the application package.
- Initialize React, TypeScript and Vite.
- Establish a minimal runnable application.
- Verify initial type checking and production build.
- Verify the development server manually.

No gameplay implementation is authorized.

No Git commit is authorized.

This entry supersedes earlier current-status and handoff entries
where they conflict.
