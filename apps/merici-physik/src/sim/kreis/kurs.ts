// Kurs „Kreisbewegung“ (Jahrgang 11): Umlaufdauer, Frequenz, Bahngeschwindigkeit, Richtung von Geschwindigkeit und Kraft, F in Abhängigkeit
// von m, r und f, F = m·v²/r, unbekannte Masse messen. Der Selbsttest prüft jedes Level gegen seine Musterlösung.
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { MASSE_X } from "./physik";

/** Größen, die ein Level nie zum Einstellen anbietet */
const VERSTECKT = ["versuch", "schere", "pfeile", "verdeckt", "unbek", "blatt"];

export const KREIS_LEVEL: KursLevel[] = [
  {
    id: "kreis-1-umlauf",
    titel: "Wie oft im Kreis?",
    sim: "kreis",
    anknuepfung: "Ein Karussell dreht sich, und niemand fliegt davon. Bevor du fragst, was da hält, musst du die Drehung beschreiben können.",
    aufgabe: "Der Motor dreht die Schiene mit dem Wagen. Die Lichtschranke misst bei jedem Umlauf die Umlaufdauer $T$. Stelle die Motorspannung so ein, dass der Wagen genau 5 Umläufe in $4\\,\\mathsf{s}$ schafft.",
    ablauf: {
      tun: [
        { titel: "Einstellen", text: "Stelle den Motor so ein, dass der Wagen genau 5 Umläufe in $4\\,\\mathsf{s}$ schafft. Die Lichtschranke zeigt die Zeit $T$ für einen Umlauf.", regler: ["U"], bild: "kr-werte" },
      ],
    },
    setup: { start: { U: 3, r: 0.25, m: 0.1 }, gesperrt: [...VERSTECKT, "r", "m"], werkzeuge: ["geraetedaten"], ohneErklaerung: true },
    anzeigen: ["kr-werte"],
    ziel: {
      typ: "zustand",
      bedingungen: [{ groesse: "T", wert: 0.8, tol: 0.006, beschreibung: "Der Wagen braucht die richtige Zeit für einen Umlauf", zuViel: "Ein Umlauf dauert noch zu lange. Der Motor muss schneller drehen.", zuWenig: "Ein Umlauf geht zu schnell. Der Motor muss langsamer drehen." }],
    },
    tipps: [
      "Schau auf die Lichtschranke: Sie zeigt die Zeit für einen Umlauf.",
      "Teile die $4\\,\\mathsf{s}$ auf die 5 Umläufe auf. So lange darf ein Umlauf dauern.",
      "Ein Umlauf dauert $\\frac{4\\,\\mathsf{s}}{5}$. Dreh an der Spannung, bis die Lichtschranke diese Zeit zeigt.",
    ],
    lernziel: "Du liest die Umlaufdauer ab und verbindest sie mit der Zahl der Umläufe.",
    fragen: { vorher: "Wie lange darf ein einzelner Umlauf dauern?" },
    musterloesung: { zustand: { U: 6 } },
  },
  {
    id: "kreis-3-bahntempo",
    zusatz: true,
    titel: "Wie schnell ist der Wagen?",
    sim: "kreis",
    anknuepfung: "Du kennst jetzt $T$, $f$ und $v$. Die Geschwindigkeit hängt vom Radius und von der Drehfrequenz ab.",
    aufgabe: "Stelle Radius und Motorspannung so ein, dass der Wagen mit $v = 2{,}0\\,\\mathsf{\\frac{m}{s}}$ um die Achse läuft. Es gibt mehrere Lösungen. Rechne, bevor du drehst.",
    ablauf: {
      tun: [
        { titel: "Einstellen", text: "Stelle Radius und Motor so ein, dass der Wagen mit $v = 2{,}0\\,\\mathsf{\\frac{m}{s}}$ läuft. Es gibt mehrere Lösungen. Rechne, bevor du drehst.", regler: ["r", "U"], bild: "kr-werte" },
      ],
    },
    setup: { start: { U: 3, r: 0.2, m: 0.1 }, gesperrt: [...VERSTECKT, "m"], werkzeuge: ["geraetedaten"] },
    anzeigen: ["kr-werte"],
    ziel: { typ: "zustand", bedingungen: [{ groesse: "v", wert: 2, tol: 0.04, beschreibung: "Die Bahngeschwindigkeit ist richtig", zuViel: "Der Wagen ist noch zu schnell.", zuWenig: "Der Wagen ist noch zu langsam." }] },
    tipps: [
      "Die Lichtschranke zeigt nur $T$. $v$ musst du selbst ausrechnen.",
      "Für einen Umlauf legt der Wagen den Umfang $2 \\pi r$ zurück, also $v = \\frac{2 \\pi r}{T}$. Setze $r$ in Meter ein, zum Beispiel $30\\,\\mathsf{cm} = 0{,}30\\,\\mathsf{m}$.",
      "Wähle zum Beispiel $r = 0{,}25\\,\\mathsf{m}$ und berechne daraus $T = \\frac{2 \\pi r}{v}$.",
    ],
    lernziel: "Du berechnest die Bahngeschwindigkeit aus Radius und Umlaufdauer.",
    musterloesung: { zustand: { r: 0.25, U: 6.1 } },
  },
  {
    id: "kreis-4-faden",
    titel: "Vorhersage: Der Faden reißt",
    sim: "kreis",
    anknuepfung: "Am Karussell hält etwas jeden Sitz fest. Was passiert, wenn das plötzlich fehlt?",
    aufgabe: "Eine Scheibe gleitet fast ohne Reibung im Kreis, ein Faden hält sie. Er wird durchtrennt, wenn die Scheibe in der Draufsicht ganz oben ist. Sage vorher, wie sie weiterläuft. Dann trenne den Faden.",
    ablauf: {
      vermuten: "Ein Faden hält die gleitende Scheibe auf dem Kreis. Er wird durchtrennt, wenn die Scheibe in der Draufsicht ganz oben ist.",
      tun: [
        { titel: "Trennen", text: "Schalte „Faden durchtrennen“ ein und beobachte die Spur der Scheibe.", regler: ["schnitt"], bild: "kr-oben" },
      ],
    },
    setup: { start: { versuch: 1, schere: 1 }, gesperrt: [...VERSTECKT, "r", "m", "U"], ohneErklaerung: true },
    anzeigen: ["kr-oben"],
    ziel: {
      typ: "vorhersage",
      vorhersage: {
        frage: "Nach dem Schnitt läuft die Scheibe …",
        optionen: ["gerade nach außen, weg von der Mitte", "gerade weiter in die Richtung, in die sie eben lief", "auf einem Bogen, der nach und nach größer wird"],
        richtig: 1,
      },
      versuch: [{ groesse: "schnitt", ist: true, beschreibung: "Der Faden ist durchtrennt" }],
      begruendung: {
        frage: "Wie erklärst du die Spur?",
        optionen: [
          "Ohne Faden zieht nichts mehr zur Mitte. Die Scheibe behält ihre Richtung bei.",
          "Eine Fliehkraft zieht die Scheibe von der Mitte weg und schleudert sie hinaus.",
          "Die Scheibe behält den Schwung des Kreisens und biegt noch eine Weile ab.",
        ],
        richtig: 0,
        rueckmeldungen: [null, "Leg in Gedanken eine Linie von der Mitte durch den Schnittpunkt. Läuft die Spur auf dieser Linie weiter oder quer dazu?", "Ist die Spur nach dem Schnitt gekrümmt oder gerade?"],
        erklaerung: "Die Spur ist gerade und beginnt tangential am Kreis: So lief die Scheibe im Augenblick des Schnitts.",
      },
    },
    tipps: [
      "Schau, in welche Richtung die Scheibe ganz oben gerade läuft.",
      "Was bewirkt eine Kraft? Und was passiert mit der Bewegung, wenn keine mehr wirkt?",
      "Schalte „Faden durchtrennen“ ein und beobachte die orange Spur.",
    ],
    lernziel: "Du erkennst: Ohne Kraft zur Mitte läuft ein Körper geradeaus weiter, tangential zur Kreisbahn.",
    kriterien: "Zwei Fehlvorstellungen: Eine „Fliehkraft“ treibe den Körper nach außen, und er fliege radial weg. Beides widerlegt die Spur. Außerdem die Idee, ein Körper behalte das Kreisen als „Schwung“.",
    musterloesung: { zustand: { schnitt: true }, vorhersage: { wahl: 1, begruendung: 0 } },
  },
  {
    id: "kreis-6-masse",
    titel: "Messreihe: Kraft und Masse",
    sim: "kreis",
    anknuepfung: "Der Faden muss ständig zur Mitte ziehen. Wie stark, das misst der Kraftsensor in der Achse.",
    aufgabe: "Wovon hängt die Kraft $F$ im Faden ab? Untersuche zuerst die Masse. Miss $F$ für vier verschiedene Massen. Radius und Motorspannung bleiben dabei gleich.",
    ablauf: {
      tun: [
        { titel: "Messen", text: "Miss $F$ für vier verschiedene Massen. Radius und Motor bleiben dabei gleich. Drücke jedes Mal „Messwert übernehmen“.", regler: ["r", "m", "U"], bild: "kr-werte" },
      ],
    },
    setup: { start: { m: 0.05, r: 0.25, U: 6, pfeile: 1 }, gesperrt: [...VERSTECKT], werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["F-m"], ergebnisVerbergen: true },
    anzeigen: ["kr-oben", "kr-werte"],
    ziel: { typ: "kontrollreihe", spalte: "m", von: 0, bis: 1, n: 4, konstant: [], konstantEinstellung: ["r", "U"], beschreibung: "Vier Massen bei gleichem Radius und gleicher Drehfrequenz" },
    tipps: [
      "Ändere nur eine Größe, sonst weißt du nicht, was wirkt.",
      "Stelle die Masse ein, übernimm den Wert, ändere nur die Masse und übernimm wieder.",
      "Nimm zum Beispiel $50$, $100$, $150$ und $200\\,\\mathsf{g}$ und lass $r$ und die Spannung stehen.",
    ],
    lernziel: "Du erkennst: Bei gleichem Radius und gleicher Drehfrequenz ist F proportional zur Masse.",
    fragen: { nachher: "Wie ändert sich $F$, wenn du die Masse verdoppelst?" },
    musterloesung: { messreihe: [0.05, 0.1, 0.15, 0.2].map((m) => ({ m })) },
  },
  {
    id: "kreis-7-radius",
    titel: "Vorhersage: doppelter Radius",
    sim: "kreis",
    anknuepfung: "Doppelte Masse, doppelte Kraft. Jetzt rückt der Wagen weiter nach außen, der Motor dreht gleich schnell.",
    aufgabe: "Der Wagen mit $200\\,\\mathsf{g}$ steht bei $r = 15\\,\\mathsf{cm}$, die Drehfrequenz bleibt gleich. Sage vorher, was der Kraftsensor bei $r = 30\\,\\mathsf{cm}$ zeigt. Prüfe dann mit vier Radien, auch $15$ und $30\\,\\mathsf{cm}$.",
    ablauf: {
      vermuten: "Der Wagen mit $200\\,\\mathsf{g}$ steht bei $r = 15\\,\\mathsf{cm}$. Gleich rückt er auf $r = 30\\,\\mathsf{cm}$, die Drehfrequenz bleibt gleich.",
      tun: [
        { titel: "Messen", text: "Miss $F$ bei vier Radien, auch bei $15\\,\\mathsf{cm}$ und $30\\,\\mathsf{cm}$. Drücke jedes Mal „Messwert übernehmen“.", regler: ["r"], bild: "kr-werte" },
      ],
    },
    setup: { start: { m: 0.2, r: 0.15, U: 5, pfeile: 1 }, gesperrt: [...VERSTECKT, "m", "U"], werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["F-r"], ergebnisVerbergen: true },
    anzeigen: ["kr-oben", "kr-werte"],
    ziel: {
      typ: "vorhersage",
      vorhersage: { frage: "Bei doppeltem Radius ist die Kraft …", optionen: ["halb so groß", "doppelt so groß", "gleich groß"], richtig: 1 },
      versuch: [
        { messung: { spalte: "r", n: 4, konstantEinstellung: ["m", "U"] }, beschreibung: "Vier Radien bei gleicher Drehfrequenz messen" },
        { messung: { spalte: "r", n: 1, von: 0.299, bis: 0.301 }, beschreibung: "Auch bei $r = 30\\,\\mathsf{cm}$ messen" },
      ],
      begruendung: {
        frage: "Wie erklärst du den Messwert?",
        optionen: [
          "Außen ist $v$ doppelt so groß, die Geschwindigkeit ändert sich je Sekunde doppelt so stark.",
          "Außen ist die Kurve flacher, darum muss der Faden weniger stark ziehen.",
          "Die Masse ändert sich nicht, also bleibt auch die Kraft im Faden gleich.",
        ],
        richtig: 0,
        rueckmeldungen: [null, "Flacher ist die Kurve schon. Aber vergleiche den Weg je Umlauf, wenn die Umlaufdauer gleich bleibt.", "Die Masse ist nicht die einzige Größe. Lies den Sensor bei beiden Radien ab."],
        erklaerung: "Der Umfang ist außen doppelt so lang, die Umlaufdauer gleich. Der Geschwindigkeitspfeil ist also doppelt so lang und dreht sich in derselben Zeit einmal herum.",
      },
    },
    tipps: [
      "Lies zuerst den Wert bei $15\\,\\mathsf{cm}$ ab.",
      "Bei gleicher Umlaufdauer ist außen der Weg je Umlauf länger. Was folgt für $v$?",
      "Miss zum Beispiel bei $15$, $20$, $25$ und $30\\,\\mathsf{cm}$. Teile den Wert bei $30$ durch den bei $15\\,\\mathsf{cm}$.",
    ],
    lernziel: "Du erkennst: Bei gleicher Drehfrequenz ist F proportional zum Radius.",
    kriterien: "Häufige Fehlvorstellung: Außen wirke weniger Kraft, weil die Kurve flacher ist. Das gilt nur bei gleicher Bahngeschwindigkeit, nicht bei gleicher Drehfrequenz.",
    musterloesung: { zustand: { r: 0.3 }, messreihe: [0.15, 0.2, 0.25, 0.3].map((r) => ({ r })), vorhersage: { wahl: 1, begruendung: 0 } },
  },
  {
    id: "kreis-8-frequenz",
    titel: "Messreihe: Kraft und Drehfrequenz",
    sim: "kreis",
    anknuepfung: "Masse und Radius kennst du. Bleibt die Drehfrequenz $f$. Sie ist die Zahl der Umläufe je Sekunde.",
    aufgabe: "Miss $F$ bei vier verschiedenen Motorspannungen. Masse und Radius bleiben gleich. Finde mit dem Diagramm heraus, wie $F$ von der Drehfrequenz $f$ abhängt.",
    ablauf: {
      tun: [
        { titel: "Messen", text: "Miss $F$ bei vier verschiedenen Motorspannungen. Masse und Radius bleiben gleich. Drücke jedes Mal „Messwert übernehmen“.", regler: ["r", "m", "U"], bild: "kr-werte" },
      ],
    },
    setup: { start: { m: 0.2, r: 0.25, U: 3, pfeile: 1 }, gesperrt: [...VERSTECKT], werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["F-f", "F-f2"], ergebnisVerbergen: true },
    anzeigen: ["kr-oben", "kr-werte"],
    ziel: { typ: "kontrollreihe", spalte: "f", von: 0, bis: 5, n: 4, konstant: [], konstantEinstellung: ["m", "r"], beschreibung: "Vier Drehfrequenzen bei gleicher Masse und gleichem Radius" },
    tipps: [
      "Die Drehfrequenz stellst du mit der Motorspannung ein.",
      "Lass $m$ und $r$ stehen. Nimm Spannungen, die deutlich verschieden sind.",
      "Miss zum Beispiel bei $3$, $4$, $5$ und $6\\,\\mathsf{V}$. Vergleiche dann $F$ bei doppelter Frequenz.",
    ],
    lernziel: "Du erkennst: F wächst mit dem Quadrat der Drehfrequenz.",
    fragen: { vorher: "Die Schiene dreht sich doppelt so oft. Was schätzt du: Wie ändert sich $F$?", nachher: "Welches der beiden Diagramme zeigt eine Gerade durch null?" },
    verstaendnis: {
      frage: "Die Drehfrequenz wird dreimal so groß. Die Kraft ist dann …",
      optionen: ["dreimal so groß", "sechsmal so groß", "neunmal so groß"],
      richtig: 2,
      erklaerung: "$F$ ist proportional zu $f^{2}$. Das Dreifache wird mit sich selbst multipliziert, nicht mit zwei.",
    },
    musterloesung: { messreihe: [3, 4, 5, 6].map((U) => ({ U })) },
  },
  {
    id: "kreis-10-einstellen",
    titel: "Erst rechnen, dann drehen",
    sim: "kreis",
    anknuepfung: "Mit der Formel kannst du die Kraft berechnen, ohne sie zu messen.",
    aufgabe: "Der Kraftsensor ist abgedeckt. Der Wagen wiegt $200\\,\\mathsf{g}$ bei $r = 25\\,\\mathsf{cm}$. Stelle die Motorspannung so ein, dass der Faden mit $F = 3{,}0\\,\\mathsf{N}$ zieht.",
    ablauf: {
      tun: [
        { titel: "Rechnen", text: "Wagen $200\\,\\mathsf{g}$, $r = 25\\,\\mathsf{cm}$. Rechne und stelle den Motor so ein, dass der Faden mit $F = 3{,}0\\,\\mathsf{N}$ zieht. Der Kraftsensor ist abgedeckt.", regler: ["U"], bild: "kr-werte" },
      ],
    },
    setup: { start: { m: 0.2, r: 0.25, U: 3, verdeckt: 1, pfeile: 1 }, gesperrt: [...VERSTECKT, "m", "r"], werkzeuge: ["geraetedaten"] },
    anzeigen: ["kr-oben", "kr-werte"],
    ziel: { typ: "zustand", bedingungen: [{ groesse: "F", wert: 3, tol: 0.05, beschreibung: "Der Faden zieht mit der verlangten Kraft", zuViel: "Der Faden zieht stärker als verlangt: Der Wagen läuft zu schnell.", zuWenig: "Der Faden zieht schwächer als verlangt: Der Wagen läuft zu langsam." }] },
    tipps: [
      "Die Lichtschranke zeigt dir die Umlaufdauer. Welche Umlaufdauer brauchst du?",
      "Aus $F = 4 \\pi^{2} m r f^{2}$ folgt $f^{2} = \\frac{F}{4 \\pi^{2} m r}$ und $T = \\frac{1}{f}$.",
      "Setze ein, in kg und m: $f^{2} = \\frac{3{,}0}{39{,}5 \\cdot 0{,}20 \\cdot 0{,}25}$. Wurzel ziehen, dann den Kehrwert für $T$.",
    ],
    lernziel: "Du berechnest die nötige Drehfrequenz für eine Kraft und stellst sie ein.",
    fragen: { vorher: "Welche Umlaufdauer muss die Lichtschranke zeigen?" },
    verstaendnis: {
      frage: "Am Kettenkarussell zieht die Kette schräg nach oben und nach innen. Was bewirkt das Ziehen nach innen?",
      optionen: [
        "Es hält den Sitz auf der Kreisbahn.",
        "Es treibt den Sitz im Kreis vorwärts.",
        "Es drückt den Sitz von der Mitte weg.",
      ],
      richtig: 0,
      erklaerung: "Eine Kraft zur Mitte macht den Sitz nicht schneller, und sie zeigt nach innen. Sie ändert nur ständig die Richtung.",
    },
    musterloesung: { zustand: { U: 5.9 } },
  },
  {
    id: "kreis-11-unbekannt",
    titel: "Messauftrag: die unbekannte Masse",
    sim: "kreis",
    messauftrag: true,
    anknuepfung: "Du kennst den Zusammenhang von $F$, $m$, $r$ und $v$. Damit kannst du einen Körper wiegen, ohne eine Waage zu benutzen.",
    aufgabe: "Auf dem Wagen sitzt ein Körper unbekannter Masse. Bestimme die Masse von Wagen und Körper aus mindestens vier Messungen. Lies $T$ und $F$ selbst ab und gib $m$ in Gramm an.",
    ablauf: {
      tun: [
        { titel: "Messen", text: "Miss viermal oder öfter. Entscheide, was du änderst. Drücke „Messwert übernehmen“, lies dann $T$ und $F$ ab und trag beides ein.", regler: ["r", "U"], bild: "kr-werte" },
      ],
      auswerten: "Bestimme aus der Geraden die Masse von Wagen und Körper. Gib sie in $\\mathsf{g}$ ein.",
    },
    messplan: [
      {
        frage: "Was machst du bei deinen Messungen?",
        optionen: ["nur eine Größe ändern, die andere festhalten", "Radius und Spannung jedes Mal zugleich ändern", "bei gleicher Einstellung viermal messen"],
        richtig: 0,
        erklaerung: "Ändern sich zwei Größen zugleich, passt keine einfache Gerade. Viermal dieselbe Einstellung zeigt keinen Zusammenhang.",
      },
      {
        frage: "Angenommen, du änderst nur die Drehfrequenz. Was trägst du auf, damit eine Gerade entsteht?",
        optionen: ["$F$ gegen $T$", "$F$ gegen $f$", "$F$ gegen $f^{2}$"],
        richtig: 2,
        erklaerung: "Die Kraft wächst mit dem Quadrat der Drehfrequenz. Gegen $f$ oder $T$ aufgetragen entsteht eine gekrümmte Linie.",
      },
    ],
    setup: { start: { unbek: 1, blatt: 1, r: 0.2, U: 4 }, gesperrt: [...VERSTECKT, "m"], werkzeuge: ["tabelle", "auswertung", "geraetedaten"], auswertungen: ["F-f2", "F-r"], ergebnisVerbergen: true },
    anzeigen: ["kr-werte"],
    ziel: {
      typ: "ergebnis", groesse: "m", wert: MASSE_X, relTol: 0.05, einheit: "kg", anzeige: { einheit: "g", faktor: 1000 }, auswertung: "F-f2", mindest: 4,
      fehlwerte: [
        { faktor: 4 * Math.PI ** 2, meldung: "Du hast die Steigung noch nicht durch $4 \\pi^{2}$ geteilt." },
        { faktor: 0.001, meldung: "Das sieht nach Kilogramm aus. Gefragt ist die Masse in Gramm." },
        { faktor: 0.01, meldung: "Setze den Radius in Meter ein, nicht in Zentimeter." },
        ...[0.15, 0.2, 0.25, 0.3, 0.35, 0.4].map((r) => ({ faktor: r, relTol: 0.04, meldung: "Die Steigung von $F$ gegen $f^{2}$ ist $4 \\pi^{2} m r$. Teile auch durch $r$." })),
      ],
    },
    tipps: [
      "Entscheide: Änderst du die Drehfrequenz (Radius fest) oder den Radius (Motorspannung fest)?",
      "Bei festem Radius ist die Steigung von $F$ gegen $f^{2}$ gleich $4 \\pi^{2} m r$. Bei fester Drehfrequenz ist die Steigung von $F$ gegen $r$ gleich $4 \\pi^{2} m f^{2}$.",
      "Löse nach $m$ auf, setze $r$ in Meter ein und rechne das Ergebnis in Gramm um. Beispiel: $0{,}05\\,\\mathsf{kg} = 50\\,\\mathsf{g}$.",
    ],
    lernziel: "Du bestimmst eine Masse aus Kraft, Radius und Drehfrequenz.",
    fragen: { vorher: "Welche Größe veränderst du? Wähle die Werte so, dass sich die Kräfte deutlich unterscheiden." },
    verstaendnis: {
      frage: "Du misst bei $r = 20\\,\\mathsf{cm}$ Kräfte zwischen $1$ und $4\\,\\mathsf{N}$. Welcher Fehler verfälscht die Masse am stärksten?",
      optionen: [
        "Du liest den Radius (Achse bis Mitte des Körpers) um $5\\,\\mathsf{mm}$ falsch ab.",
        "Die Lichtschranke misst $T$ um $0{,}1\\,\\mathsf{ms}$ falsch.",
        "Der Sensor zeigt die Kraft um $0{,}01\\,\\mathsf{N}$ falsch an.",
      ],
      richtig: 0,
      erklaerung: "$5\\,\\mathsf{mm}$ von $20\\,\\mathsf{cm}$ sind $2{,}5\\,\\%$. Die Zeit stimmt auf etwa $0{,}01\\,\\%$, und $0{,}01\\,\\mathsf{N}$ sind bei Kräften ab $1\\,\\mathsf{N}$ höchstens $1\\,\\%$.",
    },
    kriterien: "Selbst messen: eine Größe variieren, linearisieren, Steigung deuten. Typische Fehler: durch 4π² vergessen, Radius in cm eingesetzt.",
    musterloesung: {
      messreihe: [4, 5, 6, 7].map((U) => ({ r: 0.25, U })),
      reihen: { "F-r": [0.15, 0.2, 0.3, 0.4].map((r) => ({ r, U: 6 })) },
    },
  },
];

