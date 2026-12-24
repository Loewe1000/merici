// Kurs „Wie stellt man einen Sender auf seine Frequenz ein?“ am Schwingkreis.
//   1 Was schwingt im Sender? (alle): Schwingung auslösen, Aufbau und Frequenz, T am Oszilloskop ablesen, Vorhersage Kapazität (danach Eisenkern), Ablesen und Einfluss von C und L, Frequenz eines unbekannten Kreises (Messauftrag)
//   2 Die Frequenz berechnen (eA): Thomson, T = 1,0 ms, unbekannte Induktivität (Messauftrag), Kontrollreihe (freiwillig)
//   3 Energie und Dämpfung (eA): Energie, Federpendel, Phase, Grenzfall, Dämpfung, Fehlersuche (freiwillig)
//   4 Resonanz (eA): Resonanz finden, Resonanzkurve, Eigenfrequenz gegen C (Messauftrag)
// Messen heißt ablesen: Mit Zustand `ablesen` (1 mit Maxima-Linien, 2 ohne, 3 Dauer mehrerer Schwingungen) zählt das Kind am Standbild die Kästchen; im Betrieb mit Generator heißt `ablesen`, dass die Resonanzkurve nicht vorgezeichnet wird.
// Jedes Level hat Lernziel, drei Tipps und eine Musterlösung, die der Selbsttest gegen das Ziel prüft. Ziel-Beschreibungen ohne $…$: sie erscheinen auch in der Rückmeldung als reiner Text.
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { induktivitaet } from "./physik";

/** Kernfaktor der unbekannten Kerne in den beiden Messaufträgen: steht nirgends im Kurs */
const MU_SPULE_X = 5.4;
const MU_RESONANZ = 10;
/** Unbekannter Kern und Kondensator der Frequenzmessung */
const MU_FREQUENZ = 3.3;
const C_FREQUENZ = 3e-6;
/** Soll der Frequenzmessung in Hz */
export const SCHWING_F_X = 1 / (2 * Math.PI * Math.sqrt(induktivitaet(1000, true, MU_FREQUENZ) * C_FREQUENZ));

/** Induktivität der Spule mit 1000 Windungen und dem Eisenkern aus dem Satz */
export const SCHWING_L_KERN = induktivitaet(1000, true);
/** Soll des Messauftrags: dieselbe Spule mit einem unbekannten Kern */
export const SCHWING_L_X = induktivitaet(1000, true, MU_SPULE_X);
/** Induktivität der Spule mit 1000 Windungen ohne Kern (Plan der Fehlersuche) */
const SCHWING_L_OHNE_KERN = induktivitaet(1000, false);

/** Grundaufbau: 1000 Windungen ohne Kern, kein Widerstand, 6 V, 2 µF, freie Schwingung */
const BASIS = { n: 1000, kern: false, R: 0, U0: 6, schwingen: true, betrieb: 0, C: 2e-6, zeitbasis: 2e-4, dehnung: 1000, einzel: false, schlicht: 1, pendel: false };

const L_PERIODE: KursLevel = {
  id: "schwing-3-periode",
  titel: "Die Periodendauer auf 1,0 ms bringen",
  sim: "schwingkreis",
  lernziel: "Du stellst die Periodendauer mit der Thomsonschen Gleichung gezielt ein (eA).",
  anknuepfung: "Du kennst jetzt die Regel für die Periodendauer. Ein Sender soll genau 1000 Mal in der Sekunde schwingen. Schaffst du das?",
  aufgabe: "Der Kreis schwingt schon. Stelle ihn so ein, dass eine Schwingung $1{,}0\\,\\mathsf{ms}$ dauert. Kondensator, Windungen und Eisenkern sind frei. Rechne zuerst, dann prüfe am Oszilloskop.",
  ablauf: {
    tun: [
      { titel: "Einstellen", text: "Stelle Kapazität, Windungen und Eisenkern so ein, dass eine Schwingung $1{,}0\\,\\mathsf{ms}$ dauert. Rechne zuerst.", regler: ["C", "n", "kern"], bild: "s4-oszi" },
      { titel: "Prüfen", text: "Prüfe am Oszilloskop, ob eine Schwingung $1{,}0\\,\\mathsf{ms}$ dauert. Passe sonst die Kapazität an.", regler: ["C", "zeitbasis"], bild: "s4-oszi" },
    ],
  },
  messplan: [{
    frage: "Rechne vor dem Drehen: Du nimmst 1000 Windungen ohne Kern, also $L = 7{,}5\\,\\mathsf{mH}$. Welche Kapazität gibt $T = 1{,}0\\,\\mathsf{ms}$?",
    optionen: ["Etwa $2{,}6\\,\\mathsf{\\mu F}$.", "Etwa $3{,}4\\,\\mathsf{\\mu F}$.", "Etwa $21\\,\\mathsf{\\mu F}$."],
    richtig: 1,
    erklaerung: "Stelle $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$ nach $C$ um. Beim Quadrieren wird auch $2\\pi$ quadriert, und $C$ wächst nicht im gleichen Verhältnis wie $T$. Rechne in Sekunden und Henry.",
  }],
  setup: { start: { ...BASIS }, gesperrt: ["R", "U0", "schwingen", "betrieb"], schema: false, werkzeuge: ["oszilloskop", "spulendaten"] },
  anzeigen: ["s4-oszi"],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "schwingt", ist: true, beschreibung: "Der Kreis schwingt" },
      { groesse: "T", mindest: 9.5e-4, beschreibung: "Die Periodendauer ist mindestens 0,95 ms (ist sie kürzer, vergrößere C oder L)" },
      { groesse: "f", mindest: 1 / 1.05e-3, beschreibung: "Die Periodendauer ist höchstens 1,05 ms (ist sie länger, verkleinere C oder L)" },
    ],
  },
  tipps: [
    "Die Periodendauer hängt von der Spule und vom Kondensator ab. Welche Regler ändern die Spule, welcher den Kondensator? Probiere aus, was jeder mit der Periodendauer macht.",
    "Mehr Kapazität und mehr Induktivität machen die Schwingung langsamer. Am Start dauert eine Schwingung weniger als $1{,}0\\,\\mathsf{ms}$. Du brauchst also mehr $C$ oder mehr $L$.",
    "Die Thomsonsche Gleichung sagt $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$. Umgestellt gilt $C = \\frac{T^{2}}{4\\pi^{2} \\cdot L}$. Setze $T = 1{,}0\\,\\mathsf{ms}$ und die Induktivität $L$ der Spule ein, die du gewählt hast (Gerätedaten). Rechne in Sekunden und Henry: Zum Beispiel ergeben $T = 3\\,\\mathsf{ms} = 0{,}003\\,\\mathsf{s}$ und $L = 30\\,\\mathsf{mH} = 0{,}030\\,\\mathsf{H}$ die Kapazität $C \\approx 7{,}6\\,\\mathsf{\\mu F}$.",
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
  anknuepfung: "Du kannst aus L und C die Periodendauer berechnen. Geht es auch umgekehrt: Verrät dir die Periodendauer, wie groß eine unbekannte Induktivität ist?",
  aufgabe: "In der Spule steckt ein anderer, unbekannter Eisenkern. Wie groß ihre Induktivität $L$ damit ist, steht nirgends. Bestimme $L$ aus eigenen Messungen: mindestens fünf Kapazitäten, $T$ am Standbild ablesen (in ms), dann auswerten.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Stelle mindestens fünf Kapazitäten ein. Tippe jeweils auf „Messwert übernehmen“, lies $T$ am Standbild ab und trage es in $\\mathsf{ms}$ ein.", regler: ["C", "R", "zeitbasis"], bild: "s4-stand" }],
    auswerten: "Bestimme die Induktivität $L$ aus der Steigung der Geraden. Es gilt $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$. Gib $L$ in $\\mathsf{mH}$ ein.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Du suchst die Induktivität dieser einen Spule. Was veränderst du, was hältst du fest?",
      optionen: ["Ich ändere $C$ und lasse die Spule, wie sie ist.", "Ich ändere $C$ und die Windungszahl gemeinsam.", "Ich ändere die Windungszahl und lasse $C$ fest."],
      richtig: 0,
      erklaerung: "Gesucht ist die Induktivität einer bestimmten Spule. Änderst du die Windungszahl, misst du an verschiedenen Spulen, und die Werte gehören nicht zusammen.",
    },
    {
      frage: "Was trägst du gegeneinander auf, damit eine Ursprungsgerade entsteht?",
      optionen: ["$T$ gegen $C$", "$T^{2}$ gegen $C$", "$T$ gegen $C^{2}$"],
      richtig: 1,
      erklaerung: "In $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$ steht $C$ unter einer Wurzel. Gerade wird es erst, wenn die Wurzel durch Quadrieren verschwindet. Die anderen Auftragungen ergeben gekrümmte Kurven.",
    },
  ],
  setup: { start: { ...BASIS, kern: true, mu: MU_SPULE_X, C: 1e-6, zeitbasis: 5e-4, ablesen: 2 }, gesperrt: ["n", "kern", "U0", "schwingen", "betrieb", "ablesen"], schema: false, werkzeuge: ["oszilloskop", "tabelle", "auswertung"], ergebnisVerbergen: true },
  anzeigen: ["s4-stand"],
  ziel: { typ: "ergebnis", groesse: "L", wert: SCHWING_L_X, relTol: 0.05, einheit: "H", anzeige: { einheit: "mH", faktor: 1000 }, auswertung: "T2-C", mindest: 5 },
  tipps: [
    "Die Gerade gehört zu einer einzigen Spule. Welche Größen müssen bei allen Messungen gleich bleiben, damit die Punkte zusammenpassen? Lies nach jeder Änderung die Periodendauer am Standbild ab und trage sie in die Tabelle ein. Über mehrere Perioden liest du genauer ab.",
    "Nach Thomson gilt $T^{2} = 4\\pi^{2} \\cdot L \\cdot C$. Trägst du $T^{2}$ gegen $C$ auf, bekommst du eine Ursprungsgerade.",
    "Die Steigung der Geraden ist $4\\pi^{2} \\cdot L$. Löse nach $L$ auf: $L = \\frac{\\text{Steigung}}{4\\pi^{2}}$. Die Einheit: $1\\,\\mathsf{\\frac{ms^{2}}{\\mu F}} = 1\\,\\mathsf{H}$. Eine Steigung von $0{,}80\\,\\mathsf{\\frac{ms^{2}}{\\mu F}}$ gäbe $L \\approx 20\\,\\mathsf{mH}$.",
  ],
  fragen: {
    vorher: "Was erwartest du: Wird die Induktivität mit Eisenkern größer oder kleiner als ohne Kern?",
    nachher: "Wie genau liest du $T$ ab: über eine Periode oder über drei Perioden? Und um welchen Faktor hat dieser Kern die Induktivität gegenüber $7{,}5\\,\\mathsf{mH}$ ohne Kern vergrößert?",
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
  kriterien: "Ergebnis innerhalb von 5 % von $L = 40{,}7\\,\\mathsf{mH}$ (1000 Windungen mit einem unbekannten Kern, Faktor 5,4). $T$ wird am Standbild abgelesen (Toleranz ein Zehntel Kästchen, höchstens 2 % von $T$: dafür liest man über mehrere Perioden ab und teilt; im schlechtesten Fall bleibt $L$ innerhalb von etwa 4 %). Spule und Kern sind fest, der Widerstand ist frei: Die Messung verweigert zu großen Widerstand. Der Kernfaktor ist eine Modellannahme.",
  musterloesung: { messreihe: [5e-7, 1e-6, 2e-6, 3e-6, 4e-6, 5e-6].map((C) => ({ C })) },
};

