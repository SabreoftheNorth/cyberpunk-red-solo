import { Input, Select } from '@presentation/components/forms';
import { kindLabels, topic, matches } from './history-display';
import { SectionHeading } from '@presentation/components/ui';
import { RollHistory, SelectionStatus } from './RollHistory';
import { useRollWorkspace } from './use-roll-workspace';
import { Breakdown } from './GameplayScreen';
import { Snapshot } from './TableWorkspace';

export function HistoryScreen() {
  const workspace = useRollWorkspace('history');
  if (workspace.blocked) return <SelectionStatus workspace={workspace} />;
  const { query, historyFilter } = workspace.draft;
  return (
    <div className="workspace-page">
      <SectionHeading
        eyebrow="Gameplay"
        title="History"
        description={
          workspace.campaignId
            ? (workspace.selectedCampaign?.name ?? 'Campaign history')
            : 'Standalone history'
        }
      />
      {workspace.selectedCampaign && (
        <label className="workspace-checkbox">
          <input
            type="checkbox"
            checked={workspace.standalone}
            onChange={(e) => workspace.setStandalone(e.target.checked)}
          />
          Standalone roll
        </label>
      )}
      <div className="history-filters">
        <Input
          label="Search history"
          placeholder="Questions, results or notes"
          value={query}
          onChange={(e) => workspace.update({ query: e.target.value })}
        />
        <Select
          label="Show"
          value={historyFilter}
          options={[
            { label: 'All rolls', value: '' },
            ...Object.entries(kindLabels).map(([value, label]) => ({
              label,
              value,
            })),
          ]}
          onChange={(e) => workspace.update({ historyFilter: e.target.value })}
        />
      </div>
      <RollHistory
        full
        workspace={workspace}
        include={(r) =>
          (!historyFilter || r.kind === historyFilter) && matches(r, query)
        }
        summary={topic}
        render={(r) =>
          r.kind === 'open' || r.kind === 'table' ? (
            <Snapshot payload={r} />
          ) : (
            <Breakdown payload={r} />
          )
        }
      />
    </div>
  );
}
