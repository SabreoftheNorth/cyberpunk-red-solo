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
  return (
    <ApplicationContext.Provider value={dependencies}>
      {children}
    </ApplicationContext.Provider>
  );
}
