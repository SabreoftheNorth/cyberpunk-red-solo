# Cyberpunk RED: Solo Companion

## 1. Current Development Handoff

Last updated 2027-01-02 · 0.1.0-dev.0 · IndexedDB v12

**Phase 4.6 · Formally accepted by the owner.**
See the [final report and manual checklist](docs/phase-4/PHASE_4_6.md).
See the [approved plan and checkpoints](docs/phase-4/PHASE_4_1.md).

The owner accepted F and the application-wide visual recovery.
Review the [completion report and manual checklist](docs/phase-3/PHASE_3_6.md)
and [recovery roadmap](docs/phase-3/RECOVERY.md). Preserve the
design archive, captures and private library separately from Git.

## 2. Project Purpose

Build a local-first solo tabletop RPG companion for Cyberpunk RED.

The application supports authored, emergent and hybrid campaigns,
including single-protagonist and crew-based play.

The initial release focuses on campaign organization and
non-combat solo gameplay.

Friday Night Firefight is a separate tactical combat application.

Do not merge the two applications or duplicate tactical combat
functionality without explicit authorization.

## 3. Required Project Reading

Read the following documents before substantial implementation:

- AGENTS.md: development governance and workflow.
- PROJECT_CONTEXT.md: product requirements and technical context.
- ROADMAP.md: approved scope and implementation direction.
- RULES_REFERENCE.md: mechanical provenance and verification.
- DEVELOPMENT_LOG.md: historical decisions and acceptance records.

Later dated amendments supersede conflicting earlier status
and workflow instructions.

Do not restart completed requirements gathering.

## 4. Development Environment

Repository:

~/Documents/Projects/cyberpunk-red-solo

Technology stack:

- React.
- TypeScript.
- Vite.
- Tailwind CSS.
- Zustand.
- Dexie and IndexedDB.
- Zod.
- React Router.
- Lucide React.
- Vitest.
- ESLint.
- Prettier.

The package lockfile records the accepted dependency baseline.

TypeScript is intentionally pinned to version 5.9.3.

## 5. Standard Commands

Install the locked dependencies when required:

    npm ci

Start development:

    npm run dev

Development URL:

    http://127.0.0.1:5173

Run complete verification:

    npm run verify

Build production:

    npm run build

Preview production:

    npm run preview

Production preview URL:

    http://127.0.0.1:4173

Additional verification commands:

    npm run test:architecture
    npm run test:integration
    npm run test:presentation
    npm run test:shell
    npm run test:foundation
    npm run test:startup
    npm run format
    npm run format:check

Development and production preview use separate browser
storage origins.

Do not interpret an empty preview database as lost development
data.

## 6. Architecture

The project uses a layer-first modular monolith.

    src/
      application/
      composition/
      content/
      domain/
      infrastructure/
      presentation/

The content layer defines the versioned table pack schema.

    tests/
      architecture/
      fixtures/
      integration/
      unit/

    tooling/

Domain logic remains framework-independent.

Application services depend on domain contracts and ports.

Infrastructure implements application-facing ports.

Presentation consumes application-facing contracts.

Composition connects concrete implementations.

Preserve the automated architecture dependency policy.

## 7. Implemented Foundation

The current application contains:

- Shared domain primitives.
- Typed domain and application errors.
- Command and query contracts.
- Execution contexts.
- Dependency ports.
- Campaign event contracts.
- System clock, identifier and random source adapters.
- IndexedDB persistence.
- Runtime persistence validation.
- Transactions and rollback.
- Campaign event repository.
- Database startup and retry.
- Shared design system.
- Responsive workspace shell.
- Hash routing.
- Module navigation.
- Temporary workspace preferences.
- Automated architecture and integration tests.

Database name:

    cyberpunk-red-solo

