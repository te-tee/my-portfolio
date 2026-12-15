// The résumé as it reads on paper in the 3D world. Taken from public/resume/PhyoWaiLin_CV.pdf;
// keep the two in step when the CV changes.

export type ResumeEntry = { when: string; title: string; where?: string; points?: string[]; links?: { label: string; href: string }[] };
export type ResumeSection = { heading: string; entries?: ResumeEntry[]; rows?: { k: string; v: string }[] };

export const resumeHeader = {
  name: 'Phyo Wai Lin',
  home: 'Hildesheim, Germany',
  email: 'phyowailin1718@gmail.com',
  links: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/phyo-wai-lin' },
    { label: 'GitHub', href: 'https://github.com/te-tee' },
    { label: 'Portfolio', href: 'https://te-tee.github.io/my-portfolio' },
  ],
};

export const resumePages: ResumeSection[][] = [
  [
    {
      heading: 'Education and training',
      entries: [
        { when: 'Apr 2026 – now', title: 'M.Sc. Data Analytics', where: 'Universität Hildesheim, Germany · EQF level 7' },
        { when: 'Oct 2022 – Sep 2024', title: 'Bachelor of Computer Science (Cyber Security)', where: 'University of Wollongong, Australia · Singapore · WAM 84.88 / 100, graduated with Distinction' },
        { when: 'Oct 2021 – Sep 2022', title: 'Diploma in Information Technology', where: 'Singapore Institute of Management · CGPA 3.875 / 4' },
      ],
    },
    {
      heading: 'Honours and awards',
      entries: [
        {
          when: 'Nov 2026',
          title: '3rd Place, Smart City Future Hackathon 2026',
          where: 'Hi Zukunft (Stadt.Labor Hildesheim) & Metropolregion Hannover',
          points: ['Built an explainable AI assistant in 48 hours automating municipal procurement intake, dynamic form generation and auditable bid evaluation with human-in-the-loop oversight.'],
        },
        { when: 'Nov 2026', title: 'Lower Saxony State Scholarship', where: 'Universität Hildesheim & Lower Saxony Ministry for Science and Culture (MWK)', points: ['Awarded to high-achieving students in Lower Saxony based on academic merit.'] },
        { when: 'Sep 2024', title: "Dean's Merit Award", where: 'University of Wollongong', points: ['For outstanding academic performance (WAM 85 or above in 2024) in the BCompSc (Cyber Security).'] },
        { when: 'Sep 2022', title: 'Certificate of Commendation', where: 'Singapore Institute of Management', points: ['For outstanding academic performance (CGPA 3.875 / 4) in the Diploma in IT.'] },
      ],
    },
    {
      heading: 'Research and seminar',
      entries: [
        {
          when: 'Oct – Dec 2026',
          title: 'Seminar paper: Random Search for Hyperparameter Optimization',
          where: 'Universität Hildesheim',
          points: [
            'Critically reviewed Bergstra and Bengio (JMLR 2012) against later HPO work (TPE, SMAC, Hyperband, BOHB, overtuning).',
            'Reimplemented the core experiment (RBF-SVM, 2000 repetitions), where 8 random trials matched a 256-trial grid.',
          ],
        },
      ],
    },
  ],
  [
    {
      heading: 'Projects',
      entries: [
        {
          when: 'Dec 2026 – now',
          title: 'Flashback: evidence-linked release-risk engine for Jira',
          where: 'Atlassian Codegeist 2026',
          points: [
            'Built a rule engine that rates release risk from past incidents and postmortems, and backtests itself on incident history.',
            'Added an append-only, HMAC-signed ledger that makes accepted risks tamper-evident (React, Atlassian Forge).',
          ],
          links: [{ label: 'GitHub', href: 'https://github.com/te-tee/Flashback' }],
        },
        {
          when: 'Nov – Dec 2026',
          title: 'Telltale: sensor fault vs. physical change detection in vehicle telemetry',
          points: [
            'Built a physics-based detector (CUSUM, robust z-scores) with rule and gradient-boosted classifiers, explained with SHAP.',
            'Tested on 60 held-out runs: 71.6% precision, zero false alarms on clean runs, 90.8% conformal coverage. Validated on real comma2k19 data.',
          ],
          links: [{ label: 'GitHub', href: 'https://github.com/te-tee/Telltale' }],
        },
        {
          when: 'Nov 2026',
          title: 'Procurement-AI-Agent: explainable procurement assistant',
          where: '3rd Place, Smart City Hackathon',
          points: [
            'Co-built a human-in-the-loop assistant in 48 hours (Python, Streamlit, Gemini API) for municipal procurement requests.',
            'Automated multi-criteria bid scoring with justifications that caseworkers review before deciding.',
          ],
          links: [{ label: 'GitHub', href: 'https://github.com/te-tee/Procurement-AI-Agent' }],
        },
        {
          when: 'Apr – Sep 2024',
          title: 'ElectSG: privacy-preserving e-voting with linkable ring signatures',
          points: [
            "Implemented Monero's RingCT linkable ring signatures from the whitepaper in C++, connected to a Python backend via gRPC.",
            'Led the backend for a 5-person, 6-month capstone that keeps votes anonymous and blocks double voting. Graded Distinction (80/100).',
          ],
        },
        {
          when: 'Jan – Mar 2024',
          title: 'Movie recommender system (team of 6)',
          points: ['Compared regularized linear models, collaborative filtering and matrix factorization on MovieLens 20M in R.', 'Reached RMSE 0.778 with tuned SGD matrix factorization.'],
        },
      ],
    },
    {
      heading: 'Skills',
      rows: [
        { k: 'Machine learning & data science', v: 'PyTorch · TensorFlow/Keras · JAX · NumPy · Pandas · MPI · vector databases · scikit-learn' },
        { k: 'Programming & systems', v: 'Python · Django · C++ · SQL · JavaScript · Java' },
        { k: 'Security & cryptography', v: 'Applied cryptography (linkable ring signatures, RingCT) · network & system security · web security' },
        { k: 'Tools', v: 'Git · Docker · Linux' },
      ],
    },
    {
      heading: 'Languages',
      rows: [
        { k: 'Burmese', v: 'Mother tongue' },
        { k: 'English', v: 'Listening and reading C2 · writing and speaking C1' },
        { k: 'German', v: 'A2' },
      ],
    },
  ],
];
