// Kurs „Thomson prüfen“ am Schwingkreis (Plan, Abschnitt S4): vier Kapitel, elf Level.
//   1 Schwingen und Thomson (gA): Schwingung auslösen und T ablesen, Vorhersage bei vierfacher Kapazität, Periodendauer einstellen
//   2 Energie und Federpendel (gA): Vorhersage Energie, Vorhersage Eisenkern mit der Analogie zum Federpendel
//   3 Thomson prüfen (eA): T am Oszilloskop ablesen üben, Kontrollreihe T(C) (Spule fest, Widerstand 0), Induktivität aus T² gegen C (Wächter: Spule gleich)
//   4 Dämpfung, Fehlersuche, Resonanz (eA): aperiodischer Grenzfall, Fehlersuche Widerstand (alle Regler frei), Resonanz und Phase
// Messen heißt hier ablesen: In den Leveln mit Zustand `ablesen` (1 mit Maxima-Linien, 2 ohne) zählt das Kind am Standbild des Oszilloskops die Kästchen, rechnet mit der Zeitbasis und trägt T ein.
// Freiheit: schwing-3 (C, n, Kern), schwing-5 (n, Kern, R), schwing-7 (n, Kern, R, Kontrolle wird geprüft) und schwing-9 (nichts gesperrt, eindeutig über den Plan im Ziel).
// Jedes Level hat Lernziel, drei Tipps (vom Allgemeinen zum Konkreten, der dritte zeigt den Rechenweg und nie den Zahlwert), Verständnisfrage und eine Musterlösung,
// die der Selbsttest gegen das Ziel prüft. Ziel-Beschreibungen ohne $…$: sie erscheinen auch in der Rückmeldung als reiner Text.
import type { KursDef, KursLevel } from "../kern/kurs";
import { induktivitaet } from "./physik";

/** Induktivität der Spule mit 1000 Windungen und Eisenkern (Soll des Ergebnislevels) */
export const SCHWING_L_KERN = induktivitaet(1000, true);
/** Induktivität der Spule mit 1000 Windungen ohne Kern (Plan der Fehlersuche) */
const SCHWING_L_OHNE_KERN = induktivitaet(1000, false);

/** Grundaufbau: 1000 Windungen ohne Kern, kein Widerstand, 6 V, 2 µF, freie Schwingung */
const BASIS = { n: 1000, kern: false, R: 0, U0: 6, schwingen: true, betrieb: 0, C: 2e-6, zeitbasis: 2e-4, dehnung: 1000, einzel: false };

const L_PERIODE: KursLevel = {
  id: "schwing-3-periode",
  titel: "Die Periodendauer auf 1,0 ms bringen",
  sim: "schwingkreis",
  lernziel: "Du stellst die Periodendauer mit der Thomsonschen Gleichung gezielt ein (gA).",
  aufgabe: "Der Kreis schwingt schon. Stelle den Aufbau so ein, dass eine Schwingung genau $1{,}0\\,\\mathsf{ms}$ dauert. Der Kondensator, die Windungszahl der Spule und der Eisenkern sind frei, es gibt mehrere Wege. Prüfe es am Oszilloskop: Zähle die Kästchen für eine Periode.",
  setup: { start: { ...BASIS }, gesperrt: ["R", "U0", "schwingen", "betrieb"], schema: false, werkzeuge: ["oszilloskop", "spulendaten"] },
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "schwingt", ist: true, beschreibung: "Der Kreis schwingt" },
      { groesse: "T", wert: 1e-3, tol: 5e-5, beschreibung: "Die Periodendauer ist 1,0 ms (auf 0,05 ms genau)" },
    ],
  },
  tipps: [
    "Die Periodendauer hängt von der Spule und vom Kondensator ab. Welche Regler ändern die Spule, welcher den Kondensator? Probiere aus, was jeder mit der Periodendauer macht.",
    "Mehr Kapazität und mehr Induktivität machen die Schwingung langsamer. Am Start dauert eine Schwingung weniger als $1{,}0\\,\\mathsf{ms}$. Du brauchst also mehr $C$ oder mehr $L$.",
    "Die Thomsonsche Gleichung sagt $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$. Umgestellt gilt $C = \\frac{T^{2}}{4\\pi^{2} \\cdot L}$. Setze $T = 1{,}0\\,\\mathsf{ms}$ und die Induktivität $L$ der Spule ein, die du gewählt hast. Du findest sie in den Gerätedaten.",
  ],
  fragen: {
    vorher: "Mit welchen Reglern kannst du die Periodendauer vergrößern? Welche Größe des Kreises ändert jeder von ihnen?",
    nachher: "Vergleiche deinen Weg mit dem eines anderen Kindes. Welcher Weg ändert $L$, welcher $C$? Was haben alle Wege gemeinsam?",
  },
  verstaendnis: {
    frage: "Du schiebst den Eisenkern in die Spule, dadurch wird $L$ achtmal so groß. Die Periodendauer soll aber gleich bleiben. Wie änderst du $C$?",
    optionen: [
      "Auf ein Achtel verkleinern, denn unter der Wurzel zählt nur das Produkt $L \\cdot C$.",
      "Auf etwa ein Drittel verkleinern, denn $T$ wächst nur mit $\\sqrt{8}$.",
      "Gar nicht ändern, denn der Kondensator hat mit der Spule nichts zu tun.",
    ],
    richtig: 0,
    erklaerung: "Gleiches $T$ heißt: Das Produkt $L \\cdot C$ bleibt gleich. Wird $L$ achtmal so groß, muss $C$ auf ein Achtel sinken. Die Wurzel gehört zum ganzen Produkt, sie ändert nicht den Faktor für $C$ allein. Dass Spule und Kondensator getrennte Bauteile sind, heißt nicht, dass $T$ nur von einem abhängt.",
  },
  kriterien: "Mehrere Wege sind richtig. Musterlösung $C = 3{,}4\\,\\mathsf{\\mu F}$ bei 1000 Windungen ohne Kern. Auch möglich: 500 Windungen mit Eisenkern und $C = 1{,}7\\,\\mathsf{\\mu F}$. Das Ziel prüft nur $T$.",
  musterloesung: { zustand: { C: 3.4e-6 } },
};

