// knobel-lgs-mischung: Das Mobile. Gewichte an verschachtelte Stäbe hängen, bis alle waagerecht sind.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { hakenVon, mobileLesen, neigung, schwer, type Stab, staebe } from "@schule/luecken/src/content/knobel/art-mobile";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { merke, zahlwort } from "../knobel-k5-raetsel/suche";
import { tippDrei } from "./tippdrei";

/** „Mobile: Gewichte an den Haken von links nach rechts, dann die übrigen“. Im Mobile stehen die Kerben eines Stabs, links vom Faden negativ, in Klammern ein Stab, der dort hängt */
const LISTEN = [`-2[-2 1] 1: 1 2 6 3 5 | -1 1[-1 2]: 3 2 1 4 9 | -2[-1 2] 2: 4 2 6 3 7 | -2 1[-3 1]: 6 3 9 1 7 | -1[-2 1] 1: 1 2 3 6 8 | -2 3[-1 2]: 9 4 2 1 5 | -2
  2[-1 2]: 3 2 1 4 5 | -1[-3 1] 3: 3 9 4 2 6 | -3[-3 1] 2: 1 3 6 2 9 | -3[-3 1] 3: 1 3 4 6 9 | -1[-1 3] 2: 9 3 6 2 8 | -1 1[-1 3]: 8 6 2 1 3 | -2 1[-2
  1]: 6 4 8 2 5 | -1[-1 2] 2: 4 2 3 6 7 | -1[-3 2] 2: 4 6 5 2 3 | -2[-1 2] 1: 2 1 6 4 9 | -1[-1 2] 1: 4 2 6 3 5 | -2 1[-1 2]: 3 4 2 5 8 | -2[-1 3] 3: 9
  3 8 1 2 | -2[-2 1] 2: 2 4 6 7 8 | -3[-1 2] 2: 4 2 9 1 3 | -3 1[-3 2]: 5 6 9 2 4 | -3[-1 2] 3: 4 2 6 3 9 | -1[-2 1] 2: 2 4 3 7 8 | -3 1[-2 3]: 5 9 6 1
  4 | -1 3[-1 2]: 9 2 1 3 6 | -2[-1 3] 1: 3 1 8 6 9 | -1 1[-2 1]: 3 1 2 4 6 | -2 2[-2 1]: 6 2 4 3 9 | -1 3[-2 1]: 9 1 2 3 4 | -2 1[-1 3]: 4 6 2 3 9 |
  -1[-3 1] 1: 1 3 4 5 9 | -1[-2 3] 2: 6 4 5 7 9 | -1[-2 3] 3: 9 6 5 2 4`, `-3[-2 -1 2] 3: 1 4 3 8 6 | -1 1[-2 1 2]: 9 4 2 3 5 | -3[-2 -1 1] 3: 2 1 5 8 3 | -3[-2 2 3] 3: 4 1 2 7 5 | -3 3[-3 1 2]: 7 2 4 1 3 | -3 2 3[-2 1]: 8 3
  2 4 1 | -3 -1 3[-2 3]: 9 3 6 4 2 | -3 2[-1 1 2]: 8 7 3 2 1 | -3[-3 1 3] 3: 2 3 1 6 5 | -2 2[-2 1 3]: 9 5 1 3 8 | -1[-3 -1 3] 2: 1 9 4 7 6 | -1[-3 1 2]
  1: 2 4 1 7 3 | -1 1[-2 -1 2]: 8 1 4 3 6 | -1[-2 -1 1] 2: 4 1 9 7 5 | -3 1 3[-1 3]: 9 3 6 2 1 | -2[-2 3] 1 2: 6 4 2 9 3 | -3[-2 1] -2 3: 2 4 3 8 6 | -3
  1 3[-2 1]: 4 3 1 2 6 | -1[-1 2] 1 2: 8 4 2 5 1 | -3[-2 3] 1 3: 6 4 3 9 2 | -2 -1 3[-1 2]: 5 8 4 2 1 | -3[-1 3] 2[-3 1]: 6 2 3 9 1 | -2[-1 2] 2 3: 8 4
  3 6 2 | -3 -1 2[-2 1]: 1 9 2 4 8 | -3 -2 2[-2 1]: 2 9 4 8 1 | -3[-1 3] 2[-1 3]: 6 2 9 3 1 | -2[-2 1] 3[-2 1]: 3 6 2 4 8 | -3[-3 1] 2[-1 3]: 2 6 9 3 1
  | -2[-1 2] 3[-1 2]: 6 3 4 2 8 | -2[-2 1] 3[-1 2]: 3 6 4 2 8 | -2[-1 3] 3[-1 3]: 9 3 6 2 1 | -1[-1 3] 2[-1 3]: 6 2 3 1 9 | -2[-2 3] 1[-2 3]: 3 2 6 4 9
  | -3[-1 2] 1[-2 1]: 2 1 3 6 4`, `-3[-1 1 3] 3[-3 -1 2]: 9 3 2 5 1 8 7 | -2[-3 -1 3] 2[-3 1 3]: 2 9 5 7 3 6 1 | -2[-2 -1 1] 2[-3 1 3]: 4 1 9 5 6 3 8 | -2[-1 1 3] 1[-3 1 3]: 5 2 1 7 3 6
  8 | -2[-3 1] -1 1[-3 1 3]: 2 6 4 9 3 8 1 | -1[-3 -1 3] 2[-3 -1 1]: 6 3 7 1 2 5 4 | -2[-1 3] -1 1[-3 -1 3]: 3 1 8 2 9 5 6 | -2[-2 -1 3] 2[-2 -1 2]: 4 7
  5 2 8 6 1 | -3[-1 2] -1 1[-2 1 2]: 2 1 8 7 6 4 9 | -3[-3 1 3] 3[-3 1 2]: 5 6 3 4 8 2 7 | -2[-2 2 3] 1[-2 -1 2]: 6 3 2 5 8 9 4 | -1[-3 -1 3] 2[-1 1 2]:
  3 6 5 4 2 1 8 | -2[-1 2] 1 2[-2 -1 1]: 8 4 2 3 1 7 9 | -3[-1 2] -1 3[-2 1 2]: 8 4 3 5 6 2 7 | -3[-3 1] -2 3[-2 1 3]: 2 6 3 4 5 1 9 | -1[-2 -1 2] 2[-1
  1 2]: 6 4 8 5 3 1 7 | -2[-3 1 3] 3[-3 -1 1]: 6 9 3 1 4 7 2 | -2[-1 2] -1 1[-2 -1 2]: 4 2 6 3 8 7 1 | -2[-2 3] 1 2[-2 -1 1]: 9 6 4 3 2 8 1 | -1[-3 -2
  3] 2[-2 -1 1]: 3 6 7 2 1 5 9 | -3[-2 1] -2 2[-1 1 2]: 2 4 8 9 7 1 3 | -3[-1 3] -1 2[-3 1 2]: 9 3 2 6 8 5 1 | -3[-1 2] 2 3[-3 -1 3]: 8 4 9 1 3 2 6 |
  -3[-3 2] -2 2[-3 1 3]: 4 6 1 5 9 2 3 | -2[-2 1] -1 1[-2 1 2]: 2 4 6 7 8 3 9 | -3[-2 1 3] 3[-3 -1 2]: 7 8 2 5 3 9 1 | -3[-1 3] -1 3[-2 -1 1]: 9 3 6 2 4
  8 1 | -3[-2 1] -2 1[-3 -1 2]: 1 2 4 5 3 9 6 | -1[-2 -1 3] 1[-2 -1 2]: 4 7 5 2 8 6 9 | -2[-2 1] -1 2[-3 1 3]: 2 4 8 3 6 1 5 | -1[-3 1 3] 2[-1 1 3]: 7 9
  4 6 3 1 5 | -2[-1 1 2] 2[-3 1 2]: 7 5 1 4 6 3 9`].map((l) => l.split("|").map((e) => { const [form, zahlen] = e.split(":"); return { form: form.trim(), zahlen: zahlen.trim().split(/\s+/).map(Number) }; }));

