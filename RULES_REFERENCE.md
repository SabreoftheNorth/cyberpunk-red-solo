
# Cyberpunk RED: Solo Companion
## Rules Reference and Mechanical Provenance

## 1. Purpose

This document establishes the authoritative rules references,
mechanical verification procedures and rules provenance conventions
for Cyberpunk RED: Solo Companion.

It is not a replacement for the original sourcebooks.

Do not reproduce entire sourcebooks, chapters or extensive
copyrighted passages in this document.

Record concise mechanical interpretations, source references,
implementation decisions and verification status.

## 2. Authoritative Sourcebooks

### CRB - Cyberpunk RED Core Rulebook

Source ID: CRB

Publisher: R. Talsorian Games

Local reference:

references/Cyberpunk RED Core Rulebook.pdf

Primary responsibilities:

- General Cyberpunk RED rules.
- Dice resolution.
- Skill Checks.
- Difficulty Values.
- Opposed Checks.
- Critical roll behavior.
- Applicable modifiers.
- Luck.
- General gameplay mechanics.
- Mission and adventure structure.
- Beat Charts where applicable.

Core Rulebook, 2020, second printing. See §8 for scoped page checks.

### SPM - Cyberpunk RED Single Player Mode

Source ID: SPM

Publisher: R. Talsorian Games

Local reference:

references/Cyberpunk RED Single Player Mode.pdf

Primary responsibilities:

- Solo gameplay procedures.
- Check Questions.
- Closed Questions.
- Open Questions.
- Oracle resolution.
- Random lists and tables.
- Solo mission preparation.
- Beat Chart procedures where applicable.
- Investigations.
- Social Challenges.
- Solo Play Clocks.
- Other applicable solo gameplay guidance.

Single Player Mode, 2025. See §8 for scoped page checks.

### BC - Black Chrome

Source ID: BC

Status: Deferred

Black Chrome is available for future expansion.

It is not an active mechanical dependency of v0.1.0.

Do not introduce Black Chrome mechanics or content without
explicit owner approval.

## 3. Source Authority

Use the Core Rulebook as the baseline Cyberpunk RED ruleset.

Use Single Player Mode for applicable solo gameplay procedures.

When Single Player Mode explicitly provides a specialized or
alternative procedure, document its relationship to the relevant
Core Rulebook mechanic.

Do not assume that every solo procedure replaces the corresponding
standard Cyberpunk RED rule.

Do not silently combine conflicting procedures.

When sourcebooks appear to conflict:

1. Inspect the relevant passages in context.
2. Verify the applicable editions and revisions.
3. Determine whether the procedures serve different purposes.
4. Identify any explicit exceptions or alternative rules.
5. Document the unresolved interpretation.
6. Request owner approval before implementing ambiguous behavior.

Official errata may be consulted when necessary and authorized.

Record the errata source and its relationship to the local edition.

Do not silently change the project's rules baseline.

## 4. Rules Classification

Every implemented gameplay mechanic must have an identifiable
classification.

### OFFICIAL

A mechanic directly established by an approved official sourcebook.

Examples:

- Standard Skill Check resolution.
- Sourcebook-defined Oracle resolution.
- Sourcebook-defined Solo Play Clock resolution.

### OFFICIAL_OPTIONAL

An official alternative or optional procedure.

Its optional status must be verified from the sourcebook.

Do not classify every Single Player Mode mechanic as optional
merely because it is intended for solo gameplay.

### APPLICATION_CONVENTION

Behavior introduced to make the application practical without
changing the underlying tabletop mechanic.

Examples:

- Stable entity identifiers.
- Saved roll history.
- Mission status labels.
- Journal entry organization.
- Generated result acceptance workflows.
- Campaign archiving.
- User interface navigation.

Application conventions must not be presented as official
Cyberpunk RED rules.

### HOUSE_RULE

An intentional addition, replacement or modification of an
official gameplay mechanic.

House rules require explicit owner approval.

Document:

- The original mechanic.
- The modified mechanic.
- The reason for modification.
- The affected gameplay systems.
- Any compatibility implications.
- Applicable configuration or activation behavior.

Do not silently enable house rules.

### USER_CONTENT

Player-authored campaign material or reusable content.

Examples:

