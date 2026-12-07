import { getAllExperience } from '../api';
import { useAsync } from '../hooks/useAsync';
import { Empty, ErrorNotice, Loading } from '../components/States';
import { formatRange } from '../lib/portfolio';

export default function ExperiencePage() {
  const { data, error, loading, retry } = useAsync(signal => getAllExperience(signal));

  return (
    <div className="bp-page">
      <div className="bp-section bp-section--narrow">
        <header className="bp-page-head">
          <span className="bp-eyebrow">Career</span>
          <h1>Work experience</h1>
          <p>My professional background and career history.</p>
        </header>

        {loading && !data && <Loading label="Loading experience…" />}
        {error && <ErrorNotice error={error} what="experience" onRetry={retry} />}
        {data && data.length === 0 && <Empty>No experience has been published yet.</Empty>}

        {data && data.length > 0 && (
          <ol className="bp-timeline">
            {data.map(exp => (
              <li key={exp.id} className={`bp-timeline__item${exp.is_current ? ' bp-timeline__item--current' : ''}`}>
                <p className="bp-timeline__dates">
                  {formatRange(exp.start_date, exp.end_date, exp.is_current)}
                  {exp.is_current && <span className="bp-chip">Current</span>}
                </p>
                <h2 className="bp-timeline__role">{exp.role}</h2>
                <p className="bp-timeline__company">{exp.company}</p>
                <p className="bp-timeline__desc">{exp.description}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
