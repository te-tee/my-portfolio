/**
 * Festivals & Food: the data behind the 3D world (/festivals).
 *
 * A country has cities; each city stages one or more festivals; each festival can introduce
 * up to three of the country's signature foods. Germany is the first country; the shape is the
 * same for the ones that follow (Myanmar, Singapore, Thailand), so adding one is data plus a
 * city builder in components/festivals/engine.
 */
export type L = { en: string; de: string };

export type CityId = 'hildesheim' | 'koeln' | 'muenchen' | 'yangon' | 'bagan' | 'chinatown' | 'geylang' | 'marinabay' | 'bangkok';

export type City = {
  id: CityId;
  name: L;
  region: L;
  /** lon, lat: where the city sits on the map */
  at: [number, number];
  /** the landmark you see from above */
  landmark: L;
  intro: L;
  season: 'winter' | 'carnival' | 'autumn' | 'tropical' | 'dry';
};

/** A landmark worth a visit on its own (Bagan's temples). */
export type Place = {
  id: string;
  city: CityId;
  name: L;
  local: string;
  built: L;
  tagline: L;
  body: L[];
  facts: { k: L; v: L }[];
};

export type Festival = {
  id: string;
  city: CityId;
  name: L;
  /** the name people say on the street */
  local: string;
  when: L;
  /** months it runs, 1–12 (wraps over the new year if from > to) */
  months: [number, number];
  tagline: L;
  body: L[];
  facts: { k: L; v: L }[];
  foods: string[];
};

export type Food = {
  id: string;
  city: CityId;
  name: L;
  local: string;
  tagline: L;
  body: L;
  facts: { k: L; v: L }[];
};

export type Country = {
  id: string;
  name: L;
  intro: L;
  cities: City[];
  festivals: Festival[];
  foods: Food[];
  places: Place[];
};

