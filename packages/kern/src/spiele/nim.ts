// Nim auf dem Zahlenstrahl (Kl. 7, Rationale Zahlen): Eine Figur steht links von der Null. Wer dran ist, zieht sie um
// eine der erlaubten Schrittweiten weiter, indem er die Zielstelle auf dem Zahlenstrahl antippt. Wer genau das Ziel
// erreicht, gewinnt. Gelernt wird: Zahlen links der Null finden, positive Schritte addieren (−15 + 3 = −12), in der
// Variante „rueck“ negative Zahlen addieren (2 + (−3) = −1) und eine Gewinnstrategie entdecken (Gewinnfelder −12, −8, −4).
import { anderer, type SpielDef, type Sitz } from "./types";

export interface NimZug { nach: number }

export interface NimStand {
  variante: string;
  start: number;
  ziel: number;
  schritte: number[];
  pos: number;
  amZug: Sitz;
  verlauf: { sitz: Sitz; von: number; nach: number }[];
  sieger: Sitz | null;
}

const VARIANTEN: Record<string, { start: number; ziel: number; schritte: number[]; titel: string; kurz: string }> = {
  "minus15": { start: -15, ziel: 0, schritte: [1, 2, 3], titel: "Von −15 zur 0", kurz: "Ziehe 1, 2 oder 3 Schritte weiter." },
  "minus20": { start: -20, ziel: 0, schritte: [1, 2, 3], titel: "Von −20 zur 0", kurz: "Wie vorher, aber der Start ist weiter weg. Wer sollte anfangen?" },
  "ziel5": { start: -12, ziel: 5, schritte: [1, 2, 4], titel: "Von −12 zur 5", kurz: "Ziehe 1, 2 oder 4 Schritte weiter." },
  "rueck": { start: 9, ziel: -6, schritte: [1, 2, 3], titel: "Zurück unter die Null", kurz: "Addiere −1, −2 oder −3. Es geht nach links." },
};

/** Zugrichtung: 1 = nach rechts, −1 = nach links (dann werden negative Zahlen addiert) */
export const richtung = (stand: Pick<NimStand, "start" | "ziel">): 1 | -1 => (stand.ziel >= stand.start ? 1 : -1);

/** verlustFelder auf dem echten Zahlenstrahl, auch wenn es nach links geht */
export function felderVon(stand: Pick<NimStand, "start" | "ziel" | "schritte">): Set<number> {
  const d = richtung(stand);
  return new Set([...verlustFelder(stand.ziel * d, stand.start * d, stand.schritte)].map((v) => v * d + 0));
}

/** Gewinnfelder: von hier aus verliert, wer dran ist (der andere hat eben dorthin gezogen) */
export function verlustFelder(ziel: number, start: number, schritte: number[]): Set<number> {
  const verlust = new Set<number>([ziel]);
  for (let p = ziel - 1; p >= start; p--) {
    const kannGewinnen = schritte.some((s) => p + s <= ziel && verlust.has(p + s));
    if (!kannGewinnen) verlust.add(p);
  }
  return verlust;
}

export const nim: SpielDef<NimStand, NimZug> = {
  id: "nim-zahlenstrahl",
  titel: "Nim auf dem Zahlenstrahl",
  tippNachNiederlage: "Schau dir an, auf welchen Zahlen die App gern landet. Es kann auch wichtig sein, wer anfängt.",
  varianten: Object.entries(VARIANTEN).map(([id, v]) => ({ id, titel: v.titel, kurz: v.kurz, ziel: `Wer genau die ${fmt(v.ziel)} erreicht, gewinnt.`, anleitung: `Tippe die Stelle auf dem Zahlenstrahl an, zu der du ziehen willst. Du darfst nur nach ${v.ziel >= v.start ? "rechts" : "links"} ziehen.` })),
  start(variante, _rnd, beginnt) {
    const v = VARIANTEN[variante] ?? VARIANTEN.minus15;
    return { variante: VARIANTEN[variante] ? variante : "minus15", start: v.start, ziel: v.ziel, schritte: v.schritte, pos: v.start, amZug: beginnt, verlauf: [], sieger: null };
  },
  zug(stand, sitz, zug) {
    if (stand.sieger !== null) return "Das Spiel ist schon vorbei.";
    if (stand.amZug !== sitz) return "Du bist gerade nicht dran.";
    const nach = Number(zug?.nach);
    if (!Number.isInteger(nach)) return "Tippe eine Stelle auf dem Zahlenstrahl an.";
    const d = richtung(stand);
    const schritt = (nach - stand.pos) * d;
    if (schritt <= 0) return `Die Figur zieht nur nach ${d > 0 ? "rechts" : "links"}.`;
    if ((nach - stand.ziel) * d > 0) return `Über die ${fmt(stand.ziel)} hinaus geht es nicht.`;
    if (!stand.schritte.includes(schritt)) return `Das wären ${schritt} Schritte. Erlaubt sind ${liste(stand.schritte)}.`;
    const sieger = nach === stand.ziel ? sitz : null;
    return { ...stand, pos: nach, amZug: anderer(sitz), verlauf: [...stand.verlauf, { sitz, von: stand.pos, nach }], sieger };
  },
  amZug: (stand) => (stand.sieger === null ? stand.amZug : null),
  sieger: (stand) => stand.sieger,
  sicht: (stand) => stand,
  appZug(stand, _sitz, stufe, rnd) {
    const d = richtung(stand);
    const erlaubt = stand.schritte.filter((s) => (stand.pos + s * d - stand.ziel) * d <= 0);
    const zufall = () => ({ nach: stand.pos + d * erlaubt[Math.floor(rnd() * erlaubt.length)] });
    const verlust = felderVon(stand);
    const klug = erlaubt.find((s) => verlust.has(stand.pos + s * d));
    // Ziel direkt erreichbar: das sieht jede Stufe
    if (erlaubt.includes((stand.ziel - stand.pos) * d)) return { nach: stand.ziel };
    if (stufe === 1 || klug === undefined) return zufall();
    if (stufe === 2 && rnd() < 0.5) return zufall();
    return { nach: stand.pos + klug * d };
  },
};

function fmt(n: number) { return n < 0 ? "−" + Math.abs(n) : String(n); }
const liste = (xs: number[]) => (xs.length === 1 ? String(xs[0]) : xs.slice(0, -1).join(", ") + " oder " + xs[xs.length - 1]);

/** Rechnung eines Zugs: „−15 + 3 = −12“ */
export function zugRechnung(von: number, nach: number): string {
  const s = nach - von;
  return `${fmt(von)} + ${s < 0 ? `(${fmt(s)})` : s} = ${fmt(nach)}`;
}
export { fmt as zahlText };
