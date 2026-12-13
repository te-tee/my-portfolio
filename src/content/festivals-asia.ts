/**
 * Festivals & Food: Myanmar, Singapore and Thailand, the other stops on my route.
 * Same shape as Germany (content/festivals.ts).
 */
import type { Country } from './festivals';

export const myanmar: Country = {
  id: 'mm',
  name: { en: 'Myanmar', de: 'Myanmar' },
  intro: {
    en: 'Where I grew up. Yangon in the delta, with its golden pagoda and three festivals of water and light, and Bagan up the Ayeyarwady, a plain of temples a thousand years old.',
    de: 'Hier bin ich aufgewachsen. Yangon im Delta, mit seiner goldenen Pagode und drei Festen aus Wasser und Licht, und Bagan den Ayeyarwady hinauf, eine Ebene voller tausendjähriger Tempel.',
  },
  cities: [
    {
      id: 'yangon',
      name: { en: 'Yangon', de: 'Yangon' },
      region: { en: 'Yangon Region', de: 'Region Yangon' },
      at: [96.16, 16.84],
      landmark: { en: 'Shwedagon Pagoda and Sule Pagoda', de: 'Shwedagon-Pagode und Sule-Pagode' },
      intro: {
        en: 'Myanmar’s largest city, on the Yangon River. The gilded Shwedagon Pagoda rises almost 100 metres over the city, and the streets of the old centre are laid out around the Sule Pagoda.',
        de: 'Die größte Stadt Myanmars, am Yangon-Fluss. Die vergoldete Shwedagon-Pagode ragt fast 100 Meter über die Stadt, und die Straßen der Altstadt sind um die Sule-Pagode angelegt.',
      },
      season: 'tropical',
    },
    {
      id: 'bagan',
      name: { en: 'Bagan', de: 'Bagan' },
      region: { en: 'Mandalay Region', de: 'Region Mandalay' },
      at: [94.86, 21.17],
      landmark: { en: 'Ananda Temple, Shwezigon and Shwesandaw', de: 'Ananda-Tempel, Shwezigon und Shwesandaw' },
      intro: {
        en: 'Capital of the first Burmese kingdom from the 11th to the 13th century. Kings and villagers built more than ten thousand temples on the plain beside the Ayeyarwady, and over two thousand still stand. At dawn, hot air balloons drift over them. A UNESCO World Heritage Site since 2019.',
        de: 'Hauptstadt des ersten birmanischen Königreichs vom 11. bis zum 13. Jahrhundert. Könige und Dorfbewohner bauten auf der Ebene am Ayeyarwady über zehntausend Tempel, mehr als zweitausend stehen noch. Im Morgengrauen schweben Heißluftballons darüber. Seit 2019 UNESCO-Welterbe.',
      },
      season: 'dry',
    },
  ],
  festivals: [
    {
      id: 'thingyan',
      city: 'yangon',
      name: { en: 'Thingyan', de: 'Thingyan' },
      local: 'Thingyan',
      when: { en: 'Mid-April, the days before the Myanmar New Year', de: 'Mitte April, die Tage vor dem birmanischen Neujahr' },
      months: [4, 4],
      tagline: { en: 'Four days of water to wash away the old year.', de: 'Vier Tage Wasser, um das alte Jahr abzuwaschen.' },
      body: [
        {
          en: 'Thingyan is the water festival before the Myanmar New Year. For four days everyone in the street gets soaked: people throw and splash water, and stages called mandat line the roads with music and hoses aimed at trucks full of young people.',
          de: 'Thingyan ist das Wasserfest vor dem birmanischen Neujahr. Vier Tage lang wird jeder auf der Straße nass: Man schüttet und spritzt Wasser, und an den Straßen stehen Bühnen, Mandat genannt, mit Musik und Schläuchen, die auf vorbeifahrende Lastwagen voller junger Leute zielen.',
        },
        {
          en: 'On New Year’s Day the mood turns quiet. People free fish, wash the hair of their elders and keep the Buddhist precepts. Neighbours make mont lone yay baw together, and one ball in a batch may hide a chilli.',
          de: 'Am Neujahrstag wird es still. Man lässt Fische frei, wäscht den Älteren die Haare und hält die buddhistischen Gebote. Nachbarn machen gemeinsam Mont Lone Yay Baw, und in einer Kugel steckt manchmal eine Chili.',
        },
      ],
      facts: [
        { k: { en: 'Lasts', de: 'Dauer' }, v: { en: 'Four days, then New Year', de: 'Vier Tage, dann Neujahr' } },
        { k: { en: 'Stages', de: 'Bühnen' }, v: { en: 'Mandat, with hoses', de: 'Mandat, mit Schläuchen' } },
        { k: { en: 'Means', de: 'Bedeutung' }, v: { en: 'The sun’s passage into a new year', de: 'Der Übergang der Sonne ins neue Jahr' } },
      ],
      foods: ['montloneyaybaw'],
    },
    {
      id: 'thadingyut',
      city: 'yangon',
      name: { en: 'Thadingyut', de: 'Thadingyut' },
      local: 'Thadingyut',
      when: { en: 'Full moon of Thadingyut, in October', de: 'Vollmond im Monat Thadingyut, im Oktober' },
      months: [10, 10],
      tagline: { en: 'Three nights of lights to welcome the Buddha back.', de: 'Drei Lichternächte, um den Buddha zurückzuholen.' },
      body: [
        {
          en: 'Thadingyut ends Buddhist Lent. The story goes that the Buddha came down from the heavens on this night, and people light his way: candles, paper lanterns and strings of bulbs on every house, monastery and pagoda, for three nights.',
          de: 'Thadingyut beendet die buddhistische Fastenzeit. Der Überlieferung nach stieg der Buddha in dieser Nacht vom Himmel herab, und die Menschen erleuchten seinen Weg: Kerzen, Papierlaternen und Lichterketten an jedem Haus, Kloster und jeder Pagode, drei Nächte lang.',
        },
        {
          en: 'It is also the time to thank parents, teachers and elders. Younger people kneel and bow to them and bring gifts, and the elders bless them in return.',
          de: 'Es ist auch die Zeit, Eltern, Lehrern und Älteren zu danken. Jüngere knien sich vor ihnen nieder, bringen Geschenke und werden dafür gesegnet.',
        },
      ],
      facts: [
        { k: { en: 'Lasts', de: 'Dauer' }, v: { en: 'Three nights', de: 'Drei Nächte' } },
        { k: { en: 'Marks', de: 'Anlass' }, v: { en: 'The end of Buddhist Lent', de: 'Ende der buddhistischen Fastenzeit' } },
      ],
      foods: [],
    },
    {
      id: 'tazaungdaing',
      city: 'yangon',
      name: { en: 'Tazaungdaing', de: 'Tazaungdaing' },
      local: 'Tazaungdaing',
      when: { en: 'Full moon of Tazaungmon, in November', de: 'Vollmond im Monat Tazaungmon, im November' },
      months: [11, 11],
      tagline: { en: 'Weaving robes through the night, and balloons of fire.', de: 'Roben weben die ganze Nacht, und Ballons aus Feuer.' },
      body: [
        {
          en: 'The second festival of lights. At the Shwedagon Pagoda, teams of weavers race through the night to finish new robes for the Buddha images by dawn. The robes are called matho thingan, “robes not left until tomorrow”.',
          de: 'Das zweite Lichterfest. An der Shwedagon-Pagode weben Teams um die Wette die ganze Nacht, um bis zum Morgengrauen neue Roben für die Buddhastatuen fertigzustellen. Sie heißen Matho Thingan, „Roben, die nicht bis morgen warten“.',
        },
        {
          en: 'In Taunggyi, in Shan State, the same full moon brings the fire balloon festival: huge hot air balloons hung with lanterns and fireworks rise into the night.',
          de: 'In Taunggyi im Shan-Staat bringt derselbe Vollmond das Feuerballonfest: Riesige Heißluftballons mit Laternen und Feuerwerk steigen in die Nacht.',
        },
      ],
      facts: [
        { k: { en: 'Where', de: 'Wo' }, v: { en: 'Shwedagon Pagoda platform', de: 'Plattform der Shwedagon-Pagode' } },
        { k: { en: 'Contest', de: 'Wettbewerb' }, v: { en: 'Weaving robes overnight', de: 'Roben weben über Nacht' } },
      ],
      foods: [],
    },
  ],
  places: [
    {
      id: 'ananda',
      city: 'bagan',
      name: { en: 'Ananda Temple', de: 'Ananda-Tempel' },
      local: 'Ananda Phaya',
      built: { en: 'Built around 1105', de: 'Erbaut um 1105' },
      tagline: { en: 'The white temple with the golden spire.', de: 'Der weiße Tempel mit der goldenen Spitze.' },
      body: [
        {
          en: 'King Kyansittha built Ananda around 1105, and it is one of the best preserved temples on the plain. Its cross-shaped plan has a doorway on each side, and inside four standing Buddha images, each about nine metres tall, face north, south, east and west.',
          de: 'König Kyansittha ließ Ananda um 1105 bauen, und er gehört zu den am besten erhaltenen Tempeln der Ebene. Der kreuzförmige Grundriss hat auf jeder Seite ein Tor, und innen blicken vier stehende Buddhas, jeder etwa neun Meter hoch, nach Norden, Süden, Osten und Westen.',
        },
        {
          en: 'Its spire was gilded for the temple’s 900th anniversary in 1990, and its terraces are lined with glazed tiles showing scenes from the Buddha’s earlier lives.',
          de: 'Die Spitze wurde zum 900. Jubiläum 1990 vergoldet, und auf den Terrassen erzählen glasierte Kacheln aus den früheren Leben des Buddha.',
        },
      ],
      facts: [
        { k: { en: 'King', de: 'König' }, v: { en: 'Kyansittha', de: 'Kyansittha' } },
        { k: { en: 'Inside', de: 'Innen' }, v: { en: 'Four standing Buddhas', de: 'Vier stehende Buddhas' } },
      ],
    },
    {
      id: 'shwezigon',
      city: 'bagan',
      name: { en: 'Shwezigon Pagoda', de: 'Shwezigon-Pagode' },
      local: 'Shwezigon Paya',
      built: { en: 'Finished around 1102', de: 'Vollendet um 1102' },
      tagline: { en: 'The golden bell that every later pagoda copied.', de: 'Die goldene Glocke, die jede spätere Pagode kopierte.' },
      body: [
        {
          en: 'King Anawrahta, who founded the Bagan kingdom, began the Shwezigon, and King Kyansittha finished it. It is said to hold relics of the Buddha.',
          de: 'König Anawrahta, der Gründer des Reichs von Bagan, begann den Bau der Shwezigon, König Kyansittha vollendete ihn. Sie soll Reliquien des Buddha bergen.',
        },
        {
          en: 'Its solid, bell-shaped stupa on three square terraces, covered in gold leaf, became the model for pagodas all over Myanmar.',
          de: 'Der massive, glockenförmige Stupa auf drei quadratischen Terrassen, mit Blattgold bedeckt, wurde zum Vorbild für Pagoden in ganz Myanmar.',
        },
      ],
      facts: [
        { k: { en: 'Begun by', de: 'Begonnen von' }, v: { en: 'King Anawrahta', de: 'König Anawrahta' } },
        { k: { en: 'Style', de: 'Stil' }, v: { en: 'Bell-shaped stupa', de: 'Glockenförmiger Stupa' } },
      ],
    },
    {
      id: 'shwesandaw',
      city: 'bagan',
      name: { en: 'Shwesandaw Pagoda', de: 'Shwesandaw-Pagode' },
      local: 'Shwesandaw Paya',
      built: { en: 'Built around 1057', de: 'Erbaut um 1057' },
      tagline: { en: 'Five terraces, and the view everyone came for.', de: 'Fünf Terrassen, und der Ausblick, für den alle kamen.' },
      body: [
        {
          en: 'King Anawrahta built the Shwesandaw after conquering Thaton in 1057. Five steep terraces lead up to a cylindrical stupa, among the tallest on the plain.',
          de: 'König Anawrahta baute die Shwesandaw, nachdem er 1057 Thaton erobert hatte. Fünf steile Terrassen führen zu einem zylindrischen Stupa, einem der höchsten der Ebene.',
        },
        {
          en: 'For years, people climbed it to watch the sun set over thousands of temples and the balloons rise at dawn. Climbing is no longer allowed, to protect the monument.',
          de: 'Jahrelang stiegen Besucher hinauf, um die Sonne über Tausenden Tempeln untergehen und morgens die Ballons aufsteigen zu sehen. Heute ist das Klettern verboten, um das Bauwerk zu schützen.',
        },
      ],
      facts: [
        { k: { en: 'Terraces', de: 'Terrassen' }, v: { en: 'Five', de: 'Fünf' } },
        { k: { en: 'Known for', de: 'Bekannt für' }, v: { en: 'Sunset over the plain', de: 'Sonnenuntergang über der Ebene' } },
      ],
    },
  ],
  foods: [
    {
      id: 'mohinga',
      city: 'yangon',
      name: { en: 'Mohinga', de: 'Mohinga' },
      local: 'Mohinga',
      tagline: { en: 'Fish noodle soup, the national breakfast.', de: 'Fischnudelsuppe, das Nationalfrühstück.' },
      body: {
        en: 'Thin rice noodles in a fish broth thickened with toasted rice flour, flavoured with lemongrass, ginger and the tender core of the banana stem. On top: boiled egg, crispy fritters, coriander and a squeeze of lime. Sold from street stalls from early morning.',
        de: 'Dünne Reisnudeln in einer Fischbrühe, gebunden mit geröstetem Reismehl, gewürzt mit Zitronengras, Ingwer und dem Mark des Bananenstamms. Obendrauf: gekochtes Ei, knusprige Krapfen, Koriander und Limette. Ab dem frühen Morgen an Straßenständen zu haben.',
      },
      facts: [
        { k: { en: 'When', de: 'Wann' }, v: { en: 'Breakfast', de: 'Zum Frühstück' } },
        { k: { en: 'With', de: 'Mit' }, v: { en: 'Fritters, egg, lime', de: 'Krapfen, Ei, Limette' } },
      ],
    },
    {
      id: 'lahpet',
      city: 'yangon',
      name: { en: 'Lahpet thoke', de: 'Lahpet Thoke' },
      local: 'Lahpet thoke',
      tagline: { en: 'A salad of fermented tea leaves and crunchy beans.', de: 'Ein Salat aus fermentierten Teeblättern und knusprigen Bohnen.' },
      body: {
        en: 'Fermented tea leaves mixed with fried beans, peanuts, sesame, garlic, tomato, cabbage and chilli. Myanmar is one of the few places that eats its tea as well as drinking it. Lahpet was once offered to settle disputes, and it is still served to guests in nearly every home and teashop.',
        de: 'Fermentierte Teeblätter mit frittierten Bohnen, Erdnüssen, Sesam, Knoblauch, Tomate, Kohl und Chili. Myanmar ist eines der wenigen Länder, in denen man Tee isst, nicht nur trinkt. Lahpet wurde früher zur Versöhnung angeboten und wird bis heute Gästen in fast jedem Haus und Teehaus serviert.',
      },
      facts: [
        { k: { en: 'Leaf', de: 'Blatt' }, v: { en: 'Fermented green tea', de: 'Fermentierter grüner Tee' } },
        { k: { en: 'Where', de: 'Wo' }, v: { en: 'Teashops and homes', de: 'Teehäuser und zu Hause' } },
      ],
    },
    {
      id: 'montloneyaybaw',
      city: 'yangon',
      name: { en: 'Mont lone yay baw', de: 'Mont Lone Yay Baw' },
      local: 'Mont lone yay baw',
      tagline: { en: 'Rice balls with a melting palm sugar heart.', de: 'Reisbällchen mit flüssigem Palmzuckerkern.' },
      body: {
        en: 'Balls of glutinous rice dough with a lump of jaggery, palm sugar, inside. They are boiled until they float, then rolled in grated coconut. The name means “round snacks floating in water”. During Thingyan, neighbours make them together, and a chilli hidden in one is the joke of the day.',
        de: 'Kugeln aus Klebreisteig mit einem Stück Jaggery, Palmzucker, im Inneren. Sie werden gekocht, bis sie oben schwimmen, und dann in geriebener Kokosnuss gewälzt. Der Name bedeutet „runde Snacks, die im Wasser schwimmen“. Zu Thingyan macht man sie gemeinsam, und eine versteckte Chili ist der Spaß des Tages.',
      },
      facts: [
        { k: { en: 'Filling', de: 'Füllung' }, v: { en: 'Jaggery, palm sugar', de: 'Jaggery, Palmzucker' } },
        { k: { en: 'Made at', de: 'Gemacht zu' }, v: { en: 'Thingyan', de: 'Thingyan' } },
      ],
    },
  ],
};