const L_AUSLOESEN: KursLevel = {
  id: "schwing-1-ausloesen",
  titel: "Die Schwingung auslösen und ablesen",
  sim: "schwingkreis",
  lernziel: "Du erkennst, dass ein geladener Kondensator über eine Spule hin und her schwingt, und liest die Periodendauer am Oszilloskop ab (gA).",
  anknuepfung: "Ein Sender braucht etwas, das von selbst tausende Male in der Sekunde hin und her geht. Ein Kondensator und eine Spule können das vielleicht.",
  aufgabe: "Stelle das Netzgerät auf $9{,}0\\,\\mathsf{V}$ und lege den Umschalter von „Laden“ auf „Schwingen“. Wähle die Zeitbasis des Oszilloskops so, dass du zwei bis drei Schwingungen siehst. Schätze dann am Schirm, wie lange eine Schwingung dauert, von Berg zu Berg. Unter dem Schirm steht $\\mathsf{ms}$: $1\\,\\mathsf{ms} = 1000\\,\\mathsf{\\mu s}$.",
  ablauf: {
    tun: [
      { titel: "Spannung", text: "Stelle das Netzgerät auf $9{,}0\\,\\mathsf{V}$.", regler: ["U0"], bild: "s4-schaltung" },
      { titel: "Umschalten", text: "Lege den Umschalter von „Laden“ auf „Schwingen“.", regler: ["schwingen"], bild: "s4-schaltung" },
      { titel: "Ablesen", text: "Wähle die Zeit pro Kästchen so, dass du zwei bis drei Schwingungen siehst. Schätze, wie viele $\\mathsf{ms}$ es von Berg zu Berg sind ($1\\,\\mathsf{ms} = 1000\\,\\mathsf{\\mu s}$).", regler: ["zeitbasis"], bild: "s4-oszi" },
    ],
  },
  setup: { start: { ...BASIS, schwingen: false, zeitbasis: 2e-5 }, gesperrt: ["n", "kern", "R", "C", "betrieb"], schema: false, werkzeuge: ["oszilloskop"] },
  anzeigen: ["s4-schaltung", "s4-oszi"],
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
    erklaerung: "$T \\approx 3{,}9 \\cdot 200\\,\\mathsf{\\mu s} \\approx 0{,}8\\,\\mathsf{ms}$. Der Kreis schwingt also etwa 1300-mal pro Sekunde.",
  },
  kriterien: "Musterlösung: 9 V, Umschalter auf Schwingen, Zeitbasis $200\\,\\mathsf{\\mu s}$ (2,6 Schwingungen auf dem Schirm). Zum Vergleich $T = 2\\pi \\cdot \\sqrt{L \\cdot C} = 0{,}77\\,\\mathsf{ms}$ mit $L = 7{,}5\\,\\mathsf{mH}$ und $C = 2{,}0\\,\\mathsf{\\mu F}$.",
  musterloesung: { zustand: { U0: 9, schwingen: true, zeitbasis: 2e-4 } },
};

const L_VORHERSAGE_C: KursLevel = {
  id: "schwing-2-vorhersage-c",
  titel: "Vorhersage: Vierfache Kapazität",
  sim: "schwingkreis",
  lernziel: "Du sagst voraus, wie die Periodendauer von der Kapazität abhängt, und prüfst es am Versuch (gA).",
  anknuepfung: "Du kannst die Periodendauer ablesen. Bei anderen Kapazitäten kam ein anderer Wert heraus. Aber welche Regel steckt dahinter?",
  aufgabe: "Der Kreis schwingt mit $C = 2{,}0\\,\\mathsf{\\mu F}$. Du wechselst auf $8{,}0\\,\\mathsf{\\mu F}$, also auf die vierfache Kapazität. Entscheide zuerst, was mit der Periodendauer $T$ geschieht. Zähle dann, wie viele Kästchen eine Schwingung bei $2{,}0\\,\\mathsf{\\mu F}$ dauert. Wechsle erst danach und begründe.",
  ablauf: {
    vermuten: "Der Kreis schwingt mit $C = 2{,}0\\,\\mathsf{\\mu F}$. Gleich wechselst du auf $8{,}0\\,\\mathsf{\\mu F}$, also auf die vierfache Kapazität.",
    tun: [
      { titel: "Zählen", text: "Zähle, wie viele Kästchen eine Schwingung bei $2{,}0\\,\\mathsf{\\mu F}$ dauert.", regler: ["zeitbasis"], bild: "s4-oszi" },
      { titel: "Wechseln", text: "Stelle $8{,}0\\,\\mathsf{\\mu F}$ ein, der Eisenkern bleibt draußen. Zähle wieder die Kästchen.", regler: ["C", "kern"], bild: "s4-oszi" },
    ],
  },
  setup: { start: { ...BASIS, zeitbasis: 5e-4 }, gesperrt: ["n", "R", "U0", "schwingen", "betrieb"], schema: false, werkzeuge: ["oszilloskop"] },
  anzeigen: ["s4-oszi"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert mit $T$, wenn du $C$ vervierfachst?",
      optionen: ["$T$ wird viermal so groß.", "$T$ wird doppelt so groß.", "$T$ bleibt gleich."],
      richtig: 1,
    },
    versuch: [{ groesse: "C", wert: 8e-6, tol: 5e-8, beschreibung: "Du hast die Kapazität auf 8,0 µF gestellt" }, { groesse: "L", wert: SCHWING_L_OHNE_KERN, tol: 1e-6, beschreibung: "Der Eisenkern ist noch draußen" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Der Kondensator fasst viermal so viel Ladung. Deshalb dauert alles viermal so lang.",
        "Die Periodendauer wächst mit der Wurzel aus der Kapazität. Aus $\\sqrt{4} = 2$ folgt: doppelt so lang.",
        "Die Periodendauer hängt nur von der Spule ab, nicht vom Kondensator.",
      ],
      richtig: 1,
      erklaerung: "Am Schirm dauert eine Schwingung nur doppelt so viele Kästchen, obwohl $C$ viermal so groß ist. $T$ wächst mit der Wurzel aus $C$, und $\\sqrt{4} = 2$.",
      rueckmeldungen: [
        "Vergleiche die Kästchen je Schwingung vor und nach der Änderung: Die Dauer ist nicht im gleichen Verhältnis gewachsen wie die Ladung.",
        null,
        "Schau noch einmal auf den Schirm: Nach der Änderung am Kondensator sieht die Kurve anders aus.",
      ],
    },
  },
  tipps: [
    "Vergleiche den Schirm vor und nach der Änderung. Zähle, wie viele Kästchen eine Schwingung dauert.",
    "Mit mehr Kapazität dauert das Laden und Entladen länger. Die Frage ist, wie stark $T$ dabei wächst: im gleichen Verhältnis oder schwächer?",
    "Teile die Zahl der Kästchen je Schwingung nachher durch die Zahl vorher. Vergleiche diesen Faktor mit dem Faktor $4$ der Kapazität: Ist er gleich, kleiner oder eins?",
  ],
  fragen: { nachher: "Stelle $C$ wieder auf $2{,}0\\,\\mathsf{\\mu F}$ und schiebe dann den Eisenkern in die Spule. Er vergrößert ihre Induktivität $L$: Sie wehrt sich stärker gegen jede Änderung des Stroms. Wird $T$ größer oder kleiner?" },
  verstaendnis: {
    frage: "Du willst die Periodendauer halbieren. Was änderst du?",
    optionen: ["Die Kapazität auf die Hälfte.", "Die Kapazität auf ein Viertel.", "Die Kapazität verdoppeln."],
    richtig: 1,
    erklaerung: "Halbes $T$ heißt: Die Wurzel aus $C$ halbiert sich. Dafür muss $C$ auf ein Viertel sinken.",
  },
  kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung. Typische Fehlvorstellung: $T \\sim C$. Richtig ist $T \\sim \\sqrt{C}$. Nach dem Erfolg zeigt der Eisenkern, dass auch eine größere Induktivität $T$ verlängert.",
  musterloesung: { zustand: { C: 8e-6 }, vorhersage: { wahl: 1, begruendung: 1 } },
};

