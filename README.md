# Phyo Wai Lin · Portfolio

**Live:** https://te-tee.github.io/my-portfolio

A portfolio for a machine-learning and security engineer, designed to feel cinematic without being a gimmick: slow, deliberate motion, a living background and a shutter that closes between pages. Every number on it links to where it can be checked.

![Intro](docs/preview/v4-01-title.jpg)

## Sections
| Section | What it does |
|---|---|
| **Intro** | The name as an *embedding space*. Thousands of points start as a turning 3D cloud, one cluster per letter, linked to their nearest neighbours; they project into place and settle as the name. Hover is a lens that pulls the points apart and lights their neighbour links; click re-clusters; scrolling dissolves the name back into the cloud. Points are sampled from the real `<h1>`, which stays in the DOM for search and screen readers. |
| **About** | One sentence that lights up word by word as you scroll, then three short facts. |
| **Projects** | Six projects on a horizontal rail driven by vertical scroll (desktop). Each card has **generative artwork** drawn from what the project does, and it **animates on hover** as a preview (signals redraw, rings ripple, the ring of signers turns…). |
| **Recognition** | Laurels for the real awards, then headline numbers that roll into place, each linking to its source. |
| **Journey** | An interactive timeline (education, projects, awards, Singapore → Hildesheim) with a scroll-driven playhead; click a bar to jump to it. |
| **Skills** | Grouped skills, each linking to the projects that used it. |
| **Contact** | Availability, email (click to copy), LinkedIn, GitHub, CV. |

**Project pages** (`/work/[slug]`): overview → **live demo** → how it works → results (with evidence) → key decisions → limitations → next project.

**30-second overview**: a one-screen recruiter summary.

## Look and motion
- **Living background:** a slow, domain-warped fog with drifting dust and a soft light that follows the pointer; its colour and light move with each section. One low-resolution WebGL2 pass at ~30 fps.
- **Grade:** cold steel-teal blacks with one warm amber accent; film grain.
- **Type:** Mona Sans, heavy and expanded for display, never thin, no italics. Geist Mono for labels.
- **Motion:** Lenis smooth scroll; headings rise word by word; numbers roll; skills stagger in; project art has scroll parallax; the cursor opens into a ring over anything clickable and a labelled disc over cards and the name.
- **Transitions:** every link that leaves a page closes a two-bar shutter and opens it on the next page, including nav links from a project page back to a home section. Switching language closes the same shutter while the language name rolls from *English* to *Deutsch*.

## Engineering
Next.js 16 (App Router, static export to GitHub Pages) · React 19 · TypeScript · Tailwind CSS v4 · Motion · Lenis · raw WebGL2. No three.js, no chart libraries: the demos are hand-written canvas, SVG and WebCrypto.

- **Performance:** the point cloud caps its point count by device and shows a still name on software renderers or with reduced motion; demos are code-split and pause off-screen; scenes write styles directly from one rAF-throttled scroll handler each.
- **Accessibility:** under `prefers-reduced-motion` the intro countdown, smooth scroll, background motion and scrubbed animation are off and content is simply shown. Real headings and buttons throughout, skip link, visible focus, ARIA live regions in the demos and the timeline monitor.
- **English / Deutsch:** EN | DE switch in the nav, no routing; the language is restored before first paint.
- **Privacy:** fonts are self-hosted at build time, YouTube loads only on click (`youtube-nocookie`), no analytics.

Lighthouse (mobile, local static build): Accessibility 100 · Best practices 100 · SEO 100 · Performance ~64.

## Run it
```bash
npm install
NEXT_PUBLIC_BASE_PATH="" npx next dev   # http://localhost:3000
npm run build                          # static site in ./out (served under /my-portfolio)
npm run typecheck && npm run lint
```
Pushing to `main` deploys via `.github/workflows/nextjs.yml`.

## Editing content
- `src/content/site.ts`: profile, skills (with the projects each skill was used in), languages
- `src/content/projects.ts`: projects: hook, summary, how it works, metrics with evidence links, decisions, limits
- `src/content/film.ts`: project order, laurels, headline numbers and the journey timeline (dates from the CV)
- `src/content/de.ts`: German prose. UI strings sit next to their markup as `t('English', 'Deutsch')`.

## Structure
```
src/app/                 routes: home, /work/[slug], 404, OG image, sitemap, robots
src/components/film/     the sections: TitleSequence + NameCloud (intro), Logline (about), Season +
                         KeyArt (projects), Reviews (recognition), Previously (journey), Credits
                         (skills), PostCredits (contact), Episode (project page), Nav, Reveal
src/components/system/   Ambient (background), SmoothScroll (Lenis), Cursor, Curtain (shutter)
src/demos/               the six playable demos
src/lib/                 i18n, scroll progress, timecode/clock, theme tokens for canvas
```
