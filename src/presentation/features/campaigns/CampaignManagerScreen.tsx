import { rosterPath } from './rosters';
import { useNavigate, useLocation } from 'react-router-dom';
import { NewCampaign } from './NewCampaign';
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

  const navigate = useNavigate();
  const route = useLocation();
  const selected = workspace.selectedCampaign;
  const [preview, setPreview] = useState<Campaign['id'] | null>(
    route.state?.preview ?? null,
  );
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<CampaignStatus | ''>('');
  const [approach, setApproach] = useState<CampaignApproach | ''>('');
  const [sort, setSort] = useState<CampaignSortOption>('updated-descending');

  const [editor, setEditor] = useState<EditorState>(null);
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
  const current =
    campaigns.find((c) => c.id === (preview ?? selected?.id)) ?? campaigns[0];
  const disabled = workspace.busy || workspace.loading;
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

    navigate('/');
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

    navigate('/');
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
        eyebrow="Library"
        title="Campaigns"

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

      {workspace.selectionError && (
        <p className="campaign-error" role="alert">
          {workspace.selectionError.message} Clear the selection or select
          another campaign.
        </p>
      )}
      {(selected || workspace.selectionError) && !current && (
        <Button disabled={disabled} onClick={() => void clearSelection()}>
          Clear selection
        </Button>
      )}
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

      {workspace.campaigns.length > 0 && (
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
      )}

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
          <div className="library-index">
            {campaigns.map((c) => (
              <div key={c.id} className="campaign-row">
                <FolderOpen size={18} />
                <div>
                  <h2>
                    <button
                      type="button"
                      aria-describedby={'meta-' + c.id}
                      aria-pressed={current?.id === c.id}
                      disabled={disabled}
                      onClick={() => setPreview(c.id)}
                    >
                      {c.name}
                    </button>
                  </h2>
                  <span id={'meta-' + c.id}>
                    {selected?.id === c.id ? 'Selected · ' : ''}
                    {c.status} · {c.approach}
                  </span>
                </div>
              </div>
            ))}
          </div>
          {current && (
            <CampaignCard
              key={current.id}
              campaign={current}
              selected={workspace.selectedCampaign?.id === current.id}
              disabled={disabled}
              onClear={
                selected || workspace.selectionError
                  ? () => void clearSelection()
                  : undefined
              }
              onSelect={() =>
                current.id === selected?.id
                  ? navigate('/')
                  : void selectCampaign(current)
              }
              onEdit={() => setEditor({ mode: 'edit', campaign: current })}
              onParticipants={() =>
                navigate(rosterPath(current.id, 'participants'))
              }
              onChapters={() => navigate(rosterPath(current.id, 'chapters'))}
              onMissions={() => navigate(rosterPath(current.id, 'missions'))}
              onSessions={() => navigate(rosterPath(current.id, 'sessions'))}
              onScenes={() => navigate(rosterPath(current.id, 'scenes'))}
              onObjectives={() =>
                navigate(rosterPath(current.id, 'objectives'))
              }
              onTransition={(type, label) =>
                setPending({ campaign: current, type, label })
              }
            />
          )}
        </div>
      )}

      <NewCampaign open={editor?.mode === 'create'} onClose={closeEditor} />
      <Dialog
        open={editor?.mode === 'edit'}
        title="Edit campaign"
        onClose={closeEditor}
      >
        {editor?.mode === 'edit' && (
          <CampaignForm
            campaign={editor.campaign}
            onCancel={closeEditor}
            onSaved={() => {
              setNotice('Campaign updated.');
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
