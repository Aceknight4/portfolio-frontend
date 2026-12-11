import { useEffect, useRef, useState } from 'react';
import './BasketballCourt.css';

/*
 * A small side-on basketball scene: a figure dribbles, gathers, shoots, the
 * ball drops through the net, comes back and the loop repeats. Tap the court
 * (or press the Shoot button) to take a shot straight away.
 *
 * Drawn on a canvas with a tiny hand-rolled physics step. Nothing here
 * re-renders React per frame; only the "makes" counter is state.
 * It stops when scrolled out of view or when the tab is hidden, and with
 * "reduce motion" on it draws one still frame and no loop.
 */

type Phase = 'dribble' | 'gather' | 'flight' | 'drop' | 'return';

const H = 176;          // CSS px height of the scene
const G = 900;          // gravity, px/s²
const R = 9;            // ball radius
const DRIBBLE_S = 0.62; // seconds per dribble
const DRIBBLE_AMP = 46; // how high the ball comes up to the hand
const RIM_R = 14;       // half the rim width

interface Colors {
  ink: string;
  muted: string;
  line: string;
  surface: string;
  accent: string;
  ball: string;
  seam: string;
}

interface Layout {
  W: number;
  floor: number;
  px: number;    // player x
  rimX: number;
  rimY: number;
}

interface State {
  phase: Phase;
  t: number;        // seconds in the current phase
  dp: number;       // dribble clock, in dribbles
  idle: number;     // seconds since the last shot
  next: number;     // seconds of dribbling before the next shot
  want: boolean;    // a tap asked for a shot
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  fromX: number;
  fromY: number;
  scored: boolean;
  bounces: number;
  kick: number;     // net sway, 1 -> 0
  pop: number;      // "+1" label, 1 -> 0
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

function readColors(el: HTMLElement): Colors {
  const s = getComputedStyle(el);
  const v = (name: string, fallback: string) => s.getPropertyValue(name).trim() || fallback;
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  return {
    ink: v('--bp-ink', '#14181F'),
    muted: v('--bp-muted', '#5B6472'),
    line: v('--bp-line', '#DEDFD8'),
    surface: v('--bp-surface', '#FFFFFF'),
    accent: v('--bp-accent', '#0B5D6B'),
    ball: dark ? '#F28C45' : '#E4691F',
    seam: dark ? '#1B2027' : '#2A1608',
  };
}

function layoutFor(W: number): Layout {
  const floor = H - 20;
  const px = Math.max(52, Math.round(W * 0.17));
  const rimX = Math.round(W - Math.max(78, W * 0.2));
  return { W, floor, px, rimX, rimY: floor - 104 };
}

export default function BasketballCourt() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const shoot = useRef<() => void>(() => {});
  const [makes, setMakes] = useState(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const el = wrap.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setStill(reduced);

    let W = Math.max(240, el.clientWidth);
    let dpr = Math.min(2, window.devicePixelRatio || 1);
    let L = layoutFor(W);
    let colors = readColors(el);

    const S: State = {
      phase: 'dribble', t: 0, dp: 0, idle: 0, next: 2.2, want: false,
      x: 0, y: 0, vx: 0, vy: 0, spin: 0, fromX: 0, fromY: 0,
      scored: false, bounces: 0, kick: 0, pop: 0,
    };

    const restPos = () => ({ x: L.px + 26, y: L.floor - R });
    const rest = restPos();
    S.x = rest.x;
    S.y = rest.y;

    const size = () => {
      W = Math.max(240, el.clientWidth);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      cv.style.height = `${H}px`;
      L = layoutFor(W);
    };

    /* ── physics / state machine ─────────────────────────────── */
    const startShot = () => {
      S.phase = 'gather';
      S.t = 0;
      S.fromX = S.x;
      S.fromY = S.y;
      S.scored = false;
      S.bounces = 0;
    };

    const release = () => {
      const x0 = L.px + 14;
      const y0 = L.floor - 98;
      const apex = R + 5 + Math.random() * 8;                   // top of the arc, near the top edge
      const vy0 = -Math.sqrt(2 * G * Math.max(20, y0 - apex));
      const t = (-vy0 + Math.sqrt(vy0 * vy0 + 2 * G * (L.rimY - y0))) / G; // time to come down to rim height
      S.x = x0;
      S.y = y0;
      S.vy = vy0;
      S.vx = (L.rimX - x0) / t;
      S.phase = 'flight';
      S.t = 0;
    };

    const step = (dt: number) => {
      S.kick = Math.max(0, S.kick - dt * 1.3);
      S.pop = Math.max(0, S.pop - dt * 1.2);
      S.t += dt;

      switch (S.phase) {
        case 'dribble': {
          S.dp += dt / DRIBBLE_S;
          const f = S.dp % 1;
          const h = DRIBBLE_AMP * (1 - Math.pow(2 * f - 1, 2));
          S.x = L.px + 26;
          S.y = L.floor - R - h;
          S.idle += dt;
          if (S.want || S.idle > S.next) {
            S.want = false;
            startShot();
          }
          break;
        }
        case 'gather': {
          const k = easeOut(clamp01(S.t / 0.3));
          S.x = S.fromX + (L.px + 14 - S.fromX) * k;
          S.y = S.fromY + (L.floor - 98 - S.fromY) * k;
          if (S.t >= 0.34) release();
          break;
        }
        case 'flight':
        case 'drop': {
          S.vy += G * dt;
          S.x += S.vx * dt;
          S.y += S.vy * dt;
          S.spin += dt * (S.phase === 'flight' ? -9 : 4);
          if (S.phase === 'flight' && !S.scored && S.vy > 0 && S.y >= L.rimY) {
            S.scored = true;
            S.kick = 1;
            S.pop = 1;
            S.vx *= 0.04;              // drops straight through the net instead of sailing on
            S.phase = 'drop';
            S.t = 0;
            setMakes((n) => n + 1);
          }
          if (S.phase === 'drop' && S.y > L.floor - R) {
            S.y = L.floor - R;
            S.vy = -S.vy * 0.5;
            S.vx *= 0.6;
            S.bounces += 1;
          }
          if (S.phase === 'drop' && (S.bounces >= 3 || S.t > 1.5)) {
            S.phase = 'return';
            S.t = 0;
            S.fromX = S.x;
            S.fromY = S.y;
          }
          break;
        }
        case 'return': {
          const k = ease(clamp01(S.t / 0.6));
          const r = restPos();
          S.x = S.fromX + (r.x - S.fromX) * k;
          S.y = S.fromY + (r.y - S.fromY) * k;
          if (S.t >= 0.6) {
            S.phase = 'dribble';
            S.t = 0;
            S.dp = 0;
            S.idle = 0;
            S.next = 2 + Math.random() * 1.6;
          }
          break;
        }
      }
    };

    /* ── drawing ─────────────────────────────────────────────── */
    const line = (x1: number, y1: number, x2: number, y2: number) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };

