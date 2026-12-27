// knobel-qschar-residuen: Verbogen. Die Regressionsgerade liegt genau dann auf der gewünschten, wenn sich die Abstände zu ihr aufheben und auch x mal Abstand
// die Summe 0 hat. Fassungen: das ganze Bild links und rechts oder oben und unten spiegeln.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { gerade, regression, type RegressionBrett, XMAX, YMAX, type Zielgerade } from "@schule/luecken/src/content/knobel/art-regression";
import type { Zelle } from "@schule/luecken/src/content/knobel/typen";
import type { Level, Rng } from "../../types";
import { type Draft, coin, fmt, pick, raetselBlock } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

// Stufe 1: Höhe der gewünschten Geraden, dann die Messungen (x, y). Stufe 2 und 3: y für x = 0 bis 8, dann je Gerade die Steigung (0, p = 0,5, n = −0,5, P = 1, N = −1)
// und der Achsenabschnitt (m davor = minus)
const DAZU = eintraege(`30043546581 32336436083 425455661 30211253370 321314365 302213570 42533426685 42434435376 42442526576 312263266 424324472 32633516670 21032425472 313233661 423466675
  326657482 32230546175 40625355076 34155607285 31323466181 210425372 21631516283 306304153 20013223441`);
const SCHIEBEN = eintraege(`53446433304 23122352202 31231053302 65343534304 56236453304 13503222002 22102223302 33255434504 61236621303 25365213403 541442231n5 21141011001 20443252203 120334253p1
  54132244103 66662456405 564251120n5 222443446p1 233331546p1 35554466505 45444565505 544454122n5 564521003n5 133345264p1`);
const TEILEN = eintraege(`016032314p0n6 613322665p2n4 632246551p2n5 011504223p0n6 030162010P0n4 005545210p1N8 604563242p1n6 232504601p1n5 550514445p1n5 543225055p1n5 050644521P0n6 514610064p0N6
  640542531p2n6 654152326p1n6 415004114p0n4 460144355p1n4 416212500Pm2n4 623663015p2n6 224334012p2n5 055433341p2n6 434224216p0n4 033440530p1n4 413326060p1n4 032624215p1n5`);
const STEIGUNG: Record<string, number> = { 0: 0, p: 0.5, n: -0.5, P: 1, N: -1 }, NAMEN = ["Lea", "Ben"];
const punkt = (p: readonly number[]) => `(${p[0]}\u00a0|\u2060\u00a0${p[1]})`, mit = (n: number) => (n > 0 ? `+${fmt(n)}` : fmt(n));

