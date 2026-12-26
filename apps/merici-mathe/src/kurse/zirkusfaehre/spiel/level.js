// Level der Zirkusfähre, nur Daten: Kurskatalog und Server lesen sie mit. ids stehen im Lernstand: nie ändern.
//
// einheit   "t": große Fähre (t und kg), "kg": kleines Boot (kg und g)
// kisten    Schlange am Steg: [Tier, Frachtzettel]
// grenzen   [ab wie vielen Tieren an Bord, erlaubter Unterschied in kg oder g]
// skala     "striche": die Skala trägt nur an wenigen Strichen Zahlen
export const KAPITEL = [
  {
    name: "Tonnen und Kilogramm",
    ziel: "Massen in kg umwandeln und den Unterschied der beiden Seiten klein halten.",
    level: [
      {
        id: "faehre-1", name: "Erste Fahrt", einheit: "t", ziel: 5, grenzen: [[0, 400]],
        text: "Bring mindestens 5 Tiere hinüber. Die Fähre kippt bei mehr als 400 kg Unterschied.",
        tipp: "Eine schwere Kiste kann warten, bis eine ähnlich schwere kommt. Dann steigen beide zugleich ein.",
        kisten: [
          ["kamel", "800 kg"], ["zebra", "600 kg"], ["giraffe", "1200 kg"], ["kamel", "500 kg"],
          ["loewe", "300 kg"], ["affe", "100 kg"], ["kamel", "900 kg"], ["zebra", "400 kg"],
        ],
      },
      {
        id: "faehre-2", name: "Über eine Tonne", einheit: "t", ziel: 6, grenzen: [[0, 400]],
        text: "Bring mindestens 6 Tiere hinüber. Einige wiegen mehr als eine Tonne.",
        tipp: "1 t sind 1000 kg. Rechne zuerst alles in kg um.",
        kisten: [
          ["kamel", "400 kg"], ["zebra", "600 kg"], ["elefant", "1 t 400 kg"], ["giraffe", "900 kg"], ["kamel", "500 kg"],
          ["nilpferd", "1 t 900 kg"], ["elefant", "2 t"], ["giraffe", "1 t"], ["zebra", "300 kg"], ["elefant", "1 t 500 kg"],
        ],
      },
      {
        id: "faehre-3", name: "Höhere Wellen", einheit: "t", ziel: 7, grenzen: [[0, 400], [4, 300], [6, 200]],
        text: "Bring mindestens 7 Tiere hinüber. Je mehr nach dem Einsteigen an Bord sind, desto weniger ist erlaubt.",
        tipp: "Sieh dir auch die nächste Kiste an. Manchmal ist es besser, eine leichte Kiste aufzuheben.",
        kisten: [
          ["nilpferd", "900 kg"], ["giraffe", "700 kg"], ["nilpferd", "1 t 900 kg"],
          ["elefant", "2 t"], ["kamel", "700 kg"], ["loewe", "200 kg"],
          ["giraffe", "1 t"], ["elefant", "1 t 800 kg"], ["nilpferd", "1 t 600 kg"], ["zebra", "400 kg"], ["kamel", "800 kg"],
        ],
      },
    ],
  },
  {
    name: "Zettel mit Komma",
    ziel: "Massen in Kommaschreibweise lesen und mit gemischten Angaben vergleichen.",
    level: [
      {
        id: "faehre-4", name: "Das Komma", einheit: "t", ziel: 6, grenzen: [[0, 400], [5, 300]],
        text: "Bring mindestens 6 Tiere hinüber. Auf manchen Zetteln steht jetzt ein Komma.",
        tipp: "0,1 t ist der zehnte Teil einer Tonne, also 100 kg.",
        kisten: [
          ["nilpferd", "1,3 t"], ["giraffe", "1000 kg"], ["zebra", "400 kg"], ["kamel", "700 kg"], ["elefant", "1200 kg"],
          ["loewe", "0,2 t"], ["kamel", "0,8 t"], ["giraffe", "600 kg"], ["kamel", "0,9 t"], ["zebra", "500 kg"],
        ],
      },
      {
        id: "faehre-5", name: "Die Null zählt", einheit: "t", ziel: 7, grenzen: [[0, 400], [4, 300]],
        text: "Bring mindestens 7 Tiere hinüber. Lies genau, wo auf dem Zettel eine Null steht.",
        tipp: "Die drei Stellen nach dem Komma sind die kg. 0,05 t ist dasselbe wie 0,050 t, also 50 kg.",
        kisten: [
          ["nilpferd", "1 t 50 kg"], ["zebra", "350 kg"], ["elefant", "1 t 250 kg"], ["loewe", "0,2 t"], ["zebra", "300 kg"], ["affe", "0,05 t"],
          ["kamel", "450 kg"], ["nilpferd", "1 t 750 kg"], ["elefant", "1 t 850 kg"], ["kamel", "750 kg"], ["nilpferd", "1 t"],
        ],
      },
      {
        id: "faehre-6", name: "Hoher Seegang", einheit: "t", ziel: 8, grenzen: [[0, 400], [4, 300], [6, 200], [8, 150]],
        text: "Bring mindestens 8 Tiere hinüber. Am Ende sind nur noch 150 kg Unterschied erlaubt.",
        tipp: "Halte den Unterschied schon klein, bevor die Grenze sinkt.",
        kisten: [
          ["elefant", "1 t 200 kg"], ["zebra", "300 kg"], ["nilpferd", "1,55 t"], ["affe", "150 kg"],
          ["loewe", "0,25 t"], ["giraffe", "1 t 50 kg"], ["nilpferd", "1,25 t"], ["giraffe", "1,05 t"],
          ["kamel", "0,8 t"], ["affe", "50 kg"], ["kamel", "650 kg"], ["loewe", "250 kg"], ["zebra", "500 kg"],
        ],
      },
    ],
  },
  {
    name: "Kilogramm und Gramm",
    ziel: "Dasselbe mit Kilogramm und Gramm, dazu eine Skala mit wenigen Zahlen.",
    level: [
      {
        id: "faehre-7", name: "Kleines Boot", einheit: "kg", ziel: 7, grenzen: [[0, 400], [5, 300]],
        text: "Bring mindestens 7 Tiere hinüber. Das kleine Boot kippt schon bei mehr als 400 g Unterschied.",
        tipp: "1 kg sind 1000 g. Also ist 0,05 kg dasselbe wie 50 g.",
        kisten: [
          ["ente", "1 kg 200 g"], ["papagei", "350 g"], ["hase", "1 kg 50 g"], ["papagei", "450 g"], ["ente", "1 kg 100 g"], ["maus", "0,05 kg"],
          ["igel", "550 g"], ["ente", "1 kg"], ["igel", "0,6 kg"], ["maus", "0,15 kg"], ["hase", "1 kg 150 g"],
        ],
      },
      {
        id: "faehre-8", name: "Nur Striche", einheit: "kg", ziel: 8, grenzen: [[0, 400], [4, 300], [6, 200], [8, 150]], skala: "striche",
        text: "Bring mindestens 8 Tiere hinüber. Den Unterschied liest du selbst an der Skala ab.",
        tipp: "Zähle die Striche von 0 bis 500 g. So findest du heraus, wie viel ein Strich bedeutet.",
        kisten: [
          ["papagei", "0,6 kg"], ["maus", "0,05 kg"], ["igel", "0,95 kg"], ["papagei", "0,5 kg"],
          ["hase", "1,1 kg"], ["maus", "50 g"], ["ente", "900 g"], ["maus", "0,2 kg"],
          ["hase", "1,8 kg"], ["katze", "2 kg"], ["ente", "950 g"], ["hase", "1 kg"], ["ente", "700 g"],
        ],
      },
      {
        id: "faehre-zufall", name: "Neue Schlange", zufall: true,
        text: "Bring mindestens 8 Tiere hinüber. Fähre und Schlange sind jedes Mal andere.",
        tipp: "Schau auf alle drei Kisten, bevor du eine einsteigen lässt.",
      },
    ],
  },
];
