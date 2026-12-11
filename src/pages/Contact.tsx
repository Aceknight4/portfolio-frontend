import { FormEvent, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getProfile, sendContact } from '../api';
import { ApiError } from '../lib/http';
import { useAsync } from '../hooks/useAsync';

const MIN_MESSAGE = 10; // mirrors the API's validation

type Status = 'idle' | 'sending' | 'sent' | 'error';

// ?topic=role (from the Security page) or ?topic=project (from Build & Automate)
const TOPICS = {
  role: {
    intro: 'Hiring for a junior SOC analyst or security role? Tell me about the team and the role.',
    label: 'About the role',
    placeholder: 'Company, role, location or remote, and the next step you have in mind.',
  },
  project: {
    intro: 'Have something to build or automate? Describe the task and I will tell you what it would take.',
    label: 'Describe the task or project',
    placeholder: 'What do you do by hand today, how often, and what would "done" look like?',
  },
} as const;

export default function Contact() {
  // Contact details are a nicety: if the profile can't load the form still works.
  const { data: profile } = useAsync(signal => getProfile(signal));
  const [params] = useSearchParams();
  const requestedTopic = params.get('topic');
  const topic = requestedTopic === 'role' || requestedTopic === 'project' ? TOPICS[requestedTopic] : null;
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState<Status>('idle');
  const [errorText, setErrorText] = useState('');
  const [touched, setTouched] = useState(false);

  const change = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const messageTooShort = form.message.trim().length < MIN_MESSAGE;
  const showMessageError = touched && messageTooShort;
  const mailto = profile?.email ? `mailto:${profile.email}` : '';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (messageTooShort) return;
    setStatus('sending');
    try {
      await sendContact({ name: form.name.trim(), email: form.email.trim(), message: form.message.trim() });
      setStatus('sent');
      setForm({ name: '', email: '', message: '' });
      setTouched(false);
    } catch (err) {
      setErrorText(
        err instanceof ApiError && err.kind === 'http' && err.status && err.status < 500 && err.message
          ? err.message
          : 'The message could not be sent right now.',
      );
      setStatus('error');
    }
  };

  return (
    <div className="bp-page">
      <div className="bp-section">
        <header className="bp-page-head">
          <span className="bp-eyebrow">Contact</span>
          <h1>Get in touch</h1>
          <p>{topic ? topic.intro : "Have a project or a role in mind? Let's talk."}</p>
        </header>

        <div className="bp-contact-grid">
          <div className="bp-contact-info">
            <h2>Let's work together</h2>
            <p>
              I'm looking for internships and entry-level roles in SOC analysis and security automation,
              remote or on-site (Douala, Buea), and I'm open to relocation. I also take on back-end and
              task-automation projects for businesses and individuals. I usually reply within 24 hours.
            </p>

            <dl className="bp-contact-list">
              {profile?.email && (
                <div><dt>Email</dt><dd><a className="bp-link" href={mailto}>{profile.email}</a></dd></div>
              )}
              {profile?.github_url && (
                <div><dt>GitHub</dt><dd>
                  <a className="bp-link" href={profile.github_url} target="_blank" rel="noreferrer noopener">
                    {profile.github_url.replace(/^https?:\/\//, '')}
                  </a></dd></div>
              )}
              {profile?.linkedin_url && (
                <div><dt>LinkedIn</dt><dd>
                  <a className="bp-link" href={profile.linkedin_url} target="_blank" rel="noreferrer noopener">
                    {profile.linkedin_url.replace(/^https?:\/\/(www\.)?/, '')}
                  </a></dd></div>
              )}
              {profile?.location && <div><dt>Location</dt><dd>{profile.location}</dd></div>}
            </dl>

            {profile?.available_for_work && (
              <div className="bp-availability">
                <strong>Currently available</strong>
                Open to internships, entry-level and remote roles, and relocation.
              </div>
            )}
          </div>

          <form className="bp-form" onSubmit={submit} noValidate>
            <div className="bp-field">
              <label htmlFor="c-name">Your name</label>
              <input id="c-name" name="name" autoComplete="name" required
                     value={form.name} onChange={change} />
            </div>
            <div className="bp-field">
              <label htmlFor="c-email">Email address</label>
              <input id="c-email" name="email" type="email" autoComplete="email" required
                     value={form.email} onChange={change} />
            </div>
            <div className="bp-field">
              <label htmlFor="c-message">{topic ? topic.label : 'Tell me about your project'}</label>
              <textarea id="c-message" name="message" rows={6} required
                        value={form.message} onChange={change}
                        onBlur={() => form.message && setTouched(true)}
                        aria-invalid={showMessageError}
                        placeholder={topic?.placeholder}
                        aria-describedby="c-message-help" />
              <p id="c-message-help" className={showMessageError ? 'bp-field__error' : 'bp-field__hint'}>
                {showMessageError
                  ? `Please write at least ${MIN_MESSAGE} characters.`
                  : `At least ${MIN_MESSAGE} characters.`}
              </p>
            </div>

            <div role="status" aria-live="polite">
              {status === 'sent' && (
                <p className="bp-form__status bp-form__status--ok">
                  Message sent. I'll be in touch within 24 hours.
                </p>
              )}
            </div>
            <div role="alert">
              {status === 'error' && (
                <p className="bp-form__status bp-form__status--error">
                  {errorText}{' '}
                  {mailto && <>You can email me directly at <a className="bp-link" href={mailto}>{profile?.email}</a>.</>}
                </p>
              )}
            </div>

            <button type="submit" className="bp-btn bp-btn--accent" disabled={status === 'sending'}>
              {status === 'sending' ? 'Sending…' : 'Send message →'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
