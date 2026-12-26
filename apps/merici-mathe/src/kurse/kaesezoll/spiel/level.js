// Level des Käsezolls, nur Daten: Kurskatalog und Server lesen sie mit. ids stehen im Lernstand: nie ändern.
//
// ziel     so viele Taler müssen am Ende in der Kasse sein, bei mehreren Tagen zusammen
// tage     was sich von Tag zu Tag ändert (kaese: Käsekoffer unter 1000 Koffern, auf: Preis fürs Aufmachen …), sonst gilt die Angabe des Levels
// hunde    [bellt bei so viel Prozent der Käsekoffer, bellt bei so viel Prozent der anderen]
// zwei     ein zweiter Hund darf an einen Ast. nase: Preis je Koffer, den er beschnuppert. strafe: je Käse, der hinausgeht
// geheim   Die Käsezahl steht nicht da. gestern: { hund, funde } Aushang vom Vortag mit gleich viel Käse, mit oder ohne Zahl der Funde
// mehr     so viele Läufe gibt es nach dem ersten Fehlversuch noch mit dieser Fracht (bei mehreren Tagen: so viele Tage darf man wiederholen)
// frachten Danach kommt eine andere Fracht: Angaben, die dann statt der oberen gelten. Beim zweiten Schiff reicht die beste Anlage des
//          ersten nicht mehr,
//          Durchprobieren führt darum nicht schneller zum Ziel als Rechnen. Im Text wird nur die Zahl des Ziels ausgetauscht.
// neu      Karte, die einmal erscheint
export const KAPITEL = [
  {
    name: "Ein Hund",
    ziel: "Ausrechnen, wie viel Käse in einem Ast wirklich steckt und ob sich das Aufmachen lohnt.",
    level: [
      {
        id: "kaese-1", name: "Erster Tag", ziel: 420, lohn: 10, auf: 2, mehr: 1, tage: [{ kaese: 100 }],
        frachten: [{ tage: [{ kaese: 500 }], ziel: 3300 }, { tage: [{ kaese: 50 }], ziel: 170 }, { tage: [{ kaese: 250 }], ziel: 1400 }],
        hunde: { mimi: [100, 50], otto: [50, 0], bello: [80, 10] },
        text: "Bring mindestens 420 Taler in die Kasse. Wähle einen Hund und mach die richtigen Koffer auf.",
        tipp: "Rechne für jeden Hund aus, wie viele Käsekoffer er findet und wie viele andere er umsonst verbellt.",
      },
      {
        id: "kaese-2", name: "Drei Tage", ziel: 3600, lohn: 10, auf: 2, mehr: 1, tage: [{ kaese: 50 }, { kaese: 200 }, { kaese: 500 }],
        frachten: [
          { tage: [{ kaese: 600 }, { kaese: 50 }, { kaese: 300 }], ziel: 5200 },
          { tage: [{ kaese: 200 }, { kaese: 600 }, { kaese: 50 }], ziel: 4600 },
          { tage: [{ kaese: 50 }, { kaese: 500 }, { kaese: 300 }], ziel: 4200 },
        ],
        hunde: { bello: [70, 30] }, steht: "bello",
        text: "Hol in drei Tagen zusammen mindestens 3600 Taler. Jeden Tag ist anders viel Käse unterwegs.",
        tipp: "Vergleiche in jedem Ast: Was bringt der Käse darin, und was kostet es, alle Koffer aufzumachen?",
        neu: "Bello bleibt drei Tage am Band. Entscheide jeden Tag neu, was aufgemacht wird. Am Ende darfst du einen Tag wiederholen.",
      },
      {
        id: "kaese-3", name: "Stille Rosi", ziel: 1600, lohn: 10, auf: 4, mehr: 1, tage: [{ kaese: 400 }],
        frachten: [{ tage: [{ kaese: 600 }], auf: 2, ziel: 4300 }, { tage: [{ kaese: 300 }], ziel: 950 },
          { tage: [{ kaese: 200 }], auf: 3, ziel: 650 }],
        hunde: { bello: [70, 20], mimi: [100, 40], rosi: [10, 80] },
        text: "Bring mindestens 1600 Taler in die Kasse. Rosi ist neu. Achte auch auf den Preis fürs Öffnen.",
        tipp: "Es kommt nicht darauf an, ob ein Hund bellt. Wichtig ist, wie viele Käse in dem Ast liegen.",
        neu: "Rosi kläfft Socken an. Riecht sie Käse, wird sie meistens ganz still.",
      },
    ],
  },
  {
    name: "Zwei Hunde",
    ziel: "Einen Ast noch einmal beschnuppern lassen und prüfen, ob das mehr bringt, als es kostet.",
    level: [
      {
        id: "kaese-4", name: "Zweite Nase", ziel: 400, lohn: 20, auf: 8, nase: 1, zwei: true, mehr: 2, tage: [{ kaese: 100 }],
        frachten: [{ tage: [{ kaese: 500 }], auf: 4, ziel: 6300 }, { tage: [{ kaese: 150 }], auf: 10, ziel: 520 },
          { tage: [{ kaese: 100 }], auf: 10, ziel: 230 }],
        hunde: { bello: [80, 10], rosi: [20, 80] },
        text: "Bring mindestens 400 Taler in die Kasse. Ein Hund allein schafft das nicht.",
        tipp: "Der zweite Hund kostet 1 Taler je Koffer. Stell ihn an einen Ast, in dem nur wenige Koffer ankommen.",
        neu: "Ein zweiter Hund darf jetzt an einen Ast. Er beschnuppert nur die Koffer, die dort ankommen. Das kostet je Koffer 1 Taler. "
          + "Seine Quoten gelten auch hier.",
      },
      {
        id: "kaese-5", name: "Stille Koffer", ziel: 3500, lohn: 20, auf: 8, nase: 1, zwei: true, mehr: 2, tage: [{ kaese: 500 }],
        frachten: [{ tage: [{ kaese: 200 }], ziel: 1150 }, { tage: [{ kaese: 600 }], auf: 10, ziel: 3500 },
          { tage: [{ kaese: 400 }], auf: 6, ziel: 3240 }],
        hunde: { bello: [70, 20], otto: [50, 0], mimi: [100, 70] },
        text: "Bring mindestens 3500 Taler in die Kasse. Drei Hunde stehen bereit, aber nicht jeder hilft heute.",
        tipp: "Rechne aus, wie viele Käse im stillen Ast übrig bleiben. Vielleicht lohnt sich dort eine zweite Nase.",
      },
      {
        id: "kaese-6", name: "Entwischt", ziel: 850, lohn: 20, auf: 5, nase: 1, strafe: 10, zwei: true, mehr: 2, tage: [{ kaese: 150 }],
        frachten: [{ tage: [{ kaese: 200 }], auf: 8, ziel: 620 }, { tage: [{ kaese: 300 }], ziel: 2900 }, { tage: [{ kaese: 100 }], ziel: 300 }],
        hunde: { bello: [80, 20], mimi: [100, 50], rosi: [0, 60] },
        text: "Bring mindestens 850 Taler in die Kasse. Jeder Käse, der hinausgeht, kostet jetzt 10 Taler Strafe.",
        tipp: "Der erste Hund soll viele Koffer ohne Käse aussortieren und dabei wenig Käse verlieren. Der zweite prüft den Rest.",
        neu: "Neu ist die Strafe: Für jeden Käse, der unbemerkt hinausgeht, zahlt die Kasse 10 Taler.",
      },
    ],
  },
  {
    name: "Geheime Fracht",
    ziel: "Aus den Zahlen eines Tages schließen, wie viel Käse unterwegs ist.",
    level: [
      {
        id: "kaese-7", name: "Gestern", ziel: 400, lohn: 20, auf: 10, nase: 1, zwei: true, geheim: true, mehr: 2, tage: [{ kaese: 150 }],
        frachten: [{ tage: [{ kaese: 300 }], auf: 8, ziel: 1950 }, { tage: [{ kaese: 100 }], auf: 5, ziel: 550 },
          { tage: [{ kaese: 200 }], auf: 8, ziel: 1100 }],
        gestern: { hund: "otto", funde: true }, hunde: { bello: [90, 20], otto: [60, 10], rosi: [20, 80] },
        text: "Heute ist genauso viel Käse unterwegs wie gestern. Bring mindestens 400 Taler in die Kasse.",
        tipp: "Gestern hat Otto nur einen Teil der Käsekoffer verbellt. Du kennst den Anteil und die Anzahl.",
        neu: "Niemand hat die Käsekoffer gezählt. Aber unten hängt noch die Tafel von gestern, und heute ist genauso viel Käse unterwegs.",
      },
      {
        id: "kaese-8", name: "Nur Gebell", ziel: 2350, lohn: 20, auf: 5, nase: 1, strafe: 10, zwei: true, geheim: true, mehr: 2,
        tage: [{ kaese: 300 }],
        frachten: [{ tage: [{ kaese: 200 }], ziel: 1100 }, { tage: [{ kaese: 400 }], auf: 8, ziel: 2250 },
          { tage: [{ kaese: 500 }], auf: 8, ziel: 3450 }],
        gestern: { hund: "bello", funde: false }, hunde: { bello: [70, 20], otto: [50, 0], rosi: [20, 80] },
        text: "Von gestern weiß man nur, wie oft Bello gebellt hat. Bring mindestens 2350 Taler in die Kasse.",
        tipp: "Probiere eine Käsezahl aus: Wie oft müsste Bello dann bellen? Oder stell eine Gleichung auf.",
        neu: "Gestern hat niemand die Koffer aufgemacht. Auf der Tafel steht nur, wie oft Bello gebellt hat. "
          + "Heute ist wieder gleich viel Käse unterwegs.",
      },
      {
        id: "kaese-9", name: "Spürsinn", ziel: 4150, lohn: 20, nase: 1, zwei: true, geheim: true, mehr: 2, kaese: 200,
        tage: [{ auf: 5 }, { auf: 8 }, { auf: 4 }], hunde: { bello: [70, 20], otto: [40, 0], rosi: [10, 70] },
        frachten: [{ kaese: 300, tage: [{ auf: 8 }, { auf: 10 }, { auf: 4 }], ziel: 6100 }, { kaese: 400, tage: [{ auf: 10 }, { auf: 5 },
          { auf: 8 }], ziel: 8900 },
          { kaese: 200, tage: [{ auf: 8 }, { auf: 4 }, { auf: 10 }], ziel: 3450 }],
        text: "Hol in drei Tagen mindestens 4150 Taler. An allen drei Tagen ist gleich viel Käse unterwegs.",
        tipp: "Der erste Tag verrät dir, wie viel Käse unterwegs ist. Danach kannst du genau rechnen. Achte auf die Preise.",
        neu: "Es ist jeden Tag gleich viel Käse unterwegs, zwischen 100 und 500 Koffern. Nur der Preis fürs Öffnen ändert sich. "
          + "Am Ende darfst du zwei Tage wiederholen.",
      },
      {
        id: "kaese-zufall", name: "Neuer Tag", zufall: true, mehr: 2,
        text: "Jeden Tag andere Hunde, andere Preise und anders viel Käse. Das Ziel steht oben rechts.",
        tipp: "Rechne zuerst den Hund aus, der die Koffer am besten trennt. Prüfe dann für jeden Ast, ob ein zweiter Hund lohnt.",
      },
    ],
  },
];
