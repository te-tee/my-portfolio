// Project case studies. Facts come from the CV and each repo's README;
// every metric carries the source a reviewer can check.

export type DemoKey = 'telltale' | 'flashback' | 'umbra' | 'electsg' | 'procurement' | 'hpo';

export type Metric = { value: string; label: string; source: string; href?: string };

export type Project = {
  slug: string;
  title: string;
  kicker: string; // event / context
  hook: string; // the one question the project answers
  summary: string;
  when: string;
  role?: string;
  badge?: string; // award or distinction
  accent: string;
  stack: string[];
  problem: string[];
  approach: { title: string; body: string }[];
  metrics: Metric[];
  decisions: { title: string; why: string }[];
  limits: string[];
  links: { label: string; href: string }[];
  video?: string; // YouTube id
  demo?: DemoKey;
  demoHint?: string;
  featured: boolean;
};

export const projects: Project[] = [
  {
    slug: 'telltale',
    title: 'Telltale',
    kicker: 'Explainable anomaly detection · vehicle telemetry',
    hook: 'Is the sensor lying, or is the physics changing?',
    summary:
      'A detector that tells a broken instrument from a vehicle that really changed, explains the rule behind each verdict and shows what the signal should have read.',
    when: 'Nov – Dec 2026',
    accent: '#ff6a3d',
    stack: ['Python', 'CUSUM', 'Robust z-scores', 'Gradient boosting', 'SHAP', 'Conformal prediction', 'Streamlit', 'Plotly', 'comma2k19'],
    problem: [
      'A flat line or a sudden drop in one channel means two opposite things: the instrument broke (replace the sensor, the vehicle is fine), or the vehicle changed (the brakes are fading).',
      'Raw-value thresholds cannot tell them apart. Telltale cross-checks redundant channels instead.',
    ],
    approach: [
      { title: 'Cross-check redundant channels', body: 'If three speed sources agree and one does not, the odd one out is lying. Residuals use robust z-scores with per-detector floors from config.' },
      { title: 'Track the physics', body: 'A CUSUM follows brake gain per braking event. If every sensor agrees but the bike slows less per bar of pressure, the physics shifted.' },
      { title: 'Classify and explain', body: 'A rule classifier is the baseline. One binary gradient-boosted tree per label can replace it, so SHAP TreeExplainer works. A split-conformal band shows the expected signal.' },
      { title: 'Ship the evidence', body: 'An offline HTML dossier per incident, a Streamlit replay inspector, a CLI, and a published "what it got wrong" page built from the benchmark.' },
    ],
    metrics: [
      { value: '71.6%', label: 'detection precision on 60 held-out runs', source: 'benchmark', href: 'https://te-tee.github.io/Telltale/' },
      { value: '0.0', label: 'false incidents per clean run', source: 'benchmark', href: 'https://te-tee.github.io/Telltale/' },
      { value: '90.8%', label: 'conformal band coverage (target 90%)', source: 'benchmark', href: 'https://te-tee.github.io/Telltale/' },
      { value: '100%', label: 'sensor vs. physical separation (n = 48)', source: 'README', href: 'https://github.com/te-tee/Telltale' },
    ],
    decisions: [
      { title: 'One pure analyze() function', why: 'The CLI, dossier, inspector and benchmark all go through the same path, so no screen can disagree with the numbers.' },
      { title: 'Numbers are generated, never typed', why: '`make bench` writes the benchmark and `make readme` fills the results block. A typo cannot inflate a result.' },
      { title: 'Split by run seed, not by window', why: 'Windows from the same run are correlated. Splitting by seed keeps the test set honest.' },
    ],
    limits: [
      'Physical faults are only visible while braking, so they lose at IoU 0.5 but are seen with any overlap.',
      'GBT and rules tie on fault-type macro-F1 within the noise of a small test set.',
      'On real comma2k19 data the injected faults are blatant: it shows the cross-checks work on real signals, not that subtle faults are caught.',
    ],
    links: [
      { label: 'Dossier', href: 'https://te-tee.github.io/Telltale/' },
      { label: 'Inspector', href: 'https://telltale.streamlit.app/' },
      { label: 'GitHub', href: 'https://github.com/te-tee/Telltale' },
    ],
    demo: 'telltale',
    demoHint: 'Inject a sensor dropout or brake fade and watch the detector decide.',
    featured: true,
  },
  {
    slug: 'flashback',
    title: 'Flashback',
    kicker: 'Atlassian Codegeist 2026 · release-risk engine for Jira',
    hook: 'What do we already know that says this could break, and who accepted that risk?',
    summary:
      'A pre-release check inside Jira that turns past incidents, postmortems and runbooks into one verdict per change, backtests itself on your own history, and keeps a tamper-evident record of every accepted risk.',
    when: 'Dec 2026 – now',
    badge: 'Codegeist 2026',
    accent: '#ffc65c',
    stack: ['TypeScript', 'React', 'Atlassian Forge', 'Jira · JSM · Confluence', 'Rovo agent', 'MCP server', 'HMAC-SHA256'],
    problem: [
      'Most outages come from changes, and the warning signs are usually already written down: "this area broke 40 days ago", "re-check the seat hold before resale".',
      'Reviewers see the code, not that context. It is scattered across Jira, JSM and Confluence. When a risk is waved through, nobody records who decided it was acceptable.',
    ],
    approach: [
      { title: 'Eight explicit rules', body: 'Active fire, unfinished dependency, lesson broken, owner not involved, stale runbook, no rollback plan and more. Any must-fix → Blocked, any should → Ship with care.' },
      { title: 'Prove it first: the timeline', body: 'Drag back to any day and the map rebuilds with only what the team knew then. A what-if panel recomputes recall and precision as you change rules.' },
      { title: 'Lessons that check themselves', body: 'End a postmortem lesson with `guard: seat_hold_minutes >= 5` and any later change setting a lower value is Blocked, with the line quoted.' },
      { title: 'Accountable risk', body: 'Accepting a risk needs a written reason and becomes a decision record, HMAC-signed and chained to the previous entry. Edit one behind the app’s back and the chain breaks.' },
    ],
    metrics: [
      { value: '4 / 5', label: 'past incidents it would have flagged (recall 80%)', source: 'backtest', href: 'https://github.com/te-tee/Flashback' },
      { value: '8', label: 'explicit rules, each finding linked to evidence', source: 'README', href: 'https://github.com/te-tee/Flashback' },
      { value: '9', label: 'actions shared by the Rovo agent and MCP server', source: 'README', href: 'https://github.com/te-tee/Flashback' },
      { value: '0', label: 'egress: no remote backend, no external LLM', source: 'README', href: 'https://github.com/te-tee/Flashback' },
    ],
    decisions: [
      { title: 'Rules decide, AI explains', why: 'The AI cannot add, drop or soften a finding. A verdict you can audit beats a clever one you cannot.' },
      { title: 'Signed, chained ledger', why: 'Accepted risks are HMAC-signed with a key only the app holds. Forged entries stop counting instead of silently passing.' },
      { title: 'Fail open on the release gate', why: 'If Flashback itself errors, it never blocks a release. A safety tool must not become the outage.' },
    ],
    limits: [
      'Precision is 40% on the demo history: it over-warns rather than misses, by design.',
      'Guards only read `key = number` lines. No AI interprets prose, which keeps it predictable but narrow.',
    ],
    links: [
      { label: 'Live demo', href: 'https://te-tee.github.io/Flashback/' },
      { label: 'GitHub', href: 'https://github.com/te-tee/Flashback' },
    ],
    demo: 'flashback',
    demoHint: 'Drag back in time to see what the team knew, then try to forge the ledger.',
    featured: true,
  },
  {
    slug: 'umbra',
    title: 'Umbra',
    kicker: 'Learn AR with SPECS · Snap Spectacles lens',
    hook: 'Shields only work in their shadow. Can a nurse see the shadow?',
    summary:
      'An AR lens that teaches new cath-lab nurses where to stand: a virtual cardiologist runs an angiogram while X-ray scatter blooms on the real floor, at real scale.',
    when: '2026',
    accent: '#ff5fb0',
    stack: ['TypeScript', 'Lens Studio 5.25', 'Snap Spectacles', 'Speech-to-text', 'LEAF tests'],
    problem: [
      'Every press of the X-ray pedal scatters radiation into the room. You cannot see it, and your dosimeter badge tells you a month later.',
      'The cardiologist has three fixed shields. The nurse has one rolling shield, and holding the patient’s hand pulls her out of its shadow. When the C-arm swings, the hot side swings onto the nurse.',
    ],
    approach: [
      { title: 'One pure dose() function', body: '`dose(x, z, state)` drives the floor, ring, trail, debrief, coach and tests. The tube side is hotter, inverse square applies beyond ~1 m, cine ≫ fluoro.' },
      { title: 'Stand in it', body: 'On glasses the field is on the floor you walk on. Where you put your feet is the lesson.' },
      { title: 'Learn → Debrief → Replay → Assess', body: 'A debrief compares your dose with standing at the bed. A replay walks your run again. Assess hides the field: just the doctor’s cues and your memory.' },
    ],
    metrics: [
      { value: '29 / 29', label: 'LEAF scenario tests pass in preview', source: 'tests', href: 'https://github.com/te-tee/Umbra' },
      { value: '¼', label: 'dose at 2× distance, computed from dose()', source: 'README', href: 'https://github.com/te-tee/Umbra' },
      { value: '≥ 80%', label: 'dose cut inside the shield’s shadow', source: 'README', href: 'https://github.com/te-tee/Umbra' },
    ],
    decisions: [
      { title: 'Relative units only, never µSv', why: 'Numbers change from lab to lab. The rules do not. It is a teaching model, not a dosimeter.' },
      { title: 'Figures computed, not drawn', why: 'The floor map and inverse-square plot are rendered from dose() itself, so the docs cannot drift from the code.' },
    ],
    limits: [
      'Not yet tested on a device: no Spectacles were available, so comfort and real hand tracking are unverified.',
      'No behaviour-change evidence yet. A pre/post badge or quiz study would test it.',
    ],
    links: [
      { label: 'Demo video', href: 'https://youtu.be/BUvIndKWQ-k' },
      { label: 'GitHub', href: 'https://github.com/te-tee/Umbra' },
    ],
    video: 'BUvIndKWQ-k',
    demo: 'umbra',
    demoHint: 'Drag the nurse and the shield. Swing the C-arm. Watch your dose.',
    featured: true,
  },
  {
    slug: 'electsg',
    title: 'ElectSG',
    kicker: 'Capstone · privacy-preserving e-voting',
    hook: 'Can a vote be anonymous and still impossible to cast twice?',
    summary:
      'An e-voting system that keeps every ballot anonymous yet blocks double voting, built on the linkable ring signatures from Monero’s RingCT. I worked through the full whitepaper, implemented parts of its math in C++, designed the database schema and built most of the Django backend.',
    when: 'Apr – Sep 2024',
    role: 'Backend lead · database schema · team of 5',
    badge: 'Distinction',
    accent: '#b69cff',
    stack: ['C++', 'Linkable ring signatures', 'RingCT', 'Python', 'Django', 'PostgreSQL', 'gRPC'],
    problem: [
      'Elections need two things that pull against each other: nobody may learn who cast a ballot, and nobody may vote twice.',
    ],
    approach: [
      { title: 'Ring signatures', body: 'A voter signs on behalf of a ring of eligible voters from the same district. The verifier knows the signer is one of them, never which.' },
      { title: 'Linkability', body: 'Each signature carries a key image derived from the signer’s private key. Two ballots from the same key share it, so the second is rejected without revealing who.' },
      {
        title: 'A schema that keeps voters and ballots apart',
        body: 'I designed the database. Voter identities (hashed personal data plus a public key) live in one table; voting coins and vote records reference only a district. No foreign key leads from a person to a ballot, and the key image is the vote record’s primary key, so the database itself refuses a second vote.',
      },
      {
        title: 'Django backend, C++ crypto service',
        body: 'I built most of the Django backend: accounts and roles, districts, candidates, election phases and the voting flow. The team’s C++ service holds the RingCT cryptography behind gRPC; I contributed parts of its math.',
      },
    ],
    metrics: [
      { value: '80 / 100', label: 'capstone grade · Distinction', source: 'CV', href: '/resume/PhyoWaiLin_CV.pdf' },
      { value: '6 mo', label: '5-person team, led the backend', source: 'CV', href: '/resume/PhyoWaiLin_CV.pdf' },
    ],
    decisions: [
      { title: 'Read the whole paper first', why: 'I worked through the full RingCT whitepaper before writing any of the math. Implementing it is the difference between using crypto and understanding it.' },
      {
        title: 'Unlinkability in the schema, not just the crypto',
        why: 'Ring signatures hide the signer, but one foreign key from ballot to voter would undo that. Ballots are keyed only by district and key image, so no query path joins the two.',
      },
    ],
    limits: [
      'Academic capstone, not audited.',
      'Voting-coin records are not shuffled yet, so insertion order could hint at which voter received which coin (a TODO in the code).',
      'The election authority generates and holds every voter’s keys, so it has to be trusted.',
    ],
    links: [{ label: 'GitHub', href: 'https://github.com/te-tee/ElectSG' }],
    demo: 'electsg',
    demoHint: 'Cast a ballot inside the ring, then try to vote twice.',
    featured: true,
  },
  {
    slug: 'procurement',
    title: 'Procurement Trust Agent',
    kicker: 'Smart City Future Hackathon 2026 · 48 hours',
    hook: 'Can AI speed up public procurement without taking the decision away from people?',
    summary:
      'A human-in-the-loop assistant for municipal procurement: it checks requests against budget and supplier register, generates the right forms, and scores bids with justifications a caseworker reviews before deciding.',
    when: 'Nov 2026',
    role: 'Co-builder',
    badge: '3rd Place',
    accent: '#7ef0b4',
    stack: ['Python', 'Streamlit', 'Gemini API', 'SQLite', 'Docker', 'unittest'],
    problem: [
      'Municipal procurement is slow, form-heavy and has to be auditable. A black-box AI decision is not acceptable in public administration.',
    ],
    approach: [
      { title: 'Intake & dynamic forms', body: 'Requests are checked against a mock budget and supplier register and turned into the right forms.' },
      { title: 'Multi-criteria bid scoring', body: 'Bids are scored per criterion with a written justification for each score.' },
      { title: 'Caseworker decides', body: 'Every evaluation is reviewed by a person before any decision. A help assistant knows only the manual and the process steps, and cannot change anything.' },
    ],
    metrics: [
      { value: '3rd', label: 'place · Smart City Future Hackathon 2026', source: 'CV', href: '/resume/PhyoWaiLin_CV.pdf' },
      { value: '48 h', label: 'from challenge to working prototype', source: 'CV', href: '/resume/PhyoWaiLin_CV.pdf' },
      { value: '0', label: 'secrets in the Docker image (verified by check)', source: 'README', href: 'https://github.com/te-tee/Procurement-AI-Agent' },
    ],
    decisions: [
      { title: 'Human in the loop by design', why: 'The AI justifies, the caseworker decides. That is what makes it usable in a public authority.' },
      { title: 'Tests mock Gemini', why: 'The suite runs with no API key or network and never touches the demo database.' },
    ],
    limits: ['A 48-hour prototype on mock data; the Kubernetes example is untested.'],
    links: [{ label: 'GitHub', href: 'https://github.com/te-tee/Procurement-AI-Agent' }],
    demo: 'procurement',
    demoHint: 'Re-weight the criteria. The ranking explains itself, but you decide.',
    featured: true,
  },
  {
    slug: 'hpo',
    title: 'Random vs. Grid Search',
    kicker: 'Seminar paper · Universität Hildesheim',
    hook: 'Why do 8 random trials match a 256-trial grid?',
    summary:
      'A critical review of Bergstra & Bengio (JMLR 2012) against later HPO work (TPE, SMAC, Hyperband, BOHB, overtuning), with the core experiment reimplemented.',
    when: 'Oct – Dec 2026',
    accent: '#5cc8ff',
    stack: ['Python', 'scikit-learn', 'RBF-SVM', 'Experiment design'],
    problem: [
      'Grid search spends most of its budget re-testing the same values of the hyperparameters that matter, because most hyperparameters barely matter.',
    ],
    approach: [
      { title: 'Low effective dimensionality', body: 'If only one of two axes matters, a 16×16 grid tests 16 distinct values of it. 16 random points test 16 too, for 1/16 of the cost.' },
      { title: 'Reimplement, then critique', body: 'RBF-SVM over 2000 repetitions, then the paper was placed against TPE, SMAC, Hyperband, BOHB and overtuning.' },
    ],
    metrics: [
      { value: '8 ≈ 256', label: 'random trials matched a full grid', source: 'CV', href: '/resume/PhyoWaiLin_CV.pdf' },
      { value: '2000', label: 'repetitions of the RBF-SVM experiment', source: 'CV', href: '/resume/PhyoWaiLin_CV.pdf' },
    ],
    decisions: [{ title: 'Repeat 2000 times', why: 'A single run of random search proves nothing. The distribution is the result.' }],
    limits: ['The interactive demo is an illustration of the argument, not the paper’s exact experiment.'],
    links: [],
    demo: 'hpo',
    demoHint: 'Same budget, two strategies. Race them.',
    featured: true,
  },
];

export const featured = projects.filter((p) => p.featured);
export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