function erzeuge(level: Level, rng: Rng): Draft {
  const roh = pick(rng, level === 1 ? DAZU : level === 2 ? SCHIEBEN : TEILEN), quer = coin(rng), hoch = coin(rng), um = ([x, y]: Zelle): Zelle => [quer ? XMAX - x : x, hoch ? YMAX - y : y];
  const punkte = (level === 1 ? roh.slice(1).match(/../g)!.map(([x, y]): Zelle => [+x, +y]) : [...roh.slice(0, 9)].map((y, x): Zelle => [x, +y])).map(um).sort((a, b) => a[0] - b[0]);
  const geraden = (level === 1 ? [{ m: 0, c: +roh[0] }] : [...roh.slice(9).matchAll(/([0pnPN])(m?)(\d)/g)].map(([, m, minus, c]) => ({ m: STEIGUNG[m], c: minus ? -c : +c })))
    .map(({ m, c }): Zielgerade => { const a = quer ? { m: -m, c: c + XMAX * m } : { m, c }; return hoch ? { m: -a.m || 0, c: YMAX - a.c } : { m: a.m || 0, c: a.c }; }).sort((a, b) => b.m - a.m);
  const [z] = geraden, ab = (p: readonly number[], g = z) => p[1] - g.m * p[0] - g.c, summe = (l: readonly Zelle[], g = z) => l.reduce((s, p) => s + ab(p, g), 0), moment = (l: readonly Zelle[], g = z) => l.reduce((s, p) => s + p[0] * ab(p, g), 0), S = summe(punkte), M = moment(punkte);
  const passt = (l: Zelle[], g: Zielgerade) => l.length > 1 && !summe(l, g) && !moment(l, g), r = regression(punkte)!, vorher = Math.round((100 * r.m) / r.n) / 100, ziel = gerade(z.m, z.c);
  const grund = { titel: "Nicht kippen", text: "Damit nichts kippt, muss auch die Summe aus x mal Abstand 0 sein. Bisher ist sie:", rechnung: [mit(M)] };
  if (level === 1) {
    const frei = Array.from({ length: (XMAX + 1) * (YMAX + 1) }, (_, i): Zelle => [i % (XMAX + 1), Math.floor(i / (XMAX + 1))]).filter((q) => !punkte.some((p) => p[0] === q[0] && p[1] === q[1]));
    const alle = frei.flatMap((p, i) => frei.slice(i + 1).filter((q) => S + ab(p) + ab(q) === 0 && M + p[0] * ab(p) + q[0] * ab(q) === 0).map((q) => [p, q].sort((a, b) => a[0] - b[0]))), eigen = pick(rng, alle), davor = `Die beiden erfundenen Abstände ergeben zusammen ${mit(-S)}.`;
    const brett: RegressionBrett = { art: "regression", form: "neu", punkte, ziele: [z] }, drei = tippDrei(alle, eigen, (neu) => ({ art: "regression" as const, neu, wert: [] }), (l) => `${davor} Ein Punkt ist ${punkt(l[0])}.`, (l) => `${davor} Bei einer Lösung ist ein Punkt ${punkt(l[0])}.`);
    return knobelAufgabe({
      frage: "Erfinde zwei Messungen dazu, sodass die Regressionsgerade genau auf der gestrichelten Geraden liegt.", regelzeile: `Die gestrichelte Gerade ist ${ziel}.`,
      brett, regeln: [{ r: "regression.trifft" }], loesung: { art: "regression", neu: eigen, wert: [] }, formeln: true, ablauf: { dauer: 2.4 },
      tipps: ["Miss die Abstände der vorhandenen Punkte zur gestrichelten Geraden, nach oben plus, nach unten minus. Was ergeben sie zusammen?", "Bei einer Regressionsgeraden heben sich diese Abstände auf. Außerdem darf sie nicht kippen: Ein Punkt weit außen dreht stärker als einer in der Mitte.", drei.tipp], ...drei.mehr,
      weg: [
        { titel: "Abstände", text: "Abstände der vorhandenen Punkte zur gestrichelten Geraden, von links nach rechts:", rechnung: [punkte.map((p) => mit(ab(p))).join("; ")] },
        { titel: "Zusammen 0", text: `Zusammen ergeben sie ${mit(S)}. Die erfundenen Abstände müssen also zusammen ${mit(-S)} ergeben.` }, grund,
        { titel: "Zwei Punkte", text: `So passt es:\n${eigen.map((p) => `${punkt(p)} mit Abstand ${mit(ab(p))}`).join("\n")}` },
      ],
      ueberraschung: `Vorher hatte die Gerade die Steigung ${fmt(vorher)}, jetzt ${fmt(z.m)}. Zwei Messungen haben gereicht.`,
    });
  }
  if (level === 2) {
    const alle: number[][] = [];
    const suche = (i: number, s: number, m: number, w: number[], noch: number) => {
      if (i === 9) { if (!s && !m) alle.push(w); return; }
      for (const d of noch ? [0, 1, -1] : [0]) if (punkte[i][1] + d >= 0 && punkte[i][1] + d <= YMAX) suche(i + 1, s + d, m + i * d, [...w, d], noch - (d ? 1 : 0));
    };
    let bestes = 0;
    while (!alle.length) suche(0, S, M, [], ++bestes);
    const eigen = pick(rng, alle), ruecke = (i: number, d: number) => `${punkt(punkte[i])} nach ${d > 0 ? "oben" : "unten"}`, welcher = (w: number[]) => { const da = w.flatMap((d, q) => (d ? [q] : [])), i = da.at(-1)!, j = da[0], k = i - 4 >= 4 - j ? i : j; return `rückt der Punkt ${ruecke(k, w[k])}`; };
    const brett: RegressionBrett = { art: "regression", form: "schieben", punkte, ziele: [z] }, drei = tippDrei(alle, eigen, (wert) => ({ art: "regression" as const, neu: [], wert }), (w) => `In jeder Lösung mit ${bestes} Punkten ${welcher(w)}.`, (w) => `Es geht mit ${bestes} Punkten. Bei einer Lösung ${welcher(w)}.`);
    return knobelAufgabe({
      frage: "Schieb Punkte um 1 nach oben oder unten, bis die Regressionsgerade genau auf der gestrichelten Geraden liegt. Verschiebe so wenige Punkte wie möglich.", regelzeile: `Die gestrichelte Gerade ist ${ziel}.`,
      brett, regeln: [{ r: "regression.trifft" }, { r: "regression.wenige", soll: bestes, weiter: true }], loesung: { art: "regression", neu: [], wert: eigen }, formeln: true, ablauf: { dauer: 2.4 },
      tipps: ["Miss die Abstände aller Punkte zur gestrichelten Geraden, nach oben plus, nach unten minus. Was ergeben sie zusammen?", "Bei einer Regressionsgeraden heben sich diese Abstände auf. Außerdem darf sie nicht kippen: Ein Punkt weit außen dreht stärker als einer in der Mitte.", drei.tipp], ...drei.mehr,
      weg: [
        { titel: "Abstände", text: "Abstände der Punkte zur gestrichelten Geraden, von links nach rechts:", rechnung: [punkte.map((p) => mit(ab(p))).join("; ")] },
        { titel: "Zusammen 0", text: S ? `Zusammen ergeben sie ${mit(S)}. Die Verschiebungen müssen also zusammen ${mit(-S)} ergeben.` : "Zusammen ergeben sie schon 0. Es muss also gleich oft nach oben wie nach unten gehen." }, grund,
        { titel: "Wenige Punkte", text: `Beim Kippen wirken die Punkte weit außen am stärksten. So passt es:\n${eigen.flatMap((d, i) => (d ? [ruecke(i, d)] : [])).join("\n")}` },
      ],
      ueberraschung: `Kein Punkt ist mehr als 1 gewandert, und doch ist die Steigung jetzt ${fmt(z.m)} statt ${fmt(vorher)}.`,
    });
  }
  const alle: number[][] = [], teil = (w: number[], k: number) => punkte.filter((_, i) => w[i] === k);
  const verteile = (w: number[], frei: boolean) => { if (w.length === 9) { if (passt(teil(w, 1), geraden[0]) && passt(teil(w, 2), geraden[1])) alle.push(w); return; } for (const k of [1, 2]) verteile([...w, k], frei); if (frei) verteile([...w, 0], false); };
  verteile([], true);
  // Messungen, die zur weiter entfernten Geraden gehören
  const fern = (w: number[]) => w.flatMap((k, i) => (k && Math.abs(ab(punkte[i], geraden[k - 1])) > Math.abs(ab(punkte[i], geraden[2 - k])) ? [i] : [])), ganz = alle.filter((w) => !w.includes(0)), eigen = pick(rng, ganz.length ? ganz : alle);
  const satz = (w: number[]) => { const [i] = fern(w); return `bekommt ${NAMEN[w[i] - 1]} den Punkt ${punkt(punkte[i])}, obwohl er näher an der anderen Geraden liegt.`; }, brett: RegressionBrett = { art: "regression", form: "teilen", punkte, ziele: geraden, namen: NAMEN };
  const drei = tippDrei(alle, eigen, (wert) => ({ art: "regression" as const, neu: [], wert }), (w) => `In jeder Lösung ${satz(w)}`, (w) => `Bei einer Lösung ${satz(w)}`), beide = (vor: string, nach: string, f: (g: Zielgerade, l: Zelle[]) => string) => geraden.map((g, i) => `${vor}${NAMEN[i]} ${nach} ${f(g, teil(eigen, i + 1))}`).join("\n");
  return knobelAufgabe({
    frage: "Lea will eine steigende Gerade, Ben eine fallende. Verteile die Messungen, bis beide Regressionsgeraden genau auf den gestrichelten liegen.",
    regelzeile: `Lea will ${gerade(geraden[0].m, geraden[0].c)}, Ben will ${gerade(geraden[1].m, geraden[1].c)}.\nHöchstens eine Messung darf übrig bleiben.`,
    brett, regeln: [{ r: "regression.trifft" }], loesung: { art: "regression", neu: [], wert: eigen }, formeln: true, ablauf: { dauer: 4 },
    tipps: ["Gib jede Messung erst der näheren Geraden. Auf welcher Seite passen die Abstände danach nicht zusammen?", "Bei Lea und bei Ben müssen sich die Abstände zur eigenen Geraden aufheben. Kippen darf auch nichts: Ein Punkt weit außen dreht stärker als einer in der Mitte.", drei.tipp], ...drei.mehr,
    weg: [
      { titel: "Zwei Abstände", text: "Zu jeder Messung gehören zwei Abstände, einer zu jeder Geraden. Nach oben zählt plus, nach unten minus." },
      { titel: "Aufteilung", text: `So passt es:\n${beide("", "bekommt", (_, l) => l.map(punkt).join(", "))}` },
      { titel: "Probe", text: `Abstände zur eigenen Geraden:\n${beide("Bei ", "sind es", (g, l) => l.map((p) => mit(ab(p, g))).join("; "))}` },
      { titel: "Nichts kippt", text: "Bei beiden ist die Summe 0, und auch die Summe aus x mal Abstand ist 0." },
    ],
    ueberraschung: "Aus denselben neun Messungen hast du eine steigende und eine fallende Gerade gemacht. Es kommt nur darauf an, was man weglässt.",
  });
}
export const verbogen = raetselBlock("knobel-qschar-residuen", erzeuge);
