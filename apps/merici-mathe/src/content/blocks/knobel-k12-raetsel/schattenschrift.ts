// knobel-ebene-gerade: Schattenschrift. Jedes Schattenfeld gehört zu einer Geraden in Lichtrichtung, Ballons hängen dort, wo sich Geraden beider Tageszeiten treffen.
// Fassungen: Morgen und Abend vertauscht. Alle Plätze und Lösungen rechnet der Generator aus den Zeichen neu aus.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type Ballon, hoehenAus, type SchattenBrett, schattenVon } from "@schule/luecken/src/content/knobel/art-schatten";
import { ortText } from "@schule/luecken/src/content/knobel/raum";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";
import { zahlwort } from "../knobel-k10-raetsel/fassungen";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { vektorTex } from "./raumlage";

type Feld = [number, number];
const SPALTEN = 8, ZEILEN = 7, HOCH = 4;
/** vier Ziffern: Lichtrichtungen (a, b) morgens und abends, je um 2 erhöht; dann je Ballon Feld und Höhe */
const RAETSEL: Record<Level, string> = {
  1: `3223123232341 2131053152251 2112241352463 3211331342353 3231144343542 1221321432543 3231331342353 2413603612621
    1000541652763 2333003122241 3142063252441 1213321522723 1233403412421 3110441452463 2423221312403 2112432543654
    2111322443564 3323013132251 0212301512723 3231242253264 3121263362461 1324303312321 1203321522723 3121111132153
    2333204323442 1202421512603 4243113212311 3141153232311 0212551642733 1112341552763`,
  2: `3323203213223314322432 1121521533542654733754764 1112131222242332422442533 1211221331342433542644744 3132332343352442532541552
    3231132211231321332411431 3323013023033132151242 2120321331352441452552563 2312131141151232251351 3121332342354411433521542
    2413121131141241322341 2312522533541642733 1112252443454464553563654 1202321431532613623633723 4232023112122301322411
    2313312323331404414523 0212301311422502522622703 3130263421431463531541552 2111541632642652741752 2313422432503512521622632
    3132143241321331441 3233223322412423631 3132044133231321431 1223302313321422513 3323103114212222241321332 0201422432442622632642733
    1211131332353444533553644 3141222232331431531 0111531562642652662753762 3332003013023103203321421`,
  3: `3332003013023102114123201223301401 2332003013023103132203231241 3242003013023033142202242342401 3342013023222251351431441451
    0212261361421461522623633643653 3242003042102142201211221231242 2333224324402412422432451 3242152252352411421431441
    3242003013023033142202242342401 1112241421452461532542552562641652 1323211221231241251322333442 1202462562662723733743753
    2120241362421431441451461562641 4232123133143153322361461521561 3132131142232242252311321342351531 2313251351402412422432451
    1311311321331341351411511633733 1323151251302312322332351 2333024124202212222232251 0212201211221231241301401442643
    1113211221231241251311411533633 1112341521552561632642652662741752 3332014113133224233311321333411511 2123311321331341351411433511533
    3323224324402412422432451 1113311321331341351411511633733 3132131142232242252311321342351531 2321511521531541551611633711733
    2332413423451522551631641651 3323051102112122132151251`,
};
const nr = ([x, y]: Feld): number => y * SPALTEN + x;

