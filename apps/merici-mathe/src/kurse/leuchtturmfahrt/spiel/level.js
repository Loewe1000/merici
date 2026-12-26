// Level der Leuchtturmfahrt, nur Daten: Kurskatalog und Server lesen sie mit. ids stehen im Lernstand: nie ändern.
//
// Punkte [x, y] auf einem Gitter von 0 bis 11 und 0 bis 7, y nach oben. Der Hafen liegt unten links.
// inseln    hier kann ein Turm stehen. felsen: nur im Weg
// fahrten   nacheinander: { art: "tuerme", tuerme: 2 oder 3 } oder { art: "kette" }
//           fest: Nummern der Inseln, auf denen Rot (und Gelb) schon stehen, umsetzen: genau ein Turm wechselt die Insel
// zirkel    so oft darf der Zirkel je Versuch benutzt werden (0: es gibt keinen)
// neu       Karte, die einmal erscheint
const zwei = { art: "tuerme", tuerme: 2 },
  drei = { art: "tuerme", tuerme: 3 };
export const KAPITEL = [
  {
    name: "Zwei Türme",
    ziel: "Punkte finden, die von zwei Türmen gleich weit entfernt sind. Sie liegen auf der Mittelsenkrechten.",
    level: [
      {
        id: "turm-1", name: "Erste Fahrt", ziel: 3, zirkel: 0, fahrten: [zwei],
        text: "Stell zwei Türme auf. Hol mindestens 3 Flaschen.",
        tipp: "Such dir eine Flasche aus. Zähle Kästchen: Welche zwei Inseln sind gleich weit von ihr weg?",
        inseln: [[8, 2], [10, 6], [10, 2], [2, 6], [4, 2], [1, 2]], felsen: [],
        flaschen: [[6, 2], [3, 4], [7, 5], [7, 7], [6, 4], [5, 4], [3, 1], [7, 4]],
      },
      {
        id: "turm-2", name: "Schräg", ziel: 3, zirkel: 3, fahrten: [zwei],
        text: "Hol mindestens 3 Flaschen. Das Boot kann auch schräg fahren.",
        tipp: "Der Weg liegt schon fest, wenn zwei Flaschen passen. Prüfe zwei Flaschen mit dem Zirkel.",
        neu: "Neu ist der Zirkel. Ziehe damit von einer Flasche zu einer Insel. Jede Insel auf dem Kreis ist gleich weit von der Flasche weg.",
        inseln: [[5, 2], [7, 0], [3, 0], [7, 3], [5, 0], [1, 6], [1, 4], [3, 6]], felsen: [],
        flaschen: [[11, 2], [5, 7], [4, 5], [2, 1], [3, 3], [7, 6], [2, 3], [10, 6], [1, 2], [6, 5]],
      },
      {
        id: "turm-3", name: "Land im Weg", ziel: 3, zirkel: 3, fahrten: [zwei],
        text: "Hol mindestens 3 Flaschen. Vor Inseln und Felsen ist die Fahrt zu Ende.",
        tipp: "Sieh dir den ganzen Weg an: Liegt vor den Flaschen eine Insel oder ein Felsen, kommt Piet nicht hin.",
        neu: "Das Boot kommt immer von der Seite, die näher am Hafen liegt. Steht Land im Weg, endet die Fahrt dort.",
        inseln: [[2, 0], [6, 6], [10, 2], [4, 6], [6, 4], [4, 0], [8, 2], [8, 6]], felsen: [[11, 7], [8, 0]],
        flaschen: [[5, 4], [4, 4], [3, 3], [8, 4], [11, 4], [2, 6], [6, 2], [6, 0], [2, 3], [0, 6], [5, 3]],
      },
    ],
  },
  {
    name: "Die Gabelung",
    ziel: "Mit drei Türmen teilt sich der Weg im Umkreismittelpunkt.",
    level: [
      {
        id: "turm-4", name: "Dritter Turm", ziel: 4, zirkel: 3, fahrten: [{ ...drei, fest: [0] }],
        text: "Rot steht schon. Stell Gelb und Blau dazu und hol mindestens 4 Flaschen.",
        tipp: "Überlege zuerst, wo das Boot abbiegen soll. Dort muss Blau genauso weit weg sein wie Rot und Gelb.",
        neu: "Die Fahrt beginnt zwischen Rot und Gelb. Wo auch Blau genauso weit weg ist, teilt sich der Weg und du wählst die Seite.",
        inseln: [[2, 2], [4, 0], [9, 4], [2, 0], [6, 6], [7, 1], [10, 2], [2, 6]], felsen: [],
        flaschen: [[1, 7], [2, 4], [4, 6], [10, 6], [4, 4], [5, 4], [7, 3], [6, 0], [11, 4], [6, 2]],
      },
      {
        id: "turm-5", name: "Drei Türme", ziel: 4, zirkel: 3, fahrten: [drei],
        text: "Stell drei Türme auf und hol mindestens 4 Flaschen.",
        tipp: "Fang mit zwei Türmen und einer Reihe Flaschen an. Suche dann für den dritten Turm die zweite Reihe.",
        inseln: [[7, 2], [7, 0], [7, 5], [9, 6], [1, 3], [5, 4], [9, 4]], felsen: [],
        flaschen: [[5, 0], [8, 4], [4, 1], [9, 2], [6, 5], [3, 6], [10, 1], [3, 0], [1, 6], [4, 5], [5, 1]],
      },
      {
        id: "turm-6", name: "Enge Fahrt", ziel: 5, zirkel: 3, fahrten: [drei],
        text: "Drei Türme zwischen vielen Inseln: Hol mindestens 5 Flaschen.",
        tipp: "Auch das Stück nach der Gabelung muss frei von Inseln und Felsen sein.",
        inseln: [[6, 2], [7, 0], [10, 0], [9, 5], [1, 3], [4, 5], [6, 6], [4, 0]], felsen: [[11, 4], [11, 6]],
        flaschen: [[7, 4], [6, 0], [8, 1], [5, 2], [2, 4], [0, 7], [5, 4], [9, 3], [10, 2], [3, 0], [8, 3], [8, 4]],
      },
    ],
  },
  {
    name: "Zwei Fahrten",
    ziel: "Zwei Fahrten zusammen planen, auch auf einem Kreis um einen Turm.",
    level: [
      {
        id: "turm-7", name: "Umzug", ziel: 5, zirkel: 4, fahrten: [zwei, { ...zwei, umsetzen: true }],
        text: "Zwei Fahrten, dazwischen setzt du genau einen Turm um. Hol zusammen mindestens 5 Flaschen.",
        tipp: "Ein Turm bleibt für beide Fahrten stehen. Suche zwei Reihen mit Flaschen, die beide zu ihm passen.",
        inseln: [[3, 0], [5, 0], [9, 4], [6, 3], [3, 6], [1, 4], [9, 0]], felsen: [[11, 3]],
        flaschen: [[8, 2], [2, 7], [1, 2], [3, 3], [5, 5], [9, 7], [6, 1], [11, 5], [4, 3], [4, 4], [5, 2]],
      },
      {
        id: "turm-8", name: "An der Kette", ziel: 6, zirkel: 4, fahrten: [zwei, { art: "kette" }],
        text: "Erst zwischen zwei Türmen, dann an der Kette. Hol zusammen mindestens 6 Flaschen.",
        tipp: "Für die Kette brauchst du eine Insel, die von mehreren Flaschen gleich weit weg ist.",
        neu: "Die zweite Fahrt geht an einer Kette im Kreis um einen Turm. "
          + "Das Boot holt alle Flaschen, die so weit weg sind, wie die Kette lang ist.",
        inseln: [[9, 5], [8, 0], [6, 2], [4, 4], [2, 2], [10, 0], [6, 4]], felsen: [[0, 5]],
        flaschen: [[5, 1], [8, 5], [3, 1], [4, 2], [7, 7], [4, 7], [9, 3], [7, 6], [3, 0], [5, 7], [3, 5]],
      },
      {
        id: "turm-9", name: "Große Nacht", ziel: 8, zirkel: 4, fahrten: [drei, { art: "kette" }],
        text: "Erst drei Türme mit Gabelung, dann die Kette. Hol zusammen mindestens 8 Flaschen.",
        tipp: "Manche Flaschen passen zu beiden Fahrten. Hol auf der ersten die, an die die Kette nicht kommt.",
        inseln: [[4, 3], [8, 5], [6, 1], [3, 0], [6, 3], [10, 6], [2, 5]], felsen: [[9, 1]],
        flaschen: [[1, 3], [1, 7], [10, 2], [5, 5], [5, 1], [8, 2], [3, 2], [5, 7], [9, 4], [3, 3], [0, 4], [0, 6], [1, 1]],
      },
      {
        id: "turm-zufall", name: "Neue Nacht", zufall: true,
        text: "Jede Nacht liegen Inseln und Flaschen anders. Eine oder zwei Fahrten, immer mit neuem Ziel.",
        tipp: "Suche zuerst Reihen von Flaschen. Prüfe dann mit dem Zirkel, welche Inseln dazu passen.",
      },
    ],
  },
];
