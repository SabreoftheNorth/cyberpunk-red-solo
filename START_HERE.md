
# Cyberpunk RED: Solo Companion
## Start Here

## 1. Project Identity

Project: Cyberpunk RED: Solo Companion

Repository:

~/Documents/Projects/cyberpunk-red-solo

Initial release target: v0.1.0

This application is a local-first solo tabletop RPG companion
for Cyberpunk RED.

It focuses on campaign management, Gamemaster emulation,
narrative gameplay and non-combat mechanical resolution.

Friday Night Firefight (FNF) is a separate tactical combat
application.

Do not merge the two applications.

## 2. Required Reading

Before planning or implementing any changes, read:

| Order | Document | Purpose |
| --- | --- | --- |
| 1 | AGENTS.md | Development instructions |
| 2 | PROJECT_CONTEXT.md | Product requirements |
| 3 | ROADMAP.md | Implementation sequencing |
| 4 | RULES_REFERENCE.md | Rules verification |
| 5 | DEVELOPMENT_LOG.md | Development history |
| 6 | START_HERE.md | Current development handoff |

Inspect the actual repository after reading the documents.

Do not assume documentation always reflects the current
implementation.

Report any discrepancies.

## 3. Current Status

| Field | Value |
| --- | --- |
| Current Version | Pre-release |
| Target Version | v0.1.0 |
| Current Phase | Phase 0 |
| Current Milestone | Phase 0.2 |
| Architecture | Pending Planning |
| Application Code | Not Started |
| Next Milestone | Phase 0.3 |

Completed:

- Repository initialization.
- Git initialization.
- Private sourcebook preparation.
- Git exclusion of private references.

In progress:

- Foundational documentation acceptance.

Pending:

- Architectural planning.
- Dependency initialization.
- Application implementation.
- Automated verification infrastructure.

## 4. Repository References

Private sourcebooks are stored in:

references/

Primary sourcebooks:

- Cyberpunk RED Core Rulebook.
- Cyberpunk RED Single Player Mode.

Inspect actual filenames before accessing the files.

Do not commit private sourcebooks or extracted sourcebook dumps.

Black Chrome is deferred.

## 5. Immediate Next Task

Phase 0.3 - Architectural Planning.

Before beginning:

- Confirm Phase 0.2 owner acceptance.
- Inspect repository contents.
- Inspect Git status.
- Confirm private references remain ignored.
- Read all foundational documents.

Prepare an architecture proposal covering:

- Dependency selection.
- Directory structure.
- Module boundaries.
- Domain architecture.
- Application architecture.
- Presentation architecture.
- Persistence architecture.
- Content architecture.
- State ownership.
- Stable identifiers.
- Versioned schemas.
- Application commands.
- Campaign events.
- Testing strategy.
- Error handling.
- Application shell.
- Navigation.
- Phase 0 implementation batches.

Identify unresolved decisions and technical risks.

Do not initialize dependencies or implement source code until
the project owner approves the architecture proposal.

## 6. Development Workflow

For every implementation batch:

1. Inspect the repository.
2. Identify the current milestone.
3. Verify applicable sourcebook mechanics.
4. Prepare a bounded implementation plan.
5. Obtain owner approval.
6. Implement approved changes.
7. Run automated verification.
8. Report implementation results.
9. Request owner manual acceptance.
10. Wait for acceptance and commit authorization.

Do not proceed automatically to the next batch.

## 7. Codex Operating Guidance

Use Plan Mode for:

- Architectural planning.
- Complex feature planning.
- Cross-module changes.
- Persistence changes.
- Mechanically complex systems.
- Significant refactoring.

Disable Plan Mode only when an implementation plan has been
approved and implementation is authorized.

Recommended reasoning effort:

- Low: Simple administrative tasks.
- Medium: Routine implementation and testing.
- High: Architecture, complex mechanics and difficult debugging.

These are workflow recommendations rather than repository
requirements.

Keep routine prompts and reports concise.

Provide additional detail when correctness, architectural
decisions or debugging require it.

## 8. Non-Negotiable Constraints

- Preserve Cyberpunk RED rules fidelity.
- Verify mechanics against actual sourcebooks.
- Preserve player narrative authority.
- Support authored, emergent and hybrid campaigns.
- Support single protagonists and crews.
- Support automatic and manual dice resolution.
- Keep gameplay mechanics independent of presentation.
- Maintain local-first operation.
- Maintain versioned persistence.
- Protect private sourcebook files.
- Keep FNF independent.
- Exclude Quick and Dirty Combat.
- Do not implement deferred features prematurely.
- Do not introduce unapproved house rules.
- Do not commit without authorization.

## 9. Initial Release Roadmap

| Phase | Focus |
| --- | --- |
| 0 | Project Foundations |
| 1 | Campaign Management |
| 2 | Dice, Skill Checks and Closed Questions |
| 3 | Random Tables, Open Questions and Content Packs |
| 4 | Mission Builder and Beat Charts |
| 5 | World Database |
| 6 | Investigations, Social Challenges and Clocks |
| 7 | Campaign Journal and Live Play Workspace |
| 8 | Backup, Recovery and Release Stabilization |

Refer to ROADMAP.md for detailed requirements and acceptance
criteria.

## 10. Resuming Development

When starting a new development session:

