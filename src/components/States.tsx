import { ApiError } from '../lib/http';
import './States.css';

/** Placeholder cards while a list loads. Announced once to screen readers. */
export function Loading({ label, cards = 0 }: { label: string; cards?: number }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <p className="bp-state bp-state--loading">
        <span className="bp-spinner" aria-hidden="true" />
        {label}
      </p>
      {cards > 0 && (
        <div className="bp-skeleton-grid" aria-hidden="true">
          {Array.from({ length: cards }, (_, i) => (
            <div className="bp-skeleton" key={i} />
          ))}
        </div>
      )}
    </div>
  );
}

function describe(error: Error, what: string): string {
  if (error instanceof ApiError) {
    if (error.kind === 'timeout') {
      return `The server is taking too long to respond while loading ${what}. It may still be waking up.`;
    }
    if (error.kind === 'network') {
      return `Couldn't reach the server while loading ${what}. Check your connection and try again.`;
    }
    if (error.kind === 'http' && error.status === 404) {
      return `${what.charAt(0).toUpperCase()}${what.slice(1)} could not be found.`;
    }
  }
  return `Something went wrong while loading ${what}.`;
}

/** A failed request. Deliberately different from <Empty/>: failure is not "no data". */
export function ErrorNotice({
  error,
  what,
  onRetry,
}: {
  error: Error;
  what: string;
  onRetry?: () => void;
}) {
  return (
    <div className="bp-state bp-state--error" role="alert">
      <p>{describe(error, what)}</p>
      {onRetry && (
        <button type="button" className="bp-btn bp-btn--secondary" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

/** The request succeeded and there is genuinely nothing to show. */
export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="bp-state bp-state--empty">{children}</p>;
}