const L_INDUKTIVITAET: KursLevel = {
  id: "schwing-5-induktivitaet",
  titel: "Die Induktivität der Spule mit Eisenkern bestimmen",
  sim: "schwingkreis",
  lernziel: "Du bestimmst die Induktivität einer Spule mit Eisenkern aus der Steigung der Geraden $T^{2}$ gegen $C$ und prüfst damit die Thomsonsche Gleichung (eA).",
  aufgabe: "In der Spule mit 1000 Windungen steckt jetzt ein Eisenkern. Der Aufdruck gilt nur ohne Kern. Miss die Periodendauer bei mindestens fünf Kapazitäten. Übernimm jede Einstellung in die Tabelle, lies die Periodendauer $T$ am Standbild des Oszilloskops ab und trage $T$ in ms ein. Trage dann $T^{2}$ gegen $C$ auf und bestimme die Induktivität $L$ dieser Spule mit Kern. Spule, Kern und Widerstand lassen sich verstellen.",
  setup: { start: { ...BASIS, kern: true, C: 1e-6, zeitbasis: 5e-4, ablesen: 2 }, gesperrt: ["U0", "schwingen", "betrieb", "ablesen"], schema: false, werkzeuge: ["oszilloskop", "tabelle", "auswertung"] },
  ziel: { typ: "ergebnis", groesse: "L", wert: SCHWING_L_KERN, relTol: 0.05, einheit: "H", anzeige: { einheit: "mH", faktor: 1000 }, auswertung: "T2-C" },
  tipps: [
    "Die Gerade gehört zu einer einzigen Spule. Welche Größen müssen bei allen Messungen gleich bleiben, damit die Punkte zusammenpassen? Lies nach jeder Änderung die Periodendauer am Standbild ab und trage sie in die Tabelle ein. Über mehrere Perioden liest du genauer ab.",
    "Nach Thomson gilt $T^{2} = 4\\pi^{2} \\cdot L \\cdot C$. Trägst du $T^{2}$ gegen $C$ auf, bekommst du eine Ursprungsgerade.",
    "Die Steigung der Geraden ist $4\\pi^{2} \\cdot L$. Löse nach $L$ auf: $L = \\frac{\\text{Steigung}}{4\\pi^{2}}$.",
  ],
  fragen: {
    vorher: "Was erwartest du: Wird die Induktivität mit Eisenkern größer oder kleiner als ohne Kern?",
    nachher: "Vergleiche dein Ergebnis mit dem Aufdruck ohne Kern. Um welchen Faktor hat der Kern die Induktivität vergrößert?",
  },
  verstaendnis: {
    frage: "Du trägst $T^{2}$ gegen $C$ auf und die Messpunkte liegen auf einer Ursprungsgeraden. Was bedeutet das?",
    optionen: [
      "Es gilt $T^{2} \\sim C$, also $T \\sim \\sqrt{C}$. Das bestätigt die Thomsonsche Gleichung.",
      "Weil die Punkte auf einer Ursprungsgeraden liegen, ist $T$ proportional zu $C$.",
      "Die Messung ist fehlerhaft, denn $T$ müsste gleichmäßig mit $C$ wachsen.",
    ],
    richtig: 0,
    erklaerung: "Aus $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$ folgt $T^{2} = 4\\pi^{2} \\cdot L \\cdot C$. Die Ursprungsgerade zeigt, dass $T^{2}$ proportional zu $C$ ist, nicht $T$ selbst. Aufgetragen ist $T^{2}$, deshalb sagt die Gerade etwas über $T^{2}$. Dass $T$ gegen $C$ keine Gerade ist, ist kein Messfehler, sondern die Wurzel.",
  },
  kriterien: "Ergebnis innerhalb von 5 % von $L = 60\\,\\mathsf{mH}$ (1000 Windungen mit Kern). $T$ wird am Standbild abgelesen (Toleranz ein Zehntel Kästchen, höchstens 2 % von $T$: dafür liest man über mehrere Perioden ab und teilt; im schlechtesten Fall bleibt $L$ innerhalb von etwa 4 %). Spule, Kern und Widerstand sind frei: Die Auswertung meldet, wenn sich Windungszahl oder Kern zwischen den Messungen ändern, und die Messung verweigert zu großen Widerstand. Im Modell vergrößert der Kern $L$ um den Faktor 8 (Modellannahme, kein Messwert eines echten Eisenkerns).",
  musterloesung: { messreihe: [5e-7, 1e-6, 2e-6, 3e-6, 4e-6, 5e-6].map((C) => ({ C })) },
};

