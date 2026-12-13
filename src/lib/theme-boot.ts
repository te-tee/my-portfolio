/** Runs before first paint (inlined in <head>). Dark unless the visitor chose light (lib/theme.ts). */
export const THEME_KEY = 'theme-v2';
export const themeBootScript = `try{document.documentElement.dataset.theme=localStorage.getItem('${THEME_KEY}')==='light'?'light':'dark'}catch(e){document.documentElement.dataset.theme='dark'}`;

/** English by default; a visitor's own choice is remembered under 'lang' (see lib/i18n.ts). */
export const langBootScript = `try{if(localStorage.getItem('lang')==='de')document.documentElement.lang='de'}catch(e){}`;

/** The film-leader countdown plays once per browser session and never under reduced motion. */
export const leaderBootScript = `try{if(!sessionStorage.getItem('leader-v4')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('leader');sessionStorage.setItem('leader-v4','1')}}catch(e){}`;
