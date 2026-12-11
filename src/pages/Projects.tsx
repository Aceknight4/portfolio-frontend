import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getAllProjects } from '../api';
import { useAsync } from '../hooks/useAsync';
import ProjectCard from '../components/ProjectCard';
import { Empty, ErrorNotice, Loading } from '../components/States';
import {
  CATEGORY_FILTERS, CategoryFilter, SIDE_LABELS, SIDES, Side, countByCategory, countBySide,
  filterBySide, filterProjects, isCategoryFilter, isSide, sortProjects,
} from '../lib/portfolio';

export default function Projects() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('category');
  const filter: CategoryFilter = isCategoryFilter(requested) ? requested : 'all';
  const requestedSide = params.get('track');
  const side: Side | 'all' = isSide(requestedSide) ? requestedSide : 'all';

  // One request for everything; filtering is instant and works without a round-trip.
  const { data, error, loading, retry } = useAsync(signal => getAllProjects(signal));

  const projects = useMemo(() => sortProjects(data ?? []), [data]);
  const sideCounts = useMemo(() => countBySide(projects), [projects]);
  // Category counts follow the chosen side, so the numbers on the pills match what is shown.
  const inSideProjects = useMemo(() => filterBySide(projects, side), [projects, side]);
  const counts = useMemo(() => countByCategory(inSideProjects), [inSideProjects]);
  const visible = useMemo(() => filterProjects(inSideProjects, filter), [inSideProjects, filter]);

  const chooseSide = (value: Side | 'all') => {
    const next = new URLSearchParams(params);
    if (value === 'all') next.delete('track');
    else next.set('track', value);
    setParams(next, { replace: true });
  };

  const choose = (value: CategoryFilter) => {
    const next = new URLSearchParams(params);
    if (value === 'all') next.delete('category');
    else next.set('category', value);
    setParams(next, { replace: true });
  };

  return (
    <div className="bp-page">
      <div className="bp-section">
        <header className="bp-page-head">
          <span className="bp-eyebrow">Work</span>
          <h1>Projects</h1>
          <p>Security work, web applications and automation I've built. Choose a side, then narrow by type.</p>
        </header>

        <div className="bp-filters" role="group" aria-label="Show projects for">
          {(['all', ...SIDES] as const).map(value => (
            <button
              key={value}
              type="button"
              className="bp-filter"
              aria-pressed={side === value}
              onClick={() => chooseSide(value)}
            >
              {value === 'all' ? 'Everything' : SIDE_LABELS[value]}
              {data && <span className="bp-filter__count" aria-hidden="true">{sideCounts[value]}</span>}
            </button>
          ))}
        </div>

        <div className="bp-filters" role="group" aria-label="Filter projects by category">
          {CATEGORY_FILTERS.map(f => (
            <button
              key={f.value}
              type="button"
              className="bp-filter"
              aria-pressed={filter === f.value}
              onClick={() => choose(f.value)}
            >
              {f.label}
              {data && <span className="bp-filter__count" aria-hidden="true">{counts[f.value]}</span>}
            </button>
          ))}
        </div>

        {loading && !data && <Loading label="Loading projects…" cards={6} />}
        {error && <ErrorNotice error={error} what="projects" onRetry={retry} />}

        {data && (
          <>
            <p className="bp-visually-hidden" role="status" aria-live="polite">
              Showing {visible.length} of {projects.length} projects
            </p>
            {visible.length === 0 ? (
              <Empty>
                {projects.length === 0
                  ? 'No projects have been published yet.'
                  : 'No projects match these filters.'}
              </Empty>
            ) : (
              <div className="bp-card-grid">
                {visible.map(p => <ProjectCard key={p.id} project={p} />)}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
