# Phyo Wai Lin · Portfolio

**Live:** https://te-tee.github.io/my-portfolio

A portfolio for a machine-learning and security engineer, designed to feel cinematic without being a gimmick: slow, deliberate motion, a living background and a shutter that closes between pages. Every number on it links to where it can be checked.

![Intro](docs/preview/v4-01-title.jpg)

## Sections
| Section | What it does |
|---|---|
| **Intro** | A point cloud that finds a shape, then converges on the name. About 13,000 points start as a loose 3D cloud circling the middle, gather into a shape (it always opens on a neural network; clicks move on to a black hole, a robot and a loss landscape where gradient descent rolls into the minimum) and then descend onto the letters with momentum, overshooting a little and settling like an optimiser. The corner readout follows the loss down to "converged". Hover pushes points aside but the name only dents; click breaks the name into the next shape. Scrolling condenses the points into a small robot, gradually, carrying on into the next section. |
| **About** | One sentence that lights up word by word as you scroll, then three short facts. |
| **Projects** | The highlights, four of the seven projects, on a horizontal rail driven by vertical scroll (desktop); the last card leads to the full list. Each card has **generative artwork** drawn from what the project does, and it **animates on hover** as a preview (signals redraw, rings ripple, the ring of signers turns…). |
| **Journey** | A route across a dotted map (Natural Earth land, drawn as points): Yangon → Singapore → Bangkok → Hildesheim. Scrolling flies the camera between cities while the route draws itself; at each stop the education, projects and achievements land one by one as pins and rows. Achievements are amber and pulse. Each of the four countries has its own colour. The rail (city and country) stays pinned to the bottom and sinks away as the section ends, and older milestones fold away upwards to make room for new ones. |
| **Skills** | A two-sided graph: skills on one side, all projects on the other. Point at a skill to draw its edges to the projects that used it, or at a project to light the skills it took. Untouched, it walks through the skills by itself. |
| **Motto** | "Good models explain themselves." Break it sets the learning rate to 10: the letters diverge and fly apart, the loss climbs to NaN and errors stack up, and the page holds still until you press Fix it (or Esc). Then every letter descends home and the loss converges. |
| **Contact** | Availability, email (click to copy), LinkedIn, GitHub, CV, and a contact card, all on one screen. The robot lands on the card and, as you scroll, its dots spread into a dot-matrix portrait before the photo comes through; scroll back up and the photo condenses into the robot again. |
| **Robot** | The small robot from the intro lives in the bottom-right corner. It takes a few steps out of its corner now and then, and lifts off on two small jets while the page scrolls (arms up, feet dangling), landing with a squash when the scroll settles. Head, antenna, arms and body sit on soft springs, so every move follows through. It reacts as each section starts (a hop, a face, "hi!", "!!", "??"), perches beside the motto and gets dizzy when it breaks, and ends its trip on the contact card. |

**All projects** (`/projects`): every project as one row, with its question, one result and its links.

**Project pages** (`/work/[slug]`): overview → **live demo** → how it works → results (with evidence) → key decisions → limitations → next project.

**30-second overview**: a one-screen recruiter summary.

## Look and motion
- **Living background:** a slow, domain-warped fog with drifting dust and a soft light that follows the pointer; its colour and light move with each section. One low-resolution WebGL2 pass at ~30 fps.
- **Grade:** two themes, switched from the icon at the top right (the new theme floods out from it). Dark: cold steel-teal blacks with one warm amber accent. Light: warm paper, near-black ink and a deeper amber that keeps AA contrast. Every canvas and shader (intro points, background fog, robot, map, contact portrait) has its own light colours; the intro's points glow additively on dark and read like ink on light.
- **Music:** an equalizer button at the top right plays Satie's Gymnopédie No. 1 (Robin Alciatore, public domain via Musopen). It never autoplays, fades in and out, and pauses while the tab is hidden.
- **Type:** Mona Sans, heavy and expanded for display, never thin, no italics. Geist Mono for labels.
- **Motion:** Lenis smooth scroll; headings rise word by word; numbers roll; skills stagger in; project art has scroll parallax; the cursor opens into a ring over anything clickable and a labelled disc over cards and the name.
- **Transitions:** every link that leaves a page closes a two-bar shutter and opens it on the next page, including nav links from a project page back to a home section. Switching language closes the same shutter while the language name rolls from *English* to *Deutsch*.

## Engineering
Next.js 16 (App Router, static export to GitHub Pages) · React 19 · TypeScript · Tailwind CSS v4 · Motion · Lenis · raw WebGL2. No three.js, no chart libraries: the demos are hand-written canvas, SVG and WebCrypto.

- **Performance:** the hero is one WebGL2 draw: every position (cloud, four shapes, name, robot) lives in one static buffer and the shader blends them by time, so the CPU only updates a few uniforms; the loop pauses off-screen and software renderers get the still name; reduced motion gets the static name; demos are code-split and pause off-screen; scenes write styles directly from one rAF-throttled scroll handler each.
- **Accessibility:** under `prefers-reduced-motion` the intro countdown, smooth scroll, background motion and scrubbed animation are off and content is simply shown. Real headings and buttons throughout, skip link, visible focus, ARIA live regions in the demos, and a full screen-reader list behind the journey map.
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
- `src/content/film.ts`: project order (`season`; the first `HIGHLIGHTS` of them are on the main page) and the journey milestones (dates from the CV, newer projects from their repositories); `public/map-dots.json`: land points for the journey map
- `src/lib/shutter.ts`: `WORLD.linked` puts the 3D world's button and menu entry back (the page itself is always built at `/world/`)
- `src/content/de.ts`: German prose. UI strings sit next to their markup as `t('English', 'Deutsch')`.

## Structure
```
src/app/                 routes: home, /projects, /work/[slug], /world, 404, OG image, sitemap, robots
src/components/film/     the sections: TitleSequence + ShapeCloud (intro), Logline (about), Season +
                         KeyArt (projects), Journey (journey map), Credits
                         (skills), Motto, PostCredits + ContactCard (contact), AllProjects (/projects), Episode (project page), Nav, Reveal
src/components/system/   Ambient (background), SmoothScroll (Lenis), Cursor, Curtain (shutter), Companion (robot)
src/demos/               the seven playable demos
src/lib/                 i18n, scroll progress, timecode/clock, theme tokens for canvas
```
