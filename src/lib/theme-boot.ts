/**
 * Runs before first paint (inlined in <head>) so there is never a flash of the wrong theme.
 * Light is the default for everyone; a visitor's own toggle is remembered under 'theme-v2'.
 */
export const THEME_KEY = 'theme-v2';
export const themeBootScript = `try{var t=localStorage.getItem('${'theme-v2'}');document.documentElement.dataset.theme=t==='dark'?'dark':'light'}catch(e){document.documentElement.dataset.theme='light'}`;

/** Same idea for the language: English by default, a visitor's own choice is remembered under 'lang' (see lib/i18n.ts). */
export const langBootScript = `try{if(localStorage.getItem('lang')==='de')document.documentElement.lang='de'}catch(e){}`;
