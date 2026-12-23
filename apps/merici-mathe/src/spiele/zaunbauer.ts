// Zaunbauer (Klasse 5, Kapitel 4 „Flächeninhalt und Umfang“). Rein rechnerisch, ohne React; Oberfläche: ui/Zaunbauer.tsx.
//
// Das Kind stellt die Seiten eines Rechtecks ein und sieht Fläche und Zaun live. Aufträge:
//   Stufe 1: Der Zaun ist fest lang (rundherum). Welches Rechteck hat die größte Fläche?
//   Stufe 2: Eine Seite ist die Hauswand, der Zaun geht nur um drei Seiten. Welches Rechteck hat die größte Fläche?
//   Stufe 3: Die Fläche ist fest (die Weide). Welches Rechteck braucht den kürzesten Zaun?
// In Stufe 1 zeigt die App die Fläche erst nach „Fläche messen“ und nur für wenige Rechtecke (sonst schiebt man alle durch und nimmt die größte Zahl).
// In Stufe 3 tippt das Kind die Breite ein, die passenden Rechtecke sucht es also selbst.
// Die Aufgaben sind vom Zufall nur in der Zahl abhängig; die Lösung steht immer fest (kein Glück beim Gewinnen).
import type { GegnerStufe } from "@schule/kern/src/spiele/types";

export type Modus = "umfang" | "hauswand" | "flaeche";

export interface Option {
  /** Seite, die das Kind einstellt (Breite, bei der Hauswand die Tiefe) in m */
  a: number;
  /** die andere Seite in m */
  b: number;
  /** Fläche in m² */
  flaeche: number;
  /** Zaunlänge in m */
  zaun: number;
}

export interface ZaunRunde {
  stufe: GegnerStufe;
  modus: Modus;
  /** Zaunlänge (Stufe 1 und 2) oder Fläche (Stufe 3) */
  vorgabe: number;
  /** alle einstellbaren Rechtecke, nach a geordnet */
  optionen: Option[];
  /** Indizes der besten Optionen (bei Gleichstand mehrere) */
  beste: number[];
  /** größte Seite aller Optionen, für den Maßstab der Zeichnung */
  maxSeite: number;
}

export interface Zufall { (): number }
const MAX_SEITE = 20;

function bauen(stufe: GegnerStufe, modus: Modus, vorgabe: number, rnd: Zufall): ZaunRunde {
  const optionen: Option[] = [];
  if (modus === "umfang") {
    const halb = vorgabe / 2;
    for (let a = 1; a < halb; a++) { const b = halb - a; if (Math.max(a, b) <= MAX_SEITE) optionen.push({ a, b, flaeche: a * b, zaun: vorgabe }); }
  } else if (modus === "hauswand") {
    for (let a = 1; 2 * a < vorgabe; a++) { const b = vorgabe - 2 * a; if (Math.max(a, b) <= MAX_SEITE) optionen.push({ a, b, flaeche: a * b, zaun: vorgabe }); }
  } else {
    for (let a = 2; a < vorgabe; a++) {
      if (vorgabe % a !== 0) continue;
      const b = vorgabe / a;
      if (b >= 2 && Math.max(a, b) <= MAX_SEITE) optionen.push({ a, b, flaeche: vorgabe, zaun: 2 * (a + b) });
    }
  }
  // Reglerbereich beidseitig unterschiedlich beschneiden, damit das Optimum nicht immer in der Mitte liegt
  const w0 = (o: Option) => (modus === "flaeche" ? -o.zaun : o.flaeche);
  // (nicht in Stufe 3: dort tippt das Kind die Breite ein, jeder passende Teiler muss gehen)
  for (let versuch = 0; modus !== "flaeche" && versuch < 30; versuch++) {
    const links = Math.floor(rnd() * 4), rechts = Math.floor(rnd() * 4);
    if (links === rechts) continue;
    const t = optionen.slice(links, optionen.length - rechts);
    if (t.length < 5) continue;
    const best = Math.max(...t.map(w0));
    if (w0(t[0]) === best || w0(t[t.length - 1]) === best) continue;
    optionen.splice(0, optionen.length, ...t);
    break;
  }
  const wert = (o: Option) => (modus === "flaeche" ? -o.zaun : o.flaeche);
  const best = Math.max(...optionen.map(wert));
  const beste = optionen.map((o, i) => (wert(o) === best ? i : -1)).filter((i) => i >= 0);
  const maxSeite = Math.max(...optionen.flatMap((o) => [o.a, o.b]));
  return { stufe, modus, vorgabe, optionen, beste, maxSeite };
}

const ZAEUNE_RUND = [16, 20, 24, 28, 30, 32, 36];
const ZAEUNE_WAND = [20, 24, 28, 30, 32, 36];
const FLAECHEN = [36, 48, 60, 72, 90, 120];

export const ZAUNBAUER_RUNDEN: Record<GegnerStufe, { runden: number; fehler: number }> = {
  1: { runden: 3, fehler: 3 },
  2: { runden: 3, fehler: 3 },
  3: { runden: 3, fehler: 3 },
};

function ziehe<T>(rnd: Zufall, xs: readonly T[], n: number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, n);
}

export function erzeugeZaunRunden(stufe: GegnerStufe, rnd: Zufall): ZaunRunde[] {
  const n = ZAUNBAUER_RUNDEN[stufe].runden;
  if (stufe === 1) return ziehe(rnd, ZAEUNE_RUND, n).map((u) => bauen(1, "umfang", u, rnd));
  if (stufe === 2) return ziehe(rnd, ZAEUNE_WAND, n).map((z) => bauen(2, "hauswand", z, rnd));
  return ziehe(rnd, FLAECHEN, n).map((f) => bauen(3, "flaeche", f, rnd));
}

