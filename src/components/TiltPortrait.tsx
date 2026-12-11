import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import './TiltPortrait.css';

interface Props {
  name: string;
  role: string;
  location?: string;
  available?: boolean;
  /** Smaller card without the caption strip, for pages that print the name right below it. */
  compact?: boolean;
}

/** Maximum rotation in degrees. Small on purpose: it should feel like a card, not a toy. */
const MAX_TILT = 9;

const PHOTO = `${process.env.PUBLIC_URL || ''}/images/portrait`;

/**
 * Profile photo shown as a badge-style card that tilts in 3D towards the pointer.
 *
 * The tilt is written straight to CSS custom properties (no React state), so
 * moving the mouse never re-renders anything. Touch input is ignored, because
 * a drag there is a scroll. With "reduce motion" on, the CSS turns every
 * transform off and the card is simply a still photo.
 */
export default function TiltPortrait({ name, role, location, available, compact }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const [broken, setBroken] = useState(false);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const apply = (rx: number, ry: number, gx: number, gy: number, glare: number) => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = stage.current;
      if (!el) return;
      el.style.setProperty('--rx', rx.toFixed(2));
      el.style.setProperty('--ry', ry.toFixed(2));
      el.style.setProperty('--gx', `${gx.toFixed(1)}%`);
      el.style.setProperty('--gy', `${gy.toFixed(1)}%`);
      el.style.setProperty('--glare', String(glare));
    });
  };

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const box = e.currentTarget.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return;
    // -0.5 .. 0.5 from the centre of the card, clamped so a fast exit never over-rotates.
    const px = Math.max(-0.5, Math.min(0.5, (e.clientX - box.left) / box.width - 0.5));
    const py = Math.max(-0.5, Math.min(0.5, (e.clientY - box.top) / box.height - 0.5));
    apply(-py * 2 * MAX_TILT, px * 2 * MAX_TILT, (px + 0.5) * 100, (py + 0.5) * 100, 1);
  };

  const onLeave = () => apply(0, 0, 50, 30, 0);

  if (broken) return null;

  return (
    <div className={`bp-portrait${compact ? ' bp-portrait--compact' : ''}`} ref={stage} onPointerMove={onMove} onPointerLeave={onLeave}>
      <div className="bp-portrait__float">
        <figure className="bp-portrait__card">
          <span className="bp-portrait__plate" aria-hidden="true" />

          <div className="bp-portrait__face">
            <picture>
              <source srcSet={`${PHOTO}.webp`} type="image/webp" />
              <img
                src={`${PHOTO}.jpg`}
                width={600}
                height={600}
                alt={`Portrait of ${name}`}
                decoding="async"
                fetchPriority="high"
                onError={() => setBroken(true)}
              />
            </picture>
            <span className="bp-portrait__glare" aria-hidden="true" />
          </div>

          {!compact && (
            <figcaption className="bp-portrait__id">
              <span className="bp-portrait__name">{name}</span>
              <span className="bp-portrait__meta">
                {role}
                {location ? ` · ${location}` : ''}
              </span>
            </figcaption>
          )}

          <span className="bp-portrait__corner bp-portrait__corner--tl" aria-hidden="true" />
          <span className="bp-portrait__corner bp-portrait__corner--tr" aria-hidden="true" />
          <span className="bp-portrait__corner bp-portrait__corner--bl" aria-hidden="true" />
          <span className="bp-portrait__corner bp-portrait__corner--br" aria-hidden="true" />

          <span className="bp-portrait__chip bp-portrait__chip--top" aria-hidden="true">
            <i /> Security
          </span>
          <span className="bp-portrait__chip bp-portrait__chip--bottom" aria-hidden="true">
            <i /> Build &amp; Automate
          </span>
          {available && (
            <span className="bp-portrait__status">
              <i /> Available
            </span>
          )}
        </figure>
      </div>
    </div>
  );
}
