import { RollHistory, SelectionStatus } from './RollHistory';
import { useRollWorkspace } from './use-roll-workspace';
import type { CheckDraft as Draft } from './gameplay-session';
import { useApplication } from '@presentation/providers/use-application';

import { Input, Select, Textarea } from '@presentation/components/forms';
import { Button, Panel, SectionHeading } from '@presentation/components/ui';
import { parseDiceExpression } from '@domain/dice/index';
import { ORACLE_PROBABILITIES } from '@domain/oracle/index';
import type { OracleProbability } from '@domain/oracle/index';
import type { CheckInput, CheckBreakdown } from '@domain/checks/index';
import type { CheckDiceInput } from '@application/checks/check-service';
import type { RollPayload } from '@application/gameplay/roll-history';
import type { ApplicationResult } from '@application/shared/application-result';
import './gameplay.css';
const options = (values: readonly string[]) =>
  values.map((value) => ({ value, label: value }));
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
function needsExtra(parsed: number) {
  return parsed === 1 || parsed === 10;
}
function dice(d: Draft, manual: boolean, side: string): CheckDiceInput {
  if (!manual) return { mode: 'automatic' };
  const initial = number(d.initial);
  if (!Number.isInteger(initial) || initial < 1 || initial > 10)
    throw Error('Enter an initial d10 from 1 to 10 for ' + side + '.');
  const additional = needsExtra(initial) ? number(d.additional) : null;
  if (
    additional !== null &&
    (!Number.isInteger(additional) || additional < 1 || additional > 10)
  )
    throw Error('Enter an additional d10 from 1 to 10 for ' + side + '.');
  return { mode: 'manual', initial, additional };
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
            onChange={(e) =>
              set({ ...draft, initial: e.target.value, additional: '' })
            }
          />
          {needsExtra(number(draft.initial)) && (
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
    case 'table':
      return (
        <div className="roll-breakdown">
          <strong>{payload.result.entry.text}</strong>
          <span>
            {payload.result.table.title} · {payload.result.roll.total}
          </span>
        </div>
      );
    case 'open':
      return (
        <div className="roll-breakdown">
          <strong>{payload.result.question}</strong>
          {payload.result.prompts.map((p, i) => (
            <div key={i}>
              {p.attempts.map((a, j) => (
                <p key={j}>
                  {a.table.title}: {a.entry.text} ({a.roll.total})
                </p>
              ))}
            </div>
          ))}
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
function summary(p: RollPayload) {
  switch (p.kind) {
    case 'dice':
      return `Total ${p.result.total} (${p.result.values.join(', ')})`;
    case 'dv':
      return `${p.result.succeeded ? 'Success' : 'Failure'}: ${p.result.check.total} vs DV ${p.result.dv}`;
    case 'opposed':
      return `${p.result.winner} wins: ${p.result.attacker.total} vs ${p.result.defender.total}`;
    case 'table':
      return `${p.result.table.title}: ${p.result.entry.text}`;
    case 'open':
      return p.result.question;
    case 'closed':
      return `${p.result.question} — ${p.result.outcome} (${p.result.roll})`;
  }
}
export function GameplayScreen({ oracle }: { oracle: boolean }) {
  const { gameplay } = useApplication();
  const workspace = useRollWorkspace(oracle ? 'closed' : 'dice');
  const {
    campaignId,
    standalone,
    setStandalone,
    selectedCampaign,
    update,
    draft,
  } = workspace;
  const {
    mode,
    manual,
    expression,
    values,
    dv,
    character,
    attacker,
    defender: d,
    question,
    prob,
    roll,
    latest,
    pending,
    busy,
    error,
  } = draft;
  const a = mode === 'dv' ? character : attacker;
  if (workspace.blocked) return <SelectionStatus workspace={workspace} />;
  function resolve() {
    if (!gameplay) return;
    workspace.resolve(
      () => {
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
              gameplay.checks.dv(
                check(a),
                number(dv),
                dice(a, manual, 'the character'),
              ),
            ),
          };
        } else {
          payload = {
            kind: 'opposed',
            result: unwrap(
              gameplay.checks.opposed(
                check(a),
                dice(a, manual, 'the attacker'),
                check(d),
                dice(d, manual, 'the defender'),
              ),
            ),
          };
        }
        return payload;
      },
      () => {
        if (oracle) return { roll: '' };
        if (mode === 'dice') return { values: '' };
        const clear = (draft: Draft) => ({
          ...draft,
          initial: '',
          additional: '',
        });
        return mode === 'dv'
          ? { character: clear(character) }
          : { attacker: clear(attacker), defender: clear(d) };
      },
    );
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
            <label>
              <input
                type="checkbox"
                disabled={!selectedCampaign}
                checked={!selectedCampaign || standalone}
                onChange={(e) => setStandalone(e.target.checked)}
              />{' '}
              Standalone roll
            </label>
            <p>{campaignId ? selectedCampaign?.name : 'Standalone history'}</p>
            <fieldset
              disabled={busy || pending !== null}
              className="gameplay-fields"
            >
              <label>
                <input
                  type="checkbox"
                  checked={manual}
                  onChange={(e) => update({ manual: e.target.checked })}
                />{' '}
                Manual dice
              </label>
              {oracle ? (
                <>
                  <Textarea
                    label="Question"
                    value={question}
                    onChange={(e) => update({ question: e.target.value })}
                  />
                  <Select
                    label="Probability"
                    options={options(ORACLE_PROBABILITIES)}
                    value={prob}
                    onChange={(e) =>
                      update({ prob: e.target.value as OracleProbability })
                    }
                  />
                  {manual && (
                    <Input
                      label="d100 result"
                      type="number"
                      value={roll}
                      onChange={(e) => update({ roll: e.target.value })}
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
                    onChange={(e) => update({ mode: e.target.value })}
                  />
                  {mode === 'dice' ? (
                    <>
                      <Input
                        label="Dice expression"
                        value={expression}
                        onChange={(e) =>
                          update({ expression: e.target.value, values: '' })
                        }
                      />
                      {manual && (
                        <Input
                          label="Dice values (comma separated)"
                          value={values}
                          onChange={(e) => update({ values: e.target.value })}
                        />
                      )}
                    </>
                  ) : (
                    <>
                      <CheckFields
                        title={mode === 'dv' ? 'Character' : 'Attacker'}
                        draft={a}
                        set={(value) =>
                          update(
                            mode === 'dv'
                              ? { character: value }
                              : { attacker: value },
                          )
                        }
                        manual={manual}
                      />
                      {mode === 'dv' ? (
                        <Input
                          label="Difficulty value"
                          type="number"
                          value={dv}
                          onChange={(e) => update({ dv: e.target.value })}
                        />
                      ) : (
                        <CheckFields
                          title="Defender"
                          draft={d}
                          set={(defender) => update({ defender })}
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
              <Button variant="primary" loading={busy} onClick={resolve}>
                Resolve roll
              </Button>
            </fieldset>
            {error && <p role="alert">{error}</p>}
            {pending && (
              <Button loading={busy} onClick={workspace.retry}>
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
          <RollHistory
            workspace={workspace}
            include={(r) =>
              oracle
                ? r.kind === 'closed'
                : ['dv', 'dice', 'opposed'].includes(r.kind)
            }
            summary={summary}
            render={(r) => <Breakdown payload={r} />}
          />
        </>
      )}
    </div>
  );
}
