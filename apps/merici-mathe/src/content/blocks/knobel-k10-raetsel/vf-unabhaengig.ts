// knobel-vf-unabhaengig: Das Gruppenfoto. Leute so zusammenstellen, dass ein Merkmal nichts über ein anderes verrät (stochastische Unabhängigkeit).
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type GruppenfotoBrett, type GruppenfotoStand, MERKMALE, paare, tafelVon, verraetNichts } from "@schule/luecken/src/content/knobel/art-gruppenfoto";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";

/** so viele Leute je Sorte (nichts, Mütze, Brille, beides, dann dieselben mit Schal) : Leute auf dem Foto, in Stufe 2 so viele wie möglich */
const RAETSEL: Record<Level, string> = {
  1: `3372:9 3467:16 4726:15 4453:9 3552:9 3736:9 3475:9 5536:15 2763:12 7445:15 5433:9 2347:9 7632:9 6752:15 7463:15 7236:12 4456:15 2756:15 5726:15 3277:9 7534:16 2267:10
    3363:9 3743:9 3537:9 6234:9 3627:15 5634:9 5546:15 6534:15`,
  2: `7345 6257 3752 4573 5237 7354 2337 4237 2743 4732 5635 5442 3654 7452 7256 5735 3237 7243 5437 2454 3662 7552 6535 3327 2575 4327 7435 2666 6345 6324`,
  3: `22030420:8 32420430:9 02132113:9 30133121:8 43020320:8 30224241:12 43023320:12 44112120:9 13123302:9 03403303:8 40440140:9 10420224:8 23240420:9 30422430:9 04422203:12
    03403033:12 04412012:8 04302223:8 01204322:8 24120230:8 40040333:9 20013323:8 10311144:9 42020421:8 11130331:8 12403202:8 03312103:8 02221312:8 33240121:12 04312204:12`,
};