/** Stufe 1: so viele verschiedene Rechtecke darf das Kind messen; jede falsche Abgabe schenkt zwei weitere */
export const VERSUCHE_STUFE1 = 5;

/** Stufe 1: Rechteck i messen. Nur das Messen verbraucht einen Versuch, das Einstellen der Seite nicht. */
export const messe = (gemessen: readonly number[], i: number, budget: number): readonly number[] =>
  gemessen.includes(i) || gemessen.length >= budget ? gemessen : [...gemessen, i];

/** Stufe 3: eingetippte Breite in ein Rechteck der Runde übersetzen, sonst ein Satz, warum es nicht geht */
export function waehleBreite(r: ZaunRunde, a: number): { index: number } | { hinweis: string } {
  const index = r.optionen.findIndex((o) => o.a === a);
  if (index >= 0) return { index };
  if (!Number.isInteger(a) || a <= 0) return { hinweis: "Nimm eine ganze Zahl von Metern." };
  if (r.vorgabe % a !== 0) return { hinweis: `${r.vorgabe} : ${a} geht nicht auf. Mit dieser Breite gibt es kein Rechteck mit ganzen Metern.` };
  return { hinweis: `Die Weide wäre zu lang und schmal. Jede Seite darf höchstens ${MAX_SEITE} m lang sein und muss mindestens 2 m lang sein.` };
}

/** Ab Stufe 2 trägt das Kind Fläche (Hauswand) bzw. Zaunlänge (feste Fläche) je Versuch selbst ein */
export const mussRechnen = (r: ZaunRunde): boolean => r.stufe >= 2;
export const gesuchtName = (r: ZaunRunde): string => (r.modus === "flaeche" ? "Zaun" : "Fläche");
export const richtigerEintrag = (r: ZaunRunde, o: Option): number => (r.modus === "flaeche" ? o.zaun : o.flaeche);

/** Eintrag des Kindes prüfen; der Hinweis nennt den Rechenweg, nie das Ergebnis */
export function pruefeEintrag(r: ZaunRunde, o: Option, eingabe: number): { ok: true } | { ok: false; hinweis: string } {
  if (eingabe === richtigerEintrag(r, o)) return { ok: true };
  return r.modus === "flaeche"
    ? { ok: false, hinweis: `Das stimmt nicht. Der Zaun geht rundherum. Rechne zweimal ${o.a} m und zweimal ${o.b} m zusammen.` }
    : { ok: false, hinweis: `Das stimmt nicht. Die Fläche ist ${o.a} m mal ${o.b} m. Rechne noch einmal.` };
}

/** Auftrag als Text */
export function auftragText(r: ZaunRunde): string {
  if (r.modus === "umfang") return `Du hast ${r.vorgabe} m Zaun. Baue ein Rechteck mit dem Zaun rundherum. Es soll möglichst viel Fläche haben.`;
  if (r.modus === "hauswand") return `Du hast ${r.vorgabe} m Zaun. Eine Seite ist die Hauswand und braucht keinen Zaun. Der Zaun geht nur um die anderen drei Seiten. Die Fläche soll möglichst groß sein.`;
  return `Eine Weide soll ${r.vorgabe} m² groß sein. Welches Rechteck braucht den kürzesten Zaun?`;
}

export const knopfText = (r: ZaunRunde) => (r.modus === "flaeche" ? "Das ist der kürzeste Zaun" : "Das ist die größte Fläche");

export type Urteil = { ok: true; text: string } | { ok: false; hinweis: string };

/** Die Wahl des Kindes beurteilen. `gesehen`: Indizes, die das Kind schon gemessen bzw. eingetragen hat (für den Denkanstoß). */
export function beurteile(r: ZaunRunde, wahl: number, gesehen: readonly number[]): Urteil {
  const o = r.optionen[wahl];
  if (r.beste.includes(wahl)) {
    const text = r.modus === "umfang"
      ? `Richtig. ${o.a} m mal ${o.b} m gibt ${o.flaeche} m². Bei festem Zaun hat das Quadrat die größte Fläche. Geht es nicht auf, nimm das fast quadratische Rechteck.`
      : r.modus === "hauswand"
        ? `Richtig. ${o.a} m mal ${o.b} m gibt ${o.flaeche} m². Mit Hauswand ist die Wandseite etwa doppelt so lang wie die Tiefe.`
        : `Richtig. ${o.a} m mal ${o.b} m braucht nur ${o.zaun} m Zaun. Bei gleicher Fläche braucht das Quadrat den kürzesten Zaun. Geht es nicht auf, nimm das fast quadratische Rechteck.`;
    return { ok: true, text };
  }
  const nachbarnUnbekannt = [wahl - 1, wahl + 1].filter((i) => i >= 0 && i < r.optionen.length).some((i) => !gesehen.includes(i));
  const anstoss = nachbarnUnbekannt ? (r.modus === "flaeche" ? "Probiere erst ähnliche Breiten aus." : "Schau dir erst die Nachbarwerte an.") : "Vergleiche die Zahlen deiner Versuche. In welche Richtung wird es besser?";
  const kopf = r.modus === "flaeche"
    ? `Mit ${o.zaun} m Zaun ist noch nicht Schluss. Es geht mit weniger Zaun.`
    : `Mit ${o.flaeche} m² ist noch nicht Schluss. Es gibt ein Rechteck mit mehr Fläche.`;
  return { ok: false, hinweis: `${kopf} ${anstoss}` };
}
