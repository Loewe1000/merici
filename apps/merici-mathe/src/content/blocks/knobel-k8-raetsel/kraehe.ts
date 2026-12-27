// knobel-fl-wuerfel: Die durstige Krähe. Steine so ins Becken stellen, dass das Wasser genau bis zum Rand steigt. Was herausragt, hebt nichts.
import { bruchrechnen, bruchText, knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type BeckenBrett, type BeckenStand, breiteIm, masseVon, nass, type Stein, steinText } from "@schule/luecken/src/content/knobel/art-becken";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { merke, reihe } from "../knobel-k5-raetsel/suche";
import { tippDrei } from "./tippdrei";

/** Becken (Breite, Rand, Wasser; in Stufe 3 zwei), dann die Steine mit der Musterlösung: + hochkant, - flach, . bleibt draußen, D = Dreieck, zuletzt A links oder B rechts */
const LISTEN = [`10 4 2 26+ 13. 12+ 16- 15+ | 10 5 2 36+ 13. 23. 26+ 17+ | 10 5 2 34. 33+ 15+ 23+ 26+ | 8 5 2 26+ 22+ 12. 13. 27+ | 10 4 2 13. 36+ 14+ 22+ 23. | 9 5 3
  16+ 23. 25. 14+ 33+ | 9 5 3 17+ 22+ 45. 33+ 35. | 9 4 2 33. 25- 22+ 35. 15+ | 10 4 2 13+ 17+ 33+ 16+ 12. | 10 5 2 27+ 26+ 14. 25+ 12. | 8 4 2 33. 23.
  27+ 16+ 17+ | 9 4 2 15+ 25+ 13. 44. 23+ | 10 5 3 15+ 22. 17+ 12. 26+ | 9 5 2 25+ 17+ 24+ 23. 22+ | 8 5 2 34. 15+ 33+ 22. 27+ | 9 5 2 17+ 13. 23+ 14.
  44+ | 9 4 2 44. 14+ 17+ 33. 25- | 9 5 3 16- 12+ 26+ 15. 35. | 10 5 2 22+ 26+ 13. 23+ 25+ | 9 5 2 26- 27+ 23. 15. 17+ | 9 5 3 27+ 33. 12. 13+ 17+ | 8 5
  2 36+ 17+ 25. 12. 22+ | 10 5 2 24+ 26- 14. 27+ 35. | 10 5 2 17+ 27+ 36+ 13. 23. | 8 5 2 13. 45. 16+ 33+ 27+ | 10 4 3 12+ 15+ 22+ 33. 35. | 9 5 2 27+
  26- 25. 16+ 23. | 10 5 2 14. 22. 26- 13+ 36+ | 9 4 2 15+ 25- 44. 35. 22+ | 9 5 3 45. 33+ 22+ 17+ 25.`, `10 4 2 23+ 36. 15- D38+ D26. | 9 4 2 45. 23. 17+ D38+ D25- | 10 4 2 22. 13. 23+ D25- D38+ | 9 4 2 44. 17+ 25+ D33. D28+ | 10 4 2 33. 23. 16+ D36+ D44+
  | 10 4 2 22+ 35. 33. D28+ D45- | 9 4 2 17+ 13. 15- D46. D38+ | 10 4 2 16+ 14+ 15+ D47. D36+ | 10 4 2 14. 26+ 13. D34+ D28+ | 9 4 2 13+ 15- 17+ D28+
  D34. | 9 4 2 25+ 33. 16+ D37. D28+ | 8 4 2 23. 15+ 22+ D33. D36+ | 8 4 2 15+ 17+ 23. D47. D36+ | 9 4 2 14+ 15- 44. D38+ D44. | 10 4 2 33+ 14. 15. D28+
  D25- | 10 4 2 14+ 33. 25- D37. D28+ | 8 4 2 17+ 12. 15+ D23. D36+ | 9 4 2 22. 17+ 15- D38+ D24. | 10 4 2 33. 25- 22+ D28+ D37. | 8 4 2 17. 13. 27+
  D22+ D28+ | 10 4 2 12+ 17. 35+ D35. D28+ | 8 4 2 16+ 33. 17+ D36+ D28. | 10 4 2 33. 25+ 22+ D37. D36+ | 10 4 2 15- 34. 23+ D38+ D34. | 8 4 2 13. 26+
  12+ D28+ D26. | 9 4 2 16+ 12. 24+ D28+ D35. | 10 4 2 16. 14+ 23. D44+ D36+ | 10 4 2 15- 16+ 12+ D38+ D35. | 10 4 2 33. 25+ 22+ D25. D36+ | 9 4 2 15+
  24. 44. D25- D38+`, `7 4 2 7 6 3 25-A 26+B 17+A 11+B 13+B 15+B | 7 3 1 7 4 1 22+B 25+A 24-A 34+B 14+B 11+B | 7 3 1 7 5 3 24-A 17+A 11+A 12+A 27+B 22+B | 6 6 3 7 4 1 13+B
  12+B 34+B 22+B 26+A 17+A | 5 6 1 7 4 2 15+A 16+A 25-B 14+B 27+A 12+A | 7 4 2 7 6 1 14+B 11+B 12+A 26-A 47+B 17+B | 7 5 1 7 3 1 37+A 14+A 13+A 23+A
  25+B 24-B | 6 5 2 7 4 2 33+A 25-B 17+B 14+A 13+A 12+A | 7 4 2 5 6 3 25-A 22+A 12+B 23+B 17+B 11+B | 7 3 1 4 6 1 17+B 15+B 26-A 13+B 16+B 12+A | 7 6 4
  7 5 1 24+A 35+B 14+B 13+B 23+B 17+A | 7 3 1 6 6 2 16+B 27+A 24-A 15+B 13+B 25+B | 6 5 1 7 4 2 25-B 36+A 12+A 16+B 14+A 13+A | 6 4 2 7 5 2 26+A 12+B
  23+B 11+B 22+A 34+B | 7 3 1 6 4 1 24+B 15+A 23+B 22+B 11+A 25-A | 7 4 1 7 3 1 12+A 25+B 16+A 13+A 24-B 34+A | 6 3 1 7 5 1 26+B 17+A 23+B 34+A 12+B
  27+B | 7 4 2 5 3 1 15+B 35+A 11+B 14+B 12+A 13+B | 7 6 3 6 4 2 33+A 25+B 12+A 14+A 23+A 17+B | 7 3 1 6 6 3 17+A 16+A 15+B 33+B 14+B 24-A | 7 5 3 7 3 1
  34-B 14+A 16+A 11+A 12+B 22+A | 7 3 1 7 5 2 17+B 22+A 24-A 37+B 12+A 11+B | 5 6 3 6 4 2 17+B 14+A 27+B 11+A 24+A 12+A | 7 6 1 7 3 1 13+B 47+A 15+A
  24-B 23+A 17+B | 7 5 2 7 6 2 45+B 11+A 12+B 25+A 27+A 23+B | 7 4 1 7 5 1 26+B 35-A 13+B 12+A 36+B 15+A | 6 3 1 7 4 2 16+B 25-B 27+A 12+A 11+A 13+A | 7
  6 2 7 3 1 16+A 35+A 12+B 34-B 17+A 11+A | 6 4 1 6 5 1 12+B 17+B 13+A 15+B 35-A 34+B | 6 4 2 7 5 3 12+B 17+A 16+A 26-B 13+A 11+A`].map((l, stufe) => l.split("|").map((e) => {
  const t = e.trim().split(/\s+/), n = stufe === 2 ? 6 : 3, becken = t.slice(0, n).map(Number), teile = t.slice(n);
  const steine = teile.map((s): Stein => { const [p, q] = s.replace("D", ""); return [s[0] === "D" ? "D" : "R", Number(p), Number(q)]; });
  return { becken: (n === 6 ? [becken.slice(0, 3), becken.slice(3)] : [becken]) as BeckenBrett["becken"], steine, drin: teile.flatMap((s, i): BeckenStand["drin"] => (s.includes(".") ? [] : [[i, s.endsWith("B") ? 1 : 0, s.includes("+") ? 1 : 0]])) };
}));

