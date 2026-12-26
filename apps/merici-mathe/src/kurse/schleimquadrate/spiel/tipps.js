// Was der Löser dem Kind sagt: Tipps der Stufen 2 und 3 und der Grund einer Sackgasse, beides aus dem jetzigen Stand.
import { DRAUSSEN, GERAET, loese, nachbarn, passt, schluessel, spiele, zuege as alleZuege, zug } from "./regeln.js";
import { breite, flaeche, quadratText, zuege } from "./worte.js";

const und = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " und " + l.at(-1));
const ZUM = { pumpe: "zur Pumpe", messer: "zum Messer" },
  WIRKUNG = { pumpe: "aufgepumpt", messer: "halbiert" };
/** Kein Zug ist verboten, die Zustände gehen von selbst aus */
const OHNE_GRENZE = { grenze: 99 };

// Woraus ein Schleim entsteht: { vor: [Flächen], geraet, nach: [Flächen, die erst nach dem Gerät dazukamen] }
const einer = (a) => ({ vor: [a], geraet: null, nach: [] });
function zusammen(p, q) {
  if (!p.geraet && !q.geraet) return { vor: [...p.vor, ...q.vor], geraet: null, nach: [] };
  const [g, x] = p.geraet ? [p, q] : [q, p];
  return { ...g, nach: [...g.nach, ...x.vor] };
}
const summe = (l) => l.reduce((x, y) => x + y, 0);
export const ergibt = (t) => (t.geraet ? GERAET[t.geraet](summe(t.vor)) : summe(t.vor)) + summe(t.nach);

/** Kann ein einzelner Schleim, so wie er jetzt ist, die Platte p drücken und geht es danach in `rest` Zügen auf? */
function gehtAllein(lab, st, p, rest) {
  let schicht = [{ st, neu: 0 }]; // neu: Kammern, deren Schleim seitdem verschmolzen, gepumpt oder halbiert wurde (Bits)
  const da = new Set();
  for (let t = 1; t < rest && schicht.length; t++) {
    const naechste = [];
    for (const s of schicht)
      for (const [von, nach] of alleZuege(lab, s.st)) {
        const e = zug(lab, s.st, von, nach);
        if (e.art !== "zug" || nach === DRAUSSEN) continue;
        const rein = !e.dazu && e.geraet === null && !(s.neu & (1 << von));
        if (e.platte === p) {
          if (rein && loese(lab, e.st, { grenze: rest - t })) return true;
          continue;
        }
        const neu = (s.neu & ~(1 << von) & ~(1 << nach)) | (rein ? 0 : 1 << nach),
          k = schluessel(e.st) + "|" + neu;
        if (da.has(k)) continue;
        da.add(k);
        naechste.push({ st: e.st, neu });
      }
    schicht = naechste;
  }
  return false;
}
function plattentipp(t, vorher) {
  if (!t.geraet)
    return `Die Platte schaffen ${und(t.vor.map(flaeche))} zusammen. Sie verschmelzen ${vorher ? "besser schon vorher" : "am besten erst dort"}.`;
  const vor = und(t.vor.map(flaeche)),
    alle = und([...t.vor, ...t.nach].map(flaeche));
  if (t.nach.length) return `Für die Platte brauchst du ${alle}. Schick ${vor} vorher ${ZUM[t.geraet]}, ${und(t.nach.map(flaeche))} nicht.`;
  if (t.vor.length > 1) return `Für die Platte brauchst du ${vor}. Verschmilz sie, bevor sie ${ZUM[t.geraet]} kommen.`;
  return `Für die Platte brauchst du den Schleim mit ${vor}. Schick ihn vorher ${ZUM[t.geraet]}.`;
}
function tortipp(t) {
  const alle = [...t.vor, ...t.nach],
    wer = `der Schleim ${alle.length > 1 ? "aus" : "mit"} ${und(alle.map(flaeche))}`;
  if (t.geraet) return `Ins Freie geht am besten ${wer}. Vorher muss ${und(t.vor.map(flaeche))} ${ZUM[t.geraet]}.`;
  return `Ins Freie geht am besten ${wer}. Prüfe die Spalten auf seinem Weg.`;
}

