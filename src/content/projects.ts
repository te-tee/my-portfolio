// Project case studies. Facts come from the CV and each repo's README;
// every metric carries the source a reviewer can check.

export type DemoKey = 'asked-and-answered' | 'telltale' | 'flashback' | 'umbra' | 'electsg' | 'procurement' | 'hpo';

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
};

export const projects: Project[] = [
  {
    slug: 'asked-and-answered',
    title: 'Asked & Answered',
    kicker: 'Atlassian Codegeist 2026 · freedom of information requests in Jira',
    hook: 'Someone has asked this before. Where is the answer?',
    summary:
      'A Forge app for Jira Service Management and Confluence that spots when a freedom of information request has been answered before, question by question. It drafts the reply from the earlier answer and sends only what is new to the teams that hold it.',
    when: 'Dec 2026',
    badge: 'Codegeist 2026',
    accent: '#7fd6c2',
    stack: ['JavaScript', 'React', 'Atlassian Forge', 'Jira Service Management · Confluence', 'Concept matching (TF-IDF)', 'Forge LLMs (Claude)', 'Rovo agent', 'MCP server', 'Teamwork Graph'],
    problem: [
      'Anyone in the UK can ask a council for information, and the council has 20 working days to answer. In Barnet, a London borough, requests rose by almost half from 2022 to 2025, while on-time answers fell from 95.9% to 91.6%.',
      'Many of those questions had been answered before. The earlier answer exists, but it is not found in time, so an officer starts again from zero.',
    ],
    approach: [
      { title: 'Spot it, part by part', body: 'Each request is matched against every earlier answer the moment it arrives. "Parking fines" and "PCNs" count as one concept, and years are compared separately, so figures for 2024 never pass as 2025. Every match shows the words it matched on.' },
      { title: 'Draft, then ask only for what is new', body: 'The reply is written from the earlier answer, with a gap for each new part. Each gap goes to the team that holds it as a Jira sub-task, and the reply cannot be sent until the gaps are filled.' },
      { title: 'Nothing hidden goes out', body: 'Personal details are taken out before sending, and every Excel, Word, PDF or CSV file is opened first. A hidden sheet, a tracked change or words left under a black box stop it.' },
      { title: 'Publish it with proof', body: 'The answer goes on a public log with a fingerprint (a salted Merkle root), so anyone can check it is word for word what was sent. The next person sees it while typing, before they send a request.' },
    ],
    metrics: [
      { value: '36%', label: 'of real requests in Barnet had been answered before (29% to 42%)', source: 'study', href: 'https://github.com/te-tee/asked-and-answered/blob/main/docs/proof/SUMMARY.md' },
      { value: '6 in 10', label: 'confident matches are right by the strictest count; two people judging blind called 88% and 87% useful', source: 'study', href: 'https://github.com/te-tee/asked-and-answered/blob/main/docs/proof/PRECISION.md' },
      { value: '≈ £57k', label: 'a year back for Barnet if reuse saves half the time. An estimate, not a measured saving', source: 'estimate', href: 'https://github.com/te-tee/asked-and-answered/blob/main/docs/proof/SAVINGS.md' },
      { value: '0', label: 'egress: everything runs on Atlassian, the model included', source: 'README', href: 'https://github.com/te-tee/asked-and-answered' },
    ],
    decisions: [
      { title: 'Rules match, AI checks', why: 'The matcher is deterministic and explains itself. Claude, running on Atlassian, only checks which parts an earlier answer covers. If the model is unavailable, every screen still works.' },
      { title: 'Write the test down first', why: 'How repeats would be counted on the two councils’ real logs was fixed before the test was run: 36% in Barnet, 20% in Camden. Every judged pair is published, including the weaker results.' },
      { title: 'The app suggests, the officer sends', why: 'A match can be wrong. So the app never sends a reply on its own.' },
    ],
    limits: [
      'No council uses it yet. The saving is estimated from published hours and pay rates, and how much time reuse saves is an assumption.',
      'The samples behind the match rates were judged by an AI model from titles and dates. Two people then checked 100 pairs blind and called more of them useful, so the stricter figures are quoted.',
      'The council in the app’s demo is fictional. The figures come from the published logs of Barnet and Camden.',
    ],
    links: [
      { label: 'Live demo', href: 'https://te-tee.github.io/asked-and-answered/' },
      { label: 'Demo video', href: 'https://youtu.be/lR1rg25mGbc' },
      { label: 'GitHub', href: 'https://github.com/te-tee/asked-and-answered' },
    ],
    video: 'lR1rg25mGbc',
    demo: 'asked-and-answered',
    demoHint: 'Pick a request or type your own, get the new part from its team, then ask the same again.',
  },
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
  },
  {
    slug: 'flashback',
    title: 'Flashback',
    kicker: 'Atlassian Codegeist 2026 · release-risk engine for Jira',
    hook: 'What do we already know that says this could break, and who accepted that risk?',
    summary:
      'A release check inside Jira. It puts the lessons from past incidents in front of the next change, shows you the incident report you would be writing before you accept a risk, and opens that signed report if the risk comes true.',
    when: 'Dec 2026 – now',
    badge: 'Codegeist 2026',
    accent: '#ffc65c',
    stack: ['JavaScript', 'React', 'Atlassian Forge', 'Jira · JSM · Confluence', 'Forge LLMs (Claude)', 'Rovo agent', 'MCP server', 'HMAC-SHA256'],
    problem: [
      'Most outages come from changes, and the warning signs are usually already written down: "this area broke 40 days ago", "re-check the seat hold before resale".',
      'Reviewers see the code, not that context. It is scattered across Jira, JSM and Confluence. When a risk is waved through, nobody records who decided it was acceptable.',
    ],
    approach: [
      { title: 'Eight explicit rules', body: 'Active fire, unfinished dependency, lesson broken, owner not involved, stale runbook, no rollback plan and more. Any must-fix → Blocked, any should → Ship with care.' },
      { title: 'Prove it first: the timeline', body: 'Drag back to any day and the map rebuilds with only what the team knew then. A what-if panel recomputes recall and precision as you change rules.' },
      { title: 'Lessons that check themselves', body: 'End a postmortem lesson with `guard: seat_hold_minutes >= 5` and any later change setting a lower value is Blocked, with the line quoted. The same rule fails a pull request on the exact line.' },
      { title: 'Read the report, then sign', body: 'Before you accept a risk, you read the incident report you would be writing, copied line by line from the last incident. You add your plan and sign. If it goes wrong, the report opens next to what really happened.' },
    ],
    metrics: [
      { value: '92%', label: 'of stops were right when one lesson ran over 65,719 real commits (199 of 217)', source: 'study', href: 'https://github.com/te-tee/Flashback/blob/main/docs/code-rule-result.md' },
      { value: '49.6%', label: 'of GitLab.com’s change-caused incidents hit a service that already had an incident review (191 of 385)', source: 'study', href: 'https://github.com/te-tee/Flashback/blob/main/docs/gitlab-result.md' },
      { value: '4 / 5', label: 'incidents warned about beforehand, on the made-up demo history', source: 'backtest', href: 'https://github.com/te-tee/Flashback/blob/main/FACTS.md' },
      { value: '0', label: 'egress: no remote backend, no model outside Atlassian', source: 'README', href: 'https://github.com/te-tee/Flashback' },
    ],
    decisions: [
      { title: 'Rules decide, AI only drafts', why: 'Claude can draft a lesson from an incident’s facts, and a person approves it. It cannot add, drop or soften a finding. A verdict you can audit beats a clever one you cannot.' },
      { title: 'Signed, chained ledger', why: 'Accepted risks are HMAC-signed with a key only the app holds. Forged entries stop counting instead of silently passing.' },
      { title: 'Fail open on the release gate', why: 'If Flashback itself errors, it never blocks a release. A safety tool must not become the outage.' },
    ],
    limits: [
      'It does not predict which change will break. I tested that on GitLab.com and Apache Flink, and past incidents were not a good enough guide, so there is no risk score.',
      'On the made-up demo history, 40% of its warnings came before an incident: it over-warns rather than misses.',
      'Guards are narrow on purpose: a setting, a required subtask or label, or a piece of code. No AI interprets prose.',
      'Lessons about code have run over real commits, but not yet on a real pull request.',
    ],
    links: [
      { label: 'Live demo', href: 'https://te-tee.github.io/Flashback/' },
      { label: 'Demo video', href: 'https://youtu.be/FF1Ag87xvQg' },
      { label: 'GitHub', href: 'https://github.com/te-tee/Flashback' },
    ],
    video: 'FF1Ag87xvQg',
    demo: 'flashback',
    demoHint: 'Drag back in time to see what the team knew, then try to forge the ledger.',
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
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
