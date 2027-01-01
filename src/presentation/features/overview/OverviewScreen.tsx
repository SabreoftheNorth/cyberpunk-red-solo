import { useState } from 'react';
import { ArrowUpRight, FolderOpen, Play, Plus } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@presentation/components/ui';
import { ErrorState, LoadingState } from '@presentation/components/feedback';
import { useCampaignWorkspace } from '../campaigns/workspace/use-campaign-workspace';
import { NewCampaign } from '../campaigns/NewCampaign';
import { NarrativeWorkspacePanel } from './NarrativeWorkspacePanel';
import { SampleScene } from './SceneHub';
import dice from '@presentation/assets/dice.svg';
import oracle from '@presentation/assets/oracle.svg';
import tables from '@presentation/assets/tables.svg';
import './overview.css';

const tools = [
  ['dice', 'Dice & Checks', 'Roll dice or resolve a skill check.', dice],
  ['oracle', 'Oracle', 'Ask a question and interpret the answer.', oracle],
  [
    'tables',
    'Random Tables',
    'Find a lead, a complication or a detail.',
    tables,
  ],
] as const;

export function OverviewScreen() {
  const workspace = useCampaignWorkspace();
  const campaign = workspace.selectedCampaign;
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [creating, setCreating] = useState(false);
  const returning = workspace.campaigns.length > 0;

  const library = () => navigate('/campaigns');
  return (
    <>
      <NewCampaign open={creating} onClose={() => setCreating(false)} />
      {workspace.loading ? (
        <LoadingState title="Loading campaign workspace" />
      ) : workspace.selectionError ? (
        <>
          <ErrorState
            title="Campaign selection unavailable"
            description={workspace.selectionError.message}
            onRetry={() => void workspace.refresh()}
          />
          <Button onClick={library}>Campaign manager</Button>
        </>
      ) : campaign ? (
        <div className="workspace-page">
          <NarrativeWorkspacePanel
            key={campaign.id}
            campaignId={campaign.id}
            campaign={campaign}
          />
          <details className="campaign-facts">
            <summary>Campaign details</summary>
            <div className="workspace-stack">
              <h2>{campaign.name}</h2>
              <p>
                {campaign.status} · {campaign.approach}
              </p>
              <p>
                {[campaign.setting, campaign.settingYear]
                  .filter(Boolean)
                  .join(' / ') || 'Setting not specified'}
              </p>
              {campaign.startingLocation && (
                <p>Starting location: {campaign.startingLocation}</p>
              )}
              <p>{campaign.description || 'No campaign description.'}</p>
              <Button onClick={library}>Manage campaign</Button>
            </div>
          </details>
        </div>
      ) : params.has('sample') ? (
        <SampleScene />
      ) : (
        <div className="workspace-page arrival">
          {workspace.listError && (
            <ErrorState
              title="Campaign library unavailable"
              description={workspace.listError.message}
              onRetry={() => void workspace.refresh()}
            />
          )}
          <section className="opening welcome">
            <div className="opening-copy">
              <span className="ui-eyebrow">Time of the Red / 2045</span>
              <h1>
                {returning ? 'Welcome back' : 'Welcome to'} <br />
                {returning ? 'to Night City' : 'Night City'}
              </h1>
              <p>
                {returning
                  ? 'Choose a campaign to return to your story, or play standalone.'
                  : 'Start a campaign of your own or step into a scene already in motion.'}
              </p>
              <div className="play-actions">
                {returning && (
                  <Button
                    variant="primary"
                    onClick={library}
                    leadingIcon={<FolderOpen size={18} />}
                  >
                    Campaign library
                  </Button>
                )}
                <Button
                  variant={returning ? 'secondary' : 'primary'}
                  leadingIcon={<Plus size={18} />}
                  onClick={() => setCreating(true)}
                >
                  New campaign
                </Button>
                {!returning && (
                  <Button
                    leadingIcon={<Play size={18} />}
                    onClick={() => navigate('/?sample')}
                  >
                    Try sample scene
                  </Button>
                )}
              </div>
            </div>
            <span className="stamp">NC // PACIFIC COAST</span>
          </section>
          <div className="play-rule">
            <h2 className="ui-eyebrow">Standalone play</h2>
            <span>No campaign required</span>
            {!returning && (
              <Button variant="ghost" size="sm" onClick={library}>
                Campaign manager
              </Button>
            )}
          </div>
          <div className="play-tiles">
            {tools.map(([path, name, description, icon]) => (
              <Link key={path} to={'/' + path}>
                <img src={icon} alt="" />
                <div>
                  <h2>{name}</h2>
                  <p>{description}</p>
                </div>
                <ArrowUpRight size={18} />
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
