import { PlayRoute } from './play-route';
import { createContext, useContext } from 'react';
import { createStore, useStore } from 'zustand';
import type { CampaignId } from '@domain/shared';
import type { OracleProbability } from '@domain/oracle/index';
import type { RollRecord, RollId } from '@application/gameplay/roll-history';
import { useCampaignWorkspace } from '@presentation/features/campaigns/workspace/use-campaign-workspace';

type Scope = CampaignId | null;
export type Tool = 'dice' | 'closed' | 'table' | 'open' | 'history';

const check = {
  stat: '8',
  skill: '6',
  luckAvailable: '0',
  luckSpent: '0',
  modifiers: [] as { label: string; value: string }[],
  complementary: false,
  extraTime: false,
  initial: '',
  additional: '',
};
export type CheckDraft = typeof check;
export interface NoteDraft {
  text: string;
  baseline: string;
  saving: boolean;
  message: string;
}
const emptyTool = {
  manual: false,
  values: '',
  question: '',
  mode: 'dv',
  expression: '2d6',
  dv: '15',
  character: check,
  attacker: check,
  defender: check,
  prob: '50/50' as OracleProbability,
  roll: '',
  pack: '',
  query: '',
  historyFilter: '',
  suggestions: new Map<RollId, NoteDraft>(),
  followValues: new Map<string, string>(),
  category: '',
  selected: '',
  requests: [] as { tableId: string; values: string }[],
  latest: null as RollRecord | null,
  pending: null as RollRecord | null,
  busy: false,
  error: '',
  message: '',
  refresh: 0,
  edits: 0,
  savedField: '',
  savedNote: null as RollId | null,
  notes: new Map<RollId, NoteDraft>(),
};
type ToolState = typeof emptyTool;
export type Change =
  Partial<ToolState> | ((current: ToolState) => Partial<ToolState>);

interface Session {
  standaloneFor: Scope;
  openFor: ReadonlyMap<Scope, boolean>;
  tools: ReadonlyMap<Scope, Partial<Record<Tool, ToolState>>>;
}

// Owned by the application provider. Only ephemeral inputs, results and
// outstanding operations live here. History is read from the repository.
export function createGameplaySession() {
  return createStore<Session>(() => ({
    standaloneFor: null,
    openFor: new Map(),
    tools: new Map(),
  }));
}
export const GameplaySessionContext = createContext<ReturnType<
  typeof createGameplaySession
> | null>(null);

function useSession() {
  const store = useContext(GameplaySessionContext);
  if (!store) throw Error('Gameplay session is missing.');
  const workspace = useCampaignWorkspace();
  const selected = workspace.selectedCampaign?.id ?? null;
  const route = useContext(PlayRoute);
  const sessionStandalone = useStore(
    store,
    (s) => selected !== null && s.standaloneFor === selected,
  );
  const standalone = route?.standalone ?? sessionStandalone;
  const campaignId = standalone ? null : selected;
  const blocked =
    workspace.loading || workspace.busy
      ? 'Loading campaign selection…'
      : workspace.selectionError
        ? 'Unable to load campaign selection. Retry before rolling.'
        : '';
  return { store, campaignId, selected, standalone, blocked, workspace, route };
}

export function useOracleTab() {
  const { store, campaignId } = useSession();
  const open = useStore(store, (s) => s.openFor.get(campaignId) ?? false);
  function setOpen(value: boolean) {
    store.setState((s) => ({
      openFor: new Map(s.openFor).set(campaignId, value),
    }));
  }
  return { open, setOpen };
}

export function useTool(tool: Tool) {
  const { store, campaignId, selected, standalone, blocked, workspace, route } =
    useSession();
  // Each callback captures its original key, including after route unmount.
  const read = (s: Session) => s.tools.get(campaignId)?.[tool] ?? emptyTool;
  const draft = useStore(store, read);
  function update(change: Change) {
    store.setState((s) => {
      const current = read(s);
      const next = {
        ...current,
        ...(typeof change === 'function' ? change(current) : change),
      };
      return {
        tools: new Map(s.tools).set(campaignId, {
          ...s.tools.get(campaignId),
          [tool]: next,
        }),
      };
    });
  }
  return {
    draft,
    update,
    read: () => read(store.getState()),
    campaignId,
    standalone,
    blocked,
    selectedCampaign: workspace.selectedCampaign,
    canRetrySelection:
      !!workspace.selectionError && !workspace.loading && !workspace.busy,
    refreshSelection: workspace.refresh,
    setStandalone:
      route?.setStandalone ??
      ((value: boolean) =>
        store.setState({ standaloneFor: value ? selected : null })),
  };
}
