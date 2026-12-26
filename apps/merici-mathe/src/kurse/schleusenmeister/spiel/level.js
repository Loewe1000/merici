// Die Kanäle des Schleusenmeisters, nur Daten. ids stehen im Fortschritt der Kinder: nie ändern, nur ergänzen.
// schleusen  je Schleuse: h = Wasserstände in dm, boot = Becken des Boots (ab 0), n = Öffnungen, breit = Breite der Becken (1 oder 2)
//            ziel: art "min" (mindestens), "max" (höchstens) oder "genau", h in dm
// laeufe     so oft darf man insgesamt laufen lassen. Nach jedem Anlauf gibt es neue Höhen (levelfahrt in regeln.js)
// neu        einmalige Erklärung vor dem Level (Schlüssel in spiel.js)
// Zufall: ziel = so viele Schleusen reichen, die Lagen macht zufallsfahrt (regeln.js)
const min = (h) => ({ art: "min", h }),
  max = (h) => ({ art: "max", h }),
  genau = (h) => ({ art: "genau", h });
const s = (h, boot, n, ziel, breit) => ({ h, boot, n, ziel, ...(breit ? { breit } : {}) });

export const KAPITEL = [
  {
    name: "Hoch und tief",
    ziel: "Vorhersagen, wie hoch das Wasser nach dem Ausgleich steht.",
    level: [
      {
        id: "schleuse-1",
        name: "Zwei Züge",
        laeufe: 4,
        schleusen: [s([12, 2, 8], 1, 2, min(8)), s([6, 2, 14], 1, 2, min(9)), s([10, 8, 8, 16], 1, 2, min(10))],
        text: "Bring das Boot mit 4 Läufen durch 3 Schleusen. Die Reihenfolge der Tore entscheidet.",
        tipp: "Rechne zuerst aus, wie hoch das Wasser nach dem ersten Tor steht. Damit geht es beim zweiten weiter.",
      },
      {
        id: "schleuse-2",
        name: "Drei Züge",
        laeufe: 5,
        schleusen: [s([4, 6, 14, 16], 1, 3, min(11.5)), s([6, 12, 14, 4], 3, 3, min(9.5))],
        text: "Jetzt darfst du dreimal öffnen. Bring das Boot mit 5 Läufen durch 2 Schleusen.",
        tipp: "Das Boot steigt nur, wenn ein Nachbarbecken höher steht. Kannst du eines davon noch auffüllen?",
      },
      {
        id: "schleuse-3",
        name: "Nicht zu hoch",
        laeufe: 5,
        schleusen: [s([6, 10, 16, 12], 2, 3, max(11)), s([12, 16, 4, 2], 1, 3, max(8))],
        text: "Diesmal muss das Wasser sinken. Bring das Boot mit 5 Läufen durch 2 Schleusen.",
        tipp: "Das Boot sinkt nur, wenn ein Nachbarbecken tiefer steht. Kannst du eines davon noch absenken?",
      },
    ],
  },
  {
    name: "Genau getroffen",
    ziel: "Eine vorgegebene Höhe über mehrere Mittelwerte genau erreichen.",
    level: [
      {
        id: "schleuse-4",
        name: "Auf den Punkt",
        laeufe: 5,
        schleusen: [s([8, 4, 10, 16], 2, 3, genau(12)), s([16, 4, 8, 12], 1, 3, genau(8.5))],
        text: "Das Wasser muss genau auf der Marke stehen. Du hast 5 Läufe für 2 Schleusen.",
        tipp: "Rechne rückwärts: Welche zwei Höhen haben den Mittelwert am Ziel? Kannst du eine davon herstellen?",
      },
      {
        id: "schleuse-5",
        name: "Fünf Becken",
        laeufe: 6,
        schleusen: [s([6, 14, 2, 4, 16], 2, 4, min(9)), s([2, 10, 16, 12, 4], 2, 4, max(9.5))],
        text: "5 Becken, und du darfst viermal öffnen. Bring das Boot mit 6 Läufen durch 2 Schleusen.",
        tipp: "Ein Tor am Boot bringt es auf halben Weg zum Nachbarbecken. Bereite ein Nachbarbecken vorher gut vor.",
      },
      {
        id: "schleuse-6",
        name: "Drei Schleusen",
        laeufe: 6,
        schleusen: [s([16, 4, 2, 14], 1, 3, min(11)), s([10, 12, 4, 16], 3, 3, genau(10.5)), s([2, 4, 16, 12], 2, 3, max(8))],
        text: "Mindestens, genau, höchstens: 3 Schleusen mit zusammen 6 Läufen.",
        tipp: "Schau bei jeder Schleuse zuerst auf den grünen Bereich an der Messlatte neben dem Boot.",
      },
    ],
  },
  {
    name: "Breite Becken",
    ziel: "Mittelwerte bilden, bei denen ein Wert doppelt zählt.",
    level: [
      {
        id: "schleuse-7",
        name: "Doppelt breit",
        laeufe: 4,
        neu: "breit",
        schleusen: [s([8, 2, 14, 2], 1, 2, min(10), [2, 1, 1, 1]), s([2, 16, 12, 6], 1, 3, max(7), [1, 1, 2, 1])],
        text: "Ein breites Becken zählt doppelt. Bring das Boot mit 4 Läufen durch 2 Schleusen.",
        tipp: "Breites Becken 12 dm, schmales 6 dm: Rechne 12 + 12 + 6 und teile durch 3. Das ergibt 10 dm.",
      },
      {
        id: "schleuse-8",
        name: "Träges Wasser",
        laeufe: 5,
        schleusen: [s([16, 2, 14, 10], 1, 3, genau(11), [1, 1, 2, 1]), s([2, 12, 16, 4], 2, 3, max(10), [1, 1, 2, 1])],
        text: "Ein breites Becken ändert seine Höhe nur langsam. 5 Läufe für 2 Schleusen.",
        tipp: "Liegt das Boot im breiten Becken, bringt ein Tor dort weniger. Bereite das Nachbarbecken gut vor.",
      },
      {
        id: "schleuse-9",
        name: "Bis zum See",
        laeufe: 8,
        schleusen: [s([8, 2, 10, 12], 1, 3, min(8)), s([14, 2, 14, 12], 2, 3, genau(7), [1, 2, 1, 1]), s([10, 12, 8, 10, 2], 1, 4, max(9))],
        text: "Die letzten 3 Schleusen vor dem See. Du hast zusammen 8 Läufe.",
        tipp: "Spare am Anfang Läufe. Rechne lieber einmal mehr nach, bevor du das Wasser laufen lässt.",
      },
      {
        id: "schleuse-zufall",
        name: "Neue Kanäle",
        zufall: true,
        neu: "fahrt",
        laeufe: 5,
        ziel: 3,
        text: "Schaffe 3 Schleusen, dann geht die Fahrt weiter. Passt es beim ersten Lauf, kommt ein Lauf dazu.",
        tipp: "Vergleiche zwei Reihenfolgen im Kopf oder auf Papier, bevor du das Wasser laufen lässt.",
      },
    ],
  },
];
