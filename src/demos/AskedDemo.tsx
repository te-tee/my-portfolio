'use client';

/**
 * Mini Asked & Answered: a small version of the app's matcher over eight earlier answers of a made-up council.
 * A request is cut into its questions; each is compared with the earlier answers (TF-IDF cosine over concepts,
 * years apart from the words). What was answered fills the draft, what is new becomes a gap for a team, and the
 * reply can't be sent while a gap is open. Once sent, the new answer is an earlier answer too.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import DemoFrame, { DemoButton } from './DemoFrame';
import Icon from '@/components/Icon';
import { cx } from '@/lib/utils';
import { useLang, type Lang } from '@/lib/i18n';

type Two = Record<Lang, string>;

/* ---------------- text → concepts ---------------- */

// phrases that mean one thing, in both languages; `w` is how many words of evidence a phrase stands for
const PHRASES: { c: string; w: number; re: RegExp }[] = [
  { c: 'pcn', w: 2, re: /parking (?:fines?|tickets?)|pcns?\b|penalty charge notices?|strafzettel|knöllchen|park(?:strafen|bußgelder)/ },
  { c: 'street', w: 1, re: /streets?|roads?|straßen?/ },
  { c: 'consultant', w: 1, re: /consultan(?:ts?|cy)|advis[eo]rs?|berater(?:innen|n)?|beratung/ },
  { c: 'spend', w: 1, re: /spen[dt](?:ing)?|costs?|paid|pay|ausgaben|ausgegeben|kosten|gekostet|gezahlt|bezahlt/ },
  { c: 'cyber', w: 2, re: /cyber[- ]?attacks?|ransomware|hack(?:s|ed|ing)?\b|cyber-?angriffe?n?|hackerangriffe?n?/ },
  { c: 'ransom', w: 1, re: /ransoms?\b|lösegeld(?:er)?/ },
  { c: 'pothole', w: 2, re: /potholes?|road defects?|schlagl(?:och|öcher)/ },
  { c: 'claim', w: 2, re: /compensation(?: claims?)?|claims?|schaden(?:s)?ersatz(?:forderungen)?|entschädigung(?:en)?/ },
  { c: 'agency', w: 2, re: /(?:agency|temporary|temp) (?:staff|workers?)|leiharbeit(?:skräfte)?|zeitarbeit(?:skräfte)?/ },
  { c: 'library', w: 1, re: /librar(?:y|ies)|büchereie?n?|bibliothek(?:en)?/ },
  { c: 'visit', w: 1, re: /visit(?:s|ors?)?|besuche?r?(?:innen)?/ },
  { c: 'flytip', w: 2, re: /fly[- ]?tipping|rubbish dumped|illegal(?:ly)? dump(?:ing|ed)|wilde[rn]? müll|illegale[rn]? müll(?:ablagerungen)?/ },
  { c: 'emptyhome', w: 2, re: /(?:empty|vacant) (?:homes?|houses?|properties)|leerstehende[rn]? (?:wohnungen|häuser)|leerstand/ },
];
// words every request uses: they say nothing about what is being asked
const STOP = new Set(
  `a about all also an and any are as at be been by can council could did do does each for from gave get give given had has have how i in is it its last like list many me much my number of on or our per please
  provide reported request since tell that the their there they this to total was we were what when where which who why will with would year years you your information details figures issued
  alle als am an auch auf aus bei bitte das dass dem den der die ein eine es für gab gemeldet hat haben ich im in insgesamt ist jahr jahre je kommune mit nach nennen pro stadt und uns viel viele von wann war waren was welche wer
  wie wo wurde wurden zahl zu zur`.split(/\s+/),
);

type Hit = { c: string; w: number; said: string };
type Read = { hits: Map<string, Hit>; years: number[] };