const L_AUSLOESEN: KursLevel = {
  id: "schwing-1-ausloesen",
  titel: "Die Schwingung auslösen und ablesen",
  sim: "schwingkreis",
  lernziel: "Du erkennst, dass ein geladener Kondensator über eine Spule hin und her schwingt, und liest die Periodendauer am Oszilloskop ab (gA).",
  aufgabe: "Das Netzgerät lädt den Kondensator auf, solange der Umschalter auf „Laden“ steht. Stelle die Spannung des Netzgeräts auf $9{,}0\\,\\mathsf{V}$, lade den Kondensator und lege dann den Umschalter auf „Schwingen“. Stelle die Zeitbasis des Oszilloskops so ein, dass du etwa zwei bis drei Schwingungen siehst. Lies dann die Periodendauer $T$ ab.",
  setup: { start: { ...BASIS, schwingen: false, zeitbasis: 2e-5 }, gesperrt: ["n", "kern", "R", "C", "betrieb"], schema: false, werkzeuge: ["oszilloskop"] },
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "U0", wert: 9, tol: 0.1, beschreibung: "Das Netzgerät liefert 9 V" },
      { groesse: "schwingt", ist: true, beschreibung: "Der Kreis schwingt" },
      { groesse: "perioden", wert: 2.5, tol: 0.6, beschreibung: "Auf dem Schirm sind etwa zwei bis drei Schwingungen zu sehen" },
    ],
  },
  tipps: [
    "Erst wenn der Umschalter auf „Schwingen“ steht, kann sich etwas bewegen. Die Höhe der Kurve zeigt dir, auf welche Spannung der Kondensator geladen war.",
    "Die Zeitbasis sagt, wie lange ein Kästchen auf dem Schirm dauert. Zehn Kästchen liegen nebeneinander. Wähle die Zeitbasis so, dass die Kurve zwei- bis dreimal hin und her geht.",
    "Die Dauer des ganzen Schirms ist die Zeitbasis mal zehn. Die Zahl der Schwingungen auf dem Schirm ist diese Dauer geteilt durch $T$.",
  ],
  fragen: { vorher: "Wie schnell schwingt der Kreis wohl: einmal pro Sekunde oder tausendmal pro Sekunde?" },
  verstaendnis: {
    frage: "Das Oszilloskop zeigt $200\\,\\mathsf{\\mu s}$ je Kästchen. Eine Schwingung dauert etwa 3,9 Kästchen. Wie groß ist die Periodendauer $T$?",
    optionen: ["Etwa $0{,}05\\,\\mathsf{ms}$.", "Etwa $0{,}8\\,\\mathsf{ms}$.", "Etwa $3{,}9\\,\\mathsf{ms}$."],
    richtig: 1,
    erklaerung: "$T \\approx 3{,}9 \\cdot 200\\,\\mathsf{\\mu s} \\approx 0{,}8\\,\\mathsf{ms}$. Der Kreis schwingt also etwa $1{,}3$ tausendmal pro Sekunde: $f = \\frac{1}{T} \\approx 1{,}3\\,\\mathsf{kHz}$.",
  },
  kriterien: "Musterlösung: 9 V, Umschalter auf Schwingen, Zeitbasis $200\\,\\mathsf{\\mu s}$ (2,6 Schwingungen auf dem Schirm). Zum Vergleich $T = 2\\pi \\cdot \\sqrt{L \\cdot C} = 0{,}77\\,\\mathsf{ms}$ mit $L = 7{,}5\\,\\mathsf{mH}$ und $C = 2{,}0\\,\\mathsf{\\mu F}$.",
  musterloesung: { zustand: { U0: 9, schwingen: true, zeitbasis: 2e-4 } },
};

const L_VORHERSAGE_C: KursLevel = {
  id: "schwing-2-vorhersage-c",
  titel: "Vorhersage: Vierfache Kapazität",
  sim: "schwingkreis",
  lernziel: "Du sagst voraus, wie die Periodendauer von der Kapazität abhängt, und prüfst es am Versuch (gA).",
  aufgabe: "Der Kreis schwingt mit $C = 2{,}0\\,\\mathsf{\\mu F}$. Du ersetzt den Kondensator durch einen mit vierfacher Kapazität, also $8{,}0\\,\\mathsf{\\mu F}$. Entscheide zuerst, was mit der Periodendauer $T$ geschieht. Probiere es dann aus und begründe.",
  setup: { start: { ...BASIS, zeitbasis: 5e-4 }, gesperrt: ["n", "kern", "R", "U0", "schwingen", "betrieb"], schema: false, werkzeuge: ["oszilloskop"] },
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert mit $T$, wenn du $C$ vervierfachst?",
      optionen: ["$T$ wird viermal so groß.", "$T$ wird doppelt so groß.", "$T$ bleibt gleich."],
      richtig: 1,
    },
    versuch: [{ groesse: "C", wert: 8e-6, tol: 5e-8, beschreibung: "Du hast die Kapazität auf 8,0 µF gestellt" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Der Kondensator fasst viermal so viel Ladung. Deshalb dauert alles viermal so lang.",
        "Die Periodendauer wächst mit der Wurzel aus der Kapazität. Aus $\\sqrt{4} = 2$ folgt: doppelt so lang.",
        "Die Periodendauer hängt nur von der Spule ab, nicht vom Kondensator.",
      ],
      richtig: 1,
      erklaerung: "Nach $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$ steht $C$ unter der Wurzel. Vervierfachst du $C$, wird $T$ nur $\\sqrt{4} = 2$ mal so groß.",
    },
  },
  tipps: [
    "Vergleiche den Schirm vor und nach der Änderung. Zähle, wie viele Kästchen eine Schwingung dauert.",
    "Mit mehr Kapazität dauert das Laden und Entladen länger. Die Frage ist, wie stark $T$ dabei wächst: im gleichen Verhältnis oder schwächer?",
    "In der Thomsonschen Gleichung $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$ steht $C$ unter der Wurzel. Setze für $C$ das Vierfache ein und vergleiche $T_{\\mathrm{neu}}$ mit $T_{\\mathrm{alt}}$.",
  ],
  verstaendnis: {
    frage: "Du willst die Periodendauer halbieren. Was änderst du?",
    optionen: ["Die Kapazität auf die Hälfte.", "Die Kapazität auf ein Viertel.", "Die Kapazität verdoppeln."],
    richtig: 1,
    erklaerung: "Halbes $T$ heißt: Die Wurzel aus $C$ halbiert sich. Dafür muss $C$ auf ein Viertel sinken.",
  },
  kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung. Typische Fehlvorstellung: $T \\sim C$. Richtig ist $T \\sim \\sqrt{C}$.",
  musterloesung: { zustand: { C: 8e-6 }, vorhersage: { wahl: 1, begruendung: 1 } },
};

