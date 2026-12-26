// „Mal-Tausend“ (Kl. 10, Kap. 3 Exponentielle Zusammenhänge): Zugspiel. Start bei 1. Abwechselnd multipliziert jede Seite die
// Zahl mit einem Faktor aus der erlaubten Menge (z. B. 2 bis 9). Wer zuerst mindestens das Ziel (1000) erreicht, gewinnt.
// Gewinnstrategie durch Rückwärtsdenken: Ab 112 gewinnt, wer dran ist (112 · 9 ≥ 1000). Wer 56 bis 111 hinterlässt, gewinnt
// (jede Antwort landet in 112 bis 999). Davor 4 bis 6, und so weiter. Nach dem Spiel fragt das Brett nach diesen Grenzen.
import { anderer, type SpielDef, type Sitz } from "@schule/kern/src/spiele/types";

export interface MalZug { mal: number }

export interface MalSchritt { sitz: Sitz; von: number; mal: number; nach: number }

export interface MalStand {
  variante: string;
  start: number;
  ziel: number;
  faktoren: number[];
  zahl: number;
  amZug: Sitz;
  verlauf: MalSchritt[];
  sieger: Sitz | null;
  /** Best of 3: gewonnene Runden je Sitz, laufende Runde (ab 0), wer diese Runde begonnen hat */
  siege: [number, number];
  runde: number;
  beginnt: Sitz;
  /** die eben beendete Runde (für die Landung im Brett) */
  letzte: { sieger: Sitz; zahl: number; verlauf: MalSchritt[] } | null;
}

/** So viele Runden muss man gewinnen */
export const MAL_SIEGE = 2;

interface Regel { start: number; ziel: number; faktoren: number[]; titel: string; kurz: string }

export const MAL_VARIANTEN: Record<string, Regel> = {
  tausend: { start: 1, ziel: 1000, faktoren: [2, 3, 4, 5, 6, 7, 8, 9], titel: "Mal-Tausend", kurz: "Start bei 1, Faktoren 2 bis 9." },
  hundert: { start: 1, ziel: 150, faktoren: [2, 3, 4, 5, 6, 7, 8, 9], titel: "Mal-Hundertfünfzig", kurz: "Start bei 1, Faktoren 2 bis 9. Eine kurze Runde bis 150." },
  kleine: { start: 1, ziel: 500, faktoren: [2, 3, 4, 5], titel: "Mal-Fünfhundert", kurz: "Nur die Faktoren 2 bis 5, mit anderen sicheren Zahlen." },
};

const cache = new Map<string, boolean[]>();

/** `verliert[n]` = wer bei der Zahl n dran ist, verliert bei bestem Spiel des Gegners (n < ziel) */
export function verlierZahlen(ziel: number, faktoren: number[]): boolean[] {
  const key = ziel + ":" + faktoren.join(",");
  const hit = cache.get(key);
  if (hit) return hit;
  const verliert: boolean[] = new Array(ziel).fill(false);
  for (let n = ziel - 1; n >= 1; n--) {
    // n gewinnt, wenn ein Faktor das Ziel erreicht oder beim Gegner eine Verlustzahl hinterlässt
    const gewinnt = faktoren.some((f) => n * f >= ziel || verliert[n * f]);
    verliert[n] = !gewinnt;
  }
  cache.set(key, verliert);
  return verliert;
}

/** Ab dieser Zahl gewinnt, wer dran ist, sofort (mit dem größten Faktor) */
export const sofortGrenze = (ziel: number, faktoren: number[]) => Math.ceil(ziel / Math.max(...faktoren));
/** Kleinste Zahl, nach der der Gegner mit jedem Faktor direkt im Gewinnbereich landet */
export const sichereUntergrenze = (ziel: number, faktoren: number[]) => Math.ceil(sofortGrenze(ziel, faktoren) / Math.min(...faktoren));

