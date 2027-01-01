import { useState } from 'react';
import { Check, Layers, Zap, Box, Eye, Users, ScanEye } from 'lucide-react';
import type { TableListing } from '@application/tables/content-library.port';
import type { Change } from './gameplay-session';
import { notation } from './table-catalog';

// One tab stop even with hundreds of tables. Arrows move focus without
// changing the selected source, consuming a reading or rolling dice.
export function TableChoices({
  tables,
  selected,
  open,
  showPack,
  update,
}: {
  tables: readonly TableListing[];
  selected: string;
  open: boolean;
  showPack: boolean;
  update: (change: Change) => void;
}) {
  const [focused, setFocused] = useState(selected);
  const tabStop = tables.some((t) => t.definition.id === focused)
    ? focused
    : tables[0]?.definition.id;
  return (
    <div
      className="table-card-grid"
      role="toolbar"
      onKeyDown={(event) => {
        const buttons = Array.from(
          event.currentTarget.querySelectorAll('button'),
        );
        const index = buttons.findIndex((b) => b === event.target);
        if (index < 0) return;
        const columns =
          buttons[1] && buttons[1].offsetTop === buttons[0]?.offsetTop ? 2 : 1;
        const targets: Record<string, number> = {
          ArrowLeft: index - 1,
          ArrowRight: index + 1,
          ArrowUp: index - columns,
          ArrowDown: index + columns,
          Home: 0,
          End: buttons.length - 1,
        };
        const next = targets[event.key];
        if (
          next === undefined ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey
        )
          return;
        event.preventDefault();
        buttons[next]?.focus();
      }}

      aria-label="Available tables"
    >
      {tables.map((t) => {
        const def = t.definition;
        const Icon = t.original
          ? ([Zap, Box, Eye, Users, Zap, ScanEye][
              Number(def.id.split('.').at(-1))
            ] ?? Layers)
          : Layers;
        return (
          <button
            key={def.id}
            type="button"
            tabIndex={def.id === tabStop ? 0 : -1}
            onFocus={() => setFocused(def.id)}
            className="table-choice"
            aria-pressed={selected === def.id}
            onClick={() =>
              update({
                selected: def.id,
                ...(!open && selected !== def.id ? { values: '' } : {}),
              })
            }
          >
            <Icon aria-hidden="true" size={17} />
            <span>
              <strong>{def.title}</strong>
              <small>
                {def.category} · {notation(def.expression)}
                {showPack ? ' · ' + t.packId : ''}
              </small>
            </span>
            {selected === def.id && <Check aria-hidden="true" size={17} />}
          </button>
        );
      })}
    </div>
  );
}