const L_ENERGIE: KursLevel = {
  id: "schwing-4-energie",
  titel: "Vorhersage: Wo steckt die Energie?",
  sim: "schwingkreis",
  lernziel: "Du erkennst, dass die Energie im Schwingkreis zwischen dem elektrischen Feld des Kondensators und dem Magnetfeld der Spule pendelt (gA).",
  aufgabe: "Der Kondensator ist voll geladen, der Umschalter steht noch auf „Laden“. Du legst ihn auf „Schwingen“. Nach einer Viertelperiode ist die Spannung am Kondensator null. Entscheide zuerst, wo die Energie jetzt steckt. Probiere es dann aus und schau dir die Energiebalken an.",
  setup: { start: { ...BASIS, schwingen: false }, gesperrt: ["n", "kern", "R", "U0", "C", "betrieb"], schema: false, werkzeuge: ["oszilloskop"] },
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wo steckt die Energie, wenn die Spannung am Kondensator null ist?",
      optionen: ["Im Kondensator, er hält sie weiter fest.", "In der Spule, im Magnetfeld des Stroms.", "Sie ist in Wärme umgewandelt."],
      richtig: 1,
    },
    versuch: [{ groesse: "schwingt", ist: true, beschreibung: "Du hast den Umschalter auf Schwingen gelegt" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Die Energie bleibt im Kondensator, weil nur die Ladung in die Spule fließt und die Energie nicht mitnimmt.",
        "Die Spule erzeugt Energie, sobald Strom fließt, und gleicht so aus, was dem Kondensator fehlt.",
        "Ohne Widerstand geht keine Energie verloren. Ist der Kondensator leer, ist der Strom am größten und die Energie steckt in der Spule.",
      ],
      richtig: 2,
      erklaerung: "Die Summe $\\frac{1}{2} \\cdot C \\cdot U^{2} + \\frac{1}{2} \\cdot L \\cdot I^{2}$ bleibt ohne Widerstand gleich. Ist $U = 0$, steckt die ganze Energie im zweiten Anteil.",
    },
  },
  tipps: [
    "Schau auf die Energiebalken, während die Kurven laufen. Welcher Balken ist hoch, wenn die Spannung null ist?",
    "Ohne Widerstand geht keine Energie verloren. Sie wechselt nur zwischen dem elektrischen Feld des Kondensators und dem Magnetfeld der Spule.",
    "Die Energie im Kondensator ist $\\frac{1}{2} \\cdot C \\cdot U^{2}$, die in der Spule $\\frac{1}{2} \\cdot L \\cdot I^{2}$. Ist $U$ null, muss die ganze Summe im zweiten Anteil stecken.",
  ],
  verstaendnis: {
    frage: "Du fügst einen Widerstand in den Kreis ein. Was geschieht mit der Schwingungsenergie?",
    optionen: [
      "Sie nimmt mit jeder Schwingung ab, denn der Widerstand wandelt sie in Wärme um.",
      "Sie bleibt gleich groß, denn Energie geht nie verloren. Nur die Periodendauer ändert sich.",
      "Sie nimmt nur ab, wenn der Widerstand sehr groß ist. Bei kleinem Widerstand bleibt sie gleich.",
    ],
    richtig: 0,
    erklaerung: "Am Widerstand wird Schwingungsenergie in Wärme umgewandelt. Die Schwingung klingt ab, die Amplitude sinkt. Die Energie geht dabei nicht verloren oder wird vernichtet, sie steckt als Wärme in der Umgebung. Nur die Schwingungsenergie nimmt ab.",
  },
  kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung. Anknüpfung an das Energiekonten-Bild aus Klasse 7: Die Energie wechselt die Form, die Summe bleibt.",
  musterloesung: { zustand: { schwingen: true }, vorhersage: { wahl: 1, begruendung: 2 } },
};

const L_ANALOGIE: KursLevel = {
  id: "schwing-6-analogie",
  titel: "Vorhersage: Eisenkern und Federpendel",
  sim: "schwingkreis",
  lernziel: "Du überträgst das Federpendel auf den Schwingkreis und ordnest Auslenkung, Geschwindigkeit, Masse und Federhärte den Größen des Kreises zu (gA).",
  aufgabe: "Ein Schwingkreis verhält sich wie ein Federpendel. Die Spannung $U_{C}$ entspricht der Auslenkung, der Strom $I$ der Geschwindigkeit, die Induktivität $L$ der trägen Masse und $\\frac{1}{C}$ der Federhärte. Beim Federpendel macht eine größere Masse die Schwingung langsamer. Du schiebst den Eisenkern in die Spule, das macht $L$ in diesem Modell achtmal so groß. Entscheide zuerst, was mit $T$ geschieht. Probiere es dann aus und begründe.",
  setup: { start: { ...BASIS, zeitbasis: 5e-4 }, gesperrt: ["n", "R", "U0", "C", "schwingen", "betrieb"], schema: false, werkzeuge: ["oszilloskop", "spulendaten"] },
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert mit $T$, wenn $L$ achtmal so groß wird?",
      optionen: ["$T$ wird etwa 8-mal so groß.", "$T$ wird etwa 3-mal so groß.", "$T$ wird etwa 4-mal so groß.", "$T$ wird etwa 2-mal so groß."],
      richtig: 1,
    },
    versuch: [{ groesse: "L", wert: SCHWING_L_KERN, tol: 1e-4, beschreibung: "Der Eisenkern steckt in der Spule" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Der Eisenkern vergrößert die Kapazität des Kondensators. Mit mehr Kapazität dauert die Schwingung länger.",
        "Wie bei der Masse des Federpendels bremst ein größeres $L$ die Schwingung. Weil $L$ achtmal so groß ist, wird auch $T$ achtmal so groß.",
        "Wie bei der Masse des Federpendels macht ein größeres $L$ die Schwingung träger. Weil $L$ unter der Wurzel steht, wächst $T$ nur mit $\\sqrt{8}$.",
      ],
      richtig: 2,
      erklaerung: "Aus $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$ folgt: Das Achtfache von $L$ gibt $T$ mal $\\sqrt{8} \\approx 2{,}8$, also etwa das Dreifache. Beim Federpendel gilt dasselbe für die Masse. Der Kern ändert die Spule, nicht den Kondensator. Und $T$ wächst nicht im gleichen Verhältnis wie $L$, weil $L$ unter der Wurzel steht.",
    },
  },
  tipps: [
    "Beim Federpendel gilt: größere Masse, längere Periodendauer. Welche Größe des Kreises spielt die Rolle der Masse?",
    "Die Spule widersetzt sich einer Änderung des Stroms, so wie sich eine Masse einer Änderung der Geschwindigkeit widersetzt. Mehr $L$ bedeutet ein trägeres Hin und Her.",
    "Beim Federpendel gilt $T = 2\\pi \\cdot \\sqrt{\\frac{m}{D}}$, im Kreis $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$. Setze für $L$ das Achtfache ein und vergleiche $T_{\\mathrm{neu}}$ mit $T_{\\mathrm{alt}}$.",
  ],
  verstaendnis: {
    frage: "Beim Federpendel ist die Geschwindigkeit am größten, wenn der Klotz durch die Ruhelage schwingt. Wann ist im Schwingkreis der Strom $I$ am größten?",
    optionen: ["Wenn die Spannung $U_{C}$ gerade null ist.", "Wenn die Spannung $U_{C}$ am größten ist.", "Der Strom ist immer gleich groß."],
    richtig: 0,
    erklaerung: "Die Spannung entspricht der Auslenkung. Durch die Ruhelage (Auslenkung null) ist die Geschwindigkeit am größten, im Kreis fließt dann der größte Strom.",
  },
  kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung. Zuordnung: $U_{C}$ zu $x$, $I$ zu $v$, $L$ zu $m$, $\\frac{1}{C}$ zu $D$, $R$ zu Reibung. Der Faktor 8 des Kerns ist eine Modellannahme.",
  musterloesung: { zustand: { kern: true }, vorhersage: { wahl: 1, begruendung: 2 } },
};

