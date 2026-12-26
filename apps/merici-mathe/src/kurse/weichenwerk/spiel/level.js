// Die Schichten im Weichenwerk, nur Daten. ids stehen im Fortschritt der Kinder: nie ändern, nur ergänzen.
//
// netz     Form des Bretts (regeln.js: baum, mitte, raute)
// drehen   Weichen lassen sich umdrehen
// kugeln   feste Zahl je Brett, sonst: vorrat für alle Bretter. Der Schieber geht je Brett einmal auf, dazu nachlegen-mal im ganzen Level
// bretter  { weichen: [Zähler, Nenner] des Anteils nach links, gaeste: Fach 0 bis 3 von links, fest: { Platz: Bruch } }
// zeigt    die Rechnung zum Weg steht schon vor dem Öffnen da: "ergebnis" (mit Ergebnis) oder "term" (ohne)
// neu      Karte beim ersten Öffnen
// Gesucht und gemessen mit den gedachten Kindern in kinder.js, die Tests prüfen jedes Level.
const v = (fach, braucht) => ({ fach, braucht }),
  kauz = (fach, hoechstens) => ({ fach, hoechstens });
const H = [1, 2],
  D = [1, 3],
  Z = [2, 3],
  V = [1, 4],
  W = [3, 4],
  F = [1, 5],
  G = [2, 5];
const brett = (weichen, gaeste, mehr = {}) => ({ weichen, gaeste, ...mehr });