Database schema version 12 contains metadata, campaignEvents, campaigns,
participants, chapters, missions, objectives, scenes, sessions,
rollHistory, contentPacks, missionDrafts, missionPreparations and beatCharts.
See the [migration record](docs/phase-4/PHASE_4_4_B.md). Open Mission Builder
from Missions or Standalone play on Welcome. The brand returns to Welcome
without changing the selected campaign. Notes includes optional mission-local
references. Access Beat Charts from the brief or
the Builder library’s Mission Beat Charts list. Campaign selection, narrative workspaces,
automatic and manual checks, Closed and Open Questions, random tables,
history and persistent imports are implemented. The v12 upgrade leaves
existing rows unchanged. New catalog snapshots retain pack metadata and
resolution steps. See [linked pack instructions](docs/phase-3/CONTENT_PACKS.md)
for the optional private companion. Close older builds before upgrading.

## 8. Development Workflow

ChatGPT and owner-operated terminal commands are the primary
development workflow.

For each implementation batch:

1. Inspect relevant existing files.
2. Define the bounded implementation scope.
3. Verify relevant sourcebook mechanics.
4. Present the implementation approach.
5. Obtain owner authorization.
6. Provide one copy-paste command block per action.
7. Use quoted heredocs for new files and replacements.
8. Use guarded patches for targeted modifications.
9. Run applicable automated verification.
10. Request owner manual acceptance.
11. Record the accepted milestone.
12. Obtain separate authorization before committing.

Do not use Nano as the default editing workflow.

Codex remains optional.

Do not implement unrelated future features.

Do not automatically commit or tag releases.

"Weak Kingsley" is the owner's shorthand for confirming
successful automated verification and applicable manual
acceptance of the current batch.

Proceed only to a separately approved next batch. Git operations require
explicit authorization.

## 9. Sourcebook References

Private references:

    references/Cyberpunk RED Core Rulebook.pdf
    references/Cyberpunk RED Single Player Mode.pdf

Verify relevant mechanics before implementing them.

Distinguish:

- Official rules.
- Official optional rules.
- Application conventions.
- House rules.

See RULES_REFERENCE.md for checked editions and page pairs. Verify each
remaining procedure before its implementation.

Never commit private sourcebook files or extracted dumps.

Quick and Dirty Combat is excluded.

Netrunning and Black Chrome remain deferred.

## 10. Verification

The 3.6 follow-up passed npm run verify with 2,475 tests in 108 files.
See DEVELOPMENT_LOG.md for the observed build and remaining warning.

### Historical foundation baseline

Date: 2026-12-30

- Test files: 40 passed.
- Tests: 564 passed.
- TypeScript: passed.
- ESLint: passed with zero errors and warnings.
- Production build: passed.
- Formatting: passed.
- npm audit: zero reported vulnerabilities.

All Phase 0.4 implementation batches received owner acceptance.

These results describe the accepted foundation baseline.
Run verification again after subsequent changes.

Do not impose arbitrary test-count targets.

## 11. Known Limitations

- Unsaved drafts and pending saves survive in-app navigation only.
- Limited pack recovery suspends imports and automatic presets. Unreadable stores block startup.
- A corrupt history row can prevent a scope from loading.
- Backup and restoration are not implemented.
- Browser storage eviction remains a risk.
- Comprehensive browser end-to-end testing is pending.
- Comprehensive accessibility review is pending.
- Sourcebook verification remains incomplete.
- PWA installation is not implemented.

See PROJECT_CONTEXT.md for the technical debt register.

Never silently reset the database.

## 12. Historical Phase 1 planning record

Phase 1 - Campaign Management.

The approved first batch is:

    Phase 1.1 - Campaign Requirements and Data Model

Phase 1 must support:

- Multiple independent campaigns.
- Authored, emergent and hybrid modes.
- Single-protagonist and crew support.
- Lightweight participants.
- Optional chapters.
- Missions.
- Objectives.
- Scenes.
- Sessions.
- Persistent campaign selection.
- Campaign archiving and controlled deletion.

The thirteen-batch implementation sequence is approved.
The campaign requirements and data model are accepted.

Detailed proposed requirements:

    docs/phase-1/CAMPAIGN_REQUIREMENTS.md

Do not start dice, Oracle, procedural generation, combat,
Netrunning or economic systems during Phase 1.

