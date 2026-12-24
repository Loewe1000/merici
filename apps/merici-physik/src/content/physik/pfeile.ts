// Gemeinsamer Kern der Zeichenformate „kraftpfeile“ und „zeiger“: Pfeile im Raster (Kästchen, y nach oben) mit Vektoren vergleichen.
// Reine Zahlenfunktionen ohne Oberfläche (Node-testbar). Vektorrechnung aus packages/luecken (vec.ts) wird wiederverwendet.
// Die Rückmeldung nennt den Fehler: Angriffspunkt, Richtung (entgegengesetzt, senkrecht, drehen) oder Länge (zu kurz, zu lang).
import { angleDeg, norm, vSub } from "@schule/luecken/src/content/vec";
import type { GapVerdict, PfeilEin, PfeilFehler, PfeilZiel } from "../types";
import { splitSymbol } from "./umstellen";

export type Pkt = [number, number];

/** Vektor eines gezeichneten Pfeils */
export const pfeilVektor = (p: PfeilEin): Pkt => [p[2] - p[0], p[3] - p[1]];
export const pfeilLaenge = (p: PfeilEin): number => norm(pfeilVektor(p));

/** Richtung eines Vektors in Grad, gegen den Uhrzeigersinn von der x-Achse nach rechts (0 bis 360) */
export const richtungGrad = (dx: number, dy: number): number => ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;

/** kleinster Winkelabstand zweier Richtungen in Grad (0 bis 180) */
export const winkelAbstand = (a: number, b: number): number => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

/** Summe der Vektoren (Ersatzkraft, resultierender Zeiger) */
export function summe(vektoren: readonly (readonly number[])[]): Pkt {
  return vektoren.reduce<Pkt>((s, v) => [s[0] + v[0], s[1] + v[1]], [0, 0]);
}

/** Lösung als gezeichneter Pfeil: Anfang von (sonst Ursprung) plus Vektor */
export function loesungPfeil(ziel: PfeilZiel): PfeilEin {
  const [x, y] = ziel.von ?? [0, 0];
  return [x, y, round(x + ziel.dx), round(y + ziel.dy)];
}
const round = (v: number) => Number(v.toFixed(4));

/** Formelzeichen als Vektor gesetzt: "F_G" → \vec{F}_{\mathrm{G}}, "Z_1" → \vec{Z}_{1}, "F_res" → \vec{F}_{\mathrm{res}} (ohne Dollarzeichen) */
export function vektorLatex(name: string): string {
  const { base, sub } = splitSymbol(name);
  const kopf = `\\vec{${base}}`;
  return sub ? `${kopf}_{${/^\d+$/.test(sub) ? sub : `\\mathrm{${sub}}`}}` : kopf;
}
/** gesetzt mit Dollarzeichen, für Texte */
export const vektorMath = (name: string) => `$${vektorLatex(name)}$`;

export interface PfeilPruefung {
  /** Winkeltoleranz in Grad */
  tolWinkel: number;
  /** relative Längentoleranz (ab dem Standard mindestens ein halbes Kästchen, darunter gilt die engere Angabe) */
  tolLaenge: number;
  /** Toleranz des Angriffspunkts in Kästchen */
  tolAngriff: number;
  /** "kraft": Angriffspunkt, Richtung, Länge · "zeiger": Anfang, Phase, Länge */
  art: "kraft" | "zeiger";
  /** Maßstab-Text für den Längenhinweis (kann fehlen) */
  masstab?: string;
  fehler?: readonly PfeilFehler[];
}

/** Ergebnis des Vergleichs eines Pfeils mit dem Ziel */
export type PfeilUrteil =
  | { ok: true }
  | { ok: false; was: "leer" | "keine-spitze" | "angriff" | "gegen" | "senkrecht" | "drehen-links" | "drehen-rechts" | "kurz" | "lang" };

/** kleinste Länge, ab der ein Pfeil als gezeichnet gilt (Kästchen) */
export const MIN_LAENGE = 0.2;