const L_MESSREIHE: KursLevel = {
  id: "schwing-7-messreihe",
  titel: "Eine Messreihe T(C) aufnehmen",
  sim: "schwingkreis",
  lernziel: "Du prüfst, wie die Periodendauer von der Kapazität abhängt, und hältst dafür alle anderen Größen fest, die $T$ ändern könnten (eA).",
  aufgabe: "Prüfe, wie die Periodendauer $T$ von der Kapazität $C$ abhängt. Miss $T$ bei mindestens sechs verschiedenen Kapazitäten zwischen $0{,}5\\,\\mathsf{\\mu F}$ und $10\\,\\mathsf{\\mu F}$. Übernimm jede Einstellung in die Tabelle, lies $T$ am Standbild des Oszilloskops ab und trage $T$ in ms ein. Spule, Kern und Widerstand lassen sich verstellen, der Widerstand steht zu Beginn auf $20\,\mathsf{\Omega}$. Die Thomsonsche Gleichung gilt für einen Schwingkreis ohne Dämpfung, also ohne Widerstand. Überlege vor der ersten Messung, was du festhalten musst, damit die Reihe etwas über $C$ aussagt. Passe die Zeitbasis an, damit du mehrere Perioden gut ablesen kannst.",
  setup: { start: { ...BASIS, R: 20, zeitbasis: 5e-4, ablesen: 2 }, gesperrt: ["U0", "schwingen", "betrieb", "ablesen"], schema: false, werkzeuge: ["oszilloskop", "tabelle"] },
  ziel: {
    typ: "kontrollreihe",
    spalte: "C",
    von: 5e-7,
    bis: 1.05e-5,
    n: 6,
    beschreibung: "Mindestens sechs verschiedene Kapazitäten zwischen 0,5 µF und 10 µF, alle mit derselben Spule und im richtigen Aufbau",
    konstant: [],
    konstantEinstellung: ["n", "kern"],
    gueltigBei: { R: 0 },
  },
  tipps: [
    "Welche Größen außer $C$ können die Periodendauer noch ändern? Überlege, welche du festhalten willst, damit die Punkte zusammenpassen.",
    "Lies die Meldungen bei der Tabelle genau. Sie sagen dir, wenn eine Messung nicht möglich ist oder nicht in die Reihe passt.",
    "Drücke nach jeder Änderung auf „Messwert übernehmen“, lies $T$ am Standbild ab und trage es ein. Zähle über mehrere Perioden und teile durch ihre Zahl. Verteile die Kapazitäten über den ganzen Bereich, zum Beispiel $0{,}5$, $1$, $2$, $4$, $6$ und $10\\,\\mathsf{\\mu F}$.",
  ],
  fragen: {
    vorher: "Was musst du festhalten, damit die Reihe etwas über den Einfluss von $C$ sagt? Wird $T$ gegen $C$ eine Gerade durch den Ursprung?",
    nachher: "Wie könntest du aus deiner Tabelle eine Gerade machen? Überlege, welche Größe du statt $T$ auftragen könntest.",
  },
  verstaendnis: {
    frage: "Du misst $T$ bei $C = 2\\,\\mathsf{\\mu F}$ mit 1000 Windungen und bei $C = 4\\,\\mathsf{\\mu F}$ mit 500 Windungen. Beide Werte stehen in einer Reihe. Was folgt daraus?",
    optionen: [
      "Die Punkte gehören zu zwei Spulen. Du weißt nicht, ob $C$ oder $L$ die Änderung von $T$ verursacht hat.",
      "Die Reihe wird aussagekräftiger, denn mit mehr verschiedenen Einstellungen hast du mehr Information.",
      "Es ändert sich nichts, denn die Periodendauer hängt nur von $C$ ab und nicht von der Spule.",
    ],
    richtig: 0,
    erklaerung: "$T$ hängt von $L$ und von $C$ ab. Ändern sich beide, kannst du die Wirkung nicht trennen. Eine Reihe sagt nur dann etwas über $C$, wenn alles andere gleich bleibt, auch die Spule. Mehr verschiedene Einstellungen ergeben hier nicht mehr Information, sondern vermischen die Einflüsse.",
  },
  kriterien: "Kontrollreihe: Die Reihe zählt nur mit gleicher Windungszahl und gleichem Kern in allen Zeilen und mit Widerstand 0 Ω (Start 20 Ω, die Thomsonsche Gleichung gilt ohne Dämpfung). Gezählt wird erst, wenn $T$ abgelesen und eingetragen ist (Toleranz ein Zehntel Kästchen, höchstens 2 % von $T$). Die Meldung nennt die gewechselte Größe, nicht den Sollwert. Musterlösung: 1000 Windungen ohne Kern, $R = 0\\,\\mathsf{\\Omega}$, sechs Kapazitäten von $0{,}5$ bis $10\\,\\mathsf{\\mu F}$.",
  musterloesung: { messreihe: [5e-7, 1e-6, 2e-6, 4e-6, 6e-6, 1e-5].map((C) => ({ C, R: 0 })) },
};