function read(text: string): Read {
  let s = ` ${text} `;
  const hits = new Map<string, Hit>();
  const years = [...new Set([...s.matchAll(/\b(20\d\d)\b/g)].map((m) => Number(m[1])))].sort();
  s = s.replace(/\b20\d\d\b/g, ' ');
  for (const p of PHRASES) {
    s = s.replace(new RegExp(`(^|[^\\p{L}])(${p.re.source})(?![\\p{L}])`, 'giu'), (_, pre: string, said: string) => {
      if (!hits.has(p.c)) hits.set(p.c, { c: p.c, w: p.w, said });
      return `${pre} `;
    });
  }
  for (const said of s.match(/\p{L}{3,}/gu) ?? []) {
    const w = said.toLowerCase();
    if (STOP.has(w)) continue;
    const c = w.length > 4 ? w.replace(/(?:es|s)$/, '') : w;
    if (!hits.has(c)) hits.set(c, { c, w: 1, said });
  }
  return { hits, years };
}

/** One request often asks several things: cut it into its questions. A question without a year keeps the last one's. */
function split(text: string) {
  return text
    .replace(/([?.!;])\s+/g, '$1\n')
    .replace(/,?\s+(?:and|und)\s+(?=(?:how|what|who|which|did|was|were|wie|wer|welche|hat|wurden?)\b)/gi, '\n')
    .split('\n')
    .map((p) => p.replace(/^(?:also|and|außerdem|und)\b[,:]?\s*/i, '').trim())
    .filter((p) => /\p{L}{3,}/u.test(p))
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .slice(0, 3);
}

/* ---------------- the made-up council's earlier answers ---------------- */

type Answer = { key: string; title: Two; years: number[]; body: Two };
const LOG: Answer[] = [
  { key: 'FOI-12', title: { en: 'Parking fines by street', de: 'Strafzettel nach Straße' }, years: [2024, 2025], body: { en: '9,412 parking fines were issued in 2025, most of them in the High Street.', de: '2025 wurden 9.412 Strafzettel ausgestellt, die meisten in der High Street.' } },
  { key: 'FOI-19', title: { en: 'Spending on consultants', de: 'Ausgaben für Berater' }, years: [2024], body: { en: '£186,000 was spent on consultants in 2024.', de: '2024 wurden 186.000 £ für Berater ausgegeben.' } },
  { key: 'FOI-23', title: { en: 'Potholes', de: 'Schlaglöcher' }, years: [2025], body: { en: '2,318 potholes were reported in 2025.', de: '2025 wurden 2.318 Schlaglöcher gemeldet.' } },
  { key: 'FOI-27', title: { en: 'Compensation claims', de: 'Schadensersatzforderungen' }, years: [2024, 2025], body: { en: '61 compensation claims were made in 2025. 14 were paid.', de: '2025 gab es 61 Schadensersatzforderungen, 14 wurden bezahlt.' } },
  { key: 'FOI-31', title: { en: 'Cyber attacks', de: 'Cyberangriffe' }, years: [2023, 2024, 2025], body: { en: 'Three cyber attacks were recorded in 2025. None got through.', de: '2025 wurden drei Cyberangriffe erfasst. Keiner war erfolgreich.' } },
  { key: 'FOI-34', title: { en: 'Cost of agency staff', de: 'Kosten für Leiharbeit' }, years: [2025], body: { en: '£1.2m was spent on agency staff in 2025.', de: '2025 kostete die Leiharbeit 1,2 Mio. £.' } },
  { key: 'FOI-40', title: { en: 'Library visits', de: 'Besuche in Büchereien' }, years: [2025], body: { en: 'Libraries counted 214,000 visits in 2025.', de: 'Die Büchereien zählten 2025 214.000 Besuche.' } },
  { key: 'FOI-44', title: { en: 'Fly-tipping', de: 'Wilder Müll' }, years: [2025], body: { en: '1,870 cases of fly-tipping were recorded in 2025.', de: '2025 wurden 1.870 Fälle von wildem Müll erfasst.' } },
];