/**
 * verlauf: Stände vor jedem bisherigen Zug.
 * Antwort: { text, ort: { art: "platte" | "spalt" | "tor", k }, wahl (Kammer), teile (woraus der genannte Schleim entsteht), allein }
 */
export function tipp(lab, st, verlauf, N, stufe) {
  const rest = N - verlauf.length,
    weg = loese(lab, st, { grenze: rest });
  if (!weg) {
    // so weit zurück, bis es wieder geht
    for (let n = 1; n <= verlauf.length; n++)
      if (loese(lab, verlauf[verlauf.length - n], { grenze: rest + n }))
        return { text: `So kommt in den übrigen Zügen keiner mehr hinaus. Nimm ${zuege(n)} zurück, von dort geht es.`, ort: null };
    return { text: "So kommt keiner mehr hinaus. Beginne neu.", ort: null };
  }
  const l = spiele(lab, weg, st);
  if (stufe === 3) {
    const e = l[0],
      wozu =
        e.nach < 0
          ? "Dann ist er frei."
          : e.platte !== null
            ? "Dort rastet die Platte ein."
            : e.geraet !== null
              ? `Dort wird er ${WIRKUNG[lab.geraete[e.geraet].art]}.`
              : e.dazu
                ? `Dort verschmilzt er mit ${flaeche(e.dazu)}.`
                : `Er passt, denn ${quadratText(e.breite)}.`;
    return {
      text: `Ein guter nächster Zug: Schieb den Schleim mit ${flaeche(e.a)} durch den Spalt mit ${breite(e.breite)}. ${wozu}`,
      ort: { art: "spalt", k: e.nr },
      wahl: e.von,
    };
  }
  // Wer gehört zusammen auf die nächste Platte, wer geht am Ende hinaus?
  const teile = new Map(st.f.map((a, k) => [k, a ? einer(a) : null]));
  for (const e of l) {
    let t = teile.get(e.von);
    if (e.nach < 0) return { text: tortipp(t), ort: { art: "tor", k: -1 }, teile: t };
    const vorher = !e.dazu;
    if (e.dazu) t = zusammen(t, teile.get(e.nach));
    if (e.geraet !== null) t = { vor: [...t.vor, ...t.nach], geraet: lab.geraete[e.geraet].art, nach: [] };
    teile.set(e.von, null);
    teile.set(e.nach, t);
    if (e.platte === null) continue;
    const ort = { art: "platte", k: lab.platten[e.platte].k };
    if (gehtAllein(lab, st, e.platte, rest))
      return { text: "Ein Schleim bedeckt diese Platte allein. Finde heraus, welcher das ist und wie er hinkommt.", ort, allein: true };
    return { text: plattentipp(t, vorher), ort, teile: t, platte: e.platte };
  }
  return { text: "", ort: null };
}

/**
 * Ist das Ziel auch ohne Zugzahl nicht mehr zu erreichen? Dann der Zug, der es verdorben hat: { e, art, geraet, seit (Züge seitdem) }, sonst null.
 * Hin und her geht immer, also war es ein Verschmelzen oder ein Gerät. verlauf: [{ e, vor }]
 */
export function sackgasse(lab, st, verlauf) {
  if (st.raus || loese(lab, st, OHNE_GRENZE)) return null;
  let i = verlauf.length - 1;
  while (i > 0 && !loese(lab, verlauf[i].vor, OHNE_GRENZE)) i--;
  const { e } = verlauf[i],
    a = e.danach,
    da = new Set([e.nach]);
  for (const k of da) for (const n of nachbarn(lab, k)) if (n.nach >= 0 && passt(a, n.breite)) da.add(n.nach);
  const messer = lab.geraete.some((g, n) => g.art === "messer" && !(e.st.leer & (1 << n)) && da.has(g.k)),
    offene = lab.platten.filter((p, n) => !(e.st.an & (1 << n)));
  let art = "sonst";
  if (!nachbarn(lab, e.nach).some((n) => passt(a, n.breite))) art = "eng";
  else if (!messer && !(da.has(lab.aus.k) && passt(a, lab.aus.breite))) art = "tor";
  else if (offene.some((p) => !da.has(p.k))) art = "platte";
  return { e, art, geraet: lab.geraete[e.geraet]?.art, seit: verlauf.length - 1 - i };
}