const L_ENERGIE: KursLevel = {
  id: "schwing-4-energie",
  titel: "Vorhersage: Wo steckt die Energie?",
  sim: "schwingkreis",
  lernziel: "Du erkennst, dass die Energie im Schwingkreis zwischen dem elektrischen Feld des Kondensators und dem Magnetfeld der Spule pendelt (eA).",
  anknuepfung: "Du kannst den Sender einstellen. Aber was geht da eigentlich hin und her, wenn die Spannung zwischendurch ganz verschwindet?",
  aufgabe: "Der Kondensator ist geladen, der Umschalter steht auf „Laden“. Legst du ihn um, ist die Spannung nach einer Viertelperiode null. Wo steckt dann die Energie? Entscheide, probiere aus und begründe.",
  ablauf: {
    vermuten: "Der Kondensator ist geladen, der Umschalter steht auf „Laden“. Nach dem Umlegen ist die Spannung nach einer Viertelperiode null.",
    tun: [{ titel: "Umschalten", text: "Lege den Umschalter auf „Schwingen“. Beobachte die Energiebalken, besonders wenn die Spannung am Kondensator null ist.", regler: ["schwingen", "zeitbasis"], bild: "s4-energie" }],
  },
  setup: { start: { ...BASIS, schwingen: false }, gesperrt: ["n", "kern", "R", "U0", "C", "betrieb"], schema: false, werkzeuge: ["oszilloskop"] },
  anzeigen: ["s4-energie"],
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
      rueckmeldungen: [
        "Bei der Spannung null ist der Kondensator leer. Ohne Ladung gibt es dort kein elektrisches Feld, das Energie halten könnte.",
        "Eine Spule kann keine Energie erzeugen. Prüfe an den Balken, ob sich die Summe ändert.",
        null,
      ],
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
  lernziel: "Du überträgst das Federpendel auf den Schwingkreis und ordnest Auslenkung, Geschwindigkeit, Masse und Federhärte den Größen des Kreises zu (eA).",
  anknuepfung: "Die Energie wechselt hin und her wie beim Federpendel, einem Klotz an einer Feder. Wie weit trägt dieser Vergleich?",
  aufgabe: "Im Federpendel macht eine größere Masse die Schwingung langsamer. Im Kreis spielt $L$ die Rolle der Masse. Mit dem Eisenkern wird $L$ achtmal so groß. Sage voraus, was mit $T$ geschieht, probiere es aus und begründe.",
  ablauf: {
    vermuten: "Der Kreis schwingt ohne Eisenkern. Mit dem Eisenkern wird seine Induktivität $L$ achtmal so groß.",
    tun: [{ titel: "Eisenkern", text: "Sieh am Oszilloskop, wie lange eine Schwingung dauert. Schiebe dann den Eisenkern in die Spule und vergleiche.", regler: ["kern", "zeitbasis"], bild: "s4-oszi" }],
  },
  setup: { start: { ...BASIS, pendel: true, zeitbasis: 5e-4 }, gesperrt: ["n", "R", "U0", "C", "schwingen", "betrieb"], schema: false, werkzeuge: ["oszilloskop", "spulendaten"] },
  anzeigen: ["s4-oszi", "s4-pendel"],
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
      rueckmeldungen: [
        "Der Eisenkern steckt in der Spule. Am Kondensator ändert er nichts.",
        "Vergleiche am Schirm die Dauer einer Schwingung mit und ohne Kern: Sie ist nicht achtmal so lang.",
        null,
      ],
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
  zusatz: true,
  lernziel: "Du prüfst, wie die Periodendauer von der Kapazität abhängt, und hältst dafür alle anderen Größen fest, die $T$ ändern könnten (eA).",
  anknuepfung: "Die Gleichung steht da. Aber hält sie auch einer Messreihe stand?",
  aufgabe: "Prüfe, wie $T$ von $C$ abhängt: mindestens sechs Kapazitäten zwischen $0{,}5\\,\\mathsf{\\mu F}$ und $10\\,\\mathsf{\\mu F}$, $T$ am Standbild ablesen (in ms). Die Kurve klingt ab, weil im Kreis noch ein Widerstand steckt. Spule und Widerstand lassen sich verstellen. Stelle alles so ein, dass die Reihe nur etwas über $C$ aussagt.",
  ablauf: {
    tun: [
      { titel: "Aufbau", text: "Stelle Spule und Widerstand so ein, dass deine Messreihe nur etwas über $C$ aussagt.", regler: ["n", "kern", "R"], bild: "s4-stand" },
      { titel: "Messen", text: "Nimm mindestens sechs Kapazitäten von $0{,}5$ bis $10\\,\\mathsf{\\mu F}$. Tippe je auf „Messwert übernehmen“, lies $T$ am Standbild ab und trage es in $\\mathsf{ms}$ ein.", regler: ["C", "zeitbasis"], bild: "s4-stand" },
    ],
  },
  setup: { start: { ...BASIS, R: 20, zeitbasis: 5e-4, ablesen: 2 }, gesperrt: ["U0", "schwingen", "betrieb", "ablesen"], schema: false, werkzeuge: ["oszilloskop", "tabelle"] },
  anzeigen: ["s4-stand"],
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
  anknuepfung: "Die Ladung pendelt hin und her. Um einen Sender einzustellen, musst du ihre Periodendauer am Schirm ablesen können, ohne dass das Gerät sie dir nennt.",
  aufgabe: "Das Oszilloskop zeigt ein Standbild der Schwingung. Stelle nacheinander drei verschiedene Kapazitäten zwischen $0{,}5\\,\\mathsf{\\mu F}$ und $5\\,\\mathsf{\\mu F}$ ein. Übernimm jede Einstellung in die Tabelle. Zähle am Standbild die Kästchen von einem Maximum der blauen Kurve bis zum nächsten und rechne mit der Zeit pro Kästchen. Trage $T$ in ms ein. Die weißen Linien zeigen die Maxima.",
  ablauf: {
    tun: [{ titel: "Ablesen", text: "Nimm drei Kapazitäten von $0{,}5$ bis $5\\,\\mathsf{\\mu F}$. Tippe je auf „Messwert übernehmen“, lies $T$ am Standbild von Maximum zu Maximum ab und trage es in $\\mathsf{ms}$ ein.", regler: ["C"], bild: "s4-stand" }],
  },
  setup: { start: { ...BASIS, C: 1e-6, zeitbasis: 2e-4, ablesen: 1 }, gesperrt: ["n", "kern", "R", "U0", "schwingen", "betrieb", "zeitbasis", "ablesen"], schema: false, werkzeuge: ["oszilloskop", "tabelle"] },
  anzeigen: ["s4-stand"],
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

const L_FREQUENZ: KursLevel = {
  id: "schwing-13-frequenz",
  titel: "Die Frequenz eines unbekannten Schwingkreises messen",
  sim: "schwingkreis",
  lernziel: "Du bestimmst die Frequenz eines unbekannten Schwingkreises aus eigenen Ablesungen am Oszilloskop (gA).",
  anknuepfung: "Kondensator und Spule legen fest, wie lange eine Schwingung dauert. Bei einer unbekannten Spule hilft nur Messen: Welche Frequenz hat dieser Kreis?",
  aufgabe: "In der Spule steckt ein unbekannter Kern. Wie groß ist die Frequenz $f$ dieses Kreises? Stelle eine Zahl $N$ von Schwingungen ein und lies am Standbild ab, wie lange sie dauern. Nimm mindestens vier verschiedene $N$, werte aus und gib $f$ an.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Nimm mindestens vier verschiedene $N$. Tippe je auf „Messwert übernehmen“, lies am Standbild ab, wie lange $N$ Schwingungen dauern, und trage $t$ in $\\mathsf{ms}$ ein.", regler: ["anzahl", "zeitbasis"], bild: "s4-stand" }],
    auswerten: "Bestimme aus deiner Auswertung die Frequenz $f$ des Kreises und gib sie in $\\mathsf{Hz}$ ein.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Du willst die Dauer einer Schwingung genau bestimmen. Was veränderst du, während der Kreis gleich bleibt?",
      optionen: ["Die Zahl der Schwingungen, deren Dauer ich ablese.", "Die Spannung, mit der ich den Kondensator lade.", "Den Kondensator, der im Schwingkreis steckt."],
      richtig: 0,
      erklaerung: "Gesucht ist die Frequenz genau dieses Kreises. Mit einem anderen Kondensator ist es ein anderer Kreis. Die Spannung ändert die Höhe der Kurve, sie liefert keine neue Zeit.",
    },
    {
      frage: "Was trägst du auf, damit die Steigung die Dauer einer Schwingung ist?",
      optionen: ["Die Dauer $t$ über der Zahl $N$.", "Die Zahl $N$ über der Dauer $t$.", "Die Dauer $t$ über der Spannung."],
      richtig: 0,
      erklaerung: "Die Steigung sagt, wie viel oben je Schritt nach rechts dazukommt. Gesucht ist die Zeit, die je Schwingung dazukommt.",
    },
  ],
  setup: {
    start: { ...BASIS, kern: true, mu: MU_FREQUENZ, C: C_FREQUENZ, zeitbasis: 5e-4, ablesen: 3, anzahl: 1 },
    gesperrt: ["n", "kern", "R", "C", "U0", "schwingen", "betrieb", "ablesen"], schema: false, werkzeuge: ["oszilloskop", "tabelle", "auswertung"], auswertungen: ["t-N"], ergebnisVerbergen: true,
  },
  anzeigen: ["s4-stand"],
  ziel: { typ: "ergebnis", groesse: "f", wert: SCHWING_F_X, relTol: 0.04, einheit: "Hz", auswertung: "t-N", mindest: 4 },
  tipps: [
    "Das Standbild beginnt links in einem Maximum der blauen Kurve. Eine Schwingung ist zu Ende, wenn das nächste Maximum erreicht ist.",
    "Eine Zeit bekommst du aus der Zahl der Kästchen mal der Zeit pro Kästchen. Die Frequenz sagt, wie viele Schwingungen in eine Sekunde passen: $f = \\frac{1}{T}$.",
    "Die Steigung deiner Geraden ist $T$ in ms. Rechne in Sekunden um und bilde $f = \\frac{1}{T}$. Zum Beispiel gehört zu $T = 4\\,\\mathsf{ms} = 0{,}004\\,\\mathsf{s}$ die Frequenz $f = 250\\,\\mathsf{Hz}$.",
  ],
  fragen: { nachher: "Lies auch die Amplitude ab: Wie viele Kästchen hoch ist die blaue Kurve über der Mittellinie, und welche Spannung ist das?" },
  verstaendnis: {
    frage: "Du liest die Dauer auf ein Zehntel Kästchen genau ab. Warum wird $T$ genauer, wenn du über sechs statt über eine Schwingung abliest?",
    optionen: [
      "Der Ablesefehler verteilt sich auf sechs Schwingungen.",
      "Die Schwingungen werden mit der Zeit immer gleichmäßiger.",
      "Das Oszilloskop zeichnet bei längerer Dauer feinere Linien.",
    ],
    richtig: 0,
    erklaerung: "Am Ende liest du einmal ab, egal wie viele Schwingungen davor liegen. Dieser eine Fehler wird durch die Zahl der Schwingungen geteilt. Der Kreis und das Gerät ändern sich dabei nicht.",
  },
  kriterien: "Ergebnis innerhalb von 4 % von $f = 582\\,\\mathsf{Hz}$ aus mindestens vier Ablesungen mit verschiedenem $N$. Die Thomsonsche Gleichung wird nicht gebraucht. Typische Fehlvorstellungen: Die Periodendauer sei die Frequenz, oder Millisekunden seien ohne Umrechnen einzusetzen. Ablesetoleranz: ein Zehntel Kästchen, höchstens 2 % der Dauer.",
  musterloesung: { messreihe: [{ anzahl: 1, zeitbasis: 2e-4 }, { anzahl: 2, zeitbasis: 5e-4 }, { anzahl: 4, zeitbasis: 1e-3 }, { anzahl: 6, zeitbasis: 2e-3 }] },
};