const PRESETS: { id: string; name: Two; text: Two }[] = [
  {
    id: 'parking',
    name: { en: 'Parking and consultants', de: 'Strafzettel und Berater' },
    text: { en: 'How many parking tickets were issued per street in 2025? Also, how much was spent on consultants in 2025?', de: 'Wie viele Strafzettel gab es 2025 pro Straße? Außerdem: Wie viel wurde 2025 für Berater ausgegeben?' },
  },
  {
    id: 'cyber',
    name: { en: 'Cyber attacks', de: 'Cyberangriffe' },
    text: { en: 'How many cyber attacks were there in 2025? Did the council pay a ransom?', de: 'Wie viele Cyberangriffe gab es 2025? Hat die Kommune Lösegeld gezahlt?' },
  },
  {
    id: 'potholes',
    name: { en: 'Potholes', de: 'Schlaglöcher' },
    text: { en: 'How many potholes were reported in 2025 and how many compensation claims were made?', de: 'Wie viele Schlaglöcher wurden 2025 gemeldet und wie viele Schadensersatzforderungen gab es?' },
  },
];

const TEAMS: { cs: string[]; name: Two }[] = [
  { cs: ['cyber', 'ransom'], name: { en: 'IT and digital', de: 'IT und Digitales' } },
  { cs: ['consultant', 'spend', 'agency', 'claim'], name: { en: 'Finance', de: 'Finanzen' } },
  { cs: ['pcn', 'pothole', 'street', 'flytip'], name: { en: 'Highways', de: 'Straßen und Verkehr' } },
  { cs: ['library', 'visit'], name: { en: 'Libraries', de: 'Büchereien' } },
];
const NO_TEAM: Two = { en: 'Records team', de: 'Aktenteam' };
/** what a team writes into its gap; anything unforeseen gets a stand-in */
const teamAnswer = (r: Read): Two => {
  if (r.hits.has('ransom')) return { en: 'No ransom has been paid.', de: 'Es wurde kein Lösegeld gezahlt.' };
  if (r.hits.has('consultant') && r.years.includes(2025)) return { en: '£203,500 was spent on consultants in 2025.', de: '2025 wurden 203.500 £ für Berater ausgegeben.' };
  return { en: '(The team’s answer would stand here.)', de: '(Hier stünde die Antwort des Teams.)' };
};

/* ---------------- matching ---------------- */

type Part = { text: string; read: Read; team: Two } & (
  | { kind: 'answered' | 'years'; from: Answer; words: string[]; missing: number[] }
  | { kind: 'new' }
);

function match(text: string, log: Answer[], lang: Lang): Part[] {
  const docs = log.map((a) => ({ a, r: read(a.title[lang]) }));
  const df = new Map<string, number>();
  for (const d of docs) for (const c of d.r.hits.keys()) df.set(c, (df.get(c) ?? 0) + 1);
  const wt = (h: Hit) => h.w * (Math.log((docs.length + 1) / ((df.get(h.c) ?? 0) + 1)) + 1);
  const norm = (r: Read) => Math.sqrt([...r.hits.values()].reduce((s, h) => s + wt(h) ** 2, 0)) || 1;
  let carry: number[] = [];
  return split(text).map((p) => {
    const r = read(p);
    if (r.years.length) carry = r.years;
    else r.years = carry;
    const team = TEAMS.find((x) => x.cs.some((c) => r.hits.has(c)))?.name ?? NO_TEAM;
    let best: { a: Answer; score: number; words: string[]; missing: number[] } | null = null;
    for (const d of docs) {
      const shared = [...r.hits.values()].filter((h) => d.r.hits.has(h.c));
      // two words of evidence at least, as in the app: one shared word is a topic, not the same question
      if (shared.reduce((s, h) => s + h.w, 0) < 2) continue;
      const score = shared.reduce((s, h) => s + wt(h) ** 2, 0) / (norm(r) * norm(d.r));
      if (score < 0.5) continue;
      const missing = r.years.filter((y) => !d.a.years.includes(y));
      // the same question for the right years beats a closer wording for the wrong ones
      if (best && (best.missing.length < missing.length || (best.missing.length === missing.length && best.score >= score))) continue;
      const words = shared.map((h) => {
        const theirs = d.r.hits.get(h.c)!.said;
        return theirs.toLowerCase() === h.said.toLowerCase() ? h.said : `${h.said} = ${theirs}`;
      });
      best = { a: d.a, score, words, missing };
    }
    if (!best) return { text: p, read: r, team, kind: 'new' };
    return { text: p, read: r, team, kind: best.missing.length ? 'years' : 'answered', from: best.a, words: best.words, missing: best.missing };
  });
}

