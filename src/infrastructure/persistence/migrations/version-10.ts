import type Dexie from 'dexie';
export function registerVersion10(database: Dexie): void {
  database.version(10).stores({ contentPacks: 'id' });
}