const E_GROESSEN: ErklaerLevel = {
  art: "erklaeren",
  id: "kreis-2-groessen",
  titel: "Umlaufdauer, Frequenz, Tempo",
  anknuepfung: "Du hast die Umlaufdauer eingestellt. Mit ihr beschreibst du die ganze Drehung.",
  lernziel: "Du rechnest mit Umlaufdauer, Drehfrequenz und Bahngeschwindigkeit.",
  bloecke: [
    { typ: "text", text: "Die **Umlaufdauer** $T$ ist die Zeit für einen Umlauf. Die **Drehfrequenz** $f$ ist die Zahl der Umläufe je Sekunde, ihre Einheit heißt Hertz ($\\mathsf{Hz}$)." },
    { typ: "formel", tex: "f = \\frac{1}{T}", text: "Dauert ein Umlauf $0{,}5\\,\\mathsf{s}$, sind es $2$ Umläufe je Sekunde." },
    { typ: "bild", bild: "kreis-groessen", unterschrift: "Ein Umlauf ist so lang wie der Umfang" },
    { typ: "formel", tex: "v = \\frac{2 \\pi r}{T} = 2 \\pi r f", text: "$v$ ist die **Bahngeschwindigkeit**, $r$ der Radius. Weg je Umlauf geteilt durch die Zeit dafür." },
    { typ: "merke", text: "Bei der gleichförmigen Kreisbewegung bleibt das Tempo gleich: $v = \\frac{2 \\pi r}{T}$ und $f = \\frac{1}{T}$. Außen ist man bei gleicher Umlaufdauer schneller als innen." },
  ],
  fragen: [
    {
      frage: "Ein Sitz läuft mit $r = 0{,}30\\,\\mathsf{m}$ in $T = 1{,}5\\,\\mathsf{s}$ einmal herum. Wie schnell ist er?",
      optionen: ["etwa $1{,}3\\,\\mathsf{\\frac{m}{s}}$", "etwa $0{,}2\\,\\mathsf{\\frac{m}{s}}$", "etwa $2{,}8\\,\\mathsf{\\frac{m}{s}}$"],
      richtig: 0,
      erklaerung: "Der Weg ist der ganze Umfang, nicht nur der Radius, und er wird durch die Zeit geteilt, nicht mit ihr multipliziert.",
    },
  ],
};