export const zugRechnung = (z: MalSchritt) => `${z.von} · ${z.mal} = ${z.nach}`;

export const maltausend: SpielDef<MalStand, MalZug> = {
  id: "mal-tausend",
  titel: "Mal-Tausend",
  tippNachNiederlage: "Rechne rückwärts. Von welcher Zahl aus gewinnt man mit dem größten Faktor sofort? Und welche Zahl willst du dem Gegner hinterlassen? Probiere auch einmal, wer anfangen soll.",
  varianten: Object.entries(MAL_VARIANTEN).map(([id, v]) => ({ id, titel: v.titel, kurz: v.kurz, ziel: `Wer zuerst mindestens ${v.ziel} erreicht, gewinnt die Runde. Gewonnen hat, wer zwei Runden holt. Wer anfängt, wechselt jede Runde.`, anleitung: "Tippe einen Faktor an, mit dem du die Zahl multiplizierst. Jeder Faktor stapelt einen Block unter die Rakete. Verdoppeln hebt sie immer gleich hoch. In jeder neuen Runde fängt die andere Seite an." })),
  start(variante, _rnd, beginnt) {
    const id = MAL_VARIANTEN[variante] ? variante : "tausend";
    const v = MAL_VARIANTEN[id];
    return { variante: id, start: v.start, ziel: v.ziel, faktoren: v.faktoren, zahl: v.start, amZug: beginnt, verlauf: [], sieger: null, siege: [0, 0], runde: 0, beginnt, letzte: null };
  },
  zug(stand, sitz, zug) {
    if (stand.sieger !== null) return "Das Spiel ist schon vorbei.";
    if (stand.amZug !== sitz) return "Du bist gerade nicht dran.";
    const mal = typeof zug?.mal === "number" ? zug.mal : NaN;
    if (!Number.isInteger(mal)) return "Wähle, womit du multiplizierst.";
    if (!stand.faktoren.includes(mal)) return `Du willst mit ${mal} multiplizieren. Erlaubt sind ${liste(stand.faktoren)}.`;
    const nach = stand.zahl * mal;
    const verlauf = [...stand.verlauf, { sitz, von: stand.zahl, mal, nach }];
    if (nach < stand.ziel) return { ...stand, zahl: nach, amZug: anderer(sitz), verlauf };
    const siege: [number, number] = [stand.siege[0], stand.siege[1]];
    siege[sitz] += 1;
    if (siege[sitz] >= MAL_SIEGE) return { ...stand, zahl: nach, amZug: anderer(sitz), verlauf, siege, sieger: sitz };
    // nächste Runde: wieder ab dem Start, diesmal fängt die andere Seite an
    const beginnt = anderer(stand.beginnt);
    return { ...stand, zahl: stand.start, amZug: beginnt, beginnt, verlauf: [], siege, runde: stand.runde + 1, letzte: { sieger: sitz, zahl: nach, verlauf } };
  },
  amZug: (stand) => (stand.sieger === null ? stand.amZug : null),
  sieger: (stand) => stand.sieger,
  sicht: (stand) => stand,
  appZug(stand, _sitz, stufe, rnd) {
    const zufall = () => ({ mal: stand.faktoren[Math.floor(rnd() * stand.faktoren.length)] });
    // das Ziel direkt erreichen sieht jede Stufe
    const sofort = [...stand.faktoren].reverse().find((f) => stand.zahl * f >= stand.ziel);
    if (sofort !== undefined) return { mal: sofort };
    const verliert = verlierZahlen(stand.ziel, stand.faktoren);
    const klug = stand.faktoren.find((f) => verliert[stand.zahl * f]);
    if (stufe === 1 || klug === undefined) return zufall();
    if (stufe === 2 && rnd() < 0.5) return zufall();
    return { mal: klug };
  },
};

const liste = (xs: number[]) => (xs.length === 1 ? String(xs[0]) : xs.slice(0, -1).join(", ") + " oder " + xs[xs.length - 1]);