export const KAPITEL = [
  {
    name: "Weichen stellen",
    ziel: "Entlang eines Weges multiplizieren und die Zahl der Kugeln vorhersagen.",
    level: [
      {
        id: "weiche-1",
        name: "Los rollt es",
        netz: "baum",
        kugeln: 60,
        zeigt: "ergebnis",
        bretter: [brett([Z, H, V], [v(0, 10)]), brett([V, H, W], [v(3, 20)], { kugeln: 80 }), brett([V, H, W], [v(1, 35)], { kugeln: 80 })],
        text: "Leg die Weichen so, dass genug Kugeln beim Vogel ankommen. Es sind drei Bretter.",
        tipp: "Auf dem Weg zum Vogel sollen beide Brüche möglichst groß sein. Links und rechts sind verschieden.",
      },
      {
        id: "weiche-2",
        name: "Zwei Vögel",
        netz: "baum",
        kugeln: 120,
        zeigt: "term",
        bretter: [
          brett([V, Z, W], [v(0, 15), v(2, 15)], { kugeln: 120 }),
          brett([D, Z, W], [v(1, 15), v(2, 15)], { kugeln: 100 }),
        ],
        text: "Jetzt haben zwei Vögel Hunger. Leg die Weichen so, dass beide auf ihrem Brett satt werden.",
        tipp: "Multipliziere die Brüche auf jedem Weg und nimm den Anteil von allen Kugeln.",
      },
      {
        id: "weiche-3",
        name: "Wie viele?",
        netz: "baum",
        vorrat: 280,
        nachlegen: 1,
        bretter: [
          brett([D, H, W], [v(1, 20)]),
          brett([H, Z, W], [v(3, 5)]),
          brett([V, D, H], [v(0, 15)]),
        ],
        text: "Du bestimmst, wie viele Kugeln rollen. Der Vorrat muss für alle drei Bretter reichen.",
        tipp: "Kommt 1/4 aller Kugeln an und braucht der Vogel 20, dann rechne 20 · 4. Nimm etwas Reserve dazu.",
        neu: "Jetzt bestimmst du, wie viele Kugeln rollen. Der Vorrat gilt für alle drei Bretter. Im ganzen Level darfst du einmal nachlegen.",
      },
    ],
  },
  {
    name: "Ein Vorrat für alle",
    ziel: "Weichen und Kugelzahl zusammen planen, mit Reserve für den Zufall.",
    level: [
      {
        id: "weiche-4",
        name: "Gut geteilt",
        netz: "baum",
        vorrat: 280,
        nachlegen: 1,
        bretter: [
          brett([V, D, H], [v(0, 5)]),
          brett([D, H, Z, W], [v(0, 30), v(1, 15)]),
          brett([V, D, H, W], [v(0, 20), v(2, 20)]),
        ],
        text: "Mach auf allen drei Brettern die Vögel satt. Der Vorrat ist knapper.",
        tipp: "Rechne für jeden Vogel aus, wie viele Kugeln er braucht. Die größere Zahl gilt.",
      },
      {
        id: "weiche-5",
        name: "Umdrehen",
        netz: "baum",
        drehen: true,
        vorrat: 310,
        nachlegen: 1,
        bretter: [
          brett([G, H, H], [v(1, 15)]),
          brett([V, D, H], [v(0, 40), v(1, 10)]),
          brett([F, H, H], [v(1, 15), v(3, 30)]),
        ],
        text: "Weichen lassen sich umdrehen. Mach mit dem Vorrat alle Vögel satt.",
        tipp: "Rechne für beide Vögel. Braucht einer viel mehr Kugeln als der andere, dreh oder tausche eine Weiche.",
        neu: "Tippe auf eine Weiche im Brett, dann dreht sie sich um. Aus 1/4 links wird 1/4 rechts.",
      },
      {
        id: "weiche-6",
        name: "Drei Vögel",
        netz: "baum",
        drehen: true,
        vorrat: 310,
        nachlegen: 1,
        bretter: [
          brett([F, D, H], [v(2, 15), v(3, 40)]),
          brett([F, V, H], [v(2, 20), v(3, 20)]),
          brett([F, D, G, H], [v(0, 30), v(1, 30), v(2, 20)]),
        ],
        text: "Auf dem letzten Brett warten drei Vögel. Teil dir den Vorrat gut ein.",
        tipp: "Rechne für jeden Vogel. Der, für den am meisten Kugeln rollen müssen, bestimmt die Zahl.",
      },
    ],
  },
  {
    name: "Viele Wege, ein Fach",
    ziel: "Wege zum selben Fach addieren und den Zufall einplanen.",
    level: [
      {
        id: "weiche-7",
        name: "Zwei Wege",
        netz: "mitte",
        drehen: true,
        vorrat: 300,
        nachlegen: 1,
        bretter: [
          brett([V, D, H], [v(1, 30)]),
          brett([F, D, H], [v(1, 30), v(2, 40)]),
          brett([F, V, H], [v(1, 40), v(2, 40)]),
        ],
        text: "In das mittlere Fach führen zwei Wege. Mach alle Vögel satt.",
        tipp: "Multipliziere auf jedem Weg und addiere dann die beiden Wege zur Mitte.",
        neu: "Das mittlere Fach bekommt Kugeln von links und von rechts. Rechne beide Wege aus und addiere.",
      },
      {
        id: "weiche-8",
        name: "Kauz schläft",
        netz: "mitte",
        drehen: true,
        vorrat: 240,
        nachlegen: 1,
        bretter: [
          brett([F, D, H], [v(1, 15), kauz(2, 10)]),
          brett([F, D, H], [v(0, 30), v(1, 40)]),
          brett([F, D, H], [v(0, 25), v(1, 30), kauz(2, 20)]),
        ],
        text: "Mach alle Vögel satt, aber weck den Kauz nicht. Er verträgt nur wenige Kugeln.",
        tipp: "Rechne auch für den Kauz aus, wie viele Kugeln ihn treffen. Lass Abstand zu seiner Grenze.",
        neu: "Unter einem Fach schläft ein Kauz. Treffen ihn zu viele Kugeln, wacht er auf und das Brett ist verloren. Die Grenze steht auf seinem Schild.",
      },
      {
        id: "weiche-9",
        name: "Drei Reihen",
        netz: "raute",
        drehen: true,
        vorrat: 320,
        nachlegen: 1,
        bretter: [
          brett([F, V, H], [v(1, 30)], { fest: { 0: H } }),
          brett([V, G, H], [v(0, 15), v(2, 15)], { fest: { 0: Z } }),
          brett([F, V, G], [v(0, 30), v(2, 30)], { fest: { 0: D } }),
        ],
        text: "Drei Reihen, die oberste Weiche ist fest eingebaut. Mach alle Vögel satt.",
        tipp: "Rechne erst aus, welcher Anteil bei der untersten Weiche ankommt. Dann teile ihn auf.",
        neu: "Die oberste Weiche ist festgeschraubt. In die unterste rollen Kugeln von links und von rechts.",
      },
      {
        id: "weiche-zufall",
        name: "Neue Bretter",
        zufall: true,
        drehen: true,
        netz: "baum",
        vorrat: 0,
        nachlegen: 1,
        bretter: [],
        text: "Jedes Mal andere Bretter, Weichen und Vögel. Komm mit dem Vorrat bis zum Ende.",
        tipp: "Such erst eine gute Aufstellung. Rechne dann die Kugeln aus und gib etwa ein Fünftel dazu.",
      },
    ],
  },
];
