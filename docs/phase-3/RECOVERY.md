# Phase 3 recovery

## Owner decisions · 31 December 2026

Phases 0–2 remain functionally accepted. Phase 3.1–3.4 are implemented. The owner rejected the Phase 3.5 production interface and reopened presentation across **the entire application**. Phase 3.6 remains open.

The owner confirmed Phase 3.5 A with “Weak Kingsley”. The design direction is visually accepted for Phases 0–3 and future development. The owner subsequently accepted application-wide visual recovery through F. The owner accepted the original B corrections and approved pack recovery followed by C1. Both are implemented and verified. The owner confirmed C1 visual and functional acceptance with “Weak Kingsley” and authorized C2. C2 was subsequently accepted. On 1 January 2027 the owner accepted C3 visually and functionally. The owner subsequently accepted D and E visually and functionally. F was accepted including artwork. Formal Phase 3 acceptance remains pending. The owner has approved the sequence D, E, F and 3.6. Record “Weak Kingsley” at each checkpoint and proceed directly to the next approved batch. Stop after 3.6. Use representative captures and concise reports. No schema changes, commits or tags are authorized.

Keep the accepted local design archive intact under `.local-data/phase-3.5-a/`. It is Git-ignored and must be preserved separately when moving workspaces. The dated proposal inside the archive records its pre-approval status. This file records the subsequent decision.

- `Solo-Companion.html` is the offline interaction reference. Its example campaign, content and notes are temporary.
- `Review.html` and `renders/` cover 23 screen states at 1366×768 and 1920×1080.
- `assets/city.png`, `assets/relay.png`, `assets/art-direction.txt`, local fonts, credits and `source/` preserve the artwork and reproducible design materials.
- `DESIGN_DIRECTION.md` records the component language, two walkthroughs and acceptance considerations.

## Application-wide roadmap

| Batch | Scope and review gate |
| --- | --- |
| 3.5 A | Visually accepted. Scene and player action lead, the outcome stays adjacent and advanced options appear when needed. Use the approved hierarchy, typography, contrast, art direction and desktop density. FNF stays a separate read-only benchmark. |
| 3.5 B | Correctness, scope isolation, in-session drafts, save retries and interpretation integrity. Accepted. [Approved recovery follow-up](PHASE_3_5_B.md) implemented and verified. |
| 3.5 C1 | [Visually and functionally accepted](PHASE_3_5_C1.md). Shared tokens, components, review gallery, shell, navigation, responsive layouts, focus, keyboard access, error states, Settings and system screens. Preserve routes and compact navigation. |
| 3.5 C2 | [Accepted](PHASE_3_5_C2.md). First run, standalone access, campaign library, creation, editing, lifecycle, archive and restore, selection and scene-led Overview. Test fresh, returning, unselected, crew and solo cases. |
| 3.5 C3 | [Accepted](PHASE_3_5_C3.md). All six narrative rosters, dedicated Missions view, Participants, Chapters, Objectives, Scenes and Sessions. Cover linked detail, dialogs, forms, dirty state, stale edits, status and read-only cases. Preserve every supported command. |
| 3.5 D | [Accepted](PHASE_3_5_D.md). Playable Random Tables, original defaults, private official library, import and content management in Settings. See the private content requirement below. |
| 3.5 E | [Accepted](PHASE_3_5_E.md). Oracle, editable interpretations and history. Preserve source, attempts, scope, explicit choices, rerolls, additions, manual inputs and player control. |
| 3.5 F | [Accepted](PHASE_3_5_F.md). Dice, standard and opposed checks, Check Question link and consistent action, result and history behavior throughout. Review both complete journeys at both desktop sizes, compact mode, long text, narrow screens, zoom, keyboard and assistive technology. |
| 3.6 | [Integration verified, decisions pending](PHASE_3_6.md). Resolve all ROADMAP §6 requirements or document explicit owner-approved changes. Verify recovery, populated upgrades, data integrity and scale. Reconcile documentation and obtain separate functional and visual acceptance. |

Every batch needs scope approval, appropriate targeted checks, full verification for implementation acceptance and owner review. “Weak Kingsley” accepts the current batch and permits only a next batch already approved. Git operations require separate explicit authorization.

## 3.5 D private official library requirement

Recorded during B. [D coverage and limitations](PHASE_3_5_D.md) document the local delivery.

1. Inventory the **complete random table library** in the local `references/Cyberpunk RED Single Player Mode.pdf`. Include every table supported by the engine, beyond the Open Question trio. Do not enable excluded combat or deferred gameplay modules.
2. Verify expressions, modifiers, reachable ranges, every entry, source section, printed page and corresponding PDF position against the book. The owner's correction specifies **1d100** for the official Verb, Noun and Adjective tables. The preview's 1d6 examples are synthetic. Verify each independently at D.
3. Record unsupported tables and precisely which capabilities are missing, including any nested, conditional or multi-step procedures. Never flatten a procedure or invent missing data. Bring required engine or format changes back for approval.
4. Prepare a versioned private pack locally outside Git, public builds, fixtures, documentation and distribution. Keep official, original, custom and homebrew provenance distinct. A user declaration alone cannot authenticate a pack. Use synthetic fixtures for public tests.
5. Validate import, persistence, reload, manual and automatic boundaries, identifier collisions, explicit preset mapping and coexistence with existing v10 imports. Offer clearly labeled original starters independently, without silently inserting or replacing user data.

## Approved artwork requirement for F

Apply atmospheric Night City artwork to ordinary player-created campaigns,
including Overview with no scene selected, and appropriate gameplay screens.
Use dark gradients and overlays to protect readability. Respect the existing
visibility preference and show neutral backgrounds when disabled. This
supersedes the C2 neutral treatment for player campaigns. Custom uploads
remain separate and require approval for any new scope or persistence.
F implements this treatment with the existing city artwork.

## Remaining audit register

- Review Keep and Pass in 3.6. They currently survive route changes only within the active session. Reload clears the markers. Saved interpretations and raw results persist independently. Persistent decisions require separate approval for any schema change.

- Define direct entry selection separately from manual dice, nested references, cycle and missing-target handling, explicit accept/modify/reject semantics and requirements for in-app table authorship. Keep raw results and all attempts.
- Review complete pack provenance in snapshots and any required versioned migration. Never rewrite existing historical rolls to infer missing metadata.
- Decide non-destructive handling for a damaged history row blocking an entire scoped list. Keep cross-tab refresh, durable pending saves, backup, eviction and recovery risks visible.
- Measure history scans and sorting, cumulative reroll storage, catalog copies, repeated JSON parsing, broad campaign transactions, equal-time event ordering and bundle size. Recheck browser accessibility and workflow coverage.
- Preserve offline operation, deterministic domain tests, existing migration and empty-library regressions, manual dice, independent campaigns and player agency. No Quick and Dirty Combat, FNF integration or Phase 4 implementation.
