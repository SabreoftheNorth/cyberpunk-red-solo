# Phase 3 completion review · 1 January 2027

**The owner formally accepted Phase 3 with “Weak Kingsley” on 1 January 2027, including the 3.6 follow-up and application-wide visual recovery.**
The owner accepted F, including artwork, with “Weak Kingsley”. The original
[roadmap §6](../../ROADMAP.md) and [project context §§6.4–6.5](../../PROJECT_CONTEXT.md)
still govern functional acceptance. The owner approved the four follow-up requirements and their necessary persisted changes.

## Requirement coverage

| Requirement | Classification | Evidence or gap |
| --- | --- | --- |
| Reusable domain model, dice-based selection, ranges and deterministic resolution | Implemented and verified | Domain and application tests cover reachable totals, modifiers, boundaries, gaps and invalid definitions independently of React. |
| Manual and automatic table dice | Implemented and verified | Physical values and automatic dice both resolve through the same engine. |
| Direct manual selection of a result | Implemented and verified | View entries → Choose saves the entry, origin and null roll. Manual and automatic rolls retain their dice. |
| Nested references, conditions, missing targets and cycles | Implemented and verified | Schema 2 validates same-pack exact revisions, all paths and an eight-table limit. Players resolve optional and conditional decisions. History records each step. |
| Versioned JSON definitions, pack validation, loading and reuse | Implemented and verified | Pack schema, pack and table versions are distinct. Duplicate IDs fail without replacement. Settings imports and restores validated packs. |
| User-created random tables | Implemented and verified | User-authored v1 JSON can be imported, persisted, rolled and reloaded. In-app authoring would be new scope requiring owner approval. |
| Content provenance and version tracking | Implemented and verified | New catalog results and prompt attempts capture declared pack ID, title, version and classification alongside the table and entry. Legacy gaps remain unknown. Declarations do not prove authorship. |
| Content distribution and permissions | Implemented and verified | The local private pack and sourcebooks are ignored and excluded from public builds. Only original Street Signals prompts ship. |
| Random Tables, Settings management and degraded recovery | Implemented and verified | Search, filters, entry previews, explicit startup choice, excluded-record export, suspended imports and presets, no fallback or destructive repair. |
| Check, Closed and Open Questions, probability and prompt combinations | Implemented and verified | Skill check link opens a check, Closed uses the chosen probability, Open supports explicit tables, the optional trio, additions and individual rerolls. Checks record mechanics and support notes. They have no separate persisted question field. |
| Player interpretation, authority and isolation | Implemented and verified | Saved editable notes, explicit blank edits, stale-write checks, campaign or standalone scope. No generated result writes narrative facts. |
| Acceptance, modification and rejection | Implemented and verified | Keep, Pass, clearing a decision, edited suggestions and notes persist independently of originals and prompt attempts. |
| Table result history, rerolls and save reliability | Implemented and verified | Scoped snapshots survive reload and pack loss. Attempts remain available. Retrying reuses the original record and handles ambiguous writes. Damaged-history recovery is limited as described below. |
| Supported official library | Implemented and verified | [D inventory](PHASE_3_5_D.md) covers 112 lookups, 2,387 ranges and all 5,257 reachable totals in each mode. Includes ten condition rows, eighteen templates and one artwork locator. |
| Complete automated book procedures | Partially implemented | Five selector groups have optional navigation. Players handle other instructions, conditions, quantities, external references and template meanings. Pages 64 and 90 require visual reference. Comprehensive automation is outside the approved scope. |
| Deferred work | Explicitly deferred | Mission Builder and beat sequencing belong to Phase 4. Custom uploads, PWA and live cross-tab registry updates remain outside this batch. Quick and Dirty Combat is excluded. |
| Persistent format changes | Implemented and verified | Owner authorized the four changes. IndexedDB v11 preserves old rows and permits mixed snapshot versions. |

## Authorized follow-up · 1 January 2027

- **Choice and links**. View entries supports a direct choice in Random Tables.
  Automatic rolls resolve required links. Manual rolls and direct choices
  pause for the next input. Optional and conditional links always wait for
  the player. Each continuation creates a new cumulative result. Continue
  follow-up in History can branch from an earlier pending snapshot.
  [Pack contract and private import instructions](CONTENT_PACKS.md).
- **History**. The original roll, its ordered path and each prompt attempt
  stay immutable. A player can save a separate suggestion and interpretation
  and can toggle Keep or Pass on a table, Closed or Open result. Changes
  compare the edited field against its saved baseline within the original
  scope and transaction. Replaying a save cannot replace later edits.
- **Compatibility**. Close older builds before upgrading. Version 11 marks
  a mixed-format boundary with unchanged stores, keys and indexes. It does
  not rewrite campaigns, roll history or pack JSON. Version 1 snapshots
  remain readable and editable, including explicitly cleared notes. Bare
  non-catalog snapshots retain the legacy shape. Newly generated catalog
  results use version 2. All steps share one declared pack revision per
  chain. Missing old provenance stays unknown and old decisions stay unset.
  Prior clients cannot reliably read the new formats. Downgrade is unsupported.
