// knobel-qvek-schwerpunkt: Der Frosch will heim. Ein Sprung über den Stein M führt von P nach 2M − P; zwei Sprünge sind zusammen eine Verschiebung.
// Fassungen: den Teich waagerecht und senkrecht spiegeln, in Stufe 3 auch die Steine neu nummerieren.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type FroschteichBrett, froschLoesungen, type FroschteichStand, sprung } from "@schule/luecken/src/content/knobel/art-froschteich";
import { ortText } from "@schule/luecken/src/content/knobel/raum";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { reihung } from "../knobel-k10-raetsel/fassungen";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { vektorTex } from "./raumlage";

type Punkt = [number, number];
/** je Punkt zwei Ziffern zur Basis 36: die Steine, in Stufe 1 und 3 dahinter der Platz des Froschs */
const RAETSEL: Record<Level, string> = {
  1: `0432647705 2042548400 3202358664 7646649285 6776944587 4463330323 84443533a4 5261a3a583 023281a400 9765251787 556787a543 7577a654a3 446170a306
    313364a221 5737456287 a5947334a7 8184571791 0352846605 1315347411 80332675a0 341251a146 61115083a0 83321343a5 3614427157 5523307084 57162361a7
    1324519100 445273a624 8473617094 2202136144`,
  2: `5355755122 5333a384a1 2544842264 7371455390 5592715384 3155614363 72a3325295 2396765456 9141533471 9123505371 6441228462 5277565424 1031513363
    3353731261 5552047434 3453511422 4396557674 4416563663 4537537557 1655845335 4442220225 5563613340 4423254105 6343118413 9154577461 618481a163
    7090537265 1253733361 5785a28255 4166626444`,
  3: `223464623142567567 647346336284664401 533432814573652502 753171446251537306 865335665531733361 443532715264248485 842464665346736201
    338653427364845527 4273753344554682a5 843313226431625385 565436254376636542 723142643484225327 535583315164628130 766354217245522322
    465135335364317156 632141436552302540 327274524554637606 414352656374547606 520545834332636142 356484754482244601 424484826455627550
    456183547463723402 233643834534656342 714554317311435224 415461528376346306 7234328375639552a0 514424755632846405 526455448536247213
    364156547443452511 714262312653443301`,
};
const plus = (l: readonly Punkt[]): Punkt => l.reduce<Punkt>((s, p) => [s[0] + p[0], s[1] + p[1]], [0, 0]);