const E_RICHTUNG: ErklaerLevel = {
  art: "erklaeren",
  id: "kreis-5-richtung",
  titel: "Die Kraft zur Mitte",
  anknuepfung: "Ohne Faden lief die Scheibe geradeaus. Geradeaus ist also der Weg von allein.",
  lernziel: "Du gibst die Richtung von Geschwindigkeit und Kraft an und erklärst die Fliehkraft.",
  bloecke: [
    { typ: "text", text: "Die Geschwindigkeit zeigt immer entlang der Bahn, also **tangential**. Auf dem Kreis ändert sich ihre Richtung ständig, auch wenn das Tempo gleich bleibt." },
    { typ: "bild", bild: "kreis-richtung", unterschrift: "Die Änderung der Geschwindigkeit zeigt zur Mitte" },
    { typ: "text", text: "Eine Änderung der Geschwindigkeit ist eine Beschleunigung, und dafür braucht es eine Kraft. Sie zeigt zur Mitte und heißt **Zentripetalkraft**." },
    { typ: "text", text: "Die Zentripetalkraft ist keine neue Kraftart: Faden, Kette, Schiene oder Reibung liefern sie. Im Karussell fühlst du dich nach außen gedrückt, weil dein Körper geradeaus weiter will und der Sitz ihn nach innen zieht." },
    { typ: "merke", text: "Geschwindigkeit: tangential. Zentripetalkraft: immer zur Kreismitte. Von außen betrachtet gibt es keine Fliehkraft, die den Körper nach außen zieht. Fehlt die Kraft zur Mitte, läuft der Körper geradeaus weiter." },
  ],
  fragen: [
    {
      frage: "Ein Auto fährt eine Linkskurve. In welche Richtung muss die Kraft der Straße auf die Reifen zeigen?",
      optionen: ["nach links, zur Mitte der Kurve", "nach rechts, von der Mitte weg", "nach vorn, in Fahrtrichtung"],
      richtig: 0,
      erklaerung: "Die Kraft ändert die Richtung des Autos zur Kurvenmitte hin. Nach vorn würde sie nur das Tempo ändern, nach außen aus der Kurve tragen.",
    },
  ],
};

