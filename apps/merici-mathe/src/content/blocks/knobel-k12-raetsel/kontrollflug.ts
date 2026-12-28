// knobel-lot-weg: Der Kontrollflug. Längs der Rohre geschaut sieht man, welche sich lohnen; klappt man die Flächen dazwischen flach, wird der kürzeste Flug
// eine Strecke, und die Treffpunkte teilen die Länge im Verhältnis der Abstände. Gespeichert sind Länge, A, B und Rohre quer gesehen; Spiegeln, Vertauschen
// der beiden Querrichtungen, Umkehren des Flugs und die Farben werden dazu gewürfelt.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type KontrollflugBrett, querwege, reihenfolgen, type Rohr } from "@schule/luecken/src/content/knobel/art-kontrollflug";
import { FARBNAMEN } from "@schule/luecken/src/content/knobel/art-schnur";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

const EINS = eintraege(`27a777547342 144500152802 186720406395 281824624422 169564988048 20864058a746 16a323437195 258002007448 265000a37590 22282574a621 2715a5108527
  211080a26250 215123259570 2034a131a586 2205a2777042 240466933806 24802606a587 18a600206617 15860406a438 300088269502 288725438541 30a033147530
  24a76578a526 274165346191 308068138834 210820967460 128761451681 205832a51452 169003369338 30507481a554`);
const ZWEI = eintraege(`2468119661a331 24525811151887 30a477a770a255 168008003095a0 2476144042a338 263431a0779574 27849038a36064 22a724a4376164 20808684543027 16015451036821
  28400848a81074 27438010a06324 28752373375351 30419591581106 24929664989445 30224841800208 30148151549737 18a22688a6a4a0 30400646421883 2018a578a87145
  2521675227a847 21644068810004 21419348737156 25721257520592 30a70727566287 15038505830845 20585452932756 306086800588a8 24036133353105 28816786616521`);
const ALLE = eintraege(`26a527a7a03064 23883218489262 1824a62164a467 167524a1412181 20936413674750 17474245020408 21911448417844 21737010787644 23070265929567 22a70573474401
  26671043a717a3 276580686000a8 24134483811888 192874a22676a0 20384143805888 21427444187016 17307313765033 20920351943137 307721a5417175 28527654742050
  30584424643804 26a51535a37375 30703374775357 12311791119515 26502422525654 24269553735675 13648880086084 12620868040064 30107212989296 24460648046468`);

function brettAus(level: Level, rng: Rng): KontrollflugBrett {
  const e = pick(rng, level === 1 ? EINS : level === 2 ? ZWEI : ALLE), laenge = +e.slice(0, 2), z = [...e.slice(2)].map((c) => parseInt(c, 36)), hoechst = [0, 1].map((k) => Math.max(...z.filter((_, i) => i % 2 === k)));
  const um = [coin(rng), coin(rng)], tausch = coin(rng), orte = Array.from({ length: z.length / 2 }, (_, i): Rohr => { const p = [0, 1].map((k) => (um[k] ? hoechst[k] - z[2 * i + k] : z[2 * i + k])); return tausch ? [p[1], p[0]] : [p[0], p[1]]; });
  const [a, b] = coin(rng) ? [0, 1] : [1, 0], vorn = coin(rng);
  return { art: "kontrollflug", laenge, A: [vorn ? 0 : laenge, ...orte[a]], B: [vorn ? laenge : 0, ...orte[b]], rohre: shuffle(rng, orte.slice(2)), beruehren: level === 3 ? 4 : level };
}
const zahl = (x: number): string => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : x.toFixed(2).replace(".", "{,}"));

