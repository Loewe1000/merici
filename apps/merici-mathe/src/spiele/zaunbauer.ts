// Zaunbauer (Klasse 5, Kapitel 4 „Flächeninhalt und Umfang“). Rein rechnerisch, ohne React; Oberfläche: ui/Zaunbauer.tsx.
//
// Das Kind stellt die Seiten eines Rechtecks ein und sieht Fläche und Zaun live. Aufträge:
//   Stufe 1: Der Zaun ist fest lang (rundherum). Welches Rechteck hat die größte Fläche?
//   Stufe 2: Eine Seite ist die Hauswand, der Zaun geht nur um drei Seiten. Welches Rechteck hat die größte Fläche?
//   Stufe 3: Die Fläche ist fest (die Weide). Welches Rechteck braucht den kürzesten Zaun?
// Die dritte Runde ist jeweils eine Abwandlung: Stufe 1 mit Tor (braucht keinen Zaun), Stufe 2 mit zwei Scheunenwänden als Ecke,
// Stufe 3 mit fester Fläche an der Hauswand. Die Regel über die beste Form wird erst nach dieser dritten Runde genannt.
// In Stufe 1 zeigt die App die Fläche erst nach „Fläche messen“ und nur für wenige Rechtecke (sonst schiebt man alle durch und nimmt die größte Zahl).
// In Stufe 3 tippt das Kind die Breite ein, die passenden Rechtecke sucht es also selbst.
// Die Aufgaben sind vom Zufall nur in der Zahl abhängig; die Lösung steht immer fest (kein Glück beim Gewinnen).
import type { GegnerStufe } from "@schule/kern/src/spiele/types";

export type Modus = "umfang" | "hauswand" | "flaeche" | "ecke" | "flaecheWand";
/** feste Fläche, gesucht ist der kürzeste Zaun */
export const kuerzester = (m: Modus) => m === "flaeche" || m === "flaecheWand";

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
  /** Breite eines Tors ohne Zaun in m (nur "umfang") */
  tor?: number;
  /** letzte Runde: danach wird die Regel genannt */
  letzte?: boolean;
}

export interface Zufall { (): number }
const MAX_SEITE = 20;

