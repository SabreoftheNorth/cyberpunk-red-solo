import type Dexie from 'dexie';

// Additive only. Legacy missions need no draft, supplement or chart.
// IndexedDB omits null index keys, so standalone drafts use an explicit key.
export function registerVersion12(database: Dexie): void {
  database.version(12).stores({
    missionDrafts: 'draft.id, scopeKey',
    missionPreparations: 'id, &missionId',
    beatCharts: 'id, &[owner.kind+owner.id]',
  });
}
