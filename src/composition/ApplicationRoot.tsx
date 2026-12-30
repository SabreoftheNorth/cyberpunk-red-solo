import { useEffect, useState } from 'react';

import { App } from '@presentation/app/App';

import { openDatabase } from '@infrastructure/persistence/database/database-lifecycle';

import { createDependencies } from './create-dependencies';

const dependencies = createDependencies();

type StartupState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready' }
  | {
      readonly status: 'error';
      readonly message: string;
    };

export function ApplicationRoot() {
  const [startup, setStartup] = useState<StartupState>({
    status: 'loading',
  });

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    async function initialize() {
      const result = await openDatabase(dependencies.database);

      if (!active) {
        return;
      }

      if (result.ok) {
        setStartup({
          status: 'ready',
        });

        return;
      }

      setStartup({
        status: 'error',
        message: result.error.message,
      });
    }

    void initialize();

    return () => {
      active = false;
    };
  }, [attempt]);

  if (startup.status === 'loading') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-neutral-950 p-6 text-neutral-200">
        <section className="w-full max-w-md border border-neutral-800 bg-neutral-900 p-6">
          <p className="mb-3 text-xs tracking-widest text-red-500">
            SYSTEM INITIALIZATION
          </p>

          <h1 className="text-xl font-semibold">Opening local database</h1>

          <p className="mt-2 text-sm text-neutral-400">
            Preparing Solo Companion.
          </p>
        </section>
      </main>
    );
  }

  if (startup.status === 'error') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-neutral-950 p-6 text-neutral-200">
        <section
          role="alert"
          className="w-full max-w-md border border-red-900 bg-neutral-900 p-6"
        >
          <p className="mb-3 text-xs tracking-widest text-red-500">
            STORAGE ERROR
          </p>

          <h1 className="text-xl font-semibold">Initialization failed</h1>

          <p className="mt-3 text-sm text-neutral-400">{startup.message}</p>

          <p className="mt-3 text-sm text-neutral-400">
            No automatic database reset has been performed.
          </p>

          <button
            type="button"
            className="mt-5 border border-red-700 px-4 py-2 text-sm text-red-300 hover:bg-red-950"
            onClick={() => {
              setStartup({
                status: 'loading',
              });

              setAttempt((previous) => previous + 1);
            }}
          >
            Retry initialization
          </button>
        </section>
      </main>
    );
  }

  return <App />;
}
