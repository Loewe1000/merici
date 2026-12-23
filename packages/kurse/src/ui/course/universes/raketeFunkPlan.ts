/**
 * Aufteilung des Pults im Funkraum (reine Rechnung, Einheiten der Tafel, Ursprung in ihrer Mitte). Drei Formen:
 *   breit   Eingang über Ausgang, daneben die Geräte oder die Drehscheibe
 *   schmal  nur Eingang und Ausgang (Handy); statt der Scheibe zeigen zwei Zeilen im Regal, welcher Buchstabe zu welcher Stelle gehört
 *   flach   Eingang neben Ausgang, wenn der Rahmen niedrig wird (Variablen, Rückmeldung); die Buchstabenleiste liegt darunter
 * Die Hamming-Nachricht (drei Blöcke) ist eine Tabelle: Stelle und Rolle der Bits stehen einmal groß als Kopfzeile darüber. Außer auf
 * dem Handy nimmt sie die ganze Höhe ein, daneben stehen der kurze Ausgang und die Figur.
 */
import type { Value } from "../../../course/engine";
import type { FunkKind } from "../../../course/universes/rakete";
import { PER_ROW, stripRows } from "./raketeFunkText";

export type Form = "breit" | "schmal" | "flach";
interface Feld { x: number; y: number; w: number; h: number }
export interface Plan {
  form: Form;
  breite: number;
  hoehe: number;
  rand: number;
  /** Breite des Papierstreifens */
  streifen: number;
  /** Breite eines Zeichens und Höhe einer Zeile auf dem Streifen */
  cell: number;
  zeileH: number;
  /** Höhe der Kopfzeile über den Blöcken (sonst 0) */
  kopfzeile: number;
  /** Röhrenreihe: Breite, Breite einer Röhre, Höhe einer Zeile */
  roehren: { breite: number; cell: number; zeileH: number };
  zeilenEin: number;
  zeilenAus: number;
  ein: Feld;
  aus: Feld;
  /** Regal mit Figur und Geräten zwischen oder neben den Feldern */
  regal: Feld | null;
  /** Mitte der Drehscheibe */
  scheibe: Feld | null;
  /** Buchstabenleiste statt der Scheibe */
  leiste: (Feld & { zeilen: number }) | null;
}

/** Aufgaben mit Drehscheibe; bei `DREHT` dreht (oder schiebt) sich der Geheimtext um den Schlüssel. */
export const SCHLUESSEL: FunkKind[] = ["caesar", "encrypt", "shiftLetter"];
export const DREHT: FunkKind[] = [...SCHLUESSEL, "crack"];
export const SCHEIBE: FunkKind[] = [...DREHT, "position", "brute", "known", "crackFull"];
/** Aufgaben, die nur Zahlen oder ein einzelnes Wort senden: Eine Zeile Röhren reicht und bleibt groß. */
const EINZEILIG: FunkKind[] = ["hammingMessage", "hammingSyndrome", "huffTree", "huffLengths", "huffSaved", "count", "vowels", "keyspace", "crack", "position", "parityCheck", "eanCheck", "palindrome"];

/** Höhe des Pults neben der Drehscheibe */
const SCHEIBE_HOCH = 8.6;

