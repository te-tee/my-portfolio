// Single source of truth for personal content. Everything here comes from the CV
// (public/resume/PhyoWaiLin_CV.pdf) or the project READMEs on GitHub.

export const profile = {
  name: 'Phyo Wai Lin',
  short: 'Phyo',
  role: 'Data Analytics × AI & Machine Learning Engineer',
  location: 'Hildesheim, Germany',
  timezone: 'Europe/Berlin',
  // Check: availability line shown in the hero and the 30-second view.
  availability: 'Open to working-student roles, internships & thesis projects',
  headline: ['I build systems that', 'show their evidence.'],
  intro:
    'MSc Data Analytics student at Universität Hildesheim with a Distinction BSc in Cyber Security. I work where machine learning, security and explainability meet: linkable ring signatures in C++, telemetry fault detectors, release-risk engines and AR safety training. Every claim on this page links to its proof.',
  email: 'phyowailin1718@gmail.com',
  github: 'https://github.com/te-tee',
  linkedin: 'https://www.linkedin.com/in/phyo-wai-lin',
  cv: '/resume/PhyoWaiLin_CV.pdf',
  photo: '/images/phyo.jpg',
  site: 'https://te-tee.github.io/my-portfolio',
};

export type Proof = { value: string; label: string; href?: string; source?: string };

export const proofs: Proof[] = [
  { value: '84.88', label: 'WAM · BSc Cyber Security, Distinction', source: 'CV', href: '/resume/PhyoWaiLin_CV.pdf' },
  { value: '3rd', label: 'Smart City Future Hackathon 2026', source: 'repo', href: 'https://github.com/te-tee/Procurement-AI-Agent' },
  { value: '0.0', label: 'false alarms per clean run · Telltale', source: 'benchmark', href: 'https://te-tee.github.io/Telltale/' },
  { value: '29/29', label: 'AR physics & UX tests pass · Umbra', source: 'tests', href: 'https://github.com/te-tee/Umbra' },
  { value: '8 ≈ 256', label: 'random trials vs grid · HPO seminar', source: 'CV', href: '/resume/PhyoWaiLin_CV.pdf' },
];

export type TimelineItem = {
  when: string;
  title: string;
  org: string;
  kind: 'edu' | 'award' | 'research';
  detail?: string;
  highlight?: string;
};

export const journey: TimelineItem[] = [
  {
    when: 'Nov 2026',
    title: '3rd Place · Smart City Future Hackathon',
    org: 'Hi Zukunft (Stadt.Labor Hildesheim) & Metropolregion Hannover',
    kind: 'award',
    detail: 'Explainable AI assistant for municipal procurement, built in 48 hours with human-in-the-loop oversight.',
  },
  {
    when: 'Nov 2026',
    title: 'Lower Saxony State Scholarship',
    org: 'Universität Hildesheim & Lower Saxony Ministry for Science and Culture',
    kind: 'award',
    detail: 'Awarded to high-achieving students based on academic merit.',
  },
  {
    when: 'Oct – Dec 2026',
    title: 'Seminar: Random Search for Hyperparameter Optimization',
    org: 'Universität Hildesheim',
    kind: 'research',
    detail: 'Reviewed Bergstra & Bengio (JMLR 2012) against TPE, SMAC, Hyperband, BOHB and overtuning; reimplemented the core experiment.',
  },
  {
    when: 'Apr 2026 – now',
    title: 'M.Sc. Data Analytics',
    org: 'Universität Hildesheim, Germany',
    kind: 'edu',
  },
  {
    when: 'Sep 2024',
    title: "Dean's Merit Award",
    org: 'University of Wollongong',
    kind: 'award',
    detail: 'For WAM ≥ 85 in 2024.',
  },
  {
    when: 'Oct 2022 – Sep 2024',
    title: 'B.Comp.Sc. Cyber Security · Distinction',
    org: 'University of Wollongong (Singapore campus)',
    kind: 'edu',
    highlight: 'WAM 84.88 / 100',
  },
  {
    when: 'Sep 2022',
    title: 'Certificate of Commendation',
    org: 'Singapore Institute of Management',
    kind: 'award',
  },
  {
    when: 'Oct 2021 – Sep 2022',
    title: 'Diploma in Information Technology',
    org: 'Singapore Institute of Management',
    kind: 'edu',
    highlight: 'CGPA 3.875 / 4',
  },
];

export type SkillGroup = { name: string; skills: { name: string; projects?: string[] }[] };

// `projects` are slugs from projects.ts: hovering a skill lights up where it was used.
export const skillGroups: SkillGroup[] = [
  {
    name: 'Machine learning & data',
    skills: [
      { name: 'Python', projects: ['telltale', 'procurement', 'hpo', 'electsg'] },
      { name: 'scikit-learn', projects: ['telltale', 'hpo'] },
      { name: 'Gradient boosting + SHAP', projects: ['telltale'] },
      { name: 'Conformal prediction', projects: ['telltale'] },
      { name: 'PyTorch' },
      { name: 'TensorFlow / Keras' },
      { name: 'JAX' },
      { name: 'Pandas / NumPy', projects: ['telltale', 'hpo'] },
      { name: 'R' },
      { name: 'LLM agents', projects: ['procurement', 'asked-and-answered', 'flashback'] },
      { name: 'Vector databases' },
      { name: 'MPI' },
    ],
  },
  {
    name: 'Security & cryptography',
    skills: [
      { name: 'Linkable ring signatures', projects: ['electsg'] },
      { name: 'RingCT', projects: ['electsg'] },
      { name: 'HMAC hash chains', projects: ['flashback'] },
      { name: 'Network & system security' },
      { name: 'Web security', projects: ['procurement'] },
    ],
  },
  {
    name: 'Engineering',
    skills: [
      { name: 'JavaScript', projects: ['asked-and-answered', 'flashback'] },
      { name: 'TypeScript', projects: ['umbra'] },
      { name: 'React', projects: ['asked-and-answered', 'flashback'] },
      { name: 'C++', projects: ['electsg'] },
      { name: 'Streamlit', projects: ['telltale', 'procurement'] },
      { name: 'Atlassian Forge', projects: ['asked-and-answered', 'flashback'] },
      { name: 'Lens Studio (AR)', projects: ['umbra'] },
      { name: 'Django', projects: ['electsg'] },
      { name: 'SQL / PostgreSQL', projects: ['procurement', 'electsg'] },
      { name: 'Java' },
      { name: 'Docker', projects: ['procurement'] },
      { name: 'Git' },
      { name: 'Linux' },
    ],
  },
];

export const languages = [
  { name: 'Burmese', level: 'Native' },
  { name: 'English', level: 'C1–C2' },
  { name: 'German', level: 'A2 · learning' },
];