- Custom NPCs.
- Custom factions.
- Custom missions.
- Custom random tables.
- Custom narrative prompts.

User content does not automatically constitute a house rule.

If user content modifies mechanical resolution, the relevant
mechanical modification must be classified separately.

## 5. Rules Verification Status

Use the following statuses in the mechanical verification registry.

### UNVERIFIED

The mechanic is identified as relevant but has not been inspected
against the actual sourcebook.

### VERIFIED

The sourcebook procedure has been inspected and its relevant
mechanical behavior has been documented.

### NEEDS_CLARIFICATION

The mechanic contains unresolved ambiguity, conflicting guidance
or an implementation decision requiring owner approval.

### IMPLEMENTED

The verified mechanic has been implemented and its applicable
automated tests pass.

### ACCEPTED

The implementation has completed owner manual acceptance.

### DEFERRED

The mechanic is outside the currently approved implementation scope.

A mechanic must not be marked VERIFIED solely because its behavior
is familiar from another application or previous development work.

## 6. Source Citation Convention

Use concise source references with the following information:

- Source ID.
- Sourcebook title.
- Edition or revision, when identifiable.
- Chapter or section.
- Printed page number or page range.
- PDF page number when useful for locating the passage.

Example format:

CRB | Section: [section title] | Printed p. [number]

SPM | Section: [section title] | Printed pp. [range]

When printed and PDF page numbers differ, record both explicitly.

Never invent page numbers.

Never use a PDF page index as a printed page number without
verifying the document's pagination.

If a source has no printed page number, identify the PDF page
and relevant section heading.

## 7. Mechanical Verification Workflow

Before implementing a sourcebook-dependent mechanic:

1. Identify the gameplay mechanic.
2. Locate the relevant sourcebook section.
3. Read the complete applicable procedure.
4. Inspect relevant tables, diagrams and examples.
5. Identify required inputs.
6. Identify applicable dice.
7. Identify resolution order.
8. Identify modifiers and restrictions.
9. Identify success and failure conditions.
10. Identify special cases and boundary conditions.
11. Identify player-controlled decisions.
12. Record the source reference.
13. Classify the mechanic.
14. Identify unresolved interpretation questions.
15. Propose implementation behavior.
16. Obtain required owner approval.
17. Implement the approved behavior.
18. Verify it through automated tests.
19. Complete owner manual acceptance.

Do not implement mechanical behavior from memory alone.

Do not rely on unofficial summaries when the actual sourcebook
is available.

If PDF extraction is incomplete or a table cannot be interpreted
reliably, request the relevant sourcebook page from the owner.

Do not guess missing values.

## 8. Mechanical Verification Registry

Verified sections use one-based PDF positions checked separately from
printed pages. Other procedures still require source review.

- CRB, Getting It Done, printed pp. 129–130 (PDF 130–131).
  Strict DV, defender ties, one extra d10 added on a natural 10 or
  subtracted on a natural 1, no chaining, bonuses and pre-roll Luck.
  Rechecked the critical procedure for 3.5 B. Explicit physical entries,
  clearing consumed dice and preserving drafts are application conventions.
- SPM, Solo Play Core Tools, printed pp. 12–13 (PDF 13–14), and
  Lists and Tables, printed p. 32 (PDF 33). Check Questions use checks,
  Closed Questions a d100, Open Questions player-interpreted prompts.
  The trio is optional guidance. List headings appear on printed
  pp. 34–36 (PDF 35–37). See docs/phase-2 and docs/phase-3.
- The private library was verified in D. Each official word list uses
  1d100. The bundled original examples use 1d6. The [3.6 review](docs/phase-3/PHASE_3_6.md)
  distinguishes verified flat lookups from manual procedures. Direct
  selection, pack identity and dispositions are application design
  decisions. No house rule or additional Oracle modifier was introduced.
- Single Player Mode printed pp. 39–40, 44–51, 56–61 and 73 inform the
  private selector links for places, factions, people, roles and items.
  Optional navigation, exact revisions, the eight-table bound and saving
  player decisions are application conventions. The player evaluates
  conditions and carries out unlinked book instructions.

### 8.1 Dice and Skill Checks

Target phase: Phase 2

