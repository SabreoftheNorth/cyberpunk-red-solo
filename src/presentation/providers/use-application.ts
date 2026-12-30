import { useContext } from 'react';

import { ApplicationContext } from './application-context';

export function useApplication() {
  const dependencies = useContext(ApplicationContext);

  if (!dependencies) {
    throw new Error('ApplicationProvider is missing.');
  }

  return dependencies;
}