export const singapore: Country = {
  id: 'sg',
  name: { en: 'Singapore', de: 'Singapur' },
  intro: {
    en: 'Where I studied. One small island with Chinese, Malay, Indian and Eurasian communities, so the calendar is full of festivals. Three districts: Chinatown, Geylang Serai and Marina Bay.',
    de: 'Hier habe ich studiert. Eine kleine Insel mit chinesischen, malaiischen, indischen und eurasischen Gemeinschaften, deshalb ist der Kalender voller Feste. Drei Viertel: Chinatown, Geylang Serai und Marina Bay.',
  },
  cities: [
    {
      id: 'chinatown',
      name: { en: 'Chinatown', de: 'Chinatown' },
      region: { en: 'Central Singapore', de: 'Zentrum' },
      at: [103.844, 1.282],
      landmark: { en: 'Buddha Tooth Relic Temple and Sri Mariamman Temple', de: 'Buddha-Zahn-Tempel und Sri-Mariamman-Tempel' },
      intro: {
        en: 'Shophouses, temples and hawker centres around South Bridge Road. The Buddha Tooth Relic Temple and the Sri Mariamman Temple, the oldest Hindu temple in Singapore, stand a few minutes apart.',
        de: 'Shophouses, Tempel und Hawker Centres rund um die South Bridge Road. Der Buddha-Zahn-Tempel und der Sri-Mariamman-Tempel, der älteste Hindutempel Singapurs, liegen wenige Minuten auseinander.',
      },
      season: 'tropical',
    },
    {
      id: 'geylang',
      name: { en: 'Geylang Serai', de: 'Geylang Serai' },
      region: { en: 'East Singapore', de: 'Osten' },
      at: [103.898, 1.318],
      landmark: { en: 'The Hari Raya bazaar and light-up', de: 'Hari-Raya-Basar und Lichter' },
      intro: {
        en: 'The heart of the Malay community, in the east of the island. During Ramadan its streets fill with a bazaar of food stalls under arches of lights.',
        de: 'Das Herz der malaiischen Gemeinschaft im Osten der Insel. Im Ramadan füllen sich die Straßen mit einem Basar voller Essensstände unter Lichterbögen.',
      },
      season: 'tropical',
    },
    {
      id: 'marinabay',
      name: { en: 'Marina Bay', de: 'Marina Bay' },
      region: { en: 'Downtown', de: 'Downtown' },
      at: [103.86, 1.283],
      landmark: { en: 'Marina Bay Sands and the Merlion', de: 'Marina Bay Sands und der Merlion' },
      intro: {
        en: 'The new skyline on land reclaimed from the sea: the three towers of Marina Bay Sands with a park on the roof, the lotus-shaped ArtScience Museum, and the Merlion spouting water into the bay.',
        de: 'Die neue Skyline auf dem Meer abgerungenem Land: die drei Türme des Marina Bay Sands mit einem Park auf dem Dach, das lotusförmige ArtScience Museum und der Merlion, der Wasser in die Bucht speit.',
      },
      season: 'tropical',
    },
  ],
  festivals: [
    {
      id: 'cny',
      city: 'chinatown',
      name: { en: 'Chinese New Year', de: 'Chinesisches Neujahr' },
      local: 'Chun Jie',
      when: { en: 'Lunar new year, late January or February', de: 'Mondneujahr, Ende Januar oder Februar' },
      months: [1, 2],
      tagline: { en: 'Lanterns, lion dances and the reunion dinner.', de: 'Laternen, Löwentänze und das Familienessen.' },
      body: [
        {
          en: 'For weeks before the new year, Chinatown hangs with red lanterns and a giant figure of the year’s zodiac animal. Street stalls sell mandarin oranges, waxed meats and cookies, and on the eve families gather for the reunion dinner.',
          de: 'Wochen vor dem neuen Jahr hängt Chinatown voller roter Laternen, und eine riesige Figur des Tierkreiszeichens steht auf der Straße. An Ständen gibt es Mandarinen, getrocknetes Fleisch und Gebäck, und am Vorabend kommt die Familie zum großen Essen zusammen.',
        },
        {
          en: 'Lion dances go from shop to shop to the beat of drums and cymbals, to bring luck for the year. People visit relatives with two mandarin oranges, and children receive red packets of money.',
          de: 'Löwentänze ziehen zu Trommeln und Becken von Laden zu Laden und bringen Glück für das Jahr. Man besucht Verwandte mit zwei Mandarinen, und Kinder bekommen rote Umschläge mit Geld.',
        },
      ],
      facts: [
        { k: { en: 'Lasts', de: 'Dauer' }, v: { en: '15 days', de: '15 Tage' } },
        { k: { en: 'Gift', de: 'Geschenk' }, v: { en: 'Red packets, hongbao', de: 'Rote Umschläge, Hongbao' } },
        { k: { en: 'Bring', de: 'Mitbringen' }, v: { en: 'Two mandarin oranges', de: 'Zwei Mandarinen' } },
      ],
      foods: [],
    },
    {
      id: 'hariraya',
      city: 'geylang',
      name: { en: 'Hari Raya Puasa', de: 'Hari Raya Puasa' },
      local: 'Hari Raya Aidilfitri',
      when: { en: 'End of Ramadan; it moves about 11 days earlier each year', de: 'Ende des Ramadan; jedes Jahr etwa 11 Tage früher' },
      months: [3, 3],
      tagline: { en: 'The end of the fasting month, with open houses for all.', de: 'Das Ende des Fastenmonats, mit offenen Türen für alle.' },
      body: [
        {
          en: 'Hari Raya Puasa marks the end of Ramadan, the month of fasting. In the weeks before, the Geylang Serai bazaar fills with stalls under light-up arches, and people break the fast together each evening.',
          de: 'Hari Raya Puasa markiert das Ende des Ramadan, des Fastenmonats. In den Wochen davor füllt sich der Basar in Geylang Serai mit Ständen unter Lichterbögen, und jeden Abend bricht man gemeinsam das Fasten.',
        },
        {
          en: 'On the day, families dress in new baju kurung and baju Melayu, ask their elders for forgiveness, and keep open house for friends and neighbours with ketupat and rendang.',
          de: 'Am Festtag tragen Familien neue Baju Kurung und Baju Melayu, bitten die Älteren um Vergebung und halten offenes Haus für Freunde und Nachbarn, mit Ketupat und Rendang.',
        },
      ],
      facts: [
        { k: { en: 'Greeting', de: 'Gruß' }, v: { en: 'Selamat Hari Raya', de: 'Selamat Hari Raya' } },
        { k: { en: 'Lights', de: 'Lichter' }, v: { en: 'Pelita oil lamps', de: 'Pelita-Öllampen' } },
      ],
      foods: [],
    },
  ],
  places: [],
  foods: [
    {
      id: 'chickenrice',
      city: 'chinatown',
      name: { en: 'Hainanese chicken rice', de: 'Hainan-Hühnchenreis' },
      local: 'Chicken rice',
      tagline: { en: 'Silky poached chicken on rice cooked in its own stock.', de: 'Zartes pochiertes Huhn auf Reis, der in der eigenen Brühe gekocht ist.' },
      body: {
        en: 'Chicken poached and then cooled so the skin turns silky, served on rice cooked in the chicken stock with ginger, garlic and pandan leaf. It comes with chilli sauce, ginger paste and dark soy, and a bowl of the broth. Brought by immigrants from Hainan, it is now Singapore’s national dish, and the hawker stalls of Maxwell Food Centre in Chinatown are famous for it.',
        de: 'Huhn wird pochiert und dann abgekühlt, damit die Haut seidig wird, und auf Reis serviert, der in der Hühnerbrühe mit Ingwer, Knoblauch und Pandanblatt gekocht ist. Dazu gibt es Chilisoße, Ingwerpaste, dunkle Sojasoße und eine Schale Brühe. Einwanderer aus Hainan brachten es mit, heute ist es Singapurs Nationalgericht, und die Stände im Maxwell Food Centre in Chinatown sind dafür berühmt.',
      },
      facts: [
        { k: { en: 'Where', de: 'Wo' }, v: { en: 'Hawker centres', de: 'Hawker Centres' } },
        { k: { en: 'With', de: 'Mit' }, v: { en: 'Chilli, ginger, dark soy', de: 'Chili, Ingwer, dunkle Soja' } },
      ],
    },
    {
      id: 'chillicrab',
      city: 'marinabay',
      name: { en: 'Chilli crab', de: 'Chili-Krabbe' },
      local: 'Chilli crab',
      tagline: { en: 'Mud crab in a sweet, tangy chilli and tomato sauce.', de: 'Schlammkrabbe in süß-scharfer Chili-Tomaten-Soße.' },
      body: {
        en: 'A whole mud crab stir-fried in a thick sauce of tomato and chilli, sweet and tangy rather than very hot, finished with ribbons of egg. It was first made in the 1950s and is now served at seafood restaurants along the waterfront. Order fried mantou buns to mop up the sauce, and expect to use your hands.',
        de: 'Eine ganze Schlammkrabbe, im Wok in einer dicken Soße aus Tomate und Chili gebraten, eher süß und säuerlich als sehr scharf, mit Ei verfeinert. Erfunden in den 1950ern, heute in Fischrestaurants am Wasser zu haben. Dazu frittierte Mantou-Brötchen für die Soße, und gegessen wird mit den Händen.',
      },
      facts: [
        { k: { en: 'Since', de: 'Seit' }, v: { en: 'The 1950s', de: 'Den 1950ern' } },
        { k: { en: 'With', de: 'Mit' }, v: { en: 'Fried mantou buns', de: 'Frittierten Mantou' } },
      ],
    },
  ],
};

