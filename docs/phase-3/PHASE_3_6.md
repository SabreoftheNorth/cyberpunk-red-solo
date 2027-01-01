# Phase 3 completion review · 1 January 2027

**Visual recovery accepted. Integration verified. Formal acceptance pending.**
The owner accepted F, including artwork, with “Weak Kingsley”. The original
[roadmap §6](../../ROADMAP.md) and [project context §§6.4–6.5](../../PROJECT_CONTEXT.md)
still govern functional acceptance. The choices below have not been waived.

## Requirement coverage

| Requirement | Classification | Evidence or gap |
| --- | --- | --- |
| Reusable domain model, dice-based selection, ranges and deterministic resolution | Implemented and verified | Domain and application tests cover reachable totals, modifiers, boundaries, gaps and invalid definitions independently of React. |
| Manual and automatic table dice | Implemented and verified | Physical values and automatic dice both resolve through the same engine. |
| Direct manual selection of a result | Outstanding and required for Phase 3 acceptance | Entry previews do not select or record a result. A physical die reading cannot represent a player choice. |
| Nested references, conditions, missing targets and cycles | Partially implemented | Players choose conditions and follow printed directions. Schema v1 rejects reference fields including self-links and missing targets atomically. No graph traversal or cycle detection exists. Required where linked execution is expected. |
| Versioned JSON definitions, pack validation, loading and reuse | Implemented and verified | Pack schema, pack and table versions are distinct. Duplicate IDs fail without replacement. Settings imports and restores validated packs. |
| User-created random tables | Implemented and verified | User-authored v1 JSON can be imported, persisted, rolled and reloaded. In-app authoring would be new scope requiring owner approval. |
| Content provenance and version tracking | Partially implemented | Installed packs retain declared ID, title, version and classification. Every table result snapshots table ID, version, source, entry and dice. Open prompts also store pack ID and classification. Neither stores pack version. Standalone table results lack pack ID and classification. Declarations cannot authenticate authorship. |
| Content distribution and permissions | Implemented and verified | The local private pack and sourcebooks are ignored and excluded from public builds. Only original Street Signals prompts ship. |
| Random Tables, Settings management and degraded recovery | Implemented and verified | Search, filters, entry previews, explicit startup choice, excluded-record export, suspended imports and presets, no fallback or destructive repair. |
| Check, Closed and Open Questions, probability and prompt combinations | Implemented and verified | Skill check link opens a check, Closed uses the chosen probability, Open supports explicit tables, the optional trio, additions and individual rerolls. Checks record mechanics and support notes. They have no separate persisted question field. |
| Player interpretation, authority and isolation | Implemented and verified | Saved editable notes, explicit blank edits, stale-write checks, campaign or standalone scope. No generated result writes narrative facts. |
| Acceptance, modification and rejection | Partially implemented | Keep and Pass are reversible session markers. Notes persist independently. No durable disposition or separate modified suggestion is recorded. Original outcomes remain immutable. |
| Table result history, rerolls and save reliability | Implemented and verified | Scoped snapshots survive reload and pack loss. Attempts remain available. Retrying reuses the original record and handles ambiguous writes. Damaged-history recovery is limited as described below. |
| Supported official library | Implemented and verified | [D inventory](PHASE_3_5_D.md) covers 112 lookups, 2,387 ranges and all 5,257 reachable totals in each mode. Includes ten condition rows, eighteen templates and one artwork locator. |
| Complete automated book procedures | Partially implemented | The player handles branches, condition choice, quantities and external references. Page 64 artwork requires the book. Template slots need player meanings. Page 90 is a visual aid. |
| Deferred work | Explicitly deferred | Mission Builder and beat sequencing belong to Phase 4. Custom uploads, PWA and live cross-tab registry updates remain outside this batch. Quick and Dirty Combat is excluded. |
| Persistent format changes and substantial extensions | Requiring owner approval | No format or migration changes were made. See decisions below. |

## Decisions before formal acceptance

