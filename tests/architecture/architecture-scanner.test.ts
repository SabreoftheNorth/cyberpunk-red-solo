import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  extractSourceImports,
  getSourceLayer,
  inspectSourceArchitecture,
  resolveInternalImport,
} from '../../tooling/architecture-scanner';

const sourceRoot = resolve('src');

function inspect(file: string, source: string) {
  return inspectSourceArchitecture(
    source,
    resolve(sourceRoot, file),
    sourceRoot,
  );
}

describe('Architecture scanner', () => {
  it('identifies source layers', () => {
    expect(
      getSourceLayer(resolve(sourceRoot, 'domain/dice/roll.ts'), sourceRoot),
    ).toBe('domain');
  });

  it('extracts ordinary imports', () => {
    const imports = extractSourceImports(
      "import { roll } from '@domain/dice/roll';",
    );

    expect(imports).toEqual([
      {
        specifier: '@domain/dice/roll',
        line: 1,
      },
    ]);
  });

  it('extracts type-only imports', () => {
    const imports = extractSourceImports(
      "import type { Roll } from '@domain/dice/types';",
    );

    expect(imports).toHaveLength(1);
  });

  it('extracts re-exports', () => {
    const imports = extractSourceImports("export * from '@domain/dice/roll';");

    expect(imports).toHaveLength(1);
  });

  it('extracts literal dynamic imports', () => {
    const imports = extractSourceImports(
      "const module = import('@domain/dice/roll');",
    );

    expect(imports).toHaveLength(1);
  });

  it('extracts literal require calls', () => {
    const imports = extractSourceImports("const module = require('dexie');");

    expect(imports).toHaveLength(1);
  });

  it('extracts inline import types', () => {
    const imports = extractSourceImports(
      "type Value = import('@domain/types').Value;",
    );

    expect(imports).toHaveLength(1);
  });

  it('extracts external import assignments', () => {
    const imports = extractSourceImports("import Database = require('dexie');");

    expect(imports).toHaveLength(1);
  });

  it('ignores imports mentioned in comments', () => {
    const imports = extractSourceImports(
      "// import { App } from '@presentation/app/App';",
    );

    expect(imports).toHaveLength(0);
  });

  it('resolves layer aliases', () => {
    expect(
      resolveInternalImport(
        '@domain/dice/roll',
        resolve(sourceRoot, 'application/test.ts'),
        sourceRoot,
      ),
    ).toBe(resolve(sourceRoot, 'domain/dice/roll'));
  });

  it('resolves relative imports', () => {
    expect(
      resolveInternalImport(
        '../domain/dice/roll',
        resolve(sourceRoot, 'application/test.ts'),
        sourceRoot,
      ),
    ).toBe(resolve(sourceRoot, 'domain/dice/roll'));
  });

  it('allows valid application-to-domain imports', () => {
    expect(
      inspect(
        'application/test.ts',
        "import { roll } from '@domain/dice/roll';",
      ),
    ).toEqual([]);
  });

  it('rejects forbidden alias imports', () => {
    expect(
      inspect('domain/test.ts', "import { App } from '@presentation/app/App';"),
    ).toHaveLength(1);
  });

  it('rejects forbidden relative imports', () => {
    expect(
      inspect(
        'domain/test.ts',
        "import { App } from '../presentation/app/App';",
      ),
    ).toHaveLength(1);
  });

  it('rejects forbidden type-only dependencies', () => {
    expect(
      inspect(
        'domain/test.ts',
        "import type { Store } from '@infrastructure/store';",
      ),
    ).toHaveLength(1);
  });

  it('rejects forbidden re-exports', () => {
    expect(
      inspect('domain/test.ts', "export * from '@application/commands';"),
    ).toHaveLength(1);
  });

  it('rejects forbidden dynamic imports', () => {
    expect(
      inspect(
        'domain/test.ts',
        "const store = import('@infrastructure/store');",
      ),
    ).toHaveLength(1);
  });

  it('rejects React dependencies in domain', () => {
    expect(
      inspect('domain/test.ts', "import { useState } from 'react';"),
    ).toHaveLength(1);
  });

  it('rejects Dexie dependencies in domain', () => {
    expect(
      inspect('domain/test.ts', "import Dexie from 'dexie';"),
    ).toHaveLength(1);
  });

  it('rejects node-prefixed built-in modules in domain', () => {
    expect(
      inspect('domain/test.ts', "import { readFileSync } from 'node:fs';"),
    ).toHaveLength(1);
  });

  it('rejects imports escaping the source directory', () => {
    expect(
      inspect('domain/test.ts', "import { value } from '../../tooling/value';"),
    ).toHaveLength(1);
  });

  it('rejects unclassified source files', () => {
    expect(inspect('unknown/test.ts', 'export const value = 1;')).toHaveLength(
      1,
    );
  });

  it('allows the main application entry point', () => {
    expect(
      inspect('main.tsx', "import { App } from '@presentation/app/App';"),
    ).toEqual([]);
  });

  it('allows composition to assemble infrastructure', () => {
    expect(
      inspect(
        'composition/root.ts',
        "import { store } from '@infrastructure/store';",
      ),
    ).toEqual([]);
  });

  it('reports source file and line number', () => {
    const violations = inspect(
      'domain/test.ts',
      "\n\nimport Dexie from 'dexie';",
    );

    expect(violations[0]?.file).toBe('domain/test.ts:3');
  });
});
