// knobel-proz-mehr100: Die Zeitungsente. Namen unter Säulen legen; genau eine oder zwei der Meldungen sind erfunden.
import { knobelAufgabe, kommaText, bruch, legung } from "@schule/luecken/src/content/knobel";
import { entenBrett, hundertstel, meldungText, stimmt, vergleichText, type Meldung } from "@schule/luecken/src/content/knobel/bild-ente";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { reihe } from "../knobel-k5-raetsel/suche";

const NAMEN: Record<string, string> = { z: "Zoo", k: "Kino", b: "Bad", m: "Museum", e: "Eishalle" }, ART = { "+": "mehr", "-": "weniger", ".": "von" } as const;
/** „Säulen von links: Meldungen (b+20k = Bad 20 % mehr als Kino, − = weniger, . = von): Namen von links“ */
const LISTEN = [`200 150 75 60: b.20k m.200k m.75z m+150b: zmkb | 150 200 75 50: b.150k k.25m b+50z z.300k: zmbk | 60 200 40 100: b+50k m.150k m.50z k.20z: bzkm
  | 200 80 150 40: k+50b m+150b z-25m k.20m: mbzk | 125 80 100 40: k+25m b-50m z.25k k+150b: zmkb | 48 80 160 120: z+50k z-75b z+150m k-50b: mkbz
  | 100 75 40 80: b-25k m+50z k+25z k+150m: kbmz | 32 48 24 64: b+150m k.200m z.50b z.75m: mbzk | 30 120 24 45: z-20b m-75b z-20m k+50m: mbzk
  | 50 80 40 100: k+50b m.50z k+25m z-20b: kzmb | 40 48 32 96: b.20m z.150b k+100z k.300b: mzbk | 120 36 180 72: m.20z z.150b z.150k k+100m: bmzk
  | 32 120 96 48: k.200z k.300m b+150z z.50m: mbkz | 100 32 200 40: m.20z b-50z b.150m m+25k: bkzm | 45 90 60 24: z.150k b+50z m-25z b.200m: mbzk
  | 60 45 90 72: m.25z b+50z m-50b k-20b: zmbk | 150 50 100 200: m+150b m.75z k.50b b-50z: mkbz | 32 80 40 100: b+200m z+25b z+150m k-20m: kbmz
  | 160 60 30 40: b+100z z.25m m-75k b.150m: kbzm | 150 160 120 80: m+50b z-20k z+50m z-25b: kbzm | 64 72 96 32: b.50k z+50k z+200b m.25z: kmzb
  | 75 150 100 30: b.150z k-75z m.20b b+100k: kbzm | 90 24 30 60: b+50m k.300b m+150z k+50m: kzbm | 40 60 80 150: b+100z k.75b k+150z m+150k: zkbm
  | 120 90 40 30: b.75k k+200z m.75k b-25z: kmzb | 32 96 24 64: m+50z k+25m k.75b z+100b: bmkz | 24 144 120 96: k.25m k.20b z+50m m.20b: kzbm
  | 24 40 60 30: z.50k z-25b m-20z k+150b: mbkz | 180 120 90 150: k+100m m.25b z+25b k.150b: kbmz | 125 200 40 100: b+150k b.50z m+25b k-20z: mzkb`, `100 60 72 192 144: e-50k b.40m k.75z k.240b e+20b: mbezk | 64 24 96 32 160: z.200k b+150z b.60e b.400m k-80e: zmbke
  | 80 30 48 200 96: m+20b m+200k k+60e b.40z k.60b: bekzm | 120 75 64 144 150: z.60m k+125e z.80b k.120z b.200m: zmekb
  | 24 50 40 96 80: e.50z z+60k k+25e b.75m b.60e: bkemz | 120 150 48 90 32: e.75m m+150z b.125m e-40b z+150k: mbzek
  | 96 72 48 60 40: b+20m b.50e z+140k b.75z m+50k: zbemk | 240 60 180 144 36: b.20e k+300b e+300m b.60m e.75z: zmekb
  | 96 45 75 60 24: e+150b z-75e m+60e k.125e b.25m: mzkeb | 40 64 200 96 192: e-50m k.60b m+200k b-80z e.150k: bkzem
  | 120 60 192 36 50: z-40e e.120k m+60b b+140k b+200e: bemzk | 24 60 180 150 120: e+200z e.150m m-80k b.20m k+150z: bzekm
  | 90 100 200 125 60: k+25b m+60b e+100b e.160k z.150m: zbekm | 60 125 240 50 40: z.120b z.50k m+150b e+300z k.80b: zmebk
  | 40 72 90 180 48: b+50z z.120m b.40k b-20e e.125m: mbekz | 125 144 100 80 240: b-40k e+125z k.240e e-20m k+200z: mbezk
  | 96 200 50 150 80: e.40m z+20e b+300k e+60k k-75m: zmkbe | 90 120 36 192 144: m+300z m.120b z.40k m.60k m.75e: kbzem
  | 192 64 90 40 120: k+60m b.160e z+125m z-75e b+200k: bkzme | 250 150 120 60 100: e-40b z+50b k.150b z.250e m.80z: kzmeb
  | 45 30 40 120 96: e.25k e.75m z+140m z.80k b.50e: bemkz | 48 144 60 36 72: b+20e k.75m k-25z m.240e m.200b: zmekb
  | 120 72 160 90 50: z+125b k.240m z-25k b.60k k.75e: kbezm | 180 96 200 120 240: z+100k m-25z e-20k z.20b z.250e: mebkz
  | 96 60 64 45 90: z-75e m.150e k+50b z-50m k+60e: kebzm | 64 120 45 40 90: k-25b k.125m e.160m b+200m z-50k: ebzmk
  | 50 200 160 192 150: b.80m k+20b e-75m z-75m z+200e: embkz | 40 100 60 125 180: e.60k b+200e e+50m k.150m k-20z: mkezb
  | 40 120 160 144 30: e+300z e.25b k+20e m.25b e+200m: mebkz | 200 120 48 72 32: k.60b b.250z b-60e k+125m z+50m: ebzkm`, `24 125 150 75 30: z+200k b.20z e-20b z.120m k.40m: emzkb | 75 40 32 50 24: z.125k m.75e m+60k k+125e b.150z: bkezm
  | 75 40 144 50 120: z+140b m.80b z+300m k+150b e.120z: kmebz | 160 144 60 40 180: e.80z m.50b b-75k e+140m z+300m: kembz
  | 180 32 160 40 80: b.20z k+50e b.60e m+125e e.50z: mbzke | 75 50 144 120 200: e.40k b+150z k.400z e+140z m.120e: bzmek
  | 40 80 240 180 30: e.125k m-25b z+200k e.25z b-50k: bkzem | 160 120 192 96 180: m.75b k-80m e+150m z.120b k.50z: bmzke
  | 64 48 125 200 80: m.160e z-80k b-25z m.250k b+60k: zbemk | 120 96 150 80 160: m+25z z-40k m+150b k+200b e.125m: mzebk
  | 32 240 200 160 150: z.80e b+150z k.25e b.120e m.20z: mbezk | 75 50 125 64 40: b+50k z.60m b-60e k.125m k.40e: bkezm
  | 60 24 192 120 72: k.200z k-60e k.120b m+60e z-60b: bzmek | 80 180 240 30 48: b.80m z-75m b+60k m+200e b-40e: ezmkb
  | 250 150 60 100 90: b.250m e.40z m+60e k.50m b.150e: zbmek | 150 36 72 180 48: k.20z z.150e e+150m z.120b k-50e: bkezm
  | 100 200 192 160 32: e.160m b-20e z+200m k+20e z.125e: mzkeb | 75 120 100 192 40: e.300b e+60k b-60z m.60e k.25z: kezmb
  | 150 30 192 240 100: m+150e b+25z b.60m b.240e k.20m: mkzbe | 200 64 144 96 160: e.50b m+125z b.60z e+125k k.40z: mkebz
  | 60 180 75 100 24: e+125b b-40z m+140e b+150k m.200b: bmezk | 80 60 48 75 40: b-20k e.20b e.120m b-25z e+60z: zbekm
  | 90 40 50 100 60: z+150e m-50b e.20m b+150e k.150z: kembz | 60 72 144 150 120: e.120k b.25k z-40k e+200z m.50k: mzebk
  | 240 180 75 64 144: k+125b k-40e z-75e k-80z z+140m: ezmbk | 100 75 60 180 125: b.60e z.60k b.125z m.200z e+125k: kbzme
  | 144 50 40 96 200: m.240e e.80k k+300b e-20b z.50m: zbemk | 120 96 50 64 240: z.80m e.150z z.150k m+50e m.240b: mzbke
  | 144 90 40 30 200: b-20e k+60m m+300z m+125b z-25b: kmbze | 48 192 200 40 144: m.200z m-25b e.80k z-75b z+20e: zbkem`].map((l) => l.split("|").map((s) => {
  const [saeulen, meldungen, namen] = s.split(":").map((t) => t.trim());
  return { saeulen: saeulen.split(" ").map(Number), meldungen: meldungen.split(" ").map((m): Meldung => [NAMEN[m[0]], NAMEN[m[m.length - 1]], ART[m[1] as keyof typeof ART], Number(m.slice(2, -1))]), loesung: [...namen].map((n) => NAMEN[n]) };
}));

