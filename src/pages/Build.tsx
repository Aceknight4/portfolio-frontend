import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getAllProjects, getProfile } from '../api';
import { useAsync } from '../hooks/useAsync';
import { RESUME_URL } from '../lib/config';
import { pickForSide } from '../lib/portfolio';
import { PROCESS, SERVICES } from '../lib/services';
import ProjectCard from '../components/ProjectCard';
import { ErrorNotice, Loading } from '../components/States';
import './Sides.css';

export default function Build() {
  const { data: profile } = useAsync(signal => getProfile(signal));
  const projectsState = useAsync(signal => getAllProjects(signal));
  const projects = useMemo(() => pickForSide(projectsState.data ?? [], 'build'), [projectsState.data]);
  const resume = RESUME_URL.build;

  return (
    <div className="bp-page">
      <section className="bp-side-hero">
        <div className="bp-side-hero__inner">
          <span className="bp-eyebrow">For clients</span>
          <h1>Build &amp; Automate</h1>
          <p className="bp-side-hero__lead">
            I build back ends and automations for small businesses and individuals: the repeated tasks,
            reports and systems that eat your week. I come from a security background, so what I build is
            designed to be safe from the start.
          </p>
          <div className="bp-side-hero__actions">
            <Link to="/contact?topic=project" className="bp-btn bp-btn--primary">Describe your problem</Link>
            <a href="#services" className="bp-btn bp-btn--secondary">What I offer</a>
            {resume && (
              <a href={resume} target="_blank" rel="noreferrer noopener" className="bp-btn bp-btn--secondary">
                Developer CV (PDF) ↗
              </a>
            )}
          </div>
          <p className="bp-side-switch">
            {profile?.location || 'Buea, Cameroon'}. Remote work worldwide, in person around Buea and Douala.
            Hiring for a security role instead? <Link className="bp-link" to="/security">See the Security side</Link>.
          </p>
        </div>
      </section>

      <section className="bp-block" id="services" aria-labelledby="services-h">
        <h2 id="services-h">What I offer</h2>
        <p className="bp-block__intro">
          Each job is scoped and quoted in writing after a short call, so you know the price before I start.
        </p>
        <div className="bp-service-grid">
          {SERVICES.map(s => (
            <article className="bp-service" key={s.title}>
              <h3>{s.title}</h3>
              <p className="bp-service__who">{s.who}</p>
              <p>{s.summary}</p>
              <ul className="bp-checklist">{s.examples.map(e => <li key={e}>{e}</li>)}</ul>
            </article>
          ))}
        </div>
      </section>

      <section className="bp-block" aria-labelledby="process-h">
        <h2 id="process-h">How we would work</h2>
        <ol className="bp-steps">
          {PROCESS.map(p => (
            <li key={p.title}><strong>{p.title}</strong><span>{p.text}</span></li>
          ))}
        </ol>
      </section>

      <section className="bp-block" aria-labelledby="build-projects">
        <h2 id="build-projects">Things I have built</h2>
        <p className="bp-block__intro">Working systems with source code you can read.</p>
        {projectsState.loading && !projectsState.data && <Loading label="Loading projects…" cards={3} />}
        {projectsState.error && (
          <ErrorNotice error={projectsState.error} what="projects" onRetry={projectsState.retry} />
        )}
        {projects.length > 0 && (
          <div className="bp-card-grid">{projects.map(p => <ProjectCard key={p.id} project={p} />)}</div>
        )}
        <p className="bp-more">
          <Link className="bp-link" to="/projects?track=build">All build &amp; automation projects →</Link>
        </p>
      </section>

      <div className="bp-cta-band">
        <div>
          <h2>Have a task you repeat every week?</h2>
          <p>Tell me what it is. I will say whether it is worth automating and what it would take.</p>
        </div>
        <Link to="/contact?topic=project" className="bp-btn bp-btn--accent">Start a conversation</Link>
      </div>
      <div className="bp-cta-wrap" />
    </div>
  );
}