/** alle Plätze (Feld und Höhe), an denen ein Ballon morgens und abends ins Zeichen trifft */
function plaetzeZu(sonnen: [Feld, Feld], zeichen: [Set<number>, Set<number>]): Ballon[] {
  const out: Ballon[] = [];
  for (let x = 0; x < SPALTEN; x++) for (let y = 0; y < ZEILEN; y++) for (let h = 1; h <= HOCH; h++) if (sonnen.every((s, i) => { const p = schattenVon([x, y, h], s); return p[0] >= 0 && p[0] < SPALTEN && p[1] >= 0 && p[1] < ZEILEN && zeichen[i].has(nr(p)); })) out.push([x, y, h]);
  return out;
}
/** alle Mengen aus genau n Plätzen mit verschiedenen Feldern, die beide Zeichen ganz treffen */
function alleLoesungen(plaetze: readonly Ballon[], sonnen: [Feld, Feld], zeichen: [Set<number>, Set<number>], n: number): Ballon[][] {
  const ziele = [...[...zeichen[0]], ...[...zeichen[1]].map((z) => z + 100)], trifft = plaetze.map((p) => sonnen.map((s, i) => nr(schattenVon(p, s)) + 100 * i)), out: Ballon[][] = [];
  const weiter = (gewaehlt: number[], raus: Set<number>) => {
    const offen = ziele.filter((z) => !gewaehlt.some((k) => trifft[k].includes(z))), rest = n - gewaehlt.length, frei = plaetze.map((_, k) => k).filter((k) => !raus.has(k) && !gewaehlt.some((g) => g === k || (plaetze[g][0] === plaetze[k][0] && plaetze[g][1] === plaetze[k][1])));
    if (Math.max(offen.filter((z) => z < 100).length, offen.filter((z) => z >= 100).length) > rest) return;
    if (!rest) { out.push(gewaehlt.map((k) => plaetze[k])); return; }
    // das Schattenfeld mit den wenigsten Möglichkeiten zuerst; sind alle getroffen, füllt ein beliebiger Platz auf
    const wahl = offen.length ? offen.map((z) => frei.filter((k) => trifft[k].includes(z))).reduce((a, b) => (b.length < a.length ? b : a)) : frei, zu = new Set(raus);
    for (const k of wahl) { weiter([...gewaehlt, k], zu); zu.add(k); }
  };
  weiter([], new Set());
  return out.map((l) => l.sort((a, b) => a[0] - b[0] || a[1] - b[1]));
}
const platz = ([x, y, h]: Ballon): string => `${ortText([x, y])}, Höhe ${h}`, licht = (wann: string, s: Feld): string => `$\\text{${wann}}\\quad ${vektorTex([...s, -1])}$`;

