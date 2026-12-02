// „Teilerjagd“ (Kl. 5, Kap. 6 Teilbarkeit): Die Zahlen von 1 bis N liegen auf der Tafel. Wer dran ist, nimmt eine Zahl und
// bekommt sie als Punkte. Der Gegner bekommt alle Teiler dieser Zahl (ohne die Zahl selbst), die noch auf der Tafel liegen.
// Gewählt werden darf nur eine Zahl, zu der noch mindestens ein Teiler liegt. Kann der Nächste nicht mehr ziehen, bekommt
// der, der zuletzt gezogen hat, alle übrigen Zahlen. Es gibt kein Unentschieden (die Summe 1 + … + N ist ungerade).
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
  amZug: Sitz;
  verlauf: TeilerSchritt[];
  /** am Ende: übrige Zahlen und wer sie bekommt */
  rest: { sitz: Sitz; zahlen: number[] } | null;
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
  tippNachNiederlage: "Wie viele Teiler hat eine Primzahl? Und was bekommt dein Gegner dann?",
  varianten: Object.entries(TEILER_VARIANTEN).map(([id, v]) => ({ id, titel: v.titel, kurz: v.kurz, ziel: "Wer mehr Punkte hat, gewinnt, und wer zuletzt zieht, bekommt die übrigen Zahlen.", anleitung: "Tippe eine Zahl an und dann „Nehmen“. Du bekommst die Zahl als Punkte, dein Gegner ihre Teiler. Die Zahl muss noch einen freien Teiler auf der Tafel haben." })),
  start(variante, _rnd, beginnt) {
    const id = TEILER_VARIANTEN[variante] ? variante : "bis14";
    const max = TEILER_VARIANTEN[id].max;
    return { variante: id, max, besitz: Array.from({ length: max + 1 }, () => null), punkte: [0, 0], amZug: beginnt, verlauf: [], rest: null, sieger: null };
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
      // der Gegner kann nicht mehr ziehen: wer zuletzt gezogen hat, bekommt den Rest
      const uebrig = freieZahlen(neu);
      for (const z of uebrig) besitz[z] = sitz;
      punkte[sitz] += summe(uebrig);
      neu = { ...neu, besitz, punkte, rest: uebrig.length ? { sitz, zahlen: uebrig } : null, sieger: punkte[0] > punkte[1] ? 0 : 1 };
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
    // Stufe 2: halb zufällig, sonst ein Zug Vorausdenken (Zahl minus Teiler, die der Gegner dafür bekommt)
    if (stufe === 2) return rnd() < 0.5 ? zufall() : { nimm: besterZug(stand, moeglich, 1) };
    // Stufe 3: zwei Züge voraus (eigener Zug und die beste Antwort des Gegners), ab und zu ein Fehlgriff. Wer drei Züge und
    // den Schluss (der Rest geht an den letzten Zieher) bedenkt, kann sie schlagen.
    return rnd() < (stand.max > 13 ? 0.3 : 0.1) ? zufall() : { nimm: besterZug(stand, moeglich, 2) };
  },
};

/** Punktedifferenz (eigene minus gegnerische Punkte), die ein Zug für den bringt, der ihn macht (mit Rest am Spielende) */
function zugGewinn(vorher: TeilerStand, nachher: TeilerStand, sitz: Sitz): number {
  return (nachher.punkte[sitz] - vorher.punkte[sitz]) - (nachher.punkte[anderer(sitz)] - vorher.punkte[anderer(sitz)]);
}

/** bester Wert für den, der am Zug ist, wenn beide `tiefe` Züge vorausdenken */
function wertVoraus(stand: TeilerStand, tiefe: number): number {
  if (tiefe === 0 || stand.sieger !== null) return 0;
  let best = -Infinity;
  for (const n of zugMoeglich(stand)) {
    const neu = teilerjagd.zug(stand, stand.amZug, { nimm: n }) as TeilerStand;
    best = Math.max(best, zugGewinn(stand, neu, stand.amZug) - wertVoraus(neu, tiefe - 1));
  }
  return best;
}

/**
 * Nachvollziehbare Regel der App: Sie schaut `tiefe` Züge voraus und rechnet bei jedem Zug „Punkte, die ich bekomme,
 * minus Punkte, die der Gegner dafür bekommt“. Bei Tiefe 1 nimmt sie nur die Zahl mit dem größten Unterschied (Zahl
 * minus Summe ihrer Teiler auf der Tafel), bei Tiefe 3 sieht sie auch, was der Gegner danach holt und was sie darauf
 * wieder holen kann. So nimmt sie große Primzahlen früh und denkt an den Schluss, an dem der Rest zählt.
 */
function besterZug(stand: TeilerStand, moeglich: number[], tiefe: number): number {
  let beste = moeglich[0];
  let besterWert = -Infinity;
  for (const n of moeglich) {
    const neu = teilerjagd.zug(stand, stand.amZug, { nimm: n }) as TeilerStand;
    const wert = zugGewinn(stand, neu, stand.amZug) - wertVoraus(neu, tiefe - 1);
    if (wert > besterWert || (wert === besterWert && n > beste)) { beste = n; besterWert = wert; }
  }
  return beste;
}
