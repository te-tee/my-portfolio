// The world of the site: a night, a lake of lanterns, and a field guide of six invisible things.
// Each chapter names the invisible thing a project makes visible. Every line here is a reframing of
// facts already in projects.ts (README / CV); nothing new is claimed.

export type Bi = { en: string; de: string };

export type Chapter = {
  slug: string; // project slug
  numeral: string;
  thing: Bi; // the invisible thing
  seen: Bi; // what makes it visible
  aside?: Bi; // optional twist line
};

export const chapters: Chapter[] = [
  {
    slug: 'telltale',
    numeral: 'I',
    thing: { en: 'A sensor that lies', de: 'Ein Sensor, der lügt' },
    seen: {
      en: 'Redundant channels cross-checked with robust z-scores, and a CUSUM on brake gain.',
      de: 'Redundante Kanäle, abgeglichen mit robusten z-Scores, und ein CUSUM auf der Bremswirkung.',
    },
  },
  {
    slug: 'flashback',
    numeral: 'II',
    thing: { en: 'A warning already written down', de: 'Eine Warnung, die längst aufgeschrieben ist' },
    seen: {
      en: 'Eight explicit rules over past incidents, postmortems and runbooks, and a signed ledger of every accepted risk.',
      de: 'Acht explizite Regeln über vergangene Vorfälle, Postmortems und Runbooks, und ein signiertes Register jedes akzeptierten Risikos.',
    },
  },
  {
    slug: 'umbra',
    numeral: 'III',
    thing: { en: 'Radiation scattering through a room', de: 'Strahlung, die sich im Raum verteilt' },
    seen: {
      en: 'An AR dose field drawn on the real floor, at real scale, from one pure dose() function.',
      de: 'Ein AR-Dosisfeld auf dem echten Boden, in echtem Maßstab, berechnet von einer reinen dose()-Funktion.',
    },
  },
  {
    slug: 'electsg',
    numeral: 'IV',
    thing: { en: 'A voter who must stay hidden', de: 'Wer wählt, muss verborgen bleiben' },
    seen: {
      en: 'Linkable ring signatures: the ballot stays anonymous, but a second vote from the same key is caught.',
      de: 'Verknüpfbare Ringsignaturen: Der Stimmzettel bleibt anonym, aber eine zweite Stimme mit demselben Schlüssel fällt auf.',
    },
    aside: {
      en: 'The one chapter where the goal is to keep something in the dark.',
      de: 'Das einzige Kapitel, in dem etwas im Dunkeln bleiben soll.',
    },
  },
  {
    slug: 'procurement',
    numeral: 'V',
    thing: { en: 'The reasons behind a decision', de: 'Die Gründe hinter einer Entscheidung' },
    seen: {
      en: 'A written justification for every score, reviewed by a caseworker who makes the call.',
      de: 'Eine schriftliche Begründung für jede Bewertung, geprüft von Sachbearbeitenden, die entscheiden.',
    },
  },
  {
    slug: 'hpo',
    numeral: 'VI',
    thing: { en: 'A dimension that barely matters', de: 'Eine Dimension, die kaum zählt' },
    seen: {
      en: 'Random search, reimplemented over 2000 repetitions: 8 random trials matched a 256-trial grid.',
      de: 'Random Search, nachimplementiert mit 2000 Wiederholungen: 8 zufällige Versuche erreichten ein 256er-Gitter.',
    },
  },
];

export const chapterFor = (slug: string) => chapters.find((c) => c.slug === slug);

/** Places on the route, chronological. Coordinates are city centres (Myanmar: country centre). */
export const places = [
  { id: 'mm', name: { en: 'Myanmar', de: 'Myanmar' }, lon: 95.9, lat: 21.9 },
  { id: 'sg', name: { en: 'Singapore', de: 'Singapur' }, lon: 103.82, lat: 1.35 },
  { id: 'de', name: { en: 'Hildesheim', de: 'Hildesheim' }, lon: 9.95, lat: 52.15 },
] as const;