| ID | Mechanic | Candidate Source | Status |
| --- | --- | --- | --- |
| DICE-001 | General dice notation and resolution | CRB | UNVERIFIED |
| DICE-002 | Applicable critical success behavior | CRB | ACCEPTED |
| DICE-003 | Applicable critical failure behavior | CRB | ACCEPTED |
| CHECK-001 | Standard Skill Checks | CRB | ACCEPTED |
| CHECK-002 | Difficulty Value resolution | CRB | ACCEPTED |
| CHECK-003 | Opposed Checks | CRB | ACCEPTED |
| CHECK-004 | Skill Check modifiers | CRB | ACCEPTED |
| CHECK-005 | Luck expenditure | CRB | ACCEPTED |
| CHECK-006 | Applicable check restrictions | CRB | UNVERIFIED |

Verification considerations:

- Exact dice expressions.
- Applicable critical roll procedures.
- Whether additional dice can trigger further critical rolls.
- Modifier application order.
- Difficulty Value comparison behavior.
- Opposed Check comparison behavior.
- Tie resolution.
- Luck expenditure timing.
- Invalid or unsupported input handling.

Do not assume that every d10 roll follows Skill Check critical
roll behavior.

### 8.2 Solo Oracle

Target phases: Phase 2 and Phase 3

| ID | Mechanic | Candidate Source | Status |
| --- | --- | --- | --- |
| ORACLE-001 | Question classification | SPM | ACCEPTED |
| ORACLE-002 | Check Questions | SPM / CRB | ACCEPTED |
| ORACLE-003 | Closed Questions | SPM | ACCEPTED |
| ORACLE-004 | Probability categories | SPM | ACCEPTED |
| ORACLE-005 | Oracle dice resolution | SPM | ACCEPTED |
| ORACLE-006 | Oracle result categories | SPM | ACCEPTED |
| ORACLE-007 | Applicable Oracle modifiers | SPM | UNVERIFIED |
| ORACLE-008 | Open Questions | SPM | VERIFIED |
| ORACLE-009 | Interpretation of generated prompts | SPM | VERIFIED |

Verification considerations:

- When each question category is appropriate.
- Exact probability terminology.
- Required dice and roll procedure.
- Exact result categories.
- Applicable modifiers or special conditions.
- Whether any follow-up rolls are required.
- Player authority over generated results.

Do not substitute a generic Yes/No Oracle from another solo
roleplaying system.

Do not invent exceptional results or probability thresholds.

### 8.3 Random Tables and Content Generation

Target phase: Phase 3

| ID | Mechanic | Candidate Source | Status |
| --- | --- | --- | --- |
| TABLE-001 | Supported flat table resolution, pp. 34–89 | SPM | VERIFIED |
| TABLE-002 | Open Question random lists, pp. 34–36 | SPM | VERIFIED |
| TABLE-003 | General nested and conditional automation beyond verified lookups | SPM / CRB | UNVERIFIED |
| TABLE-004 | Generated result interpretation | SPM | VERIFIED |

Verification considerations:

- Dice required by each table.
- Roll ranges and result mapping.
- Multiple-roll procedures.
- Table dependencies.
- Conditional table selection.
- Interpretation guidance.
- Whether repeated results are allowed.
- Whether results may be selected manually.

Table schema validation, content pack versioning and circular
reference prevention are application conventions.

Do not assume every sourcebook table uses the same dice or
selection procedure.

### 8.4 Mission Builder

Phase 4.1 · Verified against the local editions in §2. Page pairs below
give printed pages followed by one-based PDF positions. VERIFIED records
source inspection only. See the [application specification](docs/phase-4/PHASE_4_1.md).

