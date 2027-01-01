# Phase 3.5 D · Random Tables and content

1 January 2027. The owner accepted C3 visually and functionally with
“Weak Kingsley”. D was subsequently accepted visually and functionally with “Weak Kingsley”.

The [3.6 extension](CONTENT_PACKS.md) adds direct choice and a separate
private linked companion. The D inventory below describes the unchanged
flat library.

## Play and import

Random Tables opens directly into the library. A fresh workspace offers
Street Signals, six original 1d6 tables from the approved prototype.
Adding them requires one explicit action. Nothing is installed at startup.
Search, choose a source or category, use arrow keys within the table list
and select with Enter. View entries without rolling. Manual mode takes
one reading per die. The latest result, dice, source, interpretation and
scoped history use the existing roll services.

Settings → Content packs accepts version 1 JSON. For this workspace only,
choose the local file below. Show hidden files in the picker if necessary.

```text
.local-data/phase-3.5-d/private/single-player-mode.json
```

Keep that directory private. It includes the local inventory, verification
scripts and checksums. Back it up separately from Git. It is absent from
the public build. The prepared pack was tested in isolated profiles only.
A declared source label cannot authenticate imported data.

## Coverage against the local Single Player Mode PDF

Printed page numbers below correspond to one-based PDF positions one
higher. The index is on printed p. 33. The book and pack hashes are
recorded privately. Text extraction was checked against a second raw
reading, including column headings, wrapped entries, ranges and
continuations. Whitespace was normalized and adjacent fields separated
for display. The printed artwork labels were inspected visually.

| Printed pages | Coverage | Lookups |
| --- | --- | ---: |
| 12–13, 20–21, 32 | Closed Question and Morale reference matrices, five player-selected conditions each | 10 |
| 34–36 | Verbs, Nouns and Adjectives, each 1d100 with 100 entries | 3 |
| 37–43 | Senses, districts, location categories, residences and venues | 15 |
| 44–49 | Factions, organizations and groups | 6 |
| 50–61 | People, names, relationships, moods, roles and NPCs | 24 |
| 62–64 | Everyday items, fashion, flavors and advertisement artwork locator | 7 |
| 65–71 | Three loot lists and two media lists | 5 |
| 72–76 | Mission types, items, beats and twists | 12 |
| 77–84 | Four encounter areas with three time periods each | 12 |
| 85–89 | Random Things templates for 3 through 20 choices | 18 |

These 112 lookups cover 2,387 ranges. The pack has 45 × 1d100,
43 × 1d10, 11 × 2d10, 8 × 2d6 and 5 × 1d6, all unmodified.
The two-die expressions retain their printed distributions.

## Limits and decisions

- The player chooses the applicable condition, area or time. The lookup
  cannot determine eligibility or apply consequences. Use Oracle for the
  complete Closed Question workflow. The matrices do not run combat.
- Location, faction, person, role and mission item selectors (pp. 39–40,
  44–51, 56–61 and 73) require manual follow-through. Automatic links
  would require versioned table references and missing-target and cycle
  handling. Loot on pp. 65–70 retains inline quantity instructions. Extra
  rolls and external book lookups remain manual.
- Page 64 uses artwork. The 1d10 lookup preserves the eight printed
  ranges and points to the corresponding panel in the book. Rendering
  those panels would require private image support.
- The weighted templates retain the printed placeholders and percentages.
  Players supply the meanings. Editing template slots requires authorship
  support. Page 90 is a visual dice aid, outside the table format.
- Clocks and pools (pp. 25–26), the branching mission procedure
  (including odd/even on p. 29) and beat sequencing require state or
  branching. Only independent table rolls are available. Quick and
  Dirty Combat and deferred modules remain excluded.
- Direct choice of an entry, explicit keep/change/pass decisions,
  nested automation and in-app authorship remain on the
  [recovery register](RECOVERY.md). Previewing entries writes nothing.
  History retains the original result and editable interpretation.
  The existing standalone table snapshot has no separate pack identity
  field. No backfill, migration or schema change was made.

## Verification and owner review

Full verification passed with 2,460 tests in 107 files. The private
harness checked every one of 5,257 reachable totals in both manual and
deterministic automatic modes, duplicate IDs, restart, coexistence and
both ends of the 1d100 preset. Production Brave checks covered starter
selection, manual play, import, reload, all 118 combined lookups,
a manual 100 and retained earlier history. The narrow viewport check
covered horizontal overflow at 390 px. Full assistive technology and
cross-browser reviews remain open. Vite still warns about bundle size.

Review the three local screenshots under `.local-data/phase-3.5-d/screens/`.
Try a standalone and campaign roll, a manual multi-die result, a note,
reload and a source change in Open Questions. Verify that changing the
pack never silently replaces requests. The full Oracle and history
redesign belongs to E after D acceptance. No commit is authorized.
