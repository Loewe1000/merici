// Die Abende an der Saftbude, nur Daten. ids stehen im Fortschritt der Kinder: nie ändern, nur ergänzen.
//
// kruege   Fassungsvermögen in Litern: 1 oder ein Bruch
// folge    die Kellen in fester Reihenfolge, von Hand ausgesucht (Gründe in regeln.test.mjs gemessen)
// ziel     so viele Krüge müssen genau voll werden
// sicht    so viele Kellen sieht man im Voraus (sonst 3)
// haken    eine Kelle darf am Haken warten
// summe    ohne Angabe steht das Ergebnis immer auf dem Krug, "spaeter": erst beim nächsten Guss, "nie": nur die Kellen
// neu      Karte beim ersten Öffnen
const f = (text) => text.split(" ");
export const KAPITEL = [
  {
    name: "Halbe, Viertel, Achtel",
    ziel: "Brüche mit verwandten Nennern addieren, bis genau 1 Liter im Krug ist.",
    level: [
      {
        id: "krug-1", name: "Erster Abend", kruege: [1, 1, 1], ziel: 4, folge: f("1/2 1/4 1/4 3/4 1/2 1/2 1/4 1/4 3/4 3/4 1/2 1/4"),
        text: "Mach 4 Krüge genau voll, bevor die 12 Kellen aufgebraucht sind.",
        tipp: "Sieh dir die nächsten Kellen an. Welcher Krug wird mit ihnen genau voll?",
      },
      {
        id: "krug-2", name: "Achtel", kruege: [1, 1, 1], ziel: 4, folge: f("3/4 5/8 1/2 1/8 3/8 1/4 3/4 1/8 1/4 1/2 3/8 3/4 3/4 3/8 3/8 1/4"),
        text: "Jetzt kommen auch Achtel. Mach 4 Krüge genau voll, du hast 16 Kellen.",
        tipp: "Überlege bei jedem Krug, wie viele Achtel noch fehlen.",
      },
      {
        id: "krug-3", name: "Der Haken", kruege: [1, 1], ziel: 4, haken: true,
          folge: f("5/8 3/4 1/2 3/8 1/4 1/8 3/8 3/8 1/4 3/8 1/8 3/8 1/4 3/4 3/4 1/2"),
        text: "Nur zwei Krüge, dafür ein Haken. Mach 4 Krüge genau voll, du hast 16 Kellen.",
        tipp: "Häng eine Kelle an den Haken, wenn sie jetzt nirgends gut passt.",
        neu: "Neu ist der Haken links. Tippe darauf, dann wartet die Kelle dort. Später tippst du sie an und gießt sie ein.",
      },
    ],
  },
  {
    name: "Drittel bis Zwölftel",
    ziel: "Brüche mit verschiedenen Nennern addieren und zum Ganzen ergänzen.",
    level: [
      {
        id: "krug-4", name: "Drittel", kruege: [1, 1, 1], ziel: 5, haken: true,
          folge: f("1/3 1/3 1/6 2/3 1/6 1/2 1/2 1/3 1/2 1/3 1/2 1/2 1/3 1/6 1/3 1/3"),
        text: "Drittel und Sechstel kommen dazu. Mach 5 Krüge genau voll, du hast 16 Kellen.",
        tipp: "Rechne alles in Sechstel um: 1/3 sind 2/6 und 1/2 sind 3/6.",
      },
      {
        id: "krug-5", name: "Vier Krüge", kruege: [1, 1, 1, 1], ziel: 4, haken: true, summe: "spaeter",
        folge: f("7/12 1/2 1/2 1/3 5/12 1/2 1/4 1/3 1/12 1/2 1/6 1/12 1/4 1/6 1/6 1/2 1/4 2/3"),
        text: "Vier Krüge und Zwölftel. Mach 4 Krüge genau voll, du hast 18 Kellen.",
        tipp: "In Zwölfteln lassen sich hier alle Brüche schreiben. 1/3 sind 4/12, 1/4 sind 3/12.",
        neu: "Ab heute rechnest du die letzte Summe selbst. Die Kreide zählt erst beim nächsten Guss in den Krug zusammen.",
      },
      {
        id: "krug-6", name: "Mit Komma", kruege: [1, 1, 1, 1], ziel: 5, haken: true, summe: "spaeter",
        folge: f("2/5 0,4 1/2 0,5 0,3 0,3 0,1 0,5 1/2 2/5 1/5 7/10 1/5 0,2 3/5 0,1 0,3 0,3"),
        text: "Brüche und Dezimalzahlen gemischt. Mach 5 Krüge genau voll, du hast 18 Kellen.",
        tipp: "Schreib alles in Zehnteln: 0,4 sind 4/10 und 2/5 sind auch 4/10.",
      },
    ],
  },
  {
    name: "Lange Abende",
    ziel: "Summen selbst im Blick behalten und Lücken voraussehen.",
    level: [
      {
        id: "krug-7", name: "Ohne Summe", kruege: [1, 1, 1], ziel: 4, haken: true, summe: "nie",
        folge: f("1/12 1/2 2/3 5/12 1/6 1/3 1/12 1/6 1/3 2/3 1/2 5/12 1/12 1/6 1/2 1/3"),
        text: "Auf den Krügen steht keine Summe mehr. Mach 4 Krüge genau voll, du hast 16 Kellen.",
        tipp: "Rechne in Zwölfteln: 1/6 sind 2/12, 1/3 sind 4/12, 1/2 sind 6/12.",
        neu: "Heute zählt die Kreide gar nicht mehr zusammen. Auf dem Krug stehen nur die Kellen, die schon drin sind.",
      },
      {
        id: "krug-8", name: "Drei Größen", kruege: ["3/4", 1, "5/4"], ziel: 5, haken: true, summe: "spaeter",
        folge: f("1/4 1/2 7/12 1/12 1/4 1/4 1/6 1/2 7/12 7/12 3/4 1/12 1/4 1/6 1/6 5/12 5/12 1/3 1/3 1/6"),
        text: "Die Krüge sind verschieden groß. Mach 5 Krüge genau voll, du hast 20 Kellen.",
        tipp: "Oben am Krug steht, wie viel er fasst. Der kleine Krug ist schneller voll.",
        neu: "Heute fasst nicht jeder Krug 1 Liter. Oben am Krug steht, wie viel hineinpasst.",
      },
      {
        id: "krug-9", name: "Nebel im Wald", kruege: [1, 1, 1, 1], ziel: 4, haken: true, summe: "spaeter", sicht: 1,
        folge: f("5/12 1/6 1/2 1/4 1/8 1/12 3/4 1/4 5/12 1/4 2/3 5/12 5/12 3/8 5/8 3/8 1/12 1/4 1/6 1/3"),
        text: "Du siehst nur eine Kelle im Voraus. Mach 4 Krüge genau voll, du hast 20 Kellen.",
        tipp: "Achtel und Zwölftel zusammen brauchen 24stel. Halte sie besser in getrennten Krügen.",
        neu: "Im Nebel siehst du nur eine Kelle im Voraus. Lass Lücken, zu denen viele Kellen passen.",
      },
      {
        id: "krug-zufall", name: "Neuer Abend", zufall: true, kruege: [1, 1, 1], ziel: 5, haken: true, folge: [],
        text: "Jeder Abend bringt andere Kellen. Mach genug Krüge genau voll.",
        tipp: "Lass Lücken, die zu den nächsten Kellen passen.",
      },
    ],
  },
];