const E_FORMEL: ErklaerLevel = {
  art: "erklaeren",
  id: "kreis-9-formel",
  titel: "Die Formel für die Kraft",
  anknuepfung: "Du hast gemessen: $F$ wächst mit $m$, mit $r$ und mit dem Quadrat von $f$.",
  lernziel: "Du nutzt F = m·v²/r.",
  bloecke: [
    { typ: "text", text: "Alle drei Ergebnisse zusammen heißen: $F$ ist proportional zu $m \\cdot r \\cdot f^{2}$. Rechne in deinen Messwerten $m$ in kg und $r$ in m um, zum Beispiel $150\\,\\mathsf{g} = 0{,}15\\,\\mathsf{kg}$ und $20\\,\\mathsf{cm} = 0{,}20\\,\\mathsf{m}$. Teilst du dann $F$ durch $m \\cdot r \\cdot f^{2}$, kommt immer etwa $39{,}5$ heraus, das ist $4 \\pi^{2}$." },
    { typ: "formel", tex: "F = 4 \\pi^{2} \\cdot m \\cdot r \\cdot f^{2}", text: "$m$ in kg, $r$ in m, $f$ in Hz, $F$ in N." },
    { typ: "text", text: "Mit $v = 2 \\pi r f$ wird daraus die bekannte Form. Dafür setzt du $f = \\frac{v}{2 \\pi r}$ ein." },
    { typ: "formel", tex: "F = 4 \\pi^{2} m r \\cdot \\frac{v^{2}}{4 \\pi^{2} r^{2}} = \\frac{m v^{2}}{r}", text: "$4 \\pi^{2}$ kürzt sich ganz, ein $r$ kürzt sich. $m$ ist die Masse, $v$ die Bahngeschwindigkeit, $r$ der Radius. Doppeltes $r$ bei gleichem $f$: $v$ wird doppelt so groß, $v^{2}$ also viermal so groß. Geteilt durch das doppelte $r$ bleibt die doppelte Kraft." },
    { typ: "bild", bild: "kreis-formel", unterschrift: "So stark muss die Kraft zur Mitte sein" },
    { typ: "merke", text: "Zentripetalkraft: $F = \\frac{m v^{2}}{r}$. Bei gleichem $v$ braucht die engere Kurve mehr Kraft. Bei gleichem $f$ braucht der größere Radius mehr Kraft." },
  ],
  fragen: [
    {
      frage: "Du fährst mit demselben Tempo in eine Kurve mit halbem Radius. Die nötige Kraft ist …",
      optionen: ["halb so groß", "doppelt so groß", "gleich groß"],
      richtig: 1,
      erklaerung: "Bei festem $v$ steht $r$ unter dem Bruchstrich: Wird es kleiner, wird die Kraft größer.",
    },
    {
      frage: "Du fährst dieselbe Kurve doppelt so schnell. Die nötige Kraft ist …",
      optionen: ["doppelt so groß", "viermal so groß", "achtmal so groß"],
      richtig: 1,
      erklaerung: "In der Formel steht $v$ im Quadrat.",
    },
  ],
};