function erzeuge(level: Level, rng: Rng): Draft {
  const roh = pick(rng, RAETSEL[level].split(/\s+/)), quer = coin(rng), hoch = coin(rng);
  const punkte = Array.from({ length: roh.length / 2 }, (_, i): Punkt => { const x = parseInt(roh[2 * i], 36), y = +roh[2 * i + 1]; return [quer ? 10 - x : x, hoch ? 7 - y : y]; });
  const start = level === 2 ? undefined : punkte.pop()!, steine = level === 3 ? shuffle(rng, punkte) : punkte;
  const brett: FroschteichBrett = { art: "froschteich", form: level === 1 ? "stein" : level === 2 ? "platz" : "folge", xMax: 10, yMax: 7, steine, ...(start ? { start } : {}) };
  const alle = froschLoesungen(brett), zufall = pick(rng, alle);
  // Stufe 1: als Musterlösung die, bei der er im Teich bleibt oder am wenigsten weit hinausspringt
  const weite = (l: FroschteichStand) => Math.max(...l.steine!.reduce<Punkt[]>((w, m) => [...w, sprung(w.at(-1)!, m)], [l.start!]).map(([x, y]) => Math.max(-x, x - 10, -y, y - 7, 0)));
  const eigen = level === 1 ? alle.reduce((a, b) => (weite(b) < weite(a) ? b : a), zufall) : zufall, stand = (l: FroschteichStand) => l, grund = { brett, loesung: eigen, formeln: true };
  if (level === 1) {
    const nr = (l: FroschteichStand) => l.steine!.findIndex((p, i) => p.join() !== steine[i].join()), [u, v] = plus(steine.map(([x, y], i): Punkt => (i % 2 ? [2 * x, 2 * y] : [-2 * x, -2 * y])));
    const { tipp, mehr } = tippDrei(alle, eigen, stand, (l) => `Bei jeder Lösung wird Stein ${nr(l) + 1} versetzt.`, (l) => `Bei einer Lösung wird Stein ${nr(l) + 1} versetzt.`);
    return knobelAufgabe({
      frage: "Egal, wo der Frosch startet: Nach seinen vier Sprüngen sitzt er nie wieder am Start. Versetze genau einen Stein, sodass er heimkommt.",
      regelzeile: "Er springt über Stein 1, 2, 3, 4 und landet immer genauso weit dahinter. Setz ihn zum Probieren, wohin du willst.",
      ...grund, ablauf: { dauer: 3.4 }, regeln: [{ r: "froschteich.einer" }, { r: "froschteich.heim" }],
      tipps: ["Lass den Frosch von drei verschiedenen Plätzen aus springen. Was bleibt jedes Mal gleich?", "Rückst du einen Stein um 1, dann rückt das Ende um 2.", tipp], ...mehr,
      weg: [
        { titel: "Verschiebung", text: `Zwei Sprünge hintereinander verschieben den Frosch, egal wo er sitzt. Nach vier Sprüngen ist er hier immer um denselben Vektor verschoben.`, rechnung: [`$${vektorTex([u, v])}$`] },
        { titel: "Ein Stein", text: "Rückt ein Stein um einen Vektor, dann rückt das Ende um das Doppelte davon, je nach Nummer des Steins in dieselbe oder in die Gegenrichtung." },
        { titel: "Halb so weit", text: `Ein Stein muss also um die Hälfte dieses Vektors rücken, vor oder zurück:\n${alle.map((l) => `Stein ${nr(l) + 1} nach ${ortText(l.steine![nr(l)])}`).join("\n")}` },
      ],
      ueberraschung: "Jetzt kommt der Frosch von jedem Start aus heim. Bei einer geraden Zahl von Steinen klappt es immer oder nie.",
    });
  }
  const nummern = (l: FroschteichStand) => l.folge.map((i) => i + 1).join(", ");
  if (level === 2) {
    const ab: Punkt = eigen.start!.some((x) => x) ? [0, 0] : [2, 2], ende = eigen.folge.reduce<Punkt>((p, i) => sprung(p, steine[i]), ab);
    return knobelAufgabe({
      frage: "Setze den Frosch auf seinen Platz und bring ihn über alle fünf Steine. Am Ende soll er wieder auf seinem Platz sitzen.",
      regelzeile: "Tippe erst den Platz, dann die Steine. Er landet immer so weit hinter dem Stein, wie er davor saß, und darf den Teich nie verlassen. Seinen Platz kannst du auch später noch verschieben.",
      ...grund, ablauf: { dauer: 3.2 }, regeln: [{ r: "froschteich.heim" }, { r: "froschteich.drin" }],
      tipps: ["Bring ihn irgendwie über alle Steine. Vergleiche dann seinen Platz mit dem Ende.", "Rückt sein Platz um 1 nach rechts, dann rückt das Ende um 1 nach links. Wo treffen sie sich?", `Bei einer Lösung springt er in der Reihenfolge ${nummern(eigen)}.`],
      tippJeLoesung: alle.map((l) => ({ loesung: l, tipp: `Bei einer Lösung springt er in der Reihenfolge ${nummern(l)}.` })),
      weg: [
        { titel: "Fünf Sprünge", text: "Bei einer ungeraden Zahl von Sprüngen läuft das Ende dem Start entgegen. Genau in der Mitte zwischen beiden liegt der Platz, der auf sich selbst fällt." },
        { titel: "Probieren", text: `Zum Beispiel mit der Reihenfolge ${nummern(eigen)}. Beginnt er bei ${ortText(ab)}, dann endet er bei ${ortText(ende)}.` },
        { titel: "Mitte", text: `Die Mitte davon ist sein Platz:\n${ortText(eigen.start!)}` },
        { titel: "Im Teich bleiben", text: `Nicht jede Reihenfolge bleibt im Teich. Diese hier landet nacheinander auf\n${eigen.folge.reduce<Punkt[]>((w, i) => [...w, sprung(w.at(-1)!, steine[i])], [eigen.start!]).slice(1).map(ortText).join(", ")}` },
      ],
      ueberraschung: "Lass ihn dieselbe Runde zweimal springen: Dann kommt er von jedem Platz aus heim.",
    });
  }
  // Steine auf den ungeraden Plätzen; rückwärts gesprungen sind es die anderen vier
  const ungerade = (l: FroschteichStand) => l.folge.filter((_, i) => i % 2 === 0).sort((a, b) => a - b), gerade = eigen.folge.filter((_, i) => i % 2).sort((a, b) => a - b), satz = (l: FroschteichStand) => `stehen die Steine ${reihung(ungerade(l).map((i) => i + 1))} auf den Plätzen 1, 3, 5 und 7.`;
  const { tipp, mehr } = tippDrei(alle, eigen, stand, (l) => `Bei jeder Lösung ${satz(l)}`, (l) => `Bei einer Lösung ${satz(l)}`), summe = (l: number[]) => `Steine ${l.map((i) => i + 1).join(", ")}\n$${l.map((i) => vektorTex(steine[i])).join("+")}=${vektorTex(plus(l.map((i) => steine[i] as Punkt)))}$`;
  return knobelAufgabe({
    frage: "Bring den Frosch über alle acht Steine und wieder nach Hause. Über jeden Stein springt er genau einmal, und er darf den Teich nie verlassen.",
    regelzeile: "Tippe die Steine in deiner Reihenfolge an. Er landet immer genauso weit hinter dem Stein, wie er davor saß.",
    ...grund, ablauf: { dauer: 4 }, regeln: [{ r: "froschteich.heim" }],
    tipps: ["Zwei Sprünge hintereinander sind zusammen nur eine Verschiebung. Um welchen Vektor?", "Am Ende zählt nur, welche Steine auf den Plätzen 1, 3, 5, 7 stehen. Ihre Ortsvektoren müssen dieselbe Summe haben wie die der anderen vier.", tipp], ...mehr,
    weg: [
      { titel: "Zwei Sprünge", text: "Erst Stein A, dann Stein B: Der Frosch ist danach um den doppelten Vektor von A nach B verschoben." },
      { titel: "Zwei Gruppen", text: "Er kommt genau dann heim, wenn die Steine auf den ungeraden Plätzen dieselbe Vektorsumme haben wie die auf den geraden." },
      { titel: "Aufteilen", text: "Hier passt diese Aufteilung.", rechnung: [summe(ungerade(eigen)), summe(gerade)] },
      { titel: "Ordnen", text: `Jetzt nur noch so ordnen, dass er im Teich bleibt:\n${nummern(eigen)}` },
    ],
    ueberraschung: "Für die Rückkehr ist nur wichtig, welche vier Steine auf den ungeraden Plätzen stehen. Alles andere entscheidet nur, ob der Frosch im Teich bleibt.",
  });
}
export const froschHeim = raetselBlock("knobel-qvek-schwerpunkt", erzeuge);
