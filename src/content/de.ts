// German overlays for site.ts and projects.ts. Only prose lives here; names, links, stacks and
// numbers' sources stay in the English files. Arrays line up with the English ones by index.
// Kept in one file so a German speaker can review every translated sentence in one place.

import type { Project } from './projects';

export const profileDe = {
  role: 'Data Analytics × KI & Machine Learning Engineer',
  location: 'Hildesheim, Deutschland',
  availability: 'Offen für Werkstudentenstellen, Praktika & Abschlussarbeiten',
};

/** Same order as `journey` in site.ts. */
export const journeyDe: { when: string; title: string; org?: string; detail?: string; highlight?: string }[] = [
  {
    when: 'Nov. 2026',
    title: '3. Platz · Smart City Future Hackathon',
    detail: 'Erklärbarer KI-Assistent für die kommunale Beschaffung, in 48 Stunden gebaut, mit menschlicher Kontrolle (Human in the Loop).',
  },
  {
    when: 'Nov. 2026',
    title: 'Stipendium des Landes Niedersachsen',
    org: 'Universität Hildesheim & Niedersächsisches Ministerium für Wissenschaft und Kultur',
    detail: 'Vergeben an Studierende mit herausragenden Studienleistungen.',
  },
  {
    when: 'Okt. – Dez. 2026',
    title: 'Seminar: Random Search zur Hyperparameter-Optimierung',
    detail: 'Kritische Einordnung von Bergstra & Bengio (JMLR 2012) gegenüber TPE, SMAC, Hyperband, BOHB und Overtuning; Kernexperiment nachimplementiert.',
  },
  { when: 'seit Apr. 2026', title: 'M.Sc. Data Analytics', org: 'Universität Hildesheim, Deutschland' },
  { when: 'Sep. 2024', title: 'Dean’s Merit Award', detail: 'Für einen Notendurchschnitt (WAM) ≥ 85 im Jahr 2024.' },
  {
    when: 'Okt. 2022 – Sep. 2024',
    title: 'B.Comp.Sc. Cyber Security · mit Auszeichnung',
    org: 'University of Wollongong (Campus Singapur)',
    highlight: 'WAM 84,88 / 100',
  },
  { when: 'Sep. 2022', title: 'Certificate of Commendation' },
  { when: 'Okt. 2021 – Sep. 2022', title: 'Diploma in Information Technology', highlight: 'CGPA 3,875 / 4' },
];

export const skillGroupNamesDe: Record<string, string> = {
  'Machine learning & data': 'Machine Learning & Daten',
  'Security & cryptography': 'Sicherheit & Kryptografie',
  Engineering: 'Software-Engineering',
};

/** Only skills whose name changes in German; tool and library names stay as they are. */
export const skillNamesDe: Record<string, string> = {
  'Gradient boosting + SHAP': 'Gradient Boosting + SHAP',
  'Conformal prediction': 'Conformal Prediction',
  'LLM agents': 'LLM-Agenten',
  'Vector databases': 'Vektordatenbanken',
  'Linkable ring signatures': 'Verknüpfbare Ringsignaturen',
  'HMAC hash chains': 'HMAC-Hashketten',
  'Network & system security': 'Netzwerk- & Systemsicherheit',
  'Web security': 'Websicherheit',
};

/** Stack tags on project cards: only descriptive ones change; product names stay. */
export const stackDe: Record<string, string> = {
  ...skillNamesDe,
  'Robust z-scores': 'Robuste z-Scores',
  'Gradient boosting': 'Gradient Boosting',
  'Speech-to-text': 'Spracherkennung',
  'LEAF tests': 'LEAF-Tests',
  'Experiment design': 'Versuchsplanung',
  'Concept matching (TF-IDF)': 'Konzeptabgleich (TF-IDF)',
  'Rovo agent': 'Rovo-Agent',
  'MCP server': 'MCP-Server',
};

