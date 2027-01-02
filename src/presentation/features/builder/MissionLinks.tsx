import { useEffect, useState } from 'react';
import { Network, FilePenLine } from 'lucide-react';
import type { CampaignId } from '@domain/shared';
import type { MissionId } from '@domain/narrative/missions';
import type { BeatChart } from '@domain/narrative/beat-charts';
import type { MissionPreparation } from '@application/preparation';
import { useApplication } from '@presentation/providers/use-application';
import { useWorkspaceStore } from '@presentation/stores/workspace-store';
import { fields } from './session';
import './links.css';

export function MissionLinks({
  campaignId,
  missionId,
  details = false,
}: {
  campaignId: CampaignId;
  missionId: MissionId;
  details?: boolean;
}) {
  const { preparationServices: services } = useApplication();
  const revision = useWorkspaceStore((s) => s.contextRevision);
  const [data, set] = useState<{
    key: string;
    chart: BeatChart | null;
    prep: MissionPreparation | null;
    error: boolean;
  }>();
  const key = campaignId + '/' + missionId;
  useEffect(() => {
    if (!services) return;
    let live = true;
    void Promise.all([
      services.charts.get(campaignId, { kind: 'mission', id: missionId }),
      details ? services.drafts.preparation(campaignId, missionId) : null,
    ])
      .then(([c, p]) => {
        if (live)
          set({
            key,
            chart: c.ok ? c.value : null,
            prep: p?.ok ? p.value : null,
            error: !c.ok || (!!p && !p.ok),
          });
      })
      .catch(() => {
        if (live) set({ key, chart: null, prep: null, error: true });
      });
    return () => {
      live = false;
    };
  }, [campaignId, missionId, key, services, revision, details]);
  if (!services) return null;
  const current = data?.key === key ? data : null;
  const chart = current?.chart;
  const beat = chart?.beats.find((b) => b.id === chart.currentId);
  const situation = beat?.alternatives.find(
    (a) => a.id === beat.selectedId,
  )?.text;
  const d = current?.prep?.details;
  const url = '#/builder?campaign=' + campaignId;
  return (
    <div className="mission-links">
      <a href={url + '&prepare=' + missionId}>
        <FilePenLine size={16} />
        Prepare mission
      </a>
      <a href={url + '&chart=' + missionId}>
        <Network size={16} />
        {beat
          ? 'Current Beat · ' + beat.placement.type + ' · ' + beat.status
          : 'Beat Chart'}
      </a>
      {beat && (
        <span title={situation}>
          {situation ||
            (!beat.alternatives.length
              ? 'Undiscovered'
              : 'Choose an alternative')}
        </span>
      )}
      {current?.error && <span role="alert">Preparation unavailable</span>}
      {d && (
        <details>
          <summary>Mission preparation</summary>
          {Object.entries(fields).map(
            ([key, label]) =>
              key in d && (
                <p key={key}>
                  <b>{label}</b> {String(d[key as keyof typeof d] || '—')}
                </p>
              ),
          )}
          <p>
            Difficulty · {d.difficulty ?? 'Unset'} / Payment ·{' '}
            {d.ebPerPerson === null
              ? 'Unset'
              : d.ebPerPerson + ' eb per person'}
          </p>
          {d.references.map((r) => (
            <p key={r.id}>
              {r.kind} · {r.name} {r.notes}
            </p>
          ))}
        </details>
      )}
    </div>
  );
}
