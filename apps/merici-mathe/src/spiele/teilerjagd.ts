// „Teilerjagd“ (Kl. 5, Kap. 6 Teilbarkeit): Die Zahlen von 1 bis N liegen auf der Tafel. Wer dran ist, nimmt eine Zahl und
// bekommt sie als Punkte. Der Gegner bekommt alle Teiler dieser Zahl (ohne die Zahl selbst), die noch auf der Tafel liegen.
// Gewählt werden darf nur eine Zahl, zu der noch mindestens ein Teiler liegt. Geht kein Zug mehr, ist Schluss: Die
// übrigen Zahlen zählen für niemanden (sonst entscheidet, wer zuletzt zieht, und nicht die Teiler). Bei Gleichstand gewinnt,
// wer nicht angefangen hat.
import { anderer, type SpielDef, type Sitz } from "@schule/kern/src/spiele/types";

export interface TeilerZug { nimm: number }

export interface TeilerSchritt {
  sitz: Sitz;
  nimm: number;
  /** Teiler, die der Gegner bekommt */
  teiler: number[];
}

export interface TeilerStand {
  variante: string;
  max: number;
  /** wem die Zahl 1..max gehört (Index = Zahl), null = liegt noch auf der Tafel */
  besitz: (Sitz | null)[];
  punkte: [number, number];
  beginnt: Sitz;
  amZug: Sitz;
  verlauf: TeilerSchritt[];
  /** am Ende: übrige Zahlen, die für niemanden zählen */
  rest: number[] | null;
  sieger: Sitz | null;
}

export const TEILER_VARIANTEN: Record<string, { max: number; titel: string; kurz: string }> = {
  bis14: { max: 14, titel: "Teilerjagd bis 14", kurz: "Die kurze Runde mit den Zahlen 1 bis 14." },
  bis18: { max: 18, titel: "Teilerjagd bis 18", kurz: "Die Zahlen 1 bis 18, mit mehr Primzahlen." },
  bis30: { max: 30, titel: "Teilerjagd bis 30", kurz: "Die große Jagd mit den Zahlen 1 bis 30." },
};

/** Teiler von n ohne n selbst, aufsteigend */
export function echteTeiler(n: number): number[] {
  const t: number[] = [];
  for (let d = 1; d < n; d++) if (n % d === 0) t.push(d);
  return t;
}

const liegt = (stand: TeilerStand, n: number) => n >= 1 && n <= stand.max && stand.besitz[n] === null;
export const liegendeTeiler = (stand: TeilerStand, n: number) => echteTeiler(n).filter((d) => liegt(stand, d));
export const freieZahlen = (stand: TeilerStand): number[] => Array.from({ length: stand.max }, (_, i) => i + 1).filter((n) => liegt(stand, n));
export const zugMoeglich = (stand: TeilerStand): number[] => freieZahlen(stand).filter((n) => liegendeTeiler(stand, n).length > 0);

const summe = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Rechnung der Teiler, die der Gegner bekommt: „1 + 2 + 3 + 4 + 6 = 16“ (ein Teiler: „1“) */
export function teilerRechnung(teiler: number[]): string {
  return teiler.length === 1 ? String(teiler[0]) : `${teiler.join(" + ")} = ${summe(teiler)}`;
}

