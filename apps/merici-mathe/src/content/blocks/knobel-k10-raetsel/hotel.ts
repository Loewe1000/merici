// knobel-zahl-periode: Das Hotel ohne Ende. In einem vollen Hotel ohne letztes Zimmer entsteht doch Platz; die Reihenfolge der Durchsagen zählt.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type HotelBrett, type HotelStand, imMuster, umzug, type Zimmermuster } from "@schule/luecken/src/content/knobel/art-hotel";
import type { Level, Rng } from "../../types";
import { type Draft, coin, pick, raetselBlock, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

/** Durchsagen (a alle, g gerade, u ungerade) = Länge des Vorlaufs und Muster, X belegt */
const VOLL = eintraege(`a·2,g+1,g·3,u+2,u+1=2...X g·3,g+2,u·3,a·2,g·2=0..X a·3,g−1,a+3,a·2,a+2=9...........X g·3,a·3,g·2,a·2,u+2=1..XXX a−1,u−1,a+3,g·2,g−1=3...X.XX a+3,a+2,a·3,a·2,g·3=0.....X
  g+1,u·2,u+2,g·3,g−1=1..X.XXX g:2,u·3,a·2,g+2,g·2=2..XX.X.X u+2,a·2,u·2,a−1,a·3=1..X u+1,a·2,u−1,u+2,a+3=5......X g−1,a+2,a+1,u+2,a·2=6.......X a·2,g·3,g:2,u·3,a−1=0.X.
  a+2,g·2,g·3,a·3,a−1=1...X a·3,u+2,g−1,g:2,g+2=6........X g+1,a−1,g·2,a·2,g−1=0..X. g−1,g·2,g+2,u+1,u+2=4..X.X.XX g+2,a+3,u+2,g−1,g·2=4.....XXX a−1,g·3,u·3,g:2,g−1=0..X.X.
  g·3,u·3,g:2,u+1,g−1=0...X.X u−1,u·3,g+2,g·3,a−1=0.X...X g·3,a−1,g+1,u·3,a+1=1..X...X g·3,g+1,a·2,u−1,a·3=1......X u·2,a·3,a+2,u−1,a−1=2...X...X u−1,a+1,u+2,a·3,g·2=2.....X.X
  a+2,u·3,g−1,u−1,a+1=3....XXX.X a+3,a·2,g+1,u−1,a·3=3........X g+1,g·2,u·3,a+1,g+2=3...XX.X.X a+2,u·2,u·3,g+1,a·3=3....X...X u+2,g·3,g+1,a−1,a+2=3....X.XXX
  a+2,g+2,a·3,u+2,a−1=4....X....X a+2,u·3,g+2,a+3,u−1=4....XX.X.X g·3,a+3,a+1,a·3,a+2=4....X.X.XX a·2,g+2,u·2,u+1,a+1=4.....X g·2,a+2,a·2,a+1,g+1=6.......X
  a−1,g−1,a·2,u·3,a+1=0..X... a·2,a−1,g·2,a+1,u·3=1..X a−1,a·2,g−1,a+2,g+2=8.....X...X u·3,a·2,u+1,a+2,a−1=1..XXX.X a·2,g−1,a−1,a·3,a+2=2...X g·2,g+1,a·2,u·3,a·3=3........X
  u+2,u−1,g+2,a·3,g+1=6........X u+2,a+3,u·3,g+1,a+1=4.....XXX.X a+2,u+1,a+1,a·2,u+2=3....X g−1,u·3,g+1,g+2,g·2=2..XX.X.X a−1,u·3,a+2,g+1,u+1=1..XXX.X
  g·3,g:2,u+2,g−1,a+3=1..X.XXX u·2,u+2,a·3,a+1,g·2=3.....X g·2,u+1,u−1,u+2,g·3=1..XXX g·2,a+2,u+2,g+1,a+3=3....XXX g·3,a·3,a+3,g:2,u·3=3.....X a·3,a−1,a+3,g−1,g+2=2....X
  g·3,u·3,u+1,u−1,u·2=0..X a−1,g+2,g−1,g:2,u·3=1.XX.X.X g+2,a·3,g·2,a+3,a·2=8.........X u·2,a·3,a+2,a·2,u+2=9...........X u−1,u·2,a+2,a·3,a+3=5.......X
  u+2,u+1,g·3,a·3,a+2=3....X.XXX a+2,a·2,a+1,u+1,g+1=4.....X a+1,a−1,g·3,a+3,g+1=4....X.X.XX u+1,a·2,g·3,a+3,u+2=5......X`);
const LUECKEN = eintraege(`g:2,u+1,a−1,a+2,g−1=1..X g+1,u·2,g−2,g:2,a−1=2...X a+1,g:2,a−2,a+2,u−2=1..XXX a+1,u+2,g−3,g:2,u−1=0..XX u+1,u+3,a+1,g:2,u−1=0X.X..X a+1,g−1,g:2,u−2,u+1=2.X.XX.X.
  a+1,u−1,g:2,u+1,u+2=0X..X.X u+1,u+2,g:2,u+3,u−1=2XX..XXX. g:2,a·3,u−1,u+1,u−2=1..XX..X u−1,a−1,g:2,g·3,u+2=0X. u·2,g:2,u+1,u−1,a−2=2..X..X u−2,u−1,a+1,a+2,g:2=0.XXX
  a−2,g:2,g·3,u·3,u+1=1...XX g:2,g+2,u·2,g−1,u−2=1.XX.X a+3,g:2,a−2,u−2,a+2=0XXX. g:2,g+2,a−1,a·2,u−2=2...XXX g−2,u·2,a+1,u−2,g:2=2..X.XX g−1,g+1,u+1,g:2,a+1=1X.XX.
  g·3,g:2,g−2,u+1,u+3=2X...XX a−1,u−1,a+3,g:2,a−2=2....X.XX a+1,g:2,a−1,g+2,u−3=2.....XXX u−2,g:2,a+3,a−1,u+1=0.X..XX a−1,u+1,u+2,g:2,u−1=1..X..XX a−2,a·2,u−1,g·2,g:2=2....XX.X
  u−1,g−1,g:2,g−2,a−2=2...X..XX u+1,g:2,u−1,a−1,g+1=2..X.X..X u·3,g:2,a−2,g−2,u+1=1...XX.X g+2,a−1,g−1,g:2,u−1=2...XX..X a+3,g:2,a+1,u−1,u+2=0.XX.X. g·3,g+1,a+1,g:2,u+1=0XX.X..
  g+2,a−1,u+1,g:2,a+1=1X.XX.X. g+2,a·3,u+1,g:2,g+1=1X.X.XX. u−2,a+2,a−1,u−1,g:2=1XX. u−1,g:2,a+2,u+2,a+1=2.XX. g+1,g:2,u+1,g−2,a+1=0XX.. a+2,u+1,u−2,g:2,a−1=1.X..X
  u−1,g:2,a·3,g+2,a+1=0.XX. g:2,u−1,u+1,u+2,g·2=0X..XX. u+2,a+1,g·3,u−1,g:2=0X..X u+2,g+1,g:2,a−1,u+1=0..XX.X a+3,a+1,a−2,a−1,g:2=1.X.XX u−1,a−2,a+1,g:2,a−1=2....XX
  g+1,g+2,g:2,g−2,a+1=2X.X.XX a−2,g·2,u−1,u+1,g:2=1...X.XX a−1,a·2,u+1,g:2,u−1=1.X..X.X a+1,u−2,g:2,u+1,g+1=1XX..XX. u·3,g:2,g−1,u+1,a+1=0.XX..X a+1,u+1,g:2,g−2,g+1=0XX..X.
  g+1,g:2,u+1,a·2,g+2=0X.XX.. u+1,g+2,g:2,g−2,u−1=0..XXX. u+1,g:2,a−1,g+1,u+2=1.X.X..X u−1,g+1,g:2,g·2,a−1=0..X.XX u−1,g:2,u·2,a+1,u+1=2.X.XX. a+1,g:2,u+1,g+2,g−1=2.XX..XX.
  g−1,g:2,a−1,a+1,u−1=0.X.XX. g+2,a−2,g:2,u+1,a−1=2..X..X.X u+1,a−2,a+3,a+1,g:2=1XXXX. a+1,u·3,u−1,u+1,g:2=2X.X..X u−2,u+1,a+1,g:2,g−1=2X.X.X..X a+2,a+1,u+1,g−1,g:2=2X..XX..X`);
/** Durchsagen = Zimmer, die frei bleiben */
const ZWEI = eintraege(`u·2,a−1,g·3,a+3,g·2,a·2= g+2,a·2,g·2,g+1,u·2,a−1= u−1,a·3,u·3,u·2,g−1,a−1= g:2,u−1,a·3,a·2,a−1,g·3= a·2,g·2,g−1,u·2,a+3,g+1= u−1,a−1,u+2,u·3,g·2,a·3= g−1,a·3,u−1,g·3,u·3,a+3=
  u·2,u+2,g+1,u·3,a·2,a·3=1 a+1,a·3,g:2,u+1,u·3,g+1=1 u·3,a·3,a+2,g+1,a−1,u+2=1 g+1,u+2,u·3,u+1,a·3,a−1=1 a·3,u+2,u−1,g−1,g+2,g·3=2 a·3,g:2,g·3,u+1,a+1,a·2=2
  g+1,a·3,a−1,a+3,u·3,a+2=12 g+1,g·3,g·2,a·3,a−1,a+1=1 g+2,a−1,u·2,a·2,g−1,g·2=3 u·2,g·2,g+2,a−1,a·2,u+1=4 g−1,u+2,a·3,g+1,u+1,g·3=12 u+2,a·3,a·2,u+1,a+1,g·3=12
  g−1,a·3,u·3,u+2,u+1,a+1=13 a−1,g+2,u+2,u+1,g·3,a·3=12 g·2,u+2,u·2,g:2,a+1,a·2=13 g+2,a·3,g·3,u+1,a+3,g+1=24 g·3,a·3,u+1,a+1,a+3,u·3=123 a+2,a+1,a+3,a·2,g·2,u·2=124
  g+2,a·3,g+1,a+1,u·3,a+2=123 a+2,a+3,g+2,g·3,a·3,u+1=126 u+1,a+3,a·3,g+2,u−1,u·3=123 g·2,a+3,u·2,u+2,g+2,a·2=126 g+1,u+2,g+2,g·3,a+3,a·3=125 g+1,a+2,g−1,a·2,u·2,g·2=124
  a+2,g+1,a·3,u+2,u·3,u−1=125 u·2,u·3,a·2,g·2,a+3,a+2=13 a·3,g:2,u·3,u+1,a·2,a+1=1 g·2,u·2,a·2,g+1,a+3,a−1=246 a·3,g−1,g·3,u−1,a+3,a−1= u·3,u+2,g+1,a·3,u−1,g:2=1
  a+3,a−1,g+1,g+2,g·3,a·3=125 g−1,a·3,u·3,g+1,g·3,u+2=1 a·3,g+1,u+1,u·3,a−1,a+2=12 u−1,u·2,a·2,g·2,g−1,a+3=246 u·3,g+2,a−1,a+3,a·3,g+1=12 g·3,g+2,u+1,u·3,a·3,a+1=2
  g·3,a·3,g:2,u+1,g+2,u+2=2 u·3,g+2,g−1,g+1,a·3,a−1=2 u·2,a−1,g·2,u·3,u+2,a·2=2 u+2,a·2,g+1,g·2,u·2,a+3=135 g−1,a·3,u·3,a−1,u+2,u−1=3 a+3,a·3,g−1,u·3,a−1,a+1=124
  u+2,g+2,g·3,u+1,a+1,a·3=24 g−1,g+2,a+1,a·2,g·2,u·2=24 a+3,u·2,g·2,a·2,u+2,a−1=126 u·2,u·3,a−1,g·2,a·2,g+2=4 u−1,a−1,a·3,u+2,u·3,g−1=3 g·2,a+1,u·2,a+3,a−1,a·2=246
  g·2,a+2,g+2,a·2,g+1,u·2=14 g·2,a·2,g+2,a+1,u·2,g−1=14 g+2,u+2,g·2,u·2,a+3,a·2=135 a·2,a+3,u·2,g·2,a·3,a+2=135 a+3,u·2,a·3,g·2,a·2,g+2=134`);

const WER: Record<string, string> = { a: "alle", g: "gerade", u: "ungerade" }, ZEIGT = 144;
/** Belegung nach einer Reihe von Durchsagen; null = Zusammenstoß. Geprüft wird bis Zimmer 48, danach wiederholt sich jedes Muster der Liste. */
const belegung = (b: HotelBrett, reihe: number[], bis = 300): Set<number> | null => { const u = umzug(b, reihe, bis); return u.fehler ? null : new Set(u.gaeste.map((g) => g[g.length - 1])); };
export function loesungen(b: HotelBrett): number[][][] {
  const reihen: number[][] = [[]], n = b.karten.length;
  for (const r of reihen) if (r.length < b.hoechstens) for (let k = 0; k < n; k++) if (!r.includes(k)) reihen.push([...r, k]);
  const ende = reihen.map((r) => belegung(b, r)), erste = (z: number) => imMuster(b.ziel, z);
  const passt = (sind: (z: number) => number) => { for (let z = 1; z <= 48; z++) if (sind(z) !== (erste(z) ? 1 : 0)) return false; return true; };
  if (b.reihen === 1) return reihen.flatMap((r, i) => (r.length && ende[i] && passt((z) => (ende[i]!.has(z) ? 1 : 0)) ? [[r]] : []));
  return reihen.flatMap((r, i) => (!r.length || !ende[i] ? [] : reihen.flatMap((q, j) => (q.length && ende[j] && !q.some((k) => r.includes(k)) && passt((z) => (ende[i]!.has(z) ? 1 : 0) + (ende[j]!.has(z) ? 1 : 0)) ? [[r, q]] : []))));
}
const ANTEIL: Record<string, string> = { "144": "das ganze Hotel", "72": "die Hälfte", "48": "ein Drittel", "96": "zwei Drittel", "36": "ein Viertel", "108": "drei Viertel", "24": "ein Sechstel", "120": "fünf Sechstel", "16": "ein Neuntel", "32": "zwei Neuntel" };
/** Anteil der belegten Zimmer in Worten, gezählt weit hinten */
const anteil = (drin: (z: number) => boolean): string => ANTEIL[Array.from({ length: ZEIGT }, (_, i) => i + 61).filter(drin).length] ?? "ein Teil";
const und = (z: number[]) => (z.length > 1 ? `${z.slice(0, -1).join(", ")} und ${z[z.length - 1]}` : String(z[0]));

function erzeuge(level: Level, rng: Rng): Draft {
  const [vorn, hinten] = pick(rng, level === 1 ? VOLL : level === 2 ? LUECKEN : ZWEI).split("="), karten = shuffle(rng, vorn.split(",").map((t) => `${WER[t[0]]} ${t[1]} ${t[2]}`));
  const frei = level === 3 ? [...hinten].map(Number) : [], vorlauf = Math.max(0, ...frei), muster: Zimmermuster = level === 3 ? { vorlauf, muster: Array.from({ length: vorlauf + 1 }, (_, i) => (frei.includes(i + 1) ? "." : "X")).join("") } : { vorlauf: parseInt(hinten, 10), muster: hinten.replace(/^\d+/, "") };
  const brett: HotelBrett = { art: "hotel", karten, hoechstens: 3, reihen: level === 3 ? 2 : 1, ...(level === 2 ? { start: muster } : level === 1 || vorlauf ? { ziel: muster } : {}) };
  const alle = loesungen(brett), kurz = Math.min(...alle.map((l) => l.flat().length)), wahl = pick(rng, alle.filter((l) => l.flat().length === kurz)), eigen = level === 3 && coin(rng) ? [wahl[1], wahl[0]] : wahl, stand = (l: number[][]): HotelStand => ({ art: "hotel", faecher: l });
  const zitat = (k: number) => `„${karten[k].replace(/ /g, "\u00a0")}“`;
  const drei = tippDrei(alle, eigen, stand, (l) => `${level === 3 ? "Für Rot liegt zuerst" : "Zuerst liegt"} ${zitat(l[0][0])}.`, (l) => `Bei einer Lösung liegt ${level === 3 ? "für Rot " : ""}${zitat(l[0][0])} zuerst.`);
  const zimmer = (reihe: number[]) => { const da = [...belegung(brett, reihe)!].sort((a, b) => a - b); return `${da.slice(0, 6).join(", ")} …`; }, teil = (reihe: number[]) => { const da = belegung(brett, reihe, 800)!; return anteil((z) => da.has(z)); };
  const farbe = (nr: number, reihe: number[]) => ({ titel: ["Rot", "Blau"][nr], text: `${reihe.map((k) => zitat(k)).join(", dann ")}. ${["Rot", "Blau"][nr]} wohnt in den Zimmern ${zimmer(reihe)}` });
  return knobelAufgabe({
    frage: level === 1 ? "Im Hotel ohne Ende ist jedes Zimmer belegt. Lege Durchsagen, sodass danach genau die markierten Zimmer frei sind." : level === 2 ? "Im Hotel ohne Ende stehen unendlich viele Zimmer leer. Lege Durchsagen, sodass danach jedes Zimmer belegt ist." : `Zwei volle Hotels ohne Ende ziehen in ein einziges leeres. Lege Durchsagen für Rot und Blau, sodass danach ${!frei.length ? "kein Zimmer frei ist" : frei.length === 1 ? `genau Zimmer ${frei[0]} frei ist` : `genau die Zimmer ${und(frei)} frei sind`}.`,
    regelzeile: `Die Karte sagt, wer umzieht und wie sich die Zimmernummer ändert. In jedes Zimmer passt nur ein Gast.${level < 3 ? " Das Muster geht ohne Ende so weiter." : ""}`,
    brett, regeln: [{ r: "hotel.passt" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 4 },
    tipps: [
      level === 1 ? "Welcher Teil der Zimmer soll am Ende frei sein? Nur Karten mit · und : ändern diesen Anteil." : level === 2 ? "Schieben allein füllt die Lücken nicht. Welche Karte rückt die Gäste enger zusammen?" : "Wie viel Platz braucht Rot, wie viel bleibt für Blau? Beide Anteile zusammen ergeben das ganze Hotel.",
      level === 1 ? "Karten mit + und − schieben nur. Wo sie in der Reihe liegen, macht aber einen großen Unterschied." : level === 2 ? "„gerade : 2“ klappt nur, wenn die halben Nummern frei sind. Dafür sorgen die anderen Karten." : `Bei einer Lösung bekommt Rot ${teil(eigen[0])} der Zimmer und Blau ${teil(eigen[1])}.`,
      drei.tipp,
    ], ...drei.mehr,
    weg: level === 3 ? [{ titel: "Anteile", text: `Rot bekommt ${teil(eigen[0])} der Zimmer, Blau ${teil(eigen[1])}. Zusammen ist das ein ganzes Hotel.` }, farbe(0, eigen[0]), farbe(1, eigen[1])] : [
      { titel: "Anteil", text: level === 1 ? (() => { const a = anteil((z) => imMuster(muster, z)); return a === "das ganze Hotel" ? "Am Ende sollen fast alle Zimmer belegt sein. Mal und geteilt braucht es dafür nicht." : `Am Ende ${a.startsWith("ein ") || a.startsWith("die ") ? "soll" : "sollen"} noch ${a} aller Zimmer belegt sein.`; })() : `Am Anfang ist ${anteil((z) => imMuster(muster, z))} aller Zimmer belegt. Die Karte „gerade : 2“ macht mehr daraus.` },
      ...eigen[0].map((k, i) => ({ titel: `Durchsage ${i + 1}`, text: `${zitat(k)}. Belegt sind dann die Zimmer ${zimmer(eigen[0].slice(0, i + 1))}` })),
    ],
    ueberraschung: level === 1 ? "Kein Gast ist ausgezogen. Trotzdem sind jetzt unendlich viele Zimmer frei." : level === 2 ? "Kein Gast ist dazugekommen. Trotzdem ist kein Zimmer mehr frei." : "Auch alle Brüche hätten in diesem Hotel Platz, jeder in einem eigenen Zimmer. Für alle reellen Zahlen reicht es nie.",
  });
}
export const hotel = raetselBlock("knobel-zahl-periode", erzeuge);
