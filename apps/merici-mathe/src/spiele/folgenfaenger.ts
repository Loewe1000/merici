// „Folgenfänger“ (Kl. 10, Kap. 7 Zahlbereiche und Grenzprozesse): Eine Folge wird als Punktdiagramm gezeigt. Das Kind legt eine
// Grenzwert-Linie y = g und ein Band der Breite ±ε darum. Die App färbt die Glieder im Band und meldet, ab welchem n alle
// drin sind. Ziel: alle Glieder ab n = 20 im Band, und das Band höchstens so breit wie vorgegeben (die ε-Idee, anschaulich).
// Stufe 3 enthält auch Folgen ohne Grenzwert: Dann passt kein Band, und das Kind muss das erkennen.
// Rein rechnerisch (ohne React), testbar mit folgenfaenger.test.ts.
export type FolgenStufe = 1 | 2 | 3;

export const FF_RUNDEN = 5;
export const FF_FEHLER = 2;
/** Ab diesem Glied sollen alle im Band liegen */
export const N0 = 20;
/** Es werden die Glieder 1 bis ANZAHL gezeichnet */
export const ANZAHL = 40;
/** So weit wird nachgerechnet, ob ab einer Stelle alle Glieder im Band bleiben */
const WEIT = 5000;
/** So viele Glieder sind sofort zu sehen: g muss man aus dem Term bestimmen */
export const SICHT = 10;
/** Diese Glieder zeigt das Fernglas erst nach dem Wurf (gerade und ungerade gemischt) */
export const FERN = [20, 101, 1000];
export const EPS_WAHL = [0.5, 0.2, 0.1, 0.05, 0.02, 0.01];

export interface Folge {
  id: string;
  /** Formel für a_n als TeX (ohne $) */
  tex: string;
  f: (n: number) => number;
  /** Grenzwert oder null (kein Grenzwert) */
  grenz: number | null;
}

export const FOLGEN: Folge[] = [
  { id: "n1/n", tex: "\\frac{n+1}{n}", f: (n) => (n + 1) / n, grenz: 1 },
  { id: "1/n", tex: "\\frac{1}{n}", f: (n) => 1 / n, grenz: 0 },
  { id: "2-1/n", tex: "2 - \\frac{1}{n}", f: (n) => 2 - 1 / n, grenz: 2 },
  { id: "3+2/n", tex: "3 + \\frac{2}{n}", f: (n) => 3 + 2 / n, grenz: 3 },
  { id: "2n/n", tex: "\\frac{2n+1}{n}", f: (n) => (2 * n + 1) / n, grenz: 2 },
  { id: "(n-1)/(n+1)", tex: "\\frac{n-1}{n+1}", f: (n) => (n - 1) / (n + 1), grenz: 1 },
  { id: "5-10/n", tex: "5 - \\frac{10}{n}", f: (n) => 5 - 10 / n, grenz: 5 },
  { id: "alt1/n", tex: "3 + \\frac{(-1)^n}{n}", f: (n) => 3 + (n % 2 === 0 ? 1 : -1) / n, grenz: 3 },
  { id: "alt2/n", tex: "1 + \\frac{(-1)^n \\cdot 2}{n}", f: (n) => 1 + (n % 2 === 0 ? 2 : -2) / n, grenz: 1 },
  { id: "halb", tex: "\\frac{n+1}{2n}", f: (n) => (n + 1) / (2 * n), grenz: 0.5 },
  { id: "zweidrittel", tex: "\\frac{2n}{3n+1}", f: (n) => (2 * n) / (3 * n + 1), grenz: 2 / 3 },
  { id: "minus", tex: "\\frac{1}{n} - \\frac{3}{2}", f: (n) => 1 / n - 1.5, grenz: -1.5 },
  { id: "anderthalb", tex: "\\frac{3n+4}{2n}", f: (n) => (3 * n + 4) / (2 * n), grenz: 1.5 },
  { id: "althalb", tex: "\\frac{(-1)^n}{n} - \\frac{1}{2}", f: (n) => (n % 2 === 0 ? 1 : -1) / n - 0.5, grenz: -0.5 },
  { id: "alt", tex: "(-1)^n", f: (n) => (n % 2 === 0 ? 1 : -1), grenz: null },
  { id: "alt2", tex: "2 + (-1)^n", f: (n) => 2 + (n % 2 === 0 ? 1 : -1), grenz: null },
  { id: "n/10", tex: "\\frac{n}{10}", f: (n) => n / 10, grenz: null },
  { id: "n/2", tex: "\\frac{n+3}{2}", f: (n) => (n + 3) / 2, grenz: null },
];

