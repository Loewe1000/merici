// knobel-unabhaengig-tafel: Zwei Ringe. In jeder Stellung soll der Anteil von Blau hinter Rot so groß sein wie im ganzen Ring.
// Fassungen: Rad drehen und spiegeln, bei festen Feldern ohne Anzahl auch Blau und Weiß tauschen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { blaueFelder, hinterRot, type RingradBrett, ringradLoesungen } from "@schule/luecken/src/content/knobel/art-ringrad";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock, randInt } from "../util-knobel5";
import { reihung, zahlwort } from "../knobel-k10-raetsel/fassungen";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

// je Feld: „.“ außen weiß, r außen rot; innen fest weiß oder blau: 0, 1 (außen weiß), a, b (außen rot). Hinter dem Doppelpunkt die Zahl der blauen.
// Stufe 1 und 2: „jedes zweite Feld blau“ passt nie. Stufe 3: kein Muster, das sich vor zwölf Feldern wiederholt, passt.
const LISTEN = [
  eintraege("..r.r... .r...r.. rrrrr.r. rr.rrr.r rrr...... r...r...r .r.r.r... r...rrrrr r.r.rrrr. rrr.rrr.. rrr.....rr rr.r...r.r rr..r..rr. ....b.r. ..r1..r. rrr.r0rr r0rrr.rr rr...0..r rr..1r... b.r.r.... ...rarrrr r0r.r.rrr r..rrr1rr brr.....rr rrr.r.1.r. ..r..rr.ar ...1r.r. r...r0.. r.r.rrar .rrr.brr"),
  eintraege("r.r.rr.r.r..:8 ......rrr...:4 .r.......r.r:8 r.r.r....rrr:6 rrr.r..r..r.:6 ..rrrr...rr.:4 rr...r......:8 .rrr..r...rr:4 rrrr.r....r.:2 rr...rr.r.r.:4 rrr....rrr..:8 .r...rrr.r.r:8 rr.r.r.r..r.:6 .....rrrrrr.:8 rrr......rrr:4 .r.r.r.....r:6 ....r.rr.r..:3 rrrr...r...r:8 .......rrrr.:3 r.r.rr.r.r..:4 ..r.r.r..rrr:4 r.r.rr.r.r..:2 rrrr.r....r.:4 rrr.r.r.r...:4 .....rrrrr.r:6 r...rrrr...r:8 ..rrr.r...rr:4 .rr....rrr.r:6 ....rrr..rrr:4 r.r.rr...rr.:8 rr...r...rrr:4 r....rrrr.r.:8 ..r.r..r.r..:3 r....rrrr.r.:4 ..rr..rrr.r.:8 .....rrrrrr.:2"),
  eintraege("r0r...r.r.10 r.b..1r1a... r.r..0r.r101 r.01..b0.... rr.a..br0r.1 rr1...aa...0 aa.a..br.r.0 rr.11.ra..1. r1.11.r..0.. r..010r....1 r...b0.0r.0. br....rb0... br.r01rr.a.. rr.r.1ar.b1. a...r1.1a.0. r1r0.0a.r..1 r0...0r.1.1. b.r1..r.b..0 a..0r.01r1.. rr1r0.ar.r.. a.....r.1..0 ra....ar..1. rb0.br.0br.. r1.1r1..r.00 rb....br.00. r.01r10.a... rrr.1.bra0.. rrb.0.rba..0 rrr11.rra01. rbb...rab... rba1..rrr..1"),
];
const hatGemein = (a: number, b: number): number => (b ? hatGemein(b, a % b) : a);

