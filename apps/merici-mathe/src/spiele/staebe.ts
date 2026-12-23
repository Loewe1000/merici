// „Stäbe-Baukasten“ (Kl. 7, Kap. 4 Kongruente Figuren): Aus einem Kasten mit Stäben werden Zielkarten gebaut („Dreieck mit
// stumpfem Winkel“, „bleibt offen“, „liegt flach“ …). Drei Stäbe schließen sich nur, wenn die beiden kürzeren zusammen
// länger sind als der längste (Dreiecksungleichung). Gleiche Längen ergeben kongruente Dreiecke (sss).
// Rein rechnerisch, Oberfläche: ui/Staebe.tsx. Test: staebe.test.ts.
import type { GegnerStufe } from "@schule/kern/src/spiele/types";

export type Urteil = "ja" | "flach" | "nein";

/** Seiten der Größe nach: p ≤ q ≤ r */
export const sortiert = (a: number, b: number, c: number): [number, number, number] => {
  const s = [a, b, c].sort((x, y) => x - y);
  return [s[0], s[1], s[2]];
};

export const schluessel = (a: number, b: number, c: number) => sortiert(a, b, c).join("-");

/** ja = schließt zu einem Dreieck, flach = die beiden kurzen Stäbe liegen genau auf dem langen, nein = Lücke */
export function urteil(a: number, b: number, c: number): Urteil {
  const [p, q, r] = sortiert(a, b, c);
  if (p + q > r) return "ja";
  return p + q === r ? "flach" : "nein";
}

/** Name eines Dreiecks für das Sammelalbum */
export function dreiecksArt(a: number, b: number, c: number): "gleichseitig" | "gleichschenklig" | "rechtwinklig" | "stumpfwinklig" | "spitzwinklig" {
  const [p, q, r] = sortiert(a, b, c);
  if (p === r) return "gleichseitig";
  if (p === q || q === r) return "gleichschenklig";
  const d = p * p + q * q - r * r;
  return d === 0 ? "rechtwinklig" : d < 0 ? "stumpfwinklig" : "spitzwinklig";
}

/** Punkte für eine richtige, neue Vorhersage: knappe Fälle zählen doppelt, ab der dritten in Folge noch einmal doppelt */
export function punkteFuer(a: number, b: number, c: number, reihe: number): number {
  const [p, q, r] = sortiert(a, b, c);
  return (Math.abs(p + q - r) <= 1 ? 20 : 10) * (reihe >= 3 ? 2 : 1);
}

export interface StaebeRunde {
  /** Längen in cm, Index = Stab */
  staebe: number[];
  /** alle verschiedenen Dreiecke (sortierte Seiten), die sich bauen lassen */
  album: [number, number, number][];
  /** Zielkarten: was gebaut werden soll, gemischte Aufgaben */
  karten: Karte[];
}

export type KartenArt = "seite" | "umfangAb" | "umfangBis" | "laengste" | "gleichschenklig" | "stumpf" | "spitz" | "offen" | "flach";
export interface Karte { art: KartenArt; n: number; titel: string; text: string }

/** Erfüllen drei Stäbe (nach dem Zusammenklappen) die Karte? */
export function passt(k: Karte, seiten: readonly [number, number, number]): boolean {
  const [p, q, r] = sortiert(...seiten);
  const u = urteil(p, q, r);
  if (k.art === "offen") return u === "nein";
  if (k.art === "flach") return u === "flach";
  if (u !== "ja") return false;
  const d = p * p + q * q - r * r;
  switch (k.art) {
    case "seite": return p === k.n || q === k.n || r === k.n;
    case "laengste": return r === k.n;
    case "umfangAb": return p + q + r >= k.n;
    case "umfangBis": return p + q + r <= k.n;
    case "gleichschenklig": return p === q || q === r;
    case "stumpf": return d < 0;
    case "spitz": return d > 0;
  }
}

function karte(art: KartenArt, n = 0): Karte {
  const TEXT: Record<KartenArt, [string, string]> = {
    seite: [`${n} cm`, `Dreieck mit einer ${n}-cm-Seite`],
    laengste: [`Längste: ${n} cm`, `Dreieck, längste Seite ${n} cm`],
    umfangAb: [`Umfang ab ${n}`, `Dreieck, Umfang mindestens ${n} cm`],
    umfangBis: [`Umfang bis ${n}`, `Dreieck, Umfang höchstens ${n} cm`],
    gleichschenklig: ["Zwei gleich", "gleichschenkliges Dreieck"],
    stumpf: ["Stumpf", "Dreieck mit stumpfem Winkel"],
    spitz: ["Spitz", "Dreieck mit drei spitzen Winkeln"],
    offen: ["Bleibt offen", "drei Stäbe, die sich nicht schließen"],
    flach: ["Liegt flach", "drei Stäbe, die genau flach liegen"],
  };
  return { art, n, titel: TEXT[art][0], text: TEXT[art][1] };
}

