import { useState } from 'react';
import { FolderOpen, Plus, RefreshCw } from 'lucide-react';

import { CAMPAIGN_APPROACHES, CAMPAIGN_STATUSES } from '@domain/campaign';

import type {
  Campaign,
  CampaignApproach,
  CampaignStatus,
} from '@domain/campaign';

import type { CampaignLifecycleCommand } from '@application/commands/campaign.commands';

import type { CampaignSortOption } from '@application/queries/campaign.queries';

import { filterAndSortCampaigns } from '@application/queries/campaign-query-utils';

import {
  Badge,
  Button,
  Panel,
  SectionHeading,
} from '@presentation/components/ui/index';

import { Input, Select } from '@presentation/components/forms/index';

import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@presentation/components/feedback/index';

import { Dialog } from '@presentation/components/overlays/Dialog';

import { CampaignCard } from './CampaignCard';
import { CampaignForm } from './CampaignForm';
import { useCampaignWorkspace } from './workspace/use-campaign-workspace';

import { ParticipantRoster } from './participants/ParticipantRoster';
import { ChapterRoster } from './chapters/ChapterRoster';
import { MissionRoster } from './missions/MissionRoster';
import { SessionRoster } from './sessions/SessionRoster';
import { SceneRoster } from './scenes/SceneRoster';
import { ObjectiveRoster } from './objectives/ObjectiveRoster';

import './campaigns.css';

type EditorState =
  | { readonly mode: 'create' }
  | { readonly mode: 'edit'; readonly campaign: Campaign }
  | null;

interface PendingTransition {
  readonly campaign: Campaign;
  readonly type: CampaignLifecycleCommand['type'];
  readonly label: string;
}

