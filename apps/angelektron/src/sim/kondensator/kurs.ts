// Kurs „Der Plattenkondensator“ (Plan, Abschnitt S5): vier Kapitel, elf Level.
//   1 Wovon hängt C ab? (gA): Vorhersage Plattenabstand, C auf einen Wert bringen (mehrere Wege), Vorhersage Dielektrikum bei angeschlossener Quelle
//   2 Quelle angeschlossen oder getrennt (gA): Plattenabstand bei getrennter Quelle, Vorhersage Dielektrikum bei getrennter Quelle
//   3 Feld und Energie (gA, eA): Probeladung am Faden, Kraft auf die Probeladung am Gradbogen messen, Vorhersage Energie im Feld
//   4 Messen (eA): Ablesen üben (Q am Zeigerinstrument), Kontrollreihe „Welche Größe ändert C nicht?“, ε_r des Materials X aus C gegen 1/d (Fläche und Spannung frei, Wächter in der Auswertung)
// Jedes Level hat Lernziel, drei Tipps (vom Allgemeinen zum Konkreten, der dritte zeigt den Rechenweg und nie den Zahlwert), Verständnisfrage und eine Musterlösung,
// die der Selbsttest gegen das Ziel prüft. Ziel-Beschreibungen ohne $…$: sie erscheinen auch in der Rückmeldung als reiner Text.
import type { KursDef, KursLevel } from "../kern/kurs";
import { K, kraftProbe, normalisiere } from "./physik";

/** ε_r von „Material X“ (Soll des Ergebnislevels) */
export const MATERIAL_X = K.eps[2];

/** Grundaufbau: Luft, 5 mm, 250 cm², 200 V, Quelle angeschlossen, ohne Probeladung */
const BASIS = { d: 5e-3, A: 2.5e-2, eps: 1, einschub: 1, Uq: 200, getrennt: false, probe: false };
/** Grundaufbau mit auf 100 V geladenen und dann getrennten Platten */
const GETRENNT = { ...BASIS, Uq: 100, getrennt: true };

const L_GETRENNT: KursLevel = {
  id: "kond-2-getrennt",
  titel: "Plattenabstand bei getrennter Quelle",
  sim: "kondensator",
  lernziel: "Du erkennst, dass bei getrennter Quelle die Ladung gleich bleibt und die Spannung mit dem Plattenabstand wächst (gA).",
  aufgabe: "Die Platten wurden mit $100\\,\\mathsf{V}$ geladen und dann von der Quelle getrennt. Vergrößere den Plattenabstand, bis zwischen den Platten $200\\,\\mathsf{V}$ liegen. Schau dir im Schema an, was mit den Ladungen auf den Platten passiert.",
  setup: { start: { ...GETRENNT, d: 4e-3, probe: true }, gesperrt: ["Uq", "A", "eps", "einschub", "getrennt"], schema: true, werkzeuge: ["schema"] },
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "getrennt", ist: true, beschreibung: "Die Quelle ist getrennt" },
      { groesse: "U", wert: 200, tol: 5, beschreibung: "Zwischen den Platten liegen 200 V (auf 5 V genau)" },
    ],
  },
  tipps: [
    "Die Quelle ist getrennt, also kann keine Ladung zu den Platten oder von ihnen weg. Was bleibt dann gleich?",
    "Die Ladung $Q$ bleibt gleich. Die Kapazität $C = \\varepsilon_{0} \\cdot \\frac{A}{d}$ sinkt, wenn $d$ größer wird. Was folgt aus $U = \\frac{Q}{C}$?",
    "Die Spannung ist proportional zum Abstand. Für die doppelte Spannung brauchst du den doppelten Abstand. Rechne vom Startwert $d = 4\\,\\mathsf{mm}$ aus.",
  ],
  fragen: { vorher: "Was passiert mit der Spannung, wenn du die Platten bei getrennter Quelle auseinanderziehst?" },
  verstaendnis: {
    frage: "Warum steigt die Spannung, wenn du die Platten bei getrennter Quelle auseinanderziehst?",
    optionen: [
      "Die Kapazität steigt, deshalb steigt auch die Spannung.",
      "$Q$ bleibt gleich, $C$ sinkt, und $U = \\frac{Q}{C}$ steigt.",
      "Beim Auseinanderziehen leistest du Arbeit, die als zusätzliche Ladung auf den Platten landet.",
    ],
    richtig: 1,
    erklaerung: "Ohne Quelle kann keine Ladung zu den Platten oder weg. Mit kleinerem $C$ und gleichem $Q$ muss $U = \\frac{Q}{C}$ größer werden.",
  },
  kriterien: "Q bleibt erhalten, $U \\sim d$. Musterlösung $d = 8\\,\\mathsf{mm}$.",
  musterloesung: { zustand: { d: 8e-3 } },
};

