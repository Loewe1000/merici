// knobel-koerper-dose: Zwei Sanduhren. Am Strich auf halber Höhe ist nur noch ein Achtel vom Sand übrig; daraus und aus dem Umdrehen entsteht die Zeit.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type SanduhrBrett, strichRest, UHR_SCHRITTE, uhrSchritt, type Uhrstrich, type Uhrzustand } from "@schule/luecken/src/content/knobel/art-sanduhr";
import type { Level, Rng } from "../../types";
import { type Draft, coin, pick, raetselBlock } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

/** Uhr A, Uhr B = gesuchte Minuten; hinter der Laufzeit der Strich: h halbe Höhe, d ein Drittel, z zwei Drittel */
const HALB = eintraege(`6,24h=27 4,16h=18 12,24h=33 4,24h=25 5,24h=26 10,8h=17 5,8h=9 6,8h=11 7,16h=12 3,8h=5 6,16h=10 3,16h=4 9,24h=15 7,24h=11 4,16h=6 7,16h=33 4,8h=17 10,24h=27 4,24h=43
  5,16h=18 5,16h=31 4,8h=9 12,24h=27 12,8h=9 12,16h=18 9,8h=23 12,8h=26 3,16h=31 6,16h=34 9,16h=37 12,16h=34 6,8h=17
  12,16h=22 5,8h=14 7,8h=20 6,16h=36 7,16h=38 4,8h=15 20,16h=42 12,8h=25 20,16h=38 14,16h=40 14,24h=25 5,16h=42 15,16h=42 8,16h=42 18,24h=45 12,8h=27 12,24h=45 7,16h=18
  10,24h=35 4,24h=9 20,8h=22 14,16h=38 9,8h=15 14,8h=9 6,16h=30 9,16h=35 10,8h=19 9,8h=22 20,24h=42 18,16h=40 14,8h=35 4,8h=14 7,24h=18 8,24h=13`);
const DRITTEL = eintraege(`8h,27z=26 8h,27d=33 15,27z=22 6,27d=11 4,27d=7 12,27d=23 9,27d=17 15,27d=29 4,27z=34 5,27z=35 7,27z=37 6,27z=36 9,27d=60 9,27z=39 7,27d=58 6,27d=57 5,27d=56 12,27z=35
  5,27d=28 4,27d=28 10,27d=28 8h,27z=9 16h,27z=18 12,27z=50 9,27z=47 10,27z=48 15,27z=53 5,27z=43 6,27z=44 7,27z=45 8h,27d=59 16h,27z=44
  20,27z=35 9,27d=28 8,27z=41 5,27z=29 7,27d=20 6,27d=23 18,27z=35 14,27z=35 10,27d=39 16h,27d=17 5,27z=40 5,27d=19 16h,27d=31 9,27z=21 5,27d=36 6,27z=31 12,27z=42
  7,27z=44 8,27d=40 16h,27z=24 15,27d=44 12,27d=28 4,27d=34 10,27d=44 6,27d=36 10,27z=41 12,27z=41 14,27z=24 24h,27z=41 15,27z=35 4,27z=42 7,27d=40 18,27z=41 24h,27d=32`);
const TOPF = eintraege(`12,27z=16 5,8h=4 10,27z=2 12,27z=4 10,27z=12 16h,24h=11 8h,16h=5 8h,16h=21 8h,24h=28 16h,24h=7 16h,27z=3 8h,27z=18 16h,24h=5 16h,24h=25 16h,27z=20 8h,24h=5 16h,24h=29
  4,8h=2 16h,24h=10 16h,24h=13 9,16h=4 4,8h=17 10,27z=16 8h,27z=2 8h,24h=26 8h,16h=3
  16h,24h=15 14,24h=36 8h,24h=20 16h,27z=7 9,24h=45 5,27z=6 18,8h=14 5,24h=6 12,27z=43 4,16h=30 15,24h=42 18,16h=24 6,16h=24 5,16h=28 24h,27z=36 10,24h=13 15,27z=16
  20,27z=16 15,16h=4 4,8h=15 4,27z=26 12,8h=31 10,27z=41 7,27z=38 10,16h=28 9,27z=2 8,27z=3 5,24h=31 8h,16h=28 18,27z=41 20,16h=38 14,16h=24 8h,27d=20`);

const STRICH: Record<string, Uhrstrich> = { h: "1/2", d: "1/3", z: "2/3" }, LAGE: Record<Uhrstrich, string> = { "1/2": "halber Höhe", "1/3": "einem Drittel der Höhe", "2/3": "zwei Dritteln der Höhe" }, WUERFEL: Record<Uhrstrich, string> = { "1/2": "1/2 · 1/2 · 1/2 = 1/8", "1/3": "1/3 · 1/3 · 1/3 = 1/27", "2/3": "2/3 · 2/3 · 2/3 = 8/27" };
/** alle sinnvollen Folgen: am Ende warten, nie umsonst, keine Uhr zweimal nacheinander gedreht, zwei Uhren zugleich nur als A, B. umwege = wirklich alle */
export function folgen(b: SanduhrBrett, umwege = false): number[][] {
  const out: number[][] = [];
  const weiter = (f: number[], z: Uhrzustand) => {
    const vor = f[f.length - 1];
    if ((vor === 2 || umwege) && z.topf !== null && z.zeit - z.topf === b.minuten) out.push(f);
    if (f.length === b.hoechstens || (z.topf !== null && z.zeit - z.topf > b.minuten)) return;
    for (let s = 0; s < (b.topf ? 4 : 3); s++) {
      if ((!umwege && ((s === 0 && (vor === 0 || vor === 1)) || (s === 1 && vor === 1))) || (s === 2 && z.oben.every((x) => x === 0)) || (s === 3 && z.topf !== null)) continue;
      weiter([...f, s], uhrSchritt(b, z, s));
    }
  };
  weiter([], { oben: [0, 0], zeit: 0, topf: b.topf ? null : 0 });
  return out;
}
/** „beide Uhren umdrehen, warten“ */
const anfang = (f: number[]) => { const n = f.length > 4 ? 3 : 2, t = f.slice(0, n); return t[0] === 0 && t[1] === 1 ? ["beide Uhren umdrehen", ...t.slice(2).map((s) => UHR_SCHRITTE[s])].join(", ") : t.map((s) => UHR_SCHRITTE[s]).join(", "); };
const min = (n: number) => `${n} ${n === 1 ? "Minute" : "Minuten"}`;