const E_KURVE: ErklaerLevel = {
  art: "erklaeren",
  id: "kreis-12-kurve",
  titel: "Beschleunigung und Kurve",
  anknuepfung: "Du kennst die Kraft zur Mitte. Wie stark ein Körper dabei beschleunigt wird, entscheidet, ob ein Auto die Kurve schafft.",
  lernziel: "Du berechnest die Beschleunigung zur Mitte und die höchste Kurvengeschwindigkeit.",
  bloecke: [
    { typ: "text", text: "Nach der Grundgleichung der Mechanik gilt $F = m \\cdot a$. Vergleichst du das mit $F = \\frac{m v^{2}}{r}$, kürzt sich die Masse." },
    { typ: "formel", tex: "a = \\frac{v^{2}}{r} = 4 \\pi^{2} r f^{2}", text: "$a$ ist die **Zentripetalbeschleunigung** in $\\mathsf{\\frac{m}{s^{2}}}$. Sie zeigt zur Mitte und hängt nicht von der Masse ab." },
    { typ: "text", text: "In der Kurve liefert die Haftreibung zwischen Reifen und Straße die Kraft. Sie hat eine Grenze: Trocken reicht sie etwa für $a = 8\\,\\mathsf{\\frac{m}{s^{2}}}$, bei Nässe für weniger." },
    { typ: "formel", tex: "v_{\\mathsf{max}} = \\sqrt{a_{\\mathsf{max}} \\cdot r}", text: "Aus $\\frac{v^{2}}{r} = a_{\\mathsf{max}}$ umgestellt. Schneller geht es nicht: Die Reibung reicht dann nicht mehr für diese enge Kurve. Das Auto rutscht auf einem weiteren Bogen nach außen aus der Kurve." },
    { typ: "merke", text: "Die Zentripetalbeschleunigung ist $a = \\frac{v^{2}}{r}$ und zeigt zur Mitte. Ist die größte mögliche Beschleunigung $a_{\\mathsf{max}}$ bekannt, dann ist die höchste Kurvengeschwindigkeit $v_{\\mathsf{max}} = \\sqrt{a_{\\mathsf{max}} \\cdot r}$, für jede Masse. Bei einem Viertel der Haftung geht es nur halb so schnell." },
  ],
  fragen: [
    {
      frage: "Ein Sitz läuft mit $v = 4\\,\\mathsf{\\frac{m}{s}}$ auf einem Kreis mit $r = 4\\,\\mathsf{m}$. Wie groß ist seine Beschleunigung zur Mitte?",
      optionen: ["$1\\,\\mathsf{\\frac{m}{s^{2}}}$", "$4\\,\\mathsf{\\frac{m}{s^{2}}}$", "$16\\,\\mathsf{\\frac{m}{s^{2}}}$"],
      richtig: 1,
      erklaerung: "Zuerst wird $v$ quadriert, dann durch $r$ geteilt.",
    },
    {
      frage: "Trockene Straße, $a_{\\mathsf{max}} = 8\\,\\mathsf{\\frac{m}{s^{2}}}$, Kurve mit $r = 50\\,\\mathsf{m}$. Wie schnell darf das Auto höchstens sein?",
      optionen: ["$6{,}3\\,\\mathsf{\\frac{m}{s}}$", "$20\\,\\mathsf{\\frac{m}{s}}$", "$400\\,\\mathsf{\\frac{m}{s}}$"],
      richtig: 1,
      erklaerung: "Rechne $a_{\\mathsf{max}} \\cdot r$ und ziehe daraus die Wurzel.",
    },
  ],
};