const L_DAEMPFUNG: KursLevel = {
  id: "schwing-8-daempfung",
  titel: "Den aperiodischen Grenzfall finden",
  sim: "schwingkreis",
  lernziel: "Du erkennst, dass ein Widerstand die Schwingung dämpft und der Kreis ab dem Grenzwiderstand $R = 2 \\cdot \\sqrt{\\frac{L}{C}}$ nicht mehr schwingt (eA).",
  anknuepfung: "Bisher ging keine Energie verloren. Ein echter Aufbau hat aber Widerstand.",
  aufgabe: "Mit Widerstand klingt die Schwingung ab. Erhöhe ihn, bis die Spannung ohne jedes Hin und Her auf null sinkt. Der Widerstand soll dabei nur wenig größer sein als nötig.",
  ablauf: {
    tun: [{ titel: "Widerstand", text: "Erhöhe den Widerstand, bis die Spannung ohne Hin und Her auf null sinkt. Er soll nur wenig größer sein als nötig.", regler: ["R", "zeitbasis"], bild: "s4-oszi" }],
  },
  setup: { start: { ...BASIS, pendel: true, R: 20, zeitbasis: 5e-4 }, gesperrt: ["n", "kern", "C", "U0", "schwingen", "betrieb"], schema: false, werkzeuge: ["oszilloskop", "spulendaten"] },
  anzeigen: ["s4-oszi"],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "aperiodisch", ist: true, beschreibung: "Der Kreis schwingt nicht mehr" },
      { groesse: "R", wert: 133, tol: 10, beschreibung: "Der Widerstand ist nur wenig größer als nötig (höchstens etwa 20 Ω darüber)" },
    ],
  },
  tipps: [
    "Beobachte die Kurve, während du den Widerstand erhöhst. Die Amplitude sinkt immer schneller. Ab einem bestimmten Widerstand schwingt der Kreis nicht mehr.",
    "Am Schirm ist die Grenze schwer zu sehen. Welche Beziehung zwischen $R$, $L$ und $C$ markiert sie? Überlege, ob ein größeres $L$ oder ein größeres $C$ mehr Widerstand verlangt.",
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
  zusatz: true,
  lernziel: "Du erkennst an der abklingenden Kurve, dass ein Widerstand im Kreis die Periodendauer verlängert, und behebst den Fehler (eA).",
  anknuepfung: "Ein Widerstand dämpft die Schwingung. Er kann auch dafür sorgen, dass dein Sender die falsche Frequenz hat.",
  aufgabe: "Geplant sind $C = 2{,}0\\,\\mathsf{\\mu F}$ und die Spule mit 1000 Windungen ohne Kern, also $T = 0{,}77\\,\\mathsf{ms}$. Ein Zeitmessgerät hat an deinem Aufbau aber etwa $1{,}0\\,\\mathsf{ms}$ für eine Schwingung gemessen. Finde die Abweichung, stelle den Plan her und nenne den Fehler.",
  ablauf: {
    tun: [{ titel: "Fehler suchen", text: "Geplant sind $2{,}0\\,\\mathsf{\\mu F}$, 1000 Windungen ohne Kern und $T = 0{,}77\\,\\mathsf{ms}$. Gemessen: etwa $1{,}0\\,\\mathsf{ms}$. Finde die Abweichung und stelle den Plan her.", bild: "s4-oszi" }],
  },
  setup: { start: { ...BASIS, pendel: true, R: 80, zeitbasis: 5e-4 }, gesperrt: [], schema: false, werkzeuge: ["oszilloskop", "spulendaten"] },
  anzeigen: ["s4-oszi"],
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
    "Sieh dir die Kurve genau an: Schwingt sie mit gleicher Höhe weiter, oder werden die Ausschläge schnell kleiner? Was verrät das über die Energie?",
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
  anknuepfung: "Ein Sender strahlt auf seiner Frequenz. Jetzt drehen wir die Sache um: Was tut ein Kreis, wenn er von außen mit irgendeiner Frequenz angeregt wird?",
  aufgabe: "Ein Generator regt den Kreis an. Fahre mit seiner Frequenz $f$ durch den Bereich und stelle die Stelle ein, an der der Kreis am stärksten mitschwingt. Beobachte am Oszilloskop, wie die blaue Kurve gegen die grüne verschoben ist. Beide haben verschiedene Skalen: Vergleiche Höhen mit den Volt pro Kästchen.",
  ablauf: {
    tun: [
      { titel: "Resonanz", text: "Stelle die Frequenz des Generators so ein, dass der Kreis am stärksten mitschwingt.", regler: ["fG"], bild: "s4-res" },
      { titel: "Vergleichen", text: "Beobachte, wie die blaue Kurve gegen die grüne verschoben ist. Jede hat ihre eigene Skala, achte auf die Volt pro Kästchen.", regler: ["fG", "zeitbasis"], bild: "s4-oszi" },
    ],
  },
  setup: { start: { ...BASIS, pendel: true, betrieb: 1, R: 10, fG: 600, UG: 4, zeitbasis: 2e-4, ablesen: 1 }, gesperrt: ["n", "kern", "C", "R", "UG", "betrieb", "fBand", "ablesen"], schema: false, werkzeuge: ["oszilloskop", "spulendaten"] },
  anzeigen: ["s4-res", "s4-oszi"],
  ziel: {
    typ: "zustand",
    bedingungen: [{ groesse: "abstandResonanz", wert: 0, tol: 0.02, beschreibung: "Die Frequenz des Generators liegt höchstens 2 Prozent neben der Eigenfrequenz des Kreises" }],
  },
  tipps: [
    "In der Resonanz schwingt der Kondensator am stärksten mit. Fahre langsam durch die Frequenzen, beobachte den Schirm und notiere Messpunkte.",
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

/** Induktivität der Spule mit 500 Windungen und unbekanntem Kern (Soll des Resonanz-Messauftrags; steht in keinem Widget) */
export const SCHWING_L_RESONANZ = induktivitaet(500, true, MU_RESONANZ);
/** Frequenz des Generators, die ein Kind in der Resonanz einstellt (ganze Hertz) */
const fRes = (C: number) => Math.round(1 / (2 * Math.PI * Math.sqrt(SCHWING_L_RESONANZ * C)));

const L_EIGENFREQUENZ: KursLevel = {
  id: "schwing-12-resonanz-c",
  titel: "Eigenfrequenz und Kapazität: Messen mit Resonanz",
  sim: "schwingkreis",
  lernziel: "Du ermittelst mit einem Resonanzversuch, wie die Eigenfrequenz von der Kapazität abhängt, und bestimmst daraus die Induktivität der Spule (eA).",
  anknuepfung: "Am stärksten schwingt der Kreis bei seiner Eigenfrequenz. Damit kannst du sie messen, ganz ohne Oszilloskop-Kästchen.",
  aufgabe: "Wie hängt die Eigenfrequenz $f_{0}$ von der Kapazität ab? Untersuche es an dieser Spule mit unbekanntem Kern und bestimme ihre Induktivität $L$. Du hast den Generator, verschiedene Kondensatoren, die Messtabelle und die Auswertung. Am Oszilloskop hat jede Kurve ihre eigene Skala.",
  ablauf: {
    tun: [
      { titel: "Aufbau", text: "Stelle Widerstand, Amplitude und Zeit pro Kästchen so ein, wie du sie zum Messen brauchst.", regler: ["R", "UG", "zeitbasis"], bild: "s4-res" },
      { titel: "Messen", text: "Suche für mindestens fünf Kapazitäten die Frequenz mit der größten Amplitude am Kondensator. Tippe dort jeweils auf „Messwert übernehmen“.", regler: ["fBand", "fG", "C"], bild: "s4-res" },
    ],
    auswerten: "Bestimme die Induktivität $L$ aus der Steigung der Geraden. Es gilt $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$ und $f_{0} = \\frac{1}{T}$. Gib $L$ in $\\mathsf{mH}$ ein.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Woran erkennst du, dass der Generator die Eigenfrequenz trifft?",
      optionen: ["Die Amplitude am Kondensator ist am größten.", "Die Amplitude am Kondensator ist so groß wie am Generator.", "Die Frequenz am Regler ist möglichst groß."],
      richtig: 0,
      erklaerung: "In der Resonanz schwingt der Kondensator am stärksten mit. Gleich groß wie am Generator ist die Amplitude bei sehr kleinen Frequenzen, dort folgt der Kondensator einfach dem Generator.",
    },
    {
      frage: "Wie gehst du vor, um den Zusammenhang mit $C$ zu finden?",
      optionen: ["Für jedes $C$ suche ich die Frequenz mit der größten Amplitude.", "Ich lasse die Frequenz fest und ändere nur $C$, bis zum Schluss.", "Für jedes $C$ nehme ich eine andere Spule und eine andere Frequenz."],
      richtig: 0,
      erklaerung: "Zu jeder Kapazität gehört eine eigene Eigenfrequenz, die du suchen musst. Bei fester Frequenz bekommst du keine Zuordnung, und mit wechselnder Spule weißt du nicht, was gewirkt hat.",
    },
    {
      frage: "Was trägst du gegen $C$ auf, damit eine Ursprungsgerade entsteht?",
      optionen: ["Die Frequenz $f_{0}$, so wie gemessen.", "$\\frac{1}{f_{0}}$, also die Periodendauer.", "$\\frac{1}{f_{0}^{2}}$, den Kehrwert des Quadrats."],
      richtig: 2,
      erklaerung: "Die Periodendauer ist $\\frac{1}{f_{0}}$, und in $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$ steht $C$ unter der Wurzel. Gerade wird es erst, wenn die Wurzel durch Quadrieren verschwindet.",
    },
  ],
  setup: {
    start: { ...BASIS, pendel: true, betrieb: 1, n: 500, kern: true, mu: MU_RESONANZ, C: 1e-6, R: 10, fG: 600, UG: 4, zeitbasis: 5e-4, ablesen: 2 },
    gesperrt: ["n", "kern", "betrieb", "ablesen"], schema: false, werkzeuge: ["oszilloskop", "tabelle", "auswertung"], auswertungen: ["f-C"], ergebnisVerbergen: true,
  },
  anzeigen: ["s4-res", "s4-oszi"],
  ziel: { typ: "ergebnis", groesse: "L", wert: SCHWING_L_RESONANZ, relTol: 0.08, einheit: "H", anzeige: { einheit: "mH", faktor: 1000 }, auswertung: "f-C", mindest: 5 },
  tipps: [
    "Achte auf den Wert von $\\frac{\\hat{U}_{C}}{\\hat{U}_{G}}$ unter den Diagrammen, während du die Frequenz änderst. In welche Richtung wird er größer?",
    "Suche für jede Kapazität erst grob, dann in kleinen Schritten die Frequenz mit dem größten Wert. Übernimm sie in die Tabelle. Nimm mindestens fünf deutlich verschiedene Kapazitäten.",
    "Aus Thomson folgt $\\frac{1}{f_{0}^{2}} = 4\\pi^{2} \\cdot L \\cdot C$. Die Steigung $a$ der Geraden ist also $4\\pi^{2} \\cdot L$. Rechne um: $1\\,\\mathsf{\\frac{ms^{2}}{\\mu F}} = 1\\,\\mathsf{H}$. Eine Steigung von $0{,}30\\,\\mathsf{\\frac{ms^{2}}{\\mu F}}$ gäbe $L = 7{,}6\\,\\mathsf{mH}$.",
  ],
  fragen: { nachher: "Wie genau findest du die Frequenz mit der größten Amplitude? Du kannst die Resonanz auch an der Verschiebung der beiden Kurven erkennen: Welcher Weg ist genauer, und warum?" },
  verstaendnis: {
    frage: "Du vergrößerst den Widerstand stark und wiederholst die Messung. Was macht das mit deiner Unsicherheit?",
    optionen: [
      "Sie wird größer, denn der Gipfel wird flach und breit und ist schwerer zu treffen.",
      "Sie wird kleiner, denn mit mehr Widerstand schwingt der Kreis ruhiger und gleichmäßiger.",
      "Sie bleibt gleich, denn der Widerstand hat mit dem Gipfel der Kurve nichts zu tun.",
    ],
    richtig: 0,
    erklaerung: "Ein größerer Widerstand dämpft den Kreis. Die Resonanzkurve wird niedriger und breiter, viele Frequenzen geben fast denselben Wert. Ruhiger ist nicht genauer, und auf die Form des Gipfels wirkt der Widerstand sehr wohl.",
  },
  kriterien: "Ergebnis innerhalb von 8 % von $L = 18{,}8\\,\\mathsf{mH}$ (500 Windungen mit einem unbekannten Kern, Faktor 10). Die Resonanzkurve wird beim Messen nicht gezeichnet, nur die eigenen Messpunkte und der Wert bei der eingestellten Frequenz. Typische Fehlvorstellung: In der Resonanz sei die Kondensatorspannung so groß wie die Generatorspannung. Sie ist viel größer.",
  musterloesung: { messreihe: [5e-7, 1e-6, 2e-6, 3e-6, 5e-6].map((C) => ({ C, fG: fRes(C) })) },
};

/** Erklär-Level (Lese-Seiten mit kurzer Abschlussfrage); die Abbildungen und Widgets stehen im Register src/sim/erklaer/register.ts (Quelle: schwingkreis/erklaer.tsx) */
const ERKLAER_LEVEL: ErklaerLevel[] = [
  {
    art: "erklaeren",
    id: "schwing-e-aufbau",
    titel: "Aufbau, Periodendauer, Frequenz",
    lernziel: "Du beschreibst den Aufbau eines Schwingkreises und rechnest zwischen Periodendauer und Frequenz um.",
    anknuepfung: "Nach dem Umschalten ging die Spannung von selbst immer wieder hin und her.",
    bloecke: [
      { typ: "bild", bild: "schwingkreis-aufbau", unterschrift: "Das Schaltbild. Lege den Umschalter um und verfolge, welcher Weg geschlossen ist." },
      { typ: "text", text: "Ein Schwingkreis besteht aus einem Kondensator und einer Spule in einem Stromkreis. Das Netzgerät lädt nur den Kondensator auf. Danach trennt der Umschalter es ab.\nDer Kondensator entlädt sich, der Strom wächst. Ändert sich der Strom, erzeugt die Spule selbst eine Spannung, die dagegen wirkt (Selbstinduktion). Ist der Kondensator leer, treibt sie den Strom deshalb weiter.\nSo wird der Kondensator umgekehrt geladen. Dann läuft alles rückwärts, bis der Anfang wieder erreicht ist. Echte Kreise haben Widerstand, darum klingt die Schwingung langsam ab.\nDie Amplitude ist der größte Wert der Spannung, die Periodendauer $T$ die Zeit für eine ganze Schwingung. Die Frequenz $f$ sagt, wie viele Schwingungen in eine Sekunde passen.\nZwei Zahlen beschreiben die Bauteile: die Kapazität $C$ des Kondensators und die Induktivität $L$ der Spule. $L$ sagt, wie stark sich die Spule gegen Änderungen des Stroms wehrt." },
      { typ: "bild", bild: "schwingkreis-tisch", unterschrift: "So kann der Aufbau auf dem Tisch aussehen." },
      { typ: "bild", bild: "schwingkreis-frequenz", unterschrift: "Ändere Periodendauer und Amplitude. Zähle, wie viele ganze Schwingungen in zehn Millisekunden passen." },
      { typ: "formel", tex: "f = \\frac{1}{T}", text: "$f$ in Hertz, $T$ in Sekunden. Es gilt $1\\,\\mathsf{kHz} = 1000\\,\\mathsf{Hz}$ und $1\\,\\mathsf{ms} = 1000\\,\\mathsf{\\mu s}$. Zu $T = 4\\,\\mathsf{ms} = 0{,}004\\,\\mathsf{s}$ gehört $f = 250\\,\\mathsf{Hz}$." },
      { typ: "merke", text: "Ein Schwingkreis besteht aus Kondensator und Spule. Der Kondensator entlädt sich über die Spule, die durch Selbstinduktion den Strom weitertreibt und ihn umgekehrt auflädt. So pendeln Ladung und Strom hin und her. Die Periodendauer $T$ ist die Zeit für eine Schwingung, die Frequenz ist $f = \\frac{1}{T}$." },
    ],
    fragen: [
      {
        frage: "Eine Schwingung dauert $0{,}5\\,\\mathsf{ms}$. Wie groß ist die Frequenz?",
        optionen: ["$0{,}5\\,\\mathsf{kHz}$", "$2\\,\\mathsf{kHz}$", "$5\\,\\mathsf{kHz}$"],
        richtig: 1,
        erklaerung: "Rechne zuerst in Sekunden um und überlege, wie oft diese Zeit in eine Sekunde passt. Die Frequenz ist der Kehrwert der Periodendauer, nicht dieselbe Zahl.",
      },
      {
        frage: "Was passiert mit dem Netzgerät, während der Kreis schwingt?",
        optionen: ["Es treibt jede Schwingung einzeln an.", "Es ist abgetrennt und wirkt nicht mit.", "Es legt die Periodendauer fest."],
        richtig: 1,
        erklaerung: "Verfolge im Schaltbild, wohin der Umschalter führt. Beim Schwingen ist der Weg zum Netzgerät offen, es kann weder antreiben noch den Takt vorgeben.",
      },
    ],
    kriterien: "Aufbau, Amplitude, Periodendauer und Frequenz. Fehlvorstellung: Das Netzgerät treibe die Schwingung an oder bestimme ihren Takt.",
  },
  {
    art: "erklaeren",
    id: "schwing-e-abhaengig",
    titel: "Ablesen und vergleichen",
    lernziel: "Du liest Periodendauer und Amplitude am Oszilloskop ab und sagst, wie Kapazität und Induktivität die Schwingung verändern (gA).",
    anknuepfung: "Vierfache Kapazität hat die Schwingung langsamer gemacht. Ein Eisenkern in der Spule tut das auch. Halte fest, was dahintersteckt.",
    bloecke: [
      { typ: "text", text: "Am Schirm liest du Zeiten waagerecht ab. Mehrere Schwingungen zusammen liest du genauer ab als eine einzelne." },
      { typ: "formel", tex: "T = \\frac{\\text{Kästchen} \\cdot \\text{Zeit pro Kästchen}}{\\text{Zahl der Schwingungen}}", text: "Gezählt wird von einem Maximum bis zu einem späteren Maximum." },
      { typ: "text", text: "Spannungen liest du senkrecht ab. Die Amplitude reicht von der Mittellinie bis zum höchsten Punkt: Zahl der Kästchen mal Volt pro Kästchen." },
      { typ: "text", text: "Eine größere Kapazität $C$ fasst mehr Ladung. Eine größere Induktivität $L$ bremst jede Änderung des Stroms stärker. Beides macht die Schwingung langsamer." },
      { typ: "merke", text: "Periodendauer $T$ am Oszilloskop: Zahl der Kästchen mal Zeit pro Kästchen, geteilt durch die Zahl der Schwingungen. Amplitude: Kästchen von der Mittellinie bis zum höchsten Punkt mal Volt pro Kästchen. Größere Kapazität $C$ oder größere Induktivität $L$ der Spule machen die Schwingung langsamer. Vierfaches $C$ gibt doppeltes $T$." },
    ],
    fragen: [
      {
        frage: "Die Kurve reicht $3$ Kästchen über die Mittellinie und $3$ Kästchen darunter. Ein Kästchen steht für $2\\,\\mathsf{V}$. Wie groß ist die Amplitude?",
        optionen: ["$3\\,\\mathsf{V}$", "$6\\,\\mathsf{V}$", "$12\\,\\mathsf{V}$"],
        richtig: 1,
        erklaerung: "Die Amplitude zählt von der Mittellinie bis zum höchsten Punkt, nicht vom tiefsten bis zum höchsten. Und jedes Kästchen muss noch mit seinen Volt malgenommen werden.",
      },
      {
        frage: "Du ersetzt die Spule durch eine mit größerer Induktivität $L$. Der Kondensator bleibt. Was geschieht mit der Frequenz $f$?",
        optionen: ["Sie wird größer.", "Sie wird kleiner.", "Sie bleibt gleich."],
        richtig: 1,
        erklaerung: "Die Spule bremst Änderungen des Stroms dann stärker. Überlege, was das für die Dauer einer Schwingung bedeutet und wie viele davon noch in eine Sekunde passen.",
      },
    ],
    kriterien: "Sicherung für alle: $T$ und Amplitude aus dem Schirmbild, Einfluss von $C$ und $L$ qualitativ. Fehlvorstellung: Die Amplitude reiche vom tiefsten bis zum höchsten Punkt.",
  },
  {
    art: "erklaeren",
    id: "schwing-e-resonanz",
    titel: "Resonanz: So fischt der Empfänger einen Sender heraus",
    lernziel: "Du beschreibst, wie man eine Resonanzkurve aufnimmt, und erklärst, warum ein Empfänger damit einen Sender auswählt (eA).",
    anknuepfung: "Bei einer ganz bestimmten Frequenz hat der Kreis heftig mitgeschwungen, sonst kaum.",
    bloecke: [
      { typ: "text", text: "So entsteht eine Resonanzkurve: Ein Sinusgenerator regt den Kreis an. Du stellst nacheinander viele Frequenzen ein, misst jedes Mal die Amplitude am Kondensator und trägst sie über der Frequenz auf." },
      { typ: "bild", bild: "schwingkreis-generator", unterschrift: "Der Versuch: Der Sinusgenerator liegt mit im Kreis, das Oszilloskop zeigt seine Spannung und die am Kondensator." },
      { typ: "bild", bild: "schwingkreis-resonanz", unterschrift: "Stelle den Widerstand ein. Beobachte Höhe, Breite und Lage des Gipfels." },
      { typ: "text", text: "Am höchsten ist die Kurve, wenn der Generator die Eigenfrequenz des Kreises trifft. Dann schwingt der Strom im Takt mit dem Generator. Dieser führt deshalb die ganze Zeit Energie zu." },
      { typ: "text", text: "Ein Empfänger wird von vielen Sendern zugleich angeregt. Er schwingt nur bei dem stark mit, dessen Frequenz zu seinem $L$ und $C$ passt. Echte Sender liegen oft bei Megahertz, unser Modell bei Kilohertz." },
      { typ: "formel", tex: "f_{0} = \\frac{1}{2\\pi \\cdot \\sqrt{L \\cdot C}}", text: "Eigenfrequenz des Kreises mit der Induktivität $L$ und der Kapazität $C$. Bei kleinem Widerstand liegt dort die Resonanz." },
      { typ: "merke", text: "Eine Resonanzkurve zeigt die Amplitude über der Anregungsfrequenz. Sie ist bei der Eigenfrequenz $f_{0} = \\frac{1}{2\\pi \\cdot \\sqrt{L \\cdot C}}$ am größten. In der Resonanz hinkt die Kondensatorspannung der Generatorspannung um eine Viertelperiode nach, der Strom schwingt im Takt mit dem Generator. Mehr Widerstand macht den Gipfel niedriger und breiter. Ein Empfänger wird auf einen Sender abgestimmt, indem man die Kapazität $C$ ändert." },
    ],
    fragen: [
      {
        frage: "Ein Empfänger soll statt eines Senders einen mit höherer Frequenz empfangen. Was tust du mit der Kapazität $C$ seines Schwingkreises?",
        optionen: ["Die Kapazität verkleinern.", "Die Kapazität vergrößern.", "Nichts, die Spule regelt das selbst."],
        richtig: 0,
        erklaerung: "Sieh dir an, wo $C$ in der Formel für die Eigenfrequenz steht. Größeres $C$ senkt die Eigenfrequenz, und die Spule ändert sich nicht von allein.",
      },
      {
        frage: "Zwei Sender liegen dicht nebeneinander. Welcher Empfängerkreis trennt sie besser?",
        optionen: ["Einer mit kleinem Widerstand.", "Einer mit großem Widerstand.", "Beide trennen gleich gut."],
        richtig: 0,
        erklaerung: "Vergleiche im Bild die Breite des Gipfels. Ein breiter Gipfel lässt beide Sender fast gleich stark mitschwingen.",
      },
    ],
    kriterien: "Experiment zur Resonanzkurve beschreiben. Echte Rundfunksender liegen im Bereich von Kilohertz bis Megahertz, das Modell arbeitet bei wenigen Kilohertz. Fehlvorstellung: Der Kreis schwinge bei jeder Anregung mit seiner eigenen Frequenz; eingeschwungen folgt er dem Generator.",
  },
  {
    art: "erklaeren",
    id: "schwing-e-thomson",
    titel: "Die thomsonsche Gleichung",
    lernziel: "Du erklärst, warum die Periodendauer des Schwingkreises mit $\\sqrt{L}$ und $\\sqrt{C}$ wächst, und wendest $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$ an.",
    anknuepfung: "Du hast vorhergesagt und gesehen: Mit vierfacher Kapazität wird die Periodendauer nur doppelt so groß.",
    bloecke: [
      { typ: "text", text: "Zwei Bauteile bestimmen, wie schnell die Ladung hin und her pendelt.\nEin Kondensator mit großer Kapazität $C$ fasst bei gleicher Spannung mehr Ladung. Sie braucht länger, bis sie abgeflossen ist.\nEine Spule mit großer Induktivität $L$ wehrt sich stärker gegen jede Änderung des Stroms. Auch das macht die Schwingung langsamer." },
      { typ: "text", text: "Wie stark $L$ und $C$ wirken, sagt die thomsonsche Schwingungsgleichung:" },
      { typ: "formel", tex: "T = 2\\pi \\cdot \\sqrt{L \\cdot C}", text: "$T$ ist die Periodendauer in $\\mathsf{s}$, $L$ die Induktivität der Spule in $\\mathsf{H}$, $C$ die Kapazität in $\\mathsf{F}$. Sie gilt für einen Kreis ohne Widerstand." },
      { typ: "formel", tex: "f = \\frac{1}{2\\pi \\cdot \\sqrt{L \\cdot C}}", text: "Die Eigenfrequenz $f = \\frac{1}{T}$ in $\\mathsf{Hz}$. Zum Beispiel geben $20\\,\\mathsf{mH}$ und $5\\,\\mathsf{\\mu F}$ die Periodendauer $2\\,\\mathsf{ms}$, also $f = 500\\,\\mathsf{Hz}$." },
      { typ: "bild", bild: "schwingkreis-thomson", unterschrift: "Wähle die Spule und stelle die Kapazität ein. Die gestrichelte Kurve dient zum Vergleich. Beobachte, wie $T$ wächst, wenn $C$ oder $L$ größer wird." },
      { typ: "merke", text: "Für den Schwingkreis gilt die thomsonsche Gleichung $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$. Die Frequenz ist $f = \\frac{1}{T}$. Vervierfachst du die Kapazität $C$ oder die Induktivität $L$, wird $T$ doppelt so groß. Die Anfangsspannung ändert $T$ nicht." },
    ],
    fragen: [
      {
        frage: "Du lädst den Kondensator statt auf $6\\,\\mathsf{V}$ auf $12\\,\\mathsf{V}$ und lässt ihn über dieselbe Spule schwingen. Was geschieht mit der Periodendauer?",
        optionen: [
          "Sie wird doppelt so groß, denn es ist doppelt so viel Ladung auf dem Kondensator.",
          "Sie bleibt gleich, denn $T$ hängt nur von $L$ und $C$ ab.",
          "Sie wird halb so groß, denn bei höherer Spannung fließt der Strom schneller.",
        ],
        richtig: 1,
        erklaerung: "In $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$ kommt die Spannung nicht vor. Doppelte Spannung bedeutet doppelte Ladung und doppelten Strom. Die Zeit für Hin und Zurück bleibt dabei gleich. Die Schwingung wird höher, nicht schneller.",
      },
      {
        frage: "Eine Schwingung hat die Periodendauer $T = 1{,}0\\,\\mathsf{ms}$. Du ersetzt den Kondensator durch einen mit neunfacher Kapazität. Wie lang ist die Periodendauer jetzt?",
        optionen: ["$9{,}0\\,\\mathsf{ms}$", "$3{,}0\\,\\mathsf{ms}$", "$0{,}33\\,\\mathsf{ms}$"],
        richtig: 1,
        erklaerung: "Die Kapazität steht unter der Wurzel. Mit dem Neunfachen von $C$ wird $T$ mit $\\sqrt{9} = 3$ multipliziert, also $3{,}0\\,\\mathsf{ms}$. Neun Millisekunden wären ein Wachstum im selben Verhältnis wie $C$. Mehr Kapazität macht die Schwingung nicht schneller, sondern langsamer.",
      },
    ],
    kriterien: "Anschluss an die Vorhersage zur vierfachen Kapazität. Verlangt ist, die Gleichung zu nennen und anzuwenden; eine Herleitung nicht. Die Umrechnung von Millihenry und Mikrofarad in Grundeinheiten ist eine häufige Fehlerquelle.",
  },
  {
    art: "erklaeren",
    id: "schwing-e-auswertung",
    zusatz: true,
    titel: "Vom Schirm zur Induktivität",
    lernziel: "Du beschreibst, wie man $T$ am Oszilloskop abliest und aus einer Messreihe die Induktivität bestimmt (eA).",
    anknuepfung: "Du hast eine unbekannte Induktivität gemessen. Halte den Weg fest: Du kannst ihn für jede Spule wieder gehen.",
    bloecke: [
      { typ: "text", text: "Zuerst liest du die Periodendauer ab. Über mehrere Schwingungen geht das genauer, weil sich der Ablesefehler auf alle verteilt." },
      { typ: "formel", tex: "T = \\frac{\\text{Kästchen} \\cdot \\text{Zeit pro Kästchen}}{\\text{Zahl der Schwingungen}}", text: "Gezählt wird von einem Maximum bis zu einem späteren Maximum." },
      { typ: "text", text: "Dann misst du $T$ für mehrere Kapazitäten. Quadrierst du die thomsonsche Gleichung, wird aus der Kurve eine Gerade." },
      { typ: "formel", tex: "T^{2} = 4\\pi^{2} \\cdot L \\cdot C", text: "Trägst du $T^{2}$ gegen $C$ auf, ist das eine Ursprungsgerade mit der Steigung $a = 4\\pi^{2} \\cdot L$." },
      { typ: "formel", tex: "L = \\frac{a}{4\\pi^{2}} \\qquad C = \\frac{T^{2}}{4\\pi^{2} \\cdot L}", text: "Nach $L$ oder $C$ umgestellt. Rechne in $\\mathsf{s}$, $\\mathsf{H}$ und $\\mathsf{F}$." },
      { typ: "merke", text: "Periodendauer am Oszilloskop: Kästchen mal Zeit pro Kästchen, geteilt durch die Zahl der Schwingungen. Unbekannte Induktivität: $T^{2}$ gegen $C$ auftragen. Die Ursprungsgerade hat die Steigung $a = 4\\pi^{2} \\cdot L$, also $L = \\frac{a}{4\\pi^{2}}$." },
    ],
    fragen: [
      {
        frage: "Drei Schwingungen nehmen $6$ Kästchen ein, die Zeit pro Kästchen ist $0{,}5\\,\\mathsf{ms}$. Wie groß ist $T$?",
        optionen: ["$3{,}0\\,\\mathsf{ms}$", "$1{,}0\\,\\mathsf{ms}$", "$2{,}0\\,\\mathsf{ms}$"],
        richtig: 1,
        erklaerung: "Rechne zuerst die Zeit für alle Kästchen aus. Sie gehört zu drei Schwingungen, nicht zu einer.",
      },
    ],
    kriterien: "Sichert das Vorgehen des Messauftrags für die Wiederholung: Ablesen über mehrere Perioden, Linearisierung, Umstellen nach $L$ und $C$.",
  },
  {
    art: "erklaeren",
    id: "schwing-e-energie",
    titel: "Die Energie pendelt hin und her",
    lernziel: "Du erklärst, wie die Energie im Schwingkreis zwischen dem elektrischen Feld des Kondensators und dem Magnetfeld der Spule wechselt, und beschreibst eine ganze Periode.",
    anknuepfung: "Nach einer Viertelperiode war die Spannung null, und trotzdem war die Energie nicht weg.",
    bloecke: [
      { typ: "text", text: "Ein geladener Kondensator hat zwischen seinen Platten ein elektrisches Feld, ein Strom in der Spule ein Magnetfeld. In beiden Feldern steckt Energie." },
      { typ: "text", text: "Ähnlich ist es beim Federpendel, einem Klotz an einer Feder. Dort wechselt die Energie zwischen gespannter Feder und bewegtem Klotz." },
      { typ: "formel", tex: "E_{\\mathrm{el}} = \\frac{1}{2} \\cdot C \\cdot U^{2}", text: "Energie im elektrischen Feld. $C$ ist die Kapazität, $U$ die Spannung am Kondensator." },
      { typ: "formel", tex: "E_{\\mathrm{mag}} = \\frac{1}{2} \\cdot L \\cdot I^{2}", text: "Energie im Magnetfeld. $L$ ist die Induktivität, $I$ die Stromstärke." },
      { typ: "bild", bild: "schwingkreis-phasen", unterschrift: "Stelle die Zeit in Achteln der Periodendauer ein. Links siehst du die Felder und den Strom, rechts die beiden Energien und ihre Summe." },
      { typ: "text", text: "Der Kondensator entlädt sich, der Strom wächst. Nach einer Viertelperiode steckt alles im Magnetfeld.\nDie Spule lässt den Strom nicht abrupt enden. Er fließt weiter und lädt den Kondensator umgekehrt auf." },
      { typ: "merke", text: "Die Energie wechselt zwischen dem elektrischen Feld des Kondensators und dem Magnetfeld der Spule. Ohne Widerstand bleibt die Summe $E_{\\mathrm{el}} + E_{\\mathrm{mag}} = \\frac{1}{2} \\cdot C \\cdot U_{0}^{2}$ gleich, dabei ist $U_{0}$ die Anfangsspannung. Die Energie pendelt doppelt so schnell hin und her wie Spannung und Strom." },
    ],
    fragen: [
      {
        frage: "Wie oft ist die Energie $E_{\\mathrm{el}}$ im Kondensator während einer ganzen Periode am größten?",
        optionen: ["Einmal, am Anfang der Periode.", "Zweimal, bei voller Ladung mit beiden Vorzeichen.", "Viermal, immer wenn der Strom null ist."],
        richtig: 1,
        erklaerung: "$E_{\\mathrm{el}}$ hängt von $U^{2}$ ab, das Vorzeichen spielt keine Rolle. Der Kondensator ist am Anfang und nach einer halben Periode voll geladen, einmal oben und einmal unten positiv. Der Strom ist dann beide Male null, aber in einer Periode ist er nur zweimal null und nicht viermal.",
      },
      {
        frage: "Du lädst den Kondensator statt auf $U_{0}$ auf die doppelte Spannung $2 \\cdot U_{0}$. Wie ändert sich die Gesamtenergie im Kreis?",
        optionen: ["Sie wird doppelt so groß.", "Sie wird viermal so groß.", "Sie bleibt gleich, nur die Periodendauer ändert sich."],
        richtig: 1,
        erklaerung: "Die Energie ist $\\frac{1}{2} \\cdot C \\cdot U_{0}^{2}$. Die Spannung steht im Quadrat, also wird mit $2 \\cdot U_{0}$ aus der Energie das Vierfache. Die Periodendauer bleibt dabei gleich, sie hängt nicht von der Spannung ab.",
      },
    ],
    kriterien: "Anschluss an das Level „Vorhersage: Wo steckt die Energie?“ (Energie im Magnetfeld, wenn $U = 0$) mit dem vollständigen Zyklus. Das Widget zeigt in acht Schritten Ladung, Strom, beide Energien und ihre Summe. Zählpfeil und Vorzeichen sind hier bewusst nur als tatsächliche Stromrichtung dargestellt, die Vorzeichenkonvention folgt im Level „Spannung und Strom sind eine Viertelperiode versetzt“. Das Level „Vorhersage: Eisenkern und Federpendel“ folgt direkt.",
  },
  {
    art: "erklaeren",
    id: "schwing-e-phase",
    titel: "Spannung und Strom sind eine Viertelperiode versetzt",
    lernziel: "Du beschreibst Spannung und Strom im Schwingkreis als zwei Kurven, die um eine Viertelperiode gegeneinander verschoben sind, und erklärst die Verschiebung mit der Energie.",
    anknuepfung: "Strom und Spannung entsprechen Geschwindigkeit und Auslenkung. Wie das zeitlich zusammenspielt, zeigen zwei Kurven.",
    bloecke: [
      { typ: "text", text: "Am Federpendel gilt für den Klotz mit der Masse $m$ und der Federhärte $D$ eine Gleichung. Im Kreis ohne Widerstand hat die Ladung $Q$ genau dieselbe Form:" },
      { typ: "formel", tex: "L \\cdot \\ddot{Q} + \\frac{1}{C} \\cdot Q = 0", text: "Wie $m \\cdot \\ddot{x} + D \\cdot x = 0$ beim Federpendel. $L$ entspricht $m$, $\\frac{1}{C}$ entspricht $D$, $Q$ der Auslenkung $x$. $\\ddot{Q}$ ist die zweite Ableitung der Ladung nach der Zeit: Sie sagt, wie schnell sich die Stromstärke ändert." },
      { typ: "bild", bild: "schwingkreis-kurven", unterschrift: "Verschiebe die Zeitmarke. Blau ist die Spannung am Kondensator, orange der Strom." },
      { typ: "text", text: "Der Kondensator ist am Anfang voll geladen, es fließt noch kein Strom. Die Spannung startet beim Höchstwert, der Strom bei null." },
      { typ: "formel", tex: "U(t) = U_{0} \\cdot \\cos(\\omega_{0} \\cdot t) \\qquad I(t) = -I_{0} \\cdot \\sin(\\omega_{0} \\cdot t)", text: "$U_{0}$ und $I_{0}$ sind die größten Werte, $\\omega_{0} = \\frac{1}{\\sqrt{L \\cdot C}}$ ist die Eigenkreisfrequenz, $t$ die Zeit. Der Strom zählt positiv, wenn er den Kondensator oben positiv auflädt." },
      { typ: "merke", text: "Spannung und Strom sind um eine Viertelperiode gegeneinander verschoben. Ist der Betrag der Spannung am größten, ist der Strom null. Ist die Spannung null, ist der Betrag des Stroms am größten. Induktivität $L$, $\\frac{1}{C}$ und Ladung entsprechen beim Federpendel Masse, Federhärte und Auslenkung." },
    ],
    fragen: [
      {
        frage: "Die Spannung am Kondensator hat gerade ihren größten Wert. Was gilt für den Strom?",
        optionen: [
          "Der Strom ist auch am größten, denn beide schwingen im Gleichtakt.",
          "Der Strom ist null und kehrt gleich seine Richtung um.",
          "Der Strom ist null, denn der Kondensator hat keine Ladung mehr.",
        ],
        richtig: 1,
        erklaerung: "Die Spannung ist am größten, wenn der Kondensator voll geladen ist. Dann ist die ganze Energie im elektrischen Feld und es fließt kein Strom. Einen Augenblick später beginnt der Kondensator, sich zu entladen. Leer ist er dagegen, wenn die Spannung null ist, und dann ist der Strom am größten.",
      },
      {
        frage: "Die Periodendauer ist $T = 0{,}80\\,\\mathsf{ms}$. Wie viel Zeit liegt zwischen einem Maximum der Spannung und dem nächsten Zeitpunkt, an dem der Betrag der Stromstärke am größten ist?",
        optionen: ["$0{,}10\\,\\mathsf{ms}$", "$0{,}20\\,\\mathsf{ms}$", "$0{,}40\\,\\mathsf{ms}$"],
        richtig: 1,
        erklaerung: "Der Strom ist eine Viertelperiode gegen die Spannung versetzt: $\\frac{T}{4} = \\frac{0{,}80\\,\\mathsf{ms}}{4} = 0{,}20\\,\\mathsf{ms}$. Nach $0{,}40\\,\\mathsf{ms}$, einer halben Periode, ist der Betrag der Spannung wieder am größten, nur mit umgekehrtem Vorzeichen. Der Strom ist dort null.",
      },
    ],
    kriterien: "Vertiefung nach dem Level „Vorhersage: Eisenkern und Federpendel“ (Zuordnung $U_{C}$ zu $x$, $I$ zu $v$). Vorzeichen: $I$ zählt als Ladestrom des Kondensators, so wie das Oszilloskop in der Simulation ihn zeigt. Am Federpendel eilt die Geschwindigkeit der Auslenkung um eine Viertelperiode voraus. Die Phase bei erzwungener Schwingung folgt im Level „Resonanz finden und die Phase deuten“.",
  },
  {
    art: "erklaeren",
    id: "schwing-e-daempfung",
    titel: "Warum klingt die Schwingung ab?",
    lernziel: "Du erklärst, wie ein Widerstand die Schwingung dämpft, beschreibst die Einhüllende $U_{0} \\cdot e^{-\\delta \\cdot t}$ und erklärst, warum der Kreis ab $R_{\\mathrm{krit}}$ nicht mehr schwingt.",
    anknuepfung: "Du hast den Widerstand erhöht, bis der Kreis nicht mehr schwang.",
    bloecke: [
      { typ: "text", text: "Ein Widerstand wandelt elektrische Energie in Wärme um, so wie Reibung beim Federpendel. Mit jeder Schwingung bleibt weniger übrig.\nDie Amplitude sinkt in gleichen Zeiten um den gleichen Anteil. Das ist eine e-Funktion:" },
      { typ: "formel", tex: "U_{\\mathrm{max}}(t) = U_{0} \\cdot e^{-\\delta \\cdot t} \\qquad \\delta = \\frac{R}{2 \\cdot L}", text: "$U_{\\mathrm{max}}(t)$ ist die Höhe der Einhüllenden zur Zeit $t$, $U_{0}$ die Anfangsspannung, $\\delta$ die Abklingkonstante, $R$ der Widerstand, $L$ die Induktivität." },
      { typ: "bild", bild: "schwingkreis-daempfung", unterschrift: "Stelle den Widerstand ein. Beobachte Einhüllende und Periodendauer und finde die Stelle, an der die Schwingung aufhört." },
      { typ: "text", text: "Mit Widerstand dauert eine Schwingung außerdem etwas länger als nach Thomson. Wird der Widerstand groß genug, gibt es gar keine Schwingung mehr." },
      { typ: "formel", tex: "R_{\\mathrm{krit}} = 2 \\cdot \\sqrt{\\frac{L}{C}}", text: "Grenzwiderstand (aperiodischer Grenzfall): Ab hier sinkt die Spannung ohne Hin und Her auf null. $C$ ist die Kapazität." },
      { typ: "merke", text: "Der Widerstand wandelt Schwingungsenergie in Wärme um. Die Amplitude nimmt exponentiell ab, wie $e^{-\\delta \\cdot t}$ mit $\\delta = \\frac{R}{2 \\cdot L}$. Ab $R_{\\mathrm{krit}} = 2 \\cdot \\sqrt{\\frac{L}{C}}$ schwingt der Kreis nicht mehr." },
    ],
    fragen: [
      {
        frage: "Du verdoppelst den Widerstand eines schwach gedämpften Kreises. Was geschieht mit der Einhüllenden?",
        optionen: [
          "Sie sinkt doppelt so schnell, denn $\\delta$ ist proportional zu $R$.",
          "Sie sinkt halb so schnell, denn mehr Widerstand bremst auch das Abklingen.",
          "Sie bleibt gleich, nur die Periodendauer ändert sich.",
        ],
        richtig: 0,
        erklaerung: "Aus $\\delta = \\frac{R}{2 \\cdot L}$ folgt: Doppeltes $R$ gibt doppeltes $\\delta$. Die Einhüllende $U_{0} \\cdot e^{-\\delta \\cdot t}$ fällt dann doppelt so steil. Mehr Widerstand wandelt mehr Energie in Wärme um, die Schwingung stirbt schneller. Dass sich auch die Periodendauer ein wenig ändert, ist eine zweite Folge, sie betrifft die Einhüllende nicht.",
      },
      {
        frage: "Du vervierfachst die Kapazität des Kondensators, die Spule bleibt gleich. Wie ändert sich der Grenzwiderstand $R_{\\mathrm{krit}} = 2 \\cdot \\sqrt{\\frac{L}{C}}$?",
        optionen: ["Er wird viermal so groß.", "Er wird halb so groß.", "Er bleibt gleich."],
        richtig: 1,
        erklaerung: "$C$ steht im Nenner unter der Wurzel. Mit dem Vierfachen von $C$ wird der Bruch $\\frac{L}{C}$ viermal kleiner und die Wurzel halb so groß. Der Grenzwiderstand halbiert sich. Der Kreis hört also schon bei einem kleineren Widerstand auf zu schwingen.",
      },
    ],
    kriterien: "Erklärung zum Level „Den aperiodischen Grenzfall finden“ und Vorbereitung auf das Level „Fehlersuche: Die Periodendauer ist zu lang“ (mit Widerstand ist $T$ länger als nach Thomson). Die Einhüllende und $\\delta = \\frac{R}{2 \\cdot L}$ sind eA, das Widget zeigt Schwingfall, Grenzfall und Kriechfall mit $L = 7{,}5\\,\\mathsf{mH}$ und $C = 2\\,\\mathsf{\\mu F}$ ($R_{\\mathrm{krit}} \\approx 122{,}5\\,\\Omega$). Die Fragen sind neu, das Level „Vorhersage: Wo steckt die Energie?“ fragt ebenfalls nach der Wärme am Widerstand.",
  },
];

const erkl = (id: string) => ERKLAER_LEVEL.find((l) => l.id === id)!;

/** alle Level; die ersten beiden bleiben an ihrer Stelle (Selbsttest der Simulation greift darauf zu) */
export const SCHWING_LEVEL: KursLevel[] = [
  L_PERIODE, L_INDUKTIVITAET, L_AUSLOESEN, L_VORHERSAGE_C, L_ENERGIE, L_ANALOGIE, L_MESSREIHE, L_DAEMPFUNG, L_FEHLERSUCHE, L_RESONANZ, L_ABLESEN, L_EIGENFREQUENZ, L_FREQUENZ,
];

/** Der Kurs zur Frage, wie man einen Sender einstellt: zwei Kapitel für alle, zwei für erhöhtes Niveau */
export const KURS: KursDef = {
  beschreibung: "Du untersuchst, was in einem Sender schwingt und wie du seine Frequenz festlegst.",
  leitfrage: "Wie stellt man einen Sender auf seine Frequenz ein?",
  antwort: "Im Sender schwingt ein Kreis aus Kondensator und Spule: Ladung und Strom pendeln hin und her, mit der Frequenz $f = \\frac{1}{T}$. Wie schnell das geht, legen die Kapazität $C$ und die Induktivität $L$ fest: Mehr davon macht die Schwingung langsamer. Für eine andere Frequenz änderst du eines der beiden Bauteile und prüfst $T$ am Oszilloskop.",
  kapitel: [
    {
      id: "schwing-thomson",
      titel: "Was schwingt im Sender?",
      lernziel: "Du baust eine Schwingung auf, beschreibst den Schwingkreis und misst Periodendauer und Frequenz am Oszilloskop (gA).",
      frage: "Was passiert in einem Kreis aus Kondensator und Spule?",
      fazit: "Ladung und Strom pendeln hin und her, mit fester Periodendauer $T$ und der Frequenz $f = \\frac{1}{T}$. Vierfache Kapazität verdoppelt $T$, auch eine größere Induktivität der Spule macht die Schwingung langsamer. Die Frequenz eines unbekannten Kreises misst du am Oszilloskop.",
      level: [L_AUSLOESEN, erkl("schwing-e-aufbau"), L_ABLESEN, L_VORHERSAGE_C, erkl("schwing-e-abhaengig"), L_FREQUENZ],
    },
    {
      id: "schwing-einstellen",
      titel: "Die Frequenz berechnen",
      niveau: "eA",
      lernziel: "Du nennst die thomsonsche Gleichung, stellst eine Periodendauer gezielt ein und bestimmst eine unbekannte Induktivität (eA).",
      frage: "Wie rechnest du vorher aus, welche Frequenz entsteht?",
      fazit: "Kapazität und Induktivität legen die Frequenz fest: $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$. Damit stellst du einen Sender ein. Offen ist, was dabei hin und her wandert und ob die Schwingung ewig weitergeht.",
      level: [erkl("schwing-e-thomson"), L_PERIODE, L_INDUKTIVITAET, erkl("schwing-e-auswertung"), L_MESSREIHE],
    },
    {
      id: "schwing-energie",
      titel: "Energie und Dämpfung",
      lernziel: "Du beschreibst die Energieumwandlungen wie beim Federpendel und erklärst, wie ein Widerstand die Schwingung dämpft (eA).",
      frage: "Wohin geht die Energie, während der Kreis schwingt?",
      fazit: "Die Energie pendelt zwischen den Feldern, ein Widerstand macht daraus nach und nach Wärme. Offen ist, was passiert, wenn ein Generator ständig Energie nachliefert.",
      niveau: "eA",
      level: [L_ENERGIE, erkl("schwing-e-energie"), L_ANALOGIE, erkl("schwing-e-phase"), L_DAEMPFUNG, erkl("schwing-e-daempfung"), L_FEHLERSUCHE],
    },
    {
      id: "schwing-resonanz",
      titel: "Resonanz",
      lernziel: "Du nimmst eine Resonanzkurve auf und ermittelst damit, wie die Eigenfrequenz von der Kapazität abhängt (eA).",
      frage: "Wie findet ein Empfänger genau einen Sender?",
      fazit: "Ein angeregter Kreis schwingt bei seiner Eigenfrequenz am stärksten. So wählt ein Empfänger den Sender aus, auf den sein $L$ und $C$ abgestimmt sind. Der Sender legt seine Frequenz mit denselben Größen fest.",
      niveau: "eA",
      level: [L_RESONANZ, erkl("schwing-e-resonanz"), L_EIGENFREQUENZ],
    },
  ],
};
