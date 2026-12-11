import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getAllProjects, getAllSkills, getProfile } from '../api';
import { useAsync } from '../hooks/useAsync';
import { RESUME_URL } from '../lib/config';
import { isSecurityWork, pickForSide } from '../lib/portfolio';
import ProjectCard from '../components/ProjectCard';
import { ErrorNotice, Loading } from '../components/States';
import './Sides.css';

// What the work in this portfolio actually shows. Only list things you can point to a project for.
const CAN_DO = [
  'Read Suricata and Wazuh alerts and separate real activity from noise',
  'Write custom Wazuh detection rules and map what I see to MITRE ATT&CK',
  'Run a honeypot, capture attacker behaviour and analyse it',
  'Write up an investigation: timeline, evidence, verdict, action taken',
  'Automate repetitive triage steps in Python',
];

const BUILDING = [
  'A second SIEM (Splunk or Microsoft Sentinel) with detections I have written',
  'Windows event logs, phishing analysis and endpoint alerts',
  'CompTIA Security+ and the TryHackMe SOC Level 1 path (in progress)',
];

export default function Security() {
  const { data: profile } = useAsync(signal => getProfile(signal));
  const projectsState = useAsync(signal => getAllProjects(signal));
  const skillsState = useAsync(signal => getAllSkills(signal));

  const projects = useMemo(() => pickForSide(projectsState.data ?? [], 'security'), [projectsState.data]);
  const tools = useMemo(
    () => (skillsState.data ?? []).filter(isSecurityWork).map(s => s.name),
    [skillsState.data],
  );
  const resume = RESUME_URL.security;

  return (
    <div className="bp-page">
      <section className="bp-side-hero">
        <div className="bp-side-hero__inner">
          <span className="bp-eyebrow">For recruiters and hiring managers</span>
          <h1>Junior SOC Analyst</h1>
          <p className="bp-side-hero__lead">
            I triage alerts, build detections and automate the repetitive parts of security operations.
            I am looking for an internship or entry-level role, remote or on-site, and I am open to relocation.
          </p>
          <div className="bp-side-hero__actions">
            <Link to="/contact?topic=role" className="bp-btn bp-btn--primary">Contact me about a role</Link>
            {resume && (
              <a href={resume} target="_blank" rel="noreferrer noopener" className="bp-btn bp-btn--secondary">
                Résumé (PDF) ↗
              </a>
            )}
            {profile?.github_url && (
              <a href={profile.github_url} target="_blank" rel="noreferrer noopener" className="bp-btn bp-btn--secondary">
                GitHub ↗
              </a>
            )}
          </div>
          <p className="bp-side-switch">
            Looking for someone to build or automate something? <Link className="bp-link" to="/build">See Build &amp; Automate</Link>.
          </p>
        </div>
      </section>

      <section className="bp-block" aria-labelledby="can-do">
        <div className="bp-two-col">
          <div className="bp-panel">
            <h3 id="can-do">What I can do from day one</h3>
            <ul className="bp-checklist">{CAN_DO.map(t => <li key={t}>{t}</li>)}</ul>
          </div>
          <div className="bp-panel bp-panel--soft">
            <h3>What I am building next</h3>
            <ul className="bp-checklist bp-checklist--open">{BUILDING.map(t => <li key={t}>{t}</li>)}</ul>
          </div>
        </div>
      </section>

      <section className="bp-block" aria-labelledby="sec-projects">
        <h2 id="sec-projects">Security projects</h2>
        <p className="bp-block__intro">
          Labs and tools I built and documented. Each links to its source.
        </p>
        {projectsState.loading && !projectsState.data && <Loading label="Loading projects…" cards={3} />}
        {projectsState.error && (
          <ErrorNotice error={projectsState.error} what="projects" onRetry={projectsState.retry} />
        )}
        {projects.length > 0 && (
          <div className="bp-card-grid">{projects.map(p => <ProjectCard key={p.id} project={p} />)}</div>
        )}
        <p className="bp-more">
          <Link className="bp-link" to="/projects?track=security">All security projects →</Link>
        </p>
      </section>

      {tools.length > 0 && (
        <section className="bp-block" aria-labelledby="sec-tools">
          <h2 id="sec-tools">Tools and techniques</h2>
          <ul className="bp-tool-chips">{tools.map(t => <li key={t} className="bp-chip">{t}</li>)}</ul>
        </section>
      )}

      <section className="bp-block" aria-labelledby="sec-bg">
        <h2 id="sec-bg">Background</h2>
        <div className="bp-two-col">
          <div className="bp-panel">
            <h3>Education</h3>
            <p>B.Tech, Network &amp; Security, Catholic University Institute of Buea (2022 – 2025).</p>
          </div>
          <div className="bp-panel">
            <h3>Certification</h3>
            <p>ISO/IEC 27001 Lead Auditor. See <Link className="bp-link" to="/experience">experience</Link> for internships.</p>
          </div>
        </div>
      </section>

      <div className="bp-cta-band">
        <div>
          <h2>Hiring for a Tier 1 or junior security role?</h2>
          <p>Send me a message. I reply within a day.</p>
        </div>
        <Link to="/contact?topic=role" className="bp-btn bp-btn--accent">Get in touch</Link>
      </div>
      <div className="bp-cta-wrap" />
    </div>
  );
}