const L_EPSR: KursLevel = {
  id: "kond-4-epsr",
  titel: "Die Dielektrizitätszahl von Material X bestimmen",
  sim: "kondensator",
  lernziel: "Du bestimmst die Dielektrizitätszahl eines unbekannten Materials aus der Steigung der Geraden $C$ gegen $\\frac{1}{d}$ (eA).",
  aufgabe: "Zwischen den Platten liegt das Material X, ganz eingeschoben. Plattenabstand, Plattenfläche und Spannung der Quelle kannst du einstellen. Miss die Ladung $Q$ bei mindestens fünf Plattenabständen: Übernimm jede Einstellung in die Tabelle, lies $Q$ am Messverstärker ab und trage den Wert in nC ein. Trage $C = \\frac{Q}{U}$ gegen $\\frac{1}{d}$ auf und bestimme aus der Steigung die Dielektrizitätszahl $\\varepsilon_{r}$. Überlege vorher, welche Größen du bei allen Messungen festhalten musst.",
  setup: { start: { ...BASIS, eps: MATERIAL_X, ablesen: 2 }, gesperrt: ["eps", "einschub", "getrennt", "probe", "ablesen"], schema: false, werkzeuge: ["tabelle", "auswertung"] },
  ziel: { typ: "ergebnis", groesse: "ε_r", wert: MATERIAL_X, relTol: 0.05, einheit: "", auswertung: "C-1/d" },
  tipps: [
    "Du willst $C$ gegen $\\frac{1}{d}$ auftragen. Welche anderen Größen in $C = \\varepsilon_{0} \\cdot \\varepsilon_{r} \\cdot \\frac{A}{d}$ dürfen sich dann zwischen den Messungen nicht ändern? Lies $Q$ jedes Mal am Zeiger ab: Zähle die kleinen Teilstriche zwischen zwei Zahlen, um den Wert eines Teils zu bestimmen.",
    "Nach $C = \\varepsilon_{0} \\cdot \\varepsilon_{r} \\cdot \\frac{A}{d}$ ist $C$ proportional zu $\\frac{1}{d}$, solange $A$ und $\\varepsilon_{r}$ gleich bleiben. Die Steigung der Ursprungsgeraden ist $\\varepsilon_{0} \\cdot \\varepsilon_{r} \\cdot A$.",
    "Löse nach $\\varepsilon_{r}$ auf: $\\varepsilon_{r} = \\frac{\\text{Steigung}}{\\varepsilon_{0} \\cdot A}$ mit der Plattenfläche $A$ aus deiner Tabelle.",
  ],
  fragen: {
    vorher: "Wie ändert sich die Ladung auf den Platten, wenn du ein Dielektrikum einschiebst und die Quelle angeschlossen bleibt?",
    nachher: "Vergleiche dein Ergebnis mit Kunststoff ($2{,}3$) und Glas ($6{,}0$). Welchem Stoff ähnelt das Material X eher?",
  },
  verstaendnis: {
    frage: "Die Messpunkte von $C$ gegen $\\frac{1}{d}$ liegen auf einer Ursprungsgeraden. Was bedeutet das?",
    optionen: [
      "$C$ ist proportional zu $\\frac{1}{d}$: Halber Abstand gibt doppelte Kapazität.",
      "Weil die Gerade durch den Ursprung geht, ist $C$ proportional zu $d$.",
      "Die Gerade zeigt, dass $C$ mit dem Abstand linear abnimmt.",
    ],
    richtig: 0,
    erklaerung: "Aus $C = \\varepsilon_{0} \\cdot \\varepsilon_{r} \\cdot \\frac{A}{d}$ folgt: Verdoppelst du $\\frac{1}{d}$, verdoppelt sich $C$. Die Steigung enthält $\\varepsilon_{r}$.",
  },
  kriterien: "Ergebnis innerhalb von 5 % von $\\varepsilon_{r} = 3{,}4$. $Q$ wird am Messverstärker abgelesen (halber Skalenteil Toleranz, Selbsttest: auch im ungünstigsten Fall innerhalb 5 %). Plattenfläche und Spannung sind frei; ändern sie sich zwischen den Zeilen, meldet die Auswertung (Wächter) den Grund und rechnet nicht.",
  musterloesung: { messreihe: [2e-3, 3e-3, 4e-3, 6e-3, 8e-3, 12e-3].map((d) => ({ d })) },
};

const L_VORHERSAGE_ABSTAND: KursLevel = {
  id: "kond-1-vorhersage-abstand",
  titel: "Vorhersage: Halber Plattenabstand",
  sim: "kondensator",
  lernziel: "Du sagst voraus, wie die Kapazität vom Plattenabstand abhängt, und prüfst es am Versuch (gA).",
  aufgabe: "Zwei Platten stehen $5{,}0\\,\\mathsf{mm}$ auseinander, die Quelle bleibt angeschlossen. Du halbierst den Abstand. Entscheide zuerst, was mit der Kapazität $C$ geschieht. Probiere es dann aus und begründe.",
  setup: { start: { ...BASIS }, gesperrt: ["Uq", "A", "eps", "einschub", "getrennt", "probe"], schema: false, werkzeuge: [] },
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert mit $C$, wenn du den Plattenabstand halbierst?",
      optionen: ["$C$ wird halb so groß.", "$C$ bleibt gleich.", "$C$ wird doppelt so groß."],
      richtig: 2,
    },
    versuch: [{ groesse: "C", wert: 8.854e-11, tol: 1e-12, beschreibung: "Du hast den Plattenabstand auf 2,5 mm gestellt" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Bei kleinerem Abstand wird die Fläche der Platten wirksam kleiner, deshalb sinkt $C$.",
        "Die Kapazität hängt nur von der Spannung der Quelle ab, und die bleibt gleich.",
        "Es gilt $C = \\varepsilon_{0} \\cdot \\frac{A}{d}$. Halber Abstand heißt doppeltes $C$.",
      ],
      richtig: 2,
      erklaerung: "Je näher die Platten sind, desto mehr Ladung nehmen sie bei gleicher Spannung auf. Das beschreibt $C = \\varepsilon_{0} \\cdot \\frac{A}{d}$.",
    },
  },
  tipps: [
    "Stelle den Abstand kleiner und achte auf die Zahl für die Kapazität. Wird sie größer oder kleiner?",
    "Bei kleinerem Abstand ziehen sich die Ladungen auf den Platten stärker an. Dann passt bei gleicher Spannung mehr Ladung auf die Platten.",
    "Im Nenner von $C = \\varepsilon_{0} \\cdot \\frac{A}{d}$ steht $d$. Setze für $d$ die Hälfte ein und vergleiche $C_{\\mathrm{neu}}$ mit $C_{\\mathrm{alt}}$.",
  ],
  verstaendnis: {
    frage: "Du willst die Kapazität verdoppeln, ohne den Abstand zu ändern. Was kannst du tun?",
    optionen: ["Die Plattenfläche verdoppeln.", "Die Plattenfläche halbieren.", "Die Spannung der Quelle verdoppeln."],
    richtig: 0,
    erklaerung: "$C$ ist proportional zur Fläche $A$. Die Spannung der Quelle ändert $Q$, aber nicht $C$.",
  },
  kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung. Typische Fehlvorstellung: $C$ hänge von der Spannung ab.",
  musterloesung: { zustand: { d: 2.5e-3 }, vorhersage: { wahl: 2, begruendung: 2 } },
};

