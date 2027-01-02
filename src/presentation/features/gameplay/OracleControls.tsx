import { Dices, Pencil, Orbit } from 'lucide-react';
import { Button, SectionHeading } from '@presentation/components/ui';
import { useOracleTab, useTool } from './gameplay-session';
import type { RollWorkspace } from './use-roll-workspace';
import './oracle.css';

export function OracleTabs() {
  const { open, setOpen } = useOracleTab();
  const dice = useTool('dice');
  return (
    <div className="oracle-tabs">
      <Button aria-pressed={open} onClick={() => setOpen(true)}>
        Open Questions
      </Button>
      <Button aria-pressed={!open} onClick={() => setOpen(false)}>
        Closed Questions
      </Button>
      <a
        href={dice.standalone ? '#/dice?standalone=1' : '#/dice'}
        onClick={(event) => {
          if (
            !event.ctrlKey &&
            !event.metaKey &&
            !event.shiftKey &&
            !event.altKey &&
            dice.draft.mode === 'dice'
          )
            dice.update({ mode: 'dv' });
        }}
      >
        ↗ Skill check
      </a>
    </div>
  );
}

export function ToolHeading({
  workspace,
  open = false,
  dice = false,
  tables = false,
}: {
  workspace: RollWorkspace;
  open?: boolean;
  dice?: boolean;
  tables?: boolean;
}) {
  const {
    selectedCampaign,
    standalone,
    setStandalone,
    campaignId,
    draft,
    update,
  } = workspace;
  const locked = draft.busy || !!draft.pending;
  return (
    <SectionHeading
      title={dice ? 'Dice & Checks' : tables ? 'Random Tables' : 'Oracle'}
      eyebrow={campaignId ? 'Campaign play' : 'Standalone play'}
      actions={
        <>
          {selectedCampaign && (
            <label className="workspace-checkbox">
              <input
                type="checkbox"
                checked={standalone}
                onChange={(e) => setStandalone(e.target.checked)}
              />
              Standalone roll
            </label>
          )}
          <div className="table-modes">
            <Button
              aria-pressed={!draft.manual}
              disabled={locked}
              leadingIcon={<Dices size={16} />}
              onClick={() => update({ manual: false })}
            >
              Automatic
            </Button>
            {dice ? (
              <label className="manual-toggle">
                <input
                  aria-label="Manual dice"
                  type="checkbox"
                  checked={draft.manual}
                  disabled={locked}
                  onChange={(e) => update({ manual: e.target.checked })}
                />
                <Pencil size={16} />
                Manual
              </label>
            ) : (
              <Button
                aria-pressed={draft.manual}
                disabled={locked}
                leadingIcon={<Pencil size={16} />}
                aria-label={
                  open
                    ? 'Manual prompt dice'
                    : tables
                      ? 'Manual table dice'
                      : 'Manual dice'
                }
                onClick={() => update({ manual: true })}
              >
                Manual
              </Button>
            )}
          </div>
        </>
      }
    />
  );
}
export function Waiting() {
  return (
    <div className="table-empty">
      <Orbit aria-hidden="true" size={60} />
      <strong>Ask the Oracle</strong>
      <span>Use the answer as a prompt. You decide what becomes true.</span>
    </div>
  );
}
