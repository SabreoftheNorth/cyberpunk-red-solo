import { builtinModules } from 'node:module';

import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  collectSourceFiles,
  extractSourceImports,
} from '../../tooling/architecture-scanner';

import { readFileSync } from 'node:fs';

const domainRoot = resolve(process.cwd(), 'src/domain');

const builtins = new Set(
  builtinModules.map((name) => name.replace(/^node:/, '')),
);

function isNodeBuiltin(specifier: string): boolean {
  if (specifier.startsWith('node:')) {
    return true;
  }

  return builtins.has(specifier);
}

describe('Domain platform independence', () => {
  it('contains domain source files', () => {
    expect(collectSourceFiles(domainRoot).length).toBeGreaterThan(0);
  });

  it('does not import Node.js built-in modules', () => {
    const violations: string[] = [];

    for (const file of collectSourceFiles(domainRoot)) {
      const source = readFileSync(file, 'utf8');

      const imports = extractSourceImports(source, file);

      for (const entry of imports) {
        if (isNodeBuiltin(entry.specifier)) {
          violations.push(`${file}:${entry.line} imports ${entry.specifier}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it.each([
    'fs',
    'fs/promises',
    'node:crypto',
    'node:fs',
    'node:path',
    'node:net',
  ])('recognizes forbidden platform import %s', (specifier) => {
    expect(isNodeBuiltin(specifier)).toBe(true);
  });

  it.each(['@domain/shared/result', './entity-id', '../shared/timestamp'])(
    'permits ordinary domain import %s',
    (specifier) => {
      expect(isNodeBuiltin(specifier)).toBe(false);
    },
  );
});
