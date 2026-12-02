// Optikbank (Format „optikbank“, Klasse 5): Physik, Prüfung der Lücke (gap: "optikbank"), Leer- und Lösungseingabe, Text.
// Gegenstand links, in der Mitte eine Sammellinse oder Lochblende, rechts der Schirm. Intern wird richtig gerechnet (Abbildungsgleichung der dünnen
// Linse, Strahlensatz bei der Lochkamera); die Kinder sehen keine Zahlen, sondern das Bild auf dem Schirm: umgekehrt, größer oder kleiner,
// scharf oder unscharf, hell oder dunkel. Die Prüfung nimmt einen Bereich mit Toleranz, nie einen einzelnen Wert.
import type { GapInput, GapVerdict, OptikbankGap, OptikbankRegler, OptikbankSzene } from "../types";

type OptikbankInput = Extract<GapInput, { kind: "optikbank" }>;

export const F_STANDARD = 2;
export const LOCH_STANDARD = 0.3;
/** Linse: Schirm darf so weit neben dem scharfen Bild stehen (Kästchen), Loch: so groß darf der Unschärfefleck sein */
export const TOL_SCHIRM = 0.4;
export const TOL_FLECK = 0.3;
/** ab dieser Lochgröße gilt das Bild als hell */
export const LOCH_HELL = 0.9;
export const LOCH_MIN = 0.05;
export const LOCH_MAX = 1.2;
/** Verhältnis Bild zu Gegenstand: ab hier gilt das Bild als größer bzw. kleiner, gleich heißt innerhalb tol */
export const GROESSER_AB = 1.15;
export const KLEINER_BIS = 0.85;
export const GLEICH_TOL = 0.12;
/** Halbe Öffnung der Linse in Kästchen (Strahlen am Rand) */
export const LINSE_HALB = 1.5;

export const brennweite = (szene: OptikbankSzene) => szene.f ?? F_STANDARD;
export const lochStart = (szene: OptikbankSzene) => szene.loch ?? LOCH_STANDARD;

/** Standardbereiche der Regler */
export function gBereich(szene: OptikbankSzene, lupe = false): [number, number] {
  if (szene.gBereich) return szene.gBereich;
  if (szene.art === "loch") return [3.5, 10];
  const f = brennweite(szene);
  return [lupe ? 0.4 * f : 1.4 * f, 5 * f];
}
export function sBereich(szene: OptikbankSzene): [number, number] {
  if (szene.sBereich) return szene.sBereich;
  return szene.art === "loch" ? [1.5, 8.5] : [1.5, 8];
}

export interface Bild {
  /** reelles Bild auf dem Schirm möglich (Linse: Gegenstand außerhalb der Brennweite) */
  reell: boolean;
  /** Gegenstand innerhalb der Brennweite: aufrechtes, vergrößertes Bild nur durch die Linse zu sehen */
  virtuell: boolean;
  /** Bildweite b (Linse, reell) bzw. Schirmweite (Loch) */
  b: number;
  /** Bildweite des scheinbaren Bildes (Linse, virtuell), auf der Gegenstandsseite */
  v: number;
  /** Verhältnis Bildhöhe zu Gegenstandshöhe */
  m: number;
  umgekehrt: boolean;
  /** tatsächlicher Abstand des Schirms (folgt: genau b, höchstens sMax) */
  schirm: number;
  /** Größe des Unschärfeflecks in Kästchen */
  fleck: number;
  scharf: boolean;
  /** Helligkeit 0 bis 1 (Loch: wächst mit der Fläche des Lochs) */
  hell: number;
}

/** Die Werte, die gerade gelten (nicht bewegte Werte fallen auf die Startwerte der Szene zurück) */
export function werte(szene: OptikbankSzene, input: OptikbankInput | null) {
  return { g: input?.g ?? szene.g, s: input?.s ?? szene.s, loch: input?.loch ?? lochStart(szene) };
}

