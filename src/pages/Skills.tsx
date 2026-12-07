import { useMemo } from 'react';
import { getAllSkills } from '../api';
import { useAsync } from '../hooks/useAsync';
import { Empty, ErrorNotice, Loading } from '../components/States';
import { groupSkills } from '../lib/portfolio';
import { Skill, SkillProficiency } from '../types';

const LEVELS: SkillProficiency[] = ['beginner', 'intermediate', 'advanced'];

function Meter({ level }: { level: SkillProficiency }) {
  const filled = LEVELS.indexOf(level) + 1;
  return (
    <span className="bp-meter" aria-hidden="true">
      {LEVELS.map((l, i) => <i key={l} className={i < filled ? 'is-on' : ''} />)}
    </span>
  );
}

export default function Skills() {
  const { data, error, loading, retry } = useAsync(signal => getAllSkills(signal));
  const groups = useMemo(() => groupSkills(data ?? []), [data]);

  return (
    <div className="bp-page">
      <div className="bp-section">
        <header className="bp-page-head">
          <span className="bp-eyebrow">Stack</span>
          <h1>Skills &amp; tech stack</h1>
          <p>Security and automation first, then the tools I build products with. Ordered by proficiency.</p>
        </header>

        {loading && !data && <Loading label="Loading skills…" />}
        {error && <ErrorNotice error={error} what="skills" onRetry={retry} />}
        {data && groups.length === 0 && <Empty>No skills have been published yet.</Empty>}

        <div className="bp-skill-groups">
          {groups.map(g => (
            <section
              key={g.key}
              className={`bp-skill-group${g.key === 'security' ? ' bp-skill-group--primary' : ''}`}
              aria-labelledby={`skills-${g.key}`}
            >
              <h2 id={`skills-${g.key}`}>{g.label}</h2>
              {g.key === 'security' && (
                <p className="bp-skill-group__note">
                  SOC monitoring, detection and the scripting that automates it.
                </p>
              )}
              <ul>
                {g.skills.map((s: Skill) => (
                  <li key={s.id} className="bp-skill">
                    <span>{s.name}</span>
                    <span className="bp-skill__level">
                      {s.proficiency_display}
                      <Meter level={s.proficiency} />
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
