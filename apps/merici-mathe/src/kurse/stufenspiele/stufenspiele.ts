// Spiele mit Stufen als Kurse: Zugspiele gegen die App (je Variante ein Kapitel) und Einzelspiele, je drei Stufen, jede Stufe ein
// Level. Nur Daten, denn auch der Server-Katalog liest sie. Regeln und Texte der Spiele: src/spiele und packages/kern/src/spiele.
// Level-id: <kurs>-<variante>-<stufe>, bei Einzelspielen <kurs>-<stufe>. Sie steht im Fortschritt und in Freigaben: nie ändern.
import { SOLO_SPIELE, SOLO_VARIANTE, SPIELE } from "@schule/kern/src/spiele";
import type { GegnerStufe } from "@schule/kern/src/spiele/types";
import type { KinderKurs } from "@schule/kurse/src/ui/kinderkurs/kurs.ts";
import "../../spiele";

export interface StufenLevel { spiel: string; variante: string; stufe: GegnerStufe }

const STUFEN: readonly GegnerStufe[] = [1, 2, 3];
const GEGNER: Record<GegnerStufe, { titel: string; text: string }> = {
  1: { titel: "Stufe 1, leichter Gegner", text: "Die App probiert herum." },
  2: { titel: "Stufe 2, kluger Gegner", text: "Die App spielt manchmal klug." },
  3: { titel: "Stufe 3, starker Gegner", text: "Die App spielt so gut sie kann." },
};

const level = new Map<string, StufenLevel>();
type Angaben = Omit<KinderKurs, "id" | "bild" | "kapitel" | "titel"> & { titel?: string };

/** Zugspiel: Varianten in der Reihenfolge des Kurses */
function zugspiel(id: string, spiel: string, varianten: readonly string[], angaben: Angaben): KinderKurs {
  const def = SPIELE[spiel]!;
  return {
    id, titel: def.titel, bild: `/kurse/${id}.webp`, ...angaben,
    kapitel: varianten.map((variante) => {
      const v = def.varianten.find((x) => x.id === variante)!;
      return {
        id: `${id}-${variante}`, titel: v.titel, frage: v.kurz,
        level: STUFEN.map((stufe) => {
          const levelId = `${id}-${variante}-${stufe}`;
          level.set(levelId, { spiel, variante, stufe });
          return { id: levelId, titel: GEGNER[stufe].titel };
        }),
      };
    }),
  };
}

/** Einzelspiel: `namen` sagt je Stufe, was dazukommt */
function einzelspiel(id: string, kapitel: string, namen: Record<GegnerStufe, string>, angaben: Angaben): KinderKurs {
  const info = SOLO_SPIELE[id]!;
  return {
    id, titel: info.titel, bild: `/kurse/${id}.webp`, ...angaben,
    kapitel: [{
      id: `${id}-kapitel-1`, titel: kapitel, frage: info.ziel,
      level: STUFEN.map((stufe) => {
        level.set(`${id}-${stufe}`, { spiel: id, variante: SOLO_VARIANTE, stufe });
        return { id: `${id}-${stufe}`, titel: `Stufe ${stufe}, ${namen[stufe]}` };
      }),
    }],
  };
}

