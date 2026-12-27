// knobel-k11-gleichsteil: Die unmögliche Achterbahn. Der Zug steht vorn immer tiefer als hinten, und trotzdem liegt das Ende der Bahn höher als der Anfang.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type AchterbahnBrett, type AchterbahnStand, achterbahnLoesungen, andersherum, type Lage2 } from "@schule/luecken/src/content/knobel/art-achterbahn";
import type { Level, Rng } from "../../types";
import { ziffern } from "../knobel-k7-raetsel/gitterpunkte";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";

/** Zahl der Stützen, größte Höhe, Zuglängen, t/h = vorn tiefer/höher, u = mit einem Feld mehr unmöglich; feste Stützen (Nummer, Höhe); eine Lösung */
const RAETSEL: Record<Level, string> = {
  1: `
    662t:40:261504, 653h:0242:210421, 553t:2231:25213, 672t:0236:271605, 663h:0243:200431, 653t:0313:335104, 553h:1243:42353, 663t:1131:416105,
    672h:0426:406273, 662t:22:362514, 653h:1435:340552, 553t:1542:15502, 662h:31:405163, 672t:0235:261503, 663h:4354:521634, 653t:1323:133002,
    553h:0220:20041, 663t:1153:216003, 672h:2632:416273, 653h:3541:400512, 662h:04:405263, 663h:2243:522633, 553h:1124:41453, 663t:3243:346235,
    672h:0510:506374`,
  2: `
    863t:3251:36325114, 963h:1345:330451562, 854t:124262:32552124, 863h:4152:30141252, 973t:0345:366255104, 873h:0555:51362573, 963t:4473:265144033,
    854h:445162:30004122, 873t:3153:36515304, 973h:4376:300431562, 863t:4450:25214003, 963h:1165:310421562, 854t:015364:14540343, 863h:1124:41452563,
    973t:1556:457346215, 873h:2356:41352663, 963t:6072:255144023, 854h:031462:34114522, 873t:0454:47536425, 973h:1076:401532663, 863t:0250:25514003,
    963h:3473:310421532, 854t:132151:23151104, 973t:7183:265144013, 963t:3172:255134023, 854h:143265:44225553, 873t:2251:36225104, 973h:1221:421562673`,
  3: `
    7735tu:12:5274163, 8845hu:55:64207531, 9837hu::630741852, 9747t:2662:516730262, 9756h:2257:642037531, 6734hu:14:641752, 7735hu:51:2503614,
    8546hu:0273:24013513, 9756t:1325:135710246, 9747h:2264:252036414, 6734tu:31:257136, 8845hu:56:75308641, 8546tu:1362:13350124, 9747t:1262:525740263,
    9756h:1430:642067531, 8546hu:2271:42205531, 9747h:2164:361047425, 7735tu:33:4173062, 8845hu:72:75318642, 8546tu:5264:13550244, 9747t:0465:417630552,
    7735hu:65:2604715`,
};
const paare = (s: string) => { const z = ziffern(s); return Array.from({ length: z.length / 2 }, (_, i): [number, number] => [z[2 * i], z[2 * i + 1]]); };

