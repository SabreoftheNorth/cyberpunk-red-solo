# Content packs

Schema version 1: id, version, title, classification, tables. Tables follow the existing TableDefinition contract. Import validates all entries before registration. IDs are globally unique; duplicate packs and tables are rejected, not overwritten. Classification is a user declaration, not verified provenance. The runtime registry is in memory and is restored from IndexedDB at startup. No official tables are bundled.

## Persistence
Database version 10 adds contentPacks. Production imports must use contentPersistence.importJson; the synchronous registry method is for in-memory use. Startup restores validated packs. Conflicting or corrupt records are not deleted. Cross-tab live registry synchronization is deferred.

Restoration failure still blocks startup. See [the proposed recovery
policy](PHASE_3_5_B.md) before changing that behavior. The private official
library is scheduled for [3.5 D](RECOVERY.md).
