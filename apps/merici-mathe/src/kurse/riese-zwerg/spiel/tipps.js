// Was hilft dem Kind an dieser Stelle weiter? Reine Funktionen auf dem Stand des Spiels, die Sätze dazu stehen in text.js.
import { hindert, lage, lies, loesungen, passende, vergleiche, wirke } from "./regeln.js";

/** Stufe 2: Wohin muss seine Größe? → { art: "sackgasse", passt } oder { art: "grenze", station, h, wer, soll, zahl, von } */
export function schauHin(garten, folge) {
  const { i, hs, rest } = lage(garten, folge),
    gut = passende(garten, folge);
  if (!loesungen(garten, folge).length) return { art: "sackgasse", passt: gut.length };
  const station = garten.stationen[i],
    [art, a, b] = station,
    [A, B] = [lies(a), lies(b ?? a)],
    wer = art === "mauer" ? hs.length - 1 : 0, // an der Mauer zählt der kleine Wichtel
    h = hs[wer];
  let soll = "genau";
  if (art === "mauer") soll = vergleiche(h, A) < 0 ? "wachsen" : "nichtkleiner";
  else if (art === "loch") soll = vergleiche(h, A) > 0 ? "schrumpfen" : "nichtgroesser";
  else if (art === "teich") soll = "zwischen";
  return { art: "grenze", station, h, wer: hs.length > 1 ? wer : null, soll, unter: vergleiche(h, A) < 0, ueber: vergleiche(h, B) > 0, zahl: gut.length, von: rest.length };
}

/**
 * Stufe 3: ein Teil der Lösung. verraten: an so vielen Stellen hat das Spiel in diesem Garten schon geholfen, höchstens an der Hälfte.
 * An den anderen bleibt der Weg zu rechnen, sonst käme man auch mit Raten immer ans Ziel.
 * → { art: "zurueck", weit, bogen } | { art: "nimm", bogen, hs, neu, station } | { art: "nicht", boegen: [{ bogen, h, neu, grund, spaeter }] }
 *   | { art: "selbst", station, h, bogen: ein übriger Bogen zum Nachrechnen }
 */
export function zeigTeil(garten, folge, verraten = 0) {
  const { i, hs, rest } = lage(garten, folge),
    n = garten.stationen.length;
  if (!loesungen(garten, folge).length) {
    let k = folge.length - 1;
    while (k > 0 && !loesungen(garten, folge.slice(0, k)).length) k--;
    return { art: "zurueck", weit: folge.length - k, bogen: folge[k] };
  }
  const gute = new Set(loesungen(garten, folge).map((f) => f[i]));
  if (verraten >= Math.floor(n / 2)) {
    const h = garten.stationen[i][0] === "mauer" ? hs.at(-1) : hs[0]; // an der Mauer zählt der kleine Wichtel
    return { art: "selbst", station: garten.stationen[i], h, bogen: rest[0] };
  }
  if (!verraten && i < n - 1) {
    // nur einmal ganz, danach wird gestrichen
    const bogen = [...gute][0];
    return { art: "nimm", bogen, hs, neu: hs.map((h) => wirke(h, bogen)), station: garten.stationen[i] };
  }
  const falsche = rest
    .filter((b) => !gute.has(b))
    .map((bogen) => {
      const neu = hs.map((h) => wirke(h, bogen)),
        wer = neu.findIndex((h) => hindert(garten.stationen[i], h));
      return { bogen, h: hs[Math.max(0, wer)], neu: neu[Math.max(0, wer)], grund: wer < 0 ? null : hindert(garten.stationen[i], neu[wer]) };
    });
  falsche.sort((a, b) => !!a.grund - !!b.grund); // zuerst die, die hier passen und später in die Sackgasse führen
  return { art: "nicht", boegen: falsche.slice(0, Math.max(1, Math.ceil(falsche.length / 2))) };
}