| ID | Official procedure | Section and pages (print / PDF) | Status |
| --- | --- | --- | --- |
| MISSION-001 | Invent the job, use the builder or combine both. Carry unresolved threads into later missions as desired. | SPM Missions and Campaigns 27–30 / 28–31 | ACCEPTED |
| MISSION-002 | Suggested order is employer, job, focus, payment and possible twist. Skip or disregard rolls freely. | SPM Mission Builder 28 / 29 | ACCEPTED |
| MISSION-003 | People category 1d10 and applicable detail, Mission Types 1d100. Clarify who, what, when, where and why with relevant prompts. Optional item category 1d6 and applicable detail. | SPM People of Night City 50–51 / 51–52, Generating Missions and Plots 72–73 / 73–74, Mission Builder/Tracker 102 / 103 | ACCEPTED |
| MISSION-004 | Optional Plot Twist 1d100 near completion or earlier if appropriate. The player decides whether and how it applies. | SPM Mission Builder 28 / 29, Plot Twists 75–76 / 76–77 | ACCEPTED |
| MISSION-005 | Payment guidance per person is 500eb Easy, 1,000eb Typical, 2,000eb Dangerous. SPM also permits non-cash terms. | CRB Pay for Job 381 / 382, SPM Mission Builder 28 / 29 | ACCEPTED |

OFFICIAL_OPTIONAL includes using the generator in place of known details,
extra lookups, twists and alternate payment. Category selection determines
the applicable detail table. Both people and mission items use 2d10 for
Street/Combat Zone detail and 1d10 for the other three categories.
These are unmodified lookups. No success threshold or automatic payout
applies. The tracker groups employer, summary, focus and specifics, twist,
payment and notes. Its fields do not impose mandatory generation steps.

[4.2](docs/phase-4/PHASE_4_2.md) implements the draft and payment guidance
portions, including alternative terms and optional fields. The [4.4 A services](docs/phase-4/PHASE_4_4_A.md)
coordinate generation and explicit acceptance. [4.4 B](docs/phase-4/PHASE_4_4_B.md)
persists preparation and evidence using the existing campaign transaction.
The Builder and [integration checks](docs/phase-4/PHASE_4_6.md) exercise these procedures. The owner formally accepted Phase 4.

### 8.5 Beat Charts

| ID | Official procedure | Section and pages (print / PDF) | Status |
| --- | --- | --- | --- |
| BEAT-001 | Open with one Hook, alternate middle Beats, end with a Climax followed by a Resolution. | CRB Beat Charts 395–397 / 396–398, SPM Beat Chart Tracker 103 / 104 | ACCEPTED |
| BEAT-002 | Hook engages, Development advances information or relationships, Cliffhanger brings action, Climax settles the central conflict and Resolution covers consequences. | CRB A Few Good Beats 397–408 / 398–409 | ACCEPTED |
| BEAT-003 | Use a known Hook or roll 1d10. Middle tables use 1d100 each. Climax and Resolution use separate 1d10 lookups if rolled. | SPM Beat Charts and Solo Play 28–29 / 29–30, Random Beat Chart 74–75 / 75–76 | ACCEPTED |
| BEAT-004 | Solo first middle Beat uses odd d6 or heads for Cliffhanger, even or tails for Development. Then alternate at each Beat end until ready for the Climax. | SPM Beat Charts and Solo Play 28–29 / 29–30, CRB Beat Charts 395 / 396 | ACCEPTED |
| BEAT-005 | Adapt to play. Reroll or choose a suitable result, use Oracle assistance, choose narrative endings or optionally look ahead. | SPM 28–30 / 29–31 including Future Beats, CRB Beat Chart flexibility 408 / 409 | ACCEPTED |

OFFICIAL Core pacing guidance favors a quieter middle opening after an
active Hook and the reverse after a quieter Hook. Similarly contrast
the final middle Beat with the Climax. Solo play supplies its own first
middle decision above. Do not override that result with Core pacing advice.
Hook rolls 8 and 9 use a Cliffhanger or Development respectively as the
Hook (SPM 74 / 75, CRB 398 / 399). No extra middle position is consumed.

OFFICIAL_OPTIONAL includes rolling the next Beat at the beginning of
the current one and using a Solo Play Clock at Beat ends to signal the
Climax when empty (SPM 25–26 / 26–27 and 29–30 / 30–31). Clock automation
remains in 6C. Three cycles are usually sufficient and more are discouraged.
The six middle spaces on the tracker illustrate that guidance.

APPLICATION_CONVENTION covers editable drafts, acceptance, local references,
branch alternatives, status labels, scene links and progress tracking.
Authored deviations remain player choices. No house rule is introduced.

