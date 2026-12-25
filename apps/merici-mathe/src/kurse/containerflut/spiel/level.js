// Die Schiffe der Containerflut, nur Daten. ids stehen im Fortschritt der Kinder: nie ändern, nur ergänzen.
// raum    Laderaum in Metern: Länge, Breite, Höhe
// pakete  Volumen in Kubikmetern in der Reihenfolge am Kran, zusammen immer genau der Laderaum
// rest    so viele Kubikmeter dürfen leer bleiben
// folie   Kühlfracht: Folie auf der Rolle in Quadratmetern (Bedarf = Oberflächeninhalt)
// sicht   so viele Pakete sieht man im Voraus
// geist   zeigt vor dem Ablassen, wo das Paket steht (nur Stufe 1)
const raum = (l, b, h) => ({ l, b, h });

export const KAPITEL = [
  {
    name: "Kleine Fracht",
    ziel: "Zu einem Volumen verschiedene Quader finden.",
    level: [
      {
        id: "flut-1",
        name: "Erste Ladung",
        raum: raum(4, 2, 2),
        pakete: [6, 8, 2],
        rest: 0,
        sicht: 3,
        geist: true,
        text: "Gib jedem Paket eine Form und lade das Schiff randvoll.",
        tipp: "Wie lang, breit und hoch ist die Lücke neben dem ersten Paket? Pakete dürfen auch hochkant stehen.",
      },
      {
        id: "flut-2",
        name: "Der Würfel",
        raum: raum(3, 3, 3),
        pakete: [8, 6, 9, 4],
        rest: 0,
        sicht: 3,
        geist: true,
        text: "Der Laderaum ist ein Würfel. Lade ihn randvoll.",
        tipp: "9 m³ gehen hier nur als Platte mit 3 · 3 · 1. Sie darf auch hochkant stehen. Halte dafür Platz frei.",
      },
      {
        id: "flut-3",
        name: "Platte oder Turm",
        raum: raum(4, 3, 3),
        pakete: [8, 12, 9, 3, 4],
        rest: 0,
        sicht: 3,
        geist: true,
        text: "Aus 12 m³ kann eine flache Platte werden oder ein Turm. Lade das Schiff randvoll.",
        tipp: "Auch 9 m³ brauchen Platz: 3 · 3 · 1, flach oder hochkant. Wo bleibt nach 12 m³ so eine Lücke?",
      },
    ],
  },
  {
    name: "Große Fahrt",
    ziel: "Vorausdenken: Das übernächste Paket braucht auch noch Platz.",
    level: [
      {
        id: "flut-4",
        name: "Breites Deck",
        raum: raum(4, 4, 3),
        pakete: [8, 18, 8, 4, 4, 6],
        rest: 0,
        sicht: 2,
        text: "Jetzt siehst du nur noch zwei Pakete im Voraus. Lade das Schiff randvoll.",
        tipp: "Welcher Quader bleibt frei, wenn das Paket liegt? Rechne sein Volumen aus.",
      },
      {
        id: "flut-5",
        name: "Langer Frachter",
        raum: raum(5, 4, 4),
        pakete: [10, 24, 16, 20, 6, 4],
        rest: 4,
        sicht: 2,
        text: "Ein großes Schiff. Höchstens 4 m³ dürfen leer bleiben.",
        tipp: "Für 10 m³ und für 20 m³ brauchst du hier immer die ganze Länge von 5 m.",
      },
      {
        id: "flut-6",
        name: "Bis zum Rand",
        raum: raum(5, 4, 4),
        pakete: [18, 16, 10, 10, 12, 8, 6],
        rest: 0,
        sicht: 2,
        text: "Sieben Pakete für 80 m³. Lade das Schiff randvoll.",
        tipp: "Zwei Pakete mit 10 m³ sind zusammen so groß wie eine Schicht von 5 m · 4 m · 1 m.",
      },
    ],
  },
  {
    name: "Kühlfracht",
    ziel: "Gleiches Volumen, verschiedener Oberflächeninhalt: Die Folie ist knapp.",
    level: [
      {
        id: "flut-7",
        name: "Gut verpackt",
        raum: raum(4, 3, 3),
        pakete: [8, 12, 12, 4],
        rest: 0,
        sicht: 3,
        folie: 112,
        text: "Jedes Paket wird ganz in Folie gepackt. Lade randvoll mit höchstens 112 m² Folie.",
        tipp: "Flache Platten brauchen viel Folie. Je ähnlicher Länge, Breite und Höhe sind, desto weniger.",
      },
      {
        id: "flut-8",
        name: "Knappe Rolle",
        raum: raum(6, 4, 3),
        pakete: [18, 20, 12, 10, 6, 6],
        rest: 0,
        sicht: 3,
        folie: 202,
        text: "Lade das lange Schiff randvoll. Auf der Rolle sind 202 m² Folie.",
        tipp: "Vergleiche für 18 m³: Wie groß ist die Oberfläche von 3 · 3 · 2 und wie groß die von 6 · 3 · 1?",
      },
      {
        id: "flut-9",
        name: "Eisbergfahrt",
        raum: raum(6, 4, 4),
        pakete: [20, 16, 32, 20, 8],
        rest: 0,
        sicht: 3,
        folie: 236,
        text: "Das größte Schiff im Hafen. Lade es randvoll mit höchstens 236 m² Folie.",
        tipp: "Die großen Pakete zuerst gut planen: Bei ihnen lässt sich am meisten Folie sparen.",
      },
      {
        id: "flut-zufall",
        name: "Immer neue Schiffe",
        zufall: true,
        sicht: 3,
        text: "Jedes Mal ein anderes Schiff mit anderer Fracht, manchmal mit Folie.",
        tipp: "Prüfe vor dem Ablassen, ob auch die nächsten beiden Pakete noch Platz haben.",
      },
    ],
  },
];