export function CampaignManagerScreen() {
  const workspace = useCampaignWorkspace();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<CampaignStatus | ''>('');
  const [approach, setApproach] = useState<CampaignApproach | ''>('');
  const [sort, setSort] = useState<CampaignSortOption>('updated-descending');

  const [editor, setEditor] = useState<EditorState>(null);
  const [rosterCampaign, setRosterCampaign] = useState<Campaign | null>(null);
  const [rosterBusy, setRosterBusy] = useState(false);
  const [chapterCampaign, setChapterCampaign] = useState<Campaign | null>(null);
  const [missionCampaign, setMissionCampaign] = useState<Campaign | null>(null);
  const [sessionCampaign, setSessionCampaign] = useState<Campaign | null>(null);
  const [sessionBusy, setSessionBusy] = useState(false);
  const [sceneCampaign, setSceneCampaign] = useState<Campaign | null>(null);
  const [objectiveCampaign, setObjectiveCampaign] = useState<Campaign | null>(
    null,
  );
  const [chapterBusy, setChapterBusy] = useState(false);
  const [missionBusy, setMissionBusy] = useState(false);
  const [sceneBusy, setSceneBusy] = useState(false);
  const [objectiveBusy, setObjectiveBusy] = useState(false);
  const [pending, setPending] = useState<PendingTransition | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = filterAndSortCampaigns(workspace.campaigns, {
    search,
    sort,
    ...(status ? { statuses: [status] } : {}),
    ...(approach ? { approaches: [approach] } : {}),
  });

  const campaigns = filtered.ok ? filtered.value : [];
  const disabled =
    workspace.busy ||
    workspace.loading ||
    rosterBusy ||
    chapterBusy ||
    missionBusy ||
    sessionBusy ||
    sceneBusy ||
    objectiveBusy;

  async function selectCampaign(campaign: Campaign) {
    setError(null);
    setNotice(null);

    const result = await workspace.execute({
      type: 'workspace.select-campaign',
      payload: { campaignId: campaign.id },
    });

    if (!result.ok) {
      setError(result.error.message);
      return;
    }

    setNotice(`Selected ${campaign.name}.`);
  }

  async function clearSelection() {
    setError(null);
    setNotice(null);

    const result = await workspace.execute({
      type: 'workspace.clear-campaign-selection',
      payload: null,
    });

    if (!result.ok) {
      setError(result.error.message);
      return;
    }

    setNotice('Workspace selection cleared.');
  }

  async function confirmTransition() {
    if (!pending || workspace.busy) return;

    setError(null);
    setNotice(null);

    const result = await workspace.execute({
      type: pending.type,
      payload: {
        campaignId: pending.campaign.id,
        expectedRevision: pending.campaign.revision,
      },
    });

    setPending(null);

    if (!result.ok) {
      setError(result.error.message);
      return;
    }

    setNotice(
      `${pending.campaign.name}: ${result.value?.status ?? 'updated'}.`,
    );
  }

  function closeEditor() {
    if (!workspace.busy) setEditor(null);
  }

  function closeConfirmation() {
    if (!workspace.busy) setPending(null);
  }

  return (
    <div className="workspace-page">
      <SectionHeading
        eyebrow="Campaign management"
        title="Campaign Manager"
        description="Create, organize and manage your local campaigns."
        actions={
          <div className="campaign-actions">
            <Button
              disabled={disabled}
              leadingIcon={<RefreshCw size={16} />}
              onClick={() => void workspace.refresh()}
            >
              Refresh
            </Button>

            <Button
              variant="primary"
              disabled={disabled}
              leadingIcon={<Plus size={16} />}
              onClick={() => {
                setError(null);
                setEditor({ mode: 'create' });
              }}
            >
              New campaign
            </Button>
          </div>
        }
      />

      <Panel
        accent
        heading="Selected campaign"
        actions={
          (workspace.selectedCampaign || workspace.selectionError) && (
            <Button disabled={disabled} onClick={() => void clearSelection()}>
              Clear selection
            </Button>
          )
        }
      >
        {workspace.selectionError ? (
          <p className="campaign-error" role="alert">
            {workspace.selectionError.message} Clear the selection or select
            another campaign.
          </p>
        ) : workspace.selectedCampaign ? (
          <div className="workspace-stack">
            <strong className="campaign-selected-name">
              {workspace.selectedCampaign.name}
            </strong>

            <div className="campaign-card__metadata">
              <Badge>{workspace.selectedCampaign.status}</Badge>
              <Badge>{workspace.selectedCampaign.approach}</Badge>
            </div>
          </div>
        ) : (
          <p className="workspace-muted">No campaign selected.</p>
        )}
      </Panel>

      {error && (
        <p className="campaign-error" role="alert">
          {error}
        </p>
      )}

      {notice && (
        <p className="campaign-notice" role="status">
          {notice}
        </p>
      )}

      <Panel
        heading="Campaign library"
        description={`${campaigns.length} of ${workspace.campaigns.length} campaigns`}
      >
        <div className="campaign-filters">
          <Input
            label="Search campaigns"
            type="search"
            placeholder="Name, setting, location..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <Select
            label="Status"
            value={status}
            options={[
              { value: '', label: 'All statuses' },
              ...CAMPAIGN_STATUSES.map((value) => ({
                value,
                label: value,
              })),
            ]}
            onChange={(event) =>
              setStatus(event.target.value as CampaignStatus | '')
            }
          />

          <Select
            label="Approach"
            value={approach}
            options={[
              { value: '', label: 'All approaches' },
              ...CAMPAIGN_APPROACHES.map((value) => ({
                value,
                label: value,
              })),
            ]}
            onChange={(event) =>
              setApproach(event.target.value as CampaignApproach | '')
            }
          />

          <Select
            label="Sort by"
            value={sort}
            options={[
              { value: 'updated-descending', label: 'Recently updated' },
              { value: 'created-descending', label: 'Newest first' },
              { value: 'created-ascending', label: 'Oldest first' },
              { value: 'name-ascending', label: 'Name A-Z' },
            ]}
            onChange={(event) =>
              setSort(event.target.value as CampaignSortOption)
            }
          />
        </div>
      </Panel>

      {workspace.loading ? (
        <Panel>
          <LoadingState title="Loading campaigns" />
        </Panel>
      ) : workspace.listError ? (
        <Panel>
          <ErrorState
            title="Campaign library unavailable"
            description={workspace.listError.message}
            onRetry={() => void workspace.refresh()}
          />
        </Panel>
      ) : !filtered.ok ? (
        <Panel>
          <ErrorState
            title="Invalid campaign filters"
            description={filtered.error.message}
          />
        </Panel>
      ) : campaigns.length === 0 ? (
        <Panel>
          <EmptyState
            title={
              workspace.campaigns.length
                ? 'No matching campaigns'
                : 'Your campaign library is empty'
            }
            description={
              workspace.campaigns.length
                ? 'Try changing your search or filters.'
                : 'Create your first campaign to begin.'
            }
            icon={<FolderOpen size={28} />}
            action={
              <Button
                disabled={disabled}
                variant="primary"
                onClick={() => {
                  if (workspace.campaigns.length) {
                    setSearch('');
                    setStatus('');
                    setApproach('');
                  } else {
                    setEditor({ mode: 'create' });
                  }
                }}
              >
                {workspace.campaigns.length
                  ? 'Reset filters'
                  : 'Create campaign'}
              </Button>
            }
          />
        </Panel>
      ) : (
        <div className="campaign-library">
          {campaigns.map((campaign) => (
            <CampaignCard
              key={campaign.id}
              campaign={campaign}
              selected={workspace.selectedCampaign?.id === campaign.id}
              disabled={disabled}
              onSelect={() => void selectCampaign(campaign)}
              onEdit={() => setEditor({ mode: 'edit', campaign })}
              onParticipants={() => setRosterCampaign(campaign)}
              onChapters={() => setChapterCampaign(campaign)}
              onMissions={() => setMissionCampaign(campaign)}
              onSessions={() => setSessionCampaign(campaign)}
              onScenes={() => setSceneCampaign(campaign)}
              onObjectives={() => setObjectiveCampaign(campaign)}
              onTransition={(type, label) =>
                setPending({ campaign, type, label })
              }
            />
          ))}
        </div>
      )}

      <Dialog
        open={rosterCampaign !== null}
        title={
          rosterCampaign
            ? `Participants: ${rosterCampaign.name}`
            : 'Participants'
        }
        onClose={() => {
          if (!rosterBusy) setRosterCampaign(null);
        }}
      >
        {rosterCampaign && (
          <ParticipantRoster
            key={rosterCampaign.id}
            campaign={rosterCampaign}
            onBusyChange={setRosterBusy}
          />
        )}
      </Dialog>

      <Dialog
        open={chapterCampaign !== null}
        title={
          chapterCampaign ? `Chapters: ${chapterCampaign.name}` : 'Chapters'
        }
        onClose={() => {
          if (!chapterBusy) setChapterCampaign(null);
        }}
      >
        {chapterCampaign && (
          <ChapterRoster
            key={chapterCampaign.id}
            campaign={chapterCampaign}
            onBusyChange={setChapterBusy}
          />
        )}
      </Dialog>

      <Dialog
        open={missionCampaign !== null}
        title={
          missionCampaign ? `Missions: ${missionCampaign.name}` : 'Missions'
        }
        onClose={() => {
          if (!missionBusy) setMissionCampaign(null);
        }}
      >
        {missionCampaign && (
          <MissionRoster
            key={missionCampaign.id}
            campaign={missionCampaign}
            onBusyChange={setMissionBusy}
          />
        )}
      </Dialog>

      <Dialog
        open={sessionCampaign !== null}
        title={
          sessionCampaign ? `Sessions: ${sessionCampaign.name}` : 'Sessions'
        }
        onClose={() => {
          if (!sessionBusy) setSessionCampaign(null);
        }}
      >
        {sessionCampaign && (
          <SessionRoster
            key={sessionCampaign.id}
            campaign={sessionCampaign}
            onBusyChange={setSessionBusy}
          />
        )}
      </Dialog>

      <Dialog
        open={sceneCampaign !== null}
        title={sceneCampaign ? `Scenes: ${sceneCampaign.name}` : 'Scenes'}
        onClose={() => {
          if (!sceneBusy) setSceneCampaign(null);
        }}
      >
        {sceneCampaign && (
          <SceneRoster
            key={sceneCampaign.id}
            campaign={sceneCampaign}
            onBusyChange={setSceneBusy}
          />
        )}
      </Dialog>

      <Dialog
        open={objectiveCampaign !== null}
        title={
          objectiveCampaign
            ? `Objectives: ${objectiveCampaign.name}`
            : 'Objectives'
        }
        onClose={() => {
          if (!objectiveBusy) setObjectiveCampaign(null);
        }}
      >
        {objectiveCampaign && (
          <ObjectiveRoster
            key={objectiveCampaign.id}
            campaign={objectiveCampaign}
            onBusyChange={setObjectiveBusy}
          />
        )}
      </Dialog>

      <Dialog
        open={editor !== null}
        title={editor?.mode === 'edit' ? 'Edit campaign' : 'New campaign'}
        onClose={closeEditor}
      >
        {editor && (
          <CampaignForm
            key={editor.mode === 'edit' ? editor.campaign.id : 'new'}
            campaign={editor.mode === 'edit' ? editor.campaign : null}
            onCancel={closeEditor}
            onSaved={() => {
              setNotice(
                editor.mode === 'edit'
                  ? 'Campaign updated.'
                  : 'Campaign created.',
              );
              setEditor(null);
            }}
          />
        )}
      </Dialog>

      <Dialog
        open={pending !== null}
        title={pending ? `${pending.label} campaign` : 'Confirm action'}
        onClose={closeConfirmation}
        footer={
          <div className="campaign-actions">
            <Button disabled={workspace.busy} onClick={closeConfirmation}>
              Cancel
            </Button>

            <Button
              variant={
                pending?.type === 'campaign.archive' ? 'danger' : 'primary'
              }
              loading={workspace.busy}
              onClick={() => void confirmTransition()}
            >
              Confirm
            </Button>
          </div>
        }
      >
        {pending && (
          <div className="workspace-stack">
            <p>
              {pending.label} {pending.campaign.name}?
            </p>

            {pending.type === 'campaign.archive' && (
              <p className="workspace-muted">
                Campaign data will be preserved. If selected, the campaign will
                be removed from the current workspace.
              </p>
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
}
