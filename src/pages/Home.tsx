import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getAllExperience, getAllProjects, getAllSkills, getProfile } from '../api';
import { useAsync } from '../hooks/useAsync';
import { RESUME_URL } from '../lib/config';
import { computeStats, pickFeatured } from '../lib/portfolio';
import ProjectCard from '../components/ProjectCard';
import TiltPortrait from '../components/TiltPortrait';
import { ErrorNotice, Loading } from '../components/States';
import './Home.css';
import './Sides.css';

export default function Home() {
  // Profile and projects load independently; a failure in one never blanks the other.
  const { data: profile } = useAsync(signal => getProfile(signal));
  const projectsState = useAsync(signal => getAllProjects(signal));
  const skillsState = useAsync(signal => getAllSkills(signal));
  const experienceState = useAsync(signal => getAllExperience(signal));
  const stats = useMemo(
    () => computeStats(projectsState.data ?? [], skillsState.data ?? [], experienceState.data ?? []),
    [projectsState.data, skillsState.data, experienceState.data],
  );
  const resumeUrl = RESUME_URL.security;
  const featured = useMemo(() => pickFeatured(projectsState.data ?? []), [projectsState.data]);

  const whyItems = [
    {
      title: 'Security automation',
      desc: 'I turn repetitive SOC work — log triage, detection rules, alert enrichment — into scripts and pipelines that run on their own.',
    },
    {
      title: 'Security-first thinking',
      desc: 'Every application I build benefits from a cybersecurity background. I think about auth, permissions, and data protection by default.',
    },
    {
      title: 'Full-stack delivery',
      desc: 'From Django REST API to React TypeScript frontend — I deliver complete, working products, not just pieces.',
    },
    {
      title: 'Task automation',
      desc: 'Repeated reports, spreadsheets and reminders turned into scheduled scripts that tell you when something fails.',
    },
    {
      title: 'Plain communication',
      desc: 'Written updates, documented work and a readable git history, so you always know where things stand.',
    },
    {
      title: 'Results focused',
      desc: 'I start every project by understanding your goal, not the technology. The tech serves the outcome.',
    },
  ];

  return (
    <div className="bp-page">
      {/* — HERO — */}
      <section className="bp-hero bp-hero--portrait">
        <div className="bp-hero__inner">
          <div className="bp-hero__text">
          {profile?.available_for_work && (
            <div className="bp-hero__badge">
              <span className="bp-hero__dot" />
              Available for internships and entry-level roles
            </div>
          )}
          <h1 className="bp-hero__title">
            {profile?.name || 'Seppo Anel Graph Mbake'}
            <br />
            <span className="bp-hero__role">Junior SOC Analyst &amp; Security Automation</span>
          </h1>
          <p className="bp-hero__sub">{profile?.headline}</p>
          <p className="bp-hero__location">{profile?.location || 'Buea, Cameroon'} · Open to internships, entry-level &amp; remote roles · Relocation welcome</p>
          {profile?.bio && <p className="bp-hero__bio">{profile.bio}</p>}
          <div className="bp-hero__actions">
            <Link to="/security" className="bp-btn bp-btn--primary">Security work</Link>
            <Link to="/build" className="bp-btn bp-btn--secondary">Build &amp; Automate</Link>
            <Link to="/contact" className="bp-btn bp-btn--secondary">Contact</Link>
            {resumeUrl && (
              <a href={resumeUrl} target="_blank" rel="noreferrer noopener" className="bp-btn bp-btn--secondary">
                Résumé (PDF) ↗
              </a>
            )}
            {profile?.github_url && (
              <a href={profile.github_url} target="_blank" rel="noreferrer" className="bp-btn bp-btn--secondary">
                GitHub ↗
              </a>
            )}
          </div>
          </div>
          <TiltPortrait
            name={profile?.name || 'Seppo Anel Graph Mbake'}
            role="Junior SOC Analyst"
            location={profile?.location || 'Buea, Cameroon'}
            available={Boolean(profile?.available_for_work)}
          />
        </div>
        <svg className="bp-hero__blueprint" viewBox="0 0 400 400" aria-hidden="true">
          <g stroke="#0B5D6B" strokeWidth={1} fill="none">
            <circle cx="300" cy="90" r="4" />
            <circle cx="340" cy="180" r="4" />
            <circle cx="260" cy="220" r="4" />
            <circle cx="330" cy="290" r="4" />
            <line x1="300" y1="90" x2="340" y2="180" />
            <line x1="340" y1="180" x2="260" y2="220" />
            <line x1="260" y1="220" x2="330" y2="290" />
            <rect x="240" y="60" width="140" height="260" strokeDasharray="2 4" />
          </g>
        </svg>
      </section>

      {/* — TWO WAYS TO WORK TOGETHER — */}
      <section className="bp-doors" aria-labelledby="doors-heading">
        <div className="bp-doors__head">
          <h2 id="doors-heading">What brings you here?</h2>
          <p>The same person, two kinds of work. Pick the one that fits.</p>
        </div>
        <div className="bp-doors__grid">
          <Link to="/security" className="bp-door">
            <span className="bp-door__for">Hiring</span>
            <h3>Security</h3>
            <p>
              Junior SOC analyst: alert triage, detections, a honeypot lab and the Python tools around them.
            </p>
            <span className="bp-door__go">See security work →</span>
          </Link>
          <Link to="/build" className="bp-door">
            <span className="bp-door__for">Clients</span>
            <h3>Build &amp; Automate</h3>
            <p>
              Back ends, dashboards and task automation for small businesses and individuals, built to be safe.
            </p>
            <span className="bp-door__go">See what I build →</span>
          </Link>
        </div>
      </section>

      {/* — FEATURED PROJECTS — */}
      <section className="bp-projects-section" aria-labelledby="featured-heading">
        <div className="bp-projects-section__head">
          <h2 id="featured-heading">Featured projects</h2>
          <p>Security and automation work first — select a card to see more</p>
        </div>
        {projectsState.loading && !projectsState.data && <Loading label="Loading projects…" cards={3} />}
        {projectsState.error && (
          <ErrorNotice error={projectsState.error} what="projects" onRetry={projectsState.retry} />
        )}
        {featured.length > 0 && <div className="bp-card-grid">{featured.map(p => <ProjectCard key={p.id} project={p} />)}</div>}
        <div className="bp-projects-section__cta">
          <Link to="/projects" className="bp-btn bp-btn--secondary">See all projects →</Link>
        </div>
      </section>

      {/* — WHY WORK WITH ME — */}
      <section className="bp-why-section">
        <h2>Why work with me</h2>
        <div className="bp-why-grid">
          {whyItems.map((item, i) => (
            <div className="bp-why-card" key={item.title}>
              <div className="bp-why-card__index">{String(i + 1).padStart(2, '0')}</div>
              <div className="bp-why-card__title">{item.title}</div>
              <div className="bp-why-card__desc">{item.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* — STATS — */}
      {stats.length > 0 && (
      <section className="bp-stats-section" aria-label="Highlights">
        <div className="bp-stats-grid">
          {stats.map(s => (
            <div key={s.label}>
              <div className="bp-stats-num">{s.num}</div>
              <div className="bp-stats-label">{s.label}</div>
            </div>
          ))}
        </div>
      </section>
      )}
    </div>
  );
}