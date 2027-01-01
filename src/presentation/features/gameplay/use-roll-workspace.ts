import { useEffect, useState } from 'react';
import { useApplication } from '@presentation/providers/use-application';
import type { CampaignId } from '@domain/shared';
import type {
  RollPayload,
  RollRecord,
} from '@application/gameplay/roll-history';
import { useTool } from './gameplay-session';
import type { Change, Tool } from './gameplay-session';

interface History {
  scope: CampaignId | null;
  version: number;
  records: readonly RollRecord[];
  error: string;
}
export function useRollWorkspace(tool: Tool) {
  const session = useTool(tool);
  const { update, read, campaignId, blocked } = session;
  const { gameplay } = useApplication();
  const historySession = useTool('history');
  const { refresh, edits } = historySession.draft;
  const [history, setHistory] = useState<History | null>(null);
  useEffect(() => {
    if (!gameplay || blocked) return;
    let active = true;
    async function load() {
      if (!gameplay) return;
      try {
        const result = await gameplay.list(campaignId);
        if (!result.ok) throw Error(result.error.message);
        if (active)
          setHistory({
            scope: campaignId,
            version: refresh,
            records: result.value,
            error: '',
          });
      } catch (e) {
        if (active)
          setHistory({
            scope: campaignId,
            version: refresh,
            records: [],
            error: e instanceof Error ? e.message : 'Unable to read history.',
          });
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [gameplay, campaignId, refresh, edits, blocked]);

  // Keep focused editors mounted while re-reading this scope after an edit.
  function refreshEdits() {
    historySession.update((s) => ({ edits: s.edits + 1 }));
  }
  function reload() {
    historySession.update((s) => ({ refresh: s.refresh + 1 }));
  }

  async function run(work: () => Promise<void>) {
    if (blocked || read().busy) return;
    update({ busy: true, error: '', message: '' });
    try {
      await work();
    } catch (e) {
      update({ error: e instanceof Error ? e.message : 'Operation failed.' });
    } finally {
      update({ busy: false });
    }
  }
  async function save(record: RollRecord) {
    if (!gameplay) throw Error('Gameplay unavailable.');
    const saved = await gameplay.save(record);
    if (!saved.ok)
      throw Error('Roll resolved but not saved: ' + saved.error.message);
    reload();
    update({
      pending: null,
      message: 'Saved to roll history.',
    });
  }
  function resolve(build: () => RollPayload, consume: Change) {
    if (!gameplay || read().pending) return;
    void run(async () => {
      const payload = build();
      const record = gameplay.prepare(payload, campaignId);
      update(consume);
      update((s) => {
        const followValues = new Map(s.followValues);
        const previous = s.latest;
        if (previous?.kind === 'open' && payload.kind === 'open') {
          for (const [i, p] of previous.result.prompts.entries()) {
            const text = followValues.get(previous.id + '/' + i);
            if (text && p === payload.result.prompts[i])
              followValues.set(record.id + '/' + i, text);
          }
        }

        return { latest: record, pending: record, followValues };
      });
      await save(record);
    });
  }
  function retry() {
    const pending = read().pending;
    if (pending) void run(() => save(pending));
  }
  const visible =
    history?.scope === campaignId && history.version === refresh && !blocked
      ? history
      : null;
  return {
    ...session,
    run,
    resolve,
    retry,
    reload,
    refreshEdits,
    history: visible,
  };
}
export type RollWorkspace = ReturnType<typeof useRollWorkspace>;