- **Recovery**. Existing snapshots render without registry lookups.
  A new target or reroll requires the matching source. Damaged packs
  retain the existing explicit recovery and export flow.
- **Verification**. Full npm run verify passed 2,475 tests in 108 files,
  TypeScript, ESLint, production build (599 ms) and formatting. JavaScript
  is 713.18 kB (202.21 kB gzip) with the existing chunk warning.
  Tests include a populated v10 upgrade, invalid graphs, selection without
  random draws, manual continuation after remount, stale and archived writes,
  retry, scope, pack loss and integrity checks.
- **Local checks**. All 5,257 original totals passed in each dice mode.
  The optional private companion matched the original 32 definitions for
  ranges, entries, dice and source references. All 27 links resolved and
  skipped. Isolated Brave profiles exercised coexistence, resume after
  reload, manual and skipped steps, independent edits, search, official
  prompts, rerolls and explicit degraded recovery. The linked result had
  no page overflow at 390, 1366 and 1920 pixels.

## Rules and conventions

Single Player Mode printed pp. 12–13 and 32 govern question types and the
Closed Oracle. The three lists on pp. 34–36 are independent 1d100 tables.
Using that trio is optional guidance. The player may choose other relevant
tables and interpret the results. Core Rulebook printed pp. 129–130 govern
checks, ties, critical dice and Luck. See [rules provenance](../../RULES_REFERENCE.md).
The 1d6 starters, pack IDs, filters, reroll snapshots, limits, notes and
Keep/Pass controls are application conventions. No house rules were added.

## Initial integration and technical review before the follow-up

- Targeted checks passed 78 tests in eight files before two additional reference-rejection cases. Full npm run verify passed 2,468 tests in 107 files, TypeScript, ESLint, production build (570 ms) and Prettier. Migration tests cover populated v8 and v9 upgrades. IndexedDB remains v10 and roll snapshots v1.
- Isolated production Brave sessions exercised first run, standalone and two campaigns, checks and generic dice, Closed and Open Questions, scene creation and selection, reload, archive, read-only access, restoration and separate histories. The Skill check link now leaves generic mode while preserving input and any selected opposed setup.
- A custom 2d6+1 file resolved 13 after reload. Private trio readings 1, 100 and 50, selective reroll, saved-note search and standalone table rolls matched expected results. A malformed test row and conflicting test pack required explicit continuation. Six history rows remained readable, including an excluded source. Imports and presets stayed disabled. Only isolated fixtures were used.
- Official book and private pack checksums matched the D inventory. The local harness reran all totals in both modes. The production JavaScript chunk is 701.70 kB (198.84 kB gzip), above Vite's warning threshold. City and relay PNGs are 2.45 and 2.87 MB. Each ships once. Retain approved art and measure before compression or splitting.
- An isolated fake IndexedDB run loaded, validated and sorted 1,000 synthetic records in 516 ms. It included 900 dice rolls and 100 successive snapshots of one prompt. The 100 snapshots used about 1.84 million JSON characters versus 36,074 for the last snapshot. This is a diagnostic sample, not a browser latency guarantee. Standalone listing scans all scopes. Campaign queries use an index. Both validate and sort the full scope.
- Catalog metadata avoids copying every entry during search. Import still reparses stored packs. Broad campaign transactions, equal-time event ordering and multi-tab changes remain review items. A corrupt history row blocks its scoped list without deletion. Agree on an explicit recovery policy before changing that behavior.
- Unsent drafts, pending retries and display settings survive in-app navigation only. The follow-up made saved Keep and Pass decisions durable. Closing or reloading can lose them. Persistent history and settings have different lifetimes. Durable drafts, backup, eviction and cross-tab protection remain open risks.
- F covered narrow screens, compact mode, contrast, focus return and artwork suppression. This checkpoint used Brave on Linux. Screen readers, other browser engines, long-text stress and full browser zoom remain unverified.

## Manual regression checklist retained for future checks

- [ ] Try a standalone check and Oracle question, then create or select a campaign. Verify separate history.
- [ ] Choose an independent scene, reload and confirm the context and artwork. Toggle artwork off and back on.
- [ ] Try a natural 1 or 10, an opposed tie, a custom DV and generic dice. Check the arithmetic and note.
- [ ] Compare original and private tables, reroll one prompt and edit an interpretation. Save a modified suggestion and Keep, reload and check attempts, original text and both edits. Switch to Pass and then clear it.
- [ ] Review archived records and restore a test campaign. Review degraded recovery evidence without damaging real data.
- [ ] Check an old campaign and its notes and packs after upgrade. Confirm older unknown provenance and unset decisions.
- [ ] Compare Choose with manual and automatic rolls. Confirm direct choice has no dice. Follow a linked entry, then reopen a pending snapshot from History and skip an optional branch. Check sources and steps.
- [x] Formal owner acceptance recorded on 1 January 2027.

**Phase 4 readiness.** The four approved gaps are addressed. Phase 3 is complete. Phase 4 requires separate verification of mission and Beat Chart procedures and explicit authorization. No Phase 4 work has begun.
