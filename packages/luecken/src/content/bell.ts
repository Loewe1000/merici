// Glockenkurve (Normalverteilung) als Koordinatensystem-Knoten: Dichtekurve, Flächen zwischen Grenzen (auch einseitig),
// μ/σ-Markierungen, σ-Bänder. Baut nur ein `coord` aus den vorhandenen Möglichkeiten (graphs, areas, vlines, xTicks) –
// es gibt keinen eigenen Zeichner. Die Kurve ist auf Höhe 1 am Scheitel skaliert (die y-Achse fehlt: Dichtewerte sind nie gefragt).
import type { Content, DrawColor } from "@app/src/content/types";

type Coord = Extract<Content, { t: "coord" }>;

export interface BellSpec {
  /** Erwartungswert und Standardabweichung (bei unbekanntem μ nur schematisch: z. B. mu 0, sigma 1 und ticks mit eigenen Texten) */
  mu: number;
  sigma: number;
  /** Fenster μ ± span·σ (Standard 4) */
  span?: number;
  /**
   * Flächen unter der Kurve: from/to fehlt = bis zum Fensterrand (einseitig). color Standard "accent" (grün, schraffiert);
   * plain = nur getönt; label steht in der Fläche.
   */
  areas?: { from?: number; to?: number; color?: DrawColor; plain?: boolean; label?: string }[];
  /** σ-Bänder μ ± k·σ (z. B. [1, 2, 3]): ineinander gelegte getönte Flächen (äußerstes grau, innen grün und dunkler), mit Randlinien bis zur Kurve */
  bands?: number[];
  /**
   * Beschriftung der x-Achse: "values" = Zahlen μ + k·σ (k = −3 … 3, Standard), "sigma" = μ − 2σ … μ + 2σ als Text (±3σ ohne Text: auf dem Handy zu eng),
   * "none" = keine, oder eigene Stellen (Zahl = Zahl als Text, sonst at + label)
   */
  ticks?: "values" | "sigma" | "none" | (number | { at: number; label: string })[];
  /** senkrechte Linien von der Achse bis zur Kurve (Grenzen); label steht neben der Linie */
  marks?: (number | { x: number; label?: string; solid?: boolean })[];
  /** gestrichelte Symmetrieachse bei μ */
  axis?: boolean;
  /** Name an der Kurve (z. B. "X") */
  curveLabel?: string;
  /** Name der x-Achse (Standard "X", besser die Einheit der Größe, z. B. "ml") */
  xLabel?: string;
}

/** Zahl als Rechenvorschrift-Teil: ohne Exponentenschreibweise (die Vorschrift liest „1e-7“ als 1·e − 7) */
const lit = (value: number) => (Number.isFinite(value) ? `(${Number(value.toFixed(9))})` : "(0)");

/** Dichtekurve auf Höhe 1 am Scheitel skaliert, als Vorschrift in x */
export const bellFn = (mu: number, sigma: number) => `exp(-0.5*((x-${lit(mu)})/${lit(sigma)})^2)`;
/** Höhe der skalierten Kurve an der Stelle x */
export const bellAt = (mu: number, sigma: number, x: number) => Math.exp(-0.5 * ((x - mu) / sigma) ** 2);

/** Zahl für die Achse: höchstens 4 Nachkommastellen, deutsches Komma */
const text = (value: number) => String(Number(value.toFixed(4))).replace("-", "−").replace(".", ",");

export function bellCoord(spec: BellSpec): Coord {
  const { mu, sigma } = spec;
  const span = spec.span ?? 4;
  const xMin = Number((mu - span * sigma).toPrecision(12));
  const xMax = Number((mu + span * sigma).toPrecision(12));
  const yMax = 1.08;
  const fn = bellFn(mu, sigma);
  // schmale Leerzeichen: die Marken stehen auf dem Handy nur rund 40 px auseinander
  const sigmaLabels: Record<number, string> = { [-2]: "μ\u2009−\u20092σ", [-1]: "μ\u2009−\u2009σ", 0: "μ", 1: "μ\u2009+\u2009σ", 2: "μ\u2009+\u20092σ" };

  let xTicks: Coord["xTicks"];
  const ticks = spec.ticks ?? "values";
  if (ticks === "none") xTicks = [];
  else if (ticks === "values" || ticks === "sigma") {
    const ks = [-3, -2, -1, 0, 1, 2, 3];
    xTicks = ks.filter((k) => Math.abs(k) <= span && (ticks === "values" || Math.abs(k) <= 2)).map((k) => ({ at: Number((mu + k * sigma).toPrecision(12)), label: ticks === "values" ? text(mu + k * sigma) : sigmaLabels[k] }));
  } else xTicks = ticks.map((tick) => (typeof tick === "number" ? { at: tick, label: text(tick) } : tick));

  const areas: NonNullable<Coord["areas"]> = [];
  // Bänder von außen nach innen: innen liegen mehrere Tönungen übereinander
  // äußerstes Band grau, die inneren grün darüber: so unterscheiden sich die Stufen auch im Dunkelmodus (nicht nur in der Helligkeit)
  const bandList = [...(spec.bands ?? [])].sort((a, b) => b - a);
  // (grüne Bänder doppelt gelegt: deutlichere Stufen als einfache 20-%-Tönungen)
  bandList.forEach((k, i) => {
    const band = { fn, from: mu - k * sigma, to: mu + k * sigma, plain: true };
    if (i === 0 && bandList.length > 1) areas.push({ ...band, color: "muted" });
    else areas.push({ ...band, color: "accent" }, { ...band, color: "accent" });
  });
  for (const area of spec.areas ?? []) areas.push({ fn, from: area.from ?? xMin, to: area.to ?? xMax, ...(area.color ? { color: area.color } : { color: "accent" as DrawColor }), ...(area.plain ? { plain: true } : {}), ...(area.label ? { label: area.label } : {}) });

  const vlines: NonNullable<Coord["vlines"]> = [];
  for (const k of spec.bands ?? []) for (const x of [mu - k * sigma, mu + k * sigma]) vlines.push({ x, top: bellAt(mu, sigma, x), solid: true, color: "accent" });
  for (const mark of spec.marks ?? []) {
    const m = typeof mark === "number" ? { x: mark } : mark;
    vlines.push({ x: m.x, top: bellAt(mu, sigma, m.x), solid: m.solid ?? false, ...(m.label ? { label: m.label } : {}) });
  }
  if (spec.axis) vlines.push({ x: mu, top: 1, color: "muted" });

  return {
    t: "coord",
    xMin, xMax, yMin: 0, yMax,
    xStep: (xMax - xMin) / 20, yStep: yMax / 8,
    xLabel: spec.xLabel ?? "X",
    grid: false, yAxis: false,
    ...(xTicks ? { xTicks } : {}),
    graphs: [{ fn, ...(spec.curveLabel ? { label: spec.curveLabel } : {}) }],
    ...(areas.length ? { areas } : {}),
    ...(vlines.length ? { vlines } : {}),
  };
}