/** Karten einer Runde: jede ist baubar, aber von höchstens 60 % aller Dreiergruppen erfüllt (sonst wäre sie geschenkt) */
function zieheKarten(stufe: GegnerStufe, alle: [number, number, number][], rnd: () => number): Karte[] | null {
  const gut = alle.filter((s) => urteil(...s) === "ja");
  const misch = <T,>(xs: T[]) => xs.map((x) => [rnd(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const eine = (kand: Karte[]) => misch(kand).find((k) => { const n = alle.filter((s) => passt(k, s)).length; return n >= 1 && n <= alle.length * 0.6; });
  const seiten = [...new Set(gut.flat())];
  const umfaenge = gut.map((s) => s[0] + s[1] + s[2]).sort((a, b) => a - b);
  const gruppe: Karte[][] = [
    seiten.map((n) => karte("seite", n)),
    [karte("umfangAb", umfaenge[Math.max(0, umfaenge.length - 2)])],
    [karte("umfangBis", umfaenge[Math.min(1, umfaenge.length - 1)])],
    [karte("stumpf"), karte("spitz")],
    [karte("offen")],
    ...(stufe >= 2 ? [[karte("gleichschenklig")], [karte("flach")]] : []),
    ...(stufe === 3 ? [[...new Set(gut.map((s) => s[2]))].map((n) => karte("laengste", n))] : []),
  ];
  // Stufe 2 und 3 immer mit „flach“, alle Stufen mit „offen“; der Rest zufällig
  const fest = gruppe.filter((g) => g[0].art === "offen" || g[0].art === "flach");
  const rest = misch(gruppe.filter((g) => !fest.includes(g))).slice(0, STAEBE_SPEZ[stufe].karten - fest.length);
  const k = [...rest, ...fest].map(eine);
  return k.every(Boolean) ? misch(k as Karte[]) : null;
}

export interface StaebeSpez { staebe: number; von: number; bis: number; gleiche: number; dreiecke: [number, number]; fehler: number; flach: boolean; karten: number }

export const STAEBE_SPEZ: Record<GegnerStufe, StaebeSpez> = {
  1: { staebe: 5, von: 2, bis: 9, gleiche: 0, dreiecke: [4, 6], fehler: 2, flach: false, karten: 4 },
  2: { staebe: 6, von: 2, bis: 12, gleiche: 1, dreiecke: [6, 9], fehler: 3, flach: true, karten: 5 },
  3: { staebe: 7, von: 3, bis: 15, gleiche: 2, dreiecke: [8, 10], fehler: 3, flach: true, karten: 6 },
};

/** Alle Dreiergruppen von Stäben (Indizes), nach Längen zusammengefasst */
export function gruppen(staebe: number[]): Map<string, { seiten: [number, number, number]; urteil: Urteil }> {
  const m = new Map<string, { seiten: [number, number, number]; urteil: Urteil }>();
  for (let i = 0; i < staebe.length; i++) for (let j = i + 1; j < staebe.length; j++) for (let k = j + 1; k < staebe.length; k++) {
    const seiten = sortiert(staebe[i], staebe[j], staebe[k]);
    m.set(seiten.join("-"), { seiten, urteil: urteil(...seiten) });
  }
  return m;
}

export function erzeugeRunde(stufe: GegnerStufe, rnd: () => number): StaebeRunde {
  const spez = STAEBE_SPEZ[stufe];
  for (let versuch = 0; versuch < 5000; versuch++) {
    const laengen: number[] = [];
    const frei = Array.from({ length: spez.bis - spez.von + 1 }, (_, i) => spez.von + i);
    const einzeln = spez.staebe - spez.gleiche;
    while (laengen.length < einzeln) {
      const l = frei.splice(Math.floor(rnd() * frei.length), 1)[0];
      laengen.push(l);
    }
    const dopp = new Set<number>();
    while (dopp.size < Math.min(spez.gleiche, einzeln)) dopp.add(Math.floor(rnd() * einzeln));
    for (const i of dopp) laengen.push(laengen[i]);
    const staebe = laengen.map((x) => x).sort(() => rnd() - 0.5);
    const gr = [...gruppen(staebe).values()];
    const gut = gr.filter((x) => x.urteil === "ja");
    const nein = gr.filter((x) => x.urteil !== "ja");
    const hatFlach = nein.some((x) => x.urteil === "flach");
    if (gut.length < spez.dreiecke[0] || gut.length > spez.dreiecke[1]) continue;
    if (nein.length < spez.fehler + 1) continue;
    if (spez.flach && !hatFlach) continue;
    const karten = zieheKarten(stufe, gr.map((x) => x.seiten), rnd);
    if (!karten) continue;
    return { staebe, karten, album: gut.map((x) => x.seiten).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) };
  }
  throw new Error("Keine passende Stäbe-Runde gefunden");
}

/** Stab-Zeichnung: Eckpunkte eines Dreiecks mit der langen Seite r unten (Einheiten wie die Längen) */
export function dreieckEcken(a: number, b: number, c: number): { A: [number, number]; B: [number, number]; C: [number, number] } | null {
  const [p, q, r] = sortiert(a, b, c);
  if (p + q <= r) return null;
  const x = (q * q + r * r - p * p) / (2 * r);
  const h = Math.sqrt(Math.max(0, q * q - x * x));
  return { A: [0, 0], B: [r, 0], C: [x, h] };
}
