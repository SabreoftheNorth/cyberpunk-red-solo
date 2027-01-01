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
