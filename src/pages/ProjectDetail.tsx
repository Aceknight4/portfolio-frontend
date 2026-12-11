import { Link, useParams } from 'react-router-dom';
import { getProject } from '../api';
import { useAsync } from '../hooks/useAsync';
import { ErrorNotice, Loading } from '../components/States';
import { formatMonthYear, projectTracks, TRACK_LABELS } from '../lib/portfolio';

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const numericId = Number(id);
  const { data: project, error, loading, retry } = useAsync(signal => getProject(numericId, signal));

  return (
    <div className="bp-page">
      <div className="bp-section bp-section--narrow bp-detail">
        <Link to="/projects" className="bp-link bp-detail__back">← Back to projects</Link>

        {loading && !project && <Loading label="Loading project…" />}
        {error && <ErrorNotice error={error} what="this project" onRetry={retry} />}

        {project && (
          <article>
            <p className="bp-project-card__meta">
              <span className={`bp-project-card__category bp-cat-${project.category}`}>
                {project.category_display || project.category}
              </span>
              {projectTracks(project).map(t => (
                <span key={t} className={`bp-project-card__focus bp-track-${t}`}>{TRACK_LABELS[t]}</span>
              ))}
            </p>
            <h1>{project.title}</h1>
            <p className="bp-detail__meta">Built {formatMonthYear(project.date_built, 'long')}</p>
            <p className="bp-detail__body">{project.description}</p>

            <h2>Tech stack</h2>
            <ul className="bp-detail__tags">
              {project.tech_stack.map(t => <li key={t} className="bp-chip">{t}</li>)}
            </ul>

            <div className="bp-detail__actions">
              {project.live_url && (
                <a href={project.live_url} target="_blank" rel="noreferrer noopener"
                   className="bp-btn bp-btn--accent">↗ Live demo</a>
              )}
              {project.github_url && (
                <a href={project.github_url} target="_blank" rel="noreferrer noopener"
                   className="bp-btn bp-btn--secondary">⌥ View code</a>
              )}
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