const L_VORHERSAGE_DIELEKTRIKUM: KursLevel = {
  id: "kond-3-vorhersage-dielektrikum",
  titel: "Vorhersage: Glas zwischen den Platten",
  sim: "kondensator",
  lernziel: "Du sagst voraus, wie ein Dielektrikum bei angeschlossener Quelle die Kapazität und die Ladung verändert (gA).",
  aufgabe: "Die Quelle bleibt angeschlossen und hält $200\\,\\mathsf{V}$. Du schiebst eine Glasplatte ($\\varepsilon_{r} = 6{,}0$) ganz zwischen die Platten. Entscheide zuerst, was mit der Ladung $Q$ auf den Platten geschieht. Probiere es dann aus und begründe.",
  setup: { start: { ...BASIS }, gesperrt: ["Uq", "A", "d", "getrennt", "probe"], schema: false, werkzeuge: [] },
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert mit $Q$, wenn du das Glas ganz einschiebst?",
      optionen: ["$Q$ sinkt auf ein Sechstel.", "$Q$ bleibt gleich.", "$Q$ wird sechsmal so groß."],
      richtig: 2,
    },
    versuch: [{ groesse: "C", wert: 2.656e-10, tol: 2e-12, beschreibung: "Das Glas steckt ganz zwischen den Platten" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Glas ist ein Isolator. Deshalb kann keine Ladung mehr zu den Platten fließen, $Q$ bleibt gleich.",
        "Die Spannung ist fest, $C$ wird sechsmal so groß, also fließt mehr Ladung: $Q = C \\cdot U$.",
        "Das Glas verstärkt die Spannung im Feld der Platten, deshalb steigt auch die Ladung $Q$.",
      ],
      richtig: 1,
      erklaerung: "Das Dielektrikum vergrößert $C$ um den Faktor $\\varepsilon_{r}$. Bei fester Spannung wächst $Q = C \\cdot U$ im selben Verhältnis.",
    },
  },
  tipps: [
    "Wähle bei „Dielektrikum zwischen den Platten“ das Glas und schiebe es ganz ein. Beobachte die Ladung auf den Platten.",
    "Die Quelle ist angeschlossen und hält die Spannung fest. Nur die Kapazität ändert sich. Was folgt daraus für die Ladung?",
    "Aus $Q = C \\cdot U$ mit gleichem $U$ folgt $\\frac{Q_{\\mathrm{neu}}}{Q_{\\mathrm{alt}}} = \\frac{C_{\\mathrm{neu}}}{C_{\\mathrm{alt}}}$. Mit Dielektrikum gilt $C_{\\mathrm{neu}} = \\varepsilon_{r} \\cdot C_{\\mathrm{alt}}$.",
  ],
  verstaendnis: {
    frage: "Bei angeschlossener Quelle ($200\\,\\mathsf{V}$) steigt $Q$ durch das Glas auf das Sechsfache. Woher kommt die zusätzliche Ladung auf den Platten?",
    optionen: [
      "$C$ ist größer, bei gleicher Spannung passt mehr Ladung auf die Platten.",
      "Das Glas gibt Ladung ab, die zu den Platten wandert.",
      "Das Feld im Glas ist stärker, deshalb zieht es mehr Ladung an.",
    ],
    richtig: 0,
    erklaerung: "Die Spannung blieb bei $200\\,\\mathsf{V}$, der Abstand blieb gleich, also auch das Feld $E = \\frac{U}{d}$. Das Dielektrikum hat $C$ vergrößert, deshalb ist $Q = C \\cdot U$ größer. Die Ladung kommt aus der Quelle, nicht aus dem Glas.",
  },
  kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung. Bei getrennter Quelle ist es umgekehrt (nächstes Kapitel).",
  musterloesung: { zustand: { eps: 6, einschub: 1 }, vorhersage: { wahl: 2, begruendung: 1 } },
};

