// knobel-bin-wahrscheinlichster: Nur Ja oder Nein. Ein Fragebaum für verschieden wahrscheinliche Ergebnisse. Von oben halbieren ist fast gut, von unten
// bauen ist besser: Die beiden seltensten Gruppen hängen am tiefsten. In Stufe 3 kostet „Nein“ doppelt, dann stimmt auch das nicht mehr genau.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { blaetter, type FragebaumBrett, type Gabel, gesamt, kostenJe, kostenSumme } from "@schule/luecken/src/content/knobel/art-fragebaum";
import { knapp } from "@schule/luecken/src/content/knobel/knapp";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { ziffern } from "../knobel-k7-raetsel/gitterpunkte";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

// Stufe 1 und 3: Münze (Kopf : Zahl) und Rad (Felder je Farbe). Stufe 2: drei Münzen (Kopf : Zahl). Halbieren von oben und eine lange Kette scheitern in
// Stufe 1 und 2 immer.
const RAD1 = eintraege(`21311 21421 21441 21522 21531 12311 12421 12441 12522 12531 31211 31311 31322 31522 32321 32331 32411 32441 32511 32531 32611 41322 41432 41441 41522
  13211 13311 13322 13522 23321 23331 23411 23441 23511 23531 23611 14322 14432 14441 14522`);
const RAD3 = eintraege(`21211 21221 21321 21332 21421 21431 21432 21441 21521 21522 21531 21621 12211 12221 12321 12332 12421 12431 12432 12441 12521 12522 12531 12621 31221
  31321 31411 31421 31431 31432 31511 31521 31531 31611 32221 32321 32331 32332 32421 32431 32432 32441 32521 32531 32611 32621 41221 41311 41321 41322
  41331 41411 41421 41432 41441 41511 41521 41522 41531 41611 41621 13221 13321 13411 13421 13431 13432 13511 13521 13531 13611 23221 23321 23331 23332
  23421 23431 23432 23441 23521 23531 23611 23621 14221 14311 14321 14322 14331 14411 14421 14432 14441 14511 14521 14522 14531 14611 14621`);
const MUENZEN = eintraege(`212141 212151 213131 213132 213141 213151 213153 213241 213251 214141 214151 214153 215151 215153 313131 313132 313141 313151 313153 313111 313232
  313241 313251 313253 314141 314151 314153 314111 315151 315153 315111 323241 323251 324141 324151 325151 325153 414153 414111 415153 415111 411111
  515111 511111`);
type Ast = number | [Ast, Ast];
const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : a), anteil = (a: number, b: number) => `${a / ggt(a, a + b)}/${(a + b) / ggt(a, a + b)}`;

/** bester Baum, wenn Ja und Nein gleich viel kosten: immer die beiden seltensten Gruppen zusammenfassen */
function huffman(gewichte: number[]): Ast {
  const gruppen = gewichte.map((w, i): { w: number; ast: Ast } => ({ w, ast: i }));
  while (gruppen.length > 1) { gruppen.sort((a, b) => a.w - b.w); const [a, b] = gruppen.splice(0, 2); gruppen.push({ w: a.w + b.w, ast: [b.ast, a.ast] }); }
  return gruppen[0].ast;
}
/** bester Baum bei verschiedenen Kosten, über alle Teilmengen */
function besterBaum(w: number[], ja: number, nein: number): Ast {
  const voll = (1 << w.length) - 1, summe: number[] = [0], wert: number[] = [], ast: Ast[] = [];
  for (let m = 1; m <= voll; m++) {
    const tief = 31 - Math.clz32(m & -m);
    summe[m] = summe[m & (m - 1)] + w[tief];
    if (!(m & (m - 1))) { wert[m] = 0; ast[m] = tief; continue; }
    wert[m] = Infinity;
    for (let a = (m - 1) & m; a; a = (a - 1) & m) { const c = wert[a] + wert[m ^ a] + ja * summe[a] + nein * summe[m ^ a]; if (c < wert[m]) { wert[m] = c; ast[m] = [ast[a], ast[m ^ a]]; } }
  }
  return ast[voll];
}
function alsGabeln(ast: Ast, n: number): Gabel[] {
  const out: Gabel[] = [], geh = (a: Ast): number => { if (typeof a === "number") return a; const p = geh(a[0]), q = geh(a[1]); out.push([p, q]); return n + out.length - 1; };
  geh(ast);
  return out;
}

