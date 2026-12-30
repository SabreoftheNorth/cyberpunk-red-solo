import { useNavigate } from 'react-router-dom';

import {
  Button,
  Panel,
  SectionHeading,
} from '@presentation/components/ui/index';

import { ErrorState } from '@presentation/components/feedback/ErrorState';

export function NotFoundScreen() {
  const navigate = useNavigate();

  return (
    <div className="workspace-page">
      <SectionHeading eyebrow="Navigation error" title="Workspace not found" />

      <Panel accent>
        <ErrorState
          title="Unknown route"
          description="The requested workspace does not exist."
          action={
            <Button
              variant="primary"
              onClick={() =>
                navigate('/', {
                  replace: true,
                })
              }
            >
              Return to overview
            </Button>
          }
        />
      </Panel>
    </div>
  );
}