/** alle Belegungen der Haken, bei denen jeder Stab ruht */
const loesungen = merke((form: string, gewichte: string): number[][] => {
  const mobile = mobileLesen(form), alle = staebe(mobile), n = hakenVon(mobile).length, werte = gewichte.split(" ").map(Number), out: number[][] = [];
  const geh = (an: number[]) => {
    if (alle.some((s) => { const k = neigung(s, an); return k !== null && k !== 0; })) return;
    if (an.length === n) out.push(an); else for (const w of werte) if (!an.includes(w)) geh([...an, w]);
  };
  geh([]);
  return out;
});

function erzeuge(level: Level, rng: Rng): Draft {
  const { form, zahlen } = pick(rng, LISTEN[level - 1]), mobile = mobileLesen(form), gewichte = [...zahlen].sort((a, b) => a - b), haken = zahlen.slice(0, hakenVon(mobile).length), alle = staebe(mobile), stand = (l: readonly number[]) => ({ art: "mobile" as const, haken: l.map((g) => gewichte.indexOf(g)) });
  // der letzte Stab, an dem nur Gewichte hängen
  const nr = alle.reduce((b, s, i) => (s.every(([, w]) => typeof w === "number") ? i : b), 0), linke = alle[nr].filter(([k]) => k < 0).sort((a, b) => a[0] - b[0]), satz = (l: readonly number[]) => `an Stab ${nr + 1} ${linke.length > 1 ? "ganz " : ""}links die ${l[linke[0][1] as number]}`;
  const tipp = tippDrei(loesungen(form, gewichte.join(" ")), haken, stand, (l) => `An${satz(l).slice(2).replace(/ (ganz )?links/, " hängt$&")}.`, (l) => `Bei einer Lösung hängt ${satz(l)}.`);
  const seite = (s: Stab, um: 1 | -1) => { const da = s.filter(([k]) => k * um > 0); return `${da.map(([k, w]) => `${Math.abs(k)} · ${schwer(w, haken)}`).join(" + ")} = ${da.reduce((a, [k, w]) => a + Math.abs(k) * schwer(w, haken)!, 0)}`; };
  return knobelAufgabe({
    frage: `Hänge ${zahlwort(haken.length)} der ${zahlwort(gewichte.length)} Gewichte an das Mobile, sodass alle Stäbe waagerecht hängen.`,
    regelzeile: "Ein Gewicht bei 2 Kerben zieht doppelt so stark wie bei 1 Kerbe. Die Stäbe wiegen nichts.",
    brett: { art: "mobile", mobile, gewichte }, regeln: [{ r: "mobile.ruht" }], loesung: stand(haken), formeln: true, ablauf: { dauer: 2.4 }, ...tipp.mehr,
    tipps: ["Bring zuerst einen Stab ins Gleichgewicht, an dem nur Gewichte hängen. Das geht auf mehrere Arten.", "Rechne bei jedem Stab auf beiden Seiten Kerben mal Gewicht. Was an einem unteren Stab hängt, zählt oben als ein einziges Gewicht.", tipp.tipp],
    weg: [{ titel: "Gleichgewicht", text: "Auf beiden Seiten eines Stabs muss Kerben mal Gewicht dasselbe ergeben. Fang unten an." }, ...alle.map((s, i) => ({ titel: `Stab ${i + 1}`, text: `${s.some(([, q]) => typeof q !== "number") ? "Ein unterer Stab zählt mit allem, was an ihm hängt. " : ""}Erst links, dann rechts`, rechnung: [seite(s, -1), seite(s, 1)] })).reverse()],
    ueberraschung: "Wären alle Gewichte doppelt so schwer, würde das Mobile genauso ruhig hängen.",
  });
}

export const mobile = raetselBlock("knobel-lgs-mischung", erzeuge);
