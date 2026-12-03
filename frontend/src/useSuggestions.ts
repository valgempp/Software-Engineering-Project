import { useCallback, useEffect, useState } from 'react';
import { extractErrorMessage } from './api';
import {
  createModelSuggestion,
  deleteModelSuggestion,
  listModelSuggestions,
} from './api/generated/sdk.gen';
import type { Suggestion } from './api/generated/types.gen';

export type SuggestionsState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; suggestions: Suggestion[] };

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
    onSuccess(data as T);
    return null;
  } catch {
    return FAILURE;
  }
}

export function useSuggestions() {
  const [state, setState] = useState<SuggestionsState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    listModelSuggestions({ signal: controller.signal }).then(
      ({ data }) =>
        setState(
          data === undefined
            ? { status: 'error' }
            : { status: 'success', suggestions: data },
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

  const change = (update: (list: Suggestion[]) => Suggestion[]) =>
    setState((current) =>
      current.status === 'success'
        ? { status: 'success', suggestions: update(current.suggestions) }
        : current,
    );

  return {
    state,
    reload,
    create: (name: string, provider: string) =>
      send(createModelSuggestion({ body: { name, provider } }), (created) =>
        change((list) => [...list, created]),
      ),
    remove: (id: number) =>
      send(deleteModelSuggestion({ path: { id } }), () =>
        change((list) => list.filter((s) => s.id !== id)),
      ),
  };
}