export const STUFENSPIELE: readonly KinderKurs[] = [
  zugspiel("wer-sagt-20", "wer-sagt-20", ["zwanzig", "dreissig", "fuenfundzwanzig"], {
    beschreibung: "Ihr zählt abwechselnd weiter. Wer die letzte Zahl sagt, gewinnt.",
    jahrgang: 5, gebiet: "Zahlen und Größen", thema: "kapitel-2",
  }),
  zugspiel("teilerjagd", "teilerjagd", ["bis14", "bis18", "bis30"], {
    beschreibung: "Nimm eine Zahl, dann bekommt dein Gegner ihre Teiler. Wer am Ende mehr Punkte hat, gewinnt.",
    jahrgang: 5, gebiet: "Zahlen und Größen", thema: "kapitel-6",
  }),
  zugspiel("nim", "nim-zahlenstrahl", ["minus15", "minus20", "ziel5", "rueck"], {
    beschreibung: "Der Frosch springt abwechselnd weiter. Wer genau die Zielzahl erreicht, gewinnt.",
    jahrgang: 7, gebiet: "Zahlen und Größen", thema: "f7-kapitel-3",
  }),
  zugspiel("schiffe-versenken", "schiffe-koordinaten", ["klein", "gross", "schraeg"], {
    titel: "Schiffe versenken",
    beschreibung: "Finde die Flotte des Gegners mit Koordinaten in allen vier Quadranten.",
    jahrgang: 7, gebiet: "Zahlen und Größen", thema: "f7-kapitel-3",
  }),
  einzelspiel("konstruktions-werkstatt", "Mit Zirkel und Lineal", { 1: "Grundkonstruktionen", 2: "Anwenden", 3: "Dreieck und Kreis" }, {
    beschreibung: "Konstruiere nur mit Zirkel und Lineal, am besten in wenigen Schritten.",
    jahrgang: 7, gebiet: "Geometrie", thema: "f7-kapitel-5",
  }),
  einzelspiel("zufalls-detektiv", "Wem gehört das Säckchen?", { 1: "zwei Farben", 2: "drei Farben", 3: "vier Verdächtige" }, {
    beschreibung: "Zieh Kugeln, vergleiche die Anteile und klage die richtige Figur an.",
    jahrgang: 7, gebiet: "Daten und Zufall", thema: "f7-kapitel-6",
  }),
  zugspiel("dreiecks-landnahme", "dreiecks-landnahme", ["waagerecht", "beliebig"], {
    beschreibung: "Nimm Land mit Dreiecken und rechne ihre Flächen aus. Wer zuerst 40 Punkte hat, gewinnt.",
    jahrgang: 8, gebiet: "Geometrie", thema: "k8-kapitel-2",
  }),
  zugspiel("schraege-quadrate", "schraege-quadrate", ["gerade", "schraeg", "gross"], {
    beschreibung: "Setz Punkte ins Gitter, vollende Quadrate und rechne ihre Fläche aus.",
    jahrgang: 9, gebiet: "Geometrie", thema: "k9-kapitel-2",
  }),
  zugspiel("mal-tausend", "mal-tausend", ["hundert", "tausend", "kleine"], {
    beschreibung: "Multipliziert abwechselnd, bis die Rakete den Mond erreicht. Wer zuerst ankommt, gewinnt.",
    jahrgang: 10, gebiet: "Funktionen", thema: "k10-kapitel-3",
  }),
  zugspiel("zwischen-duell", "zwischen-duell", ["sechs", "zehn", "zwoelf"], {
    beschreibung: "Nennt abwechselnd Brüche, die in die Lücke passen. Wer keinen mehr findet, verliert.",
    jahrgang: 10, gebiet: "Zahlen und Größen", thema: "k10-kapitel-7",
  }),
  einzelspiel("uboot-jagd", "Drei U-Boote", { 1: "mit Lotfußpunkt", 2: "nur mit Abstand", 3: "fahrende U-Boote" }, {
    beschreibung: "Leg Sonar-Geraden durch das Meer und finde das U-Boot mit den Echos.",
    jahrgang: 12, gebiet: "Geometrie", thema: "k12-kapitel-5",
  }),
];

export const stufenLevel = (levelId: string): StufenLevel | undefined => level.get(levelId);
export const alleStufenLevel = (): ReadonlyMap<string, StufenLevel> => level;
/** Spiel des Kurses, das auch zu zweit an zwei Geräten geht; null bei Einzelspielen */
export function zuZweitSpiel(kursId: string): string | null {
  for (const [id, l] of level) if (id.startsWith(`${kursId}-`) && SPIELE[l.spiel]) return l.spiel;
  return null;
}

/** Aufgabe und Tipp als Text für den Server-Katalog (Lehrkraft, Lernstand) */
export function stufenText(levelId: string): { text: string; tipp: string } | undefined {
  const l = level.get(levelId);
  if (!l) return undefined;
  const def = SPIELE[l.spiel];
  if (def) {
    const v = def.varianten.find((x) => x.id === l.variante)!;
    return { text: [v.kurz, v.ziel, GEGNER[l.stufe].text].filter(Boolean).join(" "), tipp: def.tippNachNiederlage ?? v.anleitung ?? v.kurz };
  }
  const info = SOLO_SPIELE[l.spiel]!;
  return { text: `${info.stufen[l.stufe]} ${info.ziel}`, tipp: info.anleitung ?? info.kurz };
}
