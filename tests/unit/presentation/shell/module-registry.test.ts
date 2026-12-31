import { describe, expect, it } from 'vitest';

import {
  MODULES,
  NAVIGATION_GROUPS,
  getModuleById,
  getModuleByPath,
  getModulesByGroup,
} from '@presentation/routes/module-registry';

describe('Module registry', () => {
  it('contains twelve workspace modules', () => {
    expect(MODULES).toHaveLength(12);
  });

  it('uses unique identifiers', () => {
    expect(new Set(MODULES.map((module) => module.id)).size).toBe(
      MODULES.length,
    );
  });

  it('uses unique paths', () => {
    expect(new Set(MODULES.map((module) => module.path)).size).toBe(
      MODULES.length,
    );
  });

  it('uses absolute route paths', () => {
    expect(MODULES.every((module) => module.path.startsWith('/'))).toBe(true);
  });

  it('defines three navigation groups', () => {
    expect(NAVIGATION_GROUPS).toHaveLength(3);
  });

  it('contains five campaign modules', () => {
    expect(getModulesByGroup('campaign')).toHaveLength(5);
  });

  it('contains five gameplay modules', () => {
    expect(getModulesByGroup('gameplay')).toHaveLength(5);
  });

  it('contains two system modules', () => {
    expect(getModulesByGroup('system')).toHaveLength(2);
  });

  it('finds modules by identifier', () => {
    expect(getModuleById('oracle')?.path).toBe('/oracle');
  });

  it('finds modules by path', () => {
    expect(getModuleByPath('/missions')?.id).toBe('missions');
  });

  it('normalizes trailing slashes', () => {
    expect(getModuleByPath('/missions/')?.id).toBe('missions');
  });

  it('resolves the root route', () => {
    expect(getModuleByPath('/')?.id).toBe('overview');
  });

  it('rejects unknown identifiers', () => {
    expect(getModuleById('unknown')).toBeUndefined();
  });

  it('rejects unknown paths', () => {
    expect(getModuleByPath('/unknown')).toBeUndefined();
  });

  it('marks unfinished gameplay modules as planned', () => {
    expect(
      getModulesByGroup('gameplay').every(
        (module) =>
          module.status ===
          (['dice', 'oracle', 'tables'].includes(module.id)
            ? 'available'
            : 'planned'),
      ),
    ).toBe(true);
  });

  it('does not require a campaign for dice checks', () => {
    expect(getModuleById('dice')?.requiresCampaign).toBe(false);
  });

  it('requires campaign context for missions', () => {
    expect(getModuleById('missions')?.requiresCampaign).toBe(true);
  });
});
