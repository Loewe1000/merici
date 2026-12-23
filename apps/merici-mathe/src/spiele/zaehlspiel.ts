// „Wer sagt 20?“ (Kl. 5, Kap. 2 Rechnen mit natürlichen Zahlen): Nim-Variante mit Addieren. Es wird abwechselnd weiter
// gezählt: Wer dran ist, zählt 1, 2 oder 3 (je nach Variante) dazu. Wer genau die Zielzahl sagt, gewinnt. Nach dem Spiel
// fragt das Brett nach den Gewinnzahlen: Sie lassen alle denselben Rest bei der Division durch (größter Schritt + 1).
import { anderer, type SpielDef, type Sitz } from "@schule/kern/src/spiele/types";

export interface ZaehlZug { add: number }

export interface ZaehlStand {
  variante: string;
  ziel: number;
  schritte: number[];
  zahl: number;
  amZug: Sitz;
  verlauf: { sitz: Sitz; von: number; nach: number }[];
  sieger: Sitz | null;
}

interface Regel { ziel: number; schritte: number[]; titel: string; kurz: string }

const oderText = (xs: number[]) => xs.map((x) => `„+ ${x}“`).join(", ").replace(/, („[^,]*)$/, " oder $1");

export const ZAEHL_VARIANTEN: Record<string, Regel> = {
  zwanzig: { ziel: 20, schritte: [1, 2, 3], titel: "Wer sagt 20?", kurz: "Zähle 1, 2 oder 3 dazu." },
  dreissig: { ziel: 30, schritte: [1, 2, 3, 4], titel: "Wer sagt 30?", kurz: "Zähle 1, 2, 3 oder 4 dazu." },
  fuenfundzwanzig: { ziel: 25, schritte: [1, 2], titel: "Wer sagt 25?", kurz: "Zähle nur 1 oder 2 dazu." },
};

/** Zahlen, bei denen der verliert, der als Nächster zählen muss (die Gewinnzahlen, wenn man sie selbst sagt) */
export function gewinnZahlen(ziel: number, schritte: number[]): number[] {
  const gewinn = new Set<number>([ziel]);
  for (let p = ziel - 1; p >= 0; p--) {
    const naechsteGewinnzahl = schritte.some((s) => p + s <= ziel && gewinn.has(p + s));
    // p ist Gewinnzahl, wenn man von dort aus jede Zahl des Gegners erreicht, die ihn verlieren lässt: also wenn der Gegner
    // von p aus keine Gewinnzahl erreicht
    if (!naechsteGewinnzahl) gewinn.add(p);
  }
  return [...gewinn].sort((a, b) => a - b);
}

/** Rest, den alle Gewinnzahlen bei der Division durch (größter Schritt + 1) lassen */
export const zaehlModul = (schritte: number[]) => Math.max(...schritte) + 1;

export function zugRechnung(von: number, nach: number): string {
  return `${von} + ${nach - von} = ${nach}`;
}

export const zaehlspiel: SpielDef<ZaehlStand, ZaehlZug> = {
  id: "wer-sagt-20",
  titel: "Wer sagt 20?",
  tippNachNiederlage: "Schau dir an, welche Zahlen die App immer sagt. Probiere auch einmal, wer anfangen soll.",
  varianten: Object.entries(ZAEHL_VARIANTEN).map(([id, v]) => ({ id, titel: v.titel, kurz: v.kurz, ziel: `Wer genau die ${v.ziel} sagt, gewinnt. Überlege gut, wer anfangen soll.`, anleitung: `Tippe ${oderText(v.schritte)} oder gleich die Zahl in der Reihe.` })),
  start(variante, _rnd, beginnt) {
    const id = ZAEHL_VARIANTEN[variante] ? variante : "zwanzig";
    const v = ZAEHL_VARIANTEN[id];
    return { variante: id, ziel: v.ziel, schritte: v.schritte, zahl: 0, amZug: beginnt, verlauf: [], sieger: null };
  },
  zug(stand, sitz, zug) {
    if (stand.sieger !== null) return "Das Spiel ist schon vorbei.";
    if (stand.amZug !== sitz) return "Du bist gerade nicht dran.";
    const add = zug?.add;
    if (typeof add !== "number" || !Number.isInteger(add)) return "Wähle, wie viel du dazuzählst.";
    if (add <= 0) return "Du zählst immer etwas dazu. Mit 0 oder weniger geht es nicht weiter.";
    if (!stand.schritte.includes(add)) return `Du willst ${add} dazuzählen. Erlaubt sind ${liste(stand.schritte)}.`;
    const nach = stand.zahl + add;
    if (nach > stand.ziel) return `${stand.zahl} + ${add} = ${nach} wäre mehr als ${stand.ziel}. Zähle weniger dazu.`;
    return { ...stand, zahl: nach, amZug: anderer(sitz), verlauf: [...stand.verlauf, { sitz, von: stand.zahl, nach }], sieger: nach === stand.ziel ? sitz : null };
  },
  amZug: (stand) => (stand.sieger === null ? stand.amZug : null),
  sieger: (stand) => stand.sieger,
  sicht: (stand) => stand,
  appZug(stand, _sitz, stufe, rnd) {
    const erlaubt = stand.schritte.filter((s) => stand.zahl + s <= stand.ziel);
    const zufall = () => ({ add: erlaubt[Math.floor(rnd() * erlaubt.length)] });
    // das Ziel direkt erreichen sieht jede Stufe
    if (erlaubt.includes(stand.ziel - stand.zahl)) return { add: stand.ziel - stand.zahl };
    const gewinn = new Set(gewinnZahlen(stand.ziel, stand.schritte));
    const klug = erlaubt.find((s) => gewinn.has(stand.zahl + s));
    if (stufe === 1 || klug === undefined) return zufall();
    if (stufe === 2 && rnd() < 0.5) return zufall();
    return { add: klug };
  },
};

const liste = (xs: number[]) => (xs.length === 1 ? String(xs[0]) : xs.slice(0, -1).join(", ") + " oder " + xs[xs.length - 1]);
