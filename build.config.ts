import { fileURLToPath } from 'node:url';

function resolveSourcePath(path: string): string {
  return fileURLToPath(new URL(`./src/${path}`, import.meta.url));
}

export const sourceAliases = {
  '@domain': resolveSourcePath('domain'),

  '@application': resolveSourcePath('application'),

  '@infrastructure': resolveSourcePath('infrastructure'),

  '@content': resolveSourcePath('content'),

  '@presentation': resolveSourcePath('presentation'),

  '@composition': resolveSourcePath('composition'),
} as const;