const L_ABLESEN: KursLevel = {
  id: "schwing-11-oszilloskop-ablesen",
  titel: "Am Oszilloskop ablesen: Periodendauer aus den Kästchen",
  sim: "schwingkreis",
  lernziel: "Du liest die Periodendauer am Standbild eines Oszilloskops ab: Du zählst die Kästchen zwischen zwei Maxima und rechnest mit der Zeit pro Kästchen (gA).",
  aufgabe: "Das Oszilloskop zeigt ein Standbild der Schwingung. Stelle nacheinander drei verschiedene Kapazitäten zwischen $0{,}5\\,\\mathsf{\\mu F}$ und $5\\,\\mathsf{\\mu F}$ ein. Übernimm jede Einstellung in die Tabelle. Zähle am Standbild die Kästchen von einem Maximum der blauen Kurve bis zum nächsten und rechne mit der Zeit pro Kästchen. Trage $T$ in ms ein. Die weißen Linien zeigen die Maxima.",
  setup: { start: { ...BASIS, C: 1e-6, zeitbasis: 2e-4, ablesen: 1 }, gesperrt: ["n", "kern", "R", "U0", "schwingen", "betrieb", "zeitbasis", "ablesen"], schema: false, werkzeuge: ["oszilloskop", "tabelle"] },
  ziel: { typ: "messreihe", spalte: "T", von: 3e-4, bis: 1.4e-3, n: 3, beschreibung: "Drei abgelesene Periodendauern bei drei verschiedenen Kapazitäten" },
  tipps: [
    "Eine Periode reicht von einem Maximum der blauen Kurve bis zum nächsten. Zähle die Kästchen dazwischen. Die kleinen Striche auf der mittleren Linie sind $0{,}2$ Kästchen.",
    "Die Zeit pro Kästchen steht unter dem Schirm. Sie gilt für ein ganzes Kästchen, auch für Bruchteile eines Kästchens gilt der entsprechende Anteil.",
    "Rechne $T = \\text{Zahl der Kästchen} \\cdot \\text{Zeit pro Kästchen}$ und trage $T$ in ms ein, mit Komma als Dezimalzeichen.",
  ],
  fragen: { vorher: "Das Oszilloskop zeigt Kästchen, keine Sekunden. Was musst du noch wissen, um aus den Kästchen eine Zeit zu machen?" },
  verstaendnis: {
    frage: "Zwei benachbarte Maxima liegen $3{,}5$ Kästchen auseinander, die Zeit pro Kästchen ist $0{,}2\\,\\mathsf{ms}$. Wie groß ist die Periodendauer?",
    optionen: ["$0{,}7\\,\\mathsf{ms}$", "$3{,}5\\,\\mathsf{ms}$", "$17{,}5\\,\\mathsf{ms}$"],
    richtig: 0,
    erklaerung: "Die Periodendauer ist die Zeit von einem Maximum bis zum nächsten: $T = 3{,}5 \\cdot 0{,}2\\,\\mathsf{ms} = 0{,}7\\,\\mathsf{ms}$. Die Zahl der Kästchen allein ist noch keine Zeit, erst die Zeit pro Kästchen macht daraus eine Zeit.",
  },
  kriterien: "Einstieg in das Messen am Oszilloskop: $T$ kommt nicht mehr automatisch in die Tabelle, das Kind liest am Standbild ab. Die Zeitbasis ist fest ($0{,}2\\,\\mathsf{ms}$ pro Kästchen), weiße Linien markieren die Maxima, die Toleranz sind drei Zehntel Kästchen. Gezählt werden drei abgelesene Periodendauern zwischen $0{,}3\\,\\mathsf{ms}$ und $1{,}4\\,\\mathsf{ms}$. Spule und Widerstand sind fest, nur $C$ ändert sich.",
  musterloesung: { messreihe: [5e-7, 1e-6, 2e-6].map((C) => ({ C })) },
};

const L_DAEMPFUNG: KursLevel = {
  id: "schwing-8-daempfung",
  titel: "Den aperiodischen Grenzfall finden",
  sim: "schwingkreis",
  lernziel: "Du erkennst, dass ein Widerstand die Schwingung dämpft und der Kreis ab dem Grenzwiderstand $R = 2 \\cdot \\sqrt{\\frac{L}{C}}$ nicht mehr schwingt (eA).",
  aufgabe: "Mit Widerstand schwingt der Kreis gedämpft: Die Amplitude sinkt von Schwingung zu Schwingung. Erhöhe den Widerstand, bis der Kreis gar nicht mehr schwingt und die Spannung am Kondensator ohne Hin und Her auf null sinkt. Der Widerstand soll dabei nur wenig größer sein als nötig.",
  setup: { start: { ...BASIS, R: 20, zeitbasis: 5e-4 }, gesperrt: ["n", "kern", "C", "U0", "schwingen", "betrieb"], schema: false, werkzeuge: ["oszilloskop", "spulendaten"] },
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "aperiodisch", ist: true, beschreibung: "Der Kreis schwingt nicht mehr" },
      { groesse: "R", wert: 133, tol: 10, beschreibung: "Der Widerstand ist nur wenig größer als nötig (höchstens etwa 20 Ω darüber)" },
    ],
  },
  tipps: [
    "Beobachte die Kurve, während du den Widerstand erhöhst. Die Amplitude sinkt immer schneller. Ab einem bestimmten Widerstand schwingt der Kreis nicht mehr.",
    "Der Text unter dem Schirm sagt dir, wann der Kreis nicht mehr schwingt. Suche die Stelle, an der es gerade passiert, in kleinen Schritten.",
    "Der Grenzwiderstand ist $R = 2 \\cdot \\sqrt{\\frac{L}{C}}$. Setze die Induktivität $L$ aus den Gerätedaten und $C = 2{,}0\\,\\mathsf{\\mu F}$ ein.",
  ],
  fragen: { vorher: "Was geschieht mit der Energie im Kreis, wenn du den Widerstand erhöhst?" },
  verstaendnis: {
    frage: "Du verdoppelst die Kapazität und willst wieder genau den Grenzfall haben. Was machst du mit dem Widerstand?",
    optionen: ["Ich vergrößere ihn.", "Ich verkleinere ihn.", "Ich lasse ihn, der Grenzwiderstand hängt nicht von $C$ ab."],
    richtig: 1,
    erklaerung: "Der Grenzwiderstand $2 \\cdot \\sqrt{\\frac{L}{C}}$ sinkt, wenn $C$ wächst. Bei doppeltem $C$ ist er das $\\frac{1}{\\sqrt{2}}$-fache, also kleiner.",
  },
  kriterien: "Grenzwiderstand $R = 2 \\cdot \\sqrt{\\frac{L}{C}} = 123\\,\\mathsf{\\Omega}$ bei $L = 7{,}5\\,\\mathsf{mH}$ und $C = 2{,}0\\,\\mathsf{\\mu F}$. Der Regler stellt ganze Ohm ein, Musterlösung $130\\,\\mathsf{\\Omega}$.",
  musterloesung: { zustand: { R: 130 } },
};

