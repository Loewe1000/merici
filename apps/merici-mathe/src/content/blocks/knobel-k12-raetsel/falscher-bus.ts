// knobel-normal-oder-expo: Immer der falsche Bus. Zwei Linien fahren gleich oft; wer die längeren Lücken vor sich hat, kommt öfter zuerst.
// Fassungen: Uhr um jede der zwölf Stellen weiterdrehen (spiegeln geht nicht, die Lücke liegt immer vor dem Bus).
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type BusringBrett, busringLoesungen, luecken, minutenVon, schulplan, wartezeit } from "@schule/luecken/src/content/knobel/art-busring";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock, randInt } from "../util-knobel5";
import { reihung, zahlwort } from "../knobel-k10-raetsel/fassungen";
import { teilTipp } from "../knobel-k10-raetsel/teil-tipp";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

/** Quadrate der Lücken in Minuten, gleiche Lücken zusammengefasst, damit die Summe aufs Handy passt */
const quadrate = (l: number[]) => [...new Set(l)].sort((a, b) => b - a).map((x) => { const n = l.filter((y) => y === x).length; return `${n > 1 ? `${n}\\cdot ` : ""}${x * 5}^2`; }).join("+");

// 12 Plätze ab Minute 0 (r, b fest, x gesperrt) : Fahrten je Linie. Stufe 2: Wartezeit höchstens. Stufe 3: Zähler/Nenner des Anteils, Fahrzeit Rot-Blau in Plätzen
const LISTEN = [
  eintraege("..r.rr.....r:4 r..r........:2 ....rrr.r...:4 ..rr........:2 ....r.r.....:2 r....rr.....:3 .....r.....r:2 .r.r....r...:3 rr..r.......:3 ........rr.r:3 ....r.....rr:3 r..rr.....r.:4 .......r...r:2 ..rrr......r:4 r.r..r......:3 ....r......r:2 .r.....rr.r.:4 ....r...rr..:3 r..r.r.....r:4 .....rrr....:3 .......r..rr:3 r.r.r.....r.:4 .r.r.....r..:3 r....rr.r...:4 .r...r.....r:3 .r..r.r.....:3 ....r.rr....:3 .....r.rr..r:4 rr...r......:3 .rrrr.......:4"),
  eintraege("....xr.b....:3:6.5 .....r.x.b..:3:6.5 .....b..r.x.:3:6.5 .b.xr.......:3:6.5 ...r.b....x.:3:6.5 x.....b...r.:3:6.5 ...r.b....x.:4:4.5 .......b.rx.:3:7 ...b..r..x..:3:6.5 b.....xr....:3:6.5 b..x...r....:3:6.5 rb.x........:3:6.5 .r..b...x...:3:6.5 ....rx....b.:4:4.5 x.......rb..:3:6.5 .....b.r...x:3:7 b..r....x...:3:6.5 x.......br..:3:7.5 .b....r..x..:4:4.5 b......r.x..:4:4.5 .r....b.....:3:6.5 ....b..rx...:4:4.5 .x.......rb.:4:4.5 ..x......rb.:3:6.5 ...x..r...b.:3:7 .....x..r..b:4:4.5 ...bx......r:3:6.5 b..xr.......:3:6.5 ....x....b.r:3:7 ..x..r...b..:4:4.5"),
  eintraege(".....x.....r:3:3/4:4-6 xr..........:3:3/4:1-3 ..x..r......:2:5/6:3-7 ....r....x..:4:2/3:1-2 ......xr....:3:3/4:2-5 ...xr.......:4:2/3:4-5 ..r.....x...:3:3/4:3-5 .x..r.......:4:2/3:3-7 ..r..x......:4:2/3:1-5 ......x..r..:2:5/6:3-1 ....r..x....:3:3/4:3-6 .....x...r..:2:5/6:3-7 .....r......:2:3/4:3-6 ....r..x....:3:3/4:2-5 ...r.x......:4:2/3:3-5 .....x...r..:2:3/4:4-7 ..r.........:2:5/6:1-5 .x.....r....:4:2/3:2-4 .r....x.....:2:5/6:3-1 ..x.....r...:4:2/3:1-5 .....x.r....:2:3/4:1-4 .....r...x..:2:5/6:3-1 .r......x...:2:2/3:2-4 ...r......x.:4:2/3:1-3 ...rx.......:2:2/3:2-4 .....x..r...:3:3/4:1-7 ....r...x...:3:3/4:1-7 ..r..x......:2:2/3:3-5 ..xr........:2:3/4:1-7 x....r......:3:3/4:1-7"),
];
const ANTEIL: Record<number, [number, number]> = { 2: [5, 6], 3: [3, 4], 4: [2, 3] };

