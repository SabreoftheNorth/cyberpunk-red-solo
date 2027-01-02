import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useCampaignWorkspace } from './workspace/use-campaign-workspace';
import { Button, SectionHeading } from '@presentation/components/ui';
import { LoadingState } from '@presentation/components/feedback';
import { ChapterRoster } from './chapters/ChapterRoster';
import { MissionRoster } from './missions/MissionRoster';
import { SceneRoster } from './scenes/SceneRoster';
import { SessionRoster } from './sessions/SessionRoster';
import { ParticipantRoster } from './participants/ParticipantRoster';
import { ObjectiveRoster } from './objectives/ObjectiveRoster';
import { rosterPath, sectionNames } from './rosters';
import type { Section } from './rosters';
const pages = {
  missions: MissionRoster,
  chapters: ChapterRoster,
  scenes: SceneRoster,
  sessions: SessionRoster,
  participants: ParticipantRoster,
  objectives: ObjectiveRoster,
} satisfies Record<Section, unknown>;

export function RosterScreen() {
  const workspace = useCampaignWorkspace();
  const navigate = useNavigate();
  const { campaignId, section = 'missions' } = useParams();
  const [search] = useSearchParams();
  const key = sectionNames.find((k) => k === section);
  const campaign = campaignId
    ? workspace.campaigns.find((c) => c.id === campaignId)
    : workspace.selectedCampaign;
  if (workspace.loading)
    return <LoadingState title="Loading campaign workspace" />;
  const error = campaignId ? workspace.listError : workspace.selectionError;
  const library = () =>
    navigate('/campaigns', { state: { preview: campaign?.id } });
  if (error || !campaign || !key)
    return (
      <div className="workspace-page">
        <SectionHeading
          title={campaignId ? 'Campaign records' : 'Missions'}
          eyebrow="Campaign library"
          description={
            error?.message ??
            (campaignId
              ? 'Campaign or roster unavailable.'
              : 'Open a campaign to browse its missions.')
          }
        />
        <div className="campaign-actions">
          <Button variant="primary" onClick={library}>
            Campaign library
          </Button>
          <Button onClick={() => navigate('/builder')}>Mission Builder</Button>
          <Button onClick={() => navigate('/')}>Overview</Button>
          {error && (
            <Button onClick={() => void workspace.refresh()}>Retry</Button>
          )}
        </div>
      </div>
    );
  const Page = pages[key];
  const focus = search.get('record');
  return (
    <Page
      key={campaign.id + '/' + key + '/' + (focus ?? '')}
      campaign={campaign}
      navigation={{
        focus,
        selected:
          !workspace.selectionError &&
          workspace.selectedCampaign?.id === campaign.id,
        library,
        overview: () => navigate('/'),
        go: (section, id) => navigate(rosterPath(campaign.id, section, id)),
      }}
    />
  );
}
