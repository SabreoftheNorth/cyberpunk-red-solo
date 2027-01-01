import { useState, useRef } from 'react';
import { SlidersHorizontal, Plus, X, Dices } from 'lucide-react';
import { DIFFICULTY_VALUES, prepareCheck } from '@domain/checks/index';
import { check, number, needsExtra } from './check-input';
import { Dialog } from '@presentation/components/overlays/Dialog';
import { Button } from '@presentation/components/ui';
import { Input, Select } from '@presentation/components/forms';
import type { CheckDraft as Draft } from './gameplay-session';
import type { RollWorkspace } from './use-roll-workspace';
import type { RollPayload } from '@application/gameplay/roll-history';
import { notation } from './table-catalog';
import './checks.css';

function Bonuses({
  title,
  draft,
  set,
}: {
  title: string;
  draft: Draft;
  set: (d: Draft) => void;
}) {
  const [edit, setEdit] = useState<Draft | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  function close() {
    setEdit(null);
    requestAnimationFrame(() =>
      trigger.current?.focus({ preventScroll: true }),
    );
  }
  const prepared = prepareCheck(check(draft));
  const bonus = prepared.ok
    ? prepared.value.modifierTotal + prepared.value.bonusTotal
    : null;
  const validation =
    edit && prepareCheck(check({ ...edit, stat: '0', skill: '0' }));
  return (
    <>
      <Button
        className="bonus-trigger"
        leadingIcon={<SlidersHorizontal size={16} />}
        onClick={(e) => {
          trigger.current = e.currentTarget;
          setEdit(draft);
        }}
      >
        {title === 'Character' ? 'Modifiers & Luck' : title + ' bonuses'}
        <small>
          {bonus === null ? '—' : (bonus >= 0 ? '+' : '') + bonus} /{' '}
          {draft.luckSpent} Luck ›
        </small>
      </Button>
      {edit && (
        <Dialog
          open
          title={title + ' · Modifiers & Luck'}
          onClose={close}
          footer={
            <>
              <Button onClick={close}>Cancel</Button>
              <Button
                disabled={!validation?.ok}
                variant="primary"
                onClick={() => {
                  set(edit);
                  close();
                }}
              >
                Apply
              </Button>
            </>
          }
        >
          <div className="workspace-stack">
            <div className="check-pair">
              <Input
                data-dialog-focus
                label="Luck available"
                type="number"
                min={0}
                value={edit.luckAvailable}
                onChange={(e) =>
                  setEdit({ ...edit, luckAvailable: e.target.value })
                }
              />
              <Input
                label="Spend on this roll"
                type="number"
                min={0}
                value={edit.luckSpent}
                onChange={(e) =>
                  setEdit({ ...edit, luckSpent: e.target.value })
                }
              />
            </div>
            <small>Commit Luck before rolling. Track your pool manually.</small>
            <label className="workspace-checkbox">
              <input
                type="checkbox"
                checked={edit.complementary}
                onChange={(e) =>
                  setEdit({ ...edit, complementary: e.target.checked })
                }
              />
              Successful complementary check +1
            </label>
            <label className="workspace-checkbox">
              <input
                type="checkbox"
                checked={edit.extraTime}
                onChange={(e) =>
                  setEdit({ ...edit, extraTime: e.target.checked })
                }
              />
              Take four times as long +1
            </label>
            {edit.modifiers.map((m, i) => (
              <div className="modifier-row" key={i}>
                <Input
                  label={'Modifier ' + (i + 1)}
                  value={m.label}
                  onChange={(e) =>
                    setEdit({
                      ...edit,
                      modifiers: edit.modifiers.map((v, j) =>
                        j === i ? { ...v, label: e.target.value } : v,
                      ),
                    })
                  }
                />
                <Input
                  label={'Signed value ' + (i + 1)}
                  type="number"
                  value={m.value}
                  onChange={(e) =>
                    setEdit({
                      ...edit,
                      modifiers: edit.modifiers.map((v, j) =>
                        j === i ? { ...v, value: e.target.value } : v,
                      ),
                    })
                  }
                />
                <Button
                  aria-label={'Remove modifier ' + (i + 1)}
                  onClick={() =>
                    setEdit({
                      ...edit,
                      modifiers: edit.modifiers.filter((_, j) => j !== i),
                    })
                  }
                >
                  <X size={16} />
                </Button>
              </div>
            ))}
            <Button
              leadingIcon={<Plus size={15} />}
              disabled={edit.modifiers.length >= 100}
              onClick={() =>
                setEdit({
                  ...edit,
                  modifiers: [...edit.modifiers, { label: '', value: '' }],
                })
              }
            >
              Add modifier
            </Button>
            {!validation?.ok && (
              <small role="status">
                Use whole numbers and named modifiers. Spend only available
                Luck.
              </small>
            )}
          </div>
        </Dialog>
      )}
    </>
  );
}
const modes = [
  { value: 'dv', label: 'Skill check' },
  { value: 'opposed', label: 'Opposed' },
  { value: 'dice', label: 'Roll dice' },
];
export function DiceControls({ workspace }: { workspace: RollWorkspace }) {
  const { draft, update } = workspace;
  const { mode, manual, dv, values, expression } = draft;
  const presets = Object.entries(DIFFICULTY_VALUES);
  function side(key: 'character' | 'attacker' | 'defender', title: string) {
    const v = draft[key];
    const set = (next: Draft) => update({ [key]: next });
    return (
      <fieldset key={key} className="gameplay-fields check-side">
        {key !== 'character' && <legend>{title}</legend>}
        <div className={key === 'character' ? 'check-trio' : 'check-pair'}>
          <Input
            label="STAT"
            aria-label={title + ' STAT'}
            type="number"
            min={0}
            value={v.stat}
            onChange={(e) => set({ ...v, stat: e.target.value })}
          />
          <Input
            label="Skill"
            aria-label={title + ' Skill'}
            type="number"
            min={0}
            value={v.skill}
            onChange={(e) => set({ ...v, skill: e.target.value })}
          />
          {key === 'character' && (
            <Input
              label="Difficulty value"
              type="number"
              value={dv}
              onChange={(e) => update({ dv: e.target.value })}
            />
          )}
        </div>
        {key === 'character' && (
          <>
            <div className="check-caption">
              Difficulty presets{' '}
              <strong>
                {presets.find(([, value]) => value === number(dv))?.[0] ??
                  'Custom'}
              </strong>
            </div>
            <div className="dv-presets">
              {presets.map(([name, n]) => (
                <Button
                  key={n}
                  size="sm"
                  title={name}
                  aria-pressed={number(dv) === n}
                  onClick={() => update({ dv: String(n) })}
                >
                  {n}
                </Button>
              ))}
            </div>
          </>
        )}
        <Bonuses title={title} draft={v} set={set} />
        {manual && (
          <div className="check-pair">
            <Input
              label={title + ' initial d10'}
              type="number"
              min={1}
              max={10}
              value={v.initial}
              onChange={(e) =>
                set({ ...v, initial: e.target.value, additional: '' })
              }
            />
            {needsExtra(number(v.initial)) && (
              <Input
                label={title + ' additional d10'}
                type="number"
                min={1}
                max={10}
                value={v.additional}
                onChange={(e) => set({ ...v, additional: e.target.value })}
              />
            )}
          </div>
        )}
      </fieldset>
    );
  }
  return (
    <>
      <div className="check-mode">
        <Select
          label="Check type"
          options={modes}
          value={mode}
          onChange={(e) => update({ mode: e.target.value })}
        />
      </div>
      <div className="oracle-tabs check-tabs">
        {modes.map((m) => (
          <Button
            key={m.value}
            aria-pressed={mode === m.value}
            onClick={() => update({ mode: m.value })}
          >
            {m.label}
          </Button>
        ))}
      </div>
      {mode === 'dice' ? (
        <>
          <Input
            label="Dice expression"
            value={expression}
            onChange={(e) => update({ expression: e.target.value, values: '' })}
          />
          <div className="roll-presets">
            {['1d6', '2d6', '1d10', '2d10', '1d100'].map((value) => (
              <Button
                size="sm"
                key={value}
                aria-pressed={expression === value}
                onClick={() => {
                  if (expression !== value)
                    update({ expression: value, values: '' });
                }}
              >
                {value}
              </Button>
            ))}
          </div>
          {manual && (
            <Input
              label="Dice values (comma separated)"
              value={values}
              onChange={(e) => update({ values: e.target.value })}
            />
          )}
          <small>
            Use d6, d10 or d100 with an optional modifier, such as 2d6+3.
            Critical dice apply to checks only.
          </small>
        </>
      ) : (
        <>
          {mode === 'dv' ? (
            side('character', 'Character')
          ) : (
            <div className="check-pair opponents">
              {side('attacker', 'Attacker')}
              {side('defender', 'Defender')}
            </div>
          )}
          <small>
            {mode === 'dv'
              ? 'Beat the DV to succeed.'
              : 'The defender wins ties.'}{' '}
            Spend Luck before rolling. Track your own pool. Retry only when
            circumstances improve.
          </small>
        </>
      )}
    </>
  );
}
export function DiceOutcome({ payload: p }: { payload: RollPayload }) {
  if (p.kind !== 'dv' && p.kind !== 'opposed' && p.kind !== 'dice') return null;
  const c = p.kind === 'dv' ? p.result.check : null;
  return (
    <div role="status" className="check-outcome">
      <div className="check-score">
        <span
          title={
            p.kind === 'opposed'
              ? 'Winning total'
              : p.kind === 'dv'
                ? 'Dice total'
                : 'Total'
          }
        >
          {p.kind === 'opposed'
            ? p.result[p.result.winner].total
            : p.kind === 'dice'
              ? p.result.total
              : p.result.check.dice.total}
        </span>
        <div>
          <b>
            {p.kind === 'dv'
              ? p.result.succeeded
                ? 'Success'
                : 'Failure'
              : p.kind === 'opposed'
                ? p.result.winner + ' wins'
                : notation(p.result.expression)}
          </b>
          <div>
            {p.kind === 'dv'
              ? p.result.check.total + ' vs DV ' + p.result.dv
              : p.kind === 'opposed'
                ? 'Attacker ' +
                  p.result.attacker.total +
                  ' vs Defender ' +
                  p.result.defender.total
                : p.result.values.join(' + ') +
                  ' · Modifier ' +
                  p.result.expression.modifier}
          </div>
        </div>
      </div>
      {c && p.kind === 'dv' && (
        <small>
          Base {c.base} · Dice {c.dice.total} · Margin{' '}
          {p.result.margin > 0 ? '+' : ''}
          {p.result.margin}
          {c.dice.critical !== 'none' ? ' · Critical ' + c.dice.critical : ''}
        </small>
      )}
      {p.kind === 'opposed' && (
        <small>
          {p.result.margin === 0
            ? 'Tie · Defender wins'
            : 'Margin ' + Math.abs(p.result.margin)}
          {(['attacker', 'defender'] as const).map(
            (side) =>
              p.result[side].dice.critical !== 'none' && (
                <span key={side}>
                  {' '}
                  · {side} critical {p.result[side].dice.critical}
                </span>
              ),
          )}
        </small>
      )}
    </div>
  );
}
export function ReadyToRoll() {
  return (
    <div className="table-empty">
      <Dices size={60} />
      <strong>Ready to roll</strong>
      <span>Your total and the dice behind it will appear here.</span>
    </div>
  );
}