// Grenzwerte zwischen den ganzen Zahlen sind in der Mehrheit, sonst reicht „nimm die nächste ganze Zahl“
const GANZ: Record<FolgenStufe, string[]> = {
  1: ["n1/n", "1/n", "2-1/n", "3+2/n", "2n/n"],
  2: ["n1/n", "1/n", "2-1/n", "3+2/n", "(n-1)/(n+1)", "5-10/n", "alt1/n", "alt2/n"],
  3: ["n1/n", "1/n", "2-1/n", "3+2/n", "(n-1)/(n+1)", "alt1/n", "alt2/n"],
};
// 2/3 fehlt in Stufe 2: Die Linie auf 0,67 färbt die Punkte anders, als der genaue Grenzwert es täte
const BRUCH: Record<FolgenStufe, string[]> = {
  1: ["halb", "zweidrittel", "minus", "anderthalb"],
  2: ["halb", "minus", "anderthalb", "althalb"],
  3: ["halb", "zweidrittel", "minus", "anderthalb", "althalb"],
};
const OHNE: string[] = ["alt", "alt2", "n/10", "n/2"];
/** Stufe 2: so schmal ist das Band (n0 hängt davon ab) */
const EPS_STUFE2 = [0.15, 0.07, 0.03, 0.015];
/** Stufe 3: Obergrenze für Folgen ohne Grenzwert (zufällig aus dieser Liste, verrät nichts) */
const EPS_OHNE = [0.05, 0.1, 0.2];
/** Die Linie gilt als richtig, wenn sie höchstens so weit vom Grenzwert entfernt liegt */
export const G_TOLERANZ = 0.005;

export interface FolgenRunde {
  stufe: FolgenStufe;
  folge: Folge;
  /** Stufe 1 und 2: fest vorgegebene Breite, sonst null (Kind wählt) */
  epsFest: number | null;
  /** höchstens so breit darf das Band sein */
  epsMax: number;
  /** Stufe 2: das gesuchte kleinste n (alle Glieder ab hier im Band), sonst null */
  loesungN: number | null;
}

export const eps20 = (f: Folge) => (f.grenz == null ? 0 : Math.abs(f.f(N0) - f.grenz));

function epsMaxFuer(f: Folge): number {
  const d = eps20(f);
  const wahl = [...EPS_WAHL].reverse().find((e) => e >= d + 0.01 - 1e-9);
  return wahl ?? 1;
}

export function folgenRunden(stufe: FolgenStufe, rnd: () => number = Math.random): FolgenRunde[] {
  const mischen = <T,>(xs: T[]) => [...xs].sort(() => rnd() - 0.5);
  const ids: string[] = stufe === 3
    ? mischen([...mischen(BRUCH[3]).slice(0, 2), ...mischen(GANZ[3]).slice(0, 1), ...mischen(OHNE).slice(0, 2)])
    : mischen([...mischen(BRUCH[stufe]).slice(0, 3), ...mischen(GANZ[stufe]).slice(0, 2)]);
  return ids.map((id) => {
    const folge = FOLGEN.find((x) => x.id === id) as Folge;
    if (stufe === 3) return { stufe, folge, epsFest: null, epsMax: folge.grenz == null ? EPS_OHNE[Math.floor(rnd() * EPS_OHNE.length)] : epsMaxFuer(folge), loesungN: null };
    if (stufe === 2) {
      // nur Breiten, bei denen n jenseits der sichtbaren Punkte liegt: abzählen geht nicht
      const passend = EPS_STUFE2.filter((e) => (befund(folge, folge.grenz as number, e).ab as number) > SICHT);
      const eps = passend[Math.floor(rnd() * passend.length)];
      const ab = befund(folge, folge.grenz as number, eps).ab;
      return { stufe, folge, epsFest: eps, epsMax: eps, loesungN: ab };
    }
    const epsMax = epsMaxFuer(folge);
    return { stufe, folge, epsFest: epsMax, epsMax, loesungN: null };
  });
}

/** Startlinie: zufällig über oder unter den letzten Gliedern, nie schon auf dem Grenzwert */
export function startLinie(f: Folge, rnd: () => number = Math.random): number {
  let summe = 0;
  for (let n = ANZAHL - 9; n <= ANZAHL; n++) summe += f.f(n);
  const vz = rnd() < 0.5 ? -1 : 1;
  let start = Math.round((summe / 10 + vz * (0.2 + 0.6 * rnd())) * 100) / 100;
  if (f.grenz != null && Math.abs(start - f.grenz) < 0.1) start = Math.round((start + vz * 0.3) * 100) / 100;
  return start;
}

export interface FolgenBefund {
  /** kleinstes n, ab dem alle Glieder (bis WEIT) im Band liegen; null = es liegt weiter hinten noch eines draußen */
  ab: number | null;
  /** größtes n bis WEIT, das draußen liegt (0 = alle drin) */
  letztDraussen: number;
  /** Glieder von 1 bis ANZAHL im Band */
  drin: boolean[];
}

export function befund(f: Folge, g: number, eps: number): FolgenBefund {
  const tol = 1e-9;
  const aus = (n: number) => Math.abs(f.f(n) - g) > eps + tol;
  let letzt = 0;
  for (let n = 1; n <= WEIT; n++) if (aus(n)) letzt = n;
  const drin = Array.from({ length: ANZAHL }, (_, i) => !aus(i + 1));
  return { ab: letzt >= WEIT - 10 ? null : letzt + 1, letztDraussen: letzt, drin };
}

