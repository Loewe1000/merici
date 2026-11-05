// Gemeinsame Helfer für Kapitel 5 (Volumen und Oberflächeninhalt).
// Größen intern immer ganzzahlig in der kleinsten Einheit: Längen in mm, Flächen in mm², Volumen in mm³.
// Zeichnungen: Koordinaten in Kästchen, x nach rechts, y nach UNTEN (wie FigureItem).

import type { Content, FigureItem, Inline, Level, Mistake, NumberGap, Pt, Rng, Step, Task, WorkedLine } from "../types";
import { fmt, num, sel } from "./util-k1b";

export { choice, fmt, matchNode, NAMES, num, pick, randInt, sample, sel, shuffle, sortNode, text } from "./util-k1b";

export type Draft = Omit<Task, "blockId" | "level" | "key">;
export type Gen = (level: Level, rng: Rng) => Draft;

/** Schritt mit ausdrücklich geschriebenem Lösungsweg (worked). Ohne worked bricht die Enrichment-Stufe ab. */
export const step = (instruction: string, content: Content[], hint: string, explanation: string, worked?: WorkedLine[]): Step => ({ instruction, content, hint, explanation, ...(worked ? { worked } : {}) });
export const mistake = (value: number, message: string): Mistake => ({ value, message });

/** Fehlerkarte: von Hand je Fehlerart geschrieben (Warum, Regel, Weiter, Stichwort für den Lernstand, Zeile im Lösungsweg). */
export interface Card {
  why: string;
  rule?: string;
  next: string;
  /** Fehlerart in 1–3 Wörtern (fließt in den Lernstand) */
  tag: string;
  /** eine Zeile für den Lösungsweg, ohne „Deine …:“ */
  short: string;
  code?: string;
  /** Zeile im Lösungsweg (Standard: die letzte) */
  row?: number;
}
/** Fehlerwert mit Fehlerkarte */
export const mk = (value: number, message: string, c: Card): Mistake => ({ value, message, ...c });
/** Zeile des Lösungswegs */
export const wk = (title: string, text: string, calc?: string[]): WorkedLine => ({ title, text, ...(calc && calc.length ? { calc } : {}) });
/** dieselbe Karte mit anderer Lösungswegzeile */
export const atRow = (m: Mistake, row: number): Mistake => ({ ...m, row });

/** Zahlenlücke mit Einheit hinter dem Feld */
export const gapU = (answer: number, unit: string, mistakes: Mistake[] = [], extra: Partial<NumberGap> = {}): NumberGap =>
  num(answer, { unit, mistakes, ...extra });

export const RICHTIG_FALSCH = ["richtig", "falsch"];

// ---------------------------------------------------------------------------
// Einheiten

export type Kind = "L" | "A" | "V";

export interface MUnit {
  sym: string;
  /** Faktor zur kleinsten Einheit (mm, mm², mm³) */
  f: number;
  kind: Kind;
  name: string;
}

export const LEN = {
  km: { sym: "km", f: 1_000_000, kind: "L", name: "Kilometer" },
  m: { sym: "m", f: 1000, kind: "L", name: "Meter" },
  dm: { sym: "dm", f: 100, kind: "L", name: "Dezimeter" },
  cm: { sym: "cm", f: 10, kind: "L", name: "Zentimeter" },
  mm: { sym: "mm", f: 1, kind: "L", name: "Millimeter" },
} satisfies Record<string, MUnit>;

export const AREA = {
  km2: { sym: "km²", f: 1_000_000_000_000, kind: "A", name: "Quadratkilometer" },
  ha: { sym: "ha", f: 10_000_000_000, kind: "A", name: "Hektar" },
  a: { sym: "a", f: 100_000_000, kind: "A", name: "Ar" },
  m2: { sym: "m²", f: 1_000_000, kind: "A", name: "Quadratmeter" },
  dm2: { sym: "dm²", f: 10_000, kind: "A", name: "Quadratdezimeter" },
  cm2: { sym: "cm²", f: 100, kind: "A", name: "Quadratzentimeter" },
  mm2: { sym: "mm²", f: 1, kind: "A", name: "Quadratmillimeter" },
} satisfies Record<string, MUnit>;

export const VOL = {
  m3: { sym: "m³", f: 1_000_000_000, kind: "V", name: "Kubikmeter" },
  dm3: { sym: "dm³", f: 1_000_000, kind: "V", name: "Kubikdezimeter" },
  l: { sym: "ℓ", f: 1_000_000, kind: "V", name: "Liter" },
  cm3: { sym: "cm³", f: 1000, kind: "V", name: "Kubikzentimeter" },
  ml: { sym: "mℓ", f: 1000, kind: "V", name: "Milliliter" },
  mm3: { sym: "mm³", f: 1, kind: "V", name: "Kubikmillimeter" },
} satisfies Record<string, MUnit>;

/** Würfel-Einheiten groß → klein */
export const CUBE_UNITS: MUnit[] = [VOL.m3, VOL.dm3, VOL.cm3, VOL.mm3];
/** Längeneinheiten, die zu den Würfel-Einheiten passen */
export const LEN_UNITS: MUnit[] = [LEN.m, LEN.dm, LEN.cm, LEN.mm];
export const AREA_UNITS: MUnit[] = [AREA.m2, AREA.dm2, AREA.cm2, AREA.mm2];

/** cm → cm² bzw. cm³ */
export const areaOf = (len: MUnit): MUnit => AREA_UNITS[LEN_UNITS.indexOf(len)];
export const volOf = (len: MUnit): MUnit => CUBE_UNITS[LEN_UNITS.indexOf(len)];

/** Maßzahl von v (kleinste Einheit) in unit */
export const inUnit = (v: number, unit: MUnit) => v / unit.f;
export const isWhole = (v: number, unit: MUnit) => v % unit.f === 0;

/** „3 dm³“ – v in kleinster Einheit; Kommazahlen nur, wenn exakt (Division durch Zehnerpotenz). */
export const q = (v: number, unit: MUnit) => `${fmt(v / unit.f)} ${unit.sym}`;

/** „3 cm“ usw. aus Maßzahl */
export const u = (n: number, sym: string) => `${fmt(n)} ${sym}`;

/** Umrechnungszahl zwischen benachbarten Einheiten derselben Art */
export const STEP_FACTOR: Record<Kind, number> = { L: 10, A: 100, V: 1000 };
export const KIND_NAME: Record<Kind, string> = { L: "Längeneinheiten", A: "Flächeneinheiten", V: "Volumeneinheiten" };

/**
 * Fehlerhinweise für eine Volumen-Umrechnung a (in big) → small bzw. zurück.
 * dir "down": richtige Antwort a·f; "up": a:f. Alle Karten von Hand geschrieben (row = Zeile im Lösungsweg, Standard: letzte).
 */