/** Standard der relativen Längentoleranz; eine Aufgabe mit kleinerem Wert will ausdrücklich genauer prüfen */
const TOL_LAENGE_STANDARD = 0.12;
/** ein halbes Kästchen: kleinster Spielraum ohne ausdrücklich engere Angabe */
const HALB = 0.5;
/** übliche Zeichenraster (Kästchen), an denen sich eine enge Toleranz messen lassen muss */
const RASTER = [0.5, 0.25] as const;

/**
 * Erlaubte Längenabweichung in Kästchen. Sonst mindestens ein halbes Kästchen; verlangt die Aufgabe weniger als den Standard, gilt ihre Angabe.
 * Sie reicht aber immer so weit, dass der sauber aufs Raster gesetzte Lösungspfeil zählt (Spitze, die zwischen zwei Rasterpunkten liegt).
 */
function laengenSpielraum(ziel: PfeilZiel, tolLaenge: number): number {
  const soll = Math.hypot(ziel.dx, ziel.dy);
  if (tolLaenge >= TOL_LAENGE_STANDARD) return Math.max(HALB, tolLaenge * soll);
  const [x, y] = ziel.von ?? [0, 0];
  const rundung = RASTER.map((raster) => {
    const r = (v: number) => Math.round(v / raster) * raster;
    // fester Anfang bleibt, wo er ist; ein selbst gesetzter Anfang rastet ebenfalls ein
    const ax = ziel.fest ? x : r(x), ay = ziel.fest ? y : r(y);
    return Math.abs(Math.hypot(r(x + ziel.dx) - ax, r(y + ziel.dy) - ay) - soll);
  });
  return Math.max(tolLaenge * soll, ...rundung.map((e) => e + 0.01));
}

/** Vergleich eines Pfeils mit dem Ziel: erst Angriffspunkt, dann Richtung, dann Länge (die Richtung zuerst, weil eine falsche Richtung die Länge unwichtig macht) */
export function vergleichePfeil(ist: PfeilEin | null, ziel: PfeilZiel, tol: Pick<PfeilPruefung, "tolWinkel" | "tolLaenge" | "tolAngriff">): PfeilUrteil {
  if (!ist) return { ok: false, was: "leer" };
  const v = pfeilVektor(ist);
  if (norm(v) < MIN_LAENGE) return { ok: false, was: "keine-spitze" };
  const soll: Pkt = [ziel.dx, ziel.dy];
  if (ziel.von && !ziel.fest) {
    const d = norm(vSub([ist[0], ist[1]], ziel.von));
    if (d > tol.tolAngriff) return { ok: false, was: "angriff" };
  }
  const da = angleDeg(v, soll);
  if (da > tol.tolWinkel) {
    if (da >= 180 - 2 * tol.tolWinkel) return { ok: false, was: "gegen" };
    if (Math.abs(da - 90) <= 2 * tol.tolWinkel) return { ok: false, was: "senkrecht" };
    // Soll liegt links (gegen den Uhrzeigersinn) vom gezeichneten Pfeil: dann muss der Pfeil gegen den Uhrzeigersinn gedreht werden
    const kreuz = v[0] * soll[1] - v[1] * soll[0];
    return { ok: false, was: kreuz > 0 ? "drehen-links" : "drehen-rechts" };
  }
  if (!ziel.kreis) {
    const l = norm(v), ls = norm(soll);
    const spielraum = laengenSpielraum(ziel, tol.tolLaenge);
    if (l < ls - spielraum) return { ok: false, was: "kurz" };
    if (l > ls + spielraum) return { ok: false, was: "lang" };
  }
  return { ok: true };
}

/**
 * Alle Pfeile prüfen und das erste Problem melden. Nicht gezeichnete Pfeile und Pfeile ohne Spitze sind "remark" (kostet keinen Versuch),
 * falsche Pfeile "error" mit Grund. Ohne jeden Pfeil: "empty".
 */