export interface FolgenUrteil { ok: boolean; grund?: "breit" | "draussen" | "grenzwert" | "keinband"; n?: number }

const grenzOk = (r: FolgenRunde, g: number) => r.folge.grenz != null && Math.abs(g - r.folge.grenz) <= G_TOLERANZ;

/** Ist das Band eine gültige Abgabe (Stufe 1 und 3)? Die Linie muss auf dem Grenzwert liegen. */
export function pruefeBand(r: FolgenRunde, g: number, eps: number): FolgenUrteil {
  if (eps > r.epsMax + 1e-9) return { ok: false, grund: "breit" };
  const b = befund(r.folge, g, eps);
  if (b.letztDraussen >= N0) {
    // das erste Glied ab N0 nennen, das draußen liegt: das sieht man im Bild (das letzte läge oft weit rechts außerhalb)
    let n = N0;
    while (n < b.letztDraussen && Math.abs(r.folge.f(n) - g) <= eps + 1e-9) n++;
    return { ok: false, grund: "draussen", n };
  }
  if (!grenzOk(r, g)) return { ok: false, grund: "grenzwert" };
  return { ok: true };
}

const z = (x: number, st = 3) => String(Math.round(x * 10 ** st) / 10 ** st).replace(".", ",").replace("-", "−");

/** Stufe 2: Linie auf dem Grenzwert und das kleinste n gefunden? Rückmeldung ohne die Lösung zu nennen. */
export function pruefeN(r: FolgenRunde, g: number, nKind: number | null): { ok: boolean; text: string; gewertet?: boolean } {
  const eps = r.epsFest ?? r.epsMax;
  if (nKind == null || !Number.isInteger(nKind) || nKind < 1) return { ok: false, text: "Gib eine ganze Zahl n ein, ab der alle Glieder im Netz liegen.", gewertet: false };
  if (!grenzOk(r, g)) return { ok: false, text: "Dein g stimmt noch nicht. Wohin laufen die Punkte? Erst dann zählt dein n.", gewertet: false };
  const ab = r.loesungN as number;
  if (nKind === ab) return { ok: true, text: `Richtig! Ab n = ${ab} liegen alle Glieder im Netz ${bandText(g, eps)}.` };
  if (nKind > ab) return { ok: false, text: `Ab n = ${nKind} liegen alle Glieder im Netz, das stimmt. Aber es geht früher. Du suchst das kleinste n.` };
  let m = nKind;
  while (m < ab && Math.abs(r.folge.f(m) - (r.folge.grenz as number)) <= eps + 1e-9) m++;
  return { ok: false, text: `Bei n = ${m} ist $a_{${m}}$ = ${z(r.folge.f(m))}. Das liegt noch außerhalb des Netzes ${bandText(g, eps)}. Rechne: Wann ist der Abstand zum Grenzwert höchstens ${z(eps)}? (Ein Abstand genau ${z(eps)} gilt noch als gefangen.)` };
}

/** Hinweis nach einer Abgabe, die nicht passt (Denkanstoß, ohne g zu verraten) */
export function folgenHinweis(r: FolgenRunde, g: number, eps: number, u: FolgenUrteil): string {
  if (u.grund === "breit") return `Das Netz ist mit ±${z(eps)} zu breit. Erlaubt sind höchstens ±${z(r.epsMax)}. Wähle ein schmaleres Netz.`;
  if (u.grund === "grenzwert") return `Alle Glieder ab n = ${N0} liegen im Netz. Die Folge läuft aber auf eine andere Höhe zu. Wohin läuft der Term für sehr große n?`;
  if (u.grund === "draussen") {
    const n = u.n ?? N0;
    if (n > ANZAHL) return `Weiter rechts, jenseits von n = ${ANZAHL}, liegt noch ein Glied außerhalb des Netzes. Die Folge läuft dort noch aus dem Netz hinaus.`;
    const w = r.folge.f(n);
    const wo = w > g + eps ? "über" : "unter";
    return `Das Glied $a_{${n}}$ = ${z(w)} liegt ${wo} dem Netz von ${z(g - eps)} bis ${z(g + eps)}. Alle Glieder ab n = ${N0} müssen im Netz liegen.`;
  }
  return "Das passt nicht.";
}

/** Rückmeldung zu „Kein Band passt“ */
export function keinBandUrteil(r: FolgenRunde): { ok: boolean; text: string } {
  if (r.folge.grenz == null) {
    const id = r.folge.id;
    const text = id === "n/10" || id === "n/2"
      ? "Richtig. Die Glieder werden immer größer. Kein Netz, egal wie breit, fängt alle ein."
      : "Richtig. Die Glieder springen immer wieder hin und her. Ein schmales Netz fängt nie alle ein.";
    return { ok: true, text };
  }
  return { ok: false, text: "Doch, hier passt ein Netz. Überlege, wohin der Term für sehr große n läuft." };
}

export function bandText(g: number, eps: number): string { return `von ${z(g - eps)} bis ${z(g + eps)}`; }
export const zahlText = z;
