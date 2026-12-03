import { useCallback, useEffect, useState } from 'react';
import { extractErrorMessage } from './api';
import {
  deleteSavedComparisonById,
  getSavedComparison,
  postSavedComparison,
  putSavedComparisonById,
} from './api/generated/sdk.gen';

export interface SavedComparison {
  id: number;
  name: string;
  models: string[];
}

export type SavedComparisonsState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; comparisons: SavedComparison[] };

const FAILURE = 'The request failed. Try again.';

/** Resolves to null on success, or to the message to show. */
async function send<T>(
  request: Promise<{ data?: T; error?: unknown }>,
  onSuccess: (data: T) => void,
): Promise<string | null> {
  try {
    const { data, error } = await request;
    if (error !== undefined) {
      return extractErrorMessage(error) ?? FAILURE;
    }
    // The generated client only leaves `data` undefined when `error` is set.
    onSuccess(data as T);
    return null;
  } catch {
    return FAILURE;
  }
}

export function useSavedComparisons() {
  const [state, setState] = useState<SavedComparisonsState>({
    status: 'loading',
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getSavedComparison({ signal: controller.signal }).then(
      ({ data }) =>
        setState(
          data === undefined
            ? { status: 'error' }
            : { status: 'success', comparisons: data },
        ),
      () => {
        if (!controller.signal.aborted) {
          setState({ status: 'error' });
        }
      },
    );
    return () => controller.abort();
  }, [attempt]);

  const reload = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  const change = (update: (list: SavedComparison[]) => SavedComparison[]) =>
    setState((current) =>
      current.status === 'success'
        ? { status: 'success', comparisons: update(current.comparisons) }
        : current,
    );

  return {
    state,
    reload,
    create: (name: string, models: string[]) =>
      send(postSavedComparison({ body: { name, models } }), (created) =>
        change((list) => [...list, created]),
      ),
    rename: (comparison: SavedComparison, name: string) =>
      send(
        putSavedComparisonById({
          path: { id: comparison.id },
          body: { name, models: comparison.models },
        }),
        (renamed) =>
          change((list) =>
            list.map((c) => (c.id === renamed.id ? renamed : c)),
          ),
      ),
    remove: (id: number) =>
      send(deleteSavedComparisonById({ path: { id } }), () =>
        change((list) => list.filter((c) => c.id !== id)),
      ),
  };
}