export function pruefePfeile(ziele: readonly PfeilZiel[], pfeile: readonly (PfeilEin | null)[], opt: PfeilPruefung): GapVerdict {
  if (pfeile.every((p) => !p)) return { status: "empty" };
  const zeiger = opt.art === "zeiger";
  const wort = zeiger ? "Zeiger" : "Pfeil";
  for (let i = 0; i < ziele.length; i++) {
    const ziel = ziele[i]!;
    const ist = pfeile[i] ?? null;
    const wen = ` ${vektorMath(ziel.name)}`;
    const u = vergleichePfeil(ist, ziel, opt);
    if (!u.ok && u.was === "leer") return { status: "remark", message: `Es fehlt noch der ${wort}${wen}.`, code: "pfeil.fehlt", tag: `${wort} fehlt` };
    if (!u.ok && u.was === "keine-spitze") return { status: "remark", message: `Der ${wort}${wen} hat noch keine Spitze. Tippe oder ziehe dorthin, wo er enden soll.`, code: "pfeil.ohne-spitze", tag: "keine Spitze" };
    if (u.ok) continue;
    if (ist) {
      const v = pfeilVektor(ist);
      for (const f of opt.fehler ?? []) {
        if (f.pfeil !== i) continue;
        if (norm(vSub(v, [f.dx, f.dy])) <= Math.max(0.6, 0.12 * norm([f.dx, f.dy]))) {
          return { status: f.remark ? "remark" : "error", message: f.message, code: "pfeil.typisch", tag: f.tag ?? "typischer Fehler" };
        }
      }
    }
    switch (u.was) {
      case "angriff":
        return zeiger
          ? { status: "error", message: `Der Zeiger${wen} beginnt an der falschen Stelle. Wo muss er anfangen: in der Mitte oder an der Spitze eines anderen Zeigers?`, code: "pfeil.angriff", tag: "Anfang" }
          : { status: "error", message: `Der Pfeil${wen} beginnt an der falschen Stelle. Er greift dort an, wo die Kraft auf den Körper wirkt.`, code: "pfeil.angriff", tag: "Angriffspunkt" };
      case "gegen":
        return { status: "error", message: zeiger ? `Der ${wort}${wen} zeigt in die entgegengesetzte Richtung (die Phase ist um 180° verschoben).` : `Der ${wort}${wen} zeigt in die entgegengesetzte Richtung.`, code: "pfeil.gegen", tag: "Richtung umgekehrt" };
      case "senkrecht":
        // bei Zeigern rasten nur wenige Stellungen: „senkrecht“ würde die Lösung fast nennen
        return zeiger
          ? { status: "error", message: `Die Phase von${wen} stimmt noch nicht. Woran erkennst du, in welche Richtung dieser Zeiger zeigen muss?`, code: "pfeil.senkrecht", tag: "Phase" }
          : { status: "error", message: `Der Pfeil${wen} steht senkrecht zur richtigen Richtung.`, code: "pfeil.senkrecht", tag: "Richtung" };
      case "drehen-links":
      case "drehen-rechts":
        return {
          status: "error",
          message: `${zeiger ? "Die Phase" : "Die Richtung"} von${wen} stimmt noch nicht. Drehe den ${wort} ein Stück ${u.was === "drehen-links" ? "gegen den" : "im"} Uhrzeigersinn.`,
          code: "pfeil.richtung", tag: zeiger ? "Phase" : "Richtung",
        };
      case "kurz":
      case "lang":
        return {
          status: "error",
          message: `Der ${wort}${wen} ist ${u.was === "kurz" ? "zu kurz" : "zu lang"}.${opt.masstab ? ` Beachte den Maßstab: ${opt.masstab}.` : ""}`,
          code: "pfeil.laenge", tag: u.was === "kurz" ? "zu kurz" : "zu lang",
        };
    }
  }
  return { status: "ok" };
}

/** Standardwerte der Toleranzen */
export const TOL_KRAFT = { tolWinkel: 9, tolLaenge: 0.12, tolAngriff: 0.6 } as const;
export const TOL_ZEIGER = { tolWinkel: 10, tolLaenge: 0.12, tolAngriff: 0.6 } as const;