## 13. Historical Phase 0 handoff authorization (superseded)

Authorized:

- Final Phase 0 documentation checkpoint commit.
- Phase 1.1 requirements and data model planning.
- Relevant repository and sourcebook inspection.
- Documentation of proposed campaign requirements.

Not authorized:

- Phase 1 source-code implementation.
- Unrelated refactoring.
- Speculative gameplay implementation.
- Destructive database operations.
- Dependency upgrades without justification.
- Additional Git commits or release tags without approval.

Complete Phase 1.1 requirements planning and obtain owner
approval before implementing the campaign domain.

## 14. Handoff Rule

When continuing development in another conversation, use this
document and the current repository as the starting point.

Do not assume that historical plans describe implemented code.

Verify the relevant source files and latest acceptance records.

The repository and observed verification results remain the
authoritative implementation evidence.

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

## Phase 1.1 Acceptance and Phase 1.2 Authorization

Date: 2026-12-30

Phase 1.1 is accepted.

The authoritative detailed campaign requirements are in:

    docs/phase-1/CAMPAIGN_REQUIREMENTS.md

Permanent campaign deletion is deferred under the approved
scope amendment.

Current authorized implementation:

    Phase 1.2 - Campaign Domain

Scope:

- Campaign types and constants.
- Campaign validation.
- Campaign creation and editing.
- Campaign lifecycle transitions.
- Campaign archive and restore behavior.
- Domain unit tests.

Database migrations, application services, UI implementation
and subsequent Phase 1 batches are not authorized yet.

No additional Git commit is authorized.

This entry supersedes earlier conflicting milestone and
authorization statements.

## Phase 1.2 Final Acceptance Handoff

Current checkpoint: D - Final Verification and Acceptance.

Checkpoints A, B and C are accepted.

Owner-confirmed baseline: 731 passing tests.

Campaign implementation contract:

    docs/phase-1/CAMPAIGN_DOMAIN.md

Campaign requirements:

    docs/phase-1/CAMPAIGN_REQUIREMENTS.md

Next proposed milestone:

    Phase 1.3 - Campaign Persistence

Do not begin Phase 1.3 without explicit owner approval.

No additional Git commit is authorized.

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

Current checkpoint: E - Final Verification and Acceptance.

Implementation contract:

    docs/phase-1/CAMPAIGN_PERSISTENCE.md

Database version: 2.

Checkpoints A through D passed automated verification.

Complete final regression checks and browser acceptance
before requesting Phase 1.4 authorization.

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

Current checkpoint: Phase 1.4 Checkpoint G.

Latest verified baseline: 1000 passing tests across
56 test files.

Database logical version: 2.

Implementation reference:

docs/phase-1/CAMPAIGN_APPLICATION_SERVICES.md

Next authorized work: final Phase 1.4 verification.

After owner acceptance and authorization, proceed to
Phase 1.5 Campaign Management UI.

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

## Latest Accepted Checkpoint — Phase 1.6

Campaign Participants completed and accepted.

- Database version: 3.
- Tests: 1,130 across 63 files.
- Next batch: Phase 1.7 Chapters.
- Continue using terminal heredocs and guarded Python patches.
- Export substantial inspection output and failure logs to /tmp.
- Do not commit without owner authorization.

Reference: docs/phase-1/CAMPAIGN_PARTICIPANTS.md.

## Latest Accepted Checkpoint — Phase 1.7

Campaign Chapters completed and accepted.

- Database version: 4.
- Tests: 1,217 across 68 files.
- Next batch: Phase 1.8 Missions.
- Continue using terminal heredocs and guarded Python patches.
- Export substantial inspection output and failure logs to /tmp.
- Do not commit without owner authorization.

Reference: docs/phase-1/CAMPAIGN_CHAPTERS.md.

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

### Latest checkpoint: Phase 1.10

Scenes accepted. Current baseline is 1647 passing tests
across 83 files and database schema version 7.
Resume at Phase 1.11 Sessions.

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
