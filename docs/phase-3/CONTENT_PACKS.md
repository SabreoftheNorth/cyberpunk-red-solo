# Content packs

Schema version 1: id, version, title, classification, tables. Tables follow the existing TableDefinition contract. Import validates all entries before registration. IDs are globally unique; duplicate packs and tables are rejected, not overwritten. Classification is a user declaration, not verified provenance. The runtime registry is in memory and is restored from IndexedDB at startup. No official tables are bundled.

## Persistence
Database version 10 adds contentPacks. Production imports must use contentPersistence.importJson; the synchronous registry method is for in-memory use. Startup restores validated packs. Conflicting or corrupt records are not deleted. Cross-tab live registry synchronization is deferred.

Unreadable storage blocks startup. Individual damaged or conflicting
packs trigger [explicit recovery](PHASE_3_5_B.md). Players can retry,
export private excluded records or continue with validated packs.
Limited operation suspends imports and automatic presets. Stored results
remain readable. See [D](PHASE_3_5_D.md) for the local library.

Settings → Content packs lists the pack title, version, ID, declared
classification and count. JSON files and the optional Street Signals
starter use the same validated, additive import. Only the exact bundled
starter is marked original. A frozen catalog supplies display metadata
without copying all entries on each filter change. The selected table
and historical results remain independent snapshots. No deletion or
replacement workflow is included.

## Linked packs in Phase 3.6

Use schemaVersion 1 for flat data and 2 when one or more entries have a
single link. A pack revision and each table revision remain independent
of the JSON schema. A synthetic entry illustrates the additional field.

```json
{
  "id": "detour",
  "min": 1,
  "max": 2,
  "text": "Try the side gate",
  "link": {
    "tableId": "example.gate",
    "version": 3,
    "mode": "conditional",
    "condition": "Is the gate locked?"
  }
}
```

Include table example.gate revision 3 in this same pack. Only conditional
links take a condition, which must contain 1–500 characters including
some non-whitespace text. The player evaluates it. No expression evaluator
or text parsing is involved. Optional and required links omit condition.
All paths including optional branches must be acyclic and at most eight
tables long counting the root. Broken references, mismatched revisions,
duplicate IDs and invalid graphs reject the whole import. Stored problems
use the existing explicit recovery process.

Automatic dice follow required links. Manual readings and direct choices
pause at each target. Optional and conditional links always wait for a
decision. A player can roll, enter fresh dice or select a target entry.
A skipped branch records the decision without generating a target.
Each continuation saves a new cumulative snapshot. History can reopen
an earlier pending step as a new branch. The original snapshot stays
intact. A missing pack cannot supply a new step or reroll.

### Private local companion

The original private 112-table file stays unchanged. To use the five
category selectors with links in this workspace, import the separate
Git-ignored file through Settings → Content packs.

```text
.local-data/phase-3.5-d/private/linked-lookups.json
```

Choose source spm.private.links to see five selectors and their 27
targets. These are separate IDs for existing lookups and add no new
book coverage. The table data comes from the verified private copy.
The optional navigation is an application convenience. Use spm.private
for the 1d100 trio. Both files remain private and outside the build.