function erzeuge(level: Level, rng: Rng): Draft {
  const roh = pick(rng, RAETSEL[level].split(/\s+/)), z = [...roh].map(Number), um = coin(rng), sonnen = [[z[0] - 2, z[1] - 2], [z[2] - 2, z[3] - 2]] as [Feld, Feld];
  if (um) sonnen.reverse();
  const eine = Array.from({ length: (z.length - 4) / 3 }, (_, i) => z.slice(4 + 3 * i, 7 + 3 * i) as Ballon), n = eine.length;
  const zeichen = sonnen.map((s) => new Set(eine.map((p) => nr(schattenVon(p, s))))) as [Set<number>, Set<number>], felder = zeichen.map((m) => [...m].sort((a, b) => a - b).map((i): Feld => [i % SPALTEN, Math.floor(i / SPALTEN)])) as [Feld[], Feld[]];
  const plaetze = plaetzeZu(sonnen, zeichen), alle = alleLoesungen(plaetze, sonnen, zeichen, n), eigen = pick(rng, alle), stand = (l: Ballon[]) => ({ art: "schatten" as const, hoehen: hoehenAus(SPALTEN, ZEILEN, l) });
  const brett: SchattenBrett = { art: "schatten", spalten: SPALTEN, zeilen: ZEILEN, hoch: HOCH, sonnen, zeichen: felder, ...(level === 3 ? { wenigste: n } : { ballons: n }) };
  // Plätze, die in jeder Lösung vorkommen; gibt es einen, steht er im Tipp. Am liebsten einer, der ein Schattenfeld als einziger trifft
  const immer = plaetze.filter((p) => alle.every((l) => l.some((q) => q.join() === p.join()))), allein = immer.filter((p) => sonnen.some((s) => plaetze.filter((q) => nr(schattenVon(q, s)) === nr(schattenVon(p, s))).length === 1));
  const tippPlatz = (l: Ballon[]) => (allein[0] ?? immer[0] ?? l[0]), haengt = (l: Ballon[]) => { const [x, y, h] = tippPlatz(l); return `hängt ein Ballon über ${ortText([x, y])} auf Höhe ${h}.`; };
  const { tipp, mehr } = tippDrei(alle, eigen, stand, (l) => `Bei ${alle.length === 1 ? "der" : "jeder"} Lösung ${haengt(l)}`, (l) => `Bei einer Lösung ${haengt(l)}`), beispiel = tippPlatz(eigen);
  const schneiden = `Zu jedem Schattenfeld gehört eine Gerade, auf der der Ballon hängen muss. Ein Ballon kann nur dort hängen, wo sich eine Gerade von morgens und eine von abends schneiden. Dafür gibt es hier ${plaetze.length} Plätze.`, liste = eigen.map(platz).join("\n");
  const groesste = Math.max(...felder.map((f) => f.length)), zusammen = felder[0].length + felder[1].length;
  return knobelAufgabe({
    frage: `Hänge ${level === 3 ? "so wenige Ballons wie möglich" : `${zahlwort(n)} Ballons so`} auf, dass ihre Schatten morgens und abends genau die gezeigten Zeichen auf den Boden werfen.`,
    regelzeile: `Tippst du mehrmals auf ein Feld, steigt der Ballon, bis Höhe ${HOCH}. Die Pfeile zeigen, wohin das Licht läuft.`,
    brett, loesung: stand(eigen), formeln: true, ablauf: { dauer: 3 },
    regeln: [{ r: "schatten.zeichen" }, level === 3 ? { r: "schatten.wenig", weiter: true } : { r: "schatten.zahl" }],
    tipps: [
      "Such dir ein Schattenfeld von morgens. Wo überall könnte der Ballon hängen, der diesen Schatten wirft?",
      level === 3 ? "Bestimme zuerst alle Plätze, an denen ein Ballon morgens und abends ins Zeichen trifft. Manche Schattenfelder haben nur einen einzigen Platz, dort musst du anfangen."
        : "Geh vom Schatten Schritt für Schritt schräg zur Sonne zurück. Der Ballon hängt dort, wo sich ein Strahl von morgens mit einem Strahl von abends trifft.",
      tipp,
    ], ...mehr,
    weg: [
      { titel: "Lichtstrahlen", text: "Die Sonnenstrahlen haben diese Richtungen.", rechnung: [licht("morgens", sonnen[0]), licht("abends", sonnen[1])] },
      { titel: "Schnittpunkte", text: schneiden },
      level === 3 && allein.length ? { titel: "Sichere Plätze", text: `Zu manchen Schattenfeldern passt nur ein Platz. Dort hängt auf jeden Fall ein Ballon:\n${allein.map(platz).join("\n")}` }
        : { titel: "Ein Beispiel", text: `Ballon über ${ortText(beispiel.slice(0, 2))} auf Höhe ${beispiel[2]}:\nmorgens: Schatten auf ${ortText(schattenVon(beispiel, sonnen[0]))}\nabends: Schatten auf ${ortText(schattenVon(beispiel, sonnen[1]))}` },
      { titel: "Alle Ballons", text: level === 3 ? `Ein Zeichen hat ${groesste} Felder, also braucht man mindestens ${groesste} Ballons. ${n > groesste ? `Hier sind es ${n}, denn nicht jeder Ballon trifft zwei neue Felder` : "Hier genügen sie auch"}:\n${liste}` : `Feld und Höhe:\n${liste}` },
    ],
    ueberraschung: level === 1 ? "Die Höhe steckt schon in den Schatten: Je weiter der Schatten von morgens bis abends wandert, desto höher hängt der Ballon."
      : level === 2 ? `Dieselben ${zahlwort(n)} Ballons, zwei ganz verschiedene Zeichen. Nur ${plaetze.length} Plätze in der ganzen Luft kamen überhaupt infrage.`
        : `Die beiden Zeichen haben zusammen ${zusammen} Felder, und ${zahlwort(n)} Ballons genügen. In der ganzen Luft kamen nur ${plaetze.length} Plätze infrage.`,
  });
}
export const schattenschrift = raetselBlock("knobel-ebene-gerade", erzeuge);
