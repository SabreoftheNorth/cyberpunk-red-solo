import { createContext } from 'react';
export const PlayRoute = createContext<{
  standalone: boolean;
  setStandalone: (value: boolean) => void;
} | null>(null);
export function isPlayTool(path: string) {
  return ['/dice', '/tables', '/oracle', '/history'].includes(path);
}
export function gameplayPath(path: string, standalone: boolean) {
  return standalone && isPlayTool(path) ? path + '?standalone=1' : path;
}
export function standaloneRoute(path: string, search: string) {
  const query = new URLSearchParams(search);
  return (
    path === '/welcome' ||
    (path === '/builder' && !query.get('campaign')) ||
    (isPlayTool(path) && query.get('standalone') === '1')
  );
}
