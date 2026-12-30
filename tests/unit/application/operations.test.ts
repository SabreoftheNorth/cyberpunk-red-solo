import { describe, expect, it, vi } from 'vitest';

import { createCommand, executeCommand } from '@application/commands/command';

import type { CommandHandler } from '@application/commands/command';

import { createQuery, executeQuery } from '@application/queries/query';

import type { QueryHandler } from '@application/queries/query';

import {
  applicationSuccess,
  applicationFailure,
  createApplicationError,
  ExecutionContextFactory,
} from '@application/shared/index';

import {
  FixedClock,
  SequentialIdGenerator,
} from '../../fixtures/application-dependencies';

function createContext() {
  return new ExecutionContextFactory({
    clock: new FixedClock(),
    ids: new SequentialIdGenerator(),
  }).create();
}

describe('Commands', () => {
  it('creates typed commands', () => {
    expect(
      createCommand('example.create', {
        name: 'Example',
      }),
    ).toEqual({
      type: 'example.create',
      payload: {
        name: 'Example',
      },
    });
  });

  it('executes command handlers', async () => {
    const command = createCommand('example.create', { name: 'Example' });

    const context = createContext();

    const handler: CommandHandler<typeof command, string> = {
      execute: vi.fn(async () => applicationSuccess('created')),
    };

    expect(await executeCommand(handler, command, context)).toEqual(
      applicationSuccess('created'),
    );

    expect(handler.execute).toHaveBeenCalledWith(command, context);
  });

  it('preserves command failures', async () => {
    const command = createCommand('example.create', {});

    const error = createApplicationError('CONFLICT', 'Already exists.');

    const handler: CommandHandler<typeof command, void> = {
      execute: async () => applicationFailure(error),
    };

    expect(await executeCommand(handler, command, createContext())).toEqual(
      applicationFailure(error),
    );
  });

  it('does not silently swallow unexpected exceptions', async () => {
    const command = createCommand('example.create', {});

    const handler: CommandHandler<typeof command, void> = {
      execute: async () => {
        throw new Error('Unexpected failure');
      },
    };

    await expect(
      executeCommand(handler, command, createContext()),
    ).rejects.toThrow('Unexpected failure');
  });
});

describe('Queries', () => {
  it('creates typed queries', () => {
    expect(
      createQuery('example.list', {
        limit: 10,
      }),
    ).toEqual({
      type: 'example.list',
      parameters: {
        limit: 10,
      },
    });
  });

  it('executes query handlers', async () => {
    const query = createQuery('example.list', {});

    const context = createContext();

    const handler: QueryHandler<typeof query, readonly string[]> = {
      execute: vi.fn(async () => applicationSuccess(['first', 'second'])),
    };

    expect(await executeQuery(handler, query, context)).toEqual(
      applicationSuccess(['first', 'second']),
    );

    expect(handler.execute).toHaveBeenCalledWith(query, context);
  });

  it('preserves query failures', async () => {
    const query = createQuery('example.get', {});

    const error = createApplicationError('NOT_FOUND', 'Record not found.');

    const handler: QueryHandler<typeof query, string> = {
      execute: async () => applicationFailure(error),
    };

    expect(await executeQuery(handler, query, createContext())).toEqual(
      applicationFailure(error),
    );
  });

  it('supports empty query results', async () => {
    const query = createQuery('example.list', {});

    const handler: QueryHandler<typeof query, readonly string[]> = {
      execute: async () => applicationSuccess([]),
    };

    expect(await executeQuery(handler, query, createContext())).toEqual(
      applicationSuccess([]),
    );
  });
});