function erzeuge(level: Level, rng: Rng): Draft {
  const [links, ziel] = pick(rng, level === 1 ? HALB : level === 2 ? DRITTEL : TOPF).split("="), roh = links.split(",").map((t) => ({ lauf: parseInt(t, 10), ...(STRICH[t.at(-1)!] ? { strich: STRICH[t.at(-1)!] } : {}) })), uhren = coin(rng) ? roh : [...roh].reverse(), minuten = Number(ziel);
  const brett: SanduhrBrett = { art: "sanduhr", uhren, minuten, hoechstens: 7, ...(level === 3 ? { topf: true } : {}) };
  const alle = folgen(brett), kurz = Math.min(...alle.map((f) => f.length)), eigen = pick(rng, alle.filter((f) => f.length === kurz)), stand = (f: number[]) => ({ art: "sanduhr" as const, schritte: f });
  const offen = (f: number[]) => `Eine Lösung beginnt so: ${anfang(f)}.`, klar = folgen(brett, true).every((f) => anfang(f) === anfang(eigen));
  const drei = tippDrei(alle, eigen, stand, (f) => (klar ? `Der Anfang steht fest: ${anfang(f)}.` : offen(f)), offen), mitStrich = uhren.filter((u) => u.strich), striche = [...new Set(mitStrich.map((u) => u.strich!))];
  // Wartezeiten der Musterlösung, in Stufe 3 getrennt nach vor und auf dem Herd
  const warten: { m: number; herd: boolean }[] = [];
  eigen.reduce<Uhrzustand>((z, s) => { const neu = uhrSchritt(brett, z, s); if (s === 2) warten.push({ m: neu.zeit - z.zeit, herd: z.topf !== null }); return neu; }, { oben: [0, 0], zeit: 0, topf: brett.topf ? null : 0 });
  const herd = warten.filter((w) => w.herd).map((w) => w.m), davor = warten.filter((w) => !w.herd).reduce((s, w) => s + w.m, 0);
  return knobelAufgabe({
    frage: level === 3 ? `Der Topf soll genau ${minuten} Minuten auf dem Herd stehen. Du bestimmst, wann er daraufkommt. Du hast höchstens sieben Schritte.` : `Der Topf steht schon auf dem Herd. Nimm ihn nach genau ${minuten} Minuten herunter, mit höchstens sieben Schritten.`,
    regelzeile: "Der Sand rieselt immer gleich schnell. „Warten“ heißt: bis er oben in einer Uhr am Strich steht oder durch ist.",
    brett, regeln: [{ r: "sanduhr.minuten" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 3.8 },
    tipps: [
      level === 1 ? "Wie viel Sand ist noch oben, wenn er am Strich steht? Die Hälfte ist es nicht." : level === 2 ? `Beim Strich auf ${striche.includes("2/3") ? "zwei Dritteln" : "einem Drittel"} der Höhe ist der kleine Kegel auch nur ${striche.includes("2/3") ? "zwei Drittel" : "ein Drittel"} so breit.` : "Die Uhren dürfen schon laufen, bevor der Topf auf den Herd kommt.",
      level === 1 ? "Der kleine Kegel ist halb so hoch und halb so breit. Rechne aus, wie viele Minuten es bis zum Strich dauert." : level === 2 ? "Rechne beide Uhren in Minuten um, bis zum Strich und vom Strich bis zum Ende. Überlege dann, was als Letztes laufen soll." : "Suche zwei Zeitpunkte, zwischen denen genau die gesuchte Zeit liegt. Beim ersten kommt der Topf darauf.",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Sand am Strich", text: "Der kleine Kegel ist in jeder Richtung um denselben Teil kleiner. Vom Sand ist dann noch oben", rechnung: striche.map((s) => WUERFEL[s]) },
      { titel: "In Minuten", text: mitStrich.map((u) => `Uhr ${"AB"[uhren.indexOf(u)]} mit dem Strich auf ${LAGE[u.strich!]}: ${min(u.lauf - strichRest(u))} bis zum Strich, dann noch ${min(strichRest(u))}.`).join(" ") },
      { titel: "Zeiten zusammensetzen", text: `${eigen.map((s) => UHR_SCHRITTE[s]).join(", ").replace(/^./, (z) => z.toUpperCase())}. ${davor ? `Nach ${min(davor)} kommt der Topf auf den Herd. ` : ""}Dort steht er`, rechnung: [`${herd.join(" + ")}${herd.length > 1 ? ` = ${minuten}` : ""}`] },
    ],
    ueberraschung: level === 1 ? "Steht der Sand in einem Kegel halb hoch, sind schon sieben Achtel durch." : level === 2 ? "Steht der Sand nur noch zwei Drittel so hoch, ist schon mehr als die Hälfte durch." : "Striche für gleich lange Zeiten müssten in der Spitze viel weiter auseinander liegen als oben.",
  });
}
export const sanduhren = raetselBlock("knobel-koerper-dose", erzeuge);
