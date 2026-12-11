import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import TiltPortrait from '../components/TiltPortrait';
import BasketballCourt from '../components/BasketballCourt';
import ThemeToggle from '../components/Themetoggle';
import {
  EMAIL,
  LINKS,
  LINK_GROUP_TITLES,
  isInternal,
  linksIn,
  type LinkGroup,
  type LinkItem,
} from '../lib/links';
import './Links.css';

const GROUPS: LinkGroup[] = ['main', 'sides', 'elsewhere'];

function Row({ item }: { item: LinkItem }) {
  const body = (
    <>
      <span className="bp-links__text">
        <span className="bp-links__label">{item.label}</span>
        <span className="bp-links__sub">{item.sub}</span>
      </span>
      <span className="bp-links__arrow" aria-hidden="true">{isInternal(item.href) ? '→' : '↗'}</span>
    </>
  );
  const cls = `bp-links__row${item.primary ? ' bp-links__row--primary' : ''}`;
  return isInternal(item.href) ? (
    <Link className={cls} to={item.href}>{body}</Link>
  ) : (
    <a className={cls} href={item.href} target="_blank" rel="noopener noreferrer">{body}</a>
  );
}

/**
 * Link-in-bio page: one address to put in a social profile that points at the
 * portfolio, each side of it, and the other places to find Seppo.
 * Static on purpose: no API call, so it never waits for the back end to wake up.
 */
export default function Links() {
  const [copied, setCopied] = useState<'idle' | 'done' | 'select'>('idle');
  const addr = useRef<HTMLSpanElement>(null);
  const timer = useRef<number>(0);

  useEffect(() => {
    const previous = document.title;
    document.title = 'Seppo Anel Graph Mbake: links';
    return () => {
      document.title = previous;
      window.clearTimeout(timer.current);
    };
  }, []);

  const flash = (state: 'done' | 'select') => {
    setCopied(state);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied('idle'), 1800);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      flash('done');
    } catch {
      // Clipboard blocked (some in-app browsers): select the text so the person can copy it.
      const el = addr.current;
      const sel = window.getSelection();
      if (el && sel) {
        const range = document.createRange();
        range.selectNodeContents(el);
        sel.removeAllRanges();
        sel.addRange(range);
      }
      flash('select');
    }
  };

  return (
    <div className="bp-links">
      <div className="bp-links__toggle"><ThemeToggle /></div>

      <main className="bp-links__col" id="main">
        <header className="bp-links__head">
          <TiltPortrait
            name="Seppo Anel Graph Mbake"
            role="Junior SOC Analyst"
            location="Buea, Cameroon"
            compact
          />
          <h1>Seppo Anel Graph Mbake</h1>
          <p className="bp-links__role">JUNIOR SOC ANALYST · SECURITY AUTOMATION</p>
          <p className="bp-links__where">Buea, Cameroon · Also builds full-stack apps</p>
          <p className="bp-links__status">
            Open to internships, entry-level and remote roles. Relocation welcome.
          </p>
        </header>

        <div className="bp-links__list">
          <BasketballCourt />

          {GROUPS.map((g) => {
            const items = linksIn(g, LINKS);
            if (items.length === 0) return null;
            const title = LINK_GROUP_TITLES[g];
            return (
              <section key={g} className="bp-links__group" aria-label={title || 'Main'}>
                {title && <h2 className="bp-links__group-title">{title}</h2>}
                {items.map((item) => <Row key={item.id} item={item} />)}
              </section>
            );
          })}

          <section className="bp-links__group" aria-label="Email">
            <div className="bp-links__mail">
              <div className="bp-links__text">
                <span className="bp-links__label">Email</span>
                <span className="bp-links__addr" ref={addr}>{EMAIL}</span>
              </div>
              <button type="button" className="bp-links__copy" onClick={copy}>
                {copied === 'done' ? 'Copied' : copied === 'select' ? 'Press copy' : 'Copy address'}
              </button>
            </div>
          </section>
        </div>

        <footer className="bp-links__foot">© {new Date().getFullYear()} Seppo Anel Graph Mbake</footer>
      </main>
    </div>
  );
}
