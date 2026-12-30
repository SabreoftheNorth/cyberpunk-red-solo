export const ARCHITECTURE_LAYERS = [
  'domain',
  'application',
  'content',
  'infrastructure',
  'presentation',
  'composition',
] as const;

export type ArchitectureLayer = (typeof ARCHITECTURE_LAYERS)[number];

export const ALLOWED_LAYER_DEPENDENCIES = {
  domain: ['domain'],

  application: ['application', 'domain'],

  content: ['content', 'domain'],

  infrastructure: ['infrastructure', 'application', 'domain', 'content'],

  presentation: ['presentation', 'application', 'domain'],

  composition: [
    'composition',
    'presentation',
    'infrastructure',
    'application',
    'domain',
    'content',
  ],
} as const satisfies Record<ArchitectureLayer, readonly ArchitectureLayer[]>;

export function isArchitectureLayer(value: string): value is ArchitectureLayer {
  return ARCHITECTURE_LAYERS.some((layer) => layer === value);
}

export function isLayerDependencyAllowed(
  source: ArchitectureLayer,
  target: ArchitectureLayer,
): boolean {
  const allowed: readonly ArchitectureLayer[] =
    ALLOWED_LAYER_DEPENDENCIES[source];

  return allowed.includes(target);
}