const L_FLAECHE: KursLevel = {
  id: "kond-5-flaeche",
  titel: "Die Kapazität auf 63 pF einstellen",
  sim: "kondensator",
  lernziel: "Du stellst die Kapazität gezielt ein und nutzt, dass $C$ proportional zur Plattenfläche $A$ und umgekehrt proportional zum Plattenabstand $d$ ist (gA).",
  aufgabe: "Die Platten haben $250\\,\\mathsf{cm}^{2}$ und stehen $5{,}0\\,\\mathsf{mm}$ auseinander. Bringe die Kapazität auf etwa $63\\,\\mathsf{pF}$. Dafür kannst du die Plattenfläche und den Plattenabstand verändern. Überlege vorher, welchen Weg du nimmst. Es gibt mehr als einen.",
  setup: { start: { ...BASIS }, gesperrt: ["Uq", "eps", "einschub", "getrennt", "probe"], schema: false, werkzeuge: [] },
  ziel: {
    typ: "zustand",
    bedingungen: [{ groesse: "C", wert: 6.3e-11, tol: 1e-12, beschreibung: "Die Kapazität beträgt 63 pF (auf 1 pF genau)" }],
  },
  tipps: [
    "Schau dir an, welche Größen in $C = \\varepsilon_{0} \\cdot \\frac{A}{d}$ du verändern kannst. Welche Änderung macht $C$ größer?",
    "$C$ ist proportional zur Fläche und umgekehrt proportional zum Abstand. Beim Start ist $C$ kleiner als gesucht. Du brauchst mehr Fläche, weniger Abstand oder beides zusammen.",
    "Aus $C = \\varepsilon_{0} \\cdot \\frac{A}{d}$ folgt $A = \\frac{C \\cdot d}{\\varepsilon_{0}}$ bei festem $d$ und $d = \\frac{\\varepsilon_{0} \\cdot A}{C}$ bei festem $A$. Wandle das Ergebnis in $\\mathsf{cm}^{2}$ beziehungsweise $\\mathsf{mm}$ um. Oder rechne mit dem Verhältnis $\\frac{C_{\\mathrm{neu}}}{C_{\\mathrm{alt}}}$.",
  ],
  fragen: {
    vorher: "Wie ändert sich die Kapazität, wenn du die Fläche verdoppelst, und wie, wenn du den Abstand verdoppelst?",
    nachher: "Welchen zweiten Weg zum Ziel gibt es? Was ändert sich bei den beiden Wegen an der Ladung $Q$?",
  },
  verstaendnis: {
    frage: "Du verdreifachst die Plattenfläche und verdoppelst gleichzeitig den Plattenabstand. Wie ändert sich $C$?",
    optionen: ["$C$ wird $1{,}5$-mal so groß.", "$C$ wird $5$-mal so groß.", "$C$ wird $6$-mal so groß.", "$C$ bleibt gleich."],
    richtig: 0,
    erklaerung: "In $C = \\varepsilon_{0} \\cdot \\frac{A}{d}$ steht $A$ im Zähler und $d$ im Nenner. Der Faktor 3 von $A$ und der Faktor 2 von $d$ geben zusammen $\\frac{3}{2} = 1{,}5$. Die Faktoren werden nicht addiert, und der Abstand wirkt umgekehrt.",
  },
  kriterien: "$C \\sim A$ und $C \\sim \\frac{1}{d}$. Zwei Wege: nur $A$ (Musterlösung $A = 360\\,\\mathsf{cm}^{2}$) oder nur $d$ ($3{,}5\\,\\mathsf{mm}$), auch beides zusammen. Das Dielektrikum ist gesperrt.",
  musterloesung: { zustand: { A: 0.036 } },
};

const L_VORHERSAGE_GETRENNT: KursLevel = {
  id: "kond-6-vorhersage-getrennt",
  titel: "Vorhersage: Glas bei getrennter Quelle",
  sim: "kondensator",
  lernziel: "Du sagst voraus, wie ein Dielektrikum die Spannung bei getrennter Quelle verändert, und begründest es mit gleichbleibender Ladung (gA).",
  aufgabe: "Die Platten wurden mit $100\\,\\mathsf{V}$ geladen und dann von der Quelle getrennt. Du schiebst eine Glasplatte ($\\varepsilon_{r} = 6{,}0$) ganz zwischen die Platten. Entscheide zuerst, was mit der Spannung $U$ zwischen den Platten geschieht. Probiere es dann aus und begründe.",
  setup: { start: { ...GETRENNT }, gesperrt: ["Uq", "A", "d", "getrennt", "probe"], schema: false, werkzeuge: [] },
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert mit $U$, wenn du das Glas ganz einschiebst?",
      optionen: ["$U$ steigt.", "$U$ bleibt gleich.", "$U$ sinkt."],
      richtig: 2,
    },
    versuch: [{ groesse: "U", wert: 16.7, tol: 1, beschreibung: "Das Glas steckt ganz zwischen den Platten" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Das Glas nimmt einen Teil der Ladung von den Platten auf, deshalb sinkt die Spannung zwischen ihnen.",
        "Die Ladung bleibt gleich. Das $C$ wird sechsmal so groß, also sinkt $U = \\frac{Q}{C}$ auf ein Sechstel.",
        "Das Glas ist ein Isolator, deshalb kann sich zwischen den Platten keine Spannung aufbauen. Sie fällt auf null.",
      ],
      richtig: 1,
      erklaerung: "Ohne Quelle bleibt $Q$ gleich. Mit sechsmal so großem $C$ wird $U = \\frac{Q}{C}$ nur noch ein Sechstel so groß, hier etwa $16{,}7\\,\\mathsf{V}$.",
    },
  },
  tipps: [
    "Die Quelle ist getrennt. Was kann sich bei den Ladungen auf den Platten ändern, was nicht?",
    "Die Ladung $Q$ bleibt gleich. Das Glas vergrößert die Kapazität $C$. Die Spannung folgt aus beidem.",
    "Aus $U = \\frac{Q}{C}$ mit gleichem $Q$ folgt $U_{\\mathrm{neu}} = U_{\\mathrm{alt}} \\cdot \\frac{C_{\\mathrm{alt}}}{C_{\\mathrm{neu}}}$. Setze $C_{\\mathrm{neu}} = \\varepsilon_{r} \\cdot C_{\\mathrm{alt}}$ ein.",
  ],
  verstaendnis: {
    frage: "Du schiebst bei getrennter Quelle Glas zwischen die Platten. Welche Größe bleibt dabei unverändert?",
    optionen: ["Die Ladung $Q$ auf den Platten.", "Die Spannung $U$ zwischen den Platten.", "Die Energie $W$ im Feld."],
    richtig: 0,
    erklaerung: "Ohne Quelle kann keine Ladung zu den Platten oder weg, also bleibt $Q$. Das Glas vergrößert $C$, deshalb sinkt $U = \\frac{Q}{C}$, und mit $W = \\frac{Q^{2}}{2 \\cdot C}$ sinkt auch die Energie. Bei angeschlossener Quelle ist es umgekehrt: Dort bleibt $U$, und $Q$ ändert sich.",
  },
  kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung. Gegenstück zum Level „Glas zwischen den Platten“ bei angeschlossener Quelle.",
  musterloesung: { zustand: { eps: 6, einschub: 1 }, vorhersage: { wahl: 2, begruendung: 1 } },
};

