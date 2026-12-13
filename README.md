# Phyo Wai Lin · A feature presentation

**Live:** https://te-tee.github.io/my-portfolio

A portfolio for a machine-learning and security engineer, told as a film. The pun is the concept: models learn **features**, and cinemas open with a **feature presentation**. The site uses cinema's structure (leader, title sequence, episodes, reviews, a "previously on" recap, end credits, a post-credits scene) to present real work, and every number on it links to where it can be checked.

![Title sequence](docs/preview/v4-01-title.jpg)

## Scenes
| # | Scene | What it does |
|---|---|---|
| 0 | **Leader** | A 3 · 2 · 1 film-leader countdown, once per session. Any input skips it; never shown under reduced motion. |
| 1 | **Title sequence** | The name is *sampled out of noise* by a WebGL2 diffusion shader: `x_t = √ᾱ·x₀ + √(1−ᾱ)·ε` on a cosine schedule over 50 steps, with coarse latent blocks at high σ. Moving the pointer adds noise that heals; clicking re-samples with a new seed. A live sampler readout shows `t` and `σ`. The real `<h1>` stays in the DOM for search and screen readers. Scrolling closes the letterbox to 2.39:1. |
| 2 | **Logline** | One sentence, timed like a subtitle track: words light up as you scroll, then three cues follow. |
| 3 | **Season one** | Six projects as episodes on a horizontal rail driven by vertical scroll (desktop), each with **generative key art** drawn from what the project does (signals that disagree, a hash chain, a dose field, a ring of signers, scored bids, grid vs random search). |
| 4 | **Reviews** | Festival laurels for the real awards, then pull quotes where the critics are benchmarks, test suites and the CV. Every quote opens its source. |
| 5 | **Previously on** | The journey as an edit timeline (V1 education, V2 projects, A1 awards, plus a location strip: Singapore → Hildesheim). Scrolling moves the playhead and a program monitor shows the clip under it; on desktop, click a clip to jump there. |
| 6 | **End credits** | Skills as a credits roll. Each skill lists the episodes it was used in, linking to them. |
| 7 | **Post-credits** | "Season two is casting": availability, email (click to copy), LinkedIn, GitHub, CV. |

**Episode pages** (`/work/[slug]`): cold open with key art → Synopsis → **Play the episode** (the live in-browser demo) → Scenes (how it works) → Reviews (metrics with evidence) → Director's commentary (decisions) → Known limitations → Up next. Page changes cut through letterbox bars.

**Trailer · 30 s**: a one-screen recruiter summary, from the hero or the post-credits scene.

## Look
- **Grade:** cold steel-teal blacks with a single warm amber accent; film grain over everything.
- **Type:** Mona Sans, heavy and expanded for display, never thin, no italics anywhere. Geist Mono for slate and metadata.
- **Motion:** Lenis smooth scroll, scroll-scrubbed scenes with no per-frame React state, rack-focus (blur) reveals, letterbox cuts between pages, a contextual cursor (PLAY, OPEN, COPY, ADD NOISE).

## Engineering
Next.js 16 (App Router, static export to GitHub Pages) · React 19 · TypeScript · Tailwind CSS v4 · Motion · Lenis · raw WebGL2. No three.js, no chart libraries: the demos are hand-written canvas, SVG and WebCrypto.

- **Performance:** the diffusion shader drops resolution on software renderers; demos are code-split and pause off-screen; scenes write styles directly from one rAF-throttled scroll handler each.
- **Accessibility:** under `prefers-reduced-motion` the leader, smooth scroll and scrubbed motion are off and content is simply shown. Real headings and buttons throughout, skip link, visible focus, ARIA live regions in the demos and the timeline monitor.
- **English / Deutsch:** EN | DE switch in the nav, no routing; the language is restored before first paint.
- **Privacy:** fonts are self-hosted at build time, YouTube loads only on click (`youtube-nocookie`), no analytics.

Lighthouse (mobile, local static build): Accessibility 100 · Best practices 100 · SEO 100 · Performance ~68.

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
- `src/content/projects.ts`: episodes: hook, summary, scenes, metrics with evidence links, decisions, limits
- `src/content/film.ts`: running order, laurels, pull quotes, and the "previously on" clips (dates from the CV)
- `src/content/de.ts`: German prose. UI strings sit next to their markup as `t('English', 'Deutsch')`.

## Structure
```
src/app/                 routes: home, /work/[slug], 404, OG image, sitemap, robots
src/components/film/     the scenes: Leader, TitleSequence + Diffusion, Logline, Season, KeyArt,
                         Reviews, Previously, Credits, PostCredits, Episode, Nav
src/components/system/   SmoothScroll (Lenis), Cursor, Curtain (letterbox page cuts)
src/demos/               the six playable demos
src/lib/                 i18n, scroll progress, timecode/clock, theme tokens for canvas
```
