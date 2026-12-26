// The film layer: how the facts in site.ts / projects.ts are presented as a feature presentation.
// Every date, grade and award here comes from the CV (public/resume/PhyoWaiLin_CV.pdf); projects newer than the CV
// take their dates from their repository. Nothing new is claimed.

export type Bi = { en: string; de: string };

/**
 * Running order of all projects (slugs from projects.ts): the numbers on the site, the projects page and "next project".
 * The first HIGHLIGHTS of them are shown on the main page and in the 30-second overview, so moving a slug up
 * highlights it.
 */
export const season = ['asked-and-answered', 'flashback', 'telltale', 'procurement', 'umbra', 'hpo', 'electsg'] as const;
export const HIGHLIGHTS = 4;

/** Journey milestones. Dates as decimal years. */
export type Clip = {
  track: 'edu' | 'work' | 'award';
  start: number;
  end: number;
  title: Bi;
  org: Bi;
  place: 'mm' | 'sg' | 'de';
  note?: Bi;
  slug?: string;
};
const d = (y: number, m: number, day = 1) => y + (m - 1) / 12 + (day - 1) / 365;

export const clips: Clip[] = [
  { track: 'edu', start: d(2021, 10), end: d(2022, 9, 30), title: { en: 'Diploma in Information Technology', de: 'Diploma in Information Technology' }, org: { en: 'Singapore Institute of Management', de: 'Singapore Institute of Management' }, place: 'sg', note: { en: 'CGPA 3.875 / 4', de: 'CGPA 3,875 / 4' } },
  { track: 'award', start: d(2022, 9, 28), end: d(2022, 9, 28), title: { en: 'Certificate of Commendation', de: 'Certificate of Commendation' }, org: { en: 'Singapore Institute of Management', de: 'Singapore Institute of Management' }, place: 'sg' },
  { track: 'edu', start: d(2022, 10), end: d(2024, 9, 30), title: { en: 'BSc Computer Science (Cyber Security)', de: 'BSc Informatik (Cyber Security)' }, org: { en: 'University of Wollongong, Singapore', de: 'University of Wollongong, Singapur' }, place: 'sg', note: { en: 'WAM 84.88 / 100 · Distinction', de: 'WAM 84,88 / 100 · mit Auszeichnung' } },
  { track: 'work', start: d(2024, 1), end: d(2024, 3, 31), title: { en: 'Movie Recommender System', de: 'Film-Empfehlungssystem' }, org: { en: 'Team of 6 · MovieLens 20M · R', de: '6er-Team · MovieLens 20M · R' }, place: 'sg', note: { en: 'RMSE 0.778 with tuned SGD matrix factorisation', de: 'RMSE 0,778 mit getunter SGD-Matrixfaktorisierung' } },
  { track: 'work', start: d(2024, 4), end: d(2024, 9, 28), title: { en: 'ElectSG', de: 'ElectSG' }, org: { en: 'Capstone · backend lead · team of 5', de: 'Abschlussprojekt · Backend-Lead · 5er-Team' }, place: 'sg', note: { en: 'Graded Distinction, 80 / 100', de: 'Note: mit Auszeichnung, 80 / 100' }, slug: 'electsg' },
  { track: 'award', start: d(2024, 9, 30), end: d(2024, 9, 30), title: { en: 'Dean’s Merit Award', de: 'Dean’s Merit Award' }, org: { en: 'University of Wollongong', de: 'University of Wollongong' }, place: 'sg', note: { en: 'WAM ≥ 85 in 2024', de: 'WAM ≥ 85 im Jahr 2024' } },
  { track: 'edu', start: d(2026, 4), end: d(2026, 12, 31), title: { en: 'MSc Data Analytics', de: 'M.Sc. Data Analytics' }, org: { en: 'Universität Hildesheim', de: 'Universität Hildesheim' }, place: 'de', note: { en: 'Ongoing', de: 'Laufend' } },
  { track: 'work', start: d(2026, 10, 13), end: d(2026, 12, 8), title: { en: 'Seminar: Random Search for HPO', de: 'Seminar: Random Search für HPO' }, org: { en: 'Universität Hildesheim', de: 'Universität Hildesheim' }, place: 'de', note: { en: '8 random trials matched a 256-trial grid', de: '8 zufällige Versuche erreichten ein 256er-Gitter' }, slug: 'hpo' },
  { track: 'award', start: d(2026, 11, 14), end: d(2026, 11, 14), title: { en: 'Lower Saxony State Scholarship', de: 'Stipendium des Landes Niedersachsen' }, org: { en: 'Universität Hildesheim & MWK', de: 'Universität Hildesheim & MWK' }, place: 'de' },
  { track: 'work', start: d(2026, 11, 20), end: d(2026, 11, 21), title: { en: 'Procurement Trust Agent', de: 'Procurement Trust Agent' }, org: { en: 'Smart City Future Hackathon · 48 h', de: 'Smart City Future Hackathon · 48 h' }, place: 'de', slug: 'procurement' },
  { track: 'award', start: d(2026, 11, 21), end: d(2026, 11, 21), title: { en: '3rd Place · Smart City Future Hackathon', de: '3. Platz · Smart City Future Hackathon' }, org: { en: 'Hi Zukunft & Metropolregion Hannover', de: 'Hi Zukunft & Metropolregion Hannover' }, place: 'de' },
  { track: 'work', start: d(2026, 11, 27), end: d(2026, 12, 10), title: { en: 'Telltale', de: 'Telltale' }, org: { en: 'Explainable anomaly detection', de: 'Erklärbare Anomalieerkennung' }, place: 'de', slug: 'telltale' },
  { track: 'work', start: d(2026, 12, 1), end: d(2026, 12, 31), title: { en: 'Flashback', de: 'Flashback' }, org: { en: 'Atlassian Codegeist 2026', de: 'Atlassian Codegeist 2026' }, place: 'de', slug: 'flashback' },
  { track: 'work', start: d(2026, 12, 15), end: d(2026, 12, 22), title: { en: 'Asked & Answered', de: 'Asked & Answered' }, org: { en: 'Atlassian Codegeist 2026', de: 'Atlassian Codegeist 2026' }, place: 'de', slug: 'asked-and-answered' },
];

export const placeName: Record<Clip['place'], Bi> = {
  mm: { en: 'Myanmar', de: 'Myanmar' },
  sg: { en: 'Singapore', de: 'Singapur' },
  de: { en: 'Hildesheim, Germany', de: 'Hildesheim, Deutschland' },
};