const L_FEHLERSUCHE: KursLevel = {
  id: "schwing-9-fehlersuche",
  titel: "Fehlersuche: Die Periodendauer ist zu lang",
  sim: "schwingkreis",
  lernziel: "Du erkennst an der abklingenden Kurve, dass ein Widerstand im Kreis die Periodendauer verlängert, und behebst den Fehler (eA).",
  aufgabe: "Du willst die Thomsonsche Gleichung prüfen. Geplant ist ein Kondensator mit $2{,}0\\,\\mathsf{\\mu F}$ und die Spule mit 1000 Windungen ohne Eisenkern. Dafür sagt sie $T = 0{,}77\\,\\mathsf{ms}$ voraus. Im Aufbau misst du aber etwa $1{,}0\\,\\mathsf{ms}$. Der Aufbau weicht irgendwo vom Plan ab. Alle Regler sind frei. Finde die Abweichung, stelle den Plan her und nenne den Fehler.",
  setup: { start: { ...BASIS, R: 80, zeitbasis: 5e-4 }, gesperrt: [], schema: false, werkzeuge: ["oszilloskop", "spulendaten"] },
  ziel: {
    typ: "fehlersuche",
    bedingungen: [
      { groesse: "schwingt", ist: true, beschreibung: "Der Kreis schwingt" },
      { groesse: "C", wert: 2e-6, tol: 1e-8, beschreibung: "Der Kondensator hat 2,0 µF" },
      { groesse: "L", wert: SCHWING_L_OHNE_KERN, tol: 1e-6, beschreibung: "Die Spule hat 1000 Windungen und keinen Eisenkern" },
      { groesse: "T", wert: 7.7e-4, tol: 2e-5, beschreibung: "Die Periodendauer ist 0,77 ms (auf 0,02 ms genau)" },
    ],
    ursache: {
      frage: "Was war falsch eingestellt?",
      optionen: [
        "Die Kapazität war größer als geplant. Mit mehr Kapazität dauert eine Schwingung länger.",
        "Im Kreis lag ein Widerstand. Die Dämpfung machte die Periodendauer länger.",
        "Das Netzgerät war auf zu hohe Spannung gestellt. Dann dauert eine Schwingung länger.",
        "Der Eisenkern steckte in der Spule. Dadurch war die Induktivität größer.",
      ],
      richtig: 1,
      erklaerung: "Ein Widerstand von $80\\,\\mathsf{\\Omega}$ dämpft die Schwingung und verlängert $T$ auf etwa $1{,}0\\,\\mathsf{ms}$. Die Thomsonsche Gleichung gilt nur für $R = 0\\,\\mathsf{\\Omega}$. Mehr Kapazität oder ein Eisenkern hätten $T$ ebenfalls verlängert, aber beides war wie geplant eingestellt. Die Spannung des Netzgeräts bestimmt nur die Höhe der Kurve, nicht die Periodendauer.",
    },
  },
  tipps: [
    "Sieh dir die Kurve genau an: Sind alle Schwingungen gleich hoch, oder werden sie von Schwingung zu Schwingung kleiner? Was verrät das über die Energie?",
    "Vergleiche jede Einstellung mit dem Plan. Probiere aus, welche Regler die Periodendauer ändern und welche nur die Höhe der Kurve.",
    "Rechne $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$ mit dem Plan aus. $L$ steht in den Gerätedaten. Die Gleichung gilt für eine Schwingung, die nicht abklingt. Welche Einstellung sorgt dafür, dass sie abklingt?",
  ],
  verstaendnis: {
    frage: "Warum misst man für die Prüfung der Thomsonschen Gleichung am besten ohne Widerstand?",
    optionen: [
      "Weil die Gleichung nur für den ungedämpften Kreis gilt und der Widerstand $T$ verlängert.",
      "Weil ein Widerstand die Kapazität des Kondensators verkleinert und $C$ dann nicht mehr stimmt.",
      "Weil der Widerstand die Spannung des Netzgeräts verringert und die Schwingung kleiner macht.",
    ],
    richtig: 0,
    erklaerung: "Mit Widerstand schwingt der Kreis mit der kleineren Kreisfrequenz $\\omega_{d}$, die Periodendauer ist länger als nach Thomson. Der Widerstand ändert weder $C$ noch $L$ und auch nicht die Spannung des Netzgeräts. Er wandelt Schwingungsenergie in Wärme um.",
  },
  kriterien: "Fehler: Widerstand $80\\,\\mathsf{\\Omega}$ im Kreis. Gedämpfte Periode etwa $1{,}02\\,\\mathsf{ms}$ statt $0{,}77\\,\\mathsf{ms}$. Alle Regler sind frei. Eindeutig bleibt das Ziel, weil es den Plan (2,0 µF, 1000 Windungen, ohne Kern) und $T$ verlangt: Nur der Widerstand führt allein dorthin. Wer rät, übersieht die abklingende Kurve.",
  musterloesung: { zustand: { R: 0 }, ursache: 1 },
};

