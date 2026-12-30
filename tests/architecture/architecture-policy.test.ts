import { describe, expect, it } from 'vitest';

import {
  ARCHITECTURE_LAYERS,
  isArchitectureLayer,
  isLayerDependencyAllowed,
} from '../../tooling/architecture-policy';

describe('Architecture dependency policy', () => {
  it('recognizes all six architectural directories', () => {
    expect(ARCHITECTURE_LAYERS).toHaveLength(6);

    for (const layer of ARCHITECTURE_LAYERS) {
      expect(isArchitectureLayer(layer)).toBe(true);
    }
  });

  it('rejects unknown architectural layers', () => {
    expect(isArchitectureLayer('unknown')).toBe(false);
    expect(isArchitectureLayer('')).toBe(false);
  });

  it('allows dependencies within the same layer', () => {
    for (const layer of ARCHITECTURE_LAYERS) {
      expect(isLayerDependencyAllowed(layer, layer)).toBe(true);
    }
  });

  it('isolates the domain from every outer layer', () => {
    for (const layer of ARCHITECTURE_LAYERS) {
      expect(isLayerDependencyAllowed('domain', layer)).toBe(
        layer === 'domain',
      );
    }
  });

  it('allows application to depend on domain', () => {
    expect(isLayerDependencyAllowed('application', 'domain')).toBe(true);
  });

  it('prevents application from importing infrastructure', () => {
    expect(isLayerDependencyAllowed('application', 'infrastructure')).toBe(
      false,
    );
  });

  it('allows infrastructure to implement application ports', () => {
    expect(isLayerDependencyAllowed('infrastructure', 'application')).toBe(
      true,
    );
  });

  it('allows infrastructure to load content', () => {
    expect(isLayerDependencyAllowed('infrastructure', 'content')).toBe(true);
  });

  it('prevents presentation from directly importing persistence', () => {
    expect(isLayerDependencyAllowed('presentation', 'infrastructure')).toBe(
      false,
    );
  });

  it('allows presentation to use application contracts', () => {
    expect(isLayerDependencyAllowed('presentation', 'application')).toBe(true);
  });

  it('prevents content from importing application workflows', () => {
    expect(isLayerDependencyAllowed('content', 'application')).toBe(false);
  });

  it('allows the composition root to assemble all layers', () => {
    for (const layer of ARCHITECTURE_LAYERS) {
      expect(isLayerDependencyAllowed('composition', layer)).toBe(true);
    }
  });

  it('prevents business layers from importing composition', () => {
    for (const layer of ARCHITECTURE_LAYERS) {
      if (layer === 'composition') {
        continue;
      }

      expect(isLayerDependencyAllowed(layer, 'composition')).toBe(false);
    }
  });
});