/** alle Gruppen als Anzahlen je Sorte, bei denen kein Paar von Merkmalen etwas verrät; ohne genau alle mit den meisten Leuten */
function suche(vorrat: readonly number[], genau?: number): number[][] {
  const merkmale = vorrat.length === 4 ? 2 : 3, sorten = vorrat.map((_, i) => i), out: number[][] = [], rest = sorten.map((i) => vorrat.slice(i).reduce((a, b) => a + b, 0));
  let ziel = genau ?? 0;
  const tiefer = (z: number[], n: number) => {
    const i = z.length;
    if (i === vorrat.length) {
      if ((genau ? n !== genau : n < ziel) || !paare(merkmale).every((p) => verraetNichts(tafelVon(sorten.flatMap((s) => Array(z[s]).fill(s)), Array(n).fill(1), p)))) return;
      if (n > ziel) { ziel = n; out.length = 0; }
      out.push(z);
      return;
    }
    if (n + rest[i] < ziel) return;
    for (let k = 0; k <= vorrat[i] && (!genau || n + k <= genau); k++) tiefer([...z, k], n + k);
  };
  tiefer([], 0);
  return out;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const [zahlen, genauText] = pick(rng, RAETSEL[level].split(/\s+/)).split(":"), merkmale = level === 3 ? 3 : 2, genau = genauText ? Number(genauText) : undefined;
  // Merkmale tauschen und umkehren: aus „mit“ wird „ohne“
  const platz = shuffle(rng, [0, 1, 2].slice(0, merkmale)), um = Math.floor(rng() * (1 << merkmale)), sorte = (m: number) => platz.reduce((s, p, k) => s | (((m >> k) & 1) << p), 0) ^ um;
  const vorrat: number[] = Array(1 << merkmale).fill(0);
  [...zahlen].forEach((z, m) => { vorrat[sorte(m)] = Number(z); });
  const leute = shuffle(rng, vorrat.flatMap((n, m) => Array<number>(n).fill(m))), alle = suche(vorrat, genau), eigen = pick(rng, alle), anzahl = eigen.reduce((a, b) => a + b, 0);
  const brett: GruppenfotoBrett = { art: "gruppenfoto", leute, merkmale, ...(genau ? { genau } : {}) };
  const stand = (z: number[]): GruppenfotoStand => { const rest = [...z]; return { art: "gruppenfoto", drin: leute.map((m) => (rest[m]-- > 0 ? 1 : 0)) }; };
  const mit = (z: number[], maske: number) => z.reduce((s, n, m) => s + ((m & maske) === maske ? n : 0), 0), leuteText = (n: number) => (n === 1 ? "ist eine Person" : `sind ${n} Leute`);
  const satz = (z: number[]) => `${leuteText(mit(z, 1))} mit Mütze auf dem Foto, ${mit(z, 3) === 1 ? "eine davon trägt" : `${mit(z, 3)} davon tragen`} eine Brille.`;
  const { tipp, mehr } = tippDrei(alle, eigen, stand, (z) => `Bei jeder Lösung ${satz(z)}`, (z) => `Bei einer Lösung ${satz(z)}`);
  const bruch = (z: number[], p: [number, number]) => { const [a, b, c, d] = tafelVon(z.flatMap((n, m) => Array<number>(n).fill(m)), Array(anzahl).fill(1), p); return `${a}/${a + b} = ${c}/${c + d}`; };
  const [a, b, c, d] = [eigen[3], eigen[1], eigen[2], eigen[0]];
  return knobelAufgabe({
    frage: level === 3 ? `Hole genau ${genau} Leute aufs Foto. Kein Merkmal soll etwas über ein anderes verraten, bei keinem der drei Paare.` : `Hole ${level === 1 ? `genau ${genau}` : "so viele"} Leute ${level === 1 ? "" : "wie möglich "}aufs Foto. Von denen mit Mütze soll der gleiche Anteil eine Brille tragen wie von denen ohne Mütze.`,
    regelzeile: level === 3 ? "Verrät nichts heißt: Mit Mütze tragen anteilig so viele eine Brille wie ohne Mütze. Genauso bei den anderen Paaren." : "Alle vier Sorten müssen aufs Foto: beides, nur Mütze, nur Brille, nichts davon.",
    brett, loesung: stand(eigen), formeln: true, ablauf: { dauer: 2 },
    regeln: [{ r: "gruppenfoto.sorten" }, { r: "gruppenfoto.anteile" }, ...(level === 2 ? [{ r: "bestes", wert: { m: "gruppenfoto.leute" }, ziel: anzahl, richtung: "gross", satz: "Das passt mit {ist} Leuten. Es geht mit noch mehr." }] : [])],
    tipps: [
      level === 3 ? "Wie viele Leute mit Mütze könnten es sein? Bei einer krummen Zahl geht der Anteil nicht auf." : "Schau in der Tafel auf die zwei Zeilen: mit Mütze und ohne Mütze. Wie hängen sie zusammen, wenn der Anteil gleich ist?",
      [`In beiden Zeilen muss dasselbe Verhältnis stehen, zum Beispiel 1 zu 2 und 3 zu 6. Welche Verhältnisse gehen mit ${genau} Leuten?`, "In beiden Zeilen muss dasselbe Verhältnis stehen. Probier ein Verhältnis nach dem anderen und nimm davon so viele, wie da sind.", "Bring zuerst Mütze und Brille in Ordnung. Tausch dann Leute, die sich nur beim Schal unterscheiden. Die erste Tafel bleibt dabei gleich."][level - 1],
      tipp,
    ], ...mehr,
    weg: level === 3 ? [
      { titel: "Zeilen", text: `Von den ${genau} Leuten tragen ${mit(eigen, 1)} eine Mütze. Mit und ohne Mütze muss derselbe Anteil eine Brille und derselbe Anteil einen Schal tragen.` },
      { titel: "Tauschen", text: "Leute, die sich nur beim Schal unterscheiden, tauscht man so lange, bis auch die Tafeln mit dem Schal stimmen." },
      ...paare(3).map((p) => ({ titel: `${MERKMALE[p[0]].mit.slice(4)} und ${MERKMALE[p[1]].mit.slice(4)}`, text: "Die Anteile mit und ohne stimmen überein.", rechnung: [bruch(eigen, p)] })),
    ] : [
      { titel: "Gleiches Verhältnis", text: `Gleicher Anteil heißt: In beiden Zeilen steht dasselbe Verhältnis von „mit Brille“ zu „ohne Brille“. ${a === c && b === d ? `Hier steht beide Male ${a} zu ${b}.` : `Hier passen ${a} zu ${b} und ${c} zu ${d}.`}` },
      { titel: "Probe", text: `Zusammen sind es ${anzahl} Leute.${level === 2 ? " Bei mehr Leuten passt kein Verhältnis mehr." : ""}`, rechnung: [bruch(eigen, [0, 1])] },
    ],
    ueberraschung: level === 3 ? "Zu zweit verraten die Merkmale nichts. Aber wer von jemandem Mütze und Brille kennt, kann mehr über den Schal wissen als vorher." : ["Umgekehrt stimmt es jetzt auch: Unter denen mit Brille ist der Anteil mit Mütze genauso groß wie unter denen ohne Brille.", "Die Brille verrät jetzt auch nichts über die Mütze. Unabhängig sind zwei Merkmale immer in beide Richtungen."][level - 1],
  });
}

export const vfUnabhaengig = raetselBlock("knobel-vf-unabhaengig", erzeuge);