const L_PROBELADUNG: KursLevel = {
  id: "kond-7-probeladung",
  titel: "Die Probeladung um 20° auslenken",
  sim: "kondensator",
  lernziel: "Du erkennst, dass die Kraft auf die Probeladung von der Feldstärke $E = \\frac{U}{d}$ abhängt, und stellst den Ausschlag gezielt ein (gA, Übergang zu eA).",
  aufgabe: "Zwischen den Platten hängt eine Probeladung ($q = 10\\,\\mathsf{nC}$, $m = 0{,}20\\,\\mathsf{g}$) am Faden. Das Feld zieht sie zur Seite. Stelle die Spannung und den Plattenabstand so ein, dass der Faden um etwa 20° ausschlägt.",
  setup: { start: { ...BASIS, probe: true }, gesperrt: ["A", "eps", "einschub", "getrennt", "probe"], schema: false, werkzeuge: [] },
  ziel: {
    typ: "zustand",
    bedingungen: [{ groesse: "alpha", wert: 20, tol: 1, beschreibung: "Der Faden schlägt um 20° aus (auf 1° genau)" }],
  },
  tipps: [
    "Ein stärkeres Feld zieht die Probeladung stärker zur Seite. Wovon hängt die Feldstärke zwischen den Platten ab?",
    "Es gilt $E = \\frac{U}{d}$. Eine größere Spannung oder ein kleinerer Abstand geben ein stärkeres Feld. Bei $200\\,\\mathsf{V}$ und $5\\,\\mathsf{mm}$ ist der Ausschlag noch zu klein.",
    "Aus $\\tan(\\alpha) = \\frac{q \\cdot E}{m \\cdot g}$ folgt $E = \\frac{m \\cdot g \\cdot \\tan(\\alpha)}{q}$. Mit $E = \\frac{U}{d}$ bekommst du die Spannung $U = E \\cdot d$.",
  ],
  fragen: { vorher: "Was passiert mit dem Ausschlag, wenn du die Spannung verdoppelst?" },
  verstaendnis: {
    frage: "Du verdoppelst die Spannung und den Plattenabstand gleichzeitig. Was passiert mit dem Ausschlag der Probeladung?",
    optionen: ["Er wird größer.", "Er bleibt gleich.", "Er wird kleiner."],
    richtig: 1,
    erklaerung: "Die Feldstärke $E = \\frac{U}{d}$ bleibt gleich, denn $U$ und $d$ wachsen im selben Verhältnis. Die Kraft $F = q \\cdot E$ ändert sich nicht.",
  },
  kriterien: "$E = \\frac{U}{d}$ und $\\tan(\\alpha) = \\frac{q \\cdot E}{m \\cdot g}$. Für 20° braucht man $E \\approx 72\\,\\mathsf{\\frac{kV}{m}}$, Musterlösung $360\\,\\mathsf{V}$ bei $5\\,\\mathsf{mm}$. Mehrere Lösungen sind möglich.",
  musterloesung: { zustand: { Uq: 360 } },
};

/** Kraft auf die Probeladung bei 400 V und 3,0 mm (Soll des Levels am Gradbogen): F = q · E */
export const F_PROBE_400 = kraftProbe(normalisiere({ ...BASIS, Uq: 400, d: 3e-3, probe: true }));

