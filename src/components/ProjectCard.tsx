import { Link } from 'react-router-dom';
import { Project } from '../types';
import { formatMonthYear, projectTracks, TRACK_LABELS } from '../lib/portfolio';
import './ProjectCard.css';

interface Props {
  project: Project;
}

/**
 * The title is a real link stretched over the whole card (see pages.css), so the
 * card is reachable by keyboard and announced as a link. The external links sit
 * above it and keep working on their own.
 */
export default function ProjectCard({ project }: Props) {
  const catLabel = project.category_display || project.category;
  const tracks = projectTracks(project);

  return (
    <article className="bp-project-card">
      <div className="bp-project-card__meta">
        <span className={`bp-project-card__category bp-cat-${project.category}`}>{catLabel}</span>
        {tracks.map(t => (
          <span key={t} className={`bp-project-card__focus bp-track-${t}`}>{TRACK_LABELS[t]}</span>
        ))}
      </div>
      <h3 className="bp-project-card__title">
        <Link to={`/projects/${project.id}`}>{project.title}</Link>
      </h3>
      <p className="bp-project-card__desc">{project.description}</p>

      <ul className="bp-project-card__tags" aria-label="Tech stack">
        {project.tech_stack.slice(0, 5).map(t => (
          <li key={t} className="bp-chip">{t}</li>
        ))}
        {project.tech_stack.length > 5 && (
          <li className="bp-chip">+{project.tech_stack.length - 5}</li>
        )}
      </ul>

      <div className="bp-project-card__footer">
        {project.live_url && (
          <a href={project.live_url} target="_blank" rel="noreferrer noopener"
             className="bp-project-card__link">
            ↗ Live demo<span className="bp-visually-hidden"> of {project.title} (opens in a new tab)</span>
          </a>
        )}
        {project.github_url && (
          <a href={project.github_url} target="_blank" rel="noreferrer noopener"
             className="bp-project-card__link">
            ⌥ GitHub<span className="bp-visually-hidden"> for {project.title} (opens in a new tab)</span>
          </a>
        )}
        <span className="bp-project-card__date">{formatMonthYear(project.date_built)}</span>
      </div>
    </article>
  );
}