/** wahre Meldungen der Reihe nach, jede möglichst mit einem schon bekannten Namen */
function kette(wahr: readonly Meldung[], wert: (name: string) => number): string[] {
  const offen = [...wahr], da = new Set<string>(), saetze: string[] = [];
  while (offen.length) {
    const i = Math.max(0, offen.findIndex(([a, b]) => da.has(a) || da.has(b))), m = offen.splice(i, 1)[0], [a, b, art, p] = m, neu = [a, b].filter((n) => !da.has(n));
    saetze.push(`${p} % ${art === "von" ? "von" : `${art} als`} ${wert(b)} sind ${wert(a)}${neu.length ? `, also ${reihe(neu.map((n) => `${n} ${wert(n)}`))}` : ". Das passt"}.`);
    da.add(a); da.add(b);
  }
  return saetze;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const { saeulen, meldungen, loesung } = pick(rng, LISTEN[level - 1]), namen = Object.values(NAMEN).slice(0, saeulen.length), brett = entenBrett(saeulen, namen, meldungen), wert = (n: string) => saeulen[loesung.indexOf(n)];
  const gut = (m: Meldung) => stimmt(m, wert(m[0]), wert(m[1])), wahr = meldungen.filter(gut), enten = meldungen.filter((m) => !gut(m)), genannt = new Set(wahr.flatMap(([a, b]) => [a, b])), uebrig = namen.filter((n) => !genannt.has(n));
  const richtig = (["mehr", "weniger", "von"] as const).map((art): Meldung => [enten[0][0], enten[0][1], art, enten[0][3]]).find(gut)!, mal = meldungen.find((m) => m[2] === "mehr") ?? meldungen.find((m) => m[2] === "weniger") ?? meldungen[0];
  const statt = (m: Meldung) => { const soll = (hundertstel(m) * wert(m[1])) / 100; return `Erfunden ist „${meldungText(m)}“. ${m[3]} % ${m[2] === "von" ? "von" : `${m[2]} als`} ${wert(m[1])} wären ${Number.isInteger(soll) ? soll : kommaText(bruch(hundertstel(m) * wert(m[1]), 100))}, ${m[0]} hat aber ${wert(m[0])}.`; };
  return knobelAufgabe({
    frage: `Welche Säule gehört wem? ${["Drei Meldungen stimmen, eine ist erfunden.", "Vier Meldungen stimmen, eine ist erfunden.", "Drei Meldungen stimmen, zwei sind erfunden."][level - 1]}`,
    brett, regeln: [{ r: "ente.zahl", soll: wahr.length }], loesung: legung(brett, loesung), formeln: true, ablauf: { dauer: level === 3 ? 3.4 : 2.4 },
    tipps: [
      ["Schau, wer mehr hat und wer weniger. Welche Meldung stört?", "Achte auf Namen, die in mehreren Meldungen vorkommen.", "Drei Meldungen passen zusammen. Zwei stören."][level - 1],
      level === 1 ? `${mal[3]} % mehr heißt, alles und noch ${mal[3]} % dazu.` : level === 2 ? `Verwandle jede Meldung in ein Vielfaches. ${mal[3]} % ${mal[2]} ist mal ${kommaText(bruch(hundertstel(mal), 100))}.` : "Glaub probeweise einer Meldung. Welche Säulenpaare passen zu ihr?",
      level === 1 ? `${enten[0][0]} gehört unter die Säule mit ${wert(enten[0][0])}.` : `${level === 2 ? "Die Ente" : "Eine Ente"} ist die Meldung über ${enten[0][0]} und ${enten[0][1]}.`,
    ],
    weg: [
      { titel: "Meldungen, die zusammenpassen", text: kette(wahr, wert).join(" ") },
      ...(uebrig.length ? [{ titel: "Was übrig bleibt", text: `${uebrig.length === 1 ? "Bleibt" : "Bleiben"} ${reihe(uebrig.map((n) => `${n} mit ${wert(n)}`))}.` }] : []),
      { titel: enten.length > 1 ? "Die Enten" : "Die Ente", text: enten.map(statt).join(" ") },
    ],
    ueberraschung: `Die Zeitung hat sich verschrieben. Richtig wäre „${richtig[0]}: ${vergleichText(richtig)}“.`,
  });
}
export const zeitungsente = raetselBlock("knobel-proz-mehr100", erzeuge);