function erzeuge(level: Level, rng: Rng): Draft {
  const [kopf, festText, loesungText] = pick(rng, RAETSEL[level].trim().split(/,\s+/)).split(":"), [n, hoechstens] = ziffern(kopf.slice(0, 2)), zuege = ziffern(kopf.slice(2).replace(/[thu]/g, ""));
  // von rechts gelesen oder auf den Kopf gestellt wird aus tiefer jedes Mal höher
  const quer = coin(rng), kopfueber = coin(rng), dreh = (l: Lage2): Lage2 => (quer !== kopfueber ? andersherum(l) : l);
  const vorn = dreh(kopf.includes("t") ? "tiefer" : "höher"), hoehe = (h: number) => (kopfueber ? hoechstens - h : h), eigen = ziffern(loesungText).map(hoehe);
  if (quer) eigen.reverse();
  const fest = paare(festText).map(([i, h]): [number, number] => [quer ? n - 1 - i : i, hoehe(h)]).sort((a, b) => a[0] - b[0]);
  const brett: AchterbahnBrett = { art: "achterbahn", stuetzen: n, hoechstens, fest, zuege, vorn, ...(level === 3 ? {} : { ende: andersherum(vorn) }), ...(level === 2 ? { schritt: 4 } : {}) };
  const alle = achterbahnLoesungen(brett), stand = (hoehen: number[]): AchterbahnStand => ({ art: "achterbahn", hoehen }), hinten = andersherum(vorn), [kurz, lang] = zuege;
  const frei = eigen.map((_, i) => i).filter((i) => !fest.some((f) => f[0] === i));
  const satz = (l: number[]) => { const s = [...frei].sort((a, b) => l[a] - l[b]), oben = s.at(-1)!, unten = s[0]; return `Stütze ${oben} genau ${l[oben]} hoch und Stütze ${unten} genau ${l[unten]}`; };
  const drei = tippDrei(alle, eigen, stand, (l) => `Bei jeder Lösung ist ${satz(l)}.`, (l) => `Bei einer Lösung ist ${satz(l)}.`);
  // Ketten in Fahrtrichtung: jede Stütze liegt tiefer (höher) als die davor
  const kette = (i: number): number[] => (i >= n || i < 0 ? [] : [i, ...(i + kurz < n ? kette(i + kurz) : level === 3 ? kette(i - lang) : [])]);
  const ende = n - 1, von = hinten === "höher" ? "Von hoch nach tief" : "Von tief nach hoch";
  const ketten = level < 3 ? [[...kette(ende % kurz), ...kette(0)]] : eigen.flatMap((_, i) => (i - kurz >= 0 || i + lang < n ? [] : [kette(i)])).sort((a, b) => b.length - a.length);
  return knobelAufgabe({
    frage: level === 3 ? `Zwei Züge fahren einzeln über dieselbe Bahn. Der kurze (${kurz} Felder) soll vorn immer ${vorn} stehen als hinten, der lange (${lang} Felder) vorn immer ${hinten}.`
      : `Der Zug ist ${kurz} Felder lang. Baue die Bahn so, dass er vorn immer ${vorn} steht als hinten und das Ende trotzdem ${hinten} liegt als der Anfang.`,
    regelzeile: `${level === 3 ? "Die Zuglängen sind" : "Die Zuglänge ist"} waagerecht gemessen. ${level === 3 ? "Jeder Zug" : "Der Zug"} fährt vom Anfang bis zum Ende.${level === 2 ? " Nachbarstützen unterscheiden sich höchstens um 4." : ""}`,
    brett, regeln: [{ r: "achterbahn.faehrt" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: level === 3 ? 4 : 3.4 },
    tipps: [
      level === 3 ? `Fang bei irgendeiner Stütze an und suche eine, die sicher ${vorn} liegt. Von dort wieder. Wie weit kommst du?` : "Lege den Zug in Gedanken immer wieder genau vor sich hin, vom Anfang aus. Kommst du so genau ans Ende?",
      level === 3 ? `${kurz} Felder vor geht es ${vorn === "höher" ? "aufwärts" : "abwärts"}, ${lang} Felder zurück auch. Springe so von Stütze zu Stütze, dann findest du die Reihenfolge der Höhen.`
        : `Welche Stütze muss ${vorn} sein als welche? Stütze ${kurz} ${vorn} als Stütze 0, Stütze ${kurz + 1} ${vorn} als Stütze 1 und so weiter. Hänge alles zu Ketten zusammen.`,
      drei.tipp,
    ],
    ...drei.mehr,
    weg: [
      level === 3 ? { titel: "Springen", text: `Eine Stütze liegt ${vorn}, wenn man ${kurz} Felder vor oder ${lang} Felder zurück geht.` }
        : { titel: "Der Zug vergleicht nur bestimmte Stützen", text: `Vorn ${vorn} als hinten heißt: Stütze ${kurz} liegt ${vorn} als Stütze 0, Stütze ${kurz + 1} ${vorn} als Stütze 1 und so weiter.` },
      { titel: level === 3 && ketten.length > 1 ? "Das ergibt Ketten" : "Das ergibt eine Kette", text: level === 3 ? `Solche Sprünge legen fest, welche Stütze ${vorn} liegt als die davor. ${von}:` : `Das Ende, Stütze ${ende}, liegt ${hinten} als der Anfang. Das hängt zwei Ketten aneinander. ${von}:`, rechnung: ketten.filter((k) => k.length > 1).map((k) => k.join(" → ")) },
      { titel: "Höhen dazu", text: `Es geht zum Beispiel so, von Stütze 0 bis ${ende}:`, rechnung: [`$${eigen.join("; ")}$`] },
    ],
    ueberraschung: kopf.includes("u") ? "Mit nur einem Feld mehr wäre so eine Bahn wirklich unmöglich."
      : `Auf jedem Stück von ${kurz} Feldern ${vorn === "tiefer" ? "fällt" : "steigt"} die Bahn im Durchschnitt, auf ${level === 3 ? `jedem von ${lang} Feldern` : "ganzer Länge"} ${vorn === "tiefer" ? "steigt" : "fällt"} sie.`,
  });
}

export const achterbahn = raetselBlock("knobel-k11-gleichsteil", erzeuge);
