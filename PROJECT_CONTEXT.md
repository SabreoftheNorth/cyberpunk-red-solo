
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

Verify sourcebook-specific mission generation procedures before
implementation.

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