    const drawBall = (x: number, y: number, rot: number, sx: number, sy: number) => {
      ctx.save();
      ctx.translate(x, y + R);
      ctx.scale(sx, sy);
      ctx.translate(0, -R);
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.fillStyle = colors.ball;
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.rotate(rot);
      ctx.strokeStyle = colors.seam;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 1.1;
      line(0, -R, 0, R);
      line(-R, 0, R, 0);
      ctx.beginPath();
      ctx.arc(-R * 1.25, 0, R * 0.95, -0.95, 0.95);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(R * 1.25, 0, R * 0.95, Math.PI - 0.95, Math.PI + 0.95);
      ctx.stroke();
      ctx.restore();
      ctx.restore();
    };

    const drawPlayer = () => {
      const { px, floor } = L;
      let bob = 0;
      let lean = 3;
      if (S.phase === 'gather') bob = 4 * Math.sin(Math.PI * clamp01(S.t / 0.34));
      if (S.phase === 'flight') bob = -7 * Math.sin(Math.PI * clamp01(S.t / 0.5));
      if (S.phase === 'dribble') lean = 3 + Math.sin(S.dp * Math.PI * 2) * 0.8;

      const hip = { x: px, y: floor - 44 + bob };
      const sh = { x: px + lean, y: floor - 76 + bob };
      const head = { x: sh.x + 2, y: floor - 88 + bob };

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = colors.ink;
      ctx.lineWidth = 3;

      // legs: a knee bend that follows the dribble
      const flex = S.phase === 'dribble' ? Math.sin(S.dp * Math.PI * 2) * 1.5 : 0;
      const kneeA = { x: px + 7, y: floor - 22 + bob * 0.5 };
      const kneeB = { x: px - 3 + flex, y: floor - 22 + bob * 0.5 };
      ctx.beginPath();
      ctx.moveTo(hip.x, hip.y);
      ctx.lineTo(kneeA.x, kneeA.y);
      ctx.lineTo(px + 11, floor);
      ctx.moveTo(hip.x, hip.y);
      ctx.lineTo(kneeB.x, kneeB.y);
      ctx.lineTo(px - 9, floor);
      ctx.stroke();

      // torso and back arm
      line(hip.x, hip.y, sh.x, sh.y);
      ctx.globalAlpha = 0.55;
      line(sh.x, sh.y, px - 10, floor - 58 + bob);
      ctx.globalAlpha = 1;

      // shooting arm follows the ball, or reaches up after release
      let hand = { x: S.x - 2, y: Math.max(sh.y + 12, S.y - R) };
      if (S.phase === 'gather') hand = { x: S.x, y: S.y + R * 0.6 };
      if (S.phase === 'flight') {
        const up = 1 - clamp01((S.t - 0.35) / 0.5);
        hand = { x: sh.x + 12 + 2 * up, y: sh.y - 26 * up - 6 };
      }
      if (S.phase === 'drop' || S.phase === 'return') hand = { x: px + 14, y: floor - 56 + bob };
      line(sh.x, sh.y, hand.x, hand.y);

      // head
      ctx.beginPath();
      ctx.arc(head.x, head.y, 8, 0, Math.PI * 2);
      ctx.fillStyle = colors.surface;
      ctx.fill();
      ctx.stroke();
    };