/** Bild für Gegenstandsweite g, Schirmweite s, Lochgröße d; folgt = der Schirm steht immer auf dem scharfen Bild (nur Linse) */
export function bild(szene: OptikbankSzene, g: number, s: number, d: number, folgt: boolean): Bild {
  if (szene.art === "loch") {
    const fleck = (d * (g + s)) / g;
    return { reell: true, virtuell: false, b: s, v: 0, m: s / g, umgekehrt: true, schirm: s, fleck, scharf: fleck <= TOL_FLECK, hell: Math.min(1, Math.max(0, (d - LOCH_MIN) / (LOCH_MAX - LOCH_MIN))) };
  }
  const f = brennweite(szene);
  const sMax = sBereich(szene)[1];
  if (g > f + 0.15) {
    const b = (g * f) / (g - f);
    const schirm = folgt ? Math.min(b, sMax) : s;
    const fleck = (2 * LINSE_HALB * Math.abs(schirm - b)) / b;
    return { reell: true, virtuell: false, b, v: 0, m: b / g, umgekehrt: true, schirm, fleck, scharf: Math.abs(schirm - b) <= TOL_SCHIRM, hell: 1 };
  }
  if (g < f - 0.15) {
    const v = (g * f) / (f - g);
    return { reell: false, virtuell: true, b: 0, v, m: f / (f - g), umgekehrt: false, schirm: s, fleck: 0, scharf: false, hell: 1 };
  }
  // genau im Brennpunkt: die Strahlen laufen parallel, es entsteht kein Bild
  return { reell: false, virtuell: false, b: 0, v: 0, m: 0, umgekehrt: true, schirm: s, fleck: 0, scharf: false, hell: 1 };
}

/** Schirm folgt dem scharfen Bild? */
export const folgtSchirm = (gap: Pick<OptikbankGap, "ziel" | "folgt">) => gap.folgt ?? (gap.ziel !== "scharf" && gap.ziel !== "lupe");

/** Bild für die Eingabe einer Lücke */
export function bildFuer(gap: OptikbankGap, input: OptikbankInput | null): Bild {
  const w = werte(gap.szene, input);
  return bild(gap.szene, w.g, w.s, w.loch, gap.szene.art === "linse" && folgtSchirm(gap));
}

/**
 * Sätze zum Bild, wie das Kind es sieht (Vorlesehilfe und Anzeige unter der Bank).
 * Mit ziel (Lücke „einstellen“) fehlt, was dem Ziel entspricht: Die Anzeige liest sonst die Antwort live vor („scharf“ bei „Mach das Bild scharf“,
 * „kleiner als der Gegenstand“ bei „Mach das Bild kleiner“). Folgt der Schirm dem scharfen Bild, ist das Bild immer scharf und das Wort sagt nichts.
 */
export function bildWorte(szene: OptikbankSzene, b: Bild, ohne?: { ziel: OptikbankGap["ziel"]; folgt: boolean }): string[] {
  if (szene.art === "linse" && b.virtuell) return ohne?.ziel === "lupe" ? [] : ["aufrecht", "vergrößert", "nur durch die Linse zu sehen"];
  if (szene.art === "linse" && !b.reell) return ["kein Bild auf dem Schirm"];
  const z = ohne?.ziel;
  const groesse = b.m > GROESSER_AB ? "größer als der Gegenstand" : b.m < KLEINER_BIS ? "kleiner als der Gegenstand" : "so groß wie der Gegenstand";
  const w = ["umgekehrt"];
  if (z !== "groesser" && z !== "kleiner" && z !== "gleich") w.push(groesse);
  if (z !== "scharf" && !(ohne?.folgt && szene.art === "linse")) w.push(b.scharf ? "scharf" : "unscharf");
  if (szene.art === "loch" && z !== "hell") w.push(b.hell >= (LOCH_HELL - LOCH_MIN) / (LOCH_MAX - LOCH_MIN) ? "hell" : b.hell < 0.35 ? "dunkel" : "mittelhell");
  return w;
}

const kurz = (n: number) => Math.round(n * 100) / 100;