function erzeuge(level: Level, rng: Rng): Draft {
  type Ergebnis = FragebaumBrett["ergebnisse"][number];
  let roh: Ergebnis[], quelle: string;
  if (level === 2) {
    const z = ziffern(pick(rng, MUENZEN)), muenzen = shuffle(rng, [0, 2, 4].map((i): [number, number] => (coin(rng) ? [z[i], z[i + 1]] : [z[i + 1], z[i]]))), art = muenzen.map(([a, b]) => anteil(a, b));
    roh = muenzen.reduce((v: Ergebnis[], m) => v.flatMap((e) => m.map((x, i) => ({ name: e.name + "KZ"[i], gewicht: e.gewicht * x }))), [{ name: "", gewicht: 1 }]);
    const teiler = roh.reduce((g, e) => ggt(g, e.gewicht), 0);
    roh = roh.map((e) => ({ ...e, gewicht: e.gewicht / teiler }));
    quelle = `Drei Münzen: Kopf (K) kommt bei der ersten mit ${art[0]}, bei der zweiten mit ${art[1]}, bei der dritten mit ${art[2]}.`;
  } else {
    const [k, z, ...felder] = ziffern(pick(rng, level === 1 ? RAD1 : RAD3)), farben = (["rot", "gelb", "blau"] as const).map((farbe, i) => ({ farbe, zeichen: "RGB"[i], zahl: 0 }));
    shuffle(rng, farben).forEach((f, i) => { f.zahl = felder[i]; });
    roh = [["K", k] as const, ["Z", z] as const].flatMap(([m, w]) => farben.map((f): Ergebnis => ({ name: m + f.zeichen, gewicht: w * f.zahl, farbe: f.farbe })));
    quelle = `KR heißt Kopf und Rot: Münze (Kopf mit ${anteil(k, z)}) und Rad mit ${felder.reduce((a, b) => a + b, 0)} Feldern (${farben.map((f) => `${f.zahl} ${f.farbe}`).join(", ")}).`;
  }
  const ergebnisse = roh.map((e, i) => ({ e, i })).sort((a, b) => b.e.gewicht - a.e.gewicht || a.i - b.i).map(({ e }) => e), n = ergebnisse.length, name = (i: number) => ergebnisse[i].name;
  const brett: FragebaumBrett = { art: "fragebaum", ergebnisse, ...(level === 3 ? { minuten: [1, 2] as [number, number] } : {}) }, gewichte = ergebnisse.map((e) => e.gewicht);
  const gabeln = alsGabeln(level === 3 ? besterBaum(gewichte, 1, 2) : huffman(gewichte), n), N = gesamt(brett), summe = kostenSumme(brett, gabeln), kosten = kostenJe(brett, gabeln)!, ziel = Math.ceil((100 * summe) / N) / 100;
  const paar = gabeln.filter((g) => g.every((x) => x < n)).sort((p, q) => gewichte[p[0]] + gewichte[p[1]] - gewichte[q[0]] - gewichte[q[1]])[0], jaSeite = blaetter(n, gabeln, gabeln[n - 2][0]).sort((a, b) => a - b).map(name);
  const wort = level === 3 ? ["Minute", "Minuten"] : ["Frage", "Fragen"];
  return knobelAufgabe({
    frage: level === 3 ? `Lea kennt das Ergebnis. „Ja“ antwortet sie nach 1 Minute, „Nein“ erst nach 2. Baue einen Fragebaum, mit dem du im Mittel nach höchstens ${knapp(ziel)} Minuten alles weißt.`
      : `Lea kennt das Ergebnis und antwortet nur mit Ja oder Nein. Baue einen Fragebaum, mit dem du im Mittel nach höchstens ${knapp(ziel)} Fragen alles weißt.`,
    regelzeile: `${quelle} Zwei Gruppen antippen: Eine Frage trennt sie.`,
    brett, regeln: [{ r: "fragebaum.mittel", ziel }], loesung: { art: "fragebaum", gabeln }, formeln: true, ablauf: { dauer: 4 },
    tipps: level === 3 ? [
      "Wie lange dauert es bis zum häufigsten Ergebnis, wie lange bis zum seltensten? Muss das gleich lang sein?",
      "Auf der Seite „Nein“ zählt jede Frage doppelt. Lege dorthin die kleinere Gruppe, aber lass die Seiten nicht zu ungleich werden.",
      `Bei einer Lösung liegt nach der allerersten Frage bei „Ja“ genau ${jaSeite.length > 1 ? "diese Gruppe" : "dieses Ergebnis"}: ${jaSeite.join(", ")}.`,
    ] : [
      "Welches Ergebnis darf viele Fragen kosten, welches nur wenige?",
      "Fang unten an: Was selten ist, darf tief im Baum stecken. Fasse Seltenes zusammen und behandle es wie ein einziges Ergebnis.",
      `Bei einer Lösung trennt die unterste Frage ${name(paar[0])} von ${name(paar[1])}.`,
    ],
    weg: [
      ...(level === 3 ? [
        { titel: "Ungleiche Seiten", text: "Zwei gleich große Seiten sind hier nicht das Beste. „Nein“ kostet doppelt, also gehört dorthin weniger als die Hälfte." },
        { titel: "Kosten zählen", text: "Jede Frage kostet so oft 1 Minute, wie „Ja“ vorkommt, und so oft 2, wie „Nein“ vorkommt. Tausche, bis es nicht kürzer wird." },
      ] : [
        { titel: "Jede Frage zählt", text: "Eine Frage wird so oft gestellt, wie ein Ergebnis unter ihr vorkommt. Die mittlere Fragenzahl ist deshalb die Summe aller Gruppen, die du bildest." },
        { titel: "Kleine Gruppen zuerst", text: "Diese Summe bleibt klein, wenn du immer die beiden seltensten Gruppen zusammenfasst." },
      ]),
      { titel: "Ein Baum", text: "So viele " + (level === 3 ? "Minuten" : "Fragen") + " braucht dann jedes Ergebnis:", rechnung: ergebnisse.map((e, i) => ({ e, c: kosten[i] })).sort((a, b) => a.c - b.c).map(({ e, c }) => `${e.name}: ${c} ${wort[c === 1 ? 0 : 1]}`) },
      { titel: "Probe", text: "Im Mittel sind das:", rechnung: [`$\\frac{${summe}}{${N}} ${(100 * summe) % N ? "\\approx" : "="} ${knapp(summe / N).replace(",", "{,}")}$`] },
    ],
    ueberraschung: level === 3 ? "Beim Morsen ist es genauso: Ein Strich dauert länger als ein Punkt, und das häufige E ist nur ein Punkt."
      : level === 2 ? "Für acht Ergebnisse scheinen drei Fragen nötig. Im Mittel geht es mit weniger, weil sie verschieden wahrscheinlich sind." : "Genau so packen Computer Dateien klein: Häufiges bekommt einen kurzen Code, Seltenes einen langen.",
  });
}
export const nurJaOderNein = raetselBlock("knobel-bin-wahrscheinlichster", erzeuge);
