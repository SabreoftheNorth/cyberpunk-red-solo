// @vitest-environment jsdom

import { act, cleanup, renderHook, waitFor } from '@testing-library/react';

import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  applicationFailure,
  applicationSuccess,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

import { useApplicationStartup } from '@composition/startup/use-application-startup';

afterEach(cleanup);

function deferred<T>() {
  let resolve!: (value: T) => void;

  const promise = new Promise<T>((complete) => {
    resolve = complete;
  });

  return {
    promise,
    resolve,
  };
}

describe('Application startup', () => {
  it('starts in the loading state', () => {
    const pending = deferred<ApplicationResult<unknown>>();

    const initialize = () => pending.promise;

    const { result } = renderHook(() => useApplicationStartup(initialize));

    expect(result.current.state).toEqual({
      status: 'loading',
    });
  });

  it('becomes ready after initialization', async () => {
    const initialize = async () => applicationSuccess(undefined);

    const { result } = renderHook(() => useApplicationStartup(initialize));

    await waitFor(() => {
      expect(result.current.state).toEqual({
        status: 'ready',
      });
    });
  });

  it('preserves application error messages', async () => {
    const initialize = async () =>
      applicationFailure(
        createApplicationError('PERSISTENCE_ERROR', 'Database unavailable.'),
      );

    const { result } = renderHook(() => useApplicationStartup(initialize));

    await waitFor(() => {
      expect(result.current.state).toEqual({
        status: 'error',
        message: 'Database unavailable.',
      });
    });
  });

  it('handles unexpected exceptions', async () => {
    const initialize = async () => {
      throw new Error('Unexpected failure.');
    };

    const { result } = renderHook(() => useApplicationStartup(initialize));

    await waitFor(() => {
      expect(result.current.state).toEqual({
        status: 'error',
        message: 'Unexpected failure.',
      });
    });
  });

  it('handles non-Error exceptions', async () => {
    const initialize = async () => {
      throw 'Unknown failure';
    };

    const { result } = renderHook(() => useApplicationStartup(initialize));

    await waitFor(() => {
      expect(result.current.state).toEqual({
        status: 'error',
        message: 'Unexpected initialization failure.',
      });
    });
  });

  it('recovers after retrying initialization', async () => {
    const initialize = vi
      .fn<() => Promise<ApplicationResult<unknown>>>()
      .mockResolvedValueOnce(
        applicationFailure(
          createApplicationError('PERSISTENCE_ERROR', 'First attempt failed.'),
        ),
      )
      .mockResolvedValueOnce(applicationSuccess(undefined));

    const { result } = renderHook(() => useApplicationStartup(initialize));

    await waitFor(() => {
      expect(result.current.state.status).toBe('error');
    });

    act(() => {
      result.current.retry();
    });

    await waitFor(() => {
      expect(result.current.state.status).toBe('ready');
    });

    expect(initialize).toHaveBeenCalledTimes(2);
  });

  it('ignores obsolete initialization results', async () => {
    const first = deferred<ApplicationResult<unknown>>();

    const second = deferred<ApplicationResult<unknown>>();

    const initialize = vi
      .fn<() => Promise<ApplicationResult<unknown>>>()
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { result } = renderHook(() => useApplicationStartup(initialize));

    act(() => {
      result.current.retry();
    });

    await act(async () => {
      second.resolve(applicationSuccess(undefined));
    });

    expect(result.current.state.status).toBe('ready');

    await act(async () => {
      first.resolve(
        applicationFailure(
          createApplicationError('PERSISTENCE_ERROR', 'Obsolete failure.'),
        ),
      );
    });

    expect(result.current.state.status).toBe('ready');
  });

  it('ignores completion after unmounting', async () => {
    const pending = deferred<ApplicationResult<unknown>>();

    const initialize = () => pending.promise;

    const { unmount } = renderHook(() => useApplicationStartup(initialize));

    unmount();

    await act(async () => {
      pending.resolve(applicationSuccess(undefined));
    });
  });
});