const L_RESONANZ: KursLevel = {
  id: "schwing-10-resonanz",
  titel: "Resonanz finden und die Phase deuten",
  sim: "schwingkreis",
  lernziel: "Du findest die Resonanzfrequenz eines angeregten Kreises und beschreibst die Phase zwischen Generator und Kondensatorspannung (eA).",
  aufgabe: "Jetzt regt ein Generator den Kreis an, und der Kreis schwingt mit der Frequenz des Generators. Am stärksten schwingt er in der Resonanz. Fahre mit dem Regler für die Frequenz durch den Bereich und stelle die Resonanz ein. Beobachte dabei, wie sich die Kondensatorspannung gegenüber der Generatorspannung verschiebt.",
  setup: { start: { ...BASIS, betrieb: 1, R: 10, fG: 600, UG: 4, zeitbasis: 5e-4 }, gesperrt: ["n", "kern", "C", "R", "UG", "betrieb", "fBand"], schema: false, werkzeuge: ["oszilloskop", "spulendaten"] },
  ziel: {
    typ: "zustand",
    bedingungen: [{ groesse: "abstandResonanz", wert: 0, tol: 0.02, beschreibung: "Die Frequenz des Generators liegt höchstens 2 Prozent neben der Eigenfrequenz des Kreises" }],
  },
  tipps: [
    "In der Resonanz schwingt der Kondensator am stärksten mit. Fahre langsam durch die Frequenzen und beobachte die Resonanzkurve und den Schirm.",
    "Der Kreis hat eine eigene Frequenz. Der Generator trifft sie, wenn die Kurve ihren Höchstwert hat. Notiere Punkte der Kurve, um den Gipfel einzukreisen.",
    "Aus der Thomsonschen Gleichung $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$ folgt $f_{0} = \\frac{1}{2\\pi \\cdot \\sqrt{L \\cdot C}}$. Setze die Induktivität $L$ aus den Gerätedaten und $C$ ein.",
  ],
  fragen: { vorher: "Bei welcher Frequenz erwartest du die größte Schwingung: bei einer sehr kleinen, bei der Eigenfrequenz des Kreises oder bei einer sehr großen?" },
  verstaendnis: {
    frage: "In der Resonanz hinkt die Kondensatorspannung der Generatorspannung um eine Viertelperiode hinterher. Wie liegen dann der Strom und die Generatorspannung zueinander?",
    optionen: [
      "Der Strom schwingt im Takt mit der Generatorspannung, ohne Verschiebung.",
      "Der Strom eilt der Generatorspannung um eine Viertelperiode voraus.",
      "Der Strom schwingt gegenphasig zur Generatorspannung.",
    ],
    richtig: 0,
    erklaerung: "Der Strom eilt der Kondensatorspannung um eine Viertelperiode voraus. Damit schwingt er in der Resonanz im Takt mit der Generatorspannung, und der Kreis nimmt am meisten Energie auf.",
  },
  kriterien: "Eigenfrequenz $f_{0} = \\frac{1}{2\\pi \\cdot \\sqrt{L \\cdot C}} = 1{,}30\\,\\mathsf{kHz}$ bei $L = 7{,}5\\,\\mathsf{mH}$ und $C = 2{,}0\\,\\mathsf{\\mu F}$. Phase: $U_{C}$ ist in der Resonanz um 90° verzögert, der Strom ist in Phase mit $U_{G}$.",
  musterloesung: { zustand: { fG: 1300 } },
};

/** alle Level; die ersten beiden bleiben an ihrer Stelle (Selbsttest der Simulation greift darauf zu) */
export const SCHWING_LEVEL: KursLevel[] = [
  L_PERIODE, L_INDUKTIVITAET, L_AUSLOESEN, L_VORHERSAGE_C, L_ENERGIE, L_ANALOGIE, L_MESSREIHE, L_DAEMPFUNG, L_FEHLERSUCHE, L_RESONANZ, L_ABLESEN,
];

/** Der Kurs „Thomson prüfen“: Reihenfolge der Kapitel und Level */
export const KURS: KursDef = {
  beschreibung: "Schwingt ein Kreis wirklich nach der Thomsonschen Gleichung? Du löst Schwingungen aus, sagst die Periodendauer voraus, misst, bestimmst die Induktivität einer Spule und untersuchst Dämpfung und Resonanz.",
  kapitel: [
    {
      id: "schwing-thomson",
      titel: "Schwingen und Thomson",
      lernziel: "Du löst eine Schwingung aus, liest die Periodendauer ab und weißt, wie sie von der Kapazität abhängt (gA).",
      level: [L_AUSLOESEN, L_VORHERSAGE_C, L_PERIODE],
    },
    {
      id: "schwing-energie",
      titel: "Energie und Federpendel",
      lernziel: "Du erklärst, wie die Energie zwischen Kondensator und Spule pendelt, und überträgst das Bild vom Federpendel auf den Kreis (gA).",
      level: [L_ENERGIE, L_ANALOGIE],
    },
    {
      id: "schwing-messen",
      titel: "Thomson prüfen",
      lernziel: "Du misst die Periodendauer bei mehreren Kapazitäten und bestimmst aus $T^{2}$ gegen $C$ die Induktivität einer Spule (eA).",
      level: [L_ABLESEN, L_MESSREIHE, L_INDUKTIVITAET],
    },
    {
      id: "schwing-daempfung",
      titel: "Dämpfung, Fehlersuche und Resonanz",
      lernziel: "Du erklärst, wie ein Widerstand die Schwingung dämpft und verlängert, und findest die Resonanz eines angeregten Kreises (eA).",
      level: [L_DAEMPFUNG, L_FEHLERSUCHE, L_RESONANZ],
    },
  ],
};
