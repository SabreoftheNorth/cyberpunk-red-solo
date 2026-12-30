import { readdirSync, readFileSync } from 'node:fs';

import {
  dirname,
  extname,
  isAbsolute,
  relative,
  resolve,
  sep,
} from 'node:path';

import ts from 'typescript';

import {
  isArchitectureLayer,
  isLayerDependencyAllowed,
} from './architecture-policy';

import type { ArchitectureLayer } from './architecture-policy';

export interface ArchitectureViolation {
  readonly file: string;
  readonly specifier: string;
  readonly reason: string;
}

export interface SourceImport {
  readonly specifier: string;
  readonly line: number;
}

const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx']);

const FORBIDDEN_DOMAIN_PACKAGES = [
  'react',
  'react-dom',
  'react-router',
  'react-router-dom',
  'zustand',
  'dexie',
  'vite',
  'vitest',
  'lucide-react',
  'tailwindcss',
  '@tailwindcss',
];

export function normalizePath(path: string): string {
  return path.split(sep).join('/');
}

export function getSourceLayer(
  file: string,
  sourceRoot: string,
): ArchitectureLayer | undefined {
  const relativePath = normalizePath(relative(sourceRoot, file));

  const firstSegment = relativePath.split('/')[0];

  if (firstSegment !== undefined && isArchitectureLayer(firstSegment)) {
    return firstSegment;
  }

  return undefined;
}

export function collectSourceFiles(directory: string): string[] {
  const files: string[] = [];

  const entries = readdirSync(directory, {
    withFileTypes: true,
  });

  for (const entry of entries) {
    const path = resolve(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(path));
      continue;
    }

    if (
      entry.isFile() &&
      SOURCE_EXTENSIONS.has(extname(entry.name)) &&
      !entry.name.endsWith('.d.ts')
    ) {
      files.push(path);
    }
  }

  return files.sort();
}

export function extractSourceImports(
  source: string,
  fileName = 'source.ts',
): SourceImport[] {
  const sourceFile = ts.createSourceFile(
    fileName,
    source,
    ts.ScriptTarget.Latest,
    true,
  );

  const imports: SourceImport[] = [];

  function record(node: ts.StringLiteralLike): void {
    const position = sourceFile.getLineAndCharacterOfPosition(
      node.getStart(sourceFile),
    );

    imports.push({
      specifier: node.text,
      line: position.line + 1,
    });
  }

  function visit(node: ts.Node): void {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      const specifier = node.moduleSpecifier;

      if (specifier !== undefined && ts.isStringLiteralLike(specifier)) {
        record(specifier);
      }
    }

    if (
      ts.isImportEqualsDeclaration(node) &&
      ts.isExternalModuleReference(node.moduleReference)
    ) {
      const expression = node.moduleReference.expression;

      if (expression !== undefined && ts.isStringLiteralLike(expression)) {
        record(expression);
      }
    }

    if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) &&
          node.expression.text === 'require'))
    ) {
      const argument = node.arguments[0];

      if (argument !== undefined && ts.isStringLiteralLike(argument)) {
        record(argument);
      }
    }

    if (
      ts.isImportTypeNode(node) &&
      ts.isLiteralTypeNode(node.argument) &&
      ts.isStringLiteralLike(node.argument.literal)
    ) {
      record(node.argument.literal);
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);

  return imports;
}

export function resolveInternalImport(
  specifier: string,
  importer: string,
  sourceRoot: string,
): string | undefined {
  if (specifier.startsWith('.')) {
    return resolve(dirname(importer), specifier);
  }

  if (isAbsolute(specifier)) {
    return specifier;
  }

  const segments = specifier.split('/');
  const first = segments[0];

  if (first !== undefined && first.startsWith('@')) {
    const candidate = first.slice(1);

    if (isArchitectureLayer(candidate)) {
      return resolve(sourceRoot, candidate, ...segments.slice(1));
    }
  }

  return undefined;
}

function isInsideSourceRoot(target: string, sourceRoot: string): boolean {
  const path = normalizePath(relative(sourceRoot, target));

  return path !== '..' && !path.startsWith('../') && !isAbsolute(path);
}

function isForbiddenDomainPackage(specifier: string): boolean {
  if (specifier.startsWith('node:')) {
    return true;
  }

  return FORBIDDEN_DOMAIN_PACKAGES.some(
    (packageName) =>
      specifier === packageName || specifier.startsWith(`${packageName}/`),
  );
}

export function inspectSourceArchitecture(
  source: string,
  file: string,
  sourceRoot: string,
): ArchitectureViolation[] {
  const violations: ArchitectureViolation[] = [];

  const sourceLayer = getSourceLayer(file, sourceRoot);

  const displayFile = normalizePath(relative(sourceRoot, file));

  if (sourceLayer === undefined && displayFile !== 'main.tsx') {
    return [
      {
        file: displayFile,
        specifier: '',
        reason: 'Source file does not belong to an approved layer.',
      },
    ];
  }

  const imports = extractSourceImports(source, file);

  for (const entry of imports) {
    const { specifier, line } = entry;

    const report = (reason: string): void => {
      violations.push({
        file: `${displayFile}:${line}`,
        specifier,
        reason,
      });
    };

    const target = resolveInternalImport(specifier, file, sourceRoot);

    if (target !== undefined) {
      if (!isInsideSourceRoot(target, sourceRoot)) {
        report('Application source must not import outside src.');

        continue;
      }

      const targetLayer = getSourceLayer(target, sourceRoot);

      if (targetLayer === undefined) {
        report('Internal import does not target an approved layer.');

        continue;
      }

      if (
        sourceLayer !== undefined &&
        !isLayerDependencyAllowed(sourceLayer, targetLayer)
      ) {
        report(`${sourceLayer} must not depend on ${targetLayer}.`);
      }

      continue;
    }

    if (sourceLayer === 'domain' && isForbiddenDomainPackage(specifier)) {
      report(
        'Domain must remain independent of framework and infrastructure packages.',
      );
    }
  }

  return violations;
}

export function scanArchitecture(sourceRoot: string): ArchitectureViolation[] {
  return collectSourceFiles(sourceRoot).flatMap((file) =>
    inspectSourceArchitecture(readFileSync(file, 'utf8'), file, sourceRoot),
  );
}