export const germany: Country = {
  id: 'de',
  name: { en: 'Germany', de: 'Deutschland' },
  intro: {
    en: 'Three cities, three festivals, four things to eat. Start in Hildesheim, where I live, then follow the route south.',
    de: 'Drei Städte, drei Feste, vier Dinge zum Essen. Los geht es in Hildesheim, wo ich wohne, dann der Route nach Süden folgen.',
  },
  cities: [
    {
      id: 'hildesheim',
      name: { en: 'Hildesheim', de: 'Hildesheim' },
      region: { en: 'Lower Saxony', de: 'Niedersachsen' },
      at: [9.95, 52.15],
      landmark: { en: 'Knochenhaueramtshaus and St. Michael’s', de: 'Knochenhaueramtshaus und St. Michaelis' },
      intro: {
        en: 'A thousand-year-old cathedral town south of Hanover. The Marktplatz was destroyed in 1945 and rebuilt timber by timber in the 1980s. St. Michael’s church on the hill is a UNESCO World Heritage Site.',
        de: 'Eine tausendjährige Bischofsstadt südlich von Hannover. Der Marktplatz wurde 1945 zerstört und in den 1980ern Balken für Balken wieder aufgebaut. St. Michaelis auf dem Hügel ist UNESCO-Welterbe.',
      },
      season: 'winter',
    },
    {
      id: 'koeln',
      name: { en: 'Cologne', de: 'Köln' },
      region: { en: 'North Rhine-Westphalia', de: 'Nordrhein-Westfalen' },
      at: [6.96, 50.94],
      landmark: { en: 'Cologne Cathedral and the Hohenzollern Bridge', de: 'Kölner Dom und Hohenzollernbrücke' },
      intro: {
        en: 'Germany’s carnival capital on the Rhine. The cathedral’s twin spires rise 157 metres; building it took from 1248 to 1880. Trains cross the river beside it on the Hohenzollern Bridge.',
        de: 'Deutschlands Karnevalshauptstadt am Rhein. Die Domtürme ragen 157 Meter hoch; gebaut wurde von 1248 bis 1880. Daneben fahren die Züge über die Hohenzollernbrücke.',
      },
      season: 'carnival',
    },
    {
      id: 'muenchen',
      name: { en: 'Munich', de: 'München' },
      region: { en: 'Bavaria', de: 'Bayern' },
      at: [11.58, 48.14],
      landmark: { en: 'Frauenkirche and the Theresienwiese', de: 'Frauenkirche und Theresienwiese' },
      intro: {
        en: 'The Bavarian capital, an hour from the Alps. The two domed towers of the Frauenkirche have marked the skyline since 1525, and every autumn the Theresienwiese becomes a city of tents.',
        de: 'Die bayerische Landeshauptstadt, eine Stunde vor den Alpen. Die zwei Hauben der Frauenkirche prägen die Silhouette seit 1525, und jeden Herbst wird die Theresienwiese zur Zeltstadt.',
      },
      season: 'autumn',
    },
  ],
  festivals: [
    {
      id: 'weihnachtsmarkt',
      city: 'hildesheim',
      name: { en: 'Christmas market', de: 'Weihnachtsmarkt' },
      local: 'Weihnachtsmarkt',
      when: { en: 'Advent, late November to Christmas', de: 'Advent, Ende November bis Weihnachten' },
      months: [11, 12],
      tagline: {
        en: 'Wooden huts, string lights and something hot to hold.',
        de: 'Holzbuden, Lichterketten und etwas Warmes in der Hand.',
      },
      body: [
        {
          en: 'Every Advent, wooden huts fill the Marktplatz in front of the half-timbered Knochenhaueramtshaus. People meet after work for mulled wine, roasted almonds and a sausage from the grill, and a tall fir stands lit in the middle of the square.',
          de: 'Jeden Advent füllen Holzbuden den Marktplatz vor dem Knochenhaueramtshaus. Nach der Arbeit trifft man sich auf Glühwein, gebrannte Mandeln und eine Wurst vom Grill, und in der Mitte steht eine hohe, beleuchtete Tanne.',
        },
        {
          en: 'Christmas markets go back to the late Middle Ages. Dresden’s Striezelmarkt, one of the oldest, was first held in 1434. Today almost every German town has one.',
          de: 'Weihnachtsmärkte gibt es seit dem Spätmittelalter. Der Dresdner Striezelmarkt, einer der ältesten, fand zum ersten Mal 1434 statt. Heute hat fast jede deutsche Stadt einen.',
        },
      ],
      facts: [
        { k: { en: 'Since', de: 'Seit' }, v: { en: 'Late Middle Ages', de: 'Spätmittelalter' } },
        { k: { en: 'Drink', de: 'Getränk' }, v: { en: 'Glühwein, mulled wine', de: 'Glühwein' } },
        { k: { en: 'Where', de: 'Wo' }, v: { en: 'Marktplatz, Hildesheim', de: 'Marktplatz, Hildesheim' } },
      ],
      foods: ['bratwurst', 'stollen'],
    },
    {
      id: 'karneval',
      city: 'koeln',
      name: { en: 'Cologne Carnival', de: 'Kölner Karneval' },
      local: 'Fastelovend',
      when: { en: 'Opens 11 November at 11:11; street carnival in February or March', de: 'Beginn am 11.11. um 11:11 Uhr; Straßenkarneval im Februar oder März' },
      months: [2, 3],
      tagline: {
        en: 'Costumes, marching bands and a million people shouting “Kölle Alaaf!”',
        de: 'Kostüme, Spielmannszüge und eine Million Menschen, die „Kölle Alaaf!“ rufen.',
      },
      body: [
        {
          en: 'The season opens on 11 November at 11:11, but the street carnival is the week before Lent. It starts on Weiberfastnacht, when women snip off men’s ties, and peaks on Rosenmontag with a parade several kilometres long through the old town.',
          de: 'Die Session beginnt am 11.11. um 11:11 Uhr, der Straßenkarneval ist aber die Woche vor der Fastenzeit. Er startet an Weiberfastnacht, wenn Frauen den Männern die Krawatten abschneiden, und gipfelt am Rosenmontag in einem kilometerlangen Zug durch die Altstadt.',
        },
        {
          en: 'From the floats, people throw “Kamelle” (sweets) and flowers into the crowd. Everyone is in costume, and strangers link arms and sway to carnival songs in the street.',
          de: 'Von den Wagen fliegen Kamelle und Strüßjer in die Menge. Alle sind kostümiert, und Fremde haken sich unter und schunkeln auf der Straße zu Karnevalsliedern.',
        },
      ],
      facts: [
        { k: { en: 'Shout', de: 'Ruf' }, v: { en: 'Kölle Alaaf!', de: 'Kölle Alaaf!' } },
        { k: { en: 'Peak', de: 'Höhepunkt' }, v: { en: 'Rosenmontag parade', de: 'Rosenmontagszug' } },
        { k: { en: 'Thrown', de: 'Geworfen' }, v: { en: 'Kamelle, sweets', de: 'Kamelle' } },
      ],
      foods: ['berliner'],
    },
    {
      id: 'oktoberfest',
      city: 'muenchen',
      name: { en: 'Oktoberfest', de: 'Oktoberfest' },
      local: 'Wiesn',
      when: { en: 'Late September to the first Sunday in October', de: 'Ende September bis zum ersten Sonntag im Oktober' },
      months: [9, 10],
      tagline: {
        en: 'It began with a royal wedding and a horse race in 1810.',
        de: 'Alles begann 1810 mit einer königlichen Hochzeit und einem Pferderennen.',
      },
      body: [
        {
          en: 'Crown Prince Ludwig of Bavaria married Princess Therese on 12 October 1810, and Munich celebrated with horse races on a meadow outside the city. The meadow was named after her: the Theresienwiese, or “Wiesn” for short.',
          de: 'Kronprinz Ludwig von Bayern heiratete am 12. Oktober 1810 Prinzessin Therese, und München feierte mit einem Pferderennen auf einer Wiese vor der Stadt. Die Wiese bekam ihren Namen: Theresienwiese, kurz „Wiesn“.',
        },
        {
          en: 'Today about six million people visit over sixteen to eighteen days. Huge beer tents, a Ferris wheel and fairground rides fill the field, and many come in Dirndl and Lederhosen.',
          de: 'Heute kommen in sechzehn bis achtzehn Tagen rund sechs Millionen Menschen. Riesige Bierzelte, ein Riesenrad und Fahrgeschäfte füllen die Wiese, und viele kommen in Dirndl und Lederhosen.',
        },
      ],
      facts: [
        { k: { en: 'First held', de: 'Erstmals' }, v: { en: '1810', de: '1810' } },
        { k: { en: 'Visitors', de: 'Besucher' }, v: { en: 'About 6 million', de: 'Rund 6 Millionen' } },
        { k: { en: 'Opening', de: 'Eröffnung' }, v: { en: '“O’zapft is!”, the first keg is tapped', de: '„O’zapft is!“, das erste Fass' } },
      ],
      foods: ['brezel'],
    },
  ],
  places: [],
  foods: [
    {
      id: 'bratwurst',
      city: 'hildesheim',
      name: { en: 'Bratwurst', de: 'Bratwurst' },
      local: 'Bratwurst im Brötchen',
      tagline: { en: 'Grilled sausage in a crusty roll, with mustard.', de: 'Gegrillte Wurst im Brötchen, mit Senf.' },
      body: {
        en: 'A pork sausage grilled over charcoal and served in a bread roll that is always too short for it. Every region has its own: the Thuringian Rostbratwurst has protected EU status, and in Nuremberg they are finger-sized and come three to a roll.',
        de: 'Eine Schweinswurst vom Holzkohlegrill, im Brötchen, das immer zu kurz ist. Jede Region hat ihre eigene: Die Thüringer Rostbratwurst ist EU-geschützt, und in Nürnberg sind sie fingerklein und kommen zu dritt ins Brötchen.',
      },
      facts: [
        { k: { en: 'With', de: 'Mit' }, v: { en: 'Mustard', de: 'Senf' } },
        { k: { en: 'Where', de: 'Wo' }, v: { en: 'Every market and football stadium', de: 'Auf jedem Markt und in jedem Stadion' } },
      ],
    },
    {
      id: 'stollen',
      city: 'hildesheim',
      name: { en: 'Christstollen', de: 'Christstollen' },
      local: 'Stollen',
      tagline: { en: 'Fruit bread under a thick coat of sugar.', de: 'Früchtebrot unter einer dicken Zuckerschicht.' },
      body: {
        en: 'A heavy yeast bread with raisins, candied peel and almonds, brushed with melted butter and buried in powdered sugar. The shape is said to recall the Christ child wrapped in cloth. Bakers make it weeks ahead, because it gets better as it rests.',
        de: 'Ein schwerer Hefeteig mit Rosinen, Zitronat, Orangeat und Mandeln, mit Butter bestrichen und in Puderzucker gehüllt. Die Form soll an das gewickelte Christkind erinnern. Bäcker backen ihn Wochen vorher, denn er wird besser, wenn er ruht.',
      },
      facts: [
        { k: { en: 'Famous from', de: 'Berühmt aus' }, v: { en: 'Dresden', de: 'Dresden' } },
        { k: { en: 'Eat it', de: 'Gegessen' }, v: { en: 'Thin slices, all of Advent', de: 'In dünnen Scheiben, den ganzen Advent' } },
      ],
    },
    {
      id: 'berliner',
      city: 'koeln',
      name: { en: 'Berliner', de: 'Berliner' },
      local: 'Berliner',
      tagline: { en: 'A jam doughnut, with one prank in every batch.', de: 'Ein Krapfen mit Marmelade, und einer im Blech ist ein Scherz.' },
      body: {
        en: 'Fried yeast dough filled with jam and rolled in sugar. Carnival is the last party before Lent, so it was the time to use up fat, eggs and sugar. Cologne calls them Berliner, Munich Krapfen and Berlin Pfannkuchen. By tradition, one in a batch is filled with mustard.',
        de: 'Frittierter Hefeteig mit Marmelade, in Zucker gewälzt. Karneval ist das letzte Fest vor der Fastenzeit, also die Zeit, Fett, Eier und Zucker aufzubrauchen. In Köln heißen sie Berliner, in München Krapfen, in Berlin Pfannkuchen. Traditionell ist einer im Blech mit Senf gefüllt.',
      },
      facts: [
        { k: { en: 'Filling', de: 'Füllung' }, v: { en: 'Plum or strawberry jam', de: 'Pflaumenmus oder Erdbeerkonfitüre' } },
        { k: { en: 'Also eaten', de: 'Auch an' }, v: { en: 'New Year’s Eve', de: 'Silvester' } },
      ],
    },
    {
      id: 'brezel',
      city: 'muenchen',
      name: { en: 'Brezel', de: 'Brezn' },
      local: 'Brezn',
      tagline: { en: 'The Bavarian pretzel: dark crust, soft middle, coarse salt.', de: 'Die bayerische Brezn: dunkle Kruste, weiche Mitte, grobes Salz.' },
      body: {
        en: 'The dough is dipped in a lye solution before baking, which gives the deep brown, shiny crust. A Bavarian Brezn has a thick, soft “belly” and thin, crisp arms. At the Wiesn they are as big as a plate and come with Obatzda, a spiced cheese spread.',
        de: 'Vor dem Backen wird der Teig in Natronlauge getaucht, das gibt die tiefbraune, glänzende Kruste. Eine bayerische Brezn hat einen dicken, weichen „Bauch“ und dünne, knusprige Ärmchen. Auf der Wiesn sind sie tellergroß und kommen mit Obatzda.',
      },
      facts: [
        { k: { en: 'Crust', de: 'Kruste' }, v: { en: 'Lye-dipped, then baked', de: 'Laugengebäck' } },
        { k: { en: 'With', de: 'Mit' }, v: { en: 'Obatzda, butter or Weißwurst', de: 'Obatzda, Butter oder Weißwurst' } },
      ],
    },
  ],
};

export const placeById = (c: Country, id: string) => c.places.find((f) => f.id === id);
export const festivalById = (c: Country, id: string) => c.festivals.find((f) => f.id === id);
export const foodById = (c: Country, id: string) => c.foods.find((f) => f.id === id);
export const cityById = (c: Country, id: string) => c.cities.find((x) => x.id === id);

/** Is a festival running this month? */
export function isOn(f: Festival, now = new Date()) {
  const m = now.getMonth() + 1;
  const [a, b] = f.months;
  return a <= b ? m >= a && m <= b : m >= a || m <= b;
}
