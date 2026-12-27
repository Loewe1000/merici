// Knobelaufgabe „Alles Ansichtssache“ (knobel-k11-gruppen): Dieselben Zahlen, andere Säulen. Es zählt nicht, wie viele Punkte in einer Säule liegen,
// sondern wie dicht. Je Eintrag die Punkte von 16 Stunden, dazu Spiegelbilder und Fassungen mit einem Punkt mehr je Stunde. Alle Lösungen sucht der Code.
import { knobelAufgabe, type KnobelRaetsel } from "@schule/luecken/src/content/knobel";
import { ersteFalsche, hoehe, type HistogrammBrett, type HistogrammStand, type Richtung, saeulenVon } from "@schule/luecken/src/content/knobel/art-histogramm";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";
import { reihung, zahlwort } from "../knobel-k10-raetsel/fassungen";
import { auswahlen, teilTipp } from "../knobel-k10-raetsel/teil-tipp";

const LISTE = [
  "0022123030310121 0203122322321100 1310002040010311 4110113030001224 2010122313111300 3013102103131400 0020322334110121 4211003121212104 0313001210013320 2000132121213110 0110333033121220 0210014420221000 0031003131001301 0420014213111113 4230010100302330 0231221231014003 1113214100323210 0304041010312112 2210020123211130 0231011111010321 3121102222003430 1120020103213001 3301111100140330 0300420320132121 1220023213311210 0040104100323101 0410322220211123 1403103011444000",
  "2123031102140112 4020121103221113 2121413111012220 1132331411121323 3231214014221141 3411221133210224 2220311202002430 1212023113122120 2002040111000122 0134120104112103 2232200121231021 3302210101142121 1222111200342210 1221021112322202 1133143212213131 0402400032211122 2110231113201141 0132043111111203 4021111140121311 3133012424111123 3012102013231401 0033212222002203 3120211133300112 2202111241110303 2121341111011320 3220230021030222 1340101023121041 0122221122101421",
  "1020023210332332 0200231111114232 3100042111313431 1100411411202134 0221220320314102 3011014014132122 0211200242220204 0112320122011332 0123030012330132 0212022221014223 0130312114011123 0002200041121214 0230000043432313 1110220100323132 1100021202124321 1010014301331421 1010021422114222 0003003320132140 2000320221023422 0000041331300244 1100402223023241 0101222212211213 0002430212012441 0203142200121142 1111020122033012 0002114131022032 0003024010040223 0402220103320143",
];
const N = 16;
/** alle Einteilungen, die von links nach rechts passen; bei genau = null die mit den meisten Säulen */
function einteilungen(daten: number[], richtung: Richtung, genau: number | null): number[][] {
  if (genau) return auswahlen(N - 1, genau - 1).map((g) => g.map((x) => x + 1)).filter((g) => ersteFalsche(richtung, saeulenVon(daten, g)) < 0);
  let beste: number[][] = [];
  const geh = (g: number[]) => {
    const s = saeulenVon(daten, g);
    if (s.length > 1 && ersteFalsche(richtung, s) < 0) { if (s.length > (beste[0]?.length ?? 0) + 1) beste = [g]; else if (s.length === (beste[0]?.length ?? 0) + 1) beste.push(g); }
    // nur weiter, wenn die fertigen Säulen schon passen
    if (g.length > 1 && ersteFalsche(richtung, s.slice(0, -1)) >= 0) return;
    for (let x = (g[g.length - 1] ?? 0) + 1; x < N; x++) geh([...g, x]);
  };
  geh([]);
  return beste;
}
const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : a), bruch = (p: number, q: number) => { const g = ggt(p, q); return q === g ? `${p / g}` : `${p / g}/${q / g}`; };
const komma = (x: number) => String(Math.round(x * 100) / 100).replace(".", ","), rund = (x: number) => (Number.isInteger(x * 100) ? "=" : "≈");

