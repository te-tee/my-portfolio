/**
 * The cards that open when you click something on the Yangon street: what it is, its Burmese name,
 * roughly how to say it, and a few lines on why it matters. English and German.
 */
export type InfoTopic = {
  /** Burmese script. */
  my: string;
  /** A rough way to say it. */
  say: string;
  en: { name: string; kind: string; body: string[] };
  de: { name: string; kind: string; body: string[] };
};

export const yangonInfo: Record<string, InfoTopic> = {
  mohinga: {
    my: 'မုန့်ဟင်းခါး',
    say: 'moun-hin-gar',
    en: {
      name: 'Mohinga',
      kind: 'Breakfast, all day',
      body: [
        'Thin rice noodles in a fish broth with lemongrass, ginger and the tender heart of the banana stem, thickened with toasted rice or chickpea flour.',
        'You finish it at the table: a squeeze of lime, coriander, dried chilli, a boiled egg, and a crisp fritter broken over the top.',
        'Many people in Myanmar call it the national dish. Carts like this one sell it from early morning on almost every street.',
      ],
    },
    de: {
      name: 'Mohinga',
      kind: 'Frühstück, den ganzen Tag',
      body: [
        'Dünne Reisnudeln in einer Fischbrühe mit Zitronengras, Ingwer und dem zarten Herz des Bananenstamms, gebunden mit geröstetem Reis oder Kichererbsenmehl.',
        'Fertig gemacht wird sie am Tisch: Limette, Koriander, getrocknete Chili, ein gekochtes Ei und ein knuspriger Krapfen, darüber zerbröselt.',
        'Viele in Myanmar nennen sie das Nationalgericht. Karren wie dieser verkaufen sie ab dem frühen Morgen fast in jeder Straße.',
      ],
    },
  },
  tea: {
    my: 'လက်ဖက်ရည်',
    say: 'la-pet-yay',
    en: {
      name: 'Tea shop milk tea',
      kind: 'The tea shop',
      body: [
        'Strong black tea with condensed and evaporated milk, poured thick and sweet into a small cup on a saucer.',
        'Regulars order it their own way, stronger, sweeter, less milk, with a few words the tea maker knows by heart.',
        'The tea shop is where Yangon meets: friends, colleagues and neighbours on low stools for hours, reading the news, talking business, watching the street.',
      ],
    },
    de: {
      name: 'Milchtee aus der Teestube',
      kind: 'Die Teestube',
      body: [
        'Starker schwarzer Tee mit Kondensmilch und Kaffeesahne, dick und süß in ein kleines Tässchen auf der Untertasse gegossen.',
        'Stammgäste bestellen ihn auf ihre Art, stärker, süßer, weniger Milch, mit ein paar Worten, die der Teemacher auswendig kennt.',
        'In der Teestube trifft sich Yangon: Freunde, Kollegen und Nachbarn sitzen stundenlang auf niedrigen Hockern, lesen Nachrichten, reden über Geschäfte und schauen auf die Straße.',
      ],
    },
  },
  greentea: {
    my: 'ရေနွေးကြမ်း',
    say: 'yay-nway-jan',
    en: {
      name: 'Green tea, on the house',
      kind: 'In the thermos',
      body: [
        'Every tea shop table has a thermos of plain green tea and a few small cups. It is free, and it is refilled as long as you stay.',
        'People drink it after the sweet milk tea, or instead of it, and to wash down snacks.',
      ],
    },
    de: {
      name: 'Grüner Tee, aufs Haus',
      kind: 'In der Thermoskanne',
      body: [
        'Auf jedem Tisch der Teestube steht eine Thermoskanne mit einfachem grünem Tee und ein paar kleine Tassen. Er ist kostenlos und wird nachgefüllt, solange man bleibt.',
        'Man trinkt ihn nach dem süßen Milchtee oder statt seiner, und zu den Snacks.',
      ],
    },
  },
  samosa: {
    my: 'ဆမူဆာ',
    say: 'sa-mu-sa',
    en: {
      name: 'Samosa',
      kind: 'Snack',
      body: [
        'Crisp triangles filled with spiced potato and onion, fried fresh through the day. They came with Yangon’s South Asian communities and are now as local as the tea.',
        'Yangon also cuts them up into samosa thoke, a salad with cabbage, mint, onion and a spoon of thin curry.',
      ],
    },
    de: {
      name: 'Samosa',
      kind: 'Snack',
      body: [
        'Knusprige Dreiecke mit gewürzter Kartoffel und Zwiebel, den ganzen Tag frisch frittiert. Sie kamen mit Yangons südasiatischen Gemeinden und gehören heute so selbstverständlich dazu wie der Tee.',
        'In Yangon schneidet man sie auch klein zu Samosa Thoke, einem Salat mit Kohl, Minze, Zwiebel und einem Löffel dünnem Curry.',
      ],
    },
  },
  akyaw: {
    my: 'အကြော်',
    say: 'a-jaw',
    en: {
      name: 'A-kyaw, fritters',
      kind: 'Snack',
      body: [
        'Fritters fried in a big wok at the roadside: split pea, gourd, onion, sometimes sweet potato or banana.',
        'They go with tea, and broken over a bowl of mohinga they add the crunch.',
      ],
    },
    de: {
      name: 'A-kyaw, Krapfen',
      kind: 'Snack',
      body: [
        'Krapfen aus dem großen Wok am Straßenrand: aus Spalterbsen, Kürbis, Zwiebeln, manchmal Süßkartoffel oder Banane.',
        'Man isst sie zum Tee, und über eine Schale Mohinga gebröselt sorgen sie für den Biss.',
      ],
    },
  },
  laphet: {
    my: 'လက်ဖက်သုပ်',
    say: 'la-pet-thouk',
    en: {
      name: 'Laphet thoke, tea leaf salad',
      kind: 'Pickled tea',
      body: [
        'Myanmar eats its tea as well as drinking it. The leaves are fermented, then mixed with fried beans, peanuts, crisp garlic, sesame, tomato, cabbage and a squeeze of lime.',
        'A small dish of it is offered to guests at home, and it is a fixture at ceremonies and gatherings.',
      ],
    },
    de: {
      name: 'Laphet Thoke, Teeblattsalat',
      kind: 'Fermentierter Tee',
      body: [
        'In Myanmar wird Tee nicht nur getrunken, sondern auch gegessen. Die Blätter werden fermentiert und mit frittierten Bohnen, Erdnüssen, knusprigem Knoblauch, Sesam, Tomate, Kohl und Limette gemischt.',
        'Ein Schälchen davon bekommen Gäste zu Hause angeboten, und bei Feiern und Zusammenkünften fehlt er selten.',
      ],
    },
  },
  longyi: {
    my: 'လုံချည်',
    say: 'loun-ji',
    en: {
      name: 'Longyi',
      kind: 'What people wear',
      body: [
        'A tube of cloth about two metres round, worn by men and women alike, at home, in the office and at weddings.',
        'Men’s are called paso, usually checked or plain, and are tied with a knot at the front. Women’s are called htamein, often brighter and patterned, and are folded and tucked at the side.',
        'You will see people retie them as they walk: it is part of the rhythm of the street.',
      ],
    },
    de: {
      name: 'Longyi',
      kind: 'Was man trägt',
      body: [
        'Ein Stoffschlauch von etwa zwei Metern Umfang, getragen von Männern und Frauen, zu Hause, im Büro und auf Hochzeiten.',
        'Die der Männer heißen Paso, meist kariert oder einfarbig, und werden vorne geknotet. Die der Frauen heißen Htamein, oft heller und gemustert, und werden seitlich gefaltet und eingesteckt.',
        'Man sieht Leute sie im Gehen neu binden: Das gehört zum Rhythmus der Straße.',
      ],
    },
  },
  thanaka: {
    my: 'သနပ်ခါး',
    say: 'tha-na-kha',
    en: {
      name: 'Thanaka',
      kind: 'On the cheeks',
      body: [
        'A pale yellow paste made by grinding the bark of the thanaka tree with a little water on a round stone slab.',
        'It cools the skin and shields it from the sun, and it is worn as make-up too: in circles, stripes or leaf shapes on the cheeks, by women and children above all, and by some men.',
        'It has been part of everyday life in Myanmar for centuries.',
      ],
    },
    de: {
      name: 'Thanaka',
      kind: 'Auf den Wangen',
      body: [
        'Eine hellgelbe Paste aus der Rinde des Thanaka-Baums, mit etwas Wasser auf einer runden Steinplatte gerieben.',
        'Sie kühlt die Haut, schützt vor der Sonne und ist zugleich Schmuck: als Kreise, Streifen oder Blattformen auf den Wangen, vor allem bei Frauen und Kindern, auch bei manchen Männern.',
        'Seit Jahrhunderten gehört sie in Myanmar zum Alltag.',
      ],
    },
  },
  trishaw: {
    my: 'ဆိုက်ကား',
    say: 'saik-ka',
    en: {
      name: 'Saik-ka, the trishaw',
      kind: 'Getting around',
      body: [
        'A bicycle with a sidecar, and the name comes from the English "side car". Two passengers sit back to back, one facing forward and one facing back.',
        'They carry people, shopping and whole market loads through the side streets for short rides, and the driver rings a bell to clear the way.',
      ],
    },
    de: {
      name: 'Saik-ka, die Fahrradrikscha',
      kind: 'Unterwegs',
      body: [
        'Ein Fahrrad mit Beiwagen, der Name kommt vom englischen „side car“. Zwei Fahrgäste sitzen Rücken an Rücken, einer schaut nach vorn, einer nach hinten.',
        'Sie fahren Leute, Einkäufe und ganze Marktladungen auf kurzen Strecken durch die Seitenstraßen, und der Fahrer klingelt sich den Weg frei.',
      ],
    },
  },
  bicycles: {
    my: 'စက်ဘီး',
    say: 'set-bein',
    en: {
      name: 'Bicycles, and no motorbikes',
      kind: 'Getting around',
      body: [
        'Motorbikes have been banned from central Yangon since the early 2000s, which makes it unusual among big cities in the region.',
        'So the traffic here is cars, buses, trishaws and bicycles, and the streets sound different from Mandalay’s, where motorbikes are everywhere.',
      ],
    },
    de: {
      name: 'Fahrräder, und keine Motorräder',
      kind: 'Unterwegs',
      body: [
        'Motorräder sind im Zentrum Yangons seit Anfang der 2000er-Jahre verboten, was die Stadt unter den Großstädten der Region besonders macht.',
        'Darum besteht der Verkehr hier aus Autos, Bussen, Rikschas und Fahrrädern, und die Straßen klingen anders als in Mandalay, wo Motorräder überall sind.',
      ],
    },
  },
  bus: {
    my: 'ဘတ်စ်ကား',
    say: 'bas-kar',
    en: {
      name: 'YBS, Yangon Bus Service',
      kind: 'Getting around',
      body: [
        'The city’s bus network since 2017, when it replaced the old patchwork of private lines.',
        'Each line has its own colour and number, and for most people it is the cheapest way across town. At rush hour the conductor leans out of the door calling the stops.',
      ],
    },
    de: {
      name: 'YBS, Yangon Bus Service',
      kind: 'Unterwegs',
      body: [
        'Das Busnetz der Stadt seit 2017, als es das alte Durcheinander privater Linien ablöste.',
        'Jede Linie hat ihre eigene Farbe und Nummer, und für die meisten ist der Bus der günstigste Weg durch die Stadt. Zur Stoßzeit lehnt der Schaffner aus der Tür und ruft die Haltestellen aus.',
      ],
    },
  },
  cars: {
    my: 'ကား',
    say: 'kar',
    en: {
      name: 'Cars and taxis',
      kind: 'Getting around',
      body: [
        'Myanmar switched to driving on the right in 1970, but many of its cars are imported from Japan with the steering wheel on the right. Drivers get used to it.',
        'Taxis are everywhere, many of them white saloons. Horns are used freely, mostly to say "I am here" rather than in anger.',
      ],
    },
    de: {
      name: 'Autos und Taxis',
      kind: 'Unterwegs',
      body: [
        'Myanmar fährt seit 1970 rechts, doch viele Autos sind Importe aus Japan mit dem Lenkrad auf der rechten Seite. Die Fahrer gewöhnen sich daran.',
        'Taxis gibt es überall, viele davon weiße Limousinen. Gehupt wird großzügig, meist heißt es einfach „ich bin hier“ und nicht, dass jemand wütend ist.',
      ],
    },
  },
  monks: {
    my: 'ဘုန်းကြီး',
    say: 'hpoun-ji',
    en: {
      name: 'Monks',
      kind: 'Theravada Buddhism',
      body: [
        'Most people in Myanmar are Theravada Buddhists, and monks in maroon robes are part of every street. Nuns wear pink.',
        'In the morning they walk in single file with black alms bowls, and people wait at their doors to give rice and food. Giving is how lay people earn merit.',
        'Many boys spend some time as novice monks, and many men return to the monastery for a while later in life.',
      ],
    },
    de: {
      name: 'Mönche',
      kind: 'Theravada-Buddhismus',
      body: [
        'Die meisten Menschen in Myanmar sind Theravada-Buddhisten, und Mönche in weinroten Roben gehören zu jeder Straße. Nonnen tragen Rosa.',
        'Morgens gehen sie hintereinander mit schwarzen Almosenschalen, und die Leute warten an ihren Türen, um Reis und Essen zu geben. Durch das Geben erwerben Laien Verdienst.',
        'Viele Jungen verbringen eine Zeit als Novizen, und viele Männer kehren später für eine Weile ins Kloster zurück.',
      ],
    },
  },
  betel: {
    my: 'ကွမ်းယာ',
    say: 'kun-ya',
    en: {
      name: 'Kun-ya, betel quid',
      kind: 'At the corner stand',
      body: [
        'A betel leaf brushed with slaked lime and wrapped around slices of areca nut and spices, made to order at small stands like this one.',
        'It is chewed for a mild buzz and stains mouths, teeth and pavements red. Health authorities warn that it raises the risk of mouth cancer, and the city has campaigned against the spitting.',
      ],
    },
    de: {
      name: 'Kun-ya, Betelbissen',
      kind: 'Am Eckstand',
      body: [
        'Ein Betelblatt, mit gelöschtem Kalk bestrichen und um Scheiben von Arekanuss und Gewürze gewickelt, frisch gemacht an kleinen Ständen wie diesem.',
        'Man kaut ihn für eine leichte Wirkung, und er färbt Münder, Zähne und Gehwege rot. Gesundheitsbehörden warnen, dass er das Risiko für Mundkrebs erhöht, und die Stadt macht Kampagnen gegen das Spucken.',
      ],
    },
  },
  flowers: {
    my: 'ပန်း',
    say: 'pan',
    en: {
      name: 'Flowers for offerings',
      kind: 'For the shrine',
      body: [
        'Strings of jasmine, marigolds and bunches of leaves, bought on the way home or to the pagoda.',
        'They go on the family’s shrine and at the pagoda, with a glass of water and sometimes a little food, and jasmine is also tucked into the hair.',
      ],
    },
    de: {
      name: 'Blumen als Opfergabe',
      kind: 'Für den Schrein',
      body: [
        'Jasminketten, Ringelblumen und Zweigbündel, gekauft auf dem Heimweg oder auf dem Weg zur Pagode.',
        'Sie kommen auf den Hausschrein und in die Pagode, mit einem Glas Wasser und manchmal etwas Essen, und Jasmin steckt man sich auch ins Haar.',
      ],
    },
  },
  fruit: {
    my: 'သစ်သီး',
    say: 'thit-thi',
    en: {
      name: 'Fruit stall',
      kind: 'From the market',
      body: [
        'Mangoes, oranges, limes and bananas, sold by the piece or by the basket.',
        'Myanmar grows many kinds of mango, and the hot months before the rains are their season.',
      ],
    },
    de: {
      name: 'Obststand',
      kind: 'Vom Markt',
      body: [
        'Mangos, Orangen, Limetten und Bananen, stückweise oder im Korb.',
        'In Myanmar wachsen viele Mangosorten, und die heißen Monate vor dem Monsun sind ihre Zeit.',
      ],
    },
  },
  shwedagon: {
    my: 'ရွှေတိဂုံဘုရား',
    say: 'shway-da-gon pa-ya',
    en: {
      name: 'Shwedagon Pagoda',
      kind: 'At the end of the street',
      body: [
        'The golden stupa on Singuttara Hill, about 99 metres tall and covered in gold, is the most sacred Buddhist site in Myanmar. Tradition says it holds relics of the Buddha, among them strands of his hair.',
        'You can see it from much of the city, and at sunset it seems to glow. Visitors walk barefoot around it clockwise.',
      ],
    },
    de: {
      name: 'Shwedagon-Pagode',
      kind: 'Am Ende der Straße',
      body: [
        'Der goldene Stupa auf dem Singuttara-Hügel, rund 99 Meter hoch und mit Gold überzogen, ist das heiligste buddhistische Heiligtum Myanmars. Der Überlieferung nach birgt er Reliquien des Buddha, darunter Haare von ihm.',
        'Man sieht ihn von weiten Teilen der Stadt, und bei Sonnenuntergang scheint er zu leuchten. Besucher gehen barfuß im Uhrzeigersinn um ihn herum.',
      ],
    },
  },
};