export const teilerjagd: SpielDef<TeilerStand, TeilerZug> = {
  id: "teilerjagd",
  titel: "Teilerjagd",
  tippNachNiederlage: "Wie viele Teiler hat eine Primzahl? Und was bekommt dein Gegner dann? Probiere auch einmal, wer anfangen soll.",
  varianten: Object.entries(TEILER_VARIANTEN).map(([id, v]) => ({ id, titel: v.titel, kurz: v.kurz, ziel: "Wer am Ende mehr Punkte hat, gewinnt. Bei Gleichstand gewinnt, wer nicht angefangen hat. Überlege gut, wer anfangen soll.", anleitung: "Tippe eine Zahl an und dann „Nehmen“. Du bekommst die Zahl als Punkte, dein Gegner ihre Teiler. Die Zahl muss noch einen freien Teiler auf der Tafel haben. Geht kein Zug mehr, zählen die übrigen Zahlen für niemanden." })),
  start(variante, _rnd, beginnt) {
    const id = TEILER_VARIANTEN[variante] ? variante : "bis14";
    const max = TEILER_VARIANTEN[id].max;
    return { variante: id, max, besitz: Array.from({ length: max + 1 }, () => null), punkte: [0, 0], beginnt, amZug: beginnt, verlauf: [], rest: null, sieger: null };
  },
  zug(stand, sitz, zug) {
    if (stand.sieger !== null) return "Das Spiel ist schon vorbei.";
    if (stand.amZug !== sitz) return "Du bist gerade nicht dran.";
    const n = zug?.nimm;
    if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > stand.max) return `Wähle eine Zahl von 1 bis ${stand.max}.`;
    if (stand.besitz[n] !== null) return `Die ${n} ist schon weg. Wähle eine Zahl, die noch auf der Tafel liegt.`;
    const teiler = liegendeTeiler(stand, n);
    if (teiler.length === 0) {
      return n === 1 ? "Die 1 hat keinen Teiler außer sich selbst. Wähle eine Zahl, zu der noch ein Teiler auf der Tafel liegt."
        : `Zur ${n} liegt kein Teiler mehr auf der Tafel. Wähle eine Zahl, zu der noch ein Teiler liegt.`;
    }
    const gegner = anderer(sitz);
    const besitz = [...stand.besitz];
    besitz[n] = sitz;
    for (const d of teiler) besitz[d] = gegner;
    const punkte: [number, number] = [stand.punkte[0], stand.punkte[1]];
    punkte[sitz] += n;
    punkte[gegner] += summe(teiler);
    let neu: TeilerStand = { ...stand, besitz, punkte, amZug: gegner, verlauf: [...stand.verlauf, { sitz, nimm: n, teiler }] };
    if (zugMoeglich(neu).length === 0) {
      // kein Zug mehr: die übrigen Zahlen zählen für niemanden
      const uebrig = freieZahlen(neu);
      const sieger: Sitz = punkte[0] === punkte[1] ? anderer(stand.beginnt) : punkte[0] > punkte[1] ? 0 : 1;
      neu = { ...neu, rest: uebrig.length ? uebrig : null, sieger };
    }
    return neu;
  },
  amZug: (stand) => (stand.sieger === null ? stand.amZug : null),
  sieger: (stand) => stand.sieger,
  sicht: (stand) => stand,
  appZug(stand, _sitz, stufe, rnd) {
    const moeglich = zugMoeglich(stand);
    const zufall = () => ({ nimm: moeglich[Math.floor(rnd() * moeglich.length)] });
    if (stufe === 1) return zufall();
    // Stufe 2: halb zufällig, sonst die Zahl mit dem größten Unterschied (Zahl minus Teiler, die der Gegner bekommt)
    if (stufe === 2) return rnd() < 0.5 ? zufall() : { nimm: besterZug(stand, moeglich, 1) };
    // Stufe 3: bis 18 rechnet die App das Spiel zu Ende, bei 30 schaut sie vier Züge voraus; ab und zu ein Fehlgriff
    return rnd() < 0.1 ? zufall() : { nimm: besterZug(stand, moeglich, stand.max <= 18 ? GANZ : 4) };
  },
};

/** „bis zum Ende rechnen“ */
const GANZ = 99;
const merker = new Map<string, number>();

/** bester Punkteunterschied, den der Ziehende ab hier holen kann, wenn beide `tiefe` Züge vorausdenken. Der Wert hängt nur
 *  von den Zahlen ab, die noch auf der Tafel liegen. */
function wertVoraus(frei: number, max: number, tiefe: number): number {
  if (tiefe === 0) return 0;
  const schluessel = `${max}:${tiefe}:${frei}`;
  const bekannt = merker.get(schluessel);
  if (bekannt !== undefined) return bekannt;
  let best: number | null = null;
  for (let n = 2; n <= max; n++) {
    const [gewinn, danach] = nimmt(frei, n);
    if (gewinn === null) continue;
    const w = gewinn - wertVoraus(danach, max, tiefe - 1);
    if (best === null || w > best) best = w;
  }
  if (merker.size > 500_000) merker.clear();
  merker.set(schluessel, best ?? 0);
  return best ?? 0;
}

/** Zug auf der Bitmaske der liegenden Zahlen: Punktegewinn (null = nicht erlaubt) und Tafel danach */
function nimmt(frei: number, n: number): [number | null, number] {
  if (!(frei & (1 << (n - 1)))) return [null, frei];
  let teiler = 0, danach = frei & ~(1 << (n - 1));
  for (let d = 1; d < n; d++) if (n % d === 0 && frei & (1 << (d - 1))) { teiler += d; danach &= ~(1 << (d - 1)); }
  return teiler === 0 ? [null, frei] : [n - teiler, danach];
}

/**
 * Nachvollziehbare Regel der App: Sie rechnet bei jedem Zug „Punkte, die ich bekomme, minus Punkte, die der Gegner dafür
 * bekommt“. Bei Tiefe 1 nimmt sie nur die Zahl mit dem größten Unterschied, bei mehr Tiefe denkt sie auch an die Antworten
 * des Gegners. So nimmt sie zuerst die größte Primzahl.
 */
function besterZug(stand: TeilerStand, moeglich: number[], tiefe: number): number {
  const frei = freieZahlen(stand).reduce((m, n) => m | (1 << (n - 1)), 0);
  let beste = moeglich[0];
  let besterWert = -Infinity;
  for (const n of moeglich) {
    const [gewinn, danach] = nimmt(frei, n);
    const wert = (gewinn as number) - wertVoraus(danach, stand.max, tiefe - 1);
    if (wert > besterWert || (wert === besterWert && n > beste)) { beste = n; besterWert = wert; }
  }
  return beste;
}