function bauen(stufe: GegnerStufe, modus: Modus, vorgabe: number, rnd: Zufall, tor = 0): ZaunRunde {
  const optionen: Option[] = [];
  if (modus === "umfang") {
    const halb = (vorgabe + tor) / 2;
    for (let a = tor || 1; a < halb; a++) { const b = halb - a; if (Math.max(a, b) <= MAX_SEITE) optionen.push({ a, b, flaeche: a * b, zaun: vorgabe }); }
  } else if (modus === "ecke") {
    for (let a = 1; a < vorgabe; a++) { const b = vorgabe - a; if (Math.max(a, b) <= MAX_SEITE) optionen.push({ a, b, flaeche: a * b, zaun: vorgabe }); }
  } else if (modus === "flaecheWand") {
    for (let a = 2; a < vorgabe; a++) {
      if (vorgabe % a !== 0) continue;
      const b = vorgabe / a;
      if (b >= 2 && Math.max(a, b) <= MAX_SEITE) optionen.push({ a, b, flaeche: vorgabe, zaun: 2 * a + b });
    }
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
  const w0 = (o: Option) => (kuerzester(modus) ? -o.zaun : o.flaeche);
  // (nicht in Stufe 3: dort tippt das Kind die Breite ein, jeder passende Teiler muss gehen)
  for (let versuch = 0; !kuerzester(modus) && versuch < 30; versuch++) {
    const links = Math.floor(rnd() * 4), rechts = Math.floor(rnd() * 4);
    if (links === rechts) continue;
    const t = optionen.slice(links, optionen.length - rechts);
    if (t.length < 5) continue;
    const best = Math.max(...t.map(w0));
    if (w0(t[0]) === best || w0(t[t.length - 1]) === best) continue;
    optionen.splice(0, optionen.length, ...t);
    break;
  }
  const wert = (o: Option) => (kuerzester(modus) ? -o.zaun : o.flaeche);
  const best = Math.max(...optionen.map(wert));
  const beste = optionen.map((o, i) => (wert(o) === best ? i : -1)).filter((i) => i >= 0);
  const maxSeite = Math.max(...optionen.flatMap((o) => [o.a, o.b]));
  return { stufe, modus, vorgabe, optionen, beste, maxSeite, ...(tor ? { tor } : {}) };
}

const ZAEUNE_RUND = [16, 20, 24, 28, 30, 32, 36];
const ZAEUNE_WAND = [20, 24, 28, 30, 32, 36];
const FLAECHEN = [36, 48, 60, 72, 90, 120];
// Abwandlungen der dritten Runde
const ZAEUNE_TOR = [14, 18, 22, 26, 30];
const ZAEUNE_ECKE = [12, 14, 16, 18, 20];
const FLAECHEN_WAND = [48, 60, 72];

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
  // zwei Runden zum Kennenlernen, dann die Abwandlung
  const basis = stufe === 1 ? ZAEUNE_RUND : stufe === 2 ? ZAEUNE_WAND : FLAECHEN;
  const extra = ziehe(rnd, stufe === 1 ? ZAEUNE_TOR : stufe === 2 ? ZAEUNE_ECKE : FLAECHEN_WAND, 1)[0];
  const modus: Modus = stufe === 1 ? "umfang" : stufe === 2 ? "hauswand" : "flaeche";
  const runden = ziehe(rnd, basis.filter((v) => v !== extra), ZAUNBAUER_RUNDEN[stufe].runden - 1).map((v) => bauen(stufe, modus, v, rnd));
  const letzte = stufe === 1 ? bauen(1, "umfang", extra, rnd, 2) : bauen(stufe, stufe === 2 ? "ecke" : "flaecheWand", extra, rnd);
  return [...runden, { ...letzte, letzte: true }];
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
export const gesuchtName = (r: ZaunRunde): string => (kuerzester(r.modus) ? "Zaun" : "Fläche");
export const richtigerEintrag = (r: ZaunRunde, o: Option): number => (kuerzester(r.modus) ? o.zaun : o.flaeche);

/** Eintrag des Kindes prüfen; der Hinweis nennt den Rechenweg, nie das Ergebnis */
export function pruefeEintrag(r: ZaunRunde, o: Option, eingabe: number): { ok: true } | { ok: false; hinweis: string } {
  if (eingabe === richtigerEintrag(r, o)) return { ok: true };
  if (r.modus === "flaecheWand") return { ok: false, hinweis: `Das stimmt nicht. Der Zaun geht nur um drei Seiten. Rechne zweimal ${o.a} m und einmal ${o.b} m zusammen.` };
  return r.modus === "flaeche"
    ? { ok: false, hinweis: `Das stimmt nicht. Der Zaun geht rundherum. Rechne zweimal ${o.a} m und zweimal ${o.b} m zusammen.` }
    : { ok: false, hinweis: `Das stimmt nicht. Die Fläche ist ${o.a} m mal ${o.b} m. Rechne noch einmal.` };
}

/** Auftrag als Text */
export function auftragText(r: ZaunRunde): string {
  if (r.modus === "ecke") return `Du hast ${r.vorgabe} m Zaun. Zwei Scheunenwände bilden eine Ecke. Der Zaun geht nur um die anderen beiden Seiten. Die Fläche soll möglichst groß sein.`;
  if (r.modus === "flaecheWand") return `Eine Weide an der Hauswand soll ${r.vorgabe} m² groß sein. Welches Rechteck braucht den kürzesten Zaun?`;
  if (r.tor) return `Du hast ${r.vorgabe} m Zaun und ein ${r.tor} m breites Tor. Die Fläche soll möglichst groß sein.`;
  if (r.modus === "umfang") return `Du hast ${r.vorgabe} m Zaun. Baue ein Rechteck mit dem Zaun rundherum. Es soll möglichst viel Fläche haben.`;
  if (r.modus === "hauswand") return `Du hast ${r.vorgabe} m Zaun. Eine Seite ist die Hauswand und braucht keinen Zaun. Der Zaun geht nur um die anderen drei Seiten. Die Fläche soll möglichst groß sein.`;
  return `Eine Weide soll ${r.vorgabe} m² groß sein. Welches Rechteck braucht den kürzesten Zaun?`;
}

export const knopfText = (r: ZaunRunde) => (kuerzester(r.modus) ? "Das ist der kürzeste Zaun" : "Das ist die größte Fläche");

/** die Regel, erst nach der dritten Runde */
export const ENTDECKT: Record<GegnerStufe, string> = {
  1: "Entdeckt: Bei festem Zaun hat das Quadrat die größte Fläche, auch mit Tor. Geht es nicht auf, ist es das fast quadratische Rechteck.",
  2: "Entdeckt: Mit einer Wand ist die Wandseite etwa doppelt so lang wie die Tiefe. Mit zwei Wänden als Ecke wird es ein Quadrat.",
  3: "Entdeckt: Bei gleicher Fläche braucht rundherum das fast quadratische Rechteck am wenigsten Zaun. An der Hauswand ist die Wandseite etwa doppelt so lang wie die Tiefe.",
};

export type Urteil = { ok: true; text: string } | { ok: false; hinweis: string };

/** Die Wahl des Kindes beurteilen. `gesehen`: Indizes, die das Kind schon gemessen bzw. eingetragen hat (für den Denkanstoß). */
export function beurteile(r: ZaunRunde, wahl: number, gesehen: readonly number[]): Urteil {
  const o = r.optionen[wahl];
  if (r.beste.includes(wahl)) {
    // vor der letzten Runde nur Lob und Zahl: die Regel soll das Kind selbst an der Form entdecken
    const text = kuerzester(r.modus)
      ? `Richtig. ${o.a} m mal ${o.b} m braucht nur ${o.zaun} m Zaun. Kürzer geht es nicht.`
      : `Richtig. ${o.a} m mal ${o.b} m gibt ${o.flaeche} m². Mehr geht mit diesem Zaun nicht.`;
    return { ok: true, text: `${text} ${r.letzte ? ENTDECKT[r.stufe] : "Merk dir die Form."}` };
  }
  const nachbarnUnbekannt = [wahl - 1, wahl + 1].filter((i) => i >= 0 && i < r.optionen.length).some((i) => !gesehen.includes(i));
  const anstoss = nachbarnUnbekannt ? (kuerzester(r.modus) ? "Probiere erst ähnliche Breiten aus." : "Schau dir erst die Nachbarwerte an.") : "Vergleiche die Zahlen deiner Versuche. In welche Richtung wird es besser?";
  const kopf = kuerzester(r.modus)
    ? `Mit ${o.zaun} m Zaun ist noch nicht Schluss. Es geht mit weniger Zaun.`
    : `Mit ${o.flaeche} m² ist noch nicht Schluss. Es gibt ein Rechteck mit mehr Fläche.`;
  return { ok: false, hinweis: `${kopf} ${anstoss}` };
}
