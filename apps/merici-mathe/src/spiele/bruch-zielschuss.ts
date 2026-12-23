// Bruch-Zielschuss (Klasse 6, Kapitel 1 Brüche und Dezimalzahlen): Brüche, Dezimalzahlen und Prozente auf dem Strahl von
// 0 bis 1 bzw. 0 bis 2 treffen. Stufe 1: Stammbrüche und Zehntel. Stufe 2: gemischt (Brüche und Dezimalzahlen).
// Stufe 3: Prozente und gemischte Zahlen auf dem Strahl von 0 bis 2.
import { mische, reihe, werteReihe, zahlText, type Zufall, type ZielRunde } from "./zielschuss";


interface Ziel {
  wert: number;
  /** Schreibweise in Aufgabe und an der Zielmarke */
  text: string;
  tipp: string;
  /** Stufe 1: in so viele Teile zerlegt die Kontrolle nach dem Schuss die Strecke von 0 bis 1 */
  teile?: number;
}

const NBSP = " ";
const bruch = (p: number, q: number): Ziel => ({
  wert: p / q,
  text: `${p}/${q}`,
  teile: q,
  tipp: p === 1
    ? `Teile die Strecke von 0 bis 1 in ${q} gleiche Teile. Der erste Teil gehört zu 1/${q}.`
    : `Teile die Strecke von 0 bis 1 in ${q} gleiche Teile. Zähle ${p} Teile ab.`,
});
const zehntel = (p: number): Ziel => ({ wert: p / 10, text: `${p}/10`, teile: 10, tipp: `Teile die Strecke von 0 bis 1 in 10 gleiche Teile. Zähle ${p} Teile ab.` });
const dezimal = (d: number): Ziel => {
  const z10 = Math.floor(d * 10 + 1e-9);
  return { wert: d, text: zahlText(d), tipp: `${zahlText(d)} liegt zwischen ${zahlText(z10 / 10)} und ${zahlText((z10 + 1) / 10)}.` };
};
const prozent = (p: number): Ziel => {
  const lo = Math.floor(p / 10 + 1e-9) * 10;
  if (p % 10 === 0) return { wert: p / 100, text: `${p}${NBSP}%`, tipp: `${p}${NBSP}% sind ${p / 10} Zehntel, also ${zahlText(p / 100)}.` };
  return { wert: p / 100, text: `${p}${NBSP}%`, tipp: `${p}${NBSP}% sind ${p} Hundertstel, also ${zahlText(p / 100)}. Das liegt zwischen ${zahlText(lo / 100)} und ${zahlText((lo + 10) / 100)}.` };
};
const gemischt = (g: number, p: number, q: number): Ziel => ({
  wert: g + p / q,
  text: `${g} ${p}/${q}`,
  tipp: `${g} ${p}/${q} ist größer als ${g} und kleiner als ${g + 1}. Teile die Strecke von ${g} bis ${g + 1} in ${q} Teile.`,
});
const NAMEN: Record<number, string> = { 4: "Viertel", 5: "Fünftel", 8: "Achtel" };
const unecht = (p: number, q: number): Ziel => ({
  wert: p / q,
  text: `${p}/${q}`,
  tipp: `${p}/${q} sind ${p} ${NAMEN[q]}. ${q} ${NAMEN[q]} sind ein Ganzes. Dazu kommen ${p - q} ${NAMEN[q]}.`,
});

/** wählt `n` verschiedene Ziele: aus jeder Gruppe in `gruppen` eins, den Rest aus `rest` (Reihenfolge gemischt) */
function ziehe(rnd: Zufall, gruppen: Ziel[][], rest: Ziel[], n: number): Ziel[] {
  const neu = (z: Ziel, schon: Ziel[]) => !schon.some((g) => Math.abs(g.wert - z.wert) < 1e-9);
  const gewaehlt: Ziel[] = [];
  for (const gruppe of gruppen) {
    const z = mische(rnd, gruppe).find((k) => neu(k, gewaehlt));
    if (z) gewaehlt.push(z);
  }
  for (const z of mische(rnd, rest)) {
    if (gewaehlt.length >= n) break;
    if (neu(z, gewaehlt)) gewaehlt.push(z);
  }
  return mische(rnd, gewaehlt);
}