export function plane(kind: FunkKind, inputs: Value[], form: Form): Plan {
  if (kind === "hammingMessage") return planeBloecke(form);
  const { rows } = stripRows(kind, inputs);
  const zeilenEin = rows.length;
  const zeilenAus = EINZEILIG.includes(kind) ? 1 : Math.min(3, zeilenEin);
  const mitScheibe = SCHEIBE.includes(kind);
  const [breit, schmal, flach] = [form === "breit", form === "schmal", form === "flach"];
  // Neben der Scheibe zählt im Lauf jede Einheit Höhe: schmaler Rand, dafür breitere Felder, damit das Pult den Rahmen füllt.
  const luftig = breit && !mitScheibe;
  const rand = luftig ? 0.5 : 0.3;
  const luecke = luftig ? 0.4 : 0.25;
  const kopf = luftig ? 0.95 : 0.8;
  const feldB = luftig ? 12.7 : breit ? 15.4 : schmal ? 12.5 : 12;
  const streifen = feldB - (breit ? 1 : 0.8);
  // Regal: breit nur neben der Scheibe, schmal bei einer Zeile; flach steht die Figur zwischen den Feldern.
  const regalH = breit ? (mitScheibe && zeilenEin === 1 ? 2.5 : 0) : schmal ? (mitScheibe ? 2.7 : zeilenEin === 1 ? 2.2 : 0) : 0;
  const leisteH = flach && mitScheibe ? 2 : 0;
  // Kurze Sprüche stehen größer da: Die Feldbreite richtet sich nach der längsten Zeile und nach der Höhe, die der Tafel guttut.
  const jeZeile = Math.min(PER_ROW, Math.max(8, ...rows.map((r) => r.text.length)));
  const dicht = luftig ? 1.5 : mitScheibe && zeilenEin > 1 ? 1.24 : 1.36;
  const zeilen = flach ? Math.max(zeilenEin, zeilenAus) : zeilenEin + zeilenAus;
  const ziel = luftig ? 9.1 : breit ? SCHEIBE_HOCH : schmal ? 8.4 : 7;
  const frei = (ziel - regalH - leisteH - 2 * rand - (flach ? 1 : 2) * kopf - luecke * (breit && regalH ? 2 : 1)) / zeilen;
  const cell = Math.min(streifen / jeZeile, breit ? 1.42 : 1.5, Math.max(streifen / PER_ROW, frei / dicht));
  // Häufigkeiten sind Karteikarten: In der flachen Form nutzen sie und die Röhren die ganze Höhe.
  const karten = flach && (kind === "huffTree" || kind === "huffLengths");
  const roehreH = karten ? 3 : Math.max(luftig ? 1.3 : 1.12, cell * dicht);
  const zeileH = karten ? 2.3 : roehreH;
  const hEin = zeileH * zeilenEin + kopf;
  const hAus = roehreH * zeilenAus + kopf;
  const grund = { form, rand, streifen, cell: karten ? zeileH / dicht : cell, zeileH, zeilenEin, zeilenAus, kopfzeile: 0, roehren: { breite: streifen, cell: karten ? 1.6 : cell, zeileH: roehreH } };

  if (flach) {
    const h = Math.max(hEin, hAus, mitScheibe ? 0 : 3.7);
    const mitte = mitScheibe ? luecke : 2.7;
    const breite = 2 * (feldB + rand) + mitte;
    const hoehe = h + 2 * rand + (leisteH ? leisteH + luecke : 0);
    const y = hoehe / 2 - rand - h / 2;
    const x = (mitte + feldB) / 2;
    return {
      ...grund, breite, hoehe,
      ein: { x: -x, y, w: feldB, h }, aus: { x, y, w: feldB, h },
      regal: mitScheibe ? null : { x: 0, y, w: mitte - 0.4, h },
      scheibe: null,
      leiste: leisteH ? { x: 0, y: -hoehe / 2 + rand + leisteH / 2, w: breite - 2 * rand, h: leisteH, zeilen: 1 } : null,
    };
  }
  const seite = breit ? (mitScheibe ? 8.55 : 5.5) : 0;
  const breite = feldB + (breit ? 0.7 : 0.5) + seite;
  const hoehe = Math.max(breit && mitScheibe ? SCHEIBE_HOCH : 0, 2 * rand + hEin + hAus + luecke + (regalH ? regalH + luecke : 0));
  const x = breit && mitScheibe ? -seite / 2 : 0;
  const yEin = hoehe / 2 - rand - hEin / 2;
  const yAus = -hoehe / 2 + rand + hAus / 2;
  const mitteFeld = { x, y: (yEin - hEin / 2 + yAus + hAus / 2) / 2, w: feldB, h: regalH };
  return {
    ...grund, breite, hoehe,
    ein: { x, y: yEin, w: feldB, h: hEin }, aus: { x, y: yAus, w: feldB, h: hAus },
    regal: regalH && !(schmal && mitScheibe) ? mitteFeld : null,
    scheibe: breit && mitScheibe ? { x: breite / 2 - rand - 4.1, y: 0, w: 8.2, h: hoehe - 2 * rand } : null,
    leiste: schmal && mitScheibe ? { ...mitteFeld, zeilen: 2 } : null,
  };
}