/** alle Lösungen; dieselbe Stellung bei Quadraten nur einmal */
const loesungen = merke((text: string): BeckenStand["drin"][] => {
  const brett = JSON.parse(text) as BeckenBrett, out: BeckenStand["drin"][] = [], wert = (n: number, b: number, h: number) => bruchrechnen.alsZahl(nass(brett.steine[n], h, brett.becken[b][1]));
  const geh = (nr: number, drin: BeckenStand["drin"], frei: number[], fehlt: number[]) => {
    if (nr === brett.steine.length) { if (fehlt.every((f) => Math.abs(f) < 1e-9) && drin.length) out.push(drin); return; }
    if (!brett.alle) geh(nr + 1, drin, frei, fehlt);
    brett.becken.forEach((_, b) => { for (const h of brett.steine[nr][1] === brett.steine[nr][2] ? [1] : [0, 1]) { const breit = masseVon(brett.steine[nr], h)[0], w = wert(nr, b, h); if (breit <= frei[b] && w <= fehlt[b] + 1e-9) geh(nr + 1, [...drin, [nr, b, h]], frei.map((f, i) => (i === b ? f - breit : f)), fehlt.map((f, i) => (i === b ? f - w : f))); } });
  };
  geh(0, [], brett.becken.map(([b]) => b), brett.becken.map(([b, r, w]) => b * (r - w)));
  return out;
});
/** der Stein, den Tipp 3 nennt: einer, der herausragt, der größte davon, möglichst einer aus allen Lösungen */
const heraus = (brett: BeckenBrett, drin: BeckenStand["drin"], alle: readonly BeckenStand["drin"][] = []) => { const ragt = drin.filter(([n, b, h]) => masseVon(brett.steine[n], h)[1] > brett.becken[b][1]), immer = ragt.filter((d) => alle.every((a) => a.some((e) => String(e) === String(d)))), l = (immer.length ? immer : ragt).sort(([a], [b]) => Number(brett.steine[b][0] === "D") - Number(brett.steine[a][0] === "D") || brett.steine[b][1] * brett.steine[b][2] - brett.steine[a][1] * brett.steine[a][2]); return l[0] ?? drin[0]; };
const WO = ["links", "rechts"], LINKE = ["linken", "rechten"];

