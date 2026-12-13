# Phyo Wai Lin · Portfolio

**Live:** https://te-tee.github.io/my-portfolio

## The problem
Recruiters and judges spend seconds on a portfolio, and every portfolio claims the same things. Text alone does not prove anything.

## The idea: "systems that show their evidence"
- **Hero: a live 3D loss landscape.** A drifting loss surface raised into a lit three.js terrain, with topographic contours drawn in the fragment shader, shaded cobalt in the valleys and warm on the peaks. It rises from flat on entry while the contours spread out from the deepest valley, then the first learner drops in with a ripple. Without WebGL it falls back to the 2D marching-squares map. Learners roll downhill by gradient descent with momentum. Your cursor digs a valley they chase, a click drops another learner, and a lab-notebook card shows the step count and loss live.
- **One descent, start to finish.** The whole site is a single gradient descent: the hero's learner leaves the terrain, rolls down the page margins and converges on the contact badge, which hangs from it. The nav's loss readout plots the training curve as you scroll and hits 0.000 at contact. Contour maps draw themselves as each section arrives, the language switch is a contour wave, the theme switch floods out as a contour ring, and links ripple like a learner dropped on the map.
- **Scroll choreography.** The hero is pinned: scrolling disperses the cloud before the page moves on. A pinned manifesto sharpens word by word. Headings rise out of masks, project demos grow into place, Journey is a flight path from Myanmar to Singapore to Germany that scrolls sideways while pinned (desktop): the route draws itself, lifts into flight arcs with a plane between countries, each stop wakes up as the traveller passes, and a corner odometer rolls the year and location, and the page closes on an inverted-theme contact panel with a hanging ML "model card" badge (drag to swing, tilt for a holographic contour shimmer, click to flip to limitations and contact actions). Everything is built with Motion's `useScroll`.
- **Two themes, light by default.** Warm skin-tone light and graphite dark, with an electric cobalt accent. Switching grows the new theme as a circle from the toggle (View Transitions API plus a `clip-path` animation). The choice is remembered, and a tiny script in `<head>` applies it before first paint so there's no flash.
- **English / Deutsch.** An EN | DE switch in the nav (English by default) translates the whole site, demos included, with German number and date formats (71,6 %, Okt. 2026). No routing or i18n library: the language lives on `<html lang>`, a `<head>` script restores the visitor's choice before first paint, and `useSyncExternalStore` keeps hydration clean. Metadata stays English for search engines.
- **Mobile first-class.** Below 768 px the nav becomes a menu sheet; tap targets are at least 36 px, demos take touch input, and keyboard-only hints are hidden on touch screens.
- **Playable projects.** Every featured project has a browser demo that shows its core idea in about ten seconds:

  | Project | Demo |
  |---|---|
  | Telltale | Inject a wheel-speed dropout or brake fade; robust-z cross-checks plus a CUSUM on brake gain decide |
  | Flashback | Scrub project history to see the verdict change; a **real HMAC-SHA256 hash-chain ledger** (WebCrypto) breaks when you forge an entry |
  | Umbra | Top-down cath lab: drag the nurse and the rolling shield; inverse square, tube-side lobe and shield shadow |
  | ElectSG | Linkable ring signature: vote anonymously, then get caught voting twice without revealing who |
  | Procurement | Re-weight bid criteria; the AI recommends, and a caseworker must decide (and justify an override) |
  | HPO seminar | Grid vs random search at the same budget, plus a 2000-repetition experiment |

- **Evidence chips.** Every metric links to the benchmark, test, README or CV it comes from.
- **30-second view** (⚡ button) for recruiters: the whole profile on one screen.
- **⌘K command palette** to jump to any project, copy the email or download the CV.

## Stack
Next.js 16 (App Router, static export) · React 19 · TypeScript · Tailwind CSS v4 · Motion · Mona Sans + Geist Mono (self-hosted). three.js powers the hero terrain only and is code-split so it loads after first paint. The demos are hand-written canvas, SVG and WebCrypto with no chart libraries. In-page links glide with a JS-eased scroll (Safari's native smooth scroll can't be tuned), and the EN/DE switch cross-blurs via the View Transitions API.

Decisions:
- **Static export to GitHub Pages:** no server to run or pay for, and fast everywhere.
- **Demos are code-split** with `next/dynamic` and pause when off-screen (IntersectionObserver).
- **Privacy:** fonts are self-hosted at build time, YouTube loads only on click (`youtube-nocookie`), and there are no analytics or cookies. The phone number is left off on purpose.
- **Accessibility:** under `prefers-reduced-motion` nothing auto-plays, every control is a real button, and there are a skip link, focus rings and ARIA live verdicts.

## Run it
```bash
npm install
npm run dev          # http://localhost:3000/my-portfolio
npm run build        # static site in ./out
npm run typecheck && npm run lint
```
Pushing to `main` deploys via `.github/workflows/nextjs.yml`.

## Editing content
All text lives in two typed files:
- `src/content/site.ts`: profile, highlights, journey, skills (with the projects each skill was used in)
- `src/content/projects.ts`: case studies, metrics with evidence links, decisions, limits, YouTube ids
- `src/content/de.ts`: the German version of the prose above, in one file so it can be reviewed in one place. UI strings sit next to their markup as `t('English', 'Deutsch')`.

To add a demo video, set `video: '<youtube id>'` on the project.

## Structure
```
src/app/            routes: home, /work/[slug], OG image, sitemap, robots
src/components/     hero (KineticName), sections, nav + theme toggle, ⌘K palette, 30-second view
src/lib/theme.ts    theme tokens for canvas/SVG, circular theme transition
src/lib/i18n.ts     EN/DE language store and t() helper
src/demos/          the six playable demos
src/content/        all copy and data
```