function erzeuge(level: Level, rng: Rng): Draft {
  const roh = [...pick(rng, LISTE[level - 1].split(" "))].map(Number), kipp = coin(rng), hoechste = Math.max(...roh), genau = level === 1 ? 3 : level === 2 ? 4 : null;
  // gespiegelt; Stufe 1 und 2 auch mit einem Punkt mehr je Stunde, Stufe 3 auch umgekehrt: aus viel wird wenig
  const fassung = (kehr: boolean) => {
    const daten = (kipp ? [...roh].reverse() : roh).map((x) => (level < 3 ? x + Number(kehr) : kehr ? hoechste - x : x)), richtungen: Richtung[] = level === 1 ? ["auf", "ab"] : level === 2 ? ["gleich"] : [kipp === kehr ? "auf" : "ab"];
    return { daten, richtungen, je: richtungen.map((r) => einteilungen(daten, r, genau)) };
  };
  const neu = fassung(coin(rng)), { daten, richtungen, je } = level === 3 && neu.je[0].length > 4 ? fassung(false) : neu;
  const brett: HistogrammBrett = { art: "histogramm", daten, bilder: richtungen.map((richtung) => ({ richtung, ...(genau ? { saeulen: genau } : {}) })) };
  const eigen = je.map((l) => pick(rng, l)), beste = eigen[0].length + 1, anzahl = daten.reduce((a, b) => a + b, 0);
  const stand = (grenzen: number[][]): HistogrammStand => ({ art: "histogramm", grenzen }), steigt = richtungen[0] === "auf";
  // Stufe 1: der Tipp nennt nur die Grenzen oben, unten genügt eine Lösung
  const alle: number[][][] = level === 1 ? je[0].map((o) => [o, eigen[1]]) : je[0].map((g) => [g]);
  const { tipp, mehr } = teilTipp(rng, alle, eigen, stand, ([g]) => {
    if (level === 1) return [`liegen die Grenzen oben bei ${g[0]} und ${g[1]}`];
    if (level === 2) return g.map((x) => `liegt eine Grenze bei ${x}`);
    return [steigt ? `geht die letzte der ${zahlwort(beste)} Säulen von ${g[g.length - 1]} bis ${N}` : `geht die erste der ${zahlwort(beste)} Säulen von 0 bis ${g[0]}`];
  });
  const s = eigen.map((g) => saeulenVon(daten, g)), vier = saeulenVon(daten, [4, 8, 12]).map((x) => x.punkte), rechnung = (i: number) => s[i].map((x) => `Stunde ${x.von} bis ${x.bis}:\n${x.punkte} : ${x.bis - x.von} ${rund(hoehe(x))} ${komma(hoehe(x))}`).join("\n"), h = bruch(anzahl, N);
  const PUNKT = "Jeder Punkt ist ein neuer Follower", HOEHE = "Höhe einer Säule = Punkte : Stunden", REGEL: KnobelRaetsel["regeln"] = [{ r: "histogramm.ziel" }, ...(level === 3 ? [{ r: "histogramm.beste", beste, weiter: true }] : [])];
  const [hin, her, rand] = steigt ? ["rechts", "links", "letzte"] : ["links", "rechts", "erste"];
  return knobelAufgabe({
    frage: ["Fasse die 16 Stunden zweimal zu drei Säulen zusammen: oben jede höher als die davor, unten jede niedriger als die davor.", "Ein Kanal hat 16 Stunden lang neue Follower gezählt. Fasse die Stunden zu vier Säulen zusammen, alle genau gleich hoch.", `Ein Kanal hat 16 Stunden lang neue Follower gezählt. Fasse die Stunden zu möglichst vielen Säulen zusammen, jede ${steigt ? "höher" : "niedriger"} als die davor.`][level - 1],
    regelzeile: `${HOEHE}\n${PUNKT}${level === 1 ? " eines Kanals" : ""}.${level === 2 ? "" : " Keine Säule darf leer sein."}`,
    brett, regeln: REGEL, loesung: stand(eigen), formeln: true, ablauf: { dauer: 3.8 },
    tipps: [
      ["Wo liegen die Punkte dicht, wo dünn? Hoch wird eine Säule, wenn viele Punkte auf wenig Breite liegen.", "Stelle dir eine einzige Säule über alle 16 Stunden vor. Wie hoch ist sie?", `Die ${rand} Säule muss die höchste sein. Welches Stück am ${steigt ? "rechten" : "linken"} Rand ist dicht genug?`][level - 1],
      ["Fang mit der höchsten Säule an, oben ganz rechts, unten ganz links. Sie braucht ein dichtes Stück, auch wenn es schmal ist.", "Alle vier Säulen sind so hoch wie die eine große. Prüfe damit jede Grenze einzeln: Zähle alle Punkte links davon.", `Plane von ${hin} nach ${her}. ${steigt ? "Rechts" : "Links"} reichen schmale Säulen, ${her} darf eine Säule breit sein und leere Stunden schlucken.`][level - 1],
      tipp,
    ], ...mehr,
    weg: [
      [
        { titel: "Dicht oder dünn", text: "Entscheidend ist nicht, wie viele Punkte in einer Säule liegen, sondern wie dicht. Die höchste Säule sitzt auf einem dichten Stück am Rand." },
        { titel: "Oben", text: `So passt es zum Beispiel:\n${rechnung(0)}` },
        { titel: "Unten", text: `So passt es zum Beispiel:\n${level === 1 ? rechnung(1) : ""}` },
      ],
      [
        { titel: "Die Höhe", text: `Insgesamt sind es ${anzahl} Punkte in 16 Stunden. Sind alle Säulen gleich hoch, dann ist jede so hoch:\n${anzahl} : 16 = ${h}` },
        { titel: "Jede Grenze einzeln", text: `Dann liegen auch links von jeder Grenze im Mittel ${h} Punkte je Stunde. Bei der Lösung stimmt das:\n${eigen[0].map((x) => `links von ${x}: ${daten.slice(0, x).reduce((a, b) => a + b, 0)} Punkte`).join("\n")}` },
        { titel: "Die Säulen", text: `So hoch sind sie:\n${s[0].map((x) => `Stunde ${x.von} bis ${x.bis}:\n${x.punkte} : ${x.bis - x.von} = ${h}`).join("\n")}` },
      ],
      [
        { titel: "Am Rand anfangen", text: `Die höchste Säule steht ganz ${hin}. Von dort aus wird jede Säule nach ${her} etwas niedriger.` },
        { titel: "Leere Stunden", text: "Leere Stunden stören nicht, wenn eine breite Säule sie aufnimmt." },
        { titel: "Die Säulen", text: `Mehr als ${zahlwort(beste)} Säulen gehen nicht. So passt es:\n${rechnung(0)}` },
      ],
    ][level - 1],
    ueberraschung: [`Beide Bilder zeigen dieselben Daten, und keins ist falsch. Mit vier gleich breiten Säulen wären es ${reihung(vier)} Punkte.`, `Einzelne Stunden haben zwischen ${Math.min(...daten)} und ${Math.max(...daten)} Punkte. Mit passenden Grenzen sieht alles gleich aus.`, `Mit vier gleich breiten Säulen sehen dieselben Daten so aus: ${reihung(vier)} Punkte.${vier.every((x, i) => !i || (steigt ? x > vier[i - 1] : x < vier[i - 1])) ? "" : ` Da geht es nicht immer ${steigt ? "aufwärts" : "abwärts"}.`}`][level - 1],
  });
}

export const ansichtssache = raetselBlock("knobel-k11-gruppen", erzeuge);
