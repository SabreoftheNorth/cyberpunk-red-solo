import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog } from '@presentation/components/overlays/Dialog';
import { Button } from '@presentation/components/ui';
import { CampaignForm } from './CampaignForm';
import { useCampaignWorkspace } from './workspace/use-campaign-workspace';

export function NewCampaign({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { busy } = useCampaignWorkspace();
  function close() {
    if (!busy) onClose();
  }
  return (
    <Dialog open={open} title="New campaign" onClose={close}>
      {open && <CreateAndOpen onClose={close} />}
    </Dialog>
  );
}
function CreateAndOpen({ onClose }: { onClose: () => void }) {
  const workspace = useCampaignWorkspace();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  return (
    <>
      {error ? (
        <div className="workspace-stack">
          <p role="alert">Campaign created. Unable to open it. {error}</p>
          <Button
            onClick={() => {
              onClose();
              navigate('/campaigns');
            }}
          >
            Campaign library
          </Button>
        </div>
      ) : (
        <CampaignForm
          campaign={null}
          openAfterCreate
          onCancel={onClose}
          onSaved={async (campaign) => {
            if (!campaign) {
              setError('Check the library before creating another campaign.');
              return;
            }
            const selected = await workspace.execute({
              type: 'workspace.select-campaign',
              payload: { campaignId: campaign.id },
            });
            if (!selected.ok) {
              setError(selected.error.message);
              return;
            }
            onClose();
            navigate('/');
          }}
        />
      )}
    </>
  );
}
