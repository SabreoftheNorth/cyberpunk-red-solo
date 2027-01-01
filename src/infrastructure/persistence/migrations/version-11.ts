import type Dexie from 'dexie';

// Mark the mixed roll-format boundary and close existing Dexie connections.
// Keys and indexes are unchanged. Never rewrite v1 snapshots or imported JSON.
export function registerVersion11(database: Dexie): void {
  database.version(11).stores({});
}
