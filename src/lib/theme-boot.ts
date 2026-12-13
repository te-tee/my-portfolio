/**
 * Runs before first paint (inlined in <head>).
 * The site is one night, so the theme is always dark (the closing section switches to dawn by itself).
 */
export const THEME_KEY = 'theme-v2';
export const themeBootScript = `document.documentElement.dataset.theme='dark';`;

/** English by default; a visitor's own choice is remembered under 'lang' (see lib/i18n.ts). */
export const langBootScript = `try{if(localStorage.getItem('lang')==='de')document.documentElement.lang='de'}catch(e){}`;

/**
 * The lantern-lighting intro plays once per browser session and never under reduced motion.
 * Pure CSS (html.intro), so the page never waits on JavaScript to become visible.
 */
export const introBootScript = `try{if(!sessionStorage.getItem('intro-v3')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('intro');sessionStorage.setItem('intro-v3','1')}}catch(e){}`;