export function volFactorMistakes(value: number, f: number, dir: "down" | "up", big: MUnit, small: MUnit, row?: number): Mistake[] {
  const out: Mistake[] = [];
  const apply = (x: number) => (dir === "down" ? value * x : value / x);
  const rw = row === undefined ? {} : { row };
  const push = (x: number, message: string, c: Card) => {
    const w = apply(x);
    if (x >= 1 && Number.isInteger(w) && w > 0) out.push({ ...mk(w, message, c), ...rw });
  };
  const line = `1 ${big.sym} = ${fmt(f)} ${small.sym}`;
  if (f === 1000) {
    push(100, `Bei Volumeneinheiten ist die Umrechnungszahl 1000 – nicht 100 wie bei Flächeneinheiten. ${line}.`, {
      why: "Der Hunderterschritt gilt für Flächeneinheiten, weil eine Fläche zwei Richtungen hat. Ein Volumen hat drei Richtungen: Länge, Breite und Höhe.",
      rule: "Längen: Zehnerschritte. Flächen: Hunderterschritte. Volumen: Tausenderschritte.",
      next: "Überlege, wie viele kleine Würfel in eine Reihe, in eine Schicht und in den ganzen großen Würfel passen.",
      tag: "Umrechnungszahl 100", short: "Beim Volumen ist die Umrechnungszahl nicht 100, das gilt für Flächen.", code: "k5.vol-faktor100",
    });
    push(10, `Bei Volumeneinheiten ist die Umrechnungszahl 1000 – nicht 10 wie bei Längeneinheiten. ${line}.`, {
      why: "Der Zehnerschritt gilt für Längen. Beim Volumen kommen die Breite und die Höhe dazu, und jede bringt noch einmal einen Zehnerschritt mit.",
      rule: "Längen: Zehnerschritte. Flächen: Hunderterschritte. Volumen: Tausenderschritte.",
      next: "Rechne drei Zehnerschritte hintereinander: So viele kleine Würfel passen in den großen Würfel.",
      tag: "Umrechnungszahl 10", short: "Beim Volumen ist die Umrechnungszahl nicht 10, das gilt für Längen.", code: "k5.vol-faktor10",
    });
  } else if (f > 1000) {
    const stufen = f === 1_000_000 ? "zwei" : "drei";
    const wenig = f === 1_000_000 ? "eine" : "zwei";
    push(f / 1000, `Von ${big.sym} bis ${small.sym} sind es ${stufen} Stufen – jedes Mal mal 1000. ${line}.`, {
      why: `Zwischen den beiden Einheiten liegen ${stufen} Stufen. Du hast nur ${wenig} Stufe${wenig === "eine" ? "" : "n"} umgerechnet.`,
      rule: "Jede Stufe bei Volumeneinheiten ist ein Tausenderschritt.",
      next: "Zähle in der Einheitentafel die Stufen von der Ausgangseinheit bis zur Zieleinheit und rechne für jede Stufe um.",
      tag: "Stufe vergessen", short: `Es sind ${stufen} Stufen, nicht weniger.`, code: "k5.vol-stufe",
    });
    if (f === 1_000_000) push(10_000, `Bei Volumeneinheiten ist die Umrechnungszahl 1000 je Stufe, nicht 100. ${line}.`, {
      why: "Du hast je Stufe mit dem Hunderterschritt gerechnet, wie es bei Flächeneinheiten richtig wäre. Beim Volumen ist jede Stufe größer.",
      rule: "Längen: Zehnerschritte. Flächen: Hunderterschritte. Volumen: Tausenderschritt je Stufe.",
      next: "Rechne Stufe für Stufe mit der Umrechnungszahl für Volumen.",
      tag: "Umrechnungszahl 100", short: "Je Stufe gilt beim Volumen nicht 100.", code: "k5.vol-faktor100",
    });
  }
  if (f > 1) {
    const back = dir === "down" ? value / f : value * f;
    if (Number.isInteger(back) && back > 0) {
      out.push({ ...mk(back, dir === "down" ? "Falsche Richtung: In der kleineren Einheit wird die Maßzahl größer." : "Falsche Richtung: In der größeren Einheit wird die Maßzahl kleiner.", dir === "down" ? {
        why: "Du hast durch die Umrechnungszahl geteilt. Kleine Einheiten sind kleine Würfel, davon passen mehr in denselben Körper – die Maßzahl wird also größer.",
        rule: "Kleinere Einheit: Maßzahl größer (mal). Größere Einheit: Maßzahl kleiner (durch).",
        next: "Frage dich: Ist die Zieleinheit größer oder kleiner? Entscheide dann, ob du mal oder durch rechnest.",
        tag: "Richtung vertauscht", short: "Zieleinheit ist kleiner: Die Maßzahl muss größer werden.", code: "k5.vol-richtung",
      } : {
        why: "Du hast mit der Umrechnungszahl multipliziert. Große Einheiten sind große Würfel, davon braucht man weniger – die Maßzahl wird also kleiner.",
        rule: "Kleinere Einheit: Maßzahl größer (mal). Größere Einheit: Maßzahl kleiner (durch).",
        next: "Frage dich: Ist die Zieleinheit größer oder kleiner? Entscheide dann, ob du mal oder durch rechnest.",
        tag: "Richtung vertauscht", short: "Zieleinheit ist größer: Die Maßzahl muss kleiner werden.", code: "k5.vol-richtung",
      }), ...rw });
    }
  } else {
    for (const x of [1000, 1 / 1000]) {
      const w = value * x;
      if (Number.isInteger(w) && w > 0) out.push({ ...mk(w, `Hier musst du nicht umrechnen: 1 ${big.sym} = 1 ${small.sym}.`, {
        why: "Liter und Kubikdezimeter (sowie Milliliter und Kubikzentimeter) sind dasselbe Volumen mit zwei Namen. Beim Wechsel zwischen ihnen ändert sich nichts an der Maßzahl.",
        rule: "1 ℓ = 1 dm³ und 1 mℓ = 1 cm³.",
        next: "Prüfe, ob beide Einheiten zu diesem Paar gehören. Dann schreibst du dieselbe Maßzahl mit der neuen Einheit.",
        tag: "Liter verwechselt", short: "Liter und Kubikdezimeter sind gleich groß, die Maßzahl bleibt.", code: "k5.vol-liter",
      }), ...rw });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Rechnen

export const prod = (values: readonly number[]) => values.reduce((a, b) => a * b, 1);
export const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
export const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

/** Oberflächeninhalt eines Quaders */
export const surface = (a: number, b: number, c: number) => 2 * (a * b + a * c + b * c);

export type VolRows = Partial<Record<"add" | "surface" | "ab" | "ac" | "bc" | "edges", number>>;

/** typische Fehler beim Volumen a·b·c (a = Länge, b = Breite, c = Höhe); rows = Zeile im Lösungsweg je Fehlerart */
export function volumeMistakes(a: number, b: number, c: number, areaSym: string, rows: VolRows = {}): Mistake[] {
  const at = (k: keyof VolRows, m: Mistake): Mistake => (rows[k] === undefined ? m : { ...m, row: rows[k] });
  const rule = "Volumen eines Quaders = Länge · Breite · Höhe.";
  return [
    at("add", mk(a + b + c, "Du hast die Kantenlängen addiert. Für das Volumen musst du sie multiplizieren.", {
      why: "Wenn man die drei Kanten zusammenzählt, entsteht wieder nur eine Länge. Ein Volumen sagt aber, wie viele Einheitswürfel in den Körper passen.",
      rule, next: "Rechne zuerst Länge · Breite und nimm das Ergebnis dann mal die Höhe.",
      tag: "Kanten addiert", short: "Die Kanten wurden addiert statt multipliziert.", code: "k5.vol-add",
    })),
    at("surface", mk(surface(a, b, c), `Das ist der Oberflächeninhalt (in ${areaSym}). Gesucht ist das Volumen: Länge · Breite · Höhe.`, {
      why: "Diese Zahl bekommst du, wenn du alle sechs Außenflächen des Quaders zusammenzählst. Das sagt, wie viel Papier man zum Einpacken braucht, nicht, wie viele Würfel hineinpassen.",
      rule, next: "Vergiss die Außenflächen: Berechne die unterste Schicht (Länge · Breite) und dann alle Schichten bis zur Höhe.",
      tag: "Oberfläche statt Volumen", short: "Das ist der Oberflächeninhalt, nicht das Volumen.", code: "k5.vol-oberflaeche",
    })),
    at("ab", mk(a * b, "Das ist nur die Grundfläche. Wie viele solche Schichten liegen übereinander?", {
      why: "Länge mal Breite ergibt die unterste Schicht aus Würfeln. Darüber liegen aber noch weitere Schichten.",
      rule, next: "Frage dich: Wie viele Schichten liegen übereinander? Nimm die Grundfläche mal diese Anzahl.",
      tag: "nur Grundfläche", short: "Länge · Breite ist erst eine Schicht.", code: "k5.vol-grundflaeche",
    })),
    at("ac", mk(a * c, "Das ist nur die Vorderfläche. Es fehlt noch die dritte Kante.", {
      why: "Länge mal Höhe ist die Fläche, die man von vorn sieht. Sie zählt nur eine einzige Reihe von Würfeln in der Tiefe.",
      rule, next: "Überlege, wie viele solcher Schichten hintereinander liegen, und nimm diese Anzahl mal.",
      tag: "nur Vorderfläche", short: "Länge · Höhe ist nur die Vorderfläche.", code: "k5.vol-flaeche",
    })),
    at("bc", mk(b * c, "Das ist nur eine Seitenfläche. Es fehlt noch die dritte Kante.", {
      why: "Breite mal Höhe ist die Fläche an der Seite. Sie zählt nur eine einzige Reihe von Würfeln in der Länge.",
      rule, next: "Überlege, wie viele solcher Schichten nebeneinander liegen, und nimm diese Anzahl mal.",
      tag: "nur Seitenfläche", short: "Breite · Höhe ist nur die Seitenfläche.", code: "k5.vol-flaeche",
    })),
    at("edges", mk(4 * (a + b + c), "Das ist die Summe aller Kantenlängen, nicht das Volumen.", {
      why: "So viel Draht bräuchte man für ein Kantenmodell des Quaders: Er hat vier lange, vier breite und vier hohe Kanten. Ein Volumen ist aber etwas anderes.",
      rule, next: "Multipliziere die drei Kantenlängen, statt sie zu zählen.",
      tag: "Kantenlänge insgesamt", short: "Das ist die Kantenlänge insgesamt, nicht das Volumen.", code: "k5.vol-kantensumme",
    })),
  ];
}

export type SurfRows = Partial<Record<"half" | "vol" | "noSide" | "noFront" | "noBase" | "sixAb", number>>;

/** typische Fehler beim Oberflächeninhalt 2·(ab + ac + bc) */
export function surfaceMistakes(a: number, b: number, c: number, volSym: string, rows: SurfRows = {}): Mistake[] {
  const ab = a * b, ac = a * c, bc = b * c;
  const at = (k: keyof SurfRows, m: Mistake): Mistake => (rows[k] === undefined ? m : { ...m, row: rows[k] });
  const rule = "Ein Quader hat sechs Flächen. Je zwei gegenüberliegende sind gleich groß.";
  return [
    at("half", mk(ab + ac + bc, "Jede Fläche kommt zweimal vor: oben und unten, vorne und hinten, links und rechts. Hast du mal 2 genommen?", {
      why: "Du hast von jeder der drei Flächenarten nur eine gezählt. Am Quader gibt es aber jede Fläche zweimal: oben und unten, vorne und hinten, links und rechts.",
      rule, next: "Rechne die drei verschiedenen Flächen aus und verdopple die Summe (oder jede Fläche einzeln).",
      tag: "Fläche nur einmal gezählt", short: "Jede Fläche kommt zweimal vor.", code: "k5.o-einmal",
    })),
    at("vol", mk(a * b * c, `Das ist das Volumen (in ${volSym}). Gesucht ist die Oberfläche: die Summe aller sechs Flächen.`, {
      why: "Länge mal Breite mal Höhe sagt, wie viele Würfel in den Quader passen. Gefragt ist aber, wie groß die Außenhaut ist.",
      rule, next: "Berechne die drei verschiedenen Rechtecke (Boden, Vorderseite, Seite), verdopple sie und addiere.",
      tag: "Volumen statt Oberfläche", short: "Das ist das Volumen, gesucht ist die Oberfläche.", code: "k5.o-volumen",
    })),
    at("noSide", mk(2 * ab + 2 * ac + bc, "Eine Seitenfläche fehlt. Ein Quader hat sechs Flächen.", {
      why: "Von den drei Flächenarten hast du eine nur einmal gezählt. Auch sie gibt es zweimal, links und rechts.",
      rule, next: "Zähle die sechs Flächen einzeln ab: oben, unten, vorne, hinten, links, rechts.",
      tag: "Fläche vergessen", short: "Eine Seitenfläche fehlt.", code: "k5.o-vergessen",
    })),
    at("noFront", mk(2 * ab + ac + 2 * bc, "Eine Fläche fehlt – vorne und hinten sind zwei Flächen.", {
      why: "Von den drei Flächenarten hast du eine nur einmal gezählt. Auch sie gibt es zweimal, vorne und hinten.",
      rule, next: "Zähle die sechs Flächen einzeln ab: oben, unten, vorne, hinten, links, rechts.",
      tag: "Fläche vergessen", short: "Vorne oder hinten fehlt.", code: "k5.o-vergessen",
    })),
    at("noBase", mk(ab + 2 * ac + 2 * bc, "Eine Fläche fehlt – Grund- und Deckfläche sind zwei Flächen.", {
      why: "Von den drei Flächenarten hast du eine nur einmal gezählt. Auch sie gibt es zweimal, oben und unten.",
      rule, next: "Zähle die sechs Flächen einzeln ab: oben, unten, vorne, hinten, links, rechts.",
      tag: "Fläche vergessen", short: "Grund- oder Deckfläche fehlt.", code: "k5.o-vergessen",
    })),
    at("noSide", mk(2 * ab + 2 * ac, "Dir fehlen die beiden Seitenflächen (links und rechts).", {
      why: "Du hast nur vier der sechs Flächen berücksichtigt: Es fehlen die zwei Flächen an den Seiten.",
      rule, next: "Prüfe, ob du für jede der drei Flächenarten zwei Flächen gerechnet hast.",
      tag: "Fläche vergessen", short: "Zwei Flächen fehlen ganz.", code: "k5.o-vergessen",
    })),
    at("noFront", mk(2 * ab + 2 * bc, "Dir fehlen Vorder- und Rückfläche.", {
      why: "Du hast nur vier der sechs Flächen berücksichtigt: Es fehlen die zwei Flächen vorne und hinten.",
      rule, next: "Prüfe, ob du für jede der drei Flächenarten zwei Flächen gerechnet hast.",
      tag: "Fläche vergessen", short: "Zwei Flächen fehlen ganz.", code: "k5.o-vergessen",
    })),
    at("noBase", mk(2 * ac + 2 * bc, "Dir fehlen Grund- und Deckfläche.", {
      why: "Du hast nur vier der sechs Flächen berücksichtigt: Es fehlen die zwei Flächen oben und unten.",
      rule, next: "Prüfe, ob du für jede der drei Flächenarten zwei Flächen gerechnet hast.",
      tag: "Fläche vergessen", short: "Zwei Flächen fehlen ganz.", code: "k5.o-vergessen",
    })),
    at("sixAb", mk(6 * ab, "Nicht alle Flächen sind gleich groß. Nur beim Würfel darfst du 6 · Fläche rechnen.", {
      why: "Du hast alle sechs Flächen so groß wie den Boden angenommen. Das stimmt nur beim Würfel; beim Quader sind Boden, Vorderseite und Seite verschieden groß.",
      rule, next: "Berechne Boden, Vorderseite und Seite einzeln, verdopple jede und addiere.",
      tag: "alle Flächen gleich groß", short: "Die Flächen sind nicht alle gleich groß.", code: "k5.o-sechsmal",
    })),
  ];
}

/** typische Fehler beim Würfelvolumen a · a · a */
export function cubeVolMistakes(a: number): Mistake[] {
  const rule = "Volumen eines Würfels = Kante · Kante · Kante.";
  return [
    mk(a * a, "Das ist nur eine Seitenfläche. Volumen: a · a · a.", {
      why: "Kante mal Kante ist eine Fläche, nämlich eine Seite des Würfels. Für das Volumen fehlt noch die dritte Kante.",
      rule, next: "Nimm die Fläche noch einmal mal die Kantenlänge.",
      tag: "nur eine Fläche", short: "a · a ist nur eine Fläche.", code: "k5.w-flaeche",
    }),
    mk(3 * a, "Nicht 3 · a, sondern a · a · a.", {
      why: "Du hast die Kante dreimal genommen und addiert (oder mit 3 malgenommen). Beim Volumen muss die Kante aber dreimal als Faktor stehen.",
      rule, next: "Schreibe a · a · a auf und rechne zuerst a · a, dann noch mal a.",
      tag: "3 · a statt a · a · a", short: "3 · a ist etwas anderes als a · a · a.", code: "k5.w-dreimal",
    }),
    mk(6 * a * a, "Das ist der Oberflächeninhalt, nicht das Volumen.", {
      why: "Sechs Flächen zu je a · a zusammenzuzählen ergibt die Außenhaut des Würfels. Gefragt ist aber, wie viele Einheitswürfel hineinpassen.",
      rule, next: "Lass die sechs Flächen weg: Rechne Kante · Kante · Kante.",
      tag: "Oberfläche statt Volumen", short: "Das ist der Oberflächeninhalt.", code: "k5.w-oberflaeche",
    }),
    mk(12 * a, "Das ist die Summe aller Kanten.", {
      why: "Ein Würfel hat zwölf gleich lange Kanten. Ihre Gesamtlänge sagt nichts darüber, wie viel Platz im Würfel ist.",
      rule, next: "Multipliziere die Kantenlänge dreimal mit sich selbst.",
      tag: "Kantenlänge insgesamt", short: "Das ist die Kantenlänge insgesamt.", code: "k5.w-kantensumme",
    }),
  ];
}

/** typische Fehler beim Würfeloberflächeninhalt 6 · a · a */
export function cubeSurfMistakes(a: number): Mistake[] {
  const rule = "Würfel: 6 gleich große Quadrate, also O = 6 · a · a.";
  return [
    mk(a * a, "Das ist nur eine Fläche. Ein Würfel hat sechs gleich große Flächen.", {
      why: "Kante mal Kante ist eine einzige Seite des Würfels. Es gibt aber sechs davon.",
      rule, next: "Nimm den Flächeninhalt einer Seite mal die Zahl der Seiten.",
      tag: "nur eine Fläche", short: "a · a ist nur eine der sechs Flächen.", code: "k5.o-einmal",
    }),
    mk(a * a * a, "Das ist das Volumen. Gesucht ist die Oberfläche: 6 · a · a.", {
      why: "Kante mal Kante mal Kante sagt, wie viele Würfel hineinpassen. Gefragt ist aber die Außenhaut aus sechs Quadraten.",
      rule, next: "Rechne nur mit zwei Kanten je Fläche und nimm das Ergebnis mal sechs.",
      tag: "Volumen statt Oberfläche", short: "Das ist das Volumen.", code: "k5.o-volumen",
    }),
    mk(4 * a * a, "Ein Würfel hat sechs Flächen, nicht vier.", {
      why: "Vier Quadrate sind nur der Mantel um den Würfel. Es fehlen noch Boden und Deckel.",
      rule, next: "Zähle die Seiten: oben, unten, vorne, hinten, links, rechts.",
      tag: "Fläche vergessen", short: "Boden und Deckel fehlen.", code: "k5.o-vergessen",
    }),
    mk(6 * a, "Eine Fläche ist a · a groß, nicht a.", {
      why: "Du hast die Kantenlänge mit 6 malgenommen. Eine Seite ist aber ein Quadrat, ihr Flächeninhalt ist Kante mal Kante.",
      rule, next: "Berechne zuerst den Flächeninhalt eines Quadrats und nimm ihn dann mal sechs.",
      tag: "Länge statt Fläche", short: "Eine Seite hat den Flächeninhalt a · a.", code: "k5.o-laenge",
    }),
    mk(12 * a, "Das ist die Summe aller Kanten.", {
      why: "Ein Würfel hat zwölf Kanten. Ihre Gesamtlänge ist keine Fläche.",
      rule, next: "Berechne den Flächeninhalt einer Seite und nimm ihn mal sechs.",
      tag: "Kantenlänge insgesamt", short: "Das ist die Kantenlänge insgesamt.", code: "k5.o-kantensumme",
    }),
  ];
}

// ---------------------------------------------------------------------------
// Zeichnungen

const r2 = (v: number) => Math.round(v * 100) / 100;
const P = (x: number, y: number): Pt => [r2(x), r2(y)];

/**
 * Quader im Schrägbild (FigureItem „cuboid“). a = Breite, b = Tiefe, c = Höhe in echten Einheiten;
 * die Zeichnung wird so skaliert, dass sie auf etwa 14 × 9 Kästchen passt (Skizze, nicht maßstäblich bei sehr ungleichen Kanten).
 * Annahme: `at` ist die vordere untere linke Ecke.
 */
export function cuboidFigure(a: number, b: number, c: number, labels: { a?: string; b?: string; c?: string } = {}): Content {
  const s = Math.min(12 / (a + b / 2), 8 / (c + b / 2));
  // sehr flache oder schmale Kanten sichtbar halten
  const da = Math.max(2, r2(a * s));
  const db = Math.max(2, r2(b * s));
  const dc = Math.max(2, r2(c * s));
  const left = labels.c ? 3.5 : 1;
  const top = 1;
  const right = labels.b ? 4.5 : 1;
  const bottom = labels.a ? 2 : 1;
  const width = Math.ceil(left + da + db / 2 + right);
  const height = Math.ceil(top + dc + db / 2 + bottom);
  return {
    t: "figure",
    width,
    height,
    items: [{ k: "cuboid", at: P(left, top + db / 2 + dc), a: da, b: db, c: dc, labels }],
  };
}

export type Cell = [number, number, number];

export interface Label3 {
  /** Punkt auf dem Körper (x nach rechts, y nach oben, z nach hinten) in echten Einheiten */
  at: [number, number, number];
  text: string;
  /** Richtung, in die die Beschriftung von der Kante weg verschoben wird */
  side: "below" | "above" | "left" | "right";
}

/** Quader [x0, x1, y0, y1, z0, z1]: x nach rechts, y nach oben, z nach hinten (echte Einheiten) */
export type Box = [number, number, number, number, number, number];

const uniq = (values: number[]) => [...new Set(values)].sort((a, b) => a - b);

/** Liegt der Punkt echt im Inneren eines der Quader? */
const inside = (boxes: readonly Box[], x: number, y: number, z: number, eps = 1e-6) =>
  boxes.some(([x0, x1, y0, y1, z0, z1]) => x > x0 + eps && x < x1 - eps && y > y0 + eps && y < y1 - eps && z > z0 + eps && z < z1 - eps);

type Face3 = { dir: "front" | "top" | "right"; plane: number; /** Rechteck in der Ebene: [u0, u1, v0, v1] */ r: [number, number, number, number] };

/** Punkt einer Fläche aus Ebenenkoordinaten (u, v) */
function facePoint(face: Face3, uu: number, vv: number): [number, number, number] {
  if (face.dir === "front") return [uu, vv, face.plane]; // u = x, v = y
  if (face.dir === "top") return [uu, face.plane, vv]; // u = x, v = z
  return [face.plane, vv, uu]; // right: u = z, v = y
}

/** sichtbare Außenflächen (nach vorne, oben, rechts) eines Körpers aus Quadern auf dem gemeinsamen Raster */
function visibleFaces(boxes: readonly Box[], unit: boolean): Face3[] {
  const all = (i: 0 | 2 | 4) => {
    const values = uniq(boxes.flatMap((b) => [b[i], b[i + 1]]));
    if (!unit) return values;
    const out: number[] = [];
    for (let v = values[0]; v <= values[values.length - 1] + 1e-9; v++) out.push(v);
    return out;
  };
  const xs = all(0), ys = all(2), zs = all(4);
  const mid = (arr: number[], i: number) => (arr[i] + arr[i + 1]) / 2;
  const filled = (i: number, j: number, k: number) =>
    i >= 0 && j >= 0 && k >= 0 && i < xs.length - 1 && j < ys.length - 1 && k < zs.length - 1 && inside(boxes, mid(xs, i), mid(ys, j), mid(zs, k));
  const faces: Face3[] = [];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) for (let k = 0; k < zs.length - 1; k++) {
    if (!filled(i, j, k)) continue;
    if (!filled(i, j, k - 1)) faces.push({ dir: "front", plane: zs[k], r: [xs[i], xs[i + 1], ys[j], ys[j + 1]] });
    if (!filled(i, j + 1, k)) faces.push({ dir: "top", plane: ys[j + 1], r: [xs[i], xs[i + 1], zs[k], zs[k + 1]] });
    if (!filled(i + 1, j, k)) faces.push({ dir: "right", plane: xs[i + 1], r: [zs[k], zs[k + 1], ys[j], ys[j + 1]] });
  }
  return faces;
}

/**
 * Ist jede sichtbare Außenfläche ganz zu sehen? (Blickrichtung des Schrägbilds: ein Punkt verdeckt alles,
 * was von ihm aus in Richtung (−½, −½, +1) liegt.) Nur dann darf gezeichnet werden – die Flächen sind durchscheinend.
 */
function occlusionFree(boxes: readonly Box[], faces: readonly Face3[]): boolean {
  const size = Math.max(...boxes.flatMap((b) => [b[1] - b[0], b[3] - b[2], b[5] - b[4]]));
  const minCell = Math.min(...faces.map((f) => Math.min(f.r[1] - f.r[0], f.r[3] - f.r[2])));
  const stepT = Math.max(minCell / 8, 1e-3);
  const maxT = 4 * size;
  for (const face of faces) {
    for (const a of [0.02, 0.25, 0.5, 0.75, 0.98]) for (const b of [0.02, 0.25, 0.5, 0.75, 0.98]) {
      const [x, y, z] = facePoint(face, face.r[0] + a * (face.r[1] - face.r[0]), face.r[2] + b * (face.r[3] - face.r[2]));
      for (let t = stepT / 2; t < maxT; t += stepT) {
        if (inside(boxes, x + t / 2, y + t / 2, z - t, 1e-9)) return false;
      }
    }
  }
  return true;
}

/** Vereinigt Rechtecke einer Ebene zu Umriss-Polygonen (Kanten, die zweimal vorkommen, fallen weg). */
function mergeRects(rects: [number, number, number, number][]): [number, number][][] {
  const key = (p: [number, number]) => `${p[0]},${p[1]}`;
  const edges = new Map<string, { from: [number, number]; to: [number, number] }>();
  const add = (a: [number, number], b: [number, number]) => {
    const back = `${key(b)}>${key(a)}`;
    if (edges.has(back)) edges.delete(back);
    else edges.set(`${key(a)}>${key(b)}`, { from: a, to: b });
  };
  // Rechteck in kleinste Rasterstücke zerlegen, damit gemeinsame Kanten genau aufeinander liegen
  const us = uniq(rects.flatMap((r) => [r[0], r[1]]));
  const vs = uniq(rects.flatMap((r) => [r[2], r[3]]));
  for (const [u0, u1, v0, v1] of rects) {
    const uu = us.filter((x) => x >= u0 && x <= u1);
    const vv = vs.filter((y) => y >= v0 && y <= v1);
    for (let i = 0; i < uu.length - 1; i++) {
      for (let j = 0; j < vv.length - 1; j++) {
        const a: [number, number] = [uu[i], vv[j]], b: [number, number] = [uu[i + 1], vv[j]], c: [number, number] = [uu[i + 1], vv[j + 1]], d: [number, number] = [uu[i], vv[j + 1]];
        add(a, b); add(b, c); add(c, d); add(d, a);
      }
    }
  }
  const byStart = new Map<string, { from: [number, number]; to: [number, number] }[]>();
  for (const e of edges.values()) {
    const list = byStart.get(key(e.from)) ?? [];
    list.push(e);
    byStart.set(key(e.from), list);
  }
  const loops: [number, number][][] = [];
  const used = new Set<{ from: [number, number]; to: [number, number] }>();
  for (const e of edges.values()) {
    if (used.has(e)) continue;
    const loop: [number, number][] = [];
    let cur = e;
    while (!used.has(cur)) {
      used.add(cur);
      loop.push(cur.from);
      const next = (byStart.get(key(cur.to)) ?? []).find((n) => !used.has(n));
      if (!next) break;
      cur = next;
    }
    // kollineare Punkte entfernen
    const clean = loop.filter((p, i) => {
      const prev = loop[(i - 1 + loop.length) % loop.length];
      const next = loop[(i + 1) % loop.length];
      return (p[0] - prev[0]) * (next[1] - p[1]) - (p[1] - prev[1]) * (next[0] - p[0]) !== 0;
    });
    loops.push(clean);
  }
  return loops;
}

export interface SolidOpts {
  labels?: Label3[];
  /** jede Würfelfläche einzeln zeichnen (Würfelbauten) statt gleiche Ebenen zusammenzufassen */
  unit?: boolean;
  /** Zeichengröße in Kästchen je Längeneinheit; sonst so, dass der Körper etwa maxW × maxH Kästchen groß wird */
  scale?: number;
  maxW?: number;
  maxH?: number;
  /** zusätzliche gestrichelte Linien auf dem Körper (z. B. Trennlinien beim Zerlegen) */
  lines?: [[number, number, number], [number, number, number]][];
}

/**
 * Körper aus Quadern im Schrägbild (Tiefe 45°, Karo-Regel: Tiefe t → t/2 nach rechts und t/2 nach oben).
 * Gibt null zurück, wenn eine sichtbare Fläche verdeckt wäre (dann ist der Körper für die Zeichnung ungeeignet).
 */
export function solidFigure(boxes: Box[], opts: SolidOpts = {}): Content | null {
  const faces = visibleFaces(boxes, Boolean(opts.unit));
  if (!occlusionFree(boxes, faces)) return null;
  const X0 = Math.min(...boxes.map((b) => b[0])), X1 = Math.max(...boxes.map((b) => b[1]));
  const Y0 = Math.min(...boxes.map((b) => b[2])), Y1 = Math.max(...boxes.map((b) => b[3]));
  const Z0 = Math.min(...boxes.map((b) => b[4])), Z1 = Math.max(...boxes.map((b) => b[5]));
  const w = X1 - X0, h = Y1 - Y0, d = Z1 - Z0;
  const s = opts.scale ?? Math.min((opts.maxW ?? 14) / (w + d / 2), (opts.maxH ?? 10) / (h + d / 2));
  const hasLeft = opts.labels?.some((l) => l.side === "left");
  const hasRight = opts.labels?.some((l) => l.side === "right");
  const left = hasLeft ? 3.5 : 1;
  const right = hasRight ? 4.5 : 1;
  const top = opts.labels?.some((l) => l.side === "above") ? 1.8 : 1;
  const bottom = opts.labels?.some((l) => l.side === "below") ? 2 : 1;
  const proj = (x: number, y: number, z: number): Pt => P(left + (x - X0 + (z - Z0) / 2) * s, top + (Y1 - y + (Z1 - Z0) / 2 - (z - Z0) / 2) * s);
  const items: FigureItem[] = [];
  const draw = (face: Face3, loop: [number, number][]) =>
    items.push({ k: "polygon", points: loop.map(([uu, vv]) => { const [x, y, z] = facePoint(face, uu, vv); return proj(x, y, z); }), fill: true });
  if (opts.unit) {
    for (const face of faces) draw(face, [[face.r[0], face.r[2]], [face.r[1], face.r[2]], [face.r[1], face.r[3]], [face.r[0], face.r[3]]]);
  } else {
    const groups = new Map<string, Face3[]>();
    for (const face of faces) {
      const k = `${face.dir}:${face.plane}`;
      groups.set(k, [...(groups.get(k) ?? []), face]);
    }
    for (const group of groups.values()) for (const loop of mergeRects(group.map((f) => f.r))) draw(group[0], loop);
  }
  for (const [a, b] of opts.lines ?? []) items.push({ k: "segment", from: proj(...a), to: proj(...b), dashed: true, color: "accent" });
  for (const label of opts.labels ?? []) {
    const [px, py] = proj(...label.at);
    const pad = 0.5 + (label.side === "left" || label.side === "right" ? label.text.length * 0.22 : 0);
    const at: Pt =
      label.side === "below" ? P(px, py + 0.9) :
      label.side === "above" ? P(px, py - 0.8) :
      label.side === "left" ? P(px - pad, py) :
      P(px + pad, py);
    items.push({ k: "text", at, text: label.text });
  }
  const width = Math.ceil(left + (w + d / 2) * s + right);
  const height = Math.ceil(top + (h + d / 2) * s + bottom);
  return { t: "figure", width, height, items };
}

/** Volumen einer Vereinigung sich nicht überlappender Quader */
export const volumeOf = (boxes: readonly Box[]) => boxes.reduce((sum, [x0, x1, y0, y1, z0, z1]) => sum + (x1 - x0) * (y1 - y0) * (z1 - z0), 0);

/** Oberflächeninhalt eines Körpers aus Quadern (alle sechs Richtungen, auf dem gemeinsamen Raster) */
export function surfaceOf(boxes: readonly Box[]): number {
  const xs = uniq(boxes.flatMap((b) => [b[0], b[1]]));
  const ys = uniq(boxes.flatMap((b) => [b[2], b[3]]));
  const zs = uniq(boxes.flatMap((b) => [b[4], b[5]]));
  const mid = (arr: number[], i: number) => (arr[i] + arr[i + 1]) / 2;
  const filled = (i: number, j: number, k: number) =>
    i >= 0 && j >= 0 && k >= 0 && i < xs.length - 1 && j < ys.length - 1 && k < zs.length - 1 && inside(boxes, mid(xs, i), mid(ys, j), mid(zs, k));
  let area = 0;
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) for (let k = 0; k < zs.length - 1; k++) {
    if (!filled(i, j, k)) continue;
    const dx = xs[i + 1] - xs[i], dy = ys[j + 1] - ys[j], dz = zs[k + 1] - zs[k];
    if (!filled(i - 1, j, k)) area += dy * dz;
    if (!filled(i + 1, j, k)) area += dy * dz;
    if (!filled(i, j - 1, k)) area += dx * dz;
    if (!filled(i, j + 1, k)) area += dx * dz;
    if (!filled(i, j, k - 1)) area += dx * dy;
    if (!filled(i, j, k + 1)) area += dx * dy;
  }
  return area;
}

// ---------------------------------------------------------------------------
// Prismen: ebenes Profil (Vorderfläche, y nach oben) in die Tiefe verlängert.
// Erlaubt sind waagerechte, senkrechte und nach rechts abfallende schräge Kanten – dann ist jede Fläche im Schrägbild zu sehen.

export type P2 = [number, number];

/** Punkt im Polygon (gerade/ungerade-Regel), Rand zählt nicht */
function inPolygon(poly: readonly P2[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Fläche eines Polygons (Gauß), positiv bei Umlauf gegen den Uhrzeigersinn */
export const polyArea = (poly: readonly P2[]) => poly.reduce((sum, [x1, y1], i) => { const [x2, y2] = poly[(i + 1) % poly.length]; return sum + x1 * y2 - x2 * y1; }, 0) / 2;

/** Umriss der Vereinigung von Teilpolygonen (gemeinsame Kanten fallen weg), gegen den Uhrzeigersinn */
function unionOutline(pieces: readonly P2[][]): P2[][] {
  const key = (p: P2) => `${p[0]},${p[1]}`;
  const edges = new Map<string, [P2, P2]>();
  for (const piece of pieces) {
    const ccw = polyArea(piece) >= 0 ? piece : [...piece].reverse();
    ccw.forEach((a, i) => {
      const b = ccw[(i + 1) % ccw.length];
      const back = `${key(b)}>${key(a)}`;
      if (edges.has(back)) edges.delete(back);
      else edges.set(`${key(a)}>${key(b)}`, [a, b]);
    });
  }
  const starts = new Map<string, [P2, P2][]>();
  for (const e of edges.values()) starts.set(key(e[0]), [...(starts.get(key(e[0])) ?? []), e]);
  const used = new Set<[P2, P2]>();
  const loops: P2[][] = [];
  for (const e of edges.values()) {
    if (used.has(e)) continue;
    const loop: P2[] = [];
    let cur = e;
    while (!used.has(cur)) {
      used.add(cur);
      loop.push(cur[0]);
      const next = (starts.get(key(cur[1])) ?? []).find((n) => !used.has(n));
      if (!next) break;
      cur = next;
    }
    // kollineare Punkte entfernen
    loops.push(loop.filter((p, i) => {
      const a = loop[(i - 1 + loop.length) % loop.length], b = loop[(i + 1) % loop.length];
      return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-9;
    }));
  }
  return loops;
}

/**
 * Prisma im Schrägbild: Profil aus Teilen (jedes ein Polygon), Tiefe depth.
 * showPieces: Teile vorne einzeln zeichnen (Zerlegung sichtbar); sonst nur der Umriss.
 * Gibt null zurück, wenn eine Fläche verdeckt wäre.
 */
export function prismFigure(
  pieces: P2[][], depth: number,
  opts: { showPieces?: boolean; labels?: Label3[]; lines?: [[number, number, number], [number, number, number]][]; scale?: number; maxW?: number; maxH?: number; offsetX?: number } = {},
): Content | null {
  const outline = unionOutline(pieces);
  const inside3 = (x: number, y: number, z: number) => z > 1e-9 && z < depth - 1e-9 && pieces.some((pc) => inPolygon(pc, x, y));
  // sichtbare Mantelflächen: Außenkanten mit Normale nach rechts/oben
  const strips: [P2, P2][] = [];
  for (const loop of outline) {
    loop.forEach((a, i) => {
      const b = loop[(i + 1) % loop.length];
      const nx = b[1] - a[1], ny = -(b[0] - a[0]);
      if (nx + ny > 1e-9) strips.push([a, b]);
    });
  }
  // Verdeckungstest: von Punkten der Mantelflächen Richtung Betrachter (+½, +½, −1)
  for (const [a, b] of strips) {
    for (const f of [0.02, 0.25, 0.5, 0.75, 0.98]) for (const g of [0.02, 0.25, 0.5, 0.75, 0.98]) {
      const x = a[0] + f * (b[0] - a[0]), y = a[1] + f * (b[1] - a[1]), z = g * depth;
      const step = Math.max(depth / 40, 1e-3);
      for (let t = step / 2; t < 4 * depth + 10; t += step) if (inside3(x + t / 2, y + t / 2, z - t)) return null;
    }
  }
  const xs = pieces.flat().map((p) => p[0]), ys = pieces.flat().map((p) => p[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  const w = X1 - X0, h = Y1 - Y0;
  const s = opts.scale ?? Math.min((opts.maxW ?? 14) / (w + depth / 2), (opts.maxH ?? 10) / (h + depth / 2));
  const left = (opts.labels?.some((l) => l.side === "left") ? 3.5 : 1) + (opts.offsetX ?? 0);
  const right = opts.labels?.some((l) => l.side === "right") ? 4.5 : 1;
  const top = opts.labels?.some((l) => l.side === "above") ? 1.8 : 1;
  const bottom = opts.labels?.some((l) => l.side === "below") ? 2 : 1;
  const proj = (x: number, y: number, z: number): Pt => P(left + (x - X0 + z / 2) * s, top + (Y1 - y + depth / 2 - z / 2) * s);
  const items: FigureItem[] = [];
  for (const [a, b] of strips) items.push({ k: "polygon", points: [proj(a[0], a[1], 0), proj(b[0], b[1], 0), proj(b[0], b[1], depth), proj(a[0], a[1], depth)], fill: true });
  const fronts = opts.showPieces ? pieces : outline;
  for (const poly of fronts) items.push({ k: "polygon", points: poly.map(([x, y]) => proj(x, y, 0)), fill: true });
  for (const [a, b] of opts.lines ?? []) items.push({ k: "segment", from: proj(...a), to: proj(...b), dashed: true, color: "accent" });
  for (const label of opts.labels ?? []) {
    const [px, py] = proj(...label.at);
    const pad = 0.5 + (label.side === "left" || label.side === "right" ? label.text.length * 0.22 : 0);
    const at: Pt = label.side === "below" ? P(px, py + 0.9) : label.side === "above" ? P(px, py - 0.8) : label.side === "left" ? P(px - pad, py) : P(px + pad, py);
    items.push({ k: "text", at, text: label.text });
  }
  const width = Math.ceil(left + (w + depth / 2) * s + right);
  const height = Math.ceil(top + (h + depth / 2) * s + bottom);
  return { t: "figure", width, height, items };
}

/** Flächeninhalt der Ansicht von vorne, oben oder rechts (Vereinigung der projizierten Quader) */
export function projectionArea(boxes: readonly Box[], view: "front" | "top" | "side"): number {
  const rects = boxes.map((b) => (view === "front" ? [b[0], b[1], b[2], b[3]] : view === "top" ? [b[0], b[1], b[4], b[5]] : [b[4], b[5], b[2], b[3]]));
  const us = uniq(rects.flatMap((r) => [r[0], r[1]]));
  const vs = uniq(rects.flatMap((r) => [r[2], r[3]]));
  let area = 0;
  for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) {
    const cu = (us[i] + us[i + 1]) / 2, cv = (vs[j] + vs[j + 1]) / 2;
    if (rects.some((r) => cu > r[0] && cu < r[1] && cv > r[2] && cv < r[3])) area += (us[i + 1] - us[i]) * (vs[j + 1] - vs[j]);
  }
  return area;
}

/** Einheitswürfel als Quader */
export const cellBoxes = (cells: readonly Cell[]): Box[] => cells.map(([x, y, z]) => [x, x + 1, z, z + 1, y, y + 1]);

/**
 * Würfelbau im Schrägbild (Zellen [x, y, z]: x nach rechts, y nach hinten, z = Stockwerk).
 * null, wenn eine Außenfläche verdeckt wäre.
 */
export const cubeBuilding = (cells: readonly Cell[], scale = 2): Content | null => solidFigure(cellBoxes(cells), { unit: true, scale });

/**
 * Quadernetz (Kreuzform). a = Länge, b = Breite, c = Höhe (echte Einheiten).
 * Mittlere Spalte (Breite a): Deckfläche (a×b), Vorderfläche (a×c), Grundfläche (a×b), Rückfläche (a×c);
 * links und rechts neben der Vorderfläche die Seitenflächen (b×c).
 */
export type NetFace = "deck" | "vorne" | "grund" | "hinten" | "links" | "rechts";
export const NET_FACES: NetFace[] = ["deck", "vorne", "grund", "hinten", "links", "rechts"];
export type NetSide = "top" | "bottom" | "left" | "right";

/** Rechtecke der Netzflächen [x, y, w, h] in echten Einheiten (y nach unten) */
export function netRects(a: number, b: number, c: number): Record<NetFace, [number, number, number, number]> {
  return {
    deck: [b, 0, a, b],
    vorne: [b, b, a, c],
    grund: [b, b + c, a, b],
    hinten: [b, b + c + b, a, c],
    links: [0, b, b, c],
    rechts: [b + a, b, b, c],
  };
}

export function netFigure(
  a: number, b: number, c: number,
  opts: {
    faceText?: Partial<Record<NetFace, string>>;
    /** Beschriftung an Außenkanten */
    edges?: { face: NetFace; side: NetSide; text: string }[];
    /** Maßlinien über die ganze Breite (oben) bzw. Höhe (links) */
    dims?: { width?: string; height?: string };
    highlight?: NetFace[];
  } = {},
): Content {
  const W = b + a + b;
  const H = b + c + b + c;
  const s = Math.min(16 / W, 15 / H);
  const hasLeft = Boolean(opts.dims?.height) || Boolean(opts.edges?.some((e) => e.side === "left" && (e.face === "links" || e.face === "hinten" || e.face === "deck" || e.face === "grund")));
  const ox = hasLeft ? 4 : 1.5;
  const oy = opts.dims?.width ? 2.4 : opts.edges?.some((e) => e.side === "top") ? 1.8 : 1;
  const X = (x: number) => r2(ox + x * s);
  const Y = (y: number) => r2(oy + y * s);
  const rects = netRects(a, b, c);
  const items: FigureItem[] = [];
  for (const face of NET_FACES) {
    const [x, y, w, h] = rects[face];
    const pts: Pt[] = [[X(x), Y(y)], [X(x + w), Y(y)], [X(x + w), Y(y + h)], [X(x), Y(y + h)]];
    items.push({ k: "polygon", points: pts, fill: true, ...(opts.highlight?.includes(face) ? { color: "accent" as const } : {}) });
    const label = opts.faceText?.[face];
    if (label) items.push({ k: "text", at: P(X(x + w / 2), Y(y + h / 2)), text: label });
  }
  for (const e of opts.edges ?? []) {
    const [x, y, w, h] = rects[e.face];
    const pad = 0.4 + e.text.length * 0.22;
    const at: Pt =
      e.side === "top" ? P(X(x + w / 2), Y(y) - 0.7) :
      e.side === "bottom" ? P(X(x + w / 2), Y(y + h) + 0.8) :
      e.side === "left" ? P(X(x) - pad, Y(y + h / 2)) :
      P(X(x + w) + pad, Y(y + h / 2));
    items.push({ k: "text", at, text: e.text });
  }
  if (opts.dims?.width) {
    const yy = Y(0) - 1.2;
    items.push({ k: "segment", from: P(X(0), yy), to: P(X(W), yy), color: "muted", label: opts.dims.width });
    items.push({ k: "segment", from: P(X(0), yy - 0.3), to: P(X(0), yy + 0.3), color: "muted" });
    items.push({ k: "segment", from: P(X(W), yy - 0.3), to: P(X(W), yy + 0.3), color: "muted" });
  }
  if (opts.dims?.height) {
    const xx = X(0) - 1.2;
    items.push({ k: "segment", from: P(xx, Y(0)), to: P(xx, Y(H)), color: "muted", label: opts.dims.height });
    items.push({ k: "segment", from: P(xx - 0.3, Y(0)), to: P(xx + 0.3, Y(0)), color: "muted" });
    items.push({ k: "segment", from: P(xx - 0.3, Y(H)), to: P(xx + 0.3, Y(H)), color: "muted" });
  }
  const hasRight = opts.edges?.some((e) => e.side === "right");
  const width = Math.ceil(X(W) + (hasRight ? 4 : 1.5));
  const height = Math.ceil(Y(H) + (opts.edges?.some((e) => e.side === "bottom") ? 2 : 1));
  return { t: "figure", width, height, items };
}

// ---------------------------------------------------------------------------
// Würfelbauten: Zellen [x, y, z] mit x nach rechts, y nach hinten (0 = vorne), z = Stockwerk.

/** Quader aus Einheitswürfeln */
export function boxCells(w: number, d: number, h: number): Cell[] {
  const cells: Cell[] = [];
  for (let z = 0; z < h; z++) for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) cells.push([x, y, z]);
  return cells;
}

/** Säulen-Bau aus einer Höhenkarte heights[y][x] (keine Lücken unter Würfeln) */
export function heightCells(heights: number[][]): Cell[] {
  const cells: Cell[] = [];
  heights.forEach((row, y) => row.forEach((h, x) => { for (let z = 0; z < h; z++) cells.push([x, y, z]); }));
  return cells;
}

// ---------------------------------------------------------------------------
// Texte

/** „a = 5 cm, b = 3 cm, c = 2 cm“ */
export const edgesText = (a: number, b: number, c: number, sym: string) => `a = ${u(a, sym)}, b = ${u(b, sym)}, c = ${u(c, sym)}`;

/** Tabellenzeile mit Text */
export const cells = (...values: (string | Inline)[]): Inline[][] => values.map((value) => [value]);

/** Auswahl „richtig/falsch“ als Satz */
export const rfSelect = (correct: boolean) => sel(RICHTIG_FALSCH, correct ? 0 : 1);

/** Kontext-Kennung */
export const ctx = (block: string, id: string) => `${block}: ${id}`;