1. **Direct selection.** Recommend a distinct chosen-entry result with source, entry and no fabricated dice. Approve a versioned history extension or explicitly defer the requirement.
2. **References.** Approve a bounded linked-table format and resolver with target/version checks, cycle and depth guards, explicit choices and recorded steps, or explicitly accept manual follow-through for this release.
3. **Disposition and modification.** Confirm whether session markers and persistent interpretation satisfy this release. Otherwise approve separate saved dispositions and player-edited text alongside immutable outcomes.
4. **Provenance.** Decide whether current table-level history is sufficient. Recommend capturing full pack identity, version and declared classification on new results in the same approved revision as direct selection. Preserve older snapshots with unknown metadata. Never infer old provenance from the current library.

For any persisted change, review compatibility, old-reader behavior and migration tests before implementation. No owner decision is implied by automated success.

## Rules and conventions

Single Player Mode printed pp. 12–13 and 32 govern question types and the
Closed Oracle. The three lists on pp. 34–36 are independent 1d100 tables.
Using that trio is optional guidance. The player may choose other relevant
tables and interpret the results. Core Rulebook printed pp. 129–130 govern
checks, ties, critical dice and Luck. See [rules provenance](../../RULES_REFERENCE.md).
The 1d6 starters, pack IDs, filters, reroll snapshots, limits, notes and
Keep/Pass controls are application conventions. No house rules were added.

## Verification and technical review

- Targeted checks passed 78 tests in eight files before two additional reference-rejection cases. Full npm run verify passed 2,468 tests in 107 files, TypeScript, ESLint, production build (570 ms) and Prettier. Migration tests cover populated v8 and v9 upgrades. IndexedDB remains v10 and roll snapshots v1.
- Isolated production Brave sessions exercised first run, standalone and two campaigns, checks and generic dice, Closed and Open Questions, scene creation and selection, reload, archive, read-only access, restoration and separate histories. The Skill check link now leaves generic mode while preserving input and any selected opposed setup.
- A custom 2d6+1 file resolved 13 after reload. Private trio readings 1, 100 and 50, selective reroll, saved-note search and standalone table rolls matched expected results. A malformed test row and conflicting test pack required explicit continuation. Six history rows remained readable, including an excluded source. Imports and presets stayed disabled. Only isolated fixtures were used.
- Official book and private pack checksums matched the D inventory. The local harness reran all totals in both modes. The production JavaScript chunk is 701.70 kB (198.84 kB gzip), above Vite's warning threshold. City and relay PNGs are 2.45 and 2.87 MB. Each ships once. Retain approved art and measure before compression or splitting.
- An isolated fake IndexedDB run loaded, validated and sorted 1,000 synthetic records in 516 ms. It included 900 dice rolls and 100 successive snapshots of one prompt. The 100 snapshots used about 1.84 million JSON characters versus 36,074 for the last snapshot. This is a diagnostic sample, not a browser latency guarantee. Standalone listing scans all scopes. Campaign queries use an index. Both validate and sort the full scope.
- Catalog metadata avoids copying every entry during search. Import still reparses stored packs. Broad campaign transactions, equal-time event ordering and multi-tab changes remain review items. A corrupt history row blocks its scoped list without deletion. Agree on an explicit recovery policy before changing that behavior.
- Unsent drafts, pending retries, display settings and Keep/Pass survive in-app navigation only. Closing or reloading can lose them. Persistent history and settings have different lifetimes. Durable drafts, backup, eviction and cross-tab protection remain open risks.
- F covered narrow screens, compact mode, contrast, focus return and artwork suppression. This checkpoint used Brave on Linux. Screen readers, other browser engines, long-text stress and full browser zoom remain unverified.

## Owner checklist

- [ ] Try a standalone check and Oracle question, then create or select a campaign. Verify separate history.
- [ ] Choose an independent scene, reload and confirm the context and artwork. Toggle artwork off and back on.
- [ ] Try a natural 1 or 10, an opposed tie, a custom DV and generic dice. Check the arithmetic and note.
- [ ] Compare original and private tables, reroll one prompt and edit an interpretation. Reload and check attempts, saved text and cleared session markers.
- [ ] Review archived records and restore a test campaign. Review degraded recovery evidence without damaging real data.
- [ ] Record the four scope decisions above and formal acceptance only after outstanding items are implemented or explicitly deferred.

**Phase 4 readiness.** The flat table engine is usable. Formal Phase 3 exit is blocked by unresolved scope decisions. Phase 4 also requires separate verification of mission and Beat Chart procedures and explicit authorization. No Phase 4 work has begun.
