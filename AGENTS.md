
# AGENTS.md

## 1. Project Identity

Project: Cyberpunk RED: Solo Companion

This application is a local-first companion for solo Cyberpunk RED
campaigns, focusing on gameplay outside tactical combat.

Friday Night Firefight (FNF) is a separate, complementary application
responsible for tactical combat.

Do not duplicate FNF functionality without explicit owner approval.

## 2. Required Context

Before undertaking substantial work, read:

- AGENTS.md
- START_HERE.md
- PROJECT_CONTEXT.md
- ROADMAP.md
- RULES_REFERENCE.md
- DEVELOPMENT_LOG.md

Inspect the existing repository before proposing or implementing changes.

Do not assume that previously proposed features have been implemented.

## 3. Project Authority

The project owner has final authority over:

- Product requirements
- Architectural decisions
- Rules interpretations
- House rules
- Feature prioritization
- Implementation approval
- Manual acceptance
- Git commits and releases

ChatGPT serves as project architect, planner and reviewer.

Codex serves as repository-aware implementation and testing agent.

Do not expand an approved implementation batch without permission.

## 4. Development Workflow

For substantial work:

1. Inspect the repository and relevant documentation.
2. Identify the current development phase.
3. Verify relevant rules against the sourcebooks.
4. Propose a bounded implementation plan.
5. Wait for owner approval.
6. Implement only the approved scope.
7. Run relevant automated verification.
8. Report implementation results and remaining limitations.
9. Wait for owner manual acceptance.
10. Commit only when explicitly authorized.

Do not automatically begin subsequent batches.

Use Plan Mode for substantial planning.

Implementation must occur only after the plan has been approved.

## 5. Rules Fidelity

Primary references:

- Cyberpunk RED Core Rulebook
- Cyberpunk RED Single Player Mode

Black Chrome and other supplements are deferred unless explicitly approved.

Mechanics must be verified against the actual sourcebooks before
implementation.

Distinguish between:

- Official mechanics
- Official optional mechanics
- Application conventions
- House rules

Never silently introduce house rules.

Never invent a mechanic and present it as official.

When a rule is ambiguous, document the ambiguity and request clarification
before implementing behavior that depends on it.

Record relevant sourcebook titles, sections and printed page numbers.

Do not assume that PDF page indices match printed page numbers.

## 6. Player Agency

The application assists the player rather than replacing the player.

Preserve player control over:

- Narrative interpretation
- Campaign direction
- Scene outcomes
- Character decisions
- Oracle interpretation
- Generated content acceptance
- Manual overrides

Support both automatic and manual dice rolls.

Keep generated suggestions separate from accepted campaign facts.

Do not silently replace, discard or overwrite player-authored content.

Do not require AI services for gameplay.

## 7. Architectural Principles

Use a modular monolith.

Maintain clear boundaries between:

- Domain
- Application
- Presentation
- Infrastructure
- Content

Domain logic must remain independent of React, browser APIs,
database implementations and UI state management.

Application commands coordinate use cases and persistence.

Presentation renders application state and invokes application operations.

Infrastructure implements persistence and external adapters.

Content packs provide validated, versioned data.

Prefer practical boundaries over premature abstraction.

Avoid unnecessary dependencies and speculative implementations.

## 8. Technical Direction

Proposed technology stack:

- React
- TypeScript
- Vite
- Tailwind CSS
- Zustand
- Dexie / IndexedDB
- Zod
- Vitest
- JSON content packs
- Markdown journal export
- Git

PWA support is a future enhancement.

Confirm dependency compatibility during architectural planning.

Do not introduce additional frameworks or major dependencies without
documenting the reason and obtaining approval where appropriate.

## 9. Data Integrity

Use stable entity identifiers.

Use versioned persistence schemas and import/export contracts.

Validate data at application boundaries.

Keep campaign data isolated by campaign identity.

Preserve relationships between entities.

Avoid destructive operations without appropriate confirmation.

Provide explicit migration strategies for schema changes.

Do not silently reset incompatible or corrupted databases.

Design backup and recovery as first-class concerns.

Shared campaign events must have clear semantics and versioning.

Do not introduce full event sourcing unless explicitly approved.

## 10. Campaign Independence

Support:

- Authored campaigns
- Emergent campaigns
- Hybrid campaigns
- Single protagonists
- Multiple-character crews

Do not hardcode any particular campaign, protagonist, faction,
mission sequence or narrative outcome into application logic.

Campaign-specific content belongs in campaign data or user-created
content packs.

## 11. Scope Boundaries

The initial release focuses on campaign management and solo play tools.

Do not prematurely implement:

- Full character sheets and progression
- Inventory and equipment management
- Economy and banking
- Fixer and Gig Manager
- Shops and Night Markets
- Ripperdoc systems
- Housing and lifestyle systems
- Black Chrome expansion content
- FNF interoperability
- Netrunning

Quick and Dirty Combat is deliberately excluded.

Establish suitable architectural boundaries without implementing
deferred functionality.

## 12. Testing

Every implemented domain mechanic must have appropriate automated tests.

Test applicable:

- Normal behavior
- Boundary conditions
- Invalid inputs
- Failure states
- Manual overrides
- Persistence behavior
- Data integrity
- Regression scenarios

Random mechanics must support deterministic testing.

Do not rely exclusively on statistical tests for correctness.

Run the relevant test suite, lint checks, type checks and production
build before reporting an implementation batch as ready for acceptance.

