import { useCallback, useEffect, useState } from 'react';

import type { ApplicationResult } from '@application/shared/application-result';

export type StartupState =
  | {
      readonly status: 'loading';
    }
  | {
      readonly status: 'ready';
    }
  | {
      readonly status: 'error';
      readonly message: string;
    };

export type StartupInitializer = () => Promise<ApplicationResult<unknown>>;

export function useApplicationStartup(initialize: StartupInitializer) {
  const [state, setState] = useState<StartupState>({
    status: 'loading',
  });

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    async function run() {
      try {
        const result = await initialize();

        if (!active) {
          return;
        }

        if (result.ok) {
          setState({
            status: 'ready',
          });
        } else {
          setState({
            status: 'error',
            message: result.error.message,
          });
        }
      } catch (error) {
        if (!active) {
          return;
        }

        setState({
          status: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Unexpected initialization failure.',
        });
      }
    }

    void run();

    return () => {
      active = false;
    };
  }, [initialize, attempt]);

  const retry = useCallback(() => {
    setState({
      status: 'loading',
    });

    setAttempt((previous) => previous + 1);
  }, []);

  return {
    state,
    retry,
  };
}
