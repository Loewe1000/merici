// Die Leinen, nur Daten. ids stehen im Fortschritt der Kinder: nie ändern, nur ergänzen.
//
// ende      die Leine geht von 0 bis hier
// floehe    woher sie springen: "links" von 0 aus, "rechts" vom Ende zurück. Fehlt: ein Floh von links
// fliegen   Zahlen, wie sie auf den Schildern stehen: „3/4“, „1 1/4“, „0,75“, „150%“, „2,(6)“ (Periode)
// spinnen   ebenso
// Brüche über 1 schreibt das Spiel um, wenn unechte Brüche oder gemischte Zahlen gewählt sind (spielwerk/schreibweise.js), auch im Tipp.
// tippUnecht  eigener Tipp für unechte Brüche, wo der Tipp sonst nur zum Umwandeln rät
// spruenge  Ziel: höchstens so viele Sprünge, beide Flöhe zusammen. Lösungen und Bestwerte prüft regeln.test.mjs
// neu       Karte beim ersten Öffnen

const BEIDE = ["links", "links"],
  GEGEN = ["links", "rechts"];

/** Baupläne für neue Leinen im letzten Level */
export const ARTEN = [
  { ende: 3, floehe: BEIDE, fliegen: 5, spinnen: 2, arten: "bgdp", luft: 1 },
  { ende: 3, floehe: GEGEN, fliegen: 4, spinnen: 2, arten: "bgdp", luft: 1 },
  { ende: 3, floehe: BEIDE, fliegen: 5, spinnen: 2, arten: "bgdpu", luft: 1, versteckt: true },
];

