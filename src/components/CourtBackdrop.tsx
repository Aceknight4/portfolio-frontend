import './CourtBackdrop.css';

/*
 * Page background: a half basketball court drawn like a network map.
 *
 * The court markings double as security zones: the three-point line is the
 * PERIMETER, the paint is the DMZ and the rim is the ENDPOINT. A slow scan sweeps across, packets travel along the
 * lines, and the rim sends out radar pings. It is all SVG and CSS (no
 * canvas, no JS per frame), it sits behind the page and ignores the pointer,
 * and "reduce motion" turns every animation off and leaves the still drawing.
 *
 * Court geometry is a real half court at 20 units per foot, baseline on the
 * right so it lines up with the hero's right-hand column.
 */

const PERIMETER = 'M 932 68 H 648 A 475 475 0 0 0 648 932 H 932';
const PAINT = 'M 932 340 H 552 V 660 H 932';

export default function CourtBackdrop() {
  return (
    <div className="bp-courtbg" aria-hidden="true">
      <svg
        className="bp-courtbg__svg"
        viewBox="0 0 940 1000"
        preserveAspectRatio="xMaxYMid slice"
        focusable="false"
      >
        <defs>
          <linearGradient id="bp-courtbg-scan" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="currentColor" stopOpacity="0" />
            <stop offset="0.7" stopColor="currentColor" stopOpacity="0.05" />
            <stop offset="0.93" stopColor="currentColor" stopOpacity="0.13" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
          <path id="bp-courtbg-perimeter" d={PERIMETER} />
          <path id="bp-courtbg-paint" d={PAINT} />
        </defs>

        {/* paint tint: the DMZ */}
        <rect className="bp-courtbg__zone" x="552" y="340" width="380" height="320" />

        {/* markings */}
        <g className="bp-courtbg__lines">
          <path d="M 6 8 H 932 V 992 H 6 Z" />
          <path d={PAINT} />
          <path d="M 552 380 A 120 120 0 0 0 552 620" />
          <path className="bp-courtbg__dashed" d="M 552 380 A 120 120 0 0 1 552 620" />
          <path d="M 6 380 A 120 120 0 0 1 6 620" />
          <path d={PERIMETER} />
          <path d="M 827 420 A 80 80 0 0 0 827 580" />
          <path d="M 852 440 V 560 M 852 500 H 836" />
          <circle cx="827" cy="500" r="9" />
        </g>

        {/* traffic along the perimeter and the paint */}
        <g className="bp-courtbg__flow">
          <use href="#bp-courtbg-perimeter" />
          <use href="#bp-courtbg-paint" />
        </g>

        {/* radar pings from the rim */}
        <g className="bp-courtbg__pings">
          <circle className="bp-courtbg__ping" cx="827" cy="500" r="10" />
          <circle className="bp-courtbg__ping bp-courtbg__ping--b" cx="827" cy="500" r="10" />
          <circle className="bp-courtbg__ping bp-courtbg__ping--c" cx="827" cy="500" r="10" />
        </g>

        {/* sensor nodes */}
        <g className="bp-courtbg__nodes">
          <circle cx="827" cy="500" r="4" />
          <circle cx="552" cy="500" r="3" />
          <circle cx="352" cy="500" r="4" />
          <circle cx="648" cy="68" r="3" />
          <circle cx="648" cy="932" r="3" />
          <circle cx="6" cy="500" r="3" />
        </g>

        {/* packets */}
        <g className="bp-courtbg__packets">
          <circle r="3.5">
            <animateMotion dur="15s" repeatCount="indefinite" rotate="auto">
              <mpath href="#bp-courtbg-perimeter" />
            </animateMotion>
          </circle>
          <circle r="3.5">
            <animateMotion dur="15s" begin="-7.5s" repeatCount="indefinite" rotate="auto">
              <mpath href="#bp-courtbg-perimeter" />
            </animateMotion>
          </circle>
          <circle r="3.5">
            <animateMotion dur="11s" begin="-3s" repeatCount="indefinite" rotate="auto">
              <mpath href="#bp-courtbg-paint" />
            </animateMotion>
          </circle>
        </g>

        {/* zone names */}
        <g className="bp-courtbg__labels">
          <text x="568" y="364">DMZ</text>
          <text x="805" y="540" textAnchor="end">ENDPOINT 01</text>
        </g>

        {/* the scan */}
        <rect className="bp-courtbg__scan" x="-280" y="0" width="280" height="1000" fill="url(#bp-courtbg-scan)" />
      </svg>
    </div>
  );
}
