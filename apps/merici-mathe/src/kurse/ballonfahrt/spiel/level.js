// Level der Ballonfahrt, nur Daten. sterne: [Höhe in m, offen von, offen bis] (Sekunden), kraehen: Weg am Seil als [Zeit, Höhe],
// tabelle: Nummer der Krähe, von der man nur die Wertetabelle kennt, maus: Weg der zweiten Gondel, punkte: eigene Punkte im Graphen
export const KAPITEL = [
  {
    name: "Erste Fahrten",
    ziel: "Zeit und Höhe als Punkte in den Graphen übertragen",
    level: [
      {
        id: "ballon-1", name: "Erste Fahrt", ziel: 1, punkte: 3,
        text: "Hol den Stern in 6 m Höhe. Komm der Krähe nicht näher als 1 m.",
        tipp: "Die Krähe sitzt von Sekunde 4 bis 6 am Seil. Sei vorher schon höher als sie oder bleib so lange unter ihr.",
        sterne: [[6, 6, 7]], kraehen: [[[4, 4], [6, 4]]],
      },
      {
        id: "ballon-2", name: "Abwarten", ziel: 2, punkte: 4,
        text: "Hol beide Sterne. In der Zeit dazwischen sitzt eine Krähe am Seil.",
        tipp: "Liegen zwei Punkte gleich hoch, wartet der Ballon. Such eine Höhe, in der er in Ruhe warten kann.",
        sterne: [[3, 1, 3], [7, 7, 10]], kraehen: [[[4, 5], [6, 5]]],
      },
      {
        id: "ballon-3", name: "Drüber, drunter", ziel: 3, punkte: 4,
        text: "Hol 3 Sterne. Zwei Fenster gehen zur selben Zeit auf, eins hoch oben und eins tief unten.",
        tipp: "Beide Wege gehen. Wichtig ist, wo der Ballon ist, wenn die Krähe kommt, und wo er ist, wenn sie geht.",
        sterne: [[2, 4, 6], [7, 4, 6], [5, 8, 10], [1, 10, 11]], kraehen: [[[3, 4], [6, 4]]],
      },
    ],
  },
  {
    name: "Mehr Verkehr",
    ziel: "Zwei Krähen, eine Wertetabelle, wenige Punkte",
    level: [
      {
        id: "ballon-4", name: "Zwei Krähen", ziel: 3, punkte: 5,
        text: "Hol 3 Sterne. Zwei Krähen setzen sich nacheinander ans Seil.",
        tipp: "Über oder unter der ersten Krähe? Schau nach, welche Fenster aufgehen, solange sie am Seil sitzt.",
        sterne: [[2, 2, 3], [3, 5, 6], [5, 7, 9], [8, 8, 9], [1, 10, 11]], kraehen: [[[3, 4], [6, 4]], [[8, 2], [10, 2]]],
      },
      {
        id: "ballon-5", name: "Graue Krähe", ziel: 3, punkte: 5, tabelle: 0,
        text: "Hol 3 Sterne. Von der grauen Krähe kennst du nur die Wertetabelle.",
        tipp: "Leg dir zu jeder Spalte der Tabelle eine Höhe zurecht, die mindestens 1 m über oder unter der Krähe liegt.",
        sterne: [[4, 2, 3], [6, 3, 4], [6, 6, 7], [6, 9, 10], [3, 10, 11]], kraehen: [[[3, 4], [6, 7]], [[8, 6], [10, 6]]],
      },
      {
        id: "ballon-6", name: "Drei Punkte", ziel: 3, punkte: 3,
        text: "Hol 3 Sterne. Dein Graph darf nur 3 eigene Punkte haben.",
        tipp: "Ein gerades Stück kann an mehreren offenen Fenstern vorbeiführen. Der Ballon muss dort nicht anhalten.",
        sterne: [[1, 4, 5], [2, 1, 3], [3, 7, 8], [5, 3, 4], [7, 8, 10]], kraehen: [[[2, 4], [4, 4]], [[7, 4], [9, 4]]],
      },
    ],
  },
  {
    name: "Alles in Bewegung",
    ziel: "Krähen, die gleichmäßig steigen, und ein Treffen mit der Maus",
    level: [
      {
        id: "ballon-7", name: "Kletterkrähen", ziel: 3, punkte: 4,
        text: "Hol 3 Sterne. Beide Krähen klettern gleichmäßig am Seil nach oben.",
        tipp: "Lies ab, wo eine Krähe anfängt und wo sie aufhört. Dazwischen steigt sie jede Sekunde gleich viel.",
        sterne: [[1, 2, 4], [2, 7, 8], [4, 7, 8], [5, 8, 9], [6, 6, 7]], kraehen: [[[2, 3], [4, 5]], [[5, 2], [9, 6]]],
      },
      {
        id: "ballon-8", name: "Mauspost", ziel: 3, punkte: 5,
        text: "Hol 3 Sterne und triff die Maus auf gleicher Höhe, wenn du schon einen Stern hast.",
        tipp: "Die Maus steigt gleichmäßig, 2 m in 3 Sekunden. Such einen Punkt, an dem ihr gleich hoch seid.",
        sterne: [[1, 9, 10], [2, 6, 7], [3, 5, 6], [3, 10, 11], [8, 4, 5]], kraehen: [[[2, 7], [5, 7]], [[8, 5], [10, 5]]], maus: [[0, 0], [12, 8]],
      },
      {
        id: "ballon-9", name: "Trubel", ziel: 4, punkte: 5, tabelle: 0,
        text: "Hol 4 Sterne und triff nach dem ersten die Maus. Die graue Krähe steht nur in der Tabelle.",
        tipp: "Lies ab, wie hoch die Maus bei Sekunde 6, 9 und 12 ist. Auf dem Weg nach unten kommst du an ihr vorbei.",
        sterne: [[1, 4, 7], [1, 10, 11], [2, 10, 11], [3, 9, 11], [7, 5, 6]],
        kraehen: [[[2, 3], [4, 1]], [[5, 6], [7, 6]], [[8, 2], [10, 2]]], maus: [[0, 0], [12, 8]],
      },
      {
        id: "ballon-zufall", name: "Neuer Turm", zufall: true,
        text: "Jedes Mal ein anderer Turm. Hol genug Sterne und lande heil.",
        tipp: "Geh den Turm mit dem Uhrrad einmal ganz durch. Plane dann von links nach rechts, einen Punkt nach dem anderen.",
      },
    ],
  },
];