[4.3](docs/phase-4/PHASE_4_3.md) implements the pure structure, dice
guidance, first-middle decision, Hook redirects and player-controlled
progress. Phase 4.4 A checks private table identities and expressions and
requires an explicit second lookup or authored Hook response. The chart workspace and
[integration checks](docs/phase-4/PHASE_4_6.md) exercise these procedures.
The owner formally accepted Phase 4.

### 8.6 World Database

Target phase: Phase 5

Most World Database behavior is an application convention.

Verify sourcebook-dependent classifications where applicable.

| ID | Mechanic | Candidate Source | Status |
| --- | --- | --- | --- |
| WORLD-001 | NPC classifications | SPM / CRB | UNVERIFIED |
| WORLD-002 | Applicable NPC generation | SPM / CRB | UNVERIFIED |
| WORLD-003 | Relevant world generation procedures | SPM / CRB | UNVERIFIED |

The following are application conventions:

- Persistent NPC records.
- Persistent faction records.
- Persistent location records.
- Relationship references.
- Clue records.
- Entity identifiers.
- Campaign ownership.
- Search and filtering.
- Cross-module references.

Do not invent numerical relationship, loyalty or reputation
mechanics and classify them as official.

### 8.7 Investigations

Target phase: Phase 6

| ID | Mechanic | Candidate Source | Status |
| --- | --- | --- | --- |
| INVEST-001 | Investigation setup | SPM | UNVERIFIED |
| INVEST-002 | Investigation resolution | SPM / CRB | UNVERIFIED |
| INVEST-003 | Applicable Skill Checks | SPM / CRB | UNVERIFIED |
| INVEST-004 | Investigation success conditions | SPM | UNVERIFIED |
| INVEST-005 | Investigation failure conditions | SPM | UNVERIFIED |
| INVEST-006 | Clue discovery procedures | SPM | UNVERIFIED |
| INVEST-007 | Applicable complications | SPM | UNVERIFIED |
| INVEST-008 | Failure and narrative continuation guidance | SPM | UNVERIFIED |

Verification considerations:

- Investigation initialization.
- Required mechanical inputs.
- Applicable checks.
- Success and failure tracking.
- Clue discovery conditions.
- Consequences of failure.
- Investigation completion conditions.
- Player-controlled narrative decisions.

Do not introduce an arbitrary investigation progress system
without classifying it appropriately.

### 8.8 Social Challenges

Target phase: Phase 6

| ID | Mechanic | Candidate Source | Status |
| --- | --- | --- | --- |
| SOCIAL-001 | Character interaction classifications | SPM | UNVERIFIED |
| SOCIAL-002 | Background Character interactions | SPM | UNVERIFIED |
| SOCIAL-003 | Supporting Character interactions | SPM | UNVERIFIED |
| SOCIAL-004 | Key Character interactions | SPM | UNVERIFIED |
| SOCIAL-005 | Applicable social Skill Checks | SPM / CRB | UNVERIFIED |
| SOCIAL-006 | Social Challenge resolution | SPM | UNVERIFIED |
| SOCIAL-007 | Social Challenge outcomes | SPM | UNVERIFIED |

Verification considerations:

- Character classification criteria.
- Interaction complexity.
- Required checks.
- Applicable modifiers.
- Success and failure conditions.
- Challenge progression.
- Challenge termination.
- Narrative interpretation.

Do not introduce a universal persuasion meter or relationship
score unless explicitly approved as an application convention
or house rule, as appropriate.

### 8.9 Solo Play Clocks

Target phase: Phase 6

| ID | Mechanic | Candidate Source | Status |
| --- | --- | --- | --- |
| CLOCK-001 | Clock initialization | SPM | UNVERIFIED |
| CLOCK-002 | Clock triggering conditions | SPM | UNVERIFIED |
| CLOCK-003 | Clock dice resolution | SPM | UNVERIFIED |
| CLOCK-004 | Clock state transitions | SPM | UNVERIFIED |
| CLOCK-005 | Clock completion conditions | SPM | UNVERIFIED |
| CLOCK-006 | Clock consequences | SPM | UNVERIFIED |
| CLOCK-007 | Applicable clock lifecycle rules | SPM | UNVERIFIED |

Verification considerations:

- Initial clock state.
- Required dice.
- Triggering conditions.
- Exact resolution procedure.
- State transition rules.
- Completion conditions.
- Consequence application.
- Whether clocks may reset, repeat or terminate early.

