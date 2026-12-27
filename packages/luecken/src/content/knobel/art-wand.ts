// Brettart „wand“: Reihen aus Bruchsteinen mauern. Jede Reihe soll genau 1 lang sein, keine zwei Fugen liegen an derselben Stelle.
import { knobelArt } from "./arten";
import { bruchLesen, bruchText, EINS, gleich, NULL, plus, type Bruch } from "./bruch";
import { draussen, faecherNachbarn, faecherPassen, faecherTeile, istFaecher } from "./verteilen";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";

export interface WandBrett {
  art: "wand";
  /** Länge der Steine als Bruch einer Reihe: „5/12“ */
  steine: string[];
  reihen: number;
  jeReihe: number;
  /** Steine dürfen übrig bleiben */
  rest?: true;
}
export interface WandStand { art: "wand"; faecher: number[][] }
declare module "./typen" {
  interface BrettArten { wand: WandBrett }
  interface StandArten { wand: WandStand }
}

export const steinLaenge = (brett: WandBrett, stein: number): Bruch => bruchLesen(brett.steine[stein]) ?? NULL;
/** rechte Kante jedes Steins einer Reihe; die letzte ist die Länge der Reihe */
export function kanten(brett: WandBrett, reihe: readonly number[]): Bruch[] {
  let ab: Bruch = NULL;
  return reihe.map((stein) => (ab = plus(ab, steinLaenge(brett, stein))));
}
export const reihenLaenge = (brett: WandBrett, reihe: readonly number[]): Bruch => kanten(brett, reihe).at(-1) ?? NULL;
/** erste Reihe, die nicht genau 1 lang ist; -1 = alle passen */
export const schiefeReihe = (brett: WandBrett, stand: WandStand): number => stand.faecher.findIndex((r) => !gleich(reihenLaenge(brett, r), EINS));
/** zwei Fugen an derselben Stelle: Reihen und Stelle; null = keine */
export function gleicheFuge(brett: WandBrett, stand: WandStand): { oben: number; unten: number; bei: Bruch } | null {
  const da = new Map<string, number>();
  for (let r = 0; r < stand.faecher.length; r++) for (const k of kanten(brett, stand.faecher[r]).slice(0, -1)) {
    const text = bruchText(k), oben = da.get(text);
    if (oben !== undefined) return { oben, unten: r, bei: k };
    da.set(text, r);
  }
  return null;
}

knobelArt("wand", {
  leer: (brett) => ({ art: "wand", faecher: Array.from({ length: brett.reihen }, () => []) }),
  istStand: (w) => istFaecher(w.faecher),
  passt: (brett, s) => faecherPassen(s, brett.reihen, brett.steine.length, brett.jeReihe),
  fehlt: (brett, s) => {
    const rest = draussen(s, brett.steine.length).length, leer = s.faecher.filter((f) => !f.length).length;
    if (rest === brett.steine.length) return "Leg zuerst einen Stein in die Mauer.";
    if (!brett.rest && rest) return rest === 1 ? "Ein Stein liegt noch nicht in der Mauer." : `${rest} Steine liegen noch nicht in der Mauer.`;
    return leer ? (leer === 1 ? "Eine Reihe ist noch leer." : `${leer} Reihen sind noch leer.`) : null;
  },
  brettText: (brett) => `Mauer mit ${brett.reihen} Reihen, jede soll 1 lang sein. Steine: ${brett.steine.join(", ")}.`,
  standText: (brett, s) => s.faecher.map((f) => f.map((k) => brett.steine[k]).join(" ") || "leer").join(" / "),
  nachbarn: (brett, l) => [
    ...l.faecher.flatMap((f, r) => f.slice(1).map((_, i) => ({ ...l, faecher: l.faecher.map((q, k) => (k === r ? q.map((s, j) => (j === i ? q[i + 1] : j === i + 1 ? q[i] : s)) : q)) }))),
    ...faecherNachbarn(l, brett.steine.length, brett.jeReihe),
  ],
  teile: faecherTeile,
  maengel: (brett) => brett.steine.filter((s) => !bruchLesen(s)).map((s) => `Mauer: „${s}“ ist kein Bruch.`),
});

const wand = (v: Versuch): [WandBrett, WandStand] | null => (v.brett.art === "wand" && v.stand.art === "wand" ? [v.brett, v.stand] : null);
/** Zahl der Fugen in der Mauer */
knobelMessung("wand.fugen", (v) => wand(v)?.[1].faecher.reduce((n, f) => n + Math.max(0, f.length - 1), 0) ?? null);
/** Alle Reihen sind genau 1 lang */
knobelRegel("wand.laenge", (v) => {
  const w = wand(v), r = w ? schiefeReihe(...w) : -1;
  return !w || r < 0 ? null : `Reihe ${r + 1} ist ${bruchText(reihenLaenge(w[0], w[1].faecher[r]))} lang. Gesucht ist 1.`;
});
/** Keine zwei Fugen liegen an derselben Stelle */
knobelRegel("wand.versetzt", (v) => {
  const w = wand(v), f = w && gleicheFuge(...w);
  return f ? `In Reihe ${f.oben + 1} und Reihe ${f.unten + 1} liegen Fugen genau übereinander.` : null;
});