/** Ziel der Lücke erfüllt? Sonst: Kennung und Rückmeldung */
export function checkOptikbankGap(gap: OptikbankGap, input: OptikbankInput): GapVerdict {
  if (input.g === null && input.s === null && input.loch === null) return { status: "empty" };
  const szene = gap.szene;
  const b = bildFuer(gap, input);
  const tol = gap.tol ?? GLEICH_TOL;
  const linse = szene.art === "linse";
  const ok: GapVerdict = { status: "ok" };
  const fehler = (v: { message: string; code: string; tag: string }): GapVerdict => ({ status: "error", ...v });
  const kein = () => fehler({ message: "Auf dem Schirm ist kein Bild zu sehen. Wo steht der Gegenstand im Vergleich zum Brennpunkt F?", code: "optik.kein-bild", tag: "kein Bild" });

  switch (gap.ziel) {
    case "groesser": case "kleiner": case "gleich": {
      if (linse && !b.reell) return kein();
      const m = b.m;
      const richtig = gap.ziel === "groesser" ? m >= GROESSER_AB : gap.ziel === "kleiner" ? m <= KLEINER_BIS : Math.abs(m - 1) <= tol;
      if (richtig) return ok;
      // Denkanstoß als Frage: weder die Richtung noch die Regel nennen, und nicht „zu klein / zu groß“ sagen (die Anzeige unter der Bank vergleicht schon)
      const frage = linse
        ? "Vergleiche die Größe von Gegenstand und Bild. Wohin musst du den Gegenstand schieben, damit sich die Bildgröße ändert?"
        : "Vergleiche die Größe von Gegenstand und Bild. Was ändert sich am Bild, wenn du den Gegenstand oder den Schirm verschiebst?";
      const zuKlein = gap.ziel === "gleich" ? m < 1 : gap.ziel === "groesser";
      return fehler({ message: frage, code: zuKlein ? "optik.zu-klein" : "optik.zu-gross", tag: zuKlein ? "Bild zu klein" : "Bild zu groß" });
    }
    case "scharf": {
      if (linse) {
        if (!b.reell) return kein();
        const w = werte(szene, input);
        if (b.scharf) return ok;
        const frage = "Das Bild ist noch unscharf. Wo laufen die Strahlen hinter der Linse wieder zusammen, und wo steht dein Schirm?";
        return w.s < b.b
          ? fehler({ message: frage, code: "optik.schirm-nah", tag: "Schirm zu nah" })
          : fehler({ message: frage, code: "optik.schirm-weit", tag: "Schirm zu weit" });
      }
      return b.scharf ? ok : fehler({ message: "Das Bild ist noch unscharf. Wie viele Strahlen von einem Punkt des Gegenstands kommen durch dein Loch?", code: "optik.loch-gross", tag: "Loch zu groß" });
    }
    case "hell":
      return werte(szene, input).loch >= LOCH_HELL ? ok : fehler({ message: "Das Bild ist noch dunkel. Wovon hängt es ab, wie viel Licht durch das Loch kommt?", code: "optik.loch-klein", tag: "Loch zu klein" });
    case "lupe":
      return b.virtuell ? ok : fehler({ message: "Durch die Linse siehst du noch kein aufrechtes, vergrößertes Bild. Wo steht der Gegenstand im Vergleich zum Brennpunkt F?", code: "optik.lupe-fern", tag: "zu weit weg" });
  }
}

export const optikbankLeer = (): OptikbankInput => ({ kind: "optikbank", g: null, s: null, loch: null });

const klemme = (x: number, [von, bis]: [number, number]) => Math.min(bis, Math.max(von, x));
const rund = (x: number) => Math.round(x * 10) / 10;

