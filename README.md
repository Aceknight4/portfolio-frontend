# AnelGraph - Seppo Anel's portfolio (frontend)

React 19 + TypeScript (Create React App via CRACO), Tailwind, react-router v7.
Live at https://anel-graph.netlify.app - API: [`portfolio-api`](https://github.com/Aceknight4/portfolio-api).

## Run locally

```bash
cp .env.example .env.local        # points at http://127.0.0.1:8000/api
npm install
npm start                         # http://localhost:3000
npm test -- --watchAll=false      # filtering, ordering, retry/timeout logic
npm run build                     # production bundle in build/
```

Start the API first (see the API README) or point `REACT_APP_API_URL` at the hosted one.

## Configuration

| Variable | Meaning |
|---|---|
| `REACT_APP_API_URL` | API base **including `/api`**, no trailing slash. Baked in at build time. |
| `REACT_APP_RESUME_URL_SECURITY` | Optional link to the SOC résumé PDF; shown on the Home and Security pages. Falls back to `REACT_APP_RESUME_URL`. |
| `REACT_APP_RESUME_URL_BUILD` | Optional link to the full-stack developer CV PDF; shown on the Build & Automate page. |
| `REACT_APP_RESUME_URL` | Older single résumé link, used for the Security side when the security one is not set. |

The committed production env file carries the public production URL (not a secret). To override on
Netlify use *Site configuration > Environment variables*, then **trigger a new deploy** (CRA reads it
at build time). Never put secrets in a `REACT_APP_*` variable - they ship to the browser.

## Deploy (Netlify)

Build command `npm run build`, publish directory `build`. `public/_redirects` provides the SPA
fallback so deep links (`/projects/3`) survive a refresh.

## How the site copes with the free-tier API

- `ApiStatusProvider` pings `/api/health/` as soon as the page loads, to wake the instance early.
- Requests wait up to 70 s per attempt and retry transient failures (network, timeout, 502/503/504).
  POSTs are only retried on a gateway error.
- While waking, a banner explains the delay; failures show an error with **Try again** - never
  "No projects found". The empty message only appears when the API really returns nothing.

## Structure

- `src/lib/http.ts` request wrapper, typed `ApiError`, health check
- `src/lib/portfolio.ts` filtering, security-first ordering, skill grouping, UTC date formatting
- `src/hooks/useAsync.ts`, `src/components/{ApiStatus,States}.tsx` loading / error plumbing
- `src/pages/*` public pages - `src/styles/pages.css` shared page styles (Blueprint tokens, dark mode)

"Security first" is a keyword classification in `src/lib/portfolio.ts` (`SECURITY_ACRONYMS`,
`SECURITY_TERMS`), so no API schema change is needed. Edit those two regexes to adjust it.

## The two sides of the site

- `/security` is for hiring managers (junior SOC analyst). `/build` is for clients (back ends and task automation). The home page links to both.
- Each project carries `tracks`: any of `security`, `fullstack`, `automation`. Set them in the dashboard under Projects. A project can have several and then appears on both sides. Untagged projects are placed by their text, so nothing disappears.
- What the Build page offers lives in `src/lib/services.ts`. The Security page lists are at the top of `src/pages/Security.tsx`.
- `/projects?track=security` and `/projects?track=build` open the full list for one side.
- After deploying the API with `tracks`, run `seed_portfolio --force` once (or tag projects in the dashboard) so existing projects get their tags.

## Link-in-bio page

`/links` is a standalone page to put in TikTok, Instagram, X or LinkedIn bios. It has no API call, so it opens even when the back end is asleep. The rows live in `src/lib/links.ts`: add an object to the list to add a row, remove one to hide it. Social accounts are not listed yet; add them there once you have decided which ones to show.

`src/components/BasketballCourt.tsx` is the small basketball scene on `/links` (a ball arcs into the hoop; tap it to send the next shot). `src/components/CourtBackdrop.tsx` is the half-court background behind every public page, drawn like a network map (three-point line as the perimeter, paint as the DMZ, rim as the endpoint) with a slow scan and radar pings. It is plain SVG and CSS, and visitors with reduced motion get the still drawing. It runs on a canvas, pauses when off screen, and shows a still frame for visitors with reduced motion turned on. It can be reused on other pages.