const E_KARUSSELL: ErklaerLevel = {
  art: "erklaeren",
  id: "kreis-13-karussell",
  titel: "Zurück zum Karussell",
  anknuepfung: "Am Anfang stand das Karussell. Dort zieht die Kette aber schräg und gar nicht waagerecht zur Mitte.",
  lernziel: "Du erklärst, wie beim Kettenkarussell die Kraft zur Mitte entsteht.",
  bloecke: [
    { typ: "text", text: "Auf den Sitz wirken zwei Kräfte. Die **Gewichtskraft** zieht nach unten. Die Kette zieht schräg nach oben und nach innen." },
    { typ: "bild", bild: "kreis-karussell", unterschrift: "Zwei Kräfte ergeben zusammen die Kraft zur Mitte" },
    { typ: "text", text: "Nach oben hält die Kette dem Gewicht die Waage. Übrig bleibt eine Kraft, die waagerecht zur Mitte zeigt. Sie ist die Zentripetalkraft." },
    { typ: "merke", text: "Beim Kettenkarussell ergeben Kettenkraft und Gewichtskraft zusammen die Zentripetalkraft. Je schneller der Sitz läuft, desto schräger steht die Kette." },
  ],
  fragen: [
    {
      frage: "Das Karussell dreht schneller, und die Kette stellt sich schräger. Warum?",
      optionen: ["Zur Mitte ist mehr Kraft nötig, das Gewicht bleibt gleich.", "Eine Fliehkraft drückt den Sitz stärker nach außen und oben.", "Die Gewichtskraft wird kleiner, je schneller der Sitz läuft."],
      richtig: 0,
      erklaerung: "Am Sitz ziehen nur Kette und Erde. Das Gewicht hängt nicht vom Tempo ab.",
    },
  ],
};

