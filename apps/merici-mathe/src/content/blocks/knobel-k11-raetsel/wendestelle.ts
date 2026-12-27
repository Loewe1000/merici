// knobel-k11-wendestelle: Das Lenkrad klemmt. Eine reine Linkskurve wird zur Schnecke, ein Wendepunkt verbindet zwei davon, und auf jeder Runde wechselt das
// Lenkrad gerade oft die Seite. Fassungen: Feld spiegeln oder drehen, Start und Ziel tauschen, die übrigen Buchstaben mischen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { kreuzung, lenkung, name, type StrasseBrett, type StrasseStand, wechselStuecke } from "@schule/luecken/src/content/knobel/art-strasse";
import type { Zelle } from "@schule/luecken/src/content/knobel/typen";
import type { Level, Rng } from "../../types";
import { type Draft, coin, pick, raetselBlock, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";
import { reihung } from "../knobel-k10-raetsel/fassungen";

// je Pfosten zwei Zeichen: 2x und 2y (ab 10 Buchstaben), Feld 8 × 6; die ersten beiden sind Start und Ziel
const LINKS = eintraege(`6b44d1030b7717 58ea4c9884d242 69d255da511a93 8a4200c11b2686 650c59ba2612e7 17a5406882c1aa cae0gc0c7a52e5 89c05bcb3055b4 b03685ec0b328a dc64b8372ce323 g477b980ece75a 0bb431ec8871b0
  d9b2g0318a86e4 e774b324686ca8 8bb3b7413619g3 315ac91c36a187 0bd868c001gc63 4996c9c19b3571 6a532a20e4c036 651ag630e3b980 e58732c21580ac 45d8c18220499a 6ad104fc1c8021 ead64359e126ab
  77140ac1acf771 d874070b4c2360 1a48cc70d83114 0389c94ba140c4 d816925c0a01bc d6eb51g1193c04`);
const EINMAL = eintraege(`e86a2065f1a89225 3c57b0b433fbf7g3 71c169bc30e7a628 e4d033096985dc70 6cdc35b71884f5c0 g0d937f5218c922b 52f187gb27a09ce5 e264d8198abcg5a2 04g75a30bae028g3 40fb90bc23g759d2 bb231ad1g861g406
  239ag1b02ag5e807 ga34827bf5c338dc 2ca004e58cca3009 03g3b008ca2b7cf7 4afb01f5c16016bc d225e690cb1b506c 145b5191fbe518ac 42g4cb18c0g94b80 514a9be613c1ea07 eb5007e0g87c13g3 247a52c808d3913a
  8c0642fce1g6a03a 61ea02g63b9cd306 g21769g7d94002b0 f2a3e76752abgc4c 04e21ad730a07cba 27c0e371d84c9c43 a0ca2009036be6d2 e46ab033eabc4761`);
const RUNDE = eintraege(`52a4acc72c57g2046b 91d5dc553c8aga40f0 38d22263dc6bb8a02c c44471b0b87c2c10g8 d0b33034e957ab7118 c2b64c3338da059a50 aad745f02a5cfc8221 fbc4c072566bf722aa fb59e09c111a5225a5 819a3b36d4e0eb00f7
  e7002af1aagc5c9246 00cb523539e279b0a7 b1d59b7377dc04g81c 401bd7fbd34693ac7a a93166e7gag36a93d1 gc6548a2f0ab505ce6 g2fa50119a3c57e6b3 a2309919dbd5g04c55 a35835fae53c529af0 b37880021c44f5288c
  1becf14761c713938a b5c939248a5c923007 d56c1227cb721bc0f8 ba5c7048a2d7e35325 69f9828cd5d1ba3754 ec3c1370e7g2378bb0`);

/** alle Wege ohne Kreuzung mit so vielen Wechseln (0 = nur links); Runden beginnen bei A, jede nur in einer Richtung */
export function wege(b: StrasseBrett, wechsel: number): number[][] {
  const n = b.pfosten.length, out: number[][] = [], q = b.pfosten, seite = (i: number, j: number, k: number) => Math.sign((q[j][0] - q[i][0]) * (q[k][1] - q[j][1]) - (q[j][1] - q[i][1]) * (q[k][0] - q[j][0]));
  const quer = (i: number, j: number, k: number, l: number) => seite(i, j, k) * seite(i, j, l) < 0 && seite(k, l, i) * seite(k, l, j) < 0;
  const weiter = (w: number[], da: number, zuletzt: number, zahl: number) => {
    if (w.length === n) {
      if (b.runde && w[1] > w[n - 1]) return;
      const s: StrasseStand = { art: "strasse", folge: b.runde ? w : w.slice(0, -1) };
      if (wechselStuecke(b, s).length === wechsel && !kreuzung(b, s)) out.push(s.folge);
      return;
    }
    const ende = w[w.length - 1];
    for (let i = 1; i < n; i++) {
      if (da & (1 << i) || (!b.runde && i === 1 && w.length < n - 1)) continue;
      const e = w.length > 1 ? seite(w[w.length - 2], ende, i) : 0, z = zahl + (zuletzt && e !== zuletzt ? 1 : 0);
      if (z > wechsel || (wechsel === 0 && e < 0)) continue;
      let frei = true;
      for (let j = 0; frei && j < w.length - 2; j++) frei = !quer(w[j], w[j + 1], ende, i);
      if (frei) weiter([...w, i], da | (1 << i), e, z);
    }
  };
  weiter([0], 1, 0, 0);
  return out;
}
/** liegt der Pfosten auf dem Rand des kleinsten Vielecks um alle? */
const aussen = (p: readonly Zelle[], i: number) => p.some((q, j) => j !== i && p.every((r, k) => k === i || k === j || (q[0] - p[i][0]) * (r[1] - q[1]) - (q[1] - p[i][1]) * (r[0] - q[0]) > 0));

function erzeuge(level: Level, rng: Rng): Draft {
  const z = [...pick(rng, level === 1 ? LINKS : level === 2 ? EINMAL : RUNDE)].map((x) => parseInt(x, 36)), roh = Array.from({ length: z.length / 2 }, (_, i): Zelle => [z[2 * i] / 2, z[2 * i + 1] / 2]);
  // Stufe 1 bleibt eine Linkskurve: Drehen ja, Spiegeln nur mit getauschtem Start und Ziel
  const quer = coin(rng), hoch = coin(rng), tausch = level === 1 ? quer !== hoch : level === 2 && coin(rng), p = roh.map(([x, y]): Zelle => [quer ? 8 - x : x, hoch ? 6 - y : y]);
  const bau = (pfosten: Zelle[]): StrasseBrett => ({ art: "strasse", pfosten, ...(level === 3 ? { runde: true as const } : {}) });
  let brett = bau(level === 3 ? shuffle(rng, p) : [p[tausch ? 1 : 0], p[tausch ? 0 : 1], ...shuffle(rng, p.slice(2))]), alle = wege(brett, level - 1);
  // nach dem Alphabet getippt soll es keine Lösung sein
  for (let k = 0; k < 5 && alle.some((w) => w.every((n, i) => i === 0 || n > w[i - 1])); k++) { brett = bau([...brett.pfosten.slice(0, 2), ...brett.pfosten.slice(3), brett.pfosten[2]]); alle = wege(brett, level - 1); }
  const { pfosten } = brett, eigen = pick(rng, alle), stand = (folge: number[]): StrasseStand => ({ art: "strasse", folge }), namen = (f: number[]) => (level === 3 ? f : [...f, 1]).map(name), liste = namen(eigen).join(", ");
  const rein = level === 1 && aussen(pfosten, 0), seiten = lenkung(brett, stand(eigen));
  /** Pfosten auf dem kürzeren der beiden Bögen einer Runde */
  const bucht = (f: number[]) => { const s = lenkung(brett, stand(f)), l = f.filter((_, i) => s[i] > 0), r = f.filter((_, i) => s[i] < 0); return (l.length < r.length ? l : r).map(name).sort(); };
  const grenze = (f: number[]) => { const s = stand(f), i = wechselStuecke(brett, s)[0], w = namen(f); return `${w[i]} und ${w[i + 1]}`; };
  const satz = (f: number[]) => { if (level === 1) return `geht es mit ${namen(f).slice(0, 3).join(", ")} los.`; if (level === 2) return `wechselt das Lenkrad zwischen ${grenze(f)}.`; const k = bucht(f); return k.length > 1 ? `biegt das Auto bei ${reihung(k)} zur einen Seite ab und sonst überall zur anderen.` : `biegt das Auto nur bei ${k[0]} zur anderen Seite ab.`; };
  const drei = tippDrei(alle, eigen, stand, (f) => `In jeder Lösung ${satz(f)}`, (f) => `Bei einer Lösung ${satz(f)}`), vorn = seiten[1] > 0 ? "links" : "rechts", hinten = vorn === "links" ? "rechts" : "links";
  return knobelAufgabe({
    frage: level === 1 ? "Das Lenkrad klemmt, das Auto kann nur noch nach links lenken. Fahre von A nach B an allen Pfosten vorbei." : level === 2 ? "Fahre von A nach B an allen Pfosten vorbei. Dabei soll das Lenkrad genau einmal die Seite wechseln." : "Baue eine geschlossene Rennstrecke durch alle Pfosten. In einer Runde soll das Lenkrad genau zweimal die Seite wechseln.",
    regelzeile: "Die Straße darf sich nicht selbst kreuzen.",
    brett, regeln: [{ r: "strasse.kreuzung" }, level === 1 ? { r: "strasse.links" } : { r: "strasse.wechsel", soll: level - 1 }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 4 },
    tipps: [
      level === 1 ? (rein ? "Fahre in Gedanken los. Welche Pfosten erreichst du nicht mehr, wenn du zu früh nach innen abbiegst?" : "B steht außen, A innen. Welche Pfosten müssen früh drankommen, damit später keiner innen zurückbleibt?") : level === 2 ? "Mit einem Wechsel hat die Straße zwei Teile, der eine biegt nur links ab, der andere nur rechts. Wo könnte die Grenze sein?" : "Es sind auch vier oder sechs Wechsel möglich, aber nie drei oder fünf. Warum?",
      level === 1 ? (rein ? "Umfahre erst die Pfosten ganz außen und zieh den Kreis dann immer enger." : "Denke rückwärts: Von B aus läuft die Straße immer enger um A herum. Vorwärts wird sie also immer weiter.") : level === 2 ? "Fahre von A und von B aus rückwärts los. Beide Enden drehen sich in eine Schnecke, dazwischen liegt das eine Stück, das sie verbindet." : "Zwei Wechsel heißt: Die Runde besteht aus einem Bogen nach links und einem nach rechts. Der innere Bogen führt wie eine Bucht tief ins Feld.",
      drei.tipp,
    ], ...drei.mehr,
    weg: level === 1 ? [
      { titel: "Eine Schnecke", text: "Wer hier nur nach links lenkt, fährt eine Schnecke gegen den Uhrzeigersinn." },
      { titel: "Richtung", text: rein ? "Hier beginnt sie außen bei A und endet innen bei B." : "Hier beginnt sie innen bei A und endet außen bei B." },
      { titel: "Reihenfolge", text: `${liste}.` },
    ] : level === 2 ? [
      { titel: "Zwei Bögen", text: "Ein Wendepunkt trennt eine Linkskurve von einer Rechtskurve. Beide Teile sind für sich ein Stück Schnecke." },
      { titel: "Die Grenze", text: `Hier lenkt das Auto erst nur nach ${vorn}, dann nur nach ${hinten}. Der Wechsel liegt zwischen ${grenze(eigen)}.` },
      { titel: "Reihenfolge", text: `${liste}.` },
    ] : [
      { titel: "Gerade viele", text: "Nach einer Runde steht das Lenkrad wieder wie am Anfang. Darum ist die Zahl der Wechsel immer gerade." },
      { titel: "Ein Bogen und eine Bucht", text: `Bei zwei Wechseln liegen alle Pfosten mit der einen Lenkrichtung hintereinander, danach alle mit der anderen. Hier ${bucht(eigen).length > 1 ? "gehören" : "gehört nur"} ${reihung(bucht(eigen))} zum kürzeren Bogen.` },
      { titel: "Reihenfolge", text: `${liste}, danach zurück zu ${namen(eigen)[0]}.` },
    ],
    ueberraschung: level === 1 ? "Eine reine Linkskurve wird hier zur Schnecke. Rückwärts gefahren ist dieselbe Straße eine reine Rechtskurve." : level === 2 ? "Die Straße hat genau einen Wendepunkt. Dort steht das Lenkrad für einen Moment gerade." : "Auf jeder geschlossenen Strecke gibt es gerade viele Wendepunkte. Drei oder fünf kann niemand bauen.",
  });
}
export const wendestelle = raetselBlock("knobel-k11-wendestelle", erzeuge);
