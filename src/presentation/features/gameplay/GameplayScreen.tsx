import { DiceControls, DiceOutcome, ReadyToRoll } from './DiceControls';
import { check, number, needsExtra } from './check-input';
import { OracleTabs, ToolHeading, Waiting } from './OracleControls';
import { AudioLines, Orbit, Dices } from 'lucide-react';
import { Interpretation, RollHistory, SelectionStatus } from './RollHistory';
import { useRollWorkspace } from './use-roll-workspace';
import type { CheckDraft as Draft } from './gameplay-session';
import { useApplication } from '@presentation/providers/use-application';

import { Input, Select, Textarea } from '@presentation/components/forms';
import { Button, Panel } from '@presentation/components/ui';
import { parseDiceExpression } from '@domain/dice/index';
import { ORACLE_PROBABILITIES } from '@domain/oracle/index';
import type { OracleProbability } from '@domain/oracle/index';
import type { CheckBreakdown } from '@domain/checks/index';
import type { CheckDiceInput } from '@application/checks/check-service';
import type { RollPayload } from '@application/gameplay/roll-history';
import type { ApplicationResult } from '@application/shared/application-result';
import './gameplay.css';
const options = (values: readonly string[]) =>
  values.map((value) => ({ value, label: value }));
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
export function Breakdown({ payload }: { payload: RollPayload }) {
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
      {c.modifiers.map((m, i) => (
        <span key={i}>
          {m.label} {m.value > 0 ? '+' : ''}
          {m.value}
        </span>
      ))}
      {c.complementary && <span>Complementary check +1</span>}
      {c.extraTime && <span>Extra time +1</span>}
      {c.dice.critical !== 'none' && (
        <span>
          Critical {c.dice.critical} · {c.dice.initial}{' '}
          {c.dice.initial === 10 ? '+' : '−'} {c.dice.additional} ={' '}
          {c.dice.total}
        </span>
      )}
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
            {payload.result.table.title} ·{' '}
            {payload.result.roll?.total ?? 'Player-selected'}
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
  const { update, draft } = workspace;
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
  const record =
    latest && workspace.history?.records.find((r) => r.id === latest.id);
  return (
    <div
      className={
        oracle
          ? 'gameplay-screen table-workspace oracle-play'
          : 'gameplay-screen table-workspace dice-play'
      }
    >
      <ToolHeading workspace={workspace} dice={!oracle} />
      {!gameplay ? (
        <Panel heading="Gameplay unavailable" />
      ) : (
        <>
          <Panel aria-label={oracle ? 'Closed question' : 'Roll configuration'}>
            {oracle && <OracleTabs />}
            <fieldset
              disabled={busy || pending !== null}
              className="gameplay-fields"
            >
              {oracle ? (
                <>
                  <Textarea
                    label="Question"
                    placeholder="Ask a yes or no question…"
                    maxLength={10000}
                    value={question}
                    onChange={(e) => update({ question: e.target.value })}
                  />
                  <Select
                    label="Probability"
                    description="How likely is a yes? Even the extremes leave room for surprise."
                    options={options(ORACLE_PROBABILITIES)}
                    value={prob}
                    onChange={(e) =>
                      update({ prob: e.target.value as OracleProbability })
                    }
                  />
                  <small>
                    Closed Question Oracle · 1d100 · Single Player Mode pp.
                    12–13
                  </small>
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
                  <DiceControls
                    workspace={workspace}
                    key={JSON.stringify(workspace.campaignId)}
                  />
                </>
              )}
              <Button
                variant="primary"
                loading={busy}
                onClick={resolve}
                aria-label="Resolve roll"
                leadingIcon={oracle ? <Orbit size={18} /> : <Dices size={18} />}
              >
                {oracle ? 'Ask the Oracle' : 'Resolve roll'}
              </Button>
            </fieldset>
            {error && <p role="alert">{error}</p>}
            {pending && (
              <Button loading={busy} onClick={workspace.retry}>
                Retry saving original roll
              </Button>
            )}
          </Panel>
          {oracle ? (
            <Panel
              className="table-outcome"
              heading="Latest result"
              headingIcon={<AudioLines size={18} />}
              actions={
                latest?.kind === 'closed' ? (
                  <small>{latest.result.origin} roll</small>
                ) : undefined
              }
            >
              {latest?.kind === 'closed' ? (
                <>
                  <div className="oracle-answer" role="status">
                    <strong>{latest.result.question}</strong>
                    <b>{latest.result.outcome.replaceAll('-', ' ')}</b>
                    <span>
                      {latest.result.probability} · d100 rolled{' '}
                      {latest.result.roll}
                    </span>
                  </div>
                  {record && (
                    <Interpretation workspace={workspace} record={record} />
                  )}
                </>
              ) : (
                <Waiting />
              )}
            </Panel>
          ) : (
            <Panel
              className="table-outcome"
              heading="Latest result"
              headingIcon={<AudioLines size={18} />}
              actions={
                latest && (
                  <small>
                    {latest.kind === 'dv'
                      ? latest.result.check.dice.origin
                      : latest.kind === 'opposed'
                        ? latest.result.attacker.dice.origin
                        : latest.kind === 'dice'
                          ? latest.result.origin
                          : ''}{' '}
                    roll
                  </small>
                )
              }
            >
              {latest ? (
                <>
                  <DiceOutcome payload={latest} />
                  <details key={latest.id}>
                    <summary>Roll details</summary>
                    <Breakdown payload={latest} />
                  </details>
                  {record && (
                    <Interpretation workspace={workspace} record={record} />
                  )}
                </>
              ) : (
                <ReadyToRoll />
              )}
            </Panel>
          )}
          <RollHistory
            inline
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
