import { ChevronRight, FolderOpen } from 'lucide-react';

import { Link } from 'react-router-dom';

export function CampaignContext() {
  return (
    <Link
      to="/campaigns"
      className="shell-campaign-context"
      aria-label="Manage campaigns. No active campaign."
      title="Campaign Manager"
    >
      <FolderOpen size={18} aria-hidden="true" />

      <span className="shell-campaign-context__text">
        <span className="shell-campaign-context__label">Active campaign</span>

        <span className="shell-campaign-context__name">
          No campaign selected
        </span>
      </span>

      <ChevronRight
        size={14}
        aria-hidden="true"
        className="shell-campaign-context__arrow"
      />
    </Link>
  );
}
