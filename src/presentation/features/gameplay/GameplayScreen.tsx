import { useEffect, useRef, useState } from 'react';
import { useApplication } from '@presentation/providers/use-application';
import { useCampaignWorkspace } from '@presentation/features/campaigns/workspace/use-campaign-workspace';
import { Input, Select, Textarea } from '@presentation/components/forms';
import { Button, Panel, SectionHeading } from '@presentation/components/ui';
import { parseDiceExpression } from '@domain/dice/index';
import { ORACLE_PROBABILITIES } from '@domain/oracle/index';
import type { OracleProbability } from '@domain/oracle/index';
import type { CheckInput, CheckBreakdown } from '@domain/checks/index';
import type { CheckDiceInput } from '@application/checks/check-service';
import type {
  RollPayload,
  RollRecord,
} from '@application/gameplay/roll-history';
import type { ApplicationResult } from '@application/shared/application-result';
import './gameplay.css';
const options = (values: readonly string[]) =>
  values.map((value) => ({ value, label: value }));
const initial = {
  stat: '8',
  skill: '6',
  luckAvailable: '0',
  luckSpent: '0',
  modifiers: '',
  complementary: false,
  extraTime: false,
  initial: '5',
  additional: '5',
};
type Draft = typeof initial;
function number(value: string) {
  return value.trim() ? Number(value) : NaN;
}
function check(d: Draft): CheckInput {
  return {
    stat: number(d.stat),
    skill: number(d.skill),
    luckAvailable: number(d.luckAvailable),
    luckSpent: number(d.luckSpent),
    complementary: d.complementary,
    extraTime: d.extraTime,
    modifiers: d.modifiers.trim()
      ? d.modifiers.split('\n').map((line) => {
          const i = line.lastIndexOf(':');
          return {
            label: i < 0 ? '' : line.slice(0, i),
            value: number(line.slice(i + 1)),
          };
        })
      : [],
  };
}
function dice(d: Draft, manual: boolean): CheckDiceInput {
  const n = number(d.initial);
  return manual
    ? {
        mode: 'manual',
        initial: n,
        additional: n === 1 || n === 10 ? number(d.additional) : null,
      }
    : { mode: 'automatic' };
}
function CheckFields({
  title,
  draft,
  set,
  manual,
}: {
  title: string;
  draft: Draft;
  set: (d: Draft) => void;
  manual: boolean;
}) {
  return (
    <fieldset className="gameplay-fields">
      <legend>{title}</legend>
      {(['stat', 'skill', 'luckAvailable', 'luckSpent'] as const).map((k) => (
        <Input
          key={k}
          label={`${title} ${{ stat: 'STAT', skill: 'Skill', luckAvailable: 'Luck available', luckSpent: 'Luck to spend' }[k]}`}
          type="number"
          min={0}
          value={draft[k]}
          onChange={(e) => set({ ...draft, [k]: e.target.value })}
        />
      ))}
      <Textarea
        label={`${title} modifiers (label: signed value, one per line)`}
        value={draft.modifiers}
        onChange={(e) => set({ ...draft, modifiers: e.target.value })}
      />
      {(['complementary', 'extraTime'] as const).map((k) => (
        <label key={k}>
          <input
            type="checkbox"
            checked={draft[k]}
            onChange={(e) => set({ ...draft, [k]: e.target.checked })}
          />
          {k === 'complementary' ? 'Complementary check +1' : 'Extra time +1'}
        </label>
      ))}
      {manual && (
        <>
          <Input
            label={`${title} initial d10`}
            type="number"
            min={1}
            max={10}
            value={draft.initial}
            onChange={(e) => set({ ...draft, initial: e.target.value })}
          />
          {['1', '10'].includes(draft.initial) && (
            <Input
              label={`${title} additional d10`}
              type="number"
              min={1}
              max={10}
              value={draft.additional}
              onChange={(e) => set({ ...draft, additional: e.target.value })}
            />
          )}
        </>
      )}
    </fieldset>
  );
}
function Breakdown({ payload }: { payload: RollPayload }) {
  const check = (c: CheckBreakdown) => (
    <div className="roll-breakdown">
      <strong className="roll-total">{c.total}</strong>
      <span>
        STAT {c.stat} + Skill {c.skill} + Dice {c.dice.total}
      </span>
      <span>
        Modifiers {c.modifierTotal} · Bonuses {c.bonusTotal} · Luck spent{' '}
        {c.luckSpent}
      </span>
      <span>
        Natural d10: {c.dice.initial}
        {c.dice.additional !== null
          ? ` · Additional: ${c.dice.additional}`
          : ''}{' '}
        · {c.dice.origin}
      </span>
      <span>Luck remaining: {c.luckRemaining}</span>
    </div>
  );
  switch (payload.kind) {
    case 'dice':
      return (
        <div className="roll-breakdown">
          <strong className="roll-total">{payload.result.total}</strong>
          <div className="roll-dice">
            {payload.result.values.map((v, i) => (
              <span key={i}>{v}</span>
            ))}
          </div>
          <span>
            Modifier: {payload.result.expression.modifier} ·{' '}
            {payload.result.origin}
          </span>
        </div>
      );
    case 'dv':
      return (
        <div className="roll-breakdown">
          <strong>
            {payload.result.succeeded ? 'SUCCESS' : 'FAILURE'} · DV{' '}
            {payload.result.dv}
          </strong>
          {check(payload.result.check)}
        </div>
      );
    case 'opposed':
      return (
        <div className="roll-breakdown">
          <strong>{payload.result.winner} wins</strong>
          <div className="roll-versus">
            <div>Attacker{check(payload.result.attacker)}</div>
            <div>Defender{check(payload.result.defender)}</div>
          </div>
        </div>
      );
    case 'closed':
      return (
        <div className="roll-breakdown">
          <strong className="roll-total">{payload.result.outcome}</strong>
          <span>{payload.result.question}</span>
          <span>
            d100: {payload.result.roll} · {payload.result.probability} ·{' '}
            {payload.result.origin}
          </span>
        </div>
      );
  }
}
function Interpretation({
  record,
  save,
}: {
  record: RollRecord;
  save: (text: string) => Promise<void>;
}) {
  const [text, setText] = useState(record.interpretation ?? '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  return (
    <div>
      <Textarea
        label="Narrative interpretation"
        value={text}
        maxLength={10000}
        onChange={(e) => setText(e.target.value)}
        disabled={saving}
      />
      <Button
        disabled={saving || text === (record.interpretation ?? '')}
        onClick={() => {
          setSaving(true);
          setMessage('');
          void save(text)
            .then(() => setMessage('Saved.'))
            .catch((e: unknown) =>
              setMessage(e instanceof Error ? e.message : 'Save failed.'),
            )
            .finally(() => setSaving(false));
        }}
      >
        Save interpretation
      </Button>
      <p role="status">{message}</p>
    </div>
  );
}
function summary(p: RollPayload) {
  switch (p.kind) {
    case 'dice':
      return `Total ${p.result.total} (${p.result.values.join(', ')})`;
    case 'dv':
      return `${p.result.succeeded ? 'Success' : 'Failure'}: ${p.result.check.total} vs DV ${p.result.dv}`;
    case 'opposed':
      return `${p.result.winner} wins: ${p.result.attacker.total} vs ${p.result.defender.total}`;
    case 'closed':
      return `${p.result.question} — ${p.result.outcome} (${p.result.roll})`;
  }
}
export function GameplayScreen({ oracle }: { oracle: boolean }) {
  const { gameplay } = useApplication();
  const { selectedCampaign } = useCampaignWorkspace();
  const [standalone, setStandalone] = useState(false);
  const campaignId = standalone ? null : (selectedCampaign?.id ?? null);
  const [mode, setMode] = useState('dv');
  const [manual, setManual] = useState(false);
  const [expression, setExpression] = useState('2d6');
  const [values, setValues] = useState('3,4');
  const [dv, setDV] = useState('15');
  const [a, setA] = useState(initial);
  const [d, setD] = useState(initial);
  const [question, setQuestion] = useState('');
  const [prob, setProb] = useState<OracleProbability>('50/50');
  const [roll, setRoll] = useState('50');
  const [history, setHistory] = useState<readonly RollRecord[]>([]);
  const [latest, setLatest] = useState<RollPayload | null>(null);
  const [pending, setPending] = useState<{
    payload: RollPayload;
    campaignId: typeof campaignId;
  } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const lock = useRef(false);
  useEffect(() => {
    let active = true;
    if (gameplay)
      void gameplay.list(campaignId).then((r) => {
        if (active) {
          if (r.ok) setHistory(r.value);
          else setError(r.error.message);
        }
      });
    return () => {
      active = false;
    };
  }, [gameplay, campaignId, refresh]);
  async function resolve() {
    if (!gameplay || lock.current || pending) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      let payload: RollPayload;
      function unwrap<T>(r: ApplicationResult<T>): T {
        if (!r.ok) throw new Error(r.error.message);
        return r.value;
      }
      if (oracle) {
        const input = { question, probability: prob };
        payload = {
          kind: 'closed',
          result: unwrap(
            manual
              ? gameplay.oracle.manual(input, number(roll))
              : gameplay.oracle.roll(input),
          ),
        };
      } else if (mode === 'dice') {
        const parsed = parseDiceExpression(expression);
        if (!parsed.ok) throw new Error(parsed.error.message);
        payload = {
          kind: 'dice',
          result: unwrap(
            manual
              ? gameplay.dice.manual(
                  parsed.value,
                  values.split(',').map(number),
                )
              : gameplay.dice.roll(parsed.value),
          ),
        };
      } else if (mode === 'dv') {
        payload = {
          kind: 'dv',
          result: unwrap(
            gameplay.checks.dv(check(a), number(dv), dice(a, manual)),
          ),
        };
      } else {
        payload = {
          kind: 'opposed',
          result: unwrap(
            gameplay.checks.opposed(
              check(a),
              dice(a, manual),
              check(d),
              dice(d, manual),
            ),
          ),
        };
      }
      setLatest(payload);
      setPending({ payload, campaignId });
      const saved = await gameplay.record(payload, campaignId);
      if (!saved.ok)
        throw new Error('Roll resolved but not saved: ' + saved.error.message);
      setPending(null);
      setRefresh((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Resolution failed.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function retrySave() {
    if (!gameplay || !pending || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const saved = await gameplay.record(pending.payload, pending.campaignId);
      if (!saved.ok) throw new Error(saved.error.message);
      setPending(null);
      setRefresh((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <div className="gameplay-screen">
      <SectionHeading
        title={oracle ? 'Oracle' : 'Dice & Checks'}
        eyebrow="Gameplay"
        description="Resolve uncertainty using the original RED mechanics."
      />
      {!gameplay ? (
        <Panel heading="Gameplay unavailable" />
      ) : (
        <>
          <Panel heading="Roll configuration">
            <fieldset
              disabled={busy || pending !== null}
              className="gameplay-fields"
            >
              <label>
                <input
                  type="checkbox"
                  checked={standalone}
                  onChange={(e) => setStandalone(e.target.checked)}
                />{' '}
                Standalone roll
              </label>
              <p>
                {campaignId ? selectedCampaign?.name : 'Standalone history'}
              </p>
              <label>
                <input
                  type="checkbox"
                  checked={manual}
                  onChange={(e) => setManual(e.target.checked)}
                />{' '}
                Manual dice
              </label>
              {oracle ? (
                <>
                  <Textarea
                    label="Question"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                  />
                  <Select
                    label="Probability"
                    options={options(ORACLE_PROBABILITIES)}
                    value={prob}
                    onChange={(e) =>
                      setProb(e.target.value as OracleProbability)
                    }
                  />
                  {manual && (
                    <Input
                      label="d100 result"
                      type="number"
                      value={roll}
                      onChange={(e) => setRoll(e.target.value)}
                    />
                  )}
                </>
              ) : (
                <>
                  <Select
                    label="Check type"
                    options={[
                      { value: 'dv', label: 'Standard check' },
                      { value: 'opposed', label: 'Opposed check' },
                      { value: 'dice', label: 'Generic dice' },
                    ]}
                    value={mode}
                    onChange={(e) => setMode(e.target.value)}
                  />
                  {mode === 'dice' ? (
                    <>
                      <Input
                        label="Dice expression"
                        value={expression}
                        onChange={(e) => setExpression(e.target.value)}
                      />
                      {manual && (
                        <Input
                          label="Dice values (comma separated)"
                          value={values}
                          onChange={(e) => setValues(e.target.value)}
                        />
                      )}
                    </>
                  ) : (
                    <>
                      <CheckFields
                        title={mode === 'dv' ? 'Character' : 'Attacker'}
                        draft={a}
                        set={setA}
                        manual={manual}
                      />
                      {mode === 'dv' ? (
                        <Input
                          label="Difficulty value"
                          type="number"
                          value={dv}
                          onChange={(e) => setDV(e.target.value)}
                        />
                      ) : (
                        <CheckFields
                          title="Defender"
                          draft={d}
                          set={setD}
                          manual={manual}
                        />
                      )}
                      <p>
                        Luck is player-managed. Retry only when circumstances
                        improve.
                      </p>
                    </>
                  )}
                </>
              )}
              <Button
                variant="primary"
                loading={busy}
                onClick={() => void resolve()}
              >
                Resolve roll
              </Button>
            </fieldset>
            {error && <p role="alert">{error}</p>}
            {pending && (
              <Button loading={busy} onClick={() => void retrySave()}>
                Retry saving original roll
              </Button>
            )}
          </Panel>
          <Panel heading="Resolution">
            {latest ? (
              <>
                <p role="status">{summary(latest)}</p>
                <Breakdown payload={latest} />
              </>
            ) : (
              <p>No roll yet.</p>
            )}
          </Panel>
          <Panel heading="Roll history">
            {history
              .filter((r) =>
                oracle ? r.kind === 'closed' : r.kind !== 'closed',
              )
              .map((r) => (
                <details key={r.id}>
                  <summary>
                    {summary(r)} · {r.occurredAt}
                  </summary>
                  <Breakdown payload={r} />
                  <Interpretation
                    record={r}
                    save={async (text) => {
                      if (!gameplay) throw new Error('Gameplay unavailable.');
                      const result = await gameplay.interpret(
                        r.id,
                        r.campaignId,
                        text,
                      );
                      if (!result.ok) throw new Error(result.error.message);
                      setRefresh((v) => v + 1);
                    }}
                  />
                </details>
              ))}
          </Panel>
        </>
      )}
    </div>
  );
}
