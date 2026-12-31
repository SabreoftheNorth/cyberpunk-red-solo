import {
  createGameplaySession,
  GameplaySessionContext,
} from '@presentation/features/gameplay/gameplay-session';
import { useState } from 'react';
import type { ReactNode } from 'react';

import { ApplicationContext } from './application-context';
import type { PresentationDependencies } from './application-context';

interface ApplicationProviderProps {
  readonly dependencies: PresentationDependencies;
  readonly children: ReactNode;
}

export function ApplicationProvider({
  dependencies,
  children,
}: ApplicationProviderProps) {
  const [session] = useState(createGameplaySession);
  return (
    <ApplicationContext.Provider value={dependencies}>
      <GameplaySessionContext.Provider value={session}>
        {children}
      </GameplaySessionContext.Provider>
    </ApplicationContext.Provider>
  );
}