const L = (id: string) => KREIS_LEVEL.find((l) => l.id === id)!;

export const KURS: KursDef = {
  beschreibung: "Zentralkraftgerät mit Kraftsensor und Lichtschranke: Kreisbewegung beschreiben, die Kraft zur Mitte messen.",
  leitfrage: "Was hält ein Karussell auf der Kreisbahn?",
  antwort: "Eine Kraft, die ständig zur Mitte zeigt, die Zentripetalkraft $F = \\frac{m v^{2}}{r}$ mit der Beschleunigung $a = \\frac{v^{2}}{r}$. Am Karussell entsteht sie aus Kettenkraft und Gewichtskraft zusammen, in der Kurve liefert sie die Haftreibung. Ohne sie läuft der Körper geradeaus weiter. Von außen betrachtet zieht ihn keine Fliehkraft nach außen; im Karussell spürst du, dass dein Körper geradeaus weiter will.",
  kapitel: [
    {
      id: "kreis-beschreiben",
      titel: "Immer im Kreis",
      lernziel: "Du beschreibst eine Kreisbewegung mit Umlaufdauer, Frequenz und Bahngeschwindigkeit.",
      frage: "Wie beschreibt man eine Drehung?",
      fazit: "Mit $T$, $f = \\frac{1}{T}$ und $v = \\frac{2 \\pi r}{T}$. Offen ist, was den Körper auf dem Kreis hält.",
      level: [L("kreis-1-umlauf"), E_GROESSEN, L("kreis-3-bahntempo")],
    },
    {
      id: "kreis-richtung",
      titel: "Was passiert ohne Halt?",
      lernziel: "Du gibst die Richtung von Geschwindigkeit und Zentripetalkraft an.",
      frage: "Wohin will der Körper, und wohin muss die Kraft zeigen?",
      fazit: "Von allein läuft er geradeaus, tangential. Die Kraft zeigt zur Mitte. Offen ist, wie groß sie sein muss.",
      level: [L("kreis-4-faden"), E_RICHTUNG],
    },
    {
      id: "kreis-kraft",
      titel: "Wie stark muss die Kraft sein?",
      lernziel: "Du untersuchst F in Abhängigkeit von Masse, Radius und Drehfrequenz und nutzt F = m·v²/r und a = v²/r.",
      frage: "Wovon hängt die Kraft zur Mitte ab?",
      fazit: "Von Masse, Radius und Drehfrequenz: $F = \\frac{m v^{2}}{r}$, die Beschleunigung ist $a = \\frac{v^{2}}{r}$. Damit sagst du Kräfte voraus, bestimmst Massen und erklärst Kurve und Karussell.",
      level: [L("kreis-6-masse"), L("kreis-7-radius"), L("kreis-8-frequenz"), E_FORMEL, L("kreis-10-einstellen"), E_KURVE, L("kreis-11-unbekannt"), E_KARUSSELL],
    },
  ],
};
