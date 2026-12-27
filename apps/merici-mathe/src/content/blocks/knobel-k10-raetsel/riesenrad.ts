// knobel-per-riesenrad: Das Riesenrad. Drei Leute im gleichen Abstand halten das Rad auch still; zwölf Gondeln zerfallen in zwei Räder aus jeder zweiten.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type RiesenradBrett, type RiesenradStand, radGewichte, radRuhig } from "@schule/luecken/src/content/knobel/art-riesenrad";
import type { Level, Rng } from "../../types";
import { type Draft, coin, pick, raetselBlock, randInt } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

/** besetzte Gondeln (0 bis b) + so viele kommen dazu */
const EINZELN = eintraege(`25+3 09+3 39+3 ab+3 9a+3 28+3 17+3 27+3 18+3 7+4 2+4 6a+3 48+3 14+5 1a+5 16+5 0b+5 06+5 09+5 39+5 1b+5 46+5 2a+5 48+5 03b+4 159+4 19a+4 078+4 478+4 34a+4 028+4 17a+4`);
/** Gondel und Gewicht der festen Gruppen + Gewichte im Vorrat */
const SECHS = eintraege(`58+12567 34+13578 01+3679 26+35689 26+34557 01+35678 31+22345 28+23789 24+3579 12+12378 18+12679 45+25689 24+12346 43+1246 53+45668 22+1368 47+12236 14+4589 36+12347
  43+2245 24+34578 25+13346 33+2569 49+2357 33+3467 01+7889 23+1257 13+2457 14+2279 52+3558 06+2578 43+1235 17+2689 03+2356 15+3689 42+4569`);
const ZWOELF = eintraege(`a6b1+33466 0275+24556 8591+13455 8113+11235 2494+11245 0435+14566 4692+12345 0113+13566 8452+11234 0635+14555 6172+11156 26b5+11246 8292+12334 0651+13446 42b1+11134
  0415+12235 6271+12234 2474+14556 8635+23366 6274+34456 2453+11244 8591+12355 6154+23344 a255+13355 4595+23356 0653+22344 2272+12234 2256+11225 8315+11235 6671+14556`);
const nr = (z: string) => parseInt(z, 16);

/** alle Belegungen, bei denen das Rad ruhig ist; gleich schwere Karten vertauscht zählen einmal */
export function belegungen(b: RiesenradBrett): RiesenradStand[] {
  const out: RiesenradStand[] = [], n = b.gondeln, x = Array<number>(n).fill(0), plaetze = Array<number | null>(n).fill(null), fest = b.fest.map(([p]) => p);
  for (const [p, g] of b.fest) x[p] = g;
  const weiter = (k: number, vor: number) => {
    if (k === b.karten.length) { if (radRuhig(x)) out.push({ art: "riesenrad", plaetze: [...plaetze] }); return; }
    for (let p = k && b.karten[k] === b.karten[k - 1] ? vor + 1 : 0; p < n; p++) {
      if (plaetze[p] !== null || fest.includes(p)) continue;
      plaetze[p] = k; x[p] = b.karten[k];
      weiter(k + 1, p);
      plaetze[p] = null; x[p] = 0;
    }
  };
  weiter(0, -1);
  return out;
}
const ZAHL = ["", "eine", "zwei", "drei", "vier", "fünf"], und = (z: (number | string)[]) => (z.length > 1 ? `${z.slice(0, -1).join(", ")} und ${z[z.length - 1]}` : String(z[0]));