export const thailand: Country = {
  id: 'th',
  name: { en: 'Thailand', de: 'Thailand' },
  intro: {
    en: 'Where I spent a year before Germany. Bangkok for now, on the Chao Phraya, with two festivals of water: one to splash, one to float candles on.',
    de: 'Hier war ich ein Jahr vor Deutschland. Erst einmal Bangkok am Chao Phraya, mit zwei Festen am Wasser: eins zum Nassspritzen, eins, um Kerzen treiben zu lassen.',
  },
  cities: [
    {
      id: 'bangkok',
      name: { en: 'Bangkok', de: 'Bangkok' },
      region: { en: 'Central Thailand', de: 'Zentralthailand' },
      at: [100.5, 13.75],
      landmark: { en: 'Grand Palace and Wat Arun', de: 'Großer Palast und Wat Arun' },
      intro: {
        en: 'Thailand’s capital on the Chao Phraya River. The Grand Palace and Wat Phra Kaew sit on the east bank, the porcelain-covered tower of Wat Arun on the west, and long-tail boats and ferries run between them.',
        de: 'Thailands Hauptstadt am Chao Phraya. Der Große Palast und Wat Phra Kaeo liegen am Ostufer, der porzellanbedeckte Turm des Wat Arun am Westufer, und dazwischen fahren Longtail-Boote und Fähren.',
      },
      season: 'tropical',
    },
  ],
  festivals: [
    {
      id: 'songkran',
      city: 'bangkok',
      name: { en: 'Songkran', de: 'Songkran' },
      local: 'Songkran',
      when: { en: '13 to 15 April, the Thai New Year', de: '13. bis 15. April, das thailändische Neujahr' },
      months: [4, 4],
      tagline: { en: 'The Thai New Year, and the biggest water fight in the world.', de: 'Das thailändische Neujahr, und die größte Wasserschlacht der Welt.' },
      body: [
        {
          en: 'Songkran began as gently pouring scented water over the hands of elders and over Buddha images, for blessing and a fresh start. Many people still go home to their families and make merit at the temple, and build small sand stupas in temple grounds.',
          de: 'Songkran begann damit, duftendes Wasser sanft über die Hände der Älteren und über Buddhastatuen zu gießen, als Segen und Neuanfang. Viele fahren noch heute zur Familie, gehen in den Tempel und bauen dort kleine Sandstupas.',
        },
        {
          en: 'In Bangkok it has also become a three-day water fight. Khao San Road and Silom close to traffic, and everyone carries a water gun or a bucket. Nobody stays dry.',
          de: 'In Bangkok ist daraus auch eine dreitägige Wasserschlacht geworden. Khao San Road und Silom werden für Autos gesperrt, und jeder hat eine Wasserpistole oder einen Eimer. Trocken bleibt niemand.',
        },
      ],
      facts: [
        { k: { en: 'When', de: 'Wann' }, v: { en: '13–15 April', de: '13.–15. April' } },
        { k: { en: 'Where', de: 'Wo' }, v: { en: 'Khao San Road, Silom', de: 'Khao San Road, Silom' } },
        { k: { en: 'UNESCO', de: 'UNESCO' }, v: { en: 'Intangible heritage since 2023', de: 'Immaterielles Erbe seit 2023' } },
      ],
      foods: [],
    },
    {
      id: 'loykrathong',
      city: 'bangkok',
      name: { en: 'Loy Krathong', de: 'Loy Krathong' },
      local: 'Loi Krathong',
      when: { en: 'Full moon of the twelfth lunar month, usually November', de: 'Vollmond im zwölften Mondmonat, meist im November' },
      months: [11, 11],
      tagline: { en: 'Thousands of candles floating down the river.', de: 'Tausende Kerzen, die den Fluss hinabtreiben.' },
      body: [
        {
          en: 'People float a krathong, a small raft of banana trunk and folded banana leaves shaped like a lotus, with a candle, three incense sticks and flowers. It thanks the goddess of water and lets go of bad luck; couples float one together.',
          de: 'Man lässt ein Krathong treiben, ein kleines Floß aus Bananenstamm und gefalteten Bananenblättern in Lotusform, mit einer Kerze, drei Räucherstäbchen und Blumen. Es dankt der Göttin des Wassers und lässt Unglück davontreiben; Paare setzen es gemeinsam aufs Wasser.',
        },
        {
          en: 'In Bangkok the Chao Phraya and the city’s lakes fill with candles, and there are fireworks over the river. In the north, in Chiang Mai, the same night brings Yi Peng and thousands of paper lanterns rising into the sky.',
          de: 'In Bangkok füllen sich der Chao Phraya und die Seen der Stadt mit Kerzen, und über dem Fluss gibt es Feuerwerk. Im Norden, in Chiang Mai, steigen in derselben Nacht zu Yi Peng Tausende Papierlaternen in den Himmel.',
        },
      ],
      facts: [
        { k: { en: 'Krathong', de: 'Krathong' }, v: { en: 'Banana trunk and leaves', de: 'Bananenstamm und -blätter' } },
        { k: { en: 'Inside', de: 'Darauf' }, v: { en: 'Candle, incense, flowers', de: 'Kerze, Räucherstäbchen, Blumen' } },
      ],
      foods: [],
    },
  ],
  places: [],
  foods: [
    {
      id: 'padthai',
      city: 'bangkok',
      name: { en: 'Pad thai', de: 'Pad Thai' },
      local: 'Phat thai',
      tagline: { en: 'Stir-fried rice noodles, sweet, sour and salty at once.', de: 'Gebratene Reisnudeln, süß, sauer und salzig zugleich.' },
      body: {
        en: 'Rice noodles stir-fried in a hot wok with tamarind, fish sauce and palm sugar, tossed with egg, tofu, shrimp, bean sprouts and garlic chives, and finished with crushed peanuts and a wedge of lime. It was promoted as a national dish in the 1930s and 40s, and now every street has a wok for it.',
        de: 'Reisnudeln, im heißen Wok mit Tamarinde, Fischsoße und Palmzucker gebraten, mit Ei, Tofu, Garnelen, Sojasprossen und Schnittknoblauch, dazu gehackte Erdnüsse und eine Limettenspalte. In den 1930ern und 40ern wurde es zum Nationalgericht erklärt, heute hat jede Straße einen Wok dafür.',
      },
      facts: [
        { k: { en: 'Where', de: 'Wo' }, v: { en: 'Street woks, at night', de: 'Straßenwoks, abends' } },
        { k: { en: 'Add', de: 'Dazu' }, v: { en: 'Lime, chilli flakes, peanuts', de: 'Limette, Chiliflocken, Erdnüsse' } },
      ],
    },
    {
      id: 'tomyum',
      city: 'bangkok',
      name: { en: 'Tom yum goong', de: 'Tom Yum Goong' },
      local: 'Tom yam kung',
      tagline: { en: 'Hot and sour prawn soup with lemongrass and lime.', de: 'Scharf-saure Garnelensuppe mit Zitronengras und Limette.' },
      body: {
        en: 'A hot and sour soup of prawns with lemongrass, galangal, kaffir lime leaves, chilli, fish sauce and lime juice. The clear version is light and sharp; the creamy one adds chilli paste and evaporated milk. In 2024 UNESCO added it to its list of intangible cultural heritage.',
        de: 'Eine scharf-saure Suppe mit Garnelen, Zitronengras, Galgant, Kaffirlimettenblättern, Chili, Fischsoße und Limettensaft. Die klare Variante ist leicht und kräftig, die cremige bekommt Chilipaste und Kondensmilch. 2024 nahm die UNESCO sie in die Liste des immateriellen Kulturerbes auf.',
      },
      facts: [
        { k: { en: 'Flavour', de: 'Geschmack' }, v: { en: 'Hot, sour, fragrant', de: 'Scharf, sauer, duftend' } },
        { k: { en: 'UNESCO', de: 'UNESCO' }, v: { en: 'Intangible heritage, 2024', de: 'Immaterielles Erbe, 2024' } },
      ],
    },
  ],
};
