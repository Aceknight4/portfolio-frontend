import { useCallback, useEffect, useRef, useState } from 'react';
import { isAbortError } from '../lib/http';

export interface AsyncState<T> {
  data: T | null;
  error: Error | null;
  loading: boolean;
  /** Run the loader again (e.g. from a "Try again" button). */
  retry: () => void;
}

/**
 * Runs `loader` on mount (and on retry), cancelling it on unmount.
 *
 * Errors are returned, never swallowed: the page decides how to show them, so
 * "the request failed" can never be confused with "there is no data".
 */
export function useAsync<T>(loader: (signal: AbortSignal) => Promise<T>): AsyncState<T> {
  const [state, setState] = useState<{ data: T | null; error: Error | null; loading: boolean }>({
    data: null,
    error: null,
    loading: true,
  });
  const [attempt, setAttempt] = useState(0);

  // Always call the latest loader without re-running the effect on every render.
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  useEffect(() => {
    const controller = new AbortController();
    setState(s => ({ data: s.data, error: null, loading: true }));

    loaderRef
      .current(controller.signal)
      .then(data => {
        if (!controller.signal.aborted) setState({ data, error: null, loading: false });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isAbortError(err)) return;
        setState({
          data: null,
          error: err instanceof Error ? err : new Error('Something went wrong.'),
          loading: false,
        });
      });

    return () => controller.abort();
  }, [attempt]);

  const retry = useCallback(() => setAttempt(a => a + 1), []);
  return { ...state, retry };
}
