import { ChevronRight, FolderOpen } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useCampaignWorkspace } from '@presentation/features/campaigns/workspace/use-campaign-workspace';

export function CampaignContext() {
  const { selectedCampaign, loading, selectionError } = useCampaignWorkspace();

  const name = selectionError
    ? 'Selection unavailable'
    : loading
      ? 'Loading campaign...'
      : (selectedCampaign?.name ?? 'No campaign selected');

  return (
    <Link
      to="/campaigns"
      className="shell-campaign-context"
      aria-label={`Manage campaigns. ${name}`}
      title={name}
    >
      <FolderOpen size={18} aria-hidden="true" />

      <span className="shell-campaign-context__text">
        <span className="shell-campaign-context__label">Selected campaign</span>

        <span className="shell-campaign-context__name">{name}</span>
      </span>

      <ChevronRight
        size={14}
        aria-hidden="true"
        className="shell-campaign-context__arrow"
      />
    </Link>
  );
}
