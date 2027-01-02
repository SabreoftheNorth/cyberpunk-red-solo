import {
  standaloneRoute,
  isPlayTool,
} from '../../features/gameplay/play-route';
import type { Campaign } from '@domain/campaign';
import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Radio, ChevronRight, Clock3, SlidersHorizontal } from 'lucide-react';
import { useCampaignWorkspace } from '@presentation/features/campaigns/workspace/use-campaign-workspace';
import { useApplication } from '@presentation/providers/use-application';
import { createQuery } from '@application/queries/query';
import { useWorkspaceStore } from '@presentation/stores/workspace-store';

export function ContextStrip() {
  const { selectedCampaign, campaigns, loading, selectionError } =
    useCampaignWorkspace();
  const { pathname, search } = useLocation();
  if (loading || selectionError || pathname === '/welcome') return null;
  const preparing = new URLSearchParams(search).get('campaign');
  if (
    pathname === '/builder' &&
    preparing &&
    preparing !== selectedCampaign?.id
  )
    return (
      <div className="context-strip">
        <Link to="/welcome">Welcome</Link>
        <span>
          Preparing ·{' '}
          {campaigns.find((c) => c.id === preparing)?.name ??
            'Campaign unavailable'}
        </span>
        <span>Gameplay · {selectedCampaign?.name ?? 'Standalone'}</span>
        <Link to="/">Overview</Link>
      </div>
    );
  if (
    standaloneRoute(pathname, search) ||
    (!selectedCampaign && isPlayTool(pathname))
  ) {
    return (
      <div className="context-strip play-strip">
        <Radio size={17} />
        <Link to="/welcome">Standalone play</Link>
        {selectedCampaign && (
          <Link to="/" title={selectedCampaign.name}>
            Resume · {selectedCampaign.name}
          </Link>
        )}
      </div>
    );
  }
  if (!selectedCampaign) return null;
  return (
    <SelectedContext
      key={selectedCampaign.id}
      selectedCampaign={selectedCampaign}
    />
  );
}
function SelectedContext({ selectedCampaign }: { selectedCampaign: Campaign }) {
  const deps = useApplication();
  const { pathname } = useLocation();
  const revision = useWorkspaceStore((s) => s.contextRevision);
  const [data, setData] = useState<{
    id: string;
    mission: string;
    scene: string;
    session: string;
  }>();
  const campaignId = selectedCampaign.id;
  useEffect(() => {
    if (!campaignId) return;
    let active = true;
    const id = campaignId;
    async function load() {
      const result = await deps.narrativeWorkspace.get(id);
      if (!result.ok) throw Error();
      const {
        selection: { missionId, sceneId },
        activeSession,
      } = result.value;
      const [m, s] = await Promise.all([
        missionId
          ? deps.missionServices.queries.get.execute(
              createQuery('mission.get', { campaignId: id, missionId }),
              deps.executionContexts.create(),
            )
          : null,
        sceneId
          ? deps.sceneServices.queries.get.execute(
              createQuery('scene.get', { campaignId: id, sceneId }),
              deps.executionContexts.create(),
            )
          : null,
      ]);
      if (active)
        setData({
          id,
          mission: m?.ok
            ? (m.value?.title ?? 'Mission unavailable')
            : m
              ? 'Mission unavailable'
              : 'Missions',
          scene: s?.ok
            ? (s.value?.title ?? 'Scene unavailable')
            : s
              ? 'Scene unavailable'
              : 'No scene selected',
          session: activeSession
            ? 'Session ' + activeSession.number + ' · ' + activeSession.title
            : 'No active session',
        });
    }
    void load().catch(() => {
      if (active)
        setData({ id, mission: 'Context unavailable', scene: '', session: '' });
    });
    return () => {
      active = false;
    };
  }, [deps, campaignId, pathname, revision]);

  const context = data?.id === campaignId ? data : null;
  return (
    <div className="context-strip">
      <Radio size={17} />
      <Link to="/" title={selectedCampaign.name}>
        {selectedCampaign.name}
      </Link>
      {context && (
        <>
          <ChevronRight size={14} />
          <Link to="/missions" title={context.mission}>
            {context.mission}
          </Link>
          {context.scene && (
            <>
              <ChevronRight size={14} />
              <span title={context.scene}>{context.scene}</span>
            </>
          )}
          <Clock3 size={15} />
          <span title={context.session}>{context.session}</span>
        </>
      )}
      <SlidersHorizontal size={16} />
      <Link to="/campaigns">Manage</Link>
      <Link className="welcome-link" to="/welcome">
        Standalone play
      </Link>
    </div>
  );
}
