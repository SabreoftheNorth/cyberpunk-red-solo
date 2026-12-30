import { useCallback, useEffect, useRef, useState } from 'react';

import type { ReactNode } from 'react';

import type { Campaign } from '@domain/campaign';
import type { CampaignCommand } from '@application/commands/campaign.commands';
import type { ApplicationResult } from '@application/shared/application-result';

import { applicationFailure } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';
import { createQuery } from '@application/queries/query';

import { useApplication } from '@presentation/providers/use-application';

import { CampaignWorkspaceContext } from './campaign-workspace-context';

import type { CampaignWorkspaceState } from './campaign-workspace-context';

const INITIAL_STATE: CampaignWorkspaceState = {
  campaigns: [],
  selectedCampaign: null,
  loading: true,
  busy: false,
  listError: null,
  selectionError: null,
};

export function CampaignWorkspaceProvider({
  children,
}: {
  readonly children: ReactNode;
}) {
  const { campaignServices, executionContexts } = useApplication();

  const [state, setState] = useState<CampaignWorkspaceState>(INITIAL_STATE);

  const requestVersion = useRef(0);
  const mutationLock = useRef(false);

  const refresh = useCallback(async () => {
    const version = ++requestVersion.current;

    setState((previous) => ({
      ...previous,
      loading: true,
    }));

    try {
      const [list, selection] = await Promise.all([
        campaignServices.queries.list.execute(
          createQuery('campaign.list', {}),
          executionContexts.create(),
        ),
        campaignServices.queries.getSelected.execute(
          createQuery('workspace.get-selected-campaign', null),
          executionContexts.create(),
        ),
      ]);

      if (version !== requestVersion.current) {
        return;
      }

      setState((previous) => ({
        ...previous,
        campaigns: list.ok ? list.value : previous.campaigns,
        selectedCampaign: selection.ok ? selection.value : null,
        listError: list.ok ? null : list.error,
        selectionError: selection.ok ? null : selection.error,
        loading: false,
      }));
    } catch {
      if (version !== requestVersion.current) {
        return;
      }

      const error = createApplicationError(
        'UNEXPECTED_ERROR',
        'Unable to load the campaign workspace.',
      );

      setState((previous) => ({
        ...previous,
        loading: false,
        selectedCampaign: null,
        listError: error,
        selectionError: error,
      }));
    }
  }, [campaignServices, executionContexts]);

  useEffect(() => {
    void refresh();

    return () => {
      requestVersion.current += 1;
    };
  }, [refresh]);

  const execute = useCallback(
    async (
      command: CampaignCommand,
    ): Promise<ApplicationResult<Campaign | null>> => {
      if (mutationLock.current) {
        return applicationFailure(
          createApplicationError(
            'CONFLICT',
            'Another campaign operation is in progress.',
          ),
        );
      }

      mutationLock.current = true;

      setState((previous) => ({
        ...previous,
        busy: true,
      }));

      try {
        const context = executionContexts.create();
        const commands = campaignServices.commands;

        let result: ApplicationResult<Campaign | null>;

        switch (command.type) {
          case 'campaign.create':
            result = await commands.create.execute(command, context);
            break;

          case 'campaign.update':
            result = await commands.update.execute(command, context);
            break;

          case 'workspace.select-campaign':
            result = await commands.select.execute(command, context);
            break;

          case 'workspace.clear-campaign-selection':
            result = await commands.clearSelection.execute(command, context);
            break;

          case 'campaign.activate':
          case 'campaign.pause':
          case 'campaign.complete':
          case 'campaign.archive':
          case 'campaign.restore':
            result = await commands.lifecycle.execute(command, context);
            break;
        }

        if (result.ok || result.error.code === 'CONFLICT') {
          await refresh();
        }

        return result;
      } catch {
        return applicationFailure(
          createApplicationError(
            'UNEXPECTED_ERROR',
            'The campaign operation could not be completed.',
          ),
        );
      } finally {
        mutationLock.current = false;

        setState((previous) => ({
          ...previous,
          busy: false,
        }));
      }
    },
    [campaignServices, executionContexts, refresh],
  );

  return (
    <CampaignWorkspaceContext.Provider value={{ ...state, refresh, execute }}>
      {children}
    </CampaignWorkspaceContext.Provider>
  );
}