function erzeuge(level: Level, rng: Rng): Draft {
  const [vorn, hinten] = pick(rng, level === 1 ? EINZELN : level === 2 ? SECHS : ZWOELF).split("+"), n = level === 2 ? 6 : 12, dreh = randInt(rng, 0, n - 1), um = coin(rng), hin = (p: number) => (((um ? -p : p) + dreh) % n + n) % n;
  const fest = (level === 1 ? [...vorn].map((z): [number, number] => [hin(nr(z)), 1]) : vorn.match(/../g)!.map((t): [number, number] => [hin(nr(t[0])), Number(t[1])])).sort((a, b) => a[0] - b[0]);
  const brett: RiesenradBrett = { art: "riesenrad", gondeln: n, karten: level === 1 ? Array<number>(Number(hinten)).fill(1) : [...hinten].map(Number), fest, ...(level === 1 ? { einzeln: true } : {}) };
  const alle = belegungen(brett), eigen = pick(rng, alle), x = radGewichte(brett, eigen), belegt = (s: RiesenradStand) => s.plaetze.flatMap((k, i) => (k === null ? [] : [i]));
  // Stufe 1: eine Gondel, die nicht in jeder Lösung besetzt ist; Stufe 2: gegenüber der festen Gruppe; Stufe 3: die schwerste Gruppe aus dem Vorrat
  const hinweis = (s: RiesenradStand, bei: boolean): string => {
    const g = radGewichte(brett, s), vor = bei ? "Bei einer Lösung " : "";
    const satz = (verb: string, rest: string, wer = "") => (bei ? `${vor}${verb} ${wer}${rest}` : "").trim();
    if (level === 1) { const p = belegt(s).find((q) => !alle.every((a) => a.plaetze[q] !== null)) ?? belegt(s)[0]; return bei ? satz("sitzt", `jemand in Gondel ${p + 1}.`) : `In Gondel ${p + 1} sitzt jemand.`; }
    if (level === 2) { const [p, w] = fest[0], q = g[(p + 3) % 6]; return q ? (bei ? satz("sitzt", `gegenüber der festen ${w} die ${q}.`) : `Gegenüber der festen ${w} sitzt die ${q}.`) : bei ? satz("bleibt", `die Gondel gegenüber der festen ${w} leer.`) : `Die Gondel gegenüber der festen ${w} bleibt leer.`; }
    const p = belegt(s).reduce((a, q) => (g[q] > g[a] ? q : a)); return bei ? satz("sitzt", `in Gondel ${p + 1} die ${g[p]}.`) : `In Gondel ${p + 1} sitzt die ${g[p]}.`;
  };
  const drei = tippDrei(alle, eigen, (s) => s, (s) => hinweis(s, false), (s) => hinweis(s, true));
  // Zerlegung der Musterlösung in Paare und Dreier (Stufe 1)
  const teile: string[] = [];
  if (level === 1) {
    const da = new Set(x.flatMap((g, i) => (g ? [i] : []))), loese = (rest: Set<number>): number[][] | null => { if (!rest.size) return []; const a = Math.min(...rest); for (const t of [[0, 6], [0, 4, 8]]) { const w = t.map((d) => (a + d) % 12); if (w.every((p) => rest.has(p))) { const r = loese(new Set([...rest].filter((p) => !w.includes(p)))); if (r) return [w, ...r]; } } return null; };
    for (const t of loese(da) ?? []) teile.push(`${t.length === 3 ? "Dreier" : "Paar"} ${und(t.map((p) => p + 1).sort((a, b) => a - b))}`);
  }
  const unterschied = Math.abs(x[0] - x[3]), haelfte = (r: number) => und(x.filter((_, i) => i % 2 === r).map((g) => (g ? String(g) : "leer")));
  return knobelAufgabe({
    frage: level === 1 ? `Im Riesenrad ${fest.length === 1 ? "sitzt schon eine Person" : `sitzen schon ${ZAHL[fest.length]} Leute`}. Setze ${ZAHL[brett.karten.length]} dazu, alle gleich schwer, sodass das Rad in jeder Stellung stehen bleibt.` : `Verteile die Gruppen auf die Gondeln, sodass das Rad in jeder Stellung stehen bleibt.${level === 3 ? " Zwei Gruppen sitzen schon fest." : brett.karten.length < 5 ? " Eine Gondel bleibt leer." : ""}`,
    regelzeile: level === 1 ? "In jede Gondel passt nur eine Person. Das leere Rad ist im Gleichgewicht." : `Die Zahl sagt, wie viele Leute in der Gruppe sind. Alle sind gleich schwer.${level === 3 ? " Fünf Gondeln bleiben leer." : ""}`,
    brett, regeln: [{ r: "riesenrad.ruhig" }], loesung: eigen, formeln: true, ablauf: { dauer: 3.6 },
    tipps: [
      level === 1 ? "Zwei Leute genau gegenüber heben sich auf. Geht es auch ohne Gegenüber?" : level === 2 ? "Vergleiche immer die zwei Gondeln, die sich gegenüberliegen. Es zählt nur, wie viel eine Seite mehr hat." : "Teile die Gruppen in zwei Teile auf, von denen jeder für sich im Gleichgewicht ist.",
      level === 1 ? "Drei Leute mit gleich großen Abständen halten das Rad auch still." : level === 2 ? "Drei gleich große Überschüsse mit gleichen Abständen heben sich auf." : "Nimm für jeden Teil nur jede zweite Gondel. Dort wirkt von zwei Gruppen gegenüber nur der Unterschied.",
      drei.tipp,
    ], ...drei.mehr,
    weg: level === 1 ? [
      { titel: "Paare", text: "Zwei Leute genau gegenüber heben sich auf." },
      { titel: "Dreier", text: "Drei Leute im Abstand von je vier Gondeln heben sich auch auf. Zwei von ihnen wiegen den dritten auf, denn", rechnung: ["2 · cos(60°) = 1"] },
      { titel: "Zusammensetzen", text: `${teile.join(". ")}.` },
    ] : level === 2 ? [
      { titel: "Gegenüber", text: "Von zwei Gruppen gegenüber wirkt nur der Unterschied." },
      { titel: "Gleiche Überschüsse", text: `Alle drei Paare brauchen denselben Unterschied, hier ${unterschied}`, rechnung: [0, 1, 2].map((i) => `${Math.max(x[i], x[i + 3])} − ${Math.min(x[i], x[i + 3])} = ${unterschied}`) },
      { titel: "Abwechseln", text: "Die schwereren Gruppen sitzen in jeder zweiten Gondel." },
    ] : [
      { titel: "Zwei Räder", text: "Jede zweite Gondel bildet ein eigenes Rad mit sechs Plätzen." },
      { titel: "Überschüsse", text: "In jedem dieser Räder sind die drei Überschüsse gleich groß und haben gleiche Abstände." },
      { titel: "Einsetzen", text: `Die ungeraden Gondeln tragen ab Gondel 1 der Reihe nach ${haelfte(0)}. Die geraden tragen ab Gondel 2 der Reihe nach ${haelfte(1)}.` },
    ],
    ...(level === 2 ? { ueberraschungen: [{ text: "Bei jedem Paar gegenüber ist der Unterschied bei dir genau {1}.", werte: [{ m: "riesenrad.unterschied" }] }] } : { ueberraschung: level === 1 ? "Mit genau einer oder genau elf Personen geht es nie. Mit jeder anderen Zahl von 2 bis 10 geht es." : "Die geraden und die ungeraden Gondeln sind immer jeweils für sich im Gleichgewicht. Das liegt daran, dass √3 kein Bruch ist." }),
  });
}
export const riesenrad = raetselBlock("knobel-per-riesenrad", erzeuge);