1. Read the foundational documents.
2. Inspect the latest DEVELOPMENT_LOG.md entries.
3. Inspect Git status.
4. Inspect relevant repository files.
5. Identify the last accepted milestone.
6. Identify incomplete or unaccepted changes.
7. Identify the next proposed action.
8. Report any discrepancies or blockers.
9. Wait for approval before implementing new work.

Do not restart requirements gathering when the necessary
requirements are already documented.

Do not repeat completed implementation work.

Do not treat an unfinished implementation as accepted.

## 11. Current Verification Baseline

Application verification is not configured.

- Tests: Not configured.
- Lint: Not configured.
- Type checking: Not configured.
- Production build: Not configured.
- Manual application acceptance: Not started.

Consult DEVELOPMENT_LOG.md for the latest actual verification
results once implementation begins.

## 12. Maintenance

Update this document when:

- The current phase changes.
- The current milestone changes.
- The next approved action changes.
- The development workflow changes.
- A significant blocker affects project resumption.

Keep this document concise.

Detailed requirements belong in PROJECT_CONTEXT.md.

Detailed implementation sequencing belongs in ROADMAP.md.

Detailed rules references belong in RULES_REFERENCE.md.

Detailed development history belongs in DEVELOPMENT_LOG.md.

Persistent development instructions belong in AGENTS.md.

## 13. Current Authorization

Foundational documentation preparation is authorized.

Phase 0.3 architectural planning requires owner confirmation.

Application implementation is not yet authorized.

Git commits are not yet authorized.


# Cyberpunk RED: Solo Companion
## Start Here

## 1. Project Identity

Repository: ~/Documents/Projects/cyberpunk-red-solo

Target release: v0.1.0

A local-first solo tabletop RPG companion for Cyberpunk RED.

Friday Night Firefight remains a separate tactical combat
application.

## 2. Required Reading

- AGENTS.md: Development governance.
- PROJECT_CONTEXT.md: Product requirements.
- ROADMAP.md: Implementation sequencing.
- RULES_REFERENCE.md: Mechanical provenance.
- DEVELOPMENT_LOG.md: Development history.
- START_HERE.md: Current handoff.

Read applicable dated amendments.

Inspect actual repository contents before making changes.

## 3. Current Status

| Field | Value |
| --- | --- |
| Version | Pre-release |
| Target | v0.1.0 |
| Phase | 0 |
| Milestone | 0.4.1 |
| Architecture | Approved |
| Application Initialization | Authorized |
| Next Batch | 0.4.2 |

Accepted milestones:

- Phase 0.1: Repository Preparation.
- Phase 0.2: Foundational Documentation.
- Phase 0.3: Architectural Planning.

Outstanding sourcebook verification is recorded in
DEVELOPMENT_LOG.md.

## 4. Current Authorized Task

Phase 0.4.1 - Project Initialization.

Scope:

- Initialize package configuration.
- Initialize React and TypeScript.
- Configure Vite.
- Establish a minimal application entry point.
- Verify TypeScript compilation.
- Verify production build.
- Verify development server.

Do not implement gameplay modules.

Do not begin Phase 0.4.2 without owner approval.

## 5. Primary Development Workflow

Use ChatGPT, Nano and owner-operated terminal commands.

For each implementation batch:

1. Establish bounded scope.
2. Verify relevant requirements.
3. Prepare implementation instructions.
4. Create or modify approved files.
5. Run applicable verification commands.
6. Review actual terminal results.
7. Resolve failures.
8. Perform manual acceptance.
9. Record accepted development outcomes.
10. Wait for authorization before proceeding.

Provide nano commands before new files.

Codex is optional and should be used selectively.

## 6. Approved Architecture

Modular monolith with the following layers:

- Domain.
- Application.
- Infrastructure.
- Content.
- Presentation.

Approved foundational principles:

- Framework-independent gameplay mechanics.
- Stable UUID identifiers.
- Explicit campaign ownership.
- Versioned persistence schemas.
- Versioned exchange contracts.
- Typed application commands.
- Typed campaign events.
- Dexie and IndexedDB persistence.
- Zustand for temporary application-facing state.
- Zod runtime validation.

Avoid speculative implementation of deferred features.

## 7. Rules and References

Private sourcebooks are stored in references/.

Primary references:

- Cyberpunk RED Core Rulebook.
- Cyberpunk RED Single Player Mode.

Verify sourcebook mechanics before implementation.

Preserve distinctions between official mechanics, official
optional mechanics, application conventions and house rules.

Preserve player narrative authority.

Quick and Dirty Combat is excluded.

Black Chrome and Netrunning are deferred.

Do not commit private sourcebook material.

## 8. Verification Baseline

- Automated tests: Not configured.
- Lint: Not configured.
- Type checking: Not configured.
- Production build: Not configured.
- Manual application acceptance: Not started.

Update after actual verification.

## 9. Current Authorization

Phase 0.4.1 implementation is authorized.

Subsequent implementation batches are not authorized.

Git commits are not authorized.

## 10. Maintenance

Keep this document current.

Record detailed implementation history in DEVELOPMENT_LOG.md.

Record detailed product requirements in PROJECT_CONTEXT.md.

Record mechanical verification in RULES_REFERENCE.md.

Do not restart completed requirements gathering.