const L_KRAFT: KursLevel = {
  id: "kond-11-kraft-probeladung",
  titel: "Die Kraft auf die Probeladung messen",
  sim: "kondensator",
  lernziel: "Du liest den Ausschlagwinkel $\\alpha$ der Probeladung an einem Gradbogen ab und bestimmst daraus die Kraft mit $F = m \\cdot g \\cdot \\tan(\\alpha)$ (eA).",
  aufgabe: "Die Probeladung ($m = 0{,}20\\,\\mathsf{g}$) hängt am Faden und schlägt im Feld aus. Hinter ihr steht ein Gradbogen, an dem du den Ausschlagwinkel $\\alpha$ abliest. In der Ansicht „Gradbogen“ siehst du ihn groß. Stelle die Spannung der Quelle auf $400\\,\\mathsf{V}$. Der Plattenabstand bleibt bei $3{,}0\\,\\mathsf{mm}$. Übernimm die Einstellung in die Tabelle und trage den Winkel $\\alpha$ in Grad ein. Berechne die Kraft auf die Probeladung aus dem Gewicht und dem Winkel. Rechne mit $g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$ und gib $F$ in mN an.",
  setup: { start: { ...BASIS, Uq: 100, d: 3e-3, probe: true, ablesen: 3 }, gesperrt: ["d", "A", "eps", "einschub", "getrennt", "probe", "ablesen"], schema: false, werkzeuge: ["tabelle"] },
  ziel: { typ: "ergebnis", groesse: "F", wert: F_PROBE_400, relTol: 0.06, einheit: "N", anzeige: { einheit: "mN", faktor: 1000 }, auswertung: "F-alpha" },
  tipps: [
    "Ohne Feld hängt der Faden senkrecht. Der Gradbogen zeigt dir, um wie viel Grad er ausschlägt. Wo liegt die Null, und wo kreuzt der Faden die Skala?",
    "Zähle die kleinen Striche ab der letzten Zahl bis zum Faden und lies den Winkel $\\alpha$ in Grad ab. Liegt der Faden zwischen zwei Strichen, schätze die Mitte. Die Lupe zum Gradbogen hilft dir. Die Kraft zur Seite und das Gewicht der Kugel hängen über $\\tan(\\alpha) = \\frac{F}{m \\cdot g}$ zusammen.",
    "Löse nach der Kraft auf: $F = m \\cdot g \\cdot \\tan(\\alpha)$. Rechne die Masse in kg um ($0{,}20\\,\\mathsf{g} = 0{,}00020\\,\\mathsf{kg}$) und stelle den Taschenrechner auf Grad (DEG). Das Ergebnis kommt in N heraus. Für mN multiplizierst du mit $1000$.",
  ],
  fragen: {
    vorher: "Was erwartest du für den Ausschlag, wenn du die Spannung verdoppelst: den doppelten Winkel oder etwas anderes?",
    nachher: "Wie könntest du mit einer zweiten Messung bei anderer Spannung prüfen, dass die Kraft mit der Feldstärke wächst?",
  },
  verstaendnis: {
    frage: "Die Kraft auf die Probeladung wird halb so groß, weil du die Spannung halbierst. Was gilt für den Ausschlagwinkel $\\alpha$ am Gradbogen?",
    optionen: [
      "Der Winkel $\\alpha$ wird genau halb so groß, denn Kraft und Winkel sind proportional.",
      "$\\tan(\\alpha)$ wird halb so groß, der Winkel selbst wird etwas mehr als halb so groß.",
      "Der Winkel $\\alpha$ bleibt gleich, denn das Gewicht der Kugel ändert sich nicht.",
    ],
    richtig: 1,
    erklaerung: "Es gilt $F = m \\cdot g \\cdot \\tan(\\alpha)$. Die Kraft ist proportional zu $\\tan(\\alpha)$, nicht zum Winkel. Halbiert sich $F$, halbiert sich $\\tan(\\alpha)$: Aus $\\tan(\\alpha) = 1$ wird $0{,}5$, also wird aus $45^{\\circ}$ ungefähr $26{,}6^{\\circ}$. Bei kleinen Winkeln ist der Unterschied winzig.",
  },
  kriterien: "Messen mit dem Gradbogen: Der Winkel steht nicht als Zahl da, das Kind liest ihn an der Skala ab (Teilung $1^{\\circ}$, Toleranz $0{,}5^{\\circ}$) und rechnet $F = m \\cdot g \\cdot \\tan(\\alpha)$. Bei $400\\,\\mathsf{V}$ und $3{,}0\\,\\mathsf{mm}$ ist $\\alpha \\approx 34^{\\circ}$ und $F \\approx 1{,}33\\,\\mathsf{mN}$, Toleranz 6 % (deckt $g = 10$ statt $9{,}81$ und eine Ablesung am Rand der Toleranz ab, Selbsttest). Typische Fehler: Taschenrechner auf Bogenmaß (RAD), Masse in g statt kg, $\\sin(\\alpha)$ statt $\\tan(\\alpha)$, Ergebnis in N statt mN.",
  musterloesung: { messreihe: [{ Uq: 400 }, { Uq: 400 }, { Uq: 400 }] },
};

const L_ENERGIE: KursLevel = {
  id: "kond-8-energie",
  titel: "Vorhersage: Energie beim Auseinanderziehen",
  sim: "kondensator",
  lernziel: "Du erklärst, dass die Energie im Feld des Kondensators bei getrennter Quelle wächst, wenn du die Platten auseinanderziehst (eA).",
  aufgabe: "Die Platten wurden mit $100\\,\\mathsf{V}$ geladen und dann von der Quelle getrennt. Du ziehst sie von $4{,}0\\,\\mathsf{mm}$ auf $8{,}0\\,\\mathsf{mm}$ auseinander. Entscheide zuerst, was mit der im Feld gespeicherten Energie $W$ geschieht. Probiere es dann aus und begründe.",
  setup: { start: { ...GETRENNT, d: 4e-3 }, gesperrt: ["Uq", "A", "eps", "einschub", "getrennt", "probe"], schema: false, werkzeuge: [] },
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert mit der Energie $W$, wenn du den Abstand verdoppelst?",
      optionen: ["$W$ sinkt auf die Hälfte.", "$W$ bleibt gleich.", "$W$ wird doppelt so groß."],
      richtig: 2,
    },
    versuch: [{ groesse: "W", wert: 5.534e-7, tol: 2e-8, beschreibung: "Du hast den Plattenabstand auf 8,0 mm gestellt" }],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Energie geht nie verloren und entsteht nie. Die Platten sind getrennt, deshalb bleibt $W$ gleich.",
        "$Q$ bleibt, $U$ verdoppelt sich, also auch $W = \\frac{1}{2} \\cdot Q \\cdot U$. Die Energie kommt aus deiner Arbeit.",
        "Die Platten verlieren beim Auseinanderziehen Ladung an die Luft, deshalb sinkt $W$.",
      ],
      richtig: 1,
      erklaerung: "Du musst gegen die Anziehungskraft der Platten Arbeit verrichten. Diese Arbeit steckt danach im größeren Feldvolumen, also in $W = \\frac{1}{2} \\cdot Q \\cdot U$ mit doppeltem $U$.",
    },
  },
  tipps: [
    "Die Platten ziehen sich an. Musst du beim Auseinanderziehen Kraft aufwenden oder bekommst du Energie zurück?",
    "Bei getrennter Quelle bleibt die Ladung $Q$ gleich. Beobachte, wie sich die Spannung $U$ verändert.",
    "Die Energie im Feld ist $W = \\frac{1}{2} \\cdot Q \\cdot U$. Setze das gleiche $Q$ und die verdoppelte Spannung $U$ ein und vergleiche $W_{\\mathrm{neu}}$ mit $W_{\\mathrm{alt}}$.",
  ],
  verstaendnis: {
    frage: "Du lässt die Platten bei getrennter Quelle wieder zusammenrücken. Was geschieht mit der Energie im Feld?",
    optionen: [
      "Sie sinkt wieder, denn die Platten ziehen sich an und leisten Arbeit.",
      "Sie bleibt gleich, denn die Ladung hat sich nicht geändert.",
      "Sie steigt weiter, denn das Feld wird zwischen näheren Platten stärker.",
    ],
    richtig: 0,
    erklaerung: "Rücken die Platten zusammen, sinkt $U$ bei gleichem $Q$, und damit sinkt $W = \\frac{1}{2} \\cdot Q \\cdot U$. Die Anziehungskraft verrichtet dabei Arbeit.",
  },
  kriterien: "Vorhersage vor dem Versuch festlegen, Begründung nach dem Versuch. Gewertet wird die Begründung. $W = 277\\,\\mathsf{nJ}$ bei $4\\,\\mathsf{mm}$ und $553\\,\\mathsf{nJ}$ bei $8\\,\\mathsf{mm}$. Typische Fehlvorstellung: Energieerhaltung heiße, dass $W$ gleich bleibe.",
  musterloesung: { zustand: { d: 8e-3 }, vorhersage: { wahl: 2, begruendung: 1 } },
};

