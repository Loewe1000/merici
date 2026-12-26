// Die Abende in der Suppenküche, nur Daten. ids stehen im Fortschritt der Kinder: nie ändern, nur ergänzen.
//
// kelle    ml je Schöpfen
// ziel     so viele Gäste müssen zufrieden sein
// toepfe   { p: Prozent Chili, ml, rezept: auf dem Topf stehen nur Chilimenge und Gesamtmenge }
// gaeste   { art, ml (Schüssel), von, bis (Prozent Chili), drin: { ml, p } (schon in der Schüssel), chili: genau so viel ml Chili, dann ist die
// Menge frei }
// neu      Karte beim ersten Öffnen
// fassungen  andere Abende desselben Levels { toepfe, gaeste }: Beim nächsten Versuch hilft keine gemerkte Mischung. Gesucht und gemessen mit den
// gedachten Kindern in regeln.js, die Tests prüfen jede
const g = (art, ml, von, bis, mehr = {}) => ({ art, ml, von, bis, ...mehr });
const topf = (p, ml, rezept = false) => ({ p, ml, rezept });
const drin = (ml, p) => ({ drin: { ml, p } }), chili = (ml) => ({ chili: ml });
export const KAPITEL = [
  {
    name: "Rot, scharf und mild",
    ziel: "Prozentwerte je Topf berechnen und auf die ganze Schüssel beziehen.",
    level: [
      {
        id: "suppe-1", name: "Erste Gäste", kelle: 100, ziel: 3, toepfe: [topf(0, 1000), topf(50, 1000)],
        gaeste: [g("frosch", 300, 30, 40), g("schnecke", 400, 5, 15), g("huhn", 400, 35, 45), g("yeti", 500, 15, 25)],
        text: "Mische aus Milch (0 %) und roter Suppe (50 %). Mach mindestens 3 von 4 Gästen zufrieden.",
        tipp: "Rechne erst aus, wie viel Milliliter Chili der Wunsch in dieser Schüssel bedeutet.",
      },
      {
        id: "suppe-2", name: "Feuersoße", kelle: 100, ziel: 3, toepfe: [topf(0, 600), topf(50, 700), topf(80, 400)],
        gaeste: [g("maus", 400, 15, 25), g("igel", 300, 35, 45), g("frosch", 500, 45, 55), g("drache", 300, 65, 75)],
        text: "Neu ist die Feuersoße mit 80 % Chili, aber sie ist knapp. Mach mindestens 3 von 4 Gästen zufrieden.",
        tipp: "Der Drache braucht viel Feuersoße. Bei der Maus geht es auch ohne.",
      },
      {
        id: "suppe-3", name: "Kleine Kelle", kelle: 50, ziel: 3, toepfe: [topf(0, 400), topf(20, 400), topf(80, 350)],
        gaeste: [g("igel", 250, 35, 45), g("maus", 250, 5, 15), g("huhn", 150, 55, 65), g("yeti", 300, 25, 35)],
        text: "Ab heute fasst die Kelle nur 50 ml. Mach mindestens 3 von 4 Gästen zufrieden.",
        tipp: "In 50 ml aus dem Topf mit 80 % sind 40 ml Chili, in 50 ml mit 20 % nur 10 ml.",
      },
    ],
  },
  {
    name: "Volle Küche",
    ziel: "Aus mehreren passenden Mischungen die wählen, die knappe Töpfe schont.",
    level: [
      {
        id: "suppe-4", name: "Vier Töpfe", kelle: 50, ziel: 4, toepfe: [topf(0, 400), topf(20, 150), topf(50, 150), topf(80, 350)],
        gaeste: [g("schnecke", 150, 5, 15), g("igel", 200, 35, 45), g("frosch", 250, 25, 35), g("huhn", 150, 55, 65), g("drache", 200, 65, 75)],
        fassungen: [
          { toepfe: [topf(0, 250), topf(20, 100), topf(50, 550), topf(80, 350)],
            gaeste: [g("frosch", 150, 25, 35), g("drache", 300, 65, 75), g("huhn", 300, 55, 65), g("igel", 150, 35, 45), g("schnecke", 250, 5, 15)] },
          { toepfe: [topf(0, 450), topf(20, 100), topf(50, 600), topf(80, 300)],
            gaeste: [g("frosch", 300, 25, 35), g("igel", 250, 35, 45), g("drache", 250, 65, 75), g("schnecke", 300, 5, 15), g("huhn", 250, 60, 70)] },
        ],
        text: "Vier Töpfe und fünf Gäste. Mach mindestens 4 Gäste zufrieden.",
        tipp: "Oft passen mehrere Mischungen. Nimm die, bei der für die nächsten Gäste genug übrig bleibt.",
      },
      {
        id: "suppe-5", name: "Knappe Töpfe", kelle: 50, ziel: 5, toepfe: [topf(0, 350), topf(20, 550), topf(50, 350), topf(80, 150)],
        gaeste: [g("huhn", 150, 55, 65), g("frosch", 200, 25, 35), g("drache", 150, 55, 65), g("yeti", 200, 5, 15), g("igel", 300, 35, 45),
          g("maus", 250, 10, 15)],
        fassungen: [
          { toepfe: [topf(0, 450), topf(20, 200), topf(50, 700), topf(80, 150)],
            gaeste: [g("maus", 200, 10, 15), g("frosch", 300, 25, 35), g("igel", 150, 35, 45), g("huhn", 300, 55, 65), g("yeti", 250, 5, 15),
              g("drache", 250, 60, 70)] },
          { toepfe: [topf(0, 250), topf(20, 350), topf(50, 550), topf(80, 150)],
            gaeste: [g("huhn", 200, 55, 65), g("igel", 250, 35, 45), g("yeti", 150, 5, 15), g("maus", 300, 10, 15), g("frosch", 150, 30, 40),
              g("drache", 200, 60, 70)] },
        ],
        text: "Im Topf mit 80 % sind nur 150 ml. Mach mindestens 5 von 6 Gästen zufrieden.",
        tipp: "Sieh dir an, was die nächsten zwei Gäste brauchen, bevor du aus dem Topf mit 80 % schöpfst.",
      },
      {
        id: "suppe-6", name: "Nachschlag", kelle: 50, ziel: 4, toepfe: [topf(0, 250), topf(20, 450), topf(50, 250), topf(80, 250)],
        gaeste: [g("igel", 250, 25, 35, drin(100, 20)), g("huhn", 300, 35, 45, drin(100, 10)),
          g("maus", 250, 10, 20, drin(100, 40)), g("frosch", 300, 25, 35, drin(150, 60)),
          g("drache", 250, 65, 75, drin(50, 40))],
        fassungen: [
          { toepfe: [topf(0, 550), topf(20, 100), topf(50, 150), topf(80, 250)],
            gaeste: [g("maus", 300, 10, 20, drin(100, 30)), g("frosch", 300, 25, 35, drin(100, 30)), g("igel", 250, 25, 35, drin(50, 60)),
              g("huhn", 300, 35, 45, drin(50, 40)), g("drache", 300, 65, 75, drin(150, 60))] },
          { toepfe: [topf(0, 250), topf(20, 400), topf(50, 200), topf(80, 350)],
            gaeste: [g("frosch", 300, 25, 35, drin(50, 20)), g("huhn", 250, 35, 45, drin(100, 20)), g("igel", 300, 25, 35, drin(50, 40)),
              g("drache", 300, 60, 70, drin(50, 10)), g("maus", 300, 5, 15, drin(50, 60))] },
        ],
        text: "Heute ist schon etwas in den Schüsseln. Fülle auf und mach mindestens 4 von 5 Gästen zufrieden.",
        tipp: "Rechne das Chili mit, das schon in der Schüssel ist.",
        neu: "Diese Gäste bringen Suppe von gestern mit. Der graue Teil im Streifen ist schon in der Schüssel, du füllst nur auf.",
      },
    ],
  },
  {
    name: "Geheime Rezepte",
    ziel: "Prozentsatz und Grundwert selbst bestimmen und damit mischen.",
    level: [
      {
        id: "suppe-7", name: "Omas Rezept", kelle: 50, ziel: 5, toepfe: [topf(0, 450), topf(30, 500, true), topf(80, 450)],
        gaeste: [g("frosch", 250, 35, 45), g("yeti", 300, 5, 10), g("huhn", 200, 50, 60), g("maus", 150, 10, 15), g("igel", 300, 40, 45),
          g("drache", 200, 65, 75)],
        fassungen: [
          { toepfe: [topf(0, 350), topf(30, 700, true), topf(80, 450)],
            gaeste: [g("igel", 250, 40, 45), g("huhn", 250, 55, 65), g("maus", 250, 10, 15), g("drache", 250, 65, 75), g("yeti", 200, 10, 15),
              g("frosch", 150, 35, 45)] },
          { toepfe: [topf(0, 400), topf(30, 300, true), topf(80, 650)],
            gaeste: [g("huhn", 150, 55, 65), g("igel", 250, 45, 50), g("frosch", 200, 40, 50), g("drache", 300, 65, 75), g("maus", 200, 10, 15),
              g("yeti", 200, 5, 10)] },
        ],
        text: "Auf einem Topf steht nur sein Rezept. Mach mindestens 5 von 6 Gästen zufrieden.",
        tipp: "Teile die Chilimenge durch die ganze Menge, dann hast du den Prozentsatz des Topfs.",
        neu: "Auf dem Topf in der Mitte steht kein Prozentsatz, sondern das Rezept. Es gilt für jede Kelle aus diesem Topf.",
      },
      {
        id: "suppe-8", name: "Drachenhunger", kelle: 50, ziel: 4, toepfe: [topf(0, 1000), topf(20, 300), topf(50, 200), topf(80, 250)],
        gaeste: [g("drache", 400, 30, 30, chili(90)), g("huhn", 200, 35, 45), g("igel", 400, 40, 40, chili(120)), g("schnecke", 200, 5, 15),
          g("yeti", 400, 25, 25, chili(50))],
        fassungen: [
          { gaeste: [g("schnecke", 300, 5, 15), g("yeti", 400, 30, 30, chili(60)), g("drache", 400, 35, 35, chili(70)),
            g("igel", 400, 45, 45, chili(90)), g("huhn", 150, 35, 45)] },
          { gaeste: [g("yeti", 400, 30, 30, chili(90)), g("schnecke", 250, 5, 15), g("huhn", 250, 35, 45), g("igel", 400, 35, 35, chili(70)),
            g("drache", 400, 40, 40, chili(80))] },
        ],
        text: "Drache, Igel und Yeti wollen eine feste Menge Chili. Mach mindestens 4 von 5 Gästen zufrieden.",
        tipp: "Geh über 10 %. Wie viel ml Chili sind das, und wie viel Suppe ist dann das Ganze?",
        neu: "Der Drache will genau 90 ml Chili, und das sollen 30 % seiner Suppe sein. Wie viel Suppe er bekommt, entscheidest du.",
      },
      {
        id: "suppe-9", name: "Das große Fest", kelle: 50, ziel: 6, toepfe: [topf(0, 1000), topf(20, 400), topf(60, 250, true), topf(90, 400)],
        gaeste: [g("schnecke", 150, 5, 15), g("igel", 300, 45, 55), g("yeti", 400, 30, 30, chili(90)),
          g("frosch", 300, 40, 50, drin(100, 30)),
          g("maus", 250, 10, 15), g("drache", 400, 40, 40, chili(120)), g("huhn", 150, 65, 75)],
        fassungen: [
          { gaeste: [g("igel", 150, 45, 55), g("schnecke", 300, 5, 15), g("frosch", 300, 45, 55, drin(50, 10)), g("huhn", 200, 65, 75),
            g("yeti", 400, 25, 25, chili(50)), g("maus", 200, 10, 15), g("drache", 400, 30, 30, chili(90))] },
          { gaeste: [g("yeti", 400, 30, 30, chili(60)), g("huhn", 300, 65, 75), g("frosch", 300, 40, 50, drin(150, 20)), g("igel", 250, 40, 50),
            g("drache", 400, 45, 45, chili(90)), g("schnecke", 200, 5, 15), g("maus", 300, 10, 15)] },
        ],
        text: "Alles auf einmal. Mach mindestens 6 von 7 Gästen zufrieden.",
        tipp: "Schreib dir für jeden Topf auf, wie viel ml Chili in einer Kelle sind.",
      },
      {
        id: "suppe-zufall", name: "Neuer Abend", zufall: true, kelle: 50, ziel: 5, toepfe: [], gaeste: [],
        text: "Jeder Abend bringt andere Gäste und andere Töpfe. Mach mindestens 5 von 6 Gästen zufrieden.",
        tipp: "Rechne erst aus, wie viel ml Chili in die Schüssel gehören. Dann such die Kellen aus.",
      },
    ],
  },
];
