// Kurs „Energiekonten“ (Jahrgang 7): erst ohne Umgebung (Höhen- und Bewegungsenergie, dann Spannenergie; die Summe bleibt gleich), dann mit Umgebung
// (thermische Energie als eigenes Konto) und zum Schluss das Rätsel der Murmelbahn. Alle Prüfungen vergleichen mit der Simulation (physik.ts).
import type { Bedingung, ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import type { SimZustand } from "../kern/typen";
import type { KontoId } from "../../content/physik/konten";
import { ALLE_VERDECKT, S, SAEULEN_IDS, fahrt, normalisiere, platzCode, saeulenId, tickAnStelle, tickBei, verdeckt, type Platz } from "./physik";

/** Im Level ist nur wählbar, was die Aufgabe braucht */
const BASIS: Partial<SimZustand> = { zSzene: false, zStart: false, zUmgebung: false, zKasten: false, messen: false, umgebung: false, start: 8 };
const FEST = ["szene", "start", "umgebung", "sockel", "batterie", "verdeckt", "p1", "p2", "p3", "summe", "messen", "zSzene", "zStart", "zUmgebung", "zKasten"];
const fest = (...frei: string[]): string[] => FEST.filter((id) => !frei.includes(id));
/** alles fest, auch die eigenen Säulen (Level ohne Säulen zum Einstellen) */
const festAlles = (...frei: string[]): string[] => [...fest(...frei), ...SAEULEN_IDS];

/** Bedingung für die eigenen Säulen an einem Platz: erst die Zahl der Kästchen, dann ihre Verteilung */
const saeulenZiel = (platz: Platz, wo: string): Bedingung[] => [
  { groesse: `saeulen${platz}`, wert: 0, tol: 0.01, beschreibung: `${wo}: Die Säulen stimmen`, zuViel: `${wo}: Das sind zusammen zu viele Kästchen`, zuWenig: `${wo}: Das sind zusammen zu wenige Kästchen`, offen: `${wo}: Die Zahl der Kästchen stimmt, aber sie stehen im falschen Konto` },
];
const setze = (platz: Platz, werte: Partial<Record<KontoId, number>>): Partial<SimZustand> => Object.fromEntries(Object.entries(werte).map(([k, v]) => [saeulenId(k as KontoId, platz), v]));
const steht: Bedingung = { groesse: "steht", ist: true, beschreibung: "Die Szene steht still", offen: "Halte die Szene zuerst an" };

const SKATE = { ...BASIS, szene: S.skatepark };
const SKATE_ECHT = { ...SKATE, umgebung: true };
const letzterTick = (teil: Partial<SimZustand>): number => fahrt(normalisiere(teil)).ende;
const umkehrTick = (teil: Partial<SimZustand>, nach: number): number => fahrt(normalisiere(teil)).halte.find((h) => h.umkehr && h.tick > nach)!.tick;

export const ENERGIEKONTEN_LEVEL: KursLevel[] = [
  // ---------- Teil 1: ohne Umgebung ----------
  {
    id: "ek-1-konten-lesen",
    titel: "Zwei Konten lesen",
    sim: "energiekonten",
    anknuepfung: "Du weißt jetzt, was die beiden Säulen zeigen. Hier rollt die Skaterin wirklich, und du liest mit.",
    aufgabe: "Lass die Skaterin rollen und beobachte die Säulen. Halte sie dann an einer Stelle an, an der sie genau 6 Kästchen Bewegungsenergie hat.",
    ablauf: { tun: [{ titel: "Anhalten", text: "Lass die Skaterin rollen. Halte sie dort an, wo sie genau 6 Kästchen Bewegungsenergie hat." }] },
    setup: { start: SKATE, gesperrt: festAlles(), werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["ek-szene", "ek-konten"],
    ziel: { typ: "zustand", bedingungen: [steht, { groesse: "B", wert: 6, tol: 0.4, beschreibung: "Die Skaterin hat 6 Kästchen Bewegungsenergie", zuViel: "Die Skaterin hat hier noch zu viel Bewegungsenergie", zuWenig: "Die Skaterin hat hier noch zu wenig Bewegungsenergie" }] },
    tipps: [
      "Achte auf die Säule B. Wo in der Halfpipe ist sie am höchsten, wo ist sie leer?",
      "Je tiefer die Skaterin ist, desto mehr Bewegungsenergie hat sie. Die gesuchte Stelle liegt also weit unten, aber nicht ganz unten.",
      "Halte die Skaterin auf dem Weg nach unten an. Schiebe dann den Regler unter dem Bild langsam weiter, bis die Säule B passt.",
    ],
    lernziel: "Du liest an zwei Säulen ab, wie viel Höhenenergie und Bewegungsenergie die Skaterin hat.",
    verstaendnis: { frage: "Wie hoch ist die Skaterin, wenn sie 6 Kästchen Bewegungsenergie hat?", optionen: ["2 Kästchen hoch", "6 Kästchen hoch", "8 Kästchen hoch"], richtig: 0, erklaerung: "Von den 8 Kästchen sind 6 im Konto B. Die übrigen 2 sind Höhenenergie, und 1 Kästchen Höhenenergie heißt 1 Kästchen Höhe." },
    musterloesung: { zustand: { tick: tickBei(SKATE, (w) => w.B >= 6) } },
  },
  {
    id: "ek-2-saeulen-bauen",
    titel: "Säulen selbst bauen",
    sim: "energiekonten",
    anknuepfung: "Du kannst die Konten ablesen. Jetzt zeigt die Simulation sie nicht mehr, du baust sie selbst.",
    aufgabe: "Die Skaterin startet bei A. Stelle die Säulen für die Stellen A, B und C ein. Der Zollstock im Bild hilft dir.",
    ablauf: { tun: [{ titel: "Säulen bauen", text: "Die Skaterin startet bei A. Stelle die Säulen für A, B und C ein. Die Höhen liest du am Zollstock ab." }] },
    setup: { start: { ...SKATE, verdeckt: ALLE_VERDECKT, p1: platzCode(0), p2: platzCode(1), p3: platzCode(2) }, gesperrt: fest(), werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["ek-szene", "ek-konten"],
    ziel: { typ: "zustand", bedingungen: [...saeulenZiel(1, "Stelle A"), ...saeulenZiel(2, "Stelle B"), ...saeulenZiel(3, "Stelle C")] },
    tipps: [
      "Lies zuerst am Zollstock ab, wie hoch jede Stelle liegt. Das ist die Säule H.",
      "Bei A steht die Skaterin noch still. Wie viele Kästchen gibt es dort insgesamt? Es kommen keine dazu, und es gehen keine weg.",
      "Zähle an jeder Stelle: Alle Kästchen, die nicht mehr im Konto H sind, gehören in das Konto B.",
    ],
    lernziel: "Du baust Energiekonten für drei Stellen und nutzt, dass die Zahl der Kästchen gleich bleibt.",
    verstaendnis: { frage: "Ein Fadenpendel startet auch 8 Kästchen hoch. Wie sehen seine Säulen auf halber Höhe aus?", optionen: ["Genau wie bei der Skaterin", "Mit mehr Bewegungsenergie", "Mit weniger Bewegungsenergie"], richtig: 0, erklaerung: "Die Säulen hängen nur davon ab, wie hoch der Start und die Stelle liegen. Der Weg dazwischen spielt keine Rolle." },
    musterloesung: { zustand: { ...setze(1, { H: 8, B: 0 }), ...setze(2, { H: 4, B: 4 }), ...setze(3, { H: 0, B: 8 }) } },
  },
  {
    id: "ek-3-andere-seite",
    titel: "Vorhersage: die andere Seite",
    sim: "energiekonten",
    anknuepfung: "Bei der Skaterin blieben es immer gleich viele Kästchen. Ob das auch am Pendel gilt, zeigt seine andere Seite.",
    aufgabe: "Das Pendel startet links, 5 Kästchen hoch. Sage vorher, wie hoch es rechts kommt. Halte es danach genau am Umkehrpunkt rechts an.",
    ablauf: { vermuten: "Das Pendel startet links, 5 Kästchen hoch.", tun: [{ titel: "Ausprobieren", text: "Lass das Pendel schwingen. Halte es genau am Umkehrpunkt rechts an." }] },
    setup: { start: { ...BASIS, szene: S.pendel, start: 5 }, gesperrt: festAlles(), werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["ek-szene", "ek-konten"],
    ziel: {
      typ: "vorhersage",
      vorhersage: { frage: "Wie hoch kommt das Pendel rechts?", optionen: ["Weniger als 5 Kästchen hoch", "Genau 5 Kästchen hoch", "Mehr als 5 Kästchen hoch"], richtig: 1 },
      versuch: [{ groesse: "umkehr", ist: true, beschreibung: "Das Pendel steht an einem Umkehrpunkt", offen: "Halte das Pendel am Umkehrpunkt an, dort ist die Säule B leer" }],
      begruendung: {
        frage: "Warum kommt es gerade so hoch?",
        optionen: [
          "Am Umkehrpunkt sind alle Kästchen wieder im Konto H, und es sind so viele wie am Start.",
          "Unten bekommt das Pendel Schwung dazu, und der trägt es auf der anderen Seite hinauf.",
          "Das Pendel verbraucht auf dem Weg nach unten Energie und holt sie sich oben zurück.",
        ],
        richtig: 0,
        rueckmeldungen: [null, "Vergleiche die Zahl der Kästchen am Start und ganz unten. Kommen dort welche dazu?", "Schau auf beide Säulen zusammen. Fehlt unterwegs irgendwann ein Kästchen?"],
      },
    },
    tipps: [
      "Schau auf die Säulen am Start. Wie viele Kästchen hat das Pendel insgesamt?",
      "Am Umkehrpunkt steht das Pendel einen Augenblick still. Was heißt das für das Konto B?",
      "Der Knopf „Nächste Stelle“ hält auch an den Umkehrpunkten an. Lies dort beide Säulen ab.",
    ],
    lernziel: "Du erklärst mit den Konten, warum ein Pendel ohne Umgebung wieder die Starthöhe erreicht.",
    musterloesung: { zustand: { tick: umkehrTick({ ...BASIS, szene: S.pendel, start: 5 }, 0) }, vorhersage: { wahl: 1, begruendung: 0 } },
  },
  {
    id: "ek-4-starthoehe",
    titel: "Rückwärts gedacht",
    sim: "energiekonten",
    anknuepfung: "Aus der Starthöhe kennst du alle Säulen. Das geht auch umgekehrt.",
    aufgabe: "Das Pendel soll an der Stelle B genau $2{,}5$ Kästchen Bewegungsenergie haben. Stelle die passende Starthöhe ein. Die Säule B ist verdeckt, du musst also rechnen.",
    ablauf: { tun: [{ titel: "Starthöhe", text: "Bei B soll das Pendel genau $2{,}5$ Kästchen Bewegungsenergie haben. Stelle die passende Starthöhe ein. Die Säule B ist verdeckt." }] },
    setup: { start: { ...BASIS, szene: S.pendel, start: 8, zStart: true, verdeckt: verdeckt("B") }, gesperrt: festAlles("start"), werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["ek-szene", "ek-konten"],
    ziel: { typ: "zustand", bedingungen: [{ groesse: "start", wert: 6.5, tol: 0.1, beschreibung: "Das Pendel hat bei B 2,5 Kästchen Bewegungsenergie", zuViel: "Bei dieser Starthöhe hat das Pendel an der Stelle B zu viel Bewegungsenergie", zuWenig: "Bei dieser Starthöhe hat das Pendel an der Stelle B zu wenig Bewegungsenergie" }] },
    tipps: [
      "Wie hoch liegt die Stelle B? Tippe im Bild auf B und lies die Säule H ab.",
      "Bei B sind die Kästchen auf zwei Konten verteilt. Beide zusammen sind so viele wie am Start.",
      "Zähle die Höhenenergie bei B und die gewünschte Bewegungsenergie zusammen. So viele Kästchen brauchst du am Start als Höhe.",
    ],
    lernziel: "Du berechnest aus den Konten an einer Stelle die nötige Starthöhe.",
    verstaendnis: { frage: "Das Pendel startet jetzt 1 Kästchen höher. Was ändert sich an der Stelle B?", optionen: ["1 Kästchen mehr im Konto H", "1 Kästchen mehr im Konto B", "In beiden Konten ein halbes Kästchen mehr"], richtig: 1, erklaerung: "Die Stelle B liegt immer gleich hoch, das Konto H bleibt dort also gleich. Das zusätzliche Kästchen steckt im Konto B." },
    musterloesung: { zustand: { start: 6.5 } },
  },
  {
    id: "ek-5-flummi",
    titel: "Das dritte Konto",
    sim: "energiekonten",
    anknuepfung: "Unten am Boden steht der Flummi einen Augenblick still. Er hat keine Höhe und keine Bewegung. Wo sind die Kästchen dann?",
    aufgabe: "Der Flummi wird am Boden zusammengedrückt. Dabei speichert er Spannenergie, das ist das Konto S. Stelle die Säulen für die Stellen 2, 3 und 4 ein. Sieh dir den Aufprall vorher in Zeitlupe an.",
    ablauf: { tun: [{ titel: "Säulen bauen", text: "Sieh dir den Aufprall in Zeitlupe an. Stelle dann die Säulen für die Stellen 2, 3 und 4 ein. S ist die Spannenergie." }] },
    setup: { start: { ...BASIS, szene: S.flummi, verdeckt: ALLE_VERDECKT, p1: platzCode(1), p2: platzCode(2), p3: platzCode(3) }, gesperrt: fest(), werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["ek-szene", "ek-konten"],
    ziel: { typ: "zustand", bedingungen: [...saeulenZiel(1, "Stelle 2"), ...saeulenZiel(2, "Stelle 3"), ...saeulenZiel(3, "Stelle 4")] },
    tipps: [
      "Tippe auf die Stellen 3 und 4 und vergleiche die Form des Flummis.",
      "An der Stelle 3 berührt er gerade erst den Boden und ist noch rund. An der Stelle 4 ist er platt und steht still.",
      "Frage dich an jeder Stelle: Ist er oben? Ist er schnell? Ist er zusammengedrückt? Nur diese Konten sind gefüllt, zusammen mit so vielen Kästchen wie am Start.",
    ],
    lernziel: "Du kennst die Spannenergie als drittes Konto und füllst es beim Aufprall richtig.",
    verstaendnis: { frage: "Woher kommt die Energie, die den Flummi wieder hochspringen lässt?", optionen: ["Aus dem Boden", "Aus dem Konto S", "Aus dem Konto H"], richtig: 1, erklaerung: "Am Boden ist die ganze Energie als Spannenergie im Flummi. Wenn er sich wieder ausdehnt, wird sie zu Bewegungsenergie." },
    musterloesung: { zustand: { ...setze(1, { H: 4, B: 4 }), ...setze(2, { B: 8 }), ...setze(3, { S: 8 }) } },
  },
  {
    id: "ek-6-fehler-finden",
    titel: "Fehler im Diagramm",
    sim: "energiekonten",
    anknuepfung: "Du baust Säulen für drei Konten. Jetzt prüfst du die Säulen von jemand anderem.",
    aufgabe: "Mia hat die Säulen für das Trampolin gebaut. Eine Stelle ist falsch. Finde sie, verbessere die Säulen und sage, was nicht stimmte.",
    ablauf: { tun: [{ titel: "Fehler beheben", text: "Mia hat die Säulen für das Trampolin gebaut. Eine Stelle ist falsch. Finde sie und verbessere die Säulen." }] },
    setup: {
      start: { ...BASIS, szene: S.trampolin, verdeckt: ALLE_VERDECKT, summe: false, p1: platzCode(0), p2: platzCode(3), p3: platzCode(4), ...setze(1, { H: 8 }), ...setze(2, { S: 8 }), ...setze(3, { H: 4, B: 8 }) },
      gesperrt: fest(), werkzeuge: [], ohneErklaerung: true,
    },
    anzeigen: ["ek-szene", "ek-konten"],
    ziel: {
      typ: "fehlersuche",
      bedingungen: [...saeulenZiel(1, "Stelle 1"), ...saeulenZiel(2, "Stelle 4"), ...saeulenZiel(3, "Stelle 5")],
      ursache: {
        frage: "Was war an Mias Säulen falsch?",
        optionen: ["Beim Hochspringen kamen Kästchen dazu.", "Beim tiefsten Punkt fehlte die Höhenenergie.", "Ganz oben fehlte die Bewegungsenergie."],
        richtig: 0,
      },
    },
    tipps: [
      "Zähle an jeder Stelle alle Kästchen zusammen. Wo passt die Zahl nicht zu den anderen?",
      "Das Kind startet mit 8 Kästchen. Keine Stelle darf mehr oder weniger haben.",
      "Lies an der auffälligen Stelle die Höhe am Zollstock ab. Die Höhenenergie stimmt, das andere Konto ist zu voll.",
    ],
    lernziel: "Du prüfst Energiekonten mit der Summe und findest einen Fehler.",
    musterloesung: { zustand: setze(3, { B: 4 }), ursache: 0 },
  },
  {
    id: "ek-7-federpendel",
    zusatz: true,
    titel: "Drei Konten gleichzeitig",
    sim: "energiekonten",
    anknuepfung: "Beim Flummi war am Boden nur ein Konto voll. Beim Federpendel sind in der Mitte alle drei Konten gefüllt.",
    aufgabe: "Ganz oben ist die Feder entspannt. An der Stelle 2 ist sie halb gedehnt und hat 2 Kästchen Spannenergie. Stelle die Säulen für die Stellen 2 und 3 ein.",
    ablauf: { tun: [{ titel: "Säulen bauen", text: "Oben ist die Feder entspannt. An der Stelle 2 hat sie 2 Kästchen Spannenergie. Stelle die Säulen für die Stellen 2 und 3 ein." }] },
    setup: { start: { ...BASIS, szene: S.federpendel, verdeckt: ALLE_VERDECKT, p1: platzCode(1), p2: platzCode(2) }, gesperrt: fest(), werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["ek-szene", "ek-konten"],
    ziel: { typ: "zustand", bedingungen: [...saeulenZiel(1, "Stelle 2"), ...saeulenZiel(2, "Stelle 3")] },
    tipps: [
      "Lies am Zollstock ab, wie hoch das Gewicht an der Stelle 2 hängt.",
      "Zwei der drei Konten kennst du an der Stelle 2 schon: die Höhe und die Spannenergie aus der Aufgabe.",
      "Am Start sind es 8 Kästchen. Ziehe an der Stelle 2 beide bekannten Konten davon ab. An der Stelle 3 hängt das Gewicht ganz unten und steht still.",
    ],
    lernziel: "Du bestimmst ein unbekanntes Konto aus der Summe der anderen.",
    verstaendnis: { frage: "Die Feder ist unten doppelt so weit gedehnt wie in der Mitte. Wie ändert sich die Spannenergie?", optionen: ["Sie wird doppelt so groß.", "Sie wird viermal so groß.", "Sie bleibt gleich groß."], richtig: 1, erklaerung: "In der Mitte sind es 2 Kästchen, unten 8 Kästchen. Doppelt so weit gedehnt heißt also viermal so viel Spannenergie." },
    musterloesung: { zustand: { ...setze(1, { H: 4, B: 2, S: 2 }), ...setze(2, { S: 8 }) } },
  },
  {
    id: "ek-8-looping",
    zusatz: true,
    titel: "Der niedrigste Start",
    sim: "energiekonten",
    anknuepfung: "Mit den Konten kannst du auch eine Achterbahn planen.",
    aufgabe: "Der Wagen hat keine Gegenräder. Oben im Looping darf er nicht zu langsam sein, sonst fällt er heraus. Finde die kleinste Starthöhe, bei der er es noch durch den Looping schafft, und lass ihn dort durchfahren.",
    ablauf: { tun: [{ titel: "Starthöhe", text: "Finde die kleinste Starthöhe, bei der der Wagen nicht aus dem Looping fällt. Lass ihn dort durchfahren." }] },
    setup: { start: { ...BASIS, szene: S.achterbahn, start: 8, zStart: true }, gesperrt: festAlles("start"), werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["ek-szene", "ek-konten"],
    ziel: {
      typ: "zustand",
      bedingungen: [
        { groesse: "start", wert: 5, tol: 0.1, beschreibung: "Kleinste Starthöhe gefunden", zuViel: "Es geht noch niedriger", zuWenig: "Von hier aus fällt der Wagen aus dem Looping" },
        { groesse: "looping", ist: true, beschreibung: "Der Wagen ist oben im Looping angekommen", offen: "Lass den Wagen fahren und halte ihn oben im Looping oder danach an" },
      ],
    },
    tipps: [
      "Lies ab, wie hoch der oberste Punkt des Loopings liegt. Reicht genau diese Starthöhe?",
      "Oben im Looping muss noch etwas im Konto B übrig sein. Sonst wäre der Wagen dort zu langsam.",
      "Verringere die Starthöhe in halben Schritten und lass den Wagen jedes Mal fahren. Nimm die letzte Höhe, bei der er nicht herausfällt.",
    ],
    lernziel: "Du findest durch planvolles Probieren die kleinste Starthöhe für den Looping.",
    verstaendnis: { frage: "Wie viele Kästchen Bewegungsenergie hat der Wagen dann oben im Looping?", optionen: ["Gar keine", "1 Kästchen", "5 Kästchen"], richtig: 1, erklaerung: "Der Wagen startet mit 5 Kästchen. Oben im Looping ist er 4 Kästchen hoch, also bleibt 1 Kästchen Bewegungsenergie." },
    musterloesung: { zustand: { start: 5, tick: tickAnStelle({ ...BASIS, szene: S.achterbahn, start: 5 }, 2) } },
  },
  // ---------- Teil 2: mit Umgebung ----------
  {
    id: "ek-9-wohin",
    titel: "Vorhersage: wie in echt",
    sim: "energiekonten",
    anknuepfung: "Bisher rollte die Skaterin ohne Ende hin und her. In echt wird sie langsamer und bleibt stehen.",
    aufgabe: "Jetzt läuft es wie in echt. Sage vorher, wo die 8 Kästchen sind, wenn die Skaterin unten steht. Lass sie dann bis zum Ende rollen. Schau dir auch das Wärmebild an.",
    ablauf: { vermuten: "Jetzt läuft es wie in echt. Die Skaterin rollt, bis sie unten steht.", tun: [{ titel: "Ausprobieren", text: "Lass die Skaterin bis zum Ende rollen. Schau dir auch das Wärmebild an." }] },
    setup: { start: SKATE_ECHT, gesperrt: festAlles(), werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["ek-szene", "ek-konten"],
    ziel: {
      typ: "vorhersage",
      vorhersage: { frage: "Wo sind die 8 Kästchen am Ende?", optionen: ["Sie sind verbraucht und nirgends mehr.", "Sie sind noch in der Skaterin.", "Sie sind in der Umgebung."], richtig: 2 },
      versuch: [{ groesse: "ruhe", ist: true, beschreibung: "Die Skaterin steht am Ende still", offen: "Lass die Skaterin rollen, bis sie von selbst steht. Schneller geht es mit „Zum Ende“" }],
      begruendung: {
        frage: "Woran erkennst du das?",
        optionen: [
          "Das Konto T hat am Ende 8 Kästchen: Bahn, Rollen und Luft sind etwas wärmer.",
          "Die Konten H und B sind am Ende leer: Die Energie der Skaterin ist verschwunden.",
          "Das Konto B hat am Ende 8 Kästchen: Die Skaterin könnte sofort weiterrollen.",
        ],
        richtig: 0,
        rueckmeldungen: [null, "Zwei Konten sind leer, das stimmt. Schau aber auch auf das dritte Konto und auf die Summe.", "Die Skaterin steht am Ende still. Kann dann noch etwas im Konto B sein?"],
      },
    },
    tipps: [
      "Schau auf die Säule T, während die Skaterin rollt. Wird sie je wieder kleiner?",
      "Durch Reibung werden Bahn, Rollen und Luft etwas wärmer. Diese thermische Energie steht im Konto T.",
      "Zähle am Ende alle drei Säulen zusammen und vergleiche mit dem Start.",
    ],
    lernziel: "Du erkennst, dass Energie nicht verloren geht: Sie ist am Ende als thermische Energie in der Umgebung.",
    musterloesung: { zustand: { tick: letzterTick(SKATE_ECHT) }, vorhersage: { wahl: 2, begruendung: 0 } },
  },
  {
    id: "ek-10-verdecktes-konto",
    titel: "Das verdeckte Konto",
    sim: "energiekonten",
    anknuepfung: "Die Energie geht in die Umgebung. Dort lässt sie sich schlecht messen, weil sie sich verteilt. Du findest sie trotzdem.",
    aufgabe: "Die Säule T ist verdeckt. Halte die Skaterin beim 1. und beim 3. Mal an der Stelle C an und lies ab. Baue dann beide Diagramme. Runde auf halbe Kästchen.",
    ablauf: { tun: [{ titel: "Säulen bauen", text: "Halte beim 1. und beim 3. Mal an der Stelle C an und lies ab. Baue dann beide Diagramme. Runde auf halbe Kästchen. T ist verdeckt." }] },
    setup: { start: { ...SKATE_ECHT, verdeckt: verdeckt("T"), p1: platzCode(2, 1), p2: platzCode(2, 3) }, gesperrt: fest(), werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["ek-szene", "ek-konten"],
    ziel: { typ: "zustand", bedingungen: [...saeulenZiel(1, "Stelle C, 1. Mal"), ...saeulenZiel(2, "Stelle C, 3. Mal")] },
    tipps: [
      "Mit „Nächste Stelle“ kommst du von Stelle zu Stelle. Zähle mit, wie oft die Skaterin bei C war.",
      "Bei C ist die Skaterin ganz unten. Lies die Bewegungsenergie ab und runde sie auf halbe Kästchen.",
      "Am Start waren es 8 Kästchen, und es sind immer noch 8. Was H und B nicht haben, gehört in das Konto T.",
    ],
    lernziel: "Du bestimmst die thermische Energie in der Umgebung aus der Summe der Konten.",
    verstaendnis: { frage: "Kann die Skaterin die thermische Energie aus der Umgebung zurückholen und wieder hochrollen?", optionen: ["Ja, wenn sie kurz wartet", "Nein, die Energie ist weg", "Nein, sie hat sich verteilt"], richtig: 2, erklaerung: "Die Energie ist noch da, aber in Bahn, Rollen und Luft verteilt. Von selbst sammelt sie sich nicht wieder." },
    musterloesung: { zustand: { ...setze(1, { B: 7.5, T: 0.5 }), ...setze(2, { B: 6, T: 2 }) } },
  },
  {
    id: "ek-11-messreihe",
    titel: "Messen: Wie viel geht in die Umgebung?",
    sim: "energiekonten",
    anknuepfung: "Zwischen dem 1. und dem 3. Mal ist die Säule T gewachsen. Jetzt misst du genauer nach.",
    aufgabe: "Miss die thermische Energie bei mindestens 5 Durchgängen. Halte dafür jedes Mal an derselben Stelle an und übernimm den Messwert. Sieh dir danach das Diagramm an.",
    ablauf: { tun: [{ titel: "Messen", text: "Halte jedes Mal an derselben Stelle an und übernimm den Messwert. Du brauchst mindestens 5 Durchgänge." }] },
    messauftrag: true,
    messplan: [
      { frage: "Was änderst du von Messung zu Messung?", optionen: ["Die Starthöhe", "Den Durchgang", "Die Stelle"], richtig: 1, erklaerung: "Du willst wissen, wie $T$ von Mal zu Mal wächst. Also darf sich nur eine Sache ändern." },
      { frage: "Was muss gleich bleiben?", optionen: ["Starthöhe und Stelle", "Nur die Starthöhe", "Nur die Stelle"], richtig: 0, erklaerung: "Startet die Skaterin anders oder misst du woanders, kannst du die Werte nicht vergleichen." },
    ],
    setup: { start: { ...SKATE_ECHT, zStart: true, messen: true }, gesperrt: festAlles("start"), werkzeuge: ["tabelle"], auswertungen: ["T-n"], ohneErklaerung: true },
    anzeigen: ["ek-szene", "ek-konten"],
    ziel: { typ: "kontrollreihe", spalte: "n", von: 1, bis: 30, n: 5, konstant: ["ort"], konstantEinstellung: ["start"], beschreibung: "mindestens 5 Durchgänge durch dieselbe Stelle" },
    tipps: [
      "Suche dir eine Stelle aus, an der die Skaterin oft vorbeikommt. Ganz oben kommt sie bald nicht mehr hin.",
      "Die Stelle C ist gut geeignet. Mit „Nächste Stelle“ hältst du immer genau dort an.",
      "Halte bei C an und tippe auf „Messwert übernehmen“. Geh dann weiter, bis die Skaterin wieder bei C ist, und miss erneut.",
    ],
    lernziel: "Du misst planvoll, wie die thermische Energie von Durchgang zu Durchgang wächst.",
    verstaendnis: { frage: "Wie wächst $T$ von Durchgang zu Durchgang?", optionen: ["Jedes Mal etwas weniger als vorher", "Jedes Mal genau gleich viel", "Jedes Mal etwas mehr als vorher"], richtig: 0, erklaerung: "Die Skaterin rollt jedes Mal ein kürzeres Stück hinauf. Auf dem kürzeren Weg geht weniger Energie in die Umgebung." },
    musterloesung: { messreihe: [1, 2, 3, 4, 5].map((n) => ({ tick: tickAnStelle(SKATE_ECHT, 2, n) })) },
  },
  {
    id: "ek-12-aufprall",
    titel: "Vorhersage: nach dem Aufprall",
    sim: "energiekonten",
    anknuepfung: "Bei der Skaterin wächst die Säule T langsam. Beim Flummi geht es auf einen Schlag.",
    aufgabe: "Der Flummi fällt 8 Kästchen tief. Beim ersten Aufprall gehen $1{,}6$ Kästchen in die Umgebung. Sage vorher, wie hoch er danach springt. Halte ihn dann nach dem ersten Aufprall am höchsten Punkt an.",
    ablauf: { vermuten: "Der Flummi fällt 8 Kästchen tief. Beim ersten Aufprall gehen $1{,}6$ Kästchen in die Umgebung.", tun: [{ titel: "Ausprobieren", text: "Lass den Flummi fallen. Halte ihn nach dem ersten Aufprall am höchsten Punkt an." }] },
    setup: { start: { ...BASIS, szene: S.flummi, umgebung: true }, gesperrt: festAlles(), werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["ek-szene", "ek-konten"],
    ziel: {
      typ: "vorhersage",
      vorhersage: { frage: "Wie hoch springt der Flummi nach dem ersten Aufprall?", optionen: ["$8$ Kästchen hoch", "$6{,}4$ Kästchen hoch", "$4$ Kästchen hoch", "$1{,}6$ Kästchen hoch"], richtig: 1 },
      versuch: [
        { groesse: "spruenge", wert: 1, tol: 0.1, beschreibung: "Der Flummi ist genau einmal aufgeprallt", zuViel: "Der Flummi ist schon öfter aufgeprallt. Geh zurück und halte früher an", zuWenig: "Der Flummi ist noch nicht aufgeprallt" },
        { groesse: "umkehr", ist: true, beschreibung: "Der Flummi ist am höchsten Punkt", offen: "Halte den Flummi am höchsten Punkt an, dort ist die Säule B leer" },
      ],
      begruendung: {
        frage: "Warum springt er genau so hoch?",
        optionen: [
          "Oben sind alle Kästchen in H, die nicht in T sind.",
          "Oben sind die Kästchen gleichmäßig auf H und T verteilt.",
          "Oben sind alle 8 Kästchen in H, denn Energie bleibt erhalten.",
        ],
        richtig: 0,
        rueckmeldungen: [null, "Lies beide Säulen oben ab. Sind sie wirklich gleich hoch?", "Die Summe bleibt gleich, das stimmt. Steht oben aber wirklich alles im Konto H?"],
      },
    },
    tipps: [
      "Wie viele Kästchen hat der Flummi am Start, und wie viele stehen nach dem Aufprall im Konto T?",
      "Am höchsten Punkt steht der Flummi einen Augenblick still, und er ist rund. Zwei Konten sind dann leer.",
      "Halte mit „Nächste Stelle“ nach dem Aufprall weiter an, bis die Säule B leer ist. Lies dann H und T ab.",
    ],
    lernziel: "Du sagst mit den Konten voraus, wie hoch ein Ball nach dem Aufprall springt.",
    musterloesung: { zustand: { tick: umkehrTick({ ...BASIS, szene: S.flummi, umgebung: true }, 200) }, vorhersage: { wahl: 1, begruendung: 0 } },
  },
  // ---------- Das Rätsel der Murmelbahn ----------
  {
    id: "ek-13-murmelbahn",
    titel: "Das Rätsel der Murmelbahn",
    sim: "energiekonten",
    anknuepfung: "In echt gibt jede Bewegung Energie an die Umgebung ab. Diese Murmel springt trotzdem höher, als sie gestartet ist.",
    aufgabe: "Die Murmel startet 6 Kästchen hoch und springt mehr als 8 Kästchen hoch. Sage vorher, woher die Energie kommt. Öffne dann den Kasten unter der Bahn, nimm heraus, was du findest, und lass die Murmel rollen, bis sie liegen bleibt.",
    ablauf: { vermuten: "Die Murmel startet 6 Kästchen hoch und springt mehr als 8 Kästchen hoch.", tun: [
      { titel: "Kasten öffnen", text: "Öffne den Kasten unter der Bahn und nimm heraus, was du findest.", regler: ["sockel", "batterie"], bis: [{ groesse: "batterie", ist: false, beschreibung: "Der Kasten ist leer", offen: "Öffne den Kasten und räume ihn leer" }] },
      { titel: "Rollen lassen", text: "Lass die Murmel rollen, bis sie liegen bleibt.", regler: [] },
    ] },
    setup: { start: { ...BASIS, szene: S.murmelbahn, umgebung: true, sockel: false, batterie: true, zKasten: true }, gesperrt: festAlles("sockel", "batterie"), werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["ek-szene", "ek-konten"],
    ziel: {
      typ: "vorhersage",
      vorhersage: { frage: "Woher kommt die zusätzliche Energie?", optionen: ["Sie entsteht durch den Schwung in der Bahn.", "Sie kommt aus dem Kasten unter der Bahn.", "Sie kommt aus der Wärme der Umgebung."], richtig: 1 },
      versuch: [
        { groesse: "batterie", ist: false, beschreibung: "Die Batterie ist herausgenommen", offen: "Öffne den Kasten und nimm die Batterie heraus" },
        { groesse: "ruhe", ist: true, beschreibung: "Die Murmel ist liegen geblieben", offen: "Lass die Murmel rollen, bis sie liegen bleibt" },
      ],
      begruendung: {
        frage: "Was zeigt dein Versuch ohne Batterie?",
        optionen: [
          "Ohne Batterie kommt die Murmel nicht mehr so hoch wie am Start. Die Energie kam aus der Batterie.",
          "Ohne Batterie läuft die Murmel genauso weiter. Die Energie kam aus dem Schwung der Bahn.",
          "Ohne Batterie kommt die Murmel noch höher. Die Batterie hat die Murmel nur gebremst.",
        ],
        richtig: 0,
        rueckmeldungen: [null, "Lass die Murmel ohne Batterie noch einmal rollen. Landet sie wieder oben in der Schale?", "Vergleiche den höchsten Punkt im Flug mit und ohne Batterie."],
      },
    },
    tipps: [
      "Sieh dir die Summe der Säulen vor und nach dem tiefsten Punkt der Bahn an. Wo kommen Kästchen dazu?",
      "In den Einstellungen kannst du den Kasten öffnen. Darin sitzt ein Elektromagnet, der die Murmel anzieht. Was treibt ihn an?",
      "Stelle die Batterie auf „herausgenommen“ und starte. Beobachte, wie hoch die Murmel jetzt springt und wo sie liegen bleibt.",
    ],
    lernziel: "Du erkennst: Kommen Kästchen dazu, muss es ein weiteres Konto geben, aus dem sie stammen.",
    musterloesung: { zustand: { sockel: true, batterie: false, tick: letzterTick({ ...BASIS, szene: S.murmelbahn, umgebung: true, batterie: false }) }, vorhersage: { wahl: 1, begruendung: 0 } },
  },
  {
    id: "ek-14-batterie",
    titel: "Alle Konten zusammen",
    sim: "energiekonten",
    anknuepfung: "In der Batterie steckt chemische Energie, das ist das Konto C. Sie gehört mit in die Rechnung.",
    aufgabe: "Am Start hat die Murmel 6 Kästchen Höhenenergie, und die volle Batterie hat 9 Kästchen chemische Energie. Halte die Murmel bei D an, lies ab und baue die Säulen für D. Runde auf halbe Kästchen. Das Konto C ist verdeckt.",
    ablauf: { tun: [{ titel: "Säulen bauen", text: "Am Start sind 6 Kästchen in H und 9 in C. Halte die Murmel bei D an, lies ab und baue die Säulen für D. Runde auf halbe Kästchen." }] },
    setup: { start: { ...BASIS, szene: S.murmelbahn, umgebung: true, sockel: true, batterie: true, verdeckt: verdeckt("C"), p1: platzCode(3) }, gesperrt: fest(), werkzeuge: [], ohneErklaerung: true },
    anzeigen: ["ek-szene", "ek-konten"],
    ziel: { typ: "zustand", bedingungen: saeulenZiel(1, "Stelle D") },
    tipps: [
      "Tippe im Bild auf die Stelle D und lies die drei sichtbaren Säulen ab.",
      "Zähle alle Kästchen am Start zusammen, auch die in der Batterie. So viele müssen es bei D auch sein.",
      "Trage erst H, B und T gerundet ein. Fülle dann C auf, bis die Summe wieder so groß ist wie am Start.",
    ],
    lernziel: "Du stellst eine vollständige Energiebilanz mit vier Konten auf.",
    verstaendnis: { frage: "Jemand verkauft eine Murmelbahn, die ohne Batterie für immer läuft. Kann das stimmen?", optionen: ["Ja, wenn die Bahn steil genug ist", "Nein, jede Runde geht Energie in die Umgebung", "Ja, denn Energie geht nie verloren"], richtig: 1, erklaerung: "Energie geht nicht verloren, aber sie verteilt sich in der Umgebung. Die Murmel hat jede Runde weniger. Ohne Nachschub bleibt sie liegen." },
    musterloesung: { zustand: setze(1, { H: 8.5, B: 0.5, C: 5.5, T: 0.5 }) },
  },
];

/** Einstieg vor dem ersten Level: Was zeigen die Säulen? */
const KONTO_LESEN: ErklaerLevel = {
  art: "erklaeren",
  id: "ek-e-konto-lesen",
  titel: "So liest du ein Energiekonto",
  anknuepfung: "Eine Skaterin steht oben in der Halfpipe und rollt los. Mit Energiekonten kannst du verfolgen, was dabei mit ihrer Energie passiert.",
  lernziel: "Du liest an den Säulen ab, wie viel Energie in jedem Konto ist.",
  bloecke: [
    { typ: "text", text: "Jede Säule ist ein Energiekonto. Ihre Höhe zeigt, wie viel Energie gerade darin ist. Gezählt wird in Kästchen.\nAm Anfang gibt es zwei Konten:\n1. H ist die Höhenenergie. Je höher die Skaterin ist, desto voller ist das Konto. Ist sie 1 Kästchen hoch, hat sie 1 Kästchen Höhenenergie.\n2. B ist die Bewegungsenergie. Je schneller die Skaterin ist, desto voller ist das Konto. Steht sie still, ist es leer." },
    { typ: "bild", bild: "energiekonten-lesen", unterschrift: "Was die eine Säule verliert, bekommt die andere dazu." },
    { typ: "text", text: "Die Umgebung gehört hier noch nicht dazu: Es gibt keine Reibung und keine Luft. Deshalb wechselt die Energie nur zwischen den beiden Konten." },
    { typ: "merke", text: "Eine Säule zeigt, wie viele Kästchen Energie in einem Konto sind. Ohne Umgebung wechseln die Kästchen nur das Konto. Zusammen bleiben es immer gleich viele." },
  ],
  fragen: [
    {
      frage: "Die Skaterin hat zusammen 8 Kästchen. Im Konto H sind gerade 5. Wie viele sind im Konto B?",
      optionen: ["3 Kästchen", "5 Kästchen", "8 Kästchen"],
      richtig: 0,
      erklaerung: "Beide Konten zusammen haben immer 8 Kästchen. Was nicht im Konto H ist, ist im Konto B.",
    },
    {
      frage: "Die Skaterin rollt hinunter, und die Säule H wird um 2 Kästchen kleiner. Was passiert mit diesen 2 Kästchen?",
      optionen: ["Sie sind verbraucht und weg.", "Sie wechseln in das Konto B.", "Sie bleiben oben in der Halfpipe."],
      richtig: 1,
      erklaerung: "Ohne Umgebung geht kein Kästchen weg. Die Skaterin wird tiefer und schneller: Die Säule H sinkt, die Säule B wächst.",
    },
  ],
};

const L = (...ids: string[]) => ids.map((id) => ENERGIEKONTEN_LEVEL.find((l) => l.id === id)!);

export const KURS: KursDef = {
  beschreibung: "Eine Skaterin, ein Pendel, ein Flummi und eine rätselhafte Murmelbahn: Du verfolgst, wohin die Energie geht, erst ohne und dann mit Umgebung.",
  leitfrage: "Eine Skaterin rollt hin und her und bleibt irgendwann stehen. Wo ist ihre Energie geblieben?",
  antwort: "Die Energie wandert zwischen den Konten: Höhenenergie, Bewegungsenergie und Spannenergie. In echt geht bei jeder Bewegung ein Teil als thermische Energie in die Umgebung. Zusammen bleiben es immer gleich viele Kästchen. Am Ende ist die ganze Energie der Skaterin in der Umgebung verteilt.",
  kapitel: [
    {
      id: "ek-hoehe-bewegung", uebung: "phy7-energie-konten", titel: "Ohne Umgebung: Höhe und Bewegung", lernziel: "Du beschreibst Bewegungen mit Höhenenergie und Bewegungsenergie.",
      frage: "Was passiert mit der Höhenenergie, wenn etwas hinunterrollt?",
      fazit: "Höhenenergie wird zu Bewegungsenergie und wieder zurück. Zusammen bleiben es gleich viele Kästchen. Offen ist, was beim Zusammendrücken passiert.",
      level: [KONTO_LESEN, ...L("ek-1-konten-lesen", "ek-2-saeulen-bauen", "ek-3-andere-seite", "ek-4-starthoehe")],
    },
    {
      id: "ek-spannenergie", uebung: "phy7-energie-konten", titel: "Ohne Umgebung: Spannenergie", lernziel: "Du nimmst die Spannenergie als drittes Konto dazu und prüfst mit der Summe.",
      frage: "Wo ist die Energie, wenn etwas weder hoch noch schnell ist?",
      fazit: "Sie steckt als Spannenergie in dem, was zusammengedrückt oder gedehnt ist. Auch mit drei Konten bleibt die Summe gleich. In echt bleibt aber alles irgendwann stehen.",
      level: L("ek-5-flummi", "ek-6-fehler-finden", "ek-7-federpendel", "ek-8-looping"),
    },
    {
      id: "ek-umgebung", uebung: "phy7-energie-umgebung", titel: "Mit Umgebung: wie in echt", lernziel: "Du nimmst die Umgebung als eigenes Konto dazu und erklärst, warum Bewegungen enden.",
      frage: "Wohin geht die Energie, wenn etwas langsamer wird?",
      fazit: "Sie geht als thermische Energie in die Umgebung und verteilt sich dort. Verloren ist sie nicht, die Summe bleibt gleich.",
      level: L("ek-9-wohin", "ek-10-verdecktes-konto", "ek-11-messreihe", "ek-12-aufprall"),
    },
    {
      id: "ek-murmelbahn", uebung: "phy7-energie-konten", titel: "Mit Umgebung: das Rätsel der Murmelbahn", lernziel: "Du löst mit einer vollständigen Bilanz ein Rätsel.",
      frage: "Kann eine Murmelbahn für immer laufen?",
      fazit: "Nur solange Energie nachkommt, hier aus der Batterie. Ist sie leer, bleibt die Murmel liegen, und die ganze Energie ist in der Umgebung.",
      level: L("ek-13-murmelbahn", "ek-14-batterie"),
    },
  ],
};
