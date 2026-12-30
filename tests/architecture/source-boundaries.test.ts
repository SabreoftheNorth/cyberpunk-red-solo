import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  collectSourceFiles,
  scanArchitecture,
} from '../../tooling/architecture-scanner';

const sourceRoot = resolve('src');

describe('Application source architecture', () => {
  it('discovers application source files', () => {
    const files = collectSourceFiles(sourceRoot);

    expect(files.length).toBeGreaterThan(0);
  });

  it('respects all architectural dependency boundaries', () => {
    const violations = scanArchitecture(sourceRoot);

    const messages = violations.map((violation) =>
      [violation.file, violation.specifier, violation.reason].join(' | '),
    );

    expect(violations, messages.join('\n')).toEqual([]);
  });
});