function erzeuge(level: Level, rng: Rng): Draft {
  const [roh, zahl, drei, vier] = pick(rng, LISTEN[level - 1]).split(":"), ab = randInt(rng, 0, 11), fest = roh.slice(ab) + roh.slice(0, ab), je = Number(zahl);
  const anteil = level === 3 ? (drei.split("/").map(Number) as [number, number]) : ANTEIL[je], soll = `${anteil[0]}/${anteil[1]}`, fahrt = level === 3 ? (vier.split("-").map(Number) as [number, number]) : null, warten = level === 2 ? Number(drei) : null;
  const brett: BusringBrett = { art: "busring", je, fest, anteil, ...(warten ? { warten } : {}), ...(fahrt ? { fahrt } : {}) }, alle = busringLoesungen(brett), eigen = pick(rng, alle), oft = `${zahlwort(je)}mal`;
  const frei = (l: string, f: "r" | "b") => minutenVon([...l].map((z, i) => (fest[i] === "." ? z : ".")).join(""), f), wer = level === 2 ? (["r", "Rot"] as const) : (["b", "Blau"] as const);
  const { tipp, mehr } = teilTipp(rng, alle, eigen, (plan) => ({ art: "busring", plan }), (l) => frei(l, wer[0]).map((m) => `fährt ${wer[1]}${level === 3 ? " am Markt" : ""} ${level === 1 && je > 2 ? "unter anderem " : ""}zur Minute\u00a0${m}`));
  const plus = (l: number[]) => `${l.map((x) => x * 5).join("+")}=${l.reduce((a, b) => a + b, 0) * 5}`, plan = (p: string) => `Rot zur Minute ${reihung(minutenVon(p, "r"))}, Blau zur Minute ${reihung(minutenVon(p, "b"))}.`, summe = (l: number[]) => l.reduce((a, b) => a + b, 0) * 5;
  const kuerze = (z: number) => { let a = z, b = 60; while (b) [a, b] = [b, a % b]; return `\\frac{${z}}{60}=\\frac{${z / a}}{${60 / a}}`; }, dort = fahrt && schulplan(eigen, fahrt), versatz = fahrt ? (fahrt[1] - fahrt[0]) * 5 : 0;
  return knobelAufgabe({
    frage: [`Setze ${zahlwort(je)} blaue Abfahrten so, dass zu zufälliger Zeit mit mindestens ${soll} Wahrscheinlichkeit zuerst ein roter Bus kommt.`, `Baue den Fahrplan so, dass zu zufälliger Zeit mit mindestens ${soll} Wahrscheinlichkeit zuerst Rot kommt und du im Mittel höchstens ${warten ? fmt(warten) : ""} Minuten wartest.`, `Baue den Fahrplan so, dass mit mindestens ${soll} Wahrscheinlichkeit am Markt zuerst Rot kommt, an der Schule zuerst Blau.`][level - 1],
    regelzeile: level === 3 ? `Bis zur Schule braucht Rot ${fahrt![0] * 5} Minuten, Blau\u00a0${fahrt![1] * 5}. Nirgends stehen zwei Busse zugleich.` : `Beide Linien fahren ${oft} pro Stunde.`,
    brett, regeln: [{ r: "busring.passt" }], loesung: { art: "busring", plan: eigen }, formeln: true, ablauf: { dauer: 4 },
    tipps: [
      "Denke nicht an die Busse, sondern an die Lücken dazwischen. In welche gerät man leicht?",
      ["Ein Bus gewinnt so viele Minuten, wie die Lücke vor ihm lang ist. Mach die Lücken vor Blau so klein wie möglich.", "Es zählt die Lücke vor einem Bus. In langen Lücken wartet man aber lange. Mach die großen Lücken möglichst gleich groß.", `Bis zur Schule rückt Blau gegen Rot ${Math.abs(versatz)} Minuten nach ${versatz > 0 ? "hinten" : "vorn"}. Welche langen Lücken wechseln dabei die Farbe?`][level - 1],
      tipp,
    ],
    ...mehr,
    weg: [
      { titel: "Lücken statt Abfahrten", text: "Zuerst kommt der Bus, in dessen Lücke man gerät. Es zählt also, wie viele Minuten vor jedem Bus frei sind, nicht wie oft er fährt." },
      { titel: fahrt ? "Fahrplan am Markt" : "Fahrplan", text: `${plan(eigen)} Die Lücken vor Rot und vor Blau sind zusammen:`, rechnung: [`$${plus(luecken(eigen, "r"))}$`, `$${plus(luecken(eigen, "b"))}$`] },
      { titel: "Anteil", text: `Rot kommt ${fahrt ? "am Markt " : ""}zuerst mit`, rechnung: [`$${kuerze(summe(luecken(eigen, "r")))}$`] },
      ...(warten ? [{ titel: "Wartezeit", text: "In einer Lücke wartet man im Mittel die halbe Länge, und lange Lücken trifft man öfter:", rechnung: [`$\\frac{${quadrate(luecken(eigen))}}{2\\cdot 60}${Number.isInteger(Math.round(wartezeit(eigen) * 1e8) / 1e6) ? "=" : "\\approx"} ${fmt(Math.round(wartezeit(eigen) * 100) / 100)}$`] }] : []),
      ...(dort ? [{ titel: "An der Schule", text: `${plan(dort)} Die Lücken vor Blau sind dort zusammen:`, rechnung: [`$${plus(luecken(dort, "b"))}$`, `$${kuerze(summe(luecken(dort, "b")))}$`] }] : []),
    ],
    ueberraschung: ["Beide Linien fahren gleich oft. Trotzdem kommt es dir vor, als führe Rot viel öfter.", "Kämen die Busse rein zufällig, wäre die Wartezeit exponentialverteilt. Du würdest dann im Mittel einen ganzen durchschnittlichen Abstand warten, nicht nur den halben.", "Es sind dieselben Busse. Nur weil Rot und Blau verschieden lange unterwegs sind, dreht sich alles um."][level - 1],
  });
}
export const falscherBus = raetselBlock("knobel-normal-oder-expo", erzeuge);