/** Eine Einstellung, die das Ziel sicher erfüllt (Mitte des Bereichs) */
export function optikbankSolution(gap: OptikbankGap): OptikbankInput {
  const szene = gap.szene, linse = szene.art === "linse";
  const regler = new Set<OptikbankRegler>(gap.regler);
  const f = brennweite(szene);
  const gb = gBereich(szene, gap.ziel === "lupe"), sb = sBereich(szene);
  const aus: OptikbankInput = { kind: "optikbank", g: null, s: null, loch: null };
  const ziel = gap.ziel;
  if (ziel === "hell") return { ...aus, loch: rund(1.1) };
  if (ziel === "lupe") return { ...aus, g: rund(0.5 * f) };
  if (ziel === "scharf") {
    if (!linse) {
      const w = werte(szene, null);
      return { ...aus, loch: Math.max(LOCH_MIN, Math.floor(((0.8 * TOL_FLECK * w.g) / (w.g + w.s)) * 100) / 100) };
    }
    const b = (szene.g * f) / (szene.g - f);
    return { ...aus, s: rund(klemme(b, sb)) };
  }
  const m = ziel === "groesser" ? 1.6 : ziel === "kleiner" ? 0.6 : 1;
  if (linse) return { ...aus, g: rund(klemme(f + f / m, gb)) };
  // Loch: Bildgröße = s / g
  if (regler.has("schirm")) return { ...aus, s: rund(klemme(m * szene.g, sb)) };
  return { ...aus, g: rund(klemme(szene.s / m, gb)) };
}

const zahl = (n: number) => String(kurz(n)).replace(".", ",");
const ZIEL_TEXT: Record<OptikbankGap["ziel"], (art: OptikbankSzene["art"]) => string> = {
  groesser: () => "das Bild größer ist als der Gegenstand",
  kleiner: () => "das Bild kleiner ist als der Gegenstand",
  gleich: () => "das Bild so groß ist wie der Gegenstand",
  scharf: (art) => (art === "linse" ? "das Bild auf dem Schirm scharf ist" : "das Bild scharf ist (kleines Loch)"),
  lupe: () => "der Gegenstand als Lupenbild aufrecht und vergrößert zu sehen ist",
  hell: () => "das Bild hell ist (großes Loch)",
};

function szeneText(szene: OptikbankSzene) {
  const geg = szene.gegenstand === "kerze" ? "Kerze" : "Pfeil";
  return szene.art === "linse"
    ? `Optikbank (von der Seite): ${geg}, Sammellinse mit Brennweite ${zahl(brennweite(szene))}, Schirm; Gegenstand ${zahl(szene.g)} von der Linse, Schirm ${zahl(szene.s)}`
    : `Optikbank (von der Seite): ${geg}, Lochblende mit Lochgröße ${zahl(lochStart(szene))}, Schirm; Gegenstand ${zahl(szene.g)} vom Loch, Schirm ${zahl(szene.s)}`;
}

/** Text der Aufgabe (Lehrkraft, KI, Protokoll); mark umschließt eine Antwort */
export function optikbankText(c: { szene?: OptikbankSzene; draw?: OptikbankGap; regler?: OptikbankRegler[] }, mark: (answer: string) => string): string {
  const szene = c.draw?.szene ?? c.szene;
  if (!szene) return "Optikbank";
  if (!c.draw && (c as { stumm?: boolean }).stumm) return `${szeneText(szene)}; Ausgangslage ohne Strahlen und Bildbeschreibung`;
  if (!c.draw) return `${szeneText(szene)}; zum Ausprobieren: Regler ${(c.regler ?? []).join(", ") || "keine"}`;
  const gap = c.draw;
  const l = optikbankSolution(gap);
  const teile: string[] = [];
  if (l.g !== null) teile.push(`Gegenstandsweite ${mark(zahl(l.g))}`);
  if (l.s !== null) teile.push(`Schirmweite ${mark(zahl(l.s))}`);
  if (l.loch !== null) teile.push(`Lochgröße ${mark(zahl(l.loch))}`);
  return `${szeneText(szene)}; verschieben (${gap.regler.join(", ")}), bis ${ZIEL_TEXT[gap.ziel](szene.art)}; zum Beispiel ${teile.join(", ")}`;
}

/** Eingabetext (Lehrkraft-Auswertung) */
export function optikbankEingabeText(input: OptikbankInput): string | null {
  const teile: string[] = [];
  if (input.g !== null) teile.push(`Gegenstandsweite ${zahl(input.g)}`);
  if (input.s !== null) teile.push(`Schirmweite ${zahl(input.s)}`);
  if (input.loch !== null) teile.push(`Lochgröße ${zahl(input.loch)}`);
  return teile.length ? `Einstellung: ${teile.join(", ")}` : null;
}
