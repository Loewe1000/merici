// Konfidenz-Fänger (Q Kapitel 10, Konfidenzintervalle): Eine Umfrage soll einen unbekannten Anteil p mit einer bestimmten
// Genauigkeit schätzen. Das Kind wählt Konfidenzniveau und Stichprobenumfang n, lässt 50 Umfragen simulieren (die Intervalle
// p̂ ± z · √(p̂(1 − p̂)/n) erscheinen als Balken, rot = der wahre Anteil wird verfehlt) und gibt den Plan ab.
// Gewertet wird die Rechnung (Breite, Niveau, Kosten), nie das Ergebnis der Simulation: Der Zufall ist nur die Anschauung.
import type { Rnd } from "./zufallslabor";

export type KStufe = 1 | 2 | 3;

export const NIVEAUS = [90, 95, 99] as const;
export type Niveau = (typeof NIVEAUS)[number];
export const Z: Record<Niveau, number> = { 90: 1.645, 95: 1.96, 99: 2.576 };
/** Stichprobenumfang: jede ganze Zahl in diesem Bereich lässt sich bestellen */
export const N_MIN = 50;
export const N_MAX = 5000;
export const N_START = 100;
export const KONF_RUNDEN = 4;
export const KONF_FEHLER = 2;
export const KONF_LAUF = 50;

export interface KRunde {
  stufe: KStufe;
  geschichte: string;
  /** wahrer Anteil (nur die App kennt ihn genau) */
  pWahr: number;
  /** Anteil, mit dem geplant wird: 0,5 (ungünstigster Fall) oder der grob bekannte Wert (Stufe 3) */
  pPlan: number;
  /** verlangtes Mindestniveau in Prozent */
  niveauMin: Niveau;
  /** Niveau fest vorgegeben (Stufe 1) */
  niveauFest: Niveau | null;
  /** größte erlaubte halbe Breite (Anteil, 0,05 = ± 5 Prozentpunkte) */
  ziel: number;
  /** kleinster Stichprobenumfang, der genügt */
  nMin: number;
}

export const halbeBreite = (niveau: Niveau, n: number, p: number) => Z[niveau] * Math.sqrt((p * (1 - p)) / n);

/** kleinstes n, bei dem mit dem kleinsten erlaubten Niveau die halbe Breite höchstens `ziel` ist */
export function kleinstesN(pPlan: number, niveauMin: Niveau, ziel: number, fest: Niveau | null): number | null {
  const nv = fest ?? niveauMin;
  if (nv < niveauMin) return null;
  const n = Math.max(N_MIN, Math.ceil((Z[nv] / ziel) ** 2 * pPlan * (1 - pPlan) - 1e-9));
  return n <= N_MAX ? n : null;
}

/** Bis hierhin gilt ein Plan als richtig: 1 % Spielraum für gerundete z-Werte (2,58 statt 2,576) */
export const grenzeN = (nMin: number) => Math.ceil(nMin * 1.01);

const prozent = (x: number) => String(Math.round(x * 1000) / 10).replace(".", ",") + " %";

const waehle = <T,>(rnd: Rnd, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];

export function konfRunde(stufe: KStufe, rnd: Rnd): KRunde {
  for (let v = 0; v < 200; v++) {
    const ziel = waehle(rnd, stufe === 3 ? [0.02, 0.025, 0.03, 0.035, 0.04] : [0.03, 0.035, 0.04, 0.045, 0.05, 0.06, 0.07, 0.08]);
    const pWahr = stufe === 3 ? waehle(rnd, [0.1, 0.2, 0.3, 0.7]) : waehle(rnd, [0.35, 0.4, 0.45, 0.5, 0.55, 0.6]);
    const pPlan = stufe === 3 ? pWahr : 0.5;
    const niveauMin: Niveau = stufe === 1 ? 95 : stufe === 2 ? waehle(rnd, [90, 95] as const) : 99;
    const fest: Niveau | null = stufe === 1 ? 95 : null;
    const nMin = kleinstesN(pPlan, niveauMin, ziel, fest);
    if (nMin == null) continue;
    const ort = stufe === 1 ? "Der Schülerrat will wissen, wie viele Schülerinnen und Schüler die neue Mensa gut finden." : stufe === 2 ? "Eine Gemeinde fragt, wie viele Einwohner für ein neues Schwimmbad sind." : "Ein Hersteller will den Anteil der Kunden schätzen, die ein neues Produkt kaufen würden.";
    const plan = stufe === 3 ? `Früher lag der Anteil bei etwa ${prozent(pWahr)}.` : "Der Anteil ist unbekannt, plane mit p = 0,5.";
    const niv = stufe === 1 ? "Niveau: 95 %." : `Mindestens ${niveauMin} % Sicherheit.`;
    return {
      stufe, pWahr, pPlan, niveauMin, niveauFest: fest, ziel, nMin,
      geschichte: `${ort} ${plan} Höchstens ± ${String(Math.round(ziel * 1000) / 10).replace(".", ",")} Prozentpunkte Abweichung. ${niv} Jede befragte Person kostet Geld: Wähle die kleinste Stichprobe, die genügt.`,
    };
  }
  throw new Error("konfidenz: keine Runde");
}

export type KPruefung = { art: "ok" } | { art: "niveau" | "breit" | "billiger" };

export function pruefeKonf(r: KRunde, niveau: Niveau, n: number): KPruefung {
  if (niveau < r.niveauMin) return { art: "niveau" };
  if (halbeBreite(niveau, n, r.pPlan) > r.ziel + 1e-12) return { art: "breit" };
  if (n > grenzeN(r.nMin)) return { art: "billiger" };
  return { art: "ok" };
}

export function konfHinweis(r: KRunde, p: KPruefung["art"], niveau: Niveau, n: number): string {
  switch (p) {
    case "niveau": return `Mit ${niveau} % Sicherheit verfehlt im Schnitt etwa jedes ${Math.round(100 / (100 - niveau))}. Intervall den wahren Anteil. Verlangt sind mindestens ${r.niveauMin} %.`;
    case "breit": return `Bei n = ${n} und ${niveau} % reicht das Intervall weiter als ${String(Math.round(r.ziel * 1000) / 10).replace(".", ",")} Prozentpunkte. Der Abstand wächst mit z und sinkt mit der Wurzel aus n.`;
    case "billiger": return `Das Ziel erreichst du, aber es geht billiger. Prüfe, ob du n oder das Niveau senken kannst. Rechne n aus der verlangten Genauigkeit aus.`;
    default: return "";
  }
}

export interface Umfrage { phat: number; lo: number; hi: number; faengt: boolean }

/** Ein Durchlauf: k Umfragen mit n Personen, Intervall zum gewählten Niveau */
export function simuliereUmfragen(pWahr: number, n: number, niveau: Niveau, k: number, rnd: Rnd): Umfrage[] {
  return Array.from({ length: k }, () => {
    let treffer = 0;
    for (let i = 0; i < n; i++) if (rnd() < pWahr) treffer++;
    const phat = treffer / n;
    const h = Z[niveau] * Math.sqrt((phat * (1 - phat)) / n);
    return { phat, lo: phat - h, hi: phat + h, faengt: phat - h <= pWahr && pWahr <= phat + h };
  });
}

export const nText = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
export const pz = prozent;
