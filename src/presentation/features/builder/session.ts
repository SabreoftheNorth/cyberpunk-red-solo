import { createStore, useStore } from 'zustand';
import type { StoreApi } from 'zustand';
import { useApplication } from '@presentation/providers/use-application';
import type {
  DraftDetails,
  MissionDraft,
  SuggestionField,
} from '@domain/narrative/mission-builder';
import type { RollRecord } from '@application/gameplay/roll-history';
import type { prepareGeneration } from '@application/preparation';
import type { OracleProbability } from '@domain/oracle/index';
type Prepared = Extract<
  Awaited<ReturnType<typeof prepareGeneration>>,
  { ok: true }
>['value'];
export const fields: Record<SuggestionField, string> = {
  employer: 'Employer',
  missionType: 'Mission type',
  focus: 'Focus',
  specifics: 'Specifics',
  summary: 'Summary',
  title: 'Title',
  complications: 'Complications',
  twist: 'Plot twist',
  notes: 'Notes',
  rewardTerms: 'Alternative rewards',
};
export const empty = {
  field: 'employer' as SuggestionField,
  source: 'employer',
  table: '',
  mode: 'Automatic',
  values: '',
  entry: '',
  question: '',
  probability: '50/50' as OracleProbability,
  result: null as RollRecord | null,
  parent: null as RollRecord | null,
  pending: null as Prepared | null,
  modifying: false,
  text: '',
  detail: false,
};
type Session = typeof empty & {
  base: MissionDraft | null;
  changes: Partial<DraftDetails>;
  error: string;
  busy: boolean;
  notice: string;
};
const sessions = new WeakMap<object, Map<string, StoreApi<Session>>>();
export function useSession(key: string) {
  const app = useApplication();
  let map = sessions.get(app);
  if (!map) {
    map = new Map();
    sessions.set(app, map);
  }
  let store = map.get(key);
  if (!store) {
    store = createStore<Session>(() => ({
      ...empty,
      base: null,
      changes: {},
      error: '',
      busy: false,
      notice: '',
    }));
    map.set(key, store);
  }
  return [useStore(store), store.setState] as const;
}
export type State = ReturnType<typeof useSession>[0];
export type Update = ReturnType<typeof useSession>[1];
export function unwrap<T>(
  result: { ok: true; value: T } | { ok: false; error: { message: string } },
) {
  if (!result.ok) throw Error(result.error.message);
  return result.value;
}

export function useBuilder() {
  const app = useApplication();
  if (
    !app.ids ||
    !app.preparationServices ||
    !app.tableLibrary ||
    !app.gameplay
  )
    throw Error('Missing preparation services.');
  return {
    ids: app.ids,
    preparationServices: app.preparationServices,
    tableLibrary: app.tableLibrary,
    gameplay: app.gameplay,
  };
}