function erzeuge(level: Level, rng: Rng): Draft {
  const { becken, steine, drin } = pick(rng, LISTEN[level - 1]), brett: BeckenBrett = { art: "becken", becken, steine, ...(level === 3 ? { alle: true as const } : {}) }, zahl = bruchrechnen.alsZahl, komma = (n: number) => bruchrechnen.kommaText(bruchrechnen.bruch(Math.round(n * 4), 4));
  const steht = (d: readonly [number, number, number]) => { const s = steine[d[0]]; return `${s[0] === "D" ? "das" : "der"} ${steinText(s)}`; }, lage = ([n, , h]: readonly [number, number, number]) => (steine[n][1] === steine[n][2] ? "" : h ? " hochkant" : " flach");
  const ort = (d: readonly [number, number, number]) => `${lage(d)} im ${level === 3 ? `${LINKE[d[1]]} ` : ""}Becken`, gross = (t: string) => t[0].toUpperCase() + t.slice(1);
  const alle = loesungen(JSON.stringify(brett)), tipp = tippDrei(alle, drin, (l) => ({ art: "becken", drin: l }), (l) => { const d = heraus(brett, l, alle); return `${gross(steht(d))} steht${ort(d)}.`; }, (l) => { const d = heraus(brett, l, alle); return `Bei einer Lösung steht ${steht(d)}${ort(d)}.`; });
  const fehlt = becken.map(([b, r, w]) => b * (r - w)), wert = (d: readonly [number, number, number]) => zahl(nass(steine[d[0]], d[2], becken[d[1]][1])), voll = (n: number) => (steine[n][1] * steine[n][2]) / (steine[n][0] === "D" ? 2 : 1);
  const zeile = (b: number) => { const hier = drin.filter((d) => d[1] === b); return `${hier.map((d) => komma(wert(d))).join(" + ")} = ${fehlt[b]}`; }, liste = (l: BeckenStand["drin"]) => reihe(l.map((d) => `${steine[d[0]][0] === "D" ? "das Dreieck " : ""}${steine[d[0]][1]} × ${steine[d[0]][2]}${lage(d)}`));
  const raus = heraus(brett, drin), [rb, rh] = masseVon(steine[raus[0]], raus[2]), rand = becken[raus[1]][1], ueber = rh - rand, trocken = voll(raus[0]) - wert(raus), name = `${steine[raus[0]][1]} × ${steine[raus[0]][2]}`, fehltText = { titel: "Was fehlt", text: "Bis zum Rand fehlen so viele Kästchen", rechnung: becken.map(([b, r, w], i) => `${b} · ${r - w} = ${fehlt[i]}`) };
  const breite = { titel: "Der Platz", text: `Nebeneinander sind die Steine ${breiteIm(brett, drin, 0)} breit. Das Becken ist ${becken[0][0]} breit, sie passen also hinein.` };
  const basis = { brett, regeln: [{ r: "becken.rand" }], loesung: { art: "becken" as const, drin }, regelzeile: "Becken und Steine sind gleich tief. Das Wasser kommt überall vorbei.", formeln: true, ablauf: { dauer: level === 3 ? 4 : 3.4 }, ...tipp.mehr };
  if (level === 1) return knobelAufgabe({
    ...basis, frage: "Die Krähe kann erst trinken, wenn das Wasser genau bis zum Rand steht. Stelle Steine ins Becken, flach oder hochkant. Sie dürfen oben herausragen.",
    tipps: ["Prüfe einmal nur mit einem langen Stein, erst flach, dann hochkant. Was macht das Wasser?", "Zähle die Kästchen, die bis zum Rand fehlen. Ein Stein hebt das Wasser nur mit seinem nassen Teil.", tipp.tipp],
    weg: [fehltText, { titel: "Flach oder hochkant", text: `Schreib für jeden Stein auf, wie viele Kästchen flach und wie viele hochkant nass werden. ${gross(steht(raus))} hat ${voll(raus[0])} Kästchen, hochkant werden nur ${komma(wert(raus))} nass.` }, { titel: "Zusammen", text: `So geht es auf. Hinein kommen ${liste(drin)}`, rechnung: [zeile(0)] }, breite],
    ueberraschung: "Was aus dem Wasser ragt, verdrängt nichts.",
  });
  if (level === 2) return knobelAufgabe({
    ...basis, frage: "Die Krähe kann erst trinken, wenn das Wasser genau bis zum Rand steht. Stelle Steine ins Becken, auch dreieckige. Sie dürfen oben herausragen.",
    tipps: ["Welche Form hat der nasse Teil eines Dreiecks, das oben herausragt?", "Der nasse Teil ist ein Trapez. Zieh vom ganzen Dreieck die trockene Spitze ab.", tipp.tipp],
    weg: [fehltText, steine[raus[0]][0] === "D" && ueber > 0
      ? { titel: "Das Dreieck", text: `Das Dreieck ${name} ragt ${ueber} heraus. Die trockene Spitze ist dort ${bruchText(bruchrechnen.bruch(rb * ueber, rh))} breit. Zieh sie vom ganzen Dreieck ab`, rechnung: [`${komma(voll(raus[0]))} − ${komma(trocken)} = ${komma(wert(raus))}`] }
      : { titel: "Der nasse Teil", text: `${gross(steht(raus))} hat ${komma(voll(raus[0]))} Kästchen. Nass werden davon nur ${komma(wert(raus))}.` }, { titel: "Zusammen", text: `So geht es auf. Hinein kommen ${liste(drin)}`, rechnung: [zeile(0)] }, breite],
    ueberraschung: "Die obere Hälfte eines Dreiecks ist nur ein Viertel seiner Fläche.",
  });
  const summe = steine.reduce((s, _, n) => s + voll(n), 0), gehoben = fehlt[0] + fehlt[1];
  return knobelAufgabe({
    ...basis, frage: "Zwei Krähen haben Durst. Verteile alle sechs Steine auf die zwei Becken, sodass das Wasser in beiden genau bis zum Rand steht.",
    tipps: ["Ein langer Stein hebt das Wasser links anders als rechts. Woran liegt das?", "Alle Steine zusammen sind zu groß. Ein Teil muss oben herausragen, wie viele Kästchen sind das?", tipp.tipp],
    weg: [fehltText, { titel: "Alle Steine", text: `Zusammen fehlen ${gehoben} Kästchen. Die Steine sind zusammen ${summe} groß. Also ${summe - gehoben === 1 ? "muss" : "müssen"} genau ${summe - gehoben} herausragen.` }, ...drin.filter((d) => wert(d) < voll(d[0])).map((d) => ({ titel: "Was herausragt", text: `${gross(steht(d))} steht${ort(d)}. Dort ${voll(d[0]) - wert(d) === 1 ? "ragt" : "ragen"} ${komma(voll(d[0]) - wert(d))} Kästchen heraus.` })), ...[0, 1].map((b) => ({ titel: gross(WO[b]), text: `${gross(WO[b])} stehen ${liste(drin.filter((d) => d[1] === b))}`, rechnung: [zeile(b)] }))],
    ueberraschung: `Deine Steine sind zusammen ${summe} Kästchen groß. Gehoben haben sie nur ${gehoben}.`,
  });
}

export const kraehe = raetselBlock("knobel-fl-wuerfel", erzeuge);