function erzeuge(level: Level, rng: Rng): Draft {
  const brett = brettAus(level, rng), { laenge, A, B } = brett, wege = reihenfolgen(brett), { rohre, quer } = wege[0], teile = querwege(brett, rohre), n = rohre.length;
  const folge = rohre.map((r, i): [number, number] => { const s = (laenge * teile.slice(0, i + 1).reduce((x, y) => x + y, 0)) / quer; return [r, Math.round(A[0] < B[0] ? s : laenge - s)]; });
  const f = (r: number) => FARBNAMEN[r], halt = ["A", ...rohre.map(f), "B"], text = (s: string) => `\\text{${s}}\\quad `;
  return knobelAufgabe({
    frage: `Die Drohne fliegt von A nach B und berührt unterwegs ${level === 1 ? "eines der drei" : level === 2 ? "zwei der vier" : "alle vier"} Rohre. Finde den kürzesten Flug.`,
    regelzeile: level === 1 ? "Tippe das Rohr an und schieb den Treffpunkt. Du kannst den Raum drehen." : "Tippe die Rohre in deiner Reihenfolge an und schieb die Treffpunkte. Du kannst den Raum drehen.",
    // jeder vollständige Flug berührt die Rohre, er ist nur noch nicht der kürzeste
    brett, regeln: [{ r: "kontrollflug.kurz", weiter: true }], loesung: { art: "kontrollflug", folge }, formeln: true, ablauf: { dauer: 3.6 },
    tipps: [
      "Schau genau in Richtung der Rohre. Dann ist jedes Rohr nur noch ein Punkt. Was siehst du vom Flug noch?",
      level === 1 ? "Vergleiche in dieser Ansicht die Wege. Klapp dann in Gedanken die beiden Flächen am Rohr flach: Der kürzeste Flug ist darauf eine gerade Strecke." : "Such in dieser Ansicht zuerst die kürzeste Reihenfolge. Klapp dann in Gedanken die Flächen zwischen den Rohren flach: Der kürzeste Flug ist darauf eine gerade Strecke.",
      level === 1 ? `Das ${f(rohre[0])}e Rohr ist das richtige.` : `Zuerst kommt das ${f(rohre[0])}e Rohr${level === 3 ? `, zuletzt das ${f(rohre[3])}e` : ""}.`,
    ],
    weg: [
      { titel: "Quer gesehen", text: `Alle Rohre sind parallel. In ihre Richtung gesehen zählt nur der Weg quer dazu. So lang sind ${level === 1 ? "die drei Wege" : "die drei kürzesten Wege"} dort.`, rechnung: wege.slice(0, 3).map((w) => `$${text(w.rohre.map(f).join(", "))}${zahl(w.quer)}$`) },
      { titel: "Abstände", text: "Der kürzeste davon besteht aus diesen Stücken.", rechnung: teile.map((t, i) => `$${text(`${halt[i]} bis ${halt[i + 1]}`)}${zahl(t)}$`) },
      { titel: "Flach geklappt", text: `Klappt man die Flächen zwischen den Rohren flach, ist der kürzeste Flug eine gerade Strecke. Auf ${zahl(quer)} quer kommen ${laenge} längs. ${n > 1 ? "Die Treffpunkte teilen" : "Der Treffpunkt teilt"} die Länge ${laenge} also im selben Verhältnis wie die Stücke.`, rechnung: [`$${teile.map(zahl).join(" : ")}$`] },
      { titel: n > 1 ? "Treffpunkte" : "Treffpunkt", text: `Von A aus gezählt, A liegt bei Marke ${A[0]}.`, rechnung: folge.map(([r, x]) => `$${text(f(r))}\\text{Marke }${x}$`) },
      { titel: "Länge", text: "So lang ist der Flug.", rechnung: [`$\\sqrt{${laenge}^2 + ${zahl(quer)}^2} \\approx ${Math.hypot(laenge, quer).toFixed(1).replace(".", "{,}")}$`] },
    ],
    ueberraschung: level === 1 ? "Zum nächsten Punkt des Rohrs zu fliegen ist fast nie am kürzesten. Es kommt auf das Verhältnis der beiden Abstände an."
      : level === 2 ? "Legst du die Flächen zwischen den Rohren flach nebeneinander, liegen A, beide Treffpunkte und B auf einer Geraden."
      : "Die Drohne bildet mit jedem Rohr denselben Winkel, vom Start bis zum Ziel.",
  });
}
export const kontrollflug = raetselBlock("knobel-lot-weg", erzeuge);