Do not substitute generic segmented progress clocks from
Blades in the Dark or other unrelated tabletop systems.

A visual representation of a clock is an application convention.

Its mechanical behavior must follow the verified sourcebook.

## 9. Application Convention Registry

The following conventions are established for the application.

| ID | Convention | Target Phase |
| --- | --- | --- |
| APP-001 | Stable entity identifiers | 0 |
| APP-002 | Versioned persistence schemas | 0 |
| APP-003 | Explicit application commands | 0 |
| APP-004 | Shared campaign events | 0 |
| APP-005 | Campaign-specific data ownership | 1 |
| APP-006 | Optional chapter organization | 1 |
| APP-007 | Independent mission and session lifecycles | 1 |
| APP-008 | Lightweight participant records | 1 |
| APP-009 | Automatic and manual dice input | 2 |
| APP-010 | Mechanical result history | 2 |
| APP-011 | Generated suggestion acceptance workflow | 2 |
| APP-012 | Versioned content packs | 3 |
| APP-013 | Editable mission drafts | 4 |
| APP-014 | Persistent world entity references | 5 |
| APP-015 | Journal and mechanical history separation | 7 |
| APP-016 | Markdown journal export | 7 |
| APP-017 | Versioned import and export contracts | 8 |
| APP-018 | Backup and recovery workflows | 8 |

These conventions do not establish additional official gameplay
mechanics.

Implementation details remain subject to architectural planning
and owner approval.

## 10. Detailed Mechanic Record Template

Create a detailed record when a mechanic is verified for
implementation.

### Mechanic ID: [ID]

Name:

Classification:

Verification status:

Target phase:

Source ID:

Sourcebook edition or revision:

Sourcebook section:

Printed page:

PDF page:

#### Mechanical Purpose

Describe what the mechanic resolves.

#### Inputs

Identify required values and their permitted ranges.

#### Resolution Procedure

Summarize the verified mechanical steps in implementation-oriented
language.

#### Modifiers and Restrictions

Identify applicable conditions, modifiers and limitations.

#### Outcomes

Describe possible mechanical results.

#### Boundary Conditions

Describe ties, exceptional rolls, invalid inputs and relevant
edge cases.

#### Player Authority

Identify decisions that remain under player control.

#### Application Conventions

Describe application behavior that is not an official mechanic.

#### Implementation References

Record relevant source files after implementation.

#### Verification Tests

Record relevant automated test files or test groups.

#### Open Questions

Record unresolved sourcebook or implementation ambiguities.

#### Acceptance Record

Record owner acceptance or reference DEVELOPMENT_LOG.md.

## 11. Randomness and Mechanical Transparency

Automatic and manual dice resolution must use the same verified
mechanical evaluation procedures.

The random source determines rolled values.

The mechanical resolver determines their meaning.

Keep these responsibilities separate.

Record relevant information where applicable:

- Dice expression.
- Individual die results.
- Base values.
- Modifiers.
- Critical roll behavior.
- Final mechanical result.
- Difficulty Value or opposing result.
- Source mechanic identifier.
- Automatic or manual input origin.

Deterministic random sources must be available for automated tests.

Manual input must be validated against the applicable dice range.

Do not silently reroll inconvenient results.

Do not allow presentation components to reinterpret authoritative
mechanical results independently.

## 12. Narrative Interpretation and Player Agency

Mechanical outcomes and narrative outcomes are distinct.

A mechanical result may provide:

- Success.
- Failure.
- A generated prompt.
- A complication.
- A triggered consequence.
- Another sourcebook-defined result.

The player determines how applicable results are interpreted
within the campaign.

Preserve the original mechanical result when the player chooses
a different narrative interpretation.

Where appropriate, record:

- Original result.
- Player interpretation.
- Acceptance or rejection.
- Applied campaign changes.

Do not automatically convert every generated suggestion into
persistent campaign facts.

Do not silently modify previously accepted campaign information.

## 13. Content Pack Provenance

Content pack definitions must identify their provenance.

Recommended metadata:

- Stable content pack identifier.
- Content pack name.
- Content pack version.
- Schema version.
- Applicable ruleset.
- Source references.
- Content origin.
- Applicable permissions or license information.
- Dependencies where required.