/* ---------------- the demo ---------------- */

export default function AskedDemo() {
  const { lang } = useLang();
  // a language switch starts over: the request and the earlier answers are texts in that language
  return <Desk key={lang} lang={lang} />;
}

function Desk({ lang }: { lang: Lang }) {
  const { t } = useLang();
  const [text, setText] = useState(PRESETS[0].text[lang]);
  const [learned, setLearned] = useState<Answer[]>([]);
  const [stage, setStage] = useState<'draft' | 'asked' | 'filled' | 'sent'>('draft');
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const parts = useMemo(() => match(text, [...LOG, ...learned], lang), [text, learned, lang]);
  const fresh = parts.filter((p) => p.kind !== 'answered');
  const done = parts.length - fresh.length;
  const ready = parts.length > 0 && (fresh.length === 0 || stage === 'filled');
  const sent = stage === 'sent';

  const write = (s: string) => {
    window.clearTimeout(timer.current);
    setText(s);
    setStage('draft');
  };
  const askTeams = () => {
    setStage('asked');
    timer.current = window.setTimeout(() => setStage('filled'), 1100);
  };
  const askAgain = () => {
    // what the teams wrote is on the log now, so the next person's request finds it
    setLearned((l) => [...l, ...fresh.map((p, i) => ({ key: `FOI-${51 + l.length + i}`, title: { en: p.text, de: p.text }, years: p.read.years, body: teamAnswer(p.read) }))]);
    setStage('draft');
  };

  const status = !parts.length
    ? t('type a question', 'Frage eingeben')
    : sent
      ? t('sent and published', 'gesendet und veröffentlicht')
      : `${done} ${t('of', 'von')} ${parts.length} ${t('answered before', 'schon beantwortet')}`;

  return (
    <DemoFrame
      title={t('Asked & Answered mini · a request arrives', 'Asked & Answered Mini · eine Anfrage kommt an')}
      status={status}
      statusTone={sent || (parts.length > 0 && !fresh.length) ? 'ok' : 'care'}
      footer={t(
        'A made-up council with eight earlier answers and invented figures. The matching runs live in your browser: a small version of the app’s, with its rule that one shared word is not enough.',
        'Eine erfundene Kommune mit acht früheren Antworten und ausgedachten Zahlen. Der Abgleich läuft live in Ihrem Browser: eine kleine Version des Abgleichs der App, mit ihrer Regel, dass ein gemeinsames Wort nicht reicht.',
      )}
    >
      <div className="border-b border-line p-4">
        <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label={t('Example requests', 'Beispielanfragen')}>
          {PRESETS.map((p) => (
            <DemoButton key={p.id} active={text === p.text[lang]} onClick={() => write(p.text[lang])}>
              {p.name[lang]}
            </DemoButton>
          ))}
        </div>
        <textarea
          value={text}
          onChange={(e) => write(e.target.value)}
          rows={2}
          maxLength={240}
          spellCheck={false}
          aria-label={t('The request', 'Die Anfrage')}
          placeholder={t('Ask the council something…', 'Fragen Sie die Kommune etwas …')}
          className="block min-h-[98px] w-full resize-none rounded-xl border border-line-2 bg-ink/50 px-3.5 py-3 text-[15px] leading-snug text-paper placeholder:text-faint focus:border-accent focus:outline-none md:min-h-[76px]"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2">
        <div className="border-b border-line p-4 md:min-h-[330px] md:border-r md:border-b-0">
          <div className="font-mono text-[10px] tracking-[0.16em] text-faint uppercase">{t('Question by question', 'Frage für Frage')}</div>
          <ul className="mt-3 space-y-2" aria-label={t('What was answered before', 'Was schon beantwortet wurde')}>
            {parts.map((p, i) => {
              const ok = p.kind === 'answered';
              return (
                <motion.li
                  key={`${i}-${p.kind}`}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.35, delay: i * 0.08 }}
                  className={cx('rounded-xl border p-3', ok ? 'border-proof/40 bg-proof/[0.05]' : 'border-care/40 bg-care/[0.05]')}
                >
                  <p className="text-sm leading-snug text-paper">{p.text}</p>
                  <p className={cx('mt-2 flex items-start gap-1.5 text-xs leading-snug', ok ? 'text-proof' : 'text-care')}>
                    {ok && <Icon name="check" size={13} className="mt-px shrink-0" />}
                    <span>
                      {p.kind === 'answered' && `${t('Answered in', 'Beantwortet in')} ${p.from.key}`}
                      {p.kind === 'years' && t(`Same question as ${p.from.key}, but ${p.missing.join(', ')} is new`, `Gleiche Frage wie ${p.from.key}, aber ${p.missing.join(', ')} ist neu`)}
                      {p.kind === 'new' && t('Not answered before', 'Noch nicht beantwortet')}
                      {!ok && ` → ${p.team[lang]}`}
                    </span>
                  </p>
                  {p.kind !== 'new' && (
                    <p className="mt-1.5 font-mono text-[10.5px] leading-relaxed text-faint">
                      {t('matched on', 'Treffer über')}: {p.words.join(', ')}
                    </p>
                  )}
                </motion.li>
              );
            })}
          </ul>
        </div>

        <div className="flex flex-col p-4">
          <div className="font-mono text-[10px] tracking-[0.16em] text-faint uppercase">{t('Draft reply', 'Antwortentwurf')}</div>
          <div className="mt-3 min-h-[190px] flex-1 space-y-3 rounded-xl border border-line bg-ink/50 p-4 text-sm leading-relaxed text-paper" aria-live="polite">
            {parts.map((p, i) => {
              if (p.kind === 'answered')
                return (
                  <p key={i}>
                    {p.from.body[lang]} <span className="font-mono text-[10.5px] whitespace-nowrap text-proof">{p.from.key}</span>
                  </p>
                );
              if (stage === 'filled' || sent)
                return (
                  <motion.p key={`${i}-f`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
                    {teamAnswer(p.read)[lang]} <span className="font-mono text-[10.5px] whitespace-nowrap text-accent">{p.team[lang]}</span>
                  </motion.p>
                );
              return (
                <p key={`${i}-g`} className={cx('rounded-md border border-dashed border-care/60 bg-care/[0.06] px-2.5 py-1.5 text-care', stage === 'asked' && 'animate-pulse')}>
                  {stage === 'asked' ? t(`${p.team.en} is answering…`, `${p.team.de} antwortet …`) : t(`[Gap: ${p.team.en} to answer]`, `[Lücke: ${p.team.de} antwortet]`)}
                </p>
              );
            })}
            {!parts.length && <p className="text-faint">{t('Nothing asked yet.', 'Noch nichts gefragt.')}</p>}
          </div>
          <div className="mt-3 flex min-h-[34px] flex-wrap items-center gap-2">
            {sent ? (
              fresh.length > 0 ? (
                <DemoButton tone="proof" onClick={askAgain}>
                  <Icon name="rewind" size={13} /> {t('The next person asks the same', 'Die nächste Person fragt dasselbe')}
                </DemoButton>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs text-proof">
                  <Icon name="check" size={13} /> {t('Sent from earlier answers. No team was asked.', 'Aus früheren Antworten gesendet. Kein Team wurde gefragt.')}
                </span>
              )
            ) : (
              <>
                {fresh.length > 0 && stage !== 'filled' && (
                  <DemoButton tone="care" onClick={askTeams} disabled={stage === 'asked'}>
                    {t(fresh.length === 1 ? 'Ask the team for the new part' : `Ask the teams for the ${fresh.length} new parts`, fresh.length === 1 ? 'Team nach dem neuen Teil fragen' : `Teams nach den ${fresh.length} neuen Teilen fragen`)}
                  </DemoButton>
                )}
                <DemoButton tone="proof" onClick={() => setStage('sent')} disabled={!ready}>
                  {!ready && <Icon name="lock" size={12} />} {t('Send reply', 'Antwort senden')}
                </DemoButton>
              </>
            )}
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