function erzeuge(level: Level, rng: Rng): Draft {
  const [roh, soll] = pick(rng, LISTEN[level - 1]).split(":"), n = roh.length, ab = randInt(rng, 0, n - 1), um = coin(rng), tausch = !soll && coin(rng);
  const zeichen = Array.from({ length: n }, (_, i) => roh[(((um ? -i : i) + ab) % n + n) % n]), drin = (z: string) => ("0a".includes(z) ? 0 : "1b".includes(z) ? 1 : null);
  const brett: RingradBrett = { art: "ringrad", aussen: zeichen.map((z) => ("rab".includes(z) ? "1" : "0")).join(""), fest: zeichen.map((z) => { const f = drin(z); return f === null ? "." : `${tausch ? 1 - f : f}`; }).join(""), ...(soll ? { blau: Number(soll) } : {}) };
  const alle = ringradLoesungen(brett), eigen = pick(rng, alle), rot = blaueFelder(brett.aussen).length, blau = blaueFelder(eigen).length, hinten = hinterRot(brett.aussen, eigen, 0), t = hatGemein(rot, n);
  const freie = (l: string) => blaueFelder(l).filter((i) => brett.fest[i - 1] === "."), dazu = (l: string) => { const b = blaueFelder(l).length; return `Insgesamt sind es dort ${zahlwort(b)} blaue.`; };
  const tipp = (l: string) => {
    const f = freie(l), ganz = `Bei einer Lösung sind innen insgesamt ${zahlwort(blaueFelder(l).length)} Felder blau.`;
    if (f.length < 2) return ganz;
    if (level === 1) return `Bei einer Lösung ist innen Feld\u00a0${f[0]} blau. ${dazu(l)}`;
    const k = level === 2 ? Math.min(4, f.length - 1) : Math.min(2, f.length - 1), teil = f.slice(0, k);
    return `Bei einer Lösung ${teil.length === 1 ? `ist innen Feld\u00a0${teil[0]}` : `sind innen die Felder ${reihung(teil)}`} blau.${level === 3 ? ` ${dazu(l)}` : ""}`;
  };
  return knobelAufgabe({
    frage: `Male innen ${soll ? `genau ${zahlwort(Number(soll))} ` : level === 1 ? "einige " : ""}Felder blau, sodass Rot nichts über Blau verrät, egal wie weit der innere Ring gedreht wird.`,
    regelzeile: "Hinter Rot muss der Anteil von Blau immer so groß sein wie im ganzen Ring.",
    brett, regeln: [{ r: "ringrad.schweigt" }], loesung: { art: "ringrad", innen: eigen }, formeln: true, ablauf: { dauer: 4 },
    tipps: [
      "Ist es in einer Stellung richtig, wie viele blaue Felder müssen es dann in jeder anderen Stellung hinter Rot sein?",
      ["Verschwindet beim Drehen ein blaues Feld hinter Rot, muss ein anderes kommen. Probiere Muster, die sich wiederholen.", "Geht beim Drehen ein blaues Feld, muss ein anderes kommen. Probiere Muster, die sich nach 2, 3, 4 oder 6 Feldern wiederholen.", "Ein Muster, das sich wiederholt, passt hier nicht. Bilde Gruppen, von denen jede für sich immer gleich oft hinter Rot liegt."][level - 1],
      tipp(eigen),
    ],
    tippJeLoesung: alle.map((l) => ({ loesung: { art: "ringrad" as const, innen: l }, tipp: tipp(l) })),
    weg: [
      { titel: "Zählen", text: `Sind innen ${blau} Felder blau, dann ${hinten === 1 ? "muss" : "müssen"} hinter den ${rot} roten in jeder Stellung genau ${hinten} ${hinten === 1 ? "blaues" : "blaue"} liegen, denn`, rechnung: [`$\\frac{${hinten}}{${rot}}=\\frac{${blau}}{${n}}$`] },
      { titel: "Ausgleichen", text: `Beim Weiterdrehen muss für jedes blaue Feld, das hinter Rot verschwindet, ein anderes nachrücken.${level === 3 ? " Das gelingt mit Gruppen, die sich jede für sich ausgleichen und zusammen zu den festen Feldern passen." : t > 1 ? " Regelmäßige Muster schaffen das am leichtesten." : ""}` },
      { titel: alle.length > 1 ? "Eine Lösung" : "Die Lösung", text: `Innen blau sind ${alle.length > 1 ? "zum Beispiel " : ""}die Felder ${reihung(blaueFelder(eigen))}.` },
    ],
    ueberraschung: ["Mathematisch heißt das: In jeder Stellung sind „rot“ und „blau“ stochastisch unabhängig.", "Welche Felder hinter Rot liegen, ändert sich mit jeder Drehung. Wie viele davon blau sind, bleibt gleich. „Rot“ und „blau“ sind in jeder Stellung stochastisch unabhängig.", "Es geht auch ohne Muster, das sich vor zwölf Feldern wiederholt. „Rot“ und „blau“ sind trotzdem in jeder Stellung stochastisch unabhängig."][level - 1],
  });
}
export const zweiRinge = raetselBlock("knobel-unabhaengig-tafel", erzeuge);
