import { readFileSync, readdirSync } from 'node:fs';

import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const styleRoot = resolve(process.cwd(), 'src/presentation/styles');

const styles = readdirSync(styleRoot)
  .filter((name) => name.endsWith('.css'))
  .map((name) => ({
    name,
    content: readFileSync(resolve(styleRoot, name), 'utf8').replace(
      /\/\*[\s\S]*?\*\//g,
      '',
    ),
  }));

const definitions = new Set(
  styles.flatMap(({ content }) =>
    Array.from(content.matchAll(/(--[\w-]+)\s*:/g), (match) => match[1]!),
  ),
);

describe('Presentation style tokens', () => {
  it('includes the design token stylesheet', () => {
    expect(styles.map((style) => style.name)).toContain('tokens.css');
  });

  it('includes the component stylesheet', () => {
    expect(styles.map((style) => style.name)).toContain('components.css');
  });

  it('includes the workspace stylesheet', () => {
    expect(styles.map((style) => style.name)).toContain('shell.css');
  });

  it('defines reusable custom properties', () => {
    expect(definitions.size).toBeGreaterThan(0);
  });

  it.each(styles)('resolves custom properties in $name', ({ content }) => {
    const missing = new Set<string>();

    const references = content.matchAll(/var\(\s*(--[\w-]+)\s*([,)])/g);

    for (const match of references) {
      const name = match[1]!;
      const separator = match[2];

      if (separator === ')' && !definitions.has(name)) {
        missing.add(name);
      }
    }

    expect([...missing].sort()).toEqual([]);
  });
});