export const languagesDe: Record<string, { name: string; level: string }> = {
  Burmese: { name: 'Birmanisch', level: 'Muttersprache' },
  English: { name: 'Englisch', level: 'C1–C2' },
  German: { name: 'Deutsch', level: 'A2 · lerne aktiv weiter' },
};

export const sourceDe: Record<string, string> = {
  benchmark: 'Benchmark',
  README: 'README',
  tests: 'Tests',
  CV: 'Lebenslauf',
  backtest: 'Backtest',
  repo: 'Repo',
  study: 'Studie',
  estimate: 'Schätzung',
};

export const linkLabelDe: Record<string, string> = {
  'Live demo': 'Live-Demo',
  'Demo video': 'Demo-Video',
};

export type ProjectDe = Pick<Project, 'kicker' | 'hook' | 'summary' | 'when' | 'problem' | 'approach' | 'decisions' | 'limits'> & {
  role?: string;
  badge?: string;
  demoHint?: string;
  metrics: { value?: string; label: string }[];
};

export const projectsDe: Record<string, ProjectDe> = {
  'asked-and-answered': {
    kicker: 'Atlassian Codegeist 2026 · Informationsfreiheitsanfragen in Jira',
    hook: 'Das hat schon einmal jemand gefragt. Wo ist die Antwort?',
    summary:
      'Eine Forge-App für Jira Service Management und Confluence. Sie erkennt Frage für Frage, ob eine Anfrage nach dem Informationsfreiheitsgesetz schon beantwortet wurde, entwirft die Antwort aus der früheren und schickt nur das Neue an die zuständigen Teams.',
    when: 'Dez. 2026',
    problem: [
      'In Großbritannien darf jeder bei seiner Kommune Informationen anfragen, und sie hat 20 Arbeitstage Zeit für die Antwort. Im Londoner Bezirk Barnet stiegen die Anfragen von 2022 bis 2025 um fast die Hälfte, während der Anteil fristgerechter Antworten von 95,9 % auf 91,6 % sank.',
      'Viele dieser Fragen waren schon beantwortet. Die frühere Antwort gibt es, aber sie wird nicht rechtzeitig gefunden, und die Sachbearbeitung fängt wieder bei null an.',
    ],
    approach: [
      {
        title: 'Teil für Teil erkennen',
        body: 'Jede Anfrage wird beim Eingang mit allen früheren Antworten abgeglichen. „Parking fines“ und „PCNs“ zählen als ein Konzept, und Jahre werden getrennt verglichen, damit Zahlen für 2024 nie als 2025 durchgehen. Jeder Treffer zeigt die Wörter, auf denen er beruht.',
      },
      {
        title: 'Entwerfen, dann nur das Neue erfragen',
        body: 'Die Antwort entsteht aus der früheren, mit einer Lücke für jeden neuen Teil. Jede Lücke geht als Jira-Unteraufgabe an das zuständige Team, und solange eine offen ist, lässt sich die Antwort nicht senden.',
      },
      {
        title: 'Nichts Verstecktes geht raus',
        body: 'Personenbezogene Angaben werden vor dem Senden entfernt, und jede Excel-, Word-, PDF- oder CSV-Datei wird zuerst geöffnet. Ein verstecktes Tabellenblatt, eine nachverfolgte Änderung oder Text unter einem schwarzen Balken hält sie auf.',
      },
      {
        title: 'Mit Nachweis veröffentlichen',
        body: 'Die Antwort kommt mit einem Fingerabdruck (einer Merkle-Wurzel mit Salt) in ein öffentliches Verzeichnis. So kann jeder prüfen, dass sie Wort für Wort dem entspricht, was gesendet wurde. Die nächste Person sieht sie schon beim Tippen, bevor sie eine Anfrage stellt.',
      },
    ],
    metrics: [
      { value: '36 %', label: 'der echten Anfragen in Barnet waren schon beantwortet (29 % bis 42 %)' },
      { value: '6 von 10', label: 'sicheren Treffern stimmen nach der strengsten Zählung; zwei Personen nannten im Blindtest 88 % und 87 % nützlich' },
      { value: '≈ 57.000 £', label: 'pro Jahr zurück für Barnet, wenn die Wiederverwendung die Hälfte der Zeit spart. Eine Schätzung, keine gemessene Ersparnis' },
      { label: 'Datenabfluss: alles läuft auf Atlassian, auch das Modell' },
    ],
    decisions: [
      {
        title: 'Regeln finden, KI prüft',
        why: 'Der Abgleich ist deterministisch und erklärt sich selbst. Claude läuft auf Atlassian und prüft nur, welche Teile eine frühere Antwort abdeckt. Ist das Modell nicht verfügbar, funktioniert trotzdem jede Ansicht.',
      },
      {
        title: 'Den Test zuerst aufschreiben',
        why: 'Wie Wiederholungen in den echten Verzeichnissen der beiden Kommunen gezählt werden, stand fest, bevor der Test lief: 36 % in Barnet, 20 % in Camden. Jedes bewertete Paar ist veröffentlicht, auch die schwächeren Ergebnisse.',
      },
      {
        title: 'Die App schlägt vor, der Mensch sendet',
        why: 'Ein Treffer kann falsch sein. Deshalb sendet die App nie von sich aus eine Antwort.',
      },
    ],
    limits: [
      'Noch nutzt keine Kommune die App. Die Ersparnis ist aus veröffentlichten Stunden- und Kostensätzen geschätzt, und wie viel Zeit die Wiederverwendung spart, ist eine Annahme.',
      'Die Stichproben hinter den Trefferquoten hat ein KI-Modell anhand von Titeln und Daten bewertet. Zwei Personen haben danach 100 Paare blind geprüft und mehr davon als nützlich eingestuft. Genannt sind deshalb die strengeren Werte.',
      'Die Kommune in der Demo der App ist erfunden. Die Zahlen stammen aus den veröffentlichten Verzeichnissen von Barnet und Camden.',
    ],
    demoHint: 'Wählen Sie eine Anfrage oder tippen Sie eine eigene, holen Sie den neuen Teil beim Team ein und fragen Sie dann dasselbe noch einmal.',
  },
  telltale: {
    kicker: 'Erklärbare Anomalieerkennung · Fahrzeugtelemetrie',
    hook: 'Lügt der Sensor, oder ändert sich die Physik?',
    summary:
      'Ein Detektor, der ein defektes Messinstrument von einem Fahrzeug unterscheidet, das sich tatsächlich verändert hat. Er erklärt die Regel hinter jedem Befund und zeigt, was das Signal hätte anzeigen müssen.',
    when: 'Nov. – Dez. 2026',
    problem: [
      'Eine flache Linie oder ein plötzlicher Abfall in einem Kanal kann zwei gegensätzliche Dinge bedeuten: Das Instrument ist defekt (Sensor tauschen, das Fahrzeug ist in Ordnung), oder das Fahrzeug hat sich verändert (die Bremsen lassen nach).',
      'Schwellenwerte auf Rohdaten können das nicht unterscheiden. Telltale gleicht stattdessen redundante Kanäle miteinander ab.',
    ],
    approach: [
      {
        title: 'Redundante Kanäle abgleichen',
        body: 'Wenn drei Geschwindigkeitsquellen übereinstimmen und eine nicht, liegt der Ausreißer falsch. Die Residuen nutzen robuste z-Scores mit detektorspezifischen Untergrenzen aus der Konfiguration.',
      },
      {
        title: 'Die Physik verfolgen',
        body: 'Ein CUSUM verfolgt die Bremswirkung pro Bremsvorgang. Stimmen alle Sensoren überein, verzögert das Fahrzeug aber pro bar Bremsdruck weniger, hat sich die Physik verändert.',
      },
      {
        title: 'Klassifizieren und erklären',
        body: 'Ein regelbasierter Klassifikator dient als Baseline. Er lässt sich durch einen binären Gradient-Boosted-Tree pro Label ersetzen, sodass SHAP TreeExplainer funktioniert. Ein Split-Conformal-Band zeigt das erwartete Signal.',
      },
      {
        title: 'Die Belege mitliefern',
        body: 'Ein Offline-HTML-Dossier pro Vorfall, ein Streamlit-Replay-Inspector, eine CLI und eine veröffentlichte Seite „Was falsch lief“, erzeugt aus dem Benchmark.',
      },
    ],
    metrics: [
      { value: '71,6 %', label: 'Precision der Erkennung auf 60 Held-out-Fahrten' },
      { value: '0,0', label: 'Fehlalarme pro fehlerfreier Fahrt' },
      { value: '90,8 %', label: 'Abdeckung des Conformal-Bands (Ziel: 90 %)' },
      { value: '100 %', label: 'Trennung von Sensor- und physikalischen Fehlern (n = 48)' },
    ],
    decisions: [
      {
        title: 'Eine reine analyze()-Funktion',
        why: 'CLI, Dossier, Inspector und Benchmark laufen alle über denselben Pfad, daher kann keine Ansicht den Zahlen widersprechen.',
      },
      {
        title: 'Zahlen werden generiert, nie getippt',
        why: '`make bench` schreibt den Benchmark und `make readme` füllt den Ergebnisblock. Ein Tippfehler kann kein Ergebnis schönen.',
      },
      {
        title: 'Split nach Run-Seed, nicht nach Fenster',
        why: 'Fenster aus derselben Fahrt sind korreliert. Ein Split nach Seed hält das Test-Set ehrlich.',
      },
    ],
    limits: [
      'Physikalische Fehler sind nur beim Bremsen sichtbar. Bei IoU 0,5 schneiden sie daher schlecht ab, werden bei beliebiger Überlappung aber erkannt.',
      'GBT und Regeln liegen beim Macro-F1 für den Fehlertyp gleichauf, innerhalb des Rauschens eines kleinen Test-Sets.',
      'Auf echten comma2k19-Daten sind die injizierten Fehler offensichtlich: Das zeigt, dass die Abgleiche mit echten Signalen funktionieren, nicht, dass subtile Fehler erkannt werden.',
    ],
    demoHint: 'Lösen Sie einen Sensorausfall oder Bremsfading aus und sehen Sie zu, wie der Detektor entscheidet.',
  },
  flashback: {
    kicker: 'Atlassian Codegeist 2026 · Release-Risiko-Engine für Jira',
    hook: 'Was wissen wir bereits, das auf ein Risiko hindeutet, und wer hat dieses Risiko akzeptiert?',
    summary:
      'Eine Release-Prüfung direkt in Jira. Sie hält der nächsten Änderung die Lessons aus vergangenen Incidents vor, zeigt vor dem Akzeptieren eines Risikos den Incident-Bericht, den man schreiben müsste, und öffnet diesen signierten Bericht, falls das Risiko eintritt.',
    when: 'seit Dez. 2026',
    problem: [
      'Die meisten Ausfälle gehen auf Änderungen zurück, und die Warnzeichen sind meist schon dokumentiert: „Dieser Bereich ist vor 40 Tagen ausgefallen“, „Seat-Hold vor dem Weiterverkauf erneut prüfen“.',
      'Reviewer sehen den Code, nicht diesen Kontext. Der ist über Jira, JSM und Confluence verstreut. Wird ein Risiko einfach durchgewinkt, hält niemand fest, wer es für akzeptabel erklärt hat.',
    ],
    approach: [
      {
        title: 'Acht explizite Regeln',
        body: 'Aktiver Incident, offene Abhängigkeit, verletzte Lesson, Owner nicht beteiligt, veraltetes Runbook, kein Rollback-Plan und mehr. Jedes Must-fix → Blockiert, jedes Should → Mit Vorsicht ausliefern.',
      },
      {
        title: 'Erst beweisen: die Zeitleiste',
        body: 'Springt man zu einem beliebigen Tag zurück, baut sich die Übersicht nur mit dem Wissen auf, das das Team damals hatte. Ein What-if-Panel berechnet Recall und Precision neu, während man Regeln ändert.',
      },
      {
        title: 'Lessons, die sich selbst prüfen',
        body: 'Endet eine Postmortem-Lesson mit `guard: seat_hold_minutes >= 5`, wird jede spätere Änderung mit einem niedrigeren Wert blockiert, und die Zeile wird zitiert. Dieselbe Regel stoppt einen Pull Request genau an der betroffenen Zeile.',
      },
      {
        title: 'Erst den Bericht lesen, dann signieren',
        body: 'Vor dem Akzeptieren eines Risikos liest man den Incident-Bericht, den man schreiben müsste, Zeile für Zeile aus dem letzten Incident übernommen. Man ergänzt den eigenen Plan und signiert. Geht es schief, öffnet sich der Bericht neben dem, was wirklich passiert ist.',
      },
    ],
    metrics: [
      { value: '92 %', label: 'der Stopps waren richtig, als eine Lesson über 65.719 echte Commits lief (199 von 217)' },
      { value: '49,6 %', label: 'der durch Änderungen verursachten Incidents bei GitLab.com trafen einen Dienst, zu dem es schon ein Incident-Review gab (191 von 385)' },
      { label: 'Incidents vorab gemeldet, auf der erfundenen Demo-Historie' },
      { label: 'Datenabfluss: kein Remote-Backend, kein Modell außerhalb von Atlassian' },
    ],
    decisions: [
      {
        title: 'Regeln entscheiden, KI entwirft nur',
        why: 'Claude kann aus den Fakten eines Incidents eine Lesson entwerfen, ein Mensch gibt sie frei. Einen Befund hinzufügen, entfernen oder abschwächen kann die KI nicht. Ein prüfbares Urteil ist mehr wert als ein cleveres, das sich nicht prüfen lässt.',
      },
      {
        title: 'Signiertes, verkettetes Ledger',
        why: 'Akzeptierte Risiken werden mit einem Schlüssel HMAC-signiert, den nur die App besitzt. Gefälschte Einträge zählen nicht mehr, statt unbemerkt durchzugehen.',
      },
      {
        title: 'Fail-open am Release-Gate',
        why: 'Hat Flashback selbst einen Fehler, blockiert es nie ein Release. Ein Sicherheitswerkzeug darf nicht selbst zum Ausfall werden.',
      },
    ],
    limits: [
      'Es sagt nicht voraus, welche Änderung etwas kaputt macht. Ich habe das an GitLab.com und Apache Flink getestet, und vergangene Incidents waren kein ausreichend guter Hinweis. Deshalb gibt es keinen Risiko-Score.',
      'Auf der erfundenen Demo-Historie gingen 40 % der Warnungen einem Incident voraus: Es warnt eher zu oft, als etwas zu übersehen.',
      'Guards sind bewusst eng gefasst: eine Einstellung, eine Pflicht-Unteraufgabe, ein Label oder ein Stück Code. Keine KI interpretiert Fließtext.',
      'Lessons über Code liefen über echte Commits, aber noch nicht an einem echten Pull Request.',
    ],
    demoHint: 'Gehen Sie in der Zeit zurück, um zu sehen, was das Team wusste, und versuchen Sie dann, das Ledger zu fälschen.',
  },
  umbra: {
    kicker: 'Learn AR with SPECS · Lens für Snap Spectacles',
    hook: 'Strahlenschutzschilde wirken nur in ihrem Schatten. Kann eine Pflegekraft den Schatten sehen?',
    summary:
      'Eine AR-Lens, die neuen Pflegekräften im Herzkatheterlabor zeigt, wo sie stehen sollten: Ein virtueller Kardiologe führt eine Angiografie durch, während sich die Röntgenstreustrahlung in Originalgröße auf dem echten Boden ausbreitet.',
    when: '2026',
    problem: [
      'Jeder Tritt auf das Röntgenpedal streut Strahlung in den Raum. Man sieht sie nicht, und das Dosimeter meldet sie erst einen Monat später.',
      'Der Kardiologe hat drei fest montierte Schilde, die Pflegekraft nur ein fahrbares. Wer die Hand des Patienten hält, steht schnell außerhalb des Schildschattens. Und wenn der C-Bogen schwenkt, schwenkt die heiße Seite zur Pflegekraft.',
    ],
    approach: [
      {
        title: 'Eine reine dose()-Funktion',
        body: '`dose(x, z, state)` steuert Boden, Ring, Spur, Debriefing, Coach und Tests. Die Röhrenseite ist heißer, ab etwa 1 m gilt das Abstandsquadratgesetz, Cine ≫ Fluoro.',
      },
      {
        title: 'Mittendrin stehen',
        body: 'Mit der Brille liegt das Strahlenfeld auf dem Boden, über den man geht. Wohin man die Füße setzt, ist die eigentliche Lektion.',
      },
      {
        title: 'Lernen → Debriefing → Replay → Prüfung',
        body: 'Das Debriefing vergleicht die eigene Dosis mit der direkt am Patiententisch. Das Replay zeigt den Durchlauf noch einmal. Im Prüfungsmodus ist das Feld unsichtbar: nur die Ansagen des Arztes und das eigene Gedächtnis.',
      },
    ],
    metrics: [
      { label: 'LEAF-Szenariotests bestehen in der Vorschau' },
      { label: 'Dosis bei doppeltem Abstand, berechnet mit dose()' },
      { value: '≥ 80 %', label: 'weniger Dosis im Schatten des Schildes' },
    ],
    decisions: [
      {
        title: 'Nur relative Einheiten, nie µSv',
        why: 'Zahlen ändern sich von Labor zu Labor, die Regeln nicht. Es ist ein Lehrmodell, kein Dosimeter.',
      },
      {
        title: 'Abbildungen berechnet, nicht gezeichnet',
        why: 'Bodenkarte und Abstandsquadrat-Diagramm werden direkt aus dose() gerendert. So kann die Dokumentation nicht vom Code abweichen.',
      },
    ],
    limits: [
      'Noch nicht auf einem Gerät getestet: Es standen keine Spectacles zur Verfügung, daher sind Tragekomfort und echtes Hand-Tracking ungeprüft.',
      'Noch kein Nachweis einer Verhaltensänderung. Eine Vorher-nachher-Studie mit Dosimetern oder einem Quiz würde das prüfen.',
    ],
    demoHint: 'Ziehen Sie Pflegekraft und Schild. Schwenken Sie den C-Bogen. Beobachten Sie Ihre Dosis.',
  },
  electsg: {
    kicker: 'Abschlussprojekt (Capstone) · datenschutzfreundliches E-Voting',
    hook: 'Kann eine Stimme anonym sein und trotzdem nicht doppelt abgegeben werden?',
    summary:
      'Ein E-Voting-System, das jeden Stimmzettel anonym hält und trotzdem doppelte Stimmabgaben verhindert, auf Basis der verknüpfbaren Ringsignaturen aus Moneros RingCT. Ich habe das komplette Whitepaper durchgearbeitet, Teile der Mathematik in C++ implementiert, das Datenbankschema entworfen und den Großteil des Django-Backends gebaut.',
    when: 'Apr. – Sep. 2024',
    role: 'Backend-Lead · Datenbankschema · Team von 5',
    badge: 'Mit Auszeichnung',
    problem: ['Wahlen brauchen zwei Dinge, die sich widersprechen: Niemand darf erfahren, wer einen Stimmzettel abgegeben hat, und niemand darf zweimal wählen.'],
    approach: [
      {
        title: 'Ringsignaturen',
        body: 'Wer wählt, signiert im Namen eines Rings von Wahlberechtigten aus demselben Wahlkreis. Die Prüfstelle weiß, dass die Signatur von einem Ringmitglied stammt, aber nie, von welchem.',
      },
      {
        title: 'Verknüpfbarkeit',
        body: 'Jede Signatur enthält ein Key Image, das aus dem privaten Schlüssel abgeleitet wird. Zwei Stimmzettel mit demselben Schlüssel teilen es, daher wird der zweite abgelehnt, ohne die Identität preiszugeben.',
      },
      {
        title: 'Ein Schema, das Wählende und Stimmzettel trennt',
        body: 'Ich habe die Datenbank entworfen. Die Identitäten der Wählenden (gehashte persönliche Daten plus öffentlicher Schlüssel) liegen in einer Tabelle; Wahlmünzen und Stimmdatensätze verweisen nur auf einen Wahlkreis. Kein Fremdschlüssel führt von einer Person zu einem Stimmzettel, und das Key Image ist der Primärschlüssel des Stimmdatensatzes, sodass schon die Datenbank eine zweite Stimme ablehnt.',
      },
      {
        title: 'Django-Backend, C++-Kryptoservice',
        body: 'Ich habe den Großteil des Django-Backends gebaut: Konten und Rollen, Wahlkreise, Kandidierende, Wahlphasen und den Ablauf der Stimmabgabe. Der C++-Service des Teams enthält die RingCT-Kryptografie hinter gRPC; dazu habe ich Teile der Mathematik beigetragen.',
      },
    ],
    metrics: [
      { label: 'Note im Abschlussprojekt · mit Auszeichnung' },
      { value: '6 Mon.', label: 'Team von 5 Personen, Backend geleitet' },
    ],
    decisions: [
      {
        title: 'Erst das ganze Paper lesen',
        why: 'Ich habe das komplette RingCT-Whitepaper durchgearbeitet, bevor ich eine Zeile der Mathematik geschrieben habe. Sie zu implementieren ist der Unterschied zwischen Kryptografie benutzen und sie verstehen.',
      },
      {
        title: 'Unverknüpfbarkeit im Schema, nicht nur in der Kryptografie',
        why: 'Ringsignaturen verbergen, wer signiert hat, doch ein einziger Fremdschlüssel vom Stimmzettel zur Person würde das zunichtemachen. Stimmzettel sind nur über Wahlkreis und Key Image adressiert, daher verbindet kein Abfragepfad die beiden.',
      },
    ],
    limits: [
      'Akademisches Abschlussprojekt, nicht auditiert.',
      'Die Datensätze der Wahlmünzen werden noch nicht gemischt, daher könnte die Einfügereihenfolge verraten, wer welche Münze erhalten hat (im Code als TODO markiert).',
      'Die Wahlbehörde erzeugt und verwaltet die Schlüssel aller Wählenden und muss daher vertrauenswürdig sein.',
    ],
    demoHint: 'Geben Sie im Ring eine Stimme ab und versuchen Sie dann, ein zweites Mal zu wählen.',
  },
  procurement: {
    kicker: 'Smart City Future Hackathon 2026 · 48 Stunden',
    hook: 'Kann KI die öffentliche Beschaffung beschleunigen, ohne Menschen die Entscheidung abzunehmen?',
    summary:
      'Ein Assistent mit Human in the Loop für die kommunale Beschaffung: Er prüft Anträge gegen Budget und Lieferantenregister, erzeugt die passenden Formulare und bewertet Angebote mit Begründungen, die vor jeder Entscheidung von der Sachbearbeitung geprüft werden.',
    when: 'Nov. 2026',
    role: 'Co-Entwicklung',
    badge: '3. Platz',
    problem: [
      'Kommunale Beschaffung ist langsam, formularlastig und muss nachvollziehbar sein. Eine KI-Entscheidung als Blackbox ist in der öffentlichen Verwaltung nicht akzeptabel.',
    ],
    approach: [
      {
        title: 'Antragsaufnahme & dynamische Formulare',
        body: 'Anträge werden gegen ein Beispielbudget und ein Beispiel-Lieferantenregister geprüft und in die passenden Formulare überführt.',
      },
      { title: 'Multikriterielle Angebotsbewertung', body: 'Angebote werden pro Kriterium bewertet, mit einer schriftlichen Begründung für jede Bewertung.' },
      {
        title: 'Die Sachbearbeitung entscheidet',
        body: 'Jede Bewertung wird vor einer Entscheidung von einem Menschen geprüft. Ein Hilfe-Assistent kennt nur das Handbuch und die Prozessschritte und kann nichts verändern.',
      },
    ],
    metrics: [
      { value: '3.', label: 'Platz · Smart City Future Hackathon 2026' },
      { label: 'von der Aufgabe zum funktionierenden Prototyp' },
      { label: 'Secrets im Docker-Image (per Check verifiziert)' },
    ],
    decisions: [
      {
        title: 'Human in the Loop als Prinzip',
        why: 'Die KI begründet, die Sachbearbeitung entscheidet. Erst das macht den Einsatz in einer Behörde möglich.',
      },
      { title: 'Tests mocken Gemini', why: 'Die Testsuite läuft ohne API-Key und Netzwerk und greift nie auf die Demo-Datenbank zu.' },
    ],
    limits: ['Ein 48-Stunden-Prototyp mit Beispieldaten; das Kubernetes-Beispiel ist ungetestet.'],
    demoHint: 'Gewichten Sie die Kriterien neu. Das Ranking begründet sich selbst, aber Sie entscheiden.',
  },
  hpo: {
    kicker: 'Seminararbeit · Universität Hildesheim',
    hook: 'Warum erreichen 8 zufällige Versuche so viel wie ein Grid mit 256?',
    summary:
      'Eine kritische Einordnung von Bergstra & Bengio (JMLR 2012) gegenüber späteren HPO-Arbeiten (TPE, SMAC, Hyperband, BOHB, Overtuning), mit nachimplementiertem Kernexperiment.',
    when: 'Okt. – Dez. 2026',
    problem: [
      'Grid Search verbraucht den Großteil des Budgets damit, dieselben Werte der wichtigen Hyperparameter erneut zu testen, weil die meisten Hyperparameter kaum eine Rolle spielen.',
    ],
    approach: [
      {
        title: 'Geringe effektive Dimensionalität',
        body: 'Wenn nur eine von zwei Achsen zählt, testet ein 16×16-Grid 16 verschiedene Werte davon. 16 zufällige Punkte testen ebenfalls 16, für 1/16 der Kosten.',
      },
      {
        title: 'Erst nachimplementieren, dann kritisieren',
        body: 'RBF-SVM über 2000 Wiederholungen, anschließend die Einordnung des Papers gegenüber TPE, SMAC, Hyperband, BOHB und Overtuning.',
      },
    ],
    metrics: [{ label: 'zufällige Versuche erreichten ein volles Grid' }, { label: 'Wiederholungen des RBF-SVM-Experiments' }],
    decisions: [{ title: '2000-mal wiederholen', why: 'Ein einzelner Lauf von Random Search beweist nichts. Die Verteilung ist das Ergebnis.' }],
    limits: ['Die interaktive Demo veranschaulicht das Argument; sie ist nicht das exakte Experiment des Papers.'],
    demoHint: 'Gleiches Budget, zwei Strategien. Lassen Sie sie gegeneinander antreten.',
  },
};
