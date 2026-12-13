# Ideas

- **"Train it yourself" mode in the hero**: a small toggle that switches the learner between plain gradient descent, momentum and Adam on the same landscape, with their trails side by side.
  Why: turns the signature visual into a 5-second ML lesson that interviewers remember. Effort: S
- **Demo videos inline on case studies** (once the unlisted YouTube links exist): poster frame plus click-to-play, already supported via `video:` in `src/content/projects.ts`.
  Why: judges and recruiters who won't install anything still see each product working. Effort: S
- **German CV (Lebenslauf) PDF behind the DE toggle**: when the site is in German, the CV buttons serve a German, tabular Lebenslauf instead of the English PDF.
  Why: German HR expects a German Lebenslauf. It matches the toggle end to end, and recruiters notice that kind of detail. Effort: M
- **Auto-suggest German for German browsers**: if `navigator.language` starts with `de` and no choice is stored, show a small one-time "Auf Deutsch ansehen?" chip (English stays the default).
  Why: German recruiters find the translation without hunting for the toggle, and nothing switches without their consent. Effort: S
- **Soft landing note when a learner lands**: when sound is on, play a quiet piano note on each landing and a lower one when a learner converges, pitched by its final loss.
  Why: ties the Satie soundtrack to the visual, so the hero feels like one composed piece. Effort: S
- **Terrain made from real project data**: shape the landscape from an actual loss curve or an HPO search surface from one of the projects (e.g. the HPO demo), labelled "this is real".
  Why: the hero stops being decoration and becomes evidence, which is the site's whole thesis. Effort: M
- **Hero alternative, "Decoded"**: the name is generated letter by letter like a language model writing it, left to right. Beside each new letter a faint fan of the other candidates appears with probabilities, then fades; the chosen path brightens (P 0.91 → h 0.88 → y …). Hover a letter for its top-5 alternatives; click to re-sample it, it wobbles through them and lands back on the right one.
  Why: pure typography, very calm screen, instantly reads as AI. Effort: M
- **Hero alternative, "Learned, coarse to fine"**: a tiny coordinate network learns to draw the name live: a soft blob, then rough word shapes, then sharp edges (networks really learn low frequencies first). A thin loss curve along the bottom drops and flattens. Hover makes that patch of weights "forgotten" and re-learned.
  Why: shows training itself, honestly. Risk: looks close to the dropped denoising intro. Effort: M
- **Hero alternative, "Modular type"**: the name built from a few hundred flat geometric tiles (squares, quarter-circles, triangles) on a grid, like a bold modular typeface. Intro: a scattered pile that rotates, slides and snaps into place tile by tile. Hover tips tiles over to show a lit amber back face, then they flip back; drag pulls tiles out and they slide home; click scrambles a letter that reassembles.
  Why: the most graphic, studio-grade option, very smooth. Risk: less obviously ML. Effort: M
- **Hero alternative, "Tensor print"**: the name printed as a grid of small numbers (0.00–1.00) whose brightness is their own value, like an image tensor dumped to a data sheet. The cursor is a lens: numbers under it grow readable and the letters bend outward; a click runs a "convolution" pass that sweeps across and recomputes the numbers in a wave.
  Why: calm, precise, unmistakably data. Risk: the interaction is a lens, not a physical push and pull. Effort: M
