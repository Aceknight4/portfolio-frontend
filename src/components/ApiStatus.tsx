import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { wakeApi } from '../api';
import type { ApiHealth } from '../lib/http';
import './States.css';

type Status = 'waking' | ApiHealth;

interface Ctx {
  status: Status;
  retry: () => void;
}

const ApiStatusContext = createContext<Ctx>({ status: 'ready', retry: () => undefined });

export const useApiStatus = (): Ctx => useContext(ApiStatusContext);

/**
 * Fires one health-check request as soon as the site loads, so the free API
 * instance starts waking while the visitor is still reading the page.
 */
export function ApiStatusProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('waking');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setStatus('waking');
    wakeApi(attempt > 0)
      .then(s => alive && setStatus(s))
      .catch(() => alive && setStatus('down'));
    return () => {
      alive = false;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt(a => a + 1), []);
  const value = useMemo(() => ({ status, retry }), [status, retry]);
  return <ApiStatusContext.Provider value={value}>{children}</ApiStatusContext.Provider>;
}

/** Slim notice under the navbar. Silent when the API is healthy or answers quickly. */
export function ApiStatusBanner() {
  const { status, retry } = useApiStatus();
  const [showWaking, setShowWaking] = useState(false);

  // A warm API answers in well under a second - don't flash a banner for that.
  useEffect(() => {
    if (status !== 'waking') {
      setShowWaking(false);
      return undefined;
    }
    const timer = window.setTimeout(() => setShowWaking(true), 1500);
    return () => window.clearTimeout(timer);
  }, [status]);

  if (status === 'waking' && showWaking) {
    return (
      <div className="bp-banner" role="status">
        <span className="bp-spinner" aria-hidden="true" />
        <span>
          Waking up the server — it runs on free hosting and can take up to a minute after
          being idle. Content will appear as soon as it's ready.
        </span>
      </div>
    );
  }

  if (status === 'degraded' || status === 'down') {
    return (
      <div className="bp-banner bp-banner--warn" role="alert">
        <span>
          {status === 'down'
            ? "Couldn't reach the server, so some content may be missing."
            : 'The server is up but having trouble loading data right now.'}
        </span>
        <button type="button" className="bp-banner__action" onClick={retry}>
          Try again
        </button>
      </div>
    );
  }

  return null;
}