Do not claim verification that was not actually performed.

Automated test success does not replace owner manual acceptance.

## 13. Repository Hygiene

Keep private sourcebook PDFs excluded from Git.

Do not commit:

- Private rulebook PDFs
- Extracted sourcebook dumps
- Secrets or credentials
- Local database files
- Generated build artifacts
- Unnecessary temporary files

Do not reproduce entire sourcebooks or extensive copyrighted text
in repository documentation.

Use concise rules references and appropriately scoped mechanical
implementations.

Use synthetic or original content for public test fixtures.

Review Git status before requesting commit approval.

Do not perform destructive Git operations without authorization.

## 14. Documentation

Keep project documentation consistent with actual implementation.

Update DEVELOPMENT_LOG.md for accepted milestones.

Document significant architectural decisions and unresolved questions.

Do not mark planned functionality as completed.

Distinguish implementation completion from owner acceptance.

Keep routine reports concise.

## 15. Implementation Reports

At the end of each implementation batch, report:

- Implemented scope
- Important files changed
- Automated verification results
- Rules references used, when applicable
- Architectural decisions made
- Known limitations and blockers
- Required manual acceptance steps
- Git status

Do not proceed to the next batch without owner approval.


## Development Workflow Amendment - 2026-12-30

Status: Owner Approved

This amendment supersedes earlier instructions that require
Codex to be the primary implementation or planning agent.

### Primary Development Workflow

The primary development workflow is now:

- ChatGPT for architectural planning.
- ChatGPT for implementation planning.
- ChatGPT for source code preparation.
- Nano for manual file creation and modification.
- Owner-operated terminal commands.
- ChatGPT-assisted debugging.
- Owner-operated automated verification.
- Owner manual acceptance.

Codex is an optional supplementary development tool.

Codex usage should be reserved for tasks where direct repository
access provides a substantial advantage.

High-complexity tasks do not automatically require Codex.

### Implementation Requirements

When preparing implementation instructions through ChatGPT:

- Provide the nano command before each new file.
- Provide complete file contents where practical.
- Identify existing files that require modification.
- Keep implementation batches bounded.
- Provide applicable verification commands.
- Wait for actual verification results.
- Resolve failures before advancing.
- Do not assume local filesystem access.
- Do not claim that commands have been executed unless confirmed.

### Unchanged Requirements

All existing requirements concerning architecture, rules fidelity,
scope boundaries, automated testing, manual acceptance, repository
hygiene and commit authorization remain applicable.

The project owner retains final decision-making authority.

## Foundation Acceptance Workflow Amendment

Effective date: 2026-12-30

This amendment supersedes conflicting earlier workflow,
implementation-status and authorization instructions.

### Primary Development Workflow

- ChatGPT and owner-operated terminal commands are the primary
  development workflow.
- Provide one copy-paste shell block per implementation action.
- Use quoted heredocs for new files and complete replacements.
- Explicitly identify complete file replacements.
- Use guarded Python scripts for targeted modifications.
- Do not use Nano as the default file-editing workflow.
- Codex remains optional and requires owner authorization.
- Preserve incremental implementation and verification checkpoints.

### Acceptance Protocol

The owner uses "Weak Kingsley" as shorthand for confirming
successful automated verification and applicable manual
acceptance for the current implementation batch.

This confirmation constitutes owner acceptance of that batch.
It does not authorize unrelated implementation, Git commits,
release tags or destructive operations.

Distinguish between:

- Verification output directly supplied by the owner.
- Owner-confirmed manual acceptance.
- Expected results that have not yet been verified.

Do not report projected test counts as observed results.

### Current Foundation Status

All Phase 0.4 implementation batches have been accepted.

The confirmed regression baseline is:

- 564 passing tests across 40 test files.
- TypeScript compilation passes.
- ESLint passes with zero errors and warnings.
- Production build passes.
- Formatting verification passes.
- npm audit reports zero known vulnerabilities at the audit date.

Phase 0.5 documentation reconciliation and final repository
acceptance are complete.

### Implementation Governance

- Run npm run verify before requesting batch acceptance.
- Preserve test isolation unless a justified change is approved.
- Do not upgrade dependencies merely because updates exist.
- Do not introduce new dependencies without a demonstrated need.
- Do not implement future gameplay modules speculatively.
- Preserve existing campaign data during schema migrations.
- Never silently reset the database.
- Never commit private sourcebook material.
- Obtain explicit authorization before Git commits and tags.

### Documentation Maintenance

Update documentation at meaningful implementation milestones.

Keep START_HERE.md synchronized with the current handoff.
Preserve DEVELOPMENT_LOG.md as historical evidence.

Record rules verification separately from application conventions.

The deferred documentation policy used during Phase 0.4 has
ended. Documentation maintenance resumes from Phase 0.5 onward.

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

## Current handoff · 2027-01-01 · Phase 3.6

Phases 0–2 remain accepted. Phase 3.1–3.4 are implemented. The owner
accepted the entire 3.5 visual recovery through F, including artwork.
[Phase 3 completion review](docs/phase-3/PHASE_3_6.md) records verified
integration, outstanding requirements and decisions for formal acceptance.
IndexedDB remains at v10. Preserve the private library and design archive.

Stop for owner decisions and formal Phase 3 acceptance. The standing
“Weak Kingsley” sequence ends here. New scope, persisted changes,
destructive operations and unresolved rules require separate approval.
No Phase 4 work, staging or commit is authorized.
