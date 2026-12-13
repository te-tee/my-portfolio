# Phyo Wai Lin · Portfolio

**Live:** https://te-tee.github.io/my-portfolio

## The problem
Recruiters and judges spend seconds on a portfolio, and every portfolio claims the same things. Text alone does not prove anything.

## The idea: a field guide to invisible things
Every project here makes something invisible visible: a sensor that is quietly lying, a warning someone already wrote down, radiation scattering through a room, a voter who must stay hidden, the reasons behind a decision, a dimension that barely matters. So the site is one night, read by lantern light. (Lin, လင်း, means "bright" in Burmese.)

- **Intro.** A spark in the dark becomes a flame while one line is written: "Most of what matters can't be seen." Pure CSS, once per session, skippable, never under reduced motion.
- **Dusk: the lantern lake.** Hand-written WebGL2: a night sky with a thin moon, a low shoreline with far windows, and paper lanterns floating on the water (a nod to Thadingyut, Myanmar's festival of lights) with broken, rippling reflections. Lanterns near your pointer burn brighter, and under it the water shows a faint measurement grid, the "evidence" under the surface. Click the water to release a sky lantern. Software renderers and low-end devices get fewer pixels and frames; no WebGL2 gets a CSS fallback.
- **The lamp.** Your pointer is a light. Faint "ink" in the page (sources, a twist, and each project's honest limits) brightens under it, and the portrait gets its colour back. The ☀ button (Lights) reveals all ink at once for touch, keyboard and anyone who prefers it. Ink is always readable at rest and exists once for screen readers.
- **Prologue and index.** Who holds the lamp, and an index of the six invisible things.
- **Six chapters.** Each opens on a title card with a generative "specimen" drawing of its invisible thing that reacts to the lamp, then the case in brief: the hook, what makes it visible, evidence chips that link to the benchmark, test, README or CV, the playable demo, and the limits written in ink.
- **The route.** A night-side globe of Natural Earth land as dots (precomputed by `scripts/globe-dots.mjs`, hand-written orthographic projection, no map library at runtime). One lantern flies Myanmar → Singapore → Hildesheim along great circles as you scroll, and each stop lights its entries one by one.
- **The night sky.** Skills as three constellations with the six projects as bright stars between them. Point at (or focus) a star to see what was used where.
- **Dawn.** The page ends at first light, with the live time in Hildesheim and today's real sunrise there (NOAA approximation). Write a note on a lantern and release it: it rises, then your mail app opens with the note. Nothing is sent by the site.
- **The night clock.** The nav shows the hour of the night (19:00 at the top of the page, 06:30 at the end) with a moon that sets and a sun that rises.

Kept from v2: EN/DE throughout (German number and date formats), the six playable demos, case-study pages (now with their chapter and specimen), the ⌘K command palette, the 30-second recruiter view, Satie on request (lantern releases add a soft pentatonic bell while the music is on), no analytics or cookies.

## Stack
Next.js 16 (App Router, static export) · React 19 · TypeScript · Tailwind CSS v4 · Motion · Instrument Serif, Mona Sans, Geist Mono and Noto Sans Myanmar (self-hosted via `next/font`). No three.js any more: the lake is ~400 lines of raw WebGL2, everything else is canvas 2D and SVG.

Decisions:
- **Static export to GitHub Pages:** no server to run or pay for.
- **Everything animated pauses off-screen** (IntersectionObserver) and when the tab is hidden; the lake starts after the page is idle.
- **Accessibility:** reduced motion gets still frames and no intro; the route and star chart have screen-reader equivalents; every control is a real button with a name that matches its label; skip link and focus rings.

## Preview
| Before (v2) | After (v3) |
|---|---|
| ![](docs/preview/before-hero.jpg) | ![](docs/preview/after-hero.jpg) |
| ![](docs/preview/before-work.jpg) | ![](docs/preview/after-chapter.jpg) |
| ![](docs/preview/before-journey.jpg) | ![](docs/preview/after-route.jpg) |

More in [`docs/preview/`](docs/preview/).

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
- `src/content/world.ts`: the chapter names (the invisible thing each project makes visible) and the places on the route
- `src/content/de.ts`: the German version of the prose above, in one file so it can be reviewed in one place. UI strings sit next to their markup as `t('English', 'Deutsch')`.

To add a demo video, set `video: '<youtube id>'` on the project.

## Structure
```
src/app/            routes: home, /work/[slug], OG image, sitemap, robots
src/components/     home (hero lake, prologue, route, star chart, dawn), chapters (+ specimens), world (sky, lamp, ink, intro, night clock), nav, ⌘K palette, 30-second view
src/lib/night.ts    scroll → hour of the night, live time, sunrise
src/lib/lamp.ts     Lights on/off
src/lib/theme.ts    palette tokens for canvas/SVG
src/lib/i18n.ts     EN/DE language store and t() helper
src/demos/          the six playable demos
src/content/        all copy and data
```