    const drawHoop = (front: boolean) => {
      const { rimX, rimY, floor } = L;
      const backX = rimX + RIM_R + 4;
      ctx.lineCap = 'round';
      if (!front) {
        // pole and backboard sit behind the ball
        ctx.strokeStyle = colors.muted;
        ctx.lineWidth = 3;
        line(backX + 6, floor, backX + 6, rimY - 24);
        line(backX + 6, rimY - 24, backX, rimY - 24);
        ctx.strokeStyle = colors.ink;
        ctx.lineWidth = 3;
        line(backX, rimY - 34, backX, rimY + 6);
        return;
      }
      // rim and net sit in front of the ball so a made shot reads as going through
      const sway = Math.sin(performance.now() / 55) * S.kick * 5;
      ctx.strokeStyle = colors.muted;
      ctx.lineWidth = 1.2;
      const top = [-RIM_R, -RIM_R / 2, 0, RIM_R / 2, RIM_R].map((d) => rimX + d);
      const bottom = [-RIM_R * 0.55, -RIM_R * 0.27, 0, RIM_R * 0.27, RIM_R * 0.55].map((d) => rimX + d + sway);
      const netH = 20 - S.kick * 3;
      for (let i = 0; i < 5; i++) line(top[i], rimY, bottom[i], rimY + netH);
      for (let i = 0; i < 4; i++) {
        line(top[i], rimY, bottom[i + 1], rimY + netH);
        line(top[i + 1], rimY, bottom[i], rimY + netH);
      }
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 3;
      line(rimX - RIM_R - 2, rimY, rimX + RIM_R + 2, rimY);
    };

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // floor
      ctx.strokeStyle = colors.line;
      ctx.lineWidth = 2;
      line(10, L.floor + 1, W - 10, L.floor + 1);

      // ball shadow, sized by height
      const height = Math.max(0, L.floor - R - S.y);
      const shadowW = R * (1.5 - clamp01(height / 160) * 0.7);
      ctx.fillStyle = colors.ink;
      ctx.globalAlpha = 0.14 * (1 - clamp01(height / 200) * 0.6);
      ctx.beginPath();
      ctx.ellipse(S.x, L.floor + 1, shadowW, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      drawHoop(false);
      drawPlayer();

      // squash on the floor
      let sx = 1;
      let sy = 1;
      if (height < 6 && (S.phase === 'dribble' || S.phase === 'drop')) {
        const q = 1 - height / 6;
        sy = 1 - 0.22 * q;
        sx = 1 + 0.16 * q;
      }
      drawBall(S.x, S.y, S.spin, sx, sy);
      drawHoop(true);

      // "+1" floating up from the rim
      if (S.pop > 0) {
        ctx.globalAlpha = Math.min(1, S.pop * 1.4);
        ctx.fillStyle = colors.accent;
        ctx.font = '500 13px "IBM Plex Mono", ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('+1', L.rimX - RIM_R - 18, L.rimY - 8 - (1 - S.pop) * 20);
        ctx.globalAlpha = 1;
      }
    };

    /* ── loop control ────────────────────────────────────────── */
    let raf = 0;
    let last = 0;
    let running = false;
    let visible = true;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      step(dt);
      draw();
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (running || reduced) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const sync = () => (visible && !document.hidden ? start() : stop());

    shoot.current = () => {
      if (reduced) return;
      if (S.phase === 'dribble') S.want = true;
    };

    size();
    draw();

    const io = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      sync();
    });
    io.observe(el);
    document.addEventListener('visibilitychange', sync);

    const ro = new ResizeObserver(() => {
      size();
      const r = restPos();
      if (S.phase === 'dribble') { S.x = r.x; }
      if (reduced) { S.x = r.x; S.y = r.y; draw(); }
    });
    ro.observe(el);

    const recolor = () => {
      colors = readColors(el);
      if (reduced || !running) draw();
    };
    const mo = new MutationObserver(recolor);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener?.('change', recolor);

    sync();

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      mo.disconnect();
      mq.removeEventListener?.('change', recolor);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  return (
    <div className="bp-court" ref={wrap} role="group" aria-label="Basketball animation">
      <div className="bp-court__bar">
        <span className="bp-court__label">Off the clock</span>
        <span className="bp-court__score" aria-live="off">Makes {makes}</span>
        {!still && (
          <button type="button" className="bp-court__shoot" onClick={() => shoot.current()}>
            Shoot
          </button>
        )}
      </div>
      <canvas
        ref={canvas}
        className="bp-court__canvas"
        aria-hidden="true"
        onPointerDown={() => shoot.current()}
      />
    </div>
  );
}