/** Hamming-Nachricht: Tabelle mit drei Blöcken, die Antwort ist ein Wort aus drei Buchstaben. */
function planeBloecke(form: Form): Plan {
  const [rand, luecke, kopf, kopfzeile] = [0.3, 0.25, 0.8, 0.8];
  const schmal = form === "schmal";
  const zeileH = schmal ? 1.2 : 1.42;
  const cell = schmal ? 1.3 : 1.31;
  const hEin = kopf + kopfzeile + 3 * zeileH;
  const wEin = schmal ? 12.5 : 12.7;
  const roehre = { cell: schmal ? 1.1 : 0.95, zeileH: schmal ? 1.3 : 1.35 };
  const wAus = schmal ? wEin : 5.6;
  const hAus = kopf + roehre.zeileH;
  const breite = 2 * rand + wEin + (schmal ? 0 : luecke + wAus);
  const hoehe = 2 * rand + hEin + (schmal ? luecke + hAus : 0);
  const x = schmal ? 0 : breite / 2 - rand - wAus / 2;
  const regalH = hEin - hAus - luecke;
  return {
    form, breite, hoehe, rand, streifen: wEin - 0.8, cell, zeileH, kopfzeile, zeilenEin: 3, zeilenAus: 1,
    roehren: { breite: wAus - 0.5, ...roehre },
    ein: { x: schmal ? 0 : -breite / 2 + rand + wEin / 2, y: hoehe / 2 - rand - hEin / 2, w: wEin, h: hEin },
    aus: { x, y: schmal ? -hoehe / 2 + rand + hAus / 2 : hoehe / 2 - rand - hAus / 2, w: wAus, h: hAus },
    regal: schmal ? null : { x, y: -hoehe / 2 + rand + regalH / 2, w: wAus, h: regalH },
    scheibe: null,
    leiste: null,
  };
}

/** Unter dieser Breite (px) lohnt nur die schmale Form; unter diesem Maßstab (px je Einheit) schrumpft die breite zu sehr. */
const SCHMAL = 480;
const KLEIN = 23;
/** Die Drehscheibe bleibt lesbar, auch wenn das Pult etwas kleiner wird. */
const KLEIN_SCHEIBE = 18;
/** So viel Höhe (px) nehmen Variablen und Ausgabe der Welt, sobald das Programm läuft; jede weitere Eingabe braucht meist eine Variable mehr. */
const laufHoehe = (eingaben: number) => 100 + 20 * Math.max(0, eingaben - 1);
/** So viel besser (Anteil) muss eine andere Form sein, damit das Pult umgebaut wird. */
const TRAEGE = 0.12;

/**
 * Beste Form für einen Rahmen mit `w` mal `h` freien Pixeln. `bisher` ist die gebaute Form: Während das Programm läuft, bleibt sie
 * stehen, damit das Werkzeug des Kindes nicht mitten im Lauf verschwindet (nur beim Drehen des Geräts wechselt sie). Deshalb zählt im
 * Stand schon die Höhe, die im Lauf übrig bleibt.
 */
export function waehleForm(kind: FunkKind, inputs: Value[], w: number, h: number, bisher: Form | null = null, laeuft = false): Form {
  if (w < SCHMAL) return "schmal";
  if (laeuft && bisher && bisher !== "schmal") return bisher;
  if (kind === "hammingMessage") return "flach";
  const frei = laeuft ? h : h - laufHoehe(inputs.length);
  const mass = (p: Plan) => Math.min(w / p.breite, frei / p.hoehe);
  const [breit, flach] = [plane(kind, inputs, "breit"), plane(kind, inputs, "flach")];
  const traege = bisher === "breit" ? 1 - TRAEGE : bisher === "flach" ? 1 + TRAEGE : 1;
  const grenze = Math.min(breit.scheibe ? KLEIN_SCHEIBE : KLEIN, (0.9 * w) / breit.breite) * traege;
  return mass(breit) < grenze && mass(flach) * flach.cell > mass(breit) * breit.cell ? "flach" : "breit";
}