const L_WOVON: KursLevel = {
  id: "kond-9-wovon-haengt-c-ab",
  titel: "Messreihe: Welche Größe ändert C nicht?",
  sim: "kondensator",
  lernziel: "Du hältst bei einer Messreihe die übrigen Größen fest und erkennst, dass die Kapazität nicht von der Spannung der Quelle abhängt (eA).",
  aufgabe: "Du kannst drei Größen einstellen: Plattenabstand $d$, Plattenfläche $A$ und Spannung $U$ der Quelle. Du vermutest, dass die Kapazität nicht von der Spannung abhängt. Prüfe die Vermutung mit einer Messreihe: Miss die Ladung $Q$ bei mindestens fünf verschiedenen Spannungen zwischen $50\\,\\mathsf{V}$ und $450\\,\\mathsf{V}$: Übernimm jede Einstellung in die Tabelle, lies $Q$ am Messverstärker ab und trage den Wert in nC ein. Dabei dürfen sich Plattenabstand und Plattenfläche nicht ändern. Schau dir an, was die Auswertung „$Q$ gegen $U$“ zeigt.",
  setup: { start: { ...BASIS, ablesen: 2 }, gesperrt: ["eps", "einschub", "getrennt", "probe", "ablesen"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["Q-U"] },
  ziel: {
    typ: "kontrollreihe",
    spalte: "U",
    von: 50,
    bis: 450,
    n: 5,
    beschreibung: "Miss mindestens fünf Spannungen von 50 V bis 450 V bei gleichem Plattenabstand und gleicher Plattenfläche",
    konstant: ["d", "A"],
  },
  tipps: [
    "Wenn sich in einer Reihe zwei Größen gleichzeitig ändern, weißt du nicht, welche die Wirkung hat. Welche beiden Größen musst du also festhalten, während du die Spannung veränderst?",
    "In der Tabelle stehen $U$ und das abgelesene $Q$. Die Kapazität ist $C = \\frac{Q}{U}$. Wie verhält sich $Q$, wenn du $U$ verdoppelst, und was folgt dann für $C$?",
    "Teile in jeder Zeile $Q$ durch $U$ und vergleiche die Ergebnisse. Oder lass dir die Steigung der Geraden „$Q$ gegen $U$“ von der Auswertung zeigen: Sie ist die Kapazität.",
  ],
  fragen: {
    vorher: "Woran willst du in der Tabelle erkennen, dass die Kapazität nicht von der Spannung abhängt? Schreibe auf, was du erwartest.",
    nachher: "Wie könntest du mit zwei weiteren Messreihen zeigen, dass $d$ und $A$ die Kapazität sehr wohl ändern?",
  },
  verstaendnis: {
    frage: "In deiner Reihe ist die Ladung bei doppelter Spannung doppelt so groß. Was folgt daraus für die Kapazität?",
    optionen: [
      "Sie bleibt gleich, denn $C = \\frac{Q}{U}$ ändert sich nicht.",
      "Sie verdoppelt sich, denn mehr Ladung bedeutet mehr Kapazität.",
      "Sie halbiert sich, denn die Spannung steht im Nenner.",
    ],
    richtig: 0,
    erklaerung: "$Q$ und $U$ wachsen im gleichen Verhältnis, also bleibt der Quotient $C = \\frac{Q}{U}$ gleich. Die Kapazität gehört zum Aufbau der Platten. Die Spannung bestimmt nur, wie viel Ladung bei dieser Kapazität auf den Platten sitzt.",
  },
  kriterien: "Variablenkontrolle: nur $U$ ändern, $d$ und $A$ konstant. Typische Fehlvorstellung: $C$ hänge von der Spannung ab. Musterlösung: fünf Spannungen von $50\\,\\mathsf{V}$ bis $400\\,\\mathsf{V}$. $Q$ wird am Messverstärker abgelesen (der Zeiger wird mit dem Wert eines Teils bestimmt, Toleranz ein halbes Teil).",
  musterloesung: { messreihe: [50, 100, 200, 300, 400].map((Uq) => ({ Uq })) },
};

const L_ABLESEN: KursLevel = {
  id: "kond-10-ablesen-ueben",
  titel: "Ablesen üben: Ladung am Messverstärker",
  sim: "kondensator",
  lernziel: "Du liest die Ladung auf den Platten an einem Zeigerinstrument ab: Du bestimmst den Wert eines kleinen Teilstrichs und trägst die Ladung in nC ein (gA).",
  aufgabe: "Die Ladung auf den Platten misst ein Messverstärker. Eine Zahl steht nirgends, nur der Zeiger zeigt sie an. Stelle nacheinander drei verschiedene Spannungen der Quelle ein. Übernimm jede Einstellung in die Tabelle, lies $Q$ am Zeiger ab und trage den Wert in nC ein. Zähle dafür die kleinen Teilstriche zwischen zwei Zahlen und bestimme den Wert eines Teils.",
  setup: { start: { ...BASIS, ablesen: 1 }, gesperrt: ["d", "A", "eps", "einschub", "getrennt", "probe", "ablesen"], schema: false, werkzeuge: ["tabelle"] },
  ziel: { typ: "messreihe", spalte: "U", von: 50, bis: 450, n: 3, beschreibung: "Drei abgelesene Ladungen bei verschiedenen Spannungen" },
  tipps: [
    "Der Zeiger zeigt die Ladung $Q$. Die Zahlen an der Skala sind in nC. Suche den Strich mit Zahl, der links vom Zeiger liegt.",
    "Zähle die kleinen Teilstriche zwischen zwei Zahlen. Teile den Unterschied der beiden Zahlen durch diese Anzahl: So viel nC ist ein Teil. Zähle dann von der Zahl bis zum Zeiger.",
    "Liegt der Zeiger zwischen zwei Strichen, schätze die Mitte. Schau senkrecht auf den Zeiger. Trage den Wert in nC ein, zum Beispiel 12,4.",
  ],
  fragen: { vorher: "Was erwartest du für den Ausschlag des Zeigers, wenn du die Spannung der Quelle verdoppelst?" },
  verstaendnis: {
    frage: "Zwischen den Zahlen 0 und 2 auf der Skala liegen 10 kleine Teile. Wie viel nC ist ein kleiner Teil?",
    optionen: ["$0{,}2\\,\\mathsf{nC}$", "$2\\,\\mathsf{nC}$", "$0{,}1\\,\\mathsf{nC}$"],
    richtig: 0,
    erklaerung: "Zwischen 0 und 2 liegen $2\\,\\mathsf{nC}$. Du teilst sie durch die 10 Teile: Ein Teil ist $\\frac{2\\,\\mathsf{nC}}{10} = 0{,}2\\,\\mathsf{nC}$.",
  },
  kriterien: "Einstieg in das Messen: Die Ladung steht nicht mehr in der Tabelle und nicht im Kasten, das Kind liest den Zeiger ab. Das Panel nennt den Wert eines kleinen Teils (Stufe 1), die Toleranz sind zwei Skalenteile (später ohne Hilfe ein halbes). Die Tabelle nennt die Art des Fehlers (Faktor, Einheit, zu groß oder zu klein), nie den Wert. Plattenabstand und Fläche sind fest, nur $U$ ändert sich.",
  musterloesung: { messreihe: [100, 200, 300].map((Uq) => ({ Uq })) },
};

/** alle Level; die ersten beiden bleiben an ihrer Stelle (Selbsttest der Simulation greift darauf zu), neue Level stehen am Ende */
export const KOND_LEVEL: KursLevel[] = [
  L_GETRENNT, L_EPSR, L_VORHERSAGE_ABSTAND, L_VORHERSAGE_DIELEKTRIKUM, L_FLAECHE, L_VORHERSAGE_GETRENNT, L_PROBELADUNG, L_ENERGIE, L_WOVON, L_ABLESEN, L_KRAFT,
];

/** Der Kurs „Der Plattenkondensator“: Reihenfolge der Kapitel und Level */
export const KURS: KursDef = {
  beschreibung: "Wovon hängt die Kapazität eines Kondensators ab? Du sagst voraus, was bei angeschlossener und getrennter Quelle geschieht, lenkst eine Probeladung aus, bestimmst die Kraft auf sie aus dem Winkel am Gradbogen, liest die Ladung an einem Messverstärker ab, untersuchst die Energie im Feld und bestimmst die Dielektrizitätszahl eines unbekannten Materials.",
  kapitel: [
    {
      id: "kond-kapazitaet",
      titel: "Wovon hängt die Kapazität ab?",
      lernziel: "Du erklärst, wie Plattenabstand, Plattenfläche und Dielektrikum die Kapazität $C = \\varepsilon_{0} \\cdot \\varepsilon_{r} \\cdot \\frac{A}{d}$ bestimmen (gA).",
      level: [L_VORHERSAGE_ABSTAND, L_FLAECHE, L_VORHERSAGE_DIELEKTRIKUM],
    },
    {
      id: "kond-quelle",
      titel: "Quelle angeschlossen oder getrennt",
      lernziel: "Du unterscheidest, ob die Spannung (Quelle angeschlossen) oder die Ladung (Quelle getrennt) festgehalten ist, und sagst voraus, was sich ändert (gA).",
      level: [L_GETRENNT, L_VORHERSAGE_GETRENNT],
    },
    {
      id: "kond-feld",
      titel: "Feld und Energie",
      lernziel: "Du erklärst die Kraft auf eine Probeladung mit $E = \\frac{U}{d}$ und die Energie im Feld mit $W = \\frac{1}{2} \\cdot Q \\cdot U$ (gA, eA).",
      level: [L_PROBELADUNG, L_KRAFT, L_ENERGIE],
    },
    {
      id: "kond-messen",
      titel: "Messen und auswerten",
      lernziel: "Du liest die Ladung an einem Zeigerinstrument ab, hältst bei Messreihen die übrigen Größen fest, misst die Ladung bei mehreren Spannungen und Plattenabständen und bestimmst die Dielektrizitätszahl eines unbekannten Materials (eA).",
      level: [L_ABLESEN, L_WOVON, L_EPSR],
    },
  ],
};