Distinguish between:

- Official sourcebook-derived content.
- Original application content.
- User-authored content.
- Approved third-party content.

A source citation does not itself grant permission to redistribute
copyrighted content.

Keep private sourcebook files and extracted sourcebook dumps
outside version control.

Do not assume that a complete official random table may be
distributed merely because it is implemented as JSON.

Where distribution permissions are uncertain, use original or
synthetic fixtures and defer distribution decisions.

The content loading architecture must support user-provided
content without requiring private sourcebook files to be committed.

## 14. Deferred Rules

The following systems are not approved for v0.1.0 implementation:

- Full character creation.
- Full character progression.
- Complete Role Ability systems.
- Inventory and equipment management.
- Economy and banking.
- Fixer and Gig Manager.
- Shops and Night Markets.
- Ripperdoc services.
- Housing and lifestyle systems.
- Black Chrome mechanics.
- Netrunning.
- Quick and Dirty Netrunning.
- FNF interoperability.

Quick and Dirty Combat is deliberately excluded rather than
scheduled as a future Solo Companion combat module.

Tactical combat remains the responsibility of FNF.

## 15. House Rule Registry

No house rules are approved for the initial release at the time
of this document's creation.

Campaign-specific modifications must not become global
application behavior without explicit owner approval.

Use the following record format for future approved house rules:

| Field | Value |
| --- | --- |
| House Rule ID | HR-[number] |
| Name | |
| Original mechanic | |
| Source reference | |
| Modified procedure | |
| Reason | |
| Affected modules | |
| Activation behavior | |
| Owner approval | |
| Implementation status | |

The application is not required to implement a generalized house
rule engine in v0.1.0.

## 16. Initial Rules Verification Tasks

During Phase 0 architectural planning:

- Confirm both primary sourcebook files exist.
- Confirm private sourcebooks remain ignored by Git.
- Inspect title and publication information.
- Identify available editions or revisions.
- Determine printed and PDF page numbering conventions.
- Confirm that relevant text and tables can be inspected.
- Establish a practical sourcebook consultation workflow.
- Identify relevant sections for future implementation phases.

Do not attempt to implement or exhaustively verify every gameplay
mechanic during Phase 0.

Detailed mechanical verification occurs immediately before the
relevant implementation batch.

## 17. Rules Reference Maintenance

Update this document when:

- A mechanic is verified.
- A mechanical interpretation is approved.
- An official optional procedure is adopted.
- A house rule is approved.
- A relevant sourcebook revision changes.
- A mechanical implementation is accepted.
- An unresolved rules question is discovered.

Keep detailed records proportional to implementation complexity.

Related mechanics may share a detailed verification record when
their source references and behavior remain unambiguous.

Do not duplicate large portions of sourcebook text.

Maintain traceability between rules references, implementation
behavior, automated tests and owner acceptance.

## Phase 0 Foundation Acceptance Reference Update

Date: 2026-12-30

### Current Private Reference Inventory

The following files were confirmed in the local references
directory during the repository audit:

- references/Cyberpunk RED Core Rulebook.pdf
- references/Cyberpunk RED Single Player Mode.pdf

These filenames supersede earlier local filename references.

File presence does not establish edition, revision, errata
status or printed-to-PDF pagination correspondence.

Both files remain excluded from Git.

### Mechanical Implementation Status

Phase 0 establishes application infrastructure only.

No Cyberpunk RED gameplay mechanic has been implemented
as part of the accepted foundation.

In particular:

- The random source adapter is not a Cyberpunk RED dice engine.
- Campaign event envelopes are application infrastructure.
- Entity revision tracking is an application convention.
- Campaign ownership validation is an application convention.
- Database transactions are application infrastructure.
- Workspace navigation is an application convention.

The existence of a module route does not establish implementation
or verification of the corresponding sourcebook procedure.

### Outstanding Source Verification

Before implementing relevant sourcebook-dependent mechanics:

1. Identify the sourcebook edition and revision.
2. Establish printed and PDF page correspondence.
3. Identify applicable errata where necessary.
4. Locate the relevant mechanical procedure.
5. Distinguish mandatory and optional mechanics.
6. Identify application conventions and house rules separately.
7. Record implementation assumptions and edge cases.
8. Establish appropriate rules regression tests.

