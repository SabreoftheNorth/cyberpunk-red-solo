import { useState } from 'react';
import type { FormEvent } from 'react';

import { CAMPAIGN_APPROACHES, CAMPAIGN_LIMITS } from '@domain/campaign';

import type {
  Campaign,
  CampaignApproach,
  CreateCampaignInput,
} from '@domain/campaign';

import { Button } from '@presentation/components/ui/index';
import { Input, Select, Textarea } from '@presentation/components/forms/index';

import { useCampaignWorkspace } from './workspace/use-campaign-workspace';

interface CampaignFormProps {
  readonly campaign: Campaign | null;
  readonly onSaved: () => void;
  readonly onCancel: () => void;
}

export function CampaignForm({
  campaign,
  onSaved,
  onCancel,
}: CampaignFormProps) {
  const { execute, busy } = useCampaignWorkspace();

  const [original] = useState(campaign);
  const [name, setName] = useState(campaign?.name ?? '');
  const [approach, setApproach] = useState<CampaignApproach>(
    campaign?.approach ?? 'hybrid',
  );
  const [description, setDescription] = useState(campaign?.description ?? '');
  const [setting, setSetting] = useState(campaign?.setting ?? '');
  const [year, setYear] = useState(campaign?.settingYear?.toString() ?? '');
  const [location, setLocation] = useState(campaign?.startingLocation ?? '');
  const [notes, setNotes] = useState(campaign?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    setError(null);

    const fields = {
      name,
      approach,
      description,
      setting,
      notes,
    };

    const input: CreateCampaignInput = {
      ...fields,
      ...(year.trim() ? { settingYear: Number(year) } : {}),
      ...(location.trim() ? { startingLocation: location } : {}),
    };

    const result = original
      ? await execute({
          type: 'campaign.update',
          payload: {
            campaignId: original.id,
            expectedRevision: original.revision,
            changes: {
              ...fields,
              settingYear: year.trim() ? Number(year) : null,
              startingLocation: location.trim() ? location : null,
            },
          },
        })
      : await execute({
          type: 'campaign.create',
          payload: input,
        });

    if (!result.ok) {
      setError(
        result.error.code === 'CONFLICT'
          ? `${result.error.message} Copy any unsaved changes before closing and reopening this editor.`
          : result.error.message,
      );
      return;
    }

    onSaved();
  }

  return (
    <form className="workspace-stack" onSubmit={submit}>
      <fieldset disabled={busy} className="campaign-form-fields">
        <Input
          label="Campaign name"
          value={name}
          required
          maxLength={CAMPAIGN_LIMITS.name}
          onChange={(event) => setName(event.target.value)}
        />

        <Select
          label="Campaign approach"
          value={approach}
          options={CAMPAIGN_APPROACHES.map((value) => ({
            value,
            label: value,
          }))}
          onChange={(event) =>
            setApproach(event.target.value as CampaignApproach)
          }
        />

        <Textarea
          label="Description"
          value={description}
          maxLength={CAMPAIGN_LIMITS.description}
          onChange={(event) => setDescription(event.target.value)}
        />

        <div className="campaign-form-grid">
          <Input
            label="Setting"
            value={setting}
            maxLength={CAMPAIGN_LIMITS.setting}
            onChange={(event) => setSetting(event.target.value)}
          />

          <Input
            label="Setting year"
            type="number"
            min={CAMPAIGN_LIMITS.minSettingYear}
            max={CAMPAIGN_LIMITS.maxSettingYear}
            step={1}
            value={year}
            onChange={(event) => setYear(event.target.value)}
          />
        </div>

        <Input
          label="Starting location"
          value={location}
          maxLength={CAMPAIGN_LIMITS.startingLocation}
          onChange={(event) => setLocation(event.target.value)}
        />

        <Textarea
          label="Campaign notes"
          value={notes}
          maxLength={CAMPAIGN_LIMITS.notes}
          rows={5}
          onChange={(event) => setNotes(event.target.value)}
        />
      </fieldset>

      {error && (
        <p className="campaign-error" role="alert">
          {error}
        </p>
      )}

      <div className="campaign-actions">
        <Button onClick={onCancel} disabled={busy}>
          Cancel
        </Button>

        <Button type="submit" variant="primary" loading={busy}>
          {original ? 'Save changes' : 'Create campaign'}
        </Button>
      </div>
    </form>
  );
}