/** In welche Teile die Zeichnung nach dem Schuss zerlegt und abzählt (aus der Schreibweise des Ziels) */
function teilungVon(z: Ziel): ZielRunde["teilung"] {
  const br = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(z.text);
  if (br) {
    const ganze = Number(br[1] ?? 0), p = Number(br[2]), q = Number(br[3]);
    return { von: ganze, schritt: 1 / q, anzahl: p, ganze };
  }
  if (z.text.endsWith("%")) {
    const p = Math.round(z.wert * 100);
    if (p % 25 === 0) return { von: 0, schritt: 0.25, anzahl: p / 25 };
    return { von: 0, schritt: 0.1, anzahl: Math.floor(p / 10) };
  }
  return { von: 0, schritt: 0.1, anzahl: Math.floor(z.wert * 10 + 1e-9) };
}

export function bruchRunden(stufe: 1 | 2 | 3, rnd: Zufall = Math.random): ZielRunde[] {
  let gewaehlt: Ziel[];
  if (stufe === 1) {
    const stamm = [bruch(1, 2), bruch(1, 3), bruch(1, 4), bruch(1, 5), bruch(1, 8), bruch(1, 10)];
    const zehn = [zehntel(3), zehntel(7), zehntel(9), zehntel(2), zehntel(6)];
    gewaehlt = ziehe(rnd, [stamm, stamm, zehn, zehn], [...stamm, ...zehn], 5);
  } else if (stufe === 2) {
    const br = [bruch(2, 3), bruch(3, 4), bruch(3, 8), bruch(5, 6), bruch(2, 5), bruch(7, 8), bruch(1, 6), bruch(5, 8), bruch(3, 5), bruch(4, 5)];
    const dez = [dezimal(0.35), dezimal(0.65), dezimal(0.85), dezimal(0.15), dezimal(0.95), dezimal(0.45), dezimal(0.05), dezimal(0.55)];
    gewaehlt = ziehe(rnd, [br, br, br, dez, dez], [...br, ...dez], 5);
  } else {
    const pro = [prozent(30), prozent(85), prozent(125), prozent(175), prozent(45), prozent(165), prozent(15)];
    const gem = [gemischt(1, 1, 4), gemischt(1, 2, 3), gemischt(1, 3, 5), gemischt(1, 7, 8), gemischt(1, 1, 10)];
    const unech = [unecht(5, 4), unecht(7, 4), unecht(9, 8), unecht(8, 5)];
    gewaehlt = ziehe(rnd, [pro, pro, gem, gem, unech], [...pro, ...gem, ...unech], 5);
  }
  return gewaehlt.map((z): ZielRunde => {
    const teilung = teilungVon(z);
    const bis = stufe === 3 ? 2 : 1;
    const gemeinsam = {
      art: "strahl" as const,
      aufgabe: `Wo liegt ${z.text}?`,
      ziel: z.wert,
      zielText: z.text,
      von: 0,
      bis,
      stellen: 2,
      einheit: "",
      tipp: z.tipp,
      teilung,
      stricheDanach: teilung ? werteReihe(0, bis, teilung.schritt) : undefined,
    };
    if (stufe === 1) {
      return { ...gemeinsam, marken: reihe(0, 1, 1, zahlText), striche: [0.5], schritt: [0.01, 0.05], toleranz: [0.04, 0.08, 0.15] };
    }
    if (stufe === 2) {
      return { ...gemeinsam, marken: [{ wert: 0, text: "0" }, { wert: 0.5, text: "1/2" }, { wert: 1, text: "1" }], striche: werteReihe(0, 1, 0.25), schritt: [0.01, 0.05], toleranz: [0.03, 0.06, 0.12] };
    }
    return { ...gemeinsam, marken: reihe(0, 2, 1, zahlText), striche: werteReihe(0, 2, 0.25), schritt: [0.01, 0.05], toleranz: [0.06, 0.12, 0.25] };
  });
}