Previously recorded research remains useful but must not be
represented as newly verified during Phase 0 acceptance.

### Phase 1 Rules Boundary

Campaign organization, entity ownership, persistence and
interface behavior are primarily application-level concerns.

Sourcebook-dependent assumptions must still be verified
when they influence campaign behavior.

Do not invent mandatory campaign structures or narrative
progression rules unsupported by the applicable sourcebooks.

Preserve player authority over narrative outcomes.

### Deferred Mechanics

Quick and Dirty Combat remains excluded.

Tactical combat remains the responsibility of the independent
Friday Night Firefight application.

Netrunning, Black Chrome content and other deferred expansions
remain outside the current implementation scope.

No private sourcebook text or extracted content may be
committed as part of documentation reconciliation.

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

## Phase 1.1 Campaign Rules Boundary

Campaign entity schemas, lifecycle states, narrative ordering,
workspace selection and persistence behavior are classified
as APPLICATION_CONVENTION.

Relevant narrative guidance is recorded in:

    docs/phase-1/CAMPAIGN_REQUIREMENTS.md

No gameplay mechanics are implemented by Phase 1.1.

Previously outstanding sourcebook verification remains
outstanding.

## Phase 1.2 Campaign Domain Conventions

Classification: APPLICATION_CONVENTION

Implemented conventions:

- Campaign descriptive field validation.
- Authored, emergent and hybrid approaches.
- Explicit campaign lifecycle transitions.
- Archive and restoration policies.
- Entity revision and timestamp handling.

These conventions organize solo campaign records.

They do not modify official Cyberpunk RED gameplay
mechanics or automatically resolve narrative outcomes.

Implementation contract:

    docs/phase-1/CAMPAIGN_DOMAIN.md

## Phase 1.3 Campaign Persistence Implementation

Classification: APPLICATION_CONVENTION.

Campaign persistence, revision conflict protection,
database migration and transactional storage are
application infrastructure conventions.

No official gameplay mechanics are modified.

## Phase 1.4 Campaign Application Services Implementation

Classification: APPLICATION_CONVENTION.

Campaign commands, queries, revision protection, event
recording and workspace selection are application policies.

No official Cyberpunk RED gameplay mechanics were modified.

## Participant Management Conventions

Participant classifications (protagonist, crew-member, companion)
and statuses (active, inactive, retired) are application conventions.

These statuses do not represent Cyberpunk RED health, death,
combat conditions or official mechanical classifications.

Participant role text does not implement Role Abilities.

## Chapter Management Conventions

Chapter statuses, numeric positions, deterministic ordering
and reversible status transitions are application conventions.

Chapter completion does not automatically advance campaign
progress or associated narrative entities.

### Phase 1.8 — Missions acceptance (2026-12-31)

Phase 1.8 is accepted. Mission domain, persistence, application
services and management UI are implemented and verified.

Baseline: 1386 passing tests across 73 files, database version 5.
All ten owner manual acceptance checks passed.

Mission lifecycle and organization are application conventions.
Procedural mission generation remains deferred to Phase 4.

Reference: `docs/phase-1/CAMPAIGN_MISSIONS.md`.

Next: Phase 1.9 — Objectives.

## Phase 1.9 - Objective management

Objective records, required/optional classification, ordering,
status transitions and persistence are application conventions.
Objective completion does not automatically advance missions
or campaigns. Narrative decisions remain player-controlled.

### Scene management classification

Phase 1.10 scene lifecycle, ordering, location text and
mission associations are application conventions.
They do not introduce or replace official Cyberpunk RED rules.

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

### Phase 3.5 D · Single Player Mode

Printed pp. 12–13 and 32 cover closed questions. Page 13 points to
three separate 1d100 word lists on pp. 34–36. Morale uses pp. 20–21
and 32. The index on p. 33 leads to the tables on pp. 34–89 and the
visual dice aid on p. 90. Each printed page here is one below its
one-based PDF position. See [D coverage](docs/phase-3/PHASE_3_5_D.md).
Pack IDs, the artwork locator, source filters and original 1d6 starters
are application conventions. The private library carries no rules changes.