export const KAPITEL = [
  {
    name: "Ein Floh",
    ziel: "Welche Sprungweite trifft jede Fliege?",
    level: [
      {
        id: "floh-1",
        name: "Der Floh",
        text: "Stell die Sprungweite ein. Fang alle 3 Fliegen mit höchstens 3 Sprüngen.",
        tipp: "Der Floh springt immer gleich weit. 1 1/3 sind 4/3, und 2 sind 6/3.",
        tippUnecht: "Der Floh springt immer gleich weit. Zähl in Dritteln weiter: 2/3, 4/3 und so fort. 2 sind 6/3.",
        ende: 2,
        fliegen: ["2/3", "1 1/3", "2"],
        spruenge: 3,
        vorschau: true,
      },
      {
        id: "floh-2",
        name: "Vorbei",
        text: "Fang beide Fliegen mit höchstens 6 Sprüngen.",
        tipp: "1 2/3 sind 5/3. Mit der Weite 2/3 springt der Floh darüber. Es muss eine kleinere Weite sein.",
        tippUnecht: "Mit der Weite 2/3 landet der Floh bei 4/3 und 6/3, aber nie bei 5/3. Es muss eine kleinere Weite sein.",
        ende: 2,
        fliegen: ["2/3", "1 2/3"],
        spruenge: 6,
      },
      {
        id: "floh-3",
        name: "Lange Leine",
        text: "Die Leine reicht jetzt bis 3. Fang alle 3 Fliegen mit höchstens 8 Sprüngen.",
        tipp: "Schreib alle drei Zahlen als Achtel. In welchen Schritten kommst du zu jedem Zähler?",
        ende: 3,
        fliegen: ["3/4", "1 7/8", "3"],
        spruenge: 8,
      },
    ],
  },
  {
    name: "Zwei Flöhe",
    ziel: "Welche Fliegen fängt Rot, welche fängt Blau?",
    level: [
      {
        id: "floh-4",
        name: "Zu zweit",
        text: "Fangt alle 4 Fliegen. Beide Flöhe zusammen haben 5 Sprünge.",
        tipp: "Schreib alle Zahlen als Fünftel. Zwei der Fliegen passen zu Rot, die anderen beiden zu Blau.",
        tippUnecht: "Alle Zahlen sind Fünftel. Welche zwei Zähler erreicht Rot in gleichen Schritten, welche zwei Blau?",
        neu: "Jetzt sind es zwei Flöhe. Erst springt Rot, dann Blau. Ihre Sprünge zählen zusammen.",
        ende: 2,
        floehe: BEIDE,
        fliegen: ["4/5", "1 1/5", "8/5", "1 4/5"],
        spruenge: 5,
      },
      {
        id: "floh-5",
        name: "Im Netz",
        text: "Fangt alle 4 Fliegen mit höchstens 9 Sprüngen. Kein Floh darf im Netz landen.",
        tipp: "1 1/3 und 2 2/3 gehören zusammen. Die anderen beiden Zahlen kannst du als Fünftel schreiben.",
        neu: "Auf dunklen Schildern sitzt eine Spinne. Wer genau dort landet, klebt fest. Darüber springen geht.",
        ende: 3,
        floehe: BEIDE,
        fliegen: ["1 1/3", "2", "2 2/5", "2 2/3"],
        spinnen: ["2/3"],
        spruenge: 9,
      },
      {
        id: "floh-6",
        name: "Mit Komma",
        text: "Jetzt stehen dort Dezimalzahlen. Fangt alle 4 Fliegen mit höchstens 9 Sprüngen.",
        tipp: "Schreib 1,5 und 2,25 als Viertel, 1,2 und 2,4 als Fünftel.",
        ende: 3,
        floehe: BEIDE,
        fliegen: ["1,2", "1,5", "2,25", "2,4"],
        spinnen: ["0,6"],
        spruenge: 9,
      },
      {
        id: "floh-7",
        name: "Mit Prozent",
        text: "100 % sind ein Ganzes. Fangt alle 5 Fliegen mit höchstens 10 Sprüngen.",
        tipp: "Such zuerst alle Zahlen, die du als Viertel schreiben kannst. Ein Floh springt in Achteln.",
        ende: 3,
        floehe: BEIDE,
        fliegen: ["0,75", "1 1/4", "150%", "15/8", "3"],
        spinnen: ["3/8", "275%"],
        spruenge: 10,
      },
    ],
  },
  {
    name: "Neue Tricks",
    ziel: "Was ändert sich, wenn Blau von rechts kommt oder die Fliegen versteckt sind?",
    level: [
      {
        id: "floh-8",
        name: "Von rechts",
        text: "Blau startet bei 3 und springt zurück. Fangt alle 4 Fliegen mit höchstens 10 Sprüngen.",
        tipp: "Blau fängt 1 2/5 und 3/5. Wie viel fehlt von dort jeweils bis 3?",
        neu: "Blau startet rechts bei 3 und springt nach links. Seine Weite zählt von 3 aus zurück.",
        ende: 3,
        floehe: GEGEN,
        fliegen: ["3/5", "1 1/5", "1 2/5", "2 4/5"],
        spinnen: ["1 4/5"],
        spruenge: 10,
      },
      {
        id: "floh-9",
        name: "Im Glas",
        text: "Fangt alle 5 Fliegen mit höchstens 10 Sprüngen. Du siehst vorher nur ihre Zahlen.",
        tipp: "2,666… mit Strich über der 6 sind 2 2/3. Such zuerst alle Zahlen, die du als Drittel schreiben kannst.",
        neu: "Die Fliegen sitzen im Glas. Erst beim Start fliegen sie auf die Leine, jede zu ihrer Zahl.",
        ende: 3,
        floehe: BEIDE,
        fliegen: ["1 1/3", "1,8", "200%", "2,(6)", "3"],
        spinnen: ["1/3", "0,9"],
        spruenge: 10,
        versteckt: true,
      },
      {
        id: "floh-zufall",
        name: "Neue Leine",
        text: "Immer eine neue Leine. Fangt alle Fliegen, ohne im Netz zu landen.",
        tipp: "Welche Zahlen passen zum gleichen Nenner? Daraus wird die Gruppe für einen Floh.",
        zufall: true,
      },
    ],
  },
];
