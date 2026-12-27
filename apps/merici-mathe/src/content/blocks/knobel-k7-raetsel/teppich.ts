// knobel-zuo-rechtecke: Der Teppich. Einen Teppich mit Löchern in zwei Teile zerschneiden, die zusammen ein volles Rechteck ergeben.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { teppichLage, teppichTeile, type TeppichBrett, type TeppichStand } from "@schule/luecken/src/content/knobel/art-teppich";
import { stueckeVon } from "@schule/luecken/src/content/knobel/deckung";
import type { Zelle } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** Teppich zeilenweise (A und B = Teile einer Lösung, Punkt = Lücke), neue Rechtecke breit x hoch (das der Lösung zuerst), m = mehrere Lösungen */
const TEPPICHE: Record<Level, string> = {
  1: "AAAAA/B.AAA/BBB.A/BBBBB:6x3:m AAAAABB/AAA.BBB/AABBBBB:5x4:m AAAA/B.AA/BBBA/BBBB:5x3:m AAAAABBB/AA....BB/AAABBBBB:5x4:m AAAABBB/A.....B/AAABBBB:4x4:m AAAABB/AA..BB/AABBBB:4x4:m AAAAA/AA.AB/AB.BB/BBBBB:6x3:m ..AAAA/BBAAAA/BBBBAA:4x4 AAAAA/...AA/BB.AA/BBBBB/BBBBB:7x3 A.BBBBB/AAABBBB/AAAAABB:5x4 AAAAAA/BA..AA/BB.BBA/BBBBBB:7x3 AAAAA/B..AA/BBBBA/BBBBB:6x3 AAAAA/A..AA/BB.AA/BB.BB/BBBBB:7x3 A..BBBB/A...BBB/AAAABBB:4x4 AAAAAA/B...AA/BBBBBA/BBBBBB:7x3 AA.BBBBB/AAAAABBB:5x3 ...AAAAA/BB.AAAAA/BBBBBAAA:5x4 .AAAA/...AA/BBBAA/BBBBB/BBBBB:7x3 AA.BBBBB/AA...BBB/AAAAABBB:5x4 ...AAAA/B..AAAA/BBBBAAA:4x4 A..BBBBB/AA..BBBB/AAAAABBB:5x4 AAAAAA/B..AAA/BBBB.A/BBBBBB:7x3 ..AAAA/BBB.AA/BBBBBA/BBBBBB:7x3 A.BBBB/AAABBB/AAAA.B:4x4",
  2: "AAAAA/B.AAA/BBBAA/BBBBA/BBBBB:6x4:m ....AA/....AA/BBBBBA/BBBBBA/BBBBBB/BBBBBB:7x4:m AAAAAA/AAAAAB/AA..BB/ABBBBB/BBBBBB:7x4:m .AAAAA/.AAAAA/BBB.AA/BBB.AA/BBBBBB/BBBBBB:8x4:m ..AAAA/AAAAAA/BBBBAA/BBAAAA/BBBBBB/BBBB..:8x4:m AABBBBBB/AA.ABBBB/AAAAB.BB/AAAAAABB:6x5:m ..AAAA/AAAAAA/BBBBAA/BB..AA/BBBBBB/BBBBBB:8x4:m .AAAAA/.AAAAA/BBBAAA/BBBAAA/BBBBB./BBBBB.:8x4:m .AAAAA/BBAAAA/BBB.AA/BBBBBA/BBBBBB:7x4:m .AAAAA/BBAAAA/BBBAAA/BBBBAA/BBBBB.:7x4:m AAAAAAA/AAAAAAB/AA...BB/ABBBBBB/BBBBBBB:8x4:m AAAAAAA/AAA.AAB/AAB.ABB/ABB.BBB/BBBBBBB:8x4:m AAAAA/AAAAB/AA.BB/ABBBB/BBBBB:6x4:m AAAAAA/AAAAAA/A....B/A....B/BBBBBB/BBBBBB:7x4:m AAAAAA/AAAAAA/AA..BB/AA..BB/BBBBBB/BBBBBB:8x4:m AAAAAA/AA..AA/AA..BB/BB..BB/BBBBBB:8x3:m AAAAAAA/AA.A.AB/AB.B.BB/BBBBBBB:8x3:m AAAAAAA/BB.AAAA/BBBBBAA/BBBBBBB:9x3 AAAAAA/...AAA/BBBAAA/BBBBBB/BBBBBB:9x3 AAAAAAA/....AAA/BBB.AAA/BBBBBBB/BBBBBBB:10x3 AABBBBB/A...BBB/AAABBBB/AAAAABB:5x5 ..AAAAAA/BBBBAAAA/BBBBBBAA/BBBBBBBB:10x3 AABBBBBB/AA..BBBB/AAAABBBB/AAAAAABB:6x5 .AAAAAA/BBBAAAA/BBBBBAA/BBBBBBB:9x3 AAAAAAAA/B.....AA/BBBBBBBA/BBBBBBBB:9x3 A.BBBBB/A..BBBB/AAABBBB/AAAAABB:5x5 AAAAAAA/A...AAA/BBB.AAA/BBB.BBB/BBBBBBB:10x3 AAAAAAAA/AA..AAAB/ABB...BB/BBBBBBBB:9x3 AAAAAAA/BA..AAA/BB.BBAA/BBBBBBA/BBBBBBB:8x4 ..AAAAA/B.AAAAA/BBBAAAA/BBBBBAA:5x5",
  3: "AAAAAAAA/AAA.AAAB/AAB..ABB/ABBB.BBB/BBBBBBBB:9x4,6x6:m AAAAAAA/AAAAAAA/AAA.BBB/AAA.BBB/BBBBBBB/BBBBBBB:10x4,8x5:m AAAAAABB/AAAABBBB/AA....BB/AAAABBBB/AABBBBBB:6x6,9x4:m AAAAAAAA/AAAAAAAA/AA....BB/AA....BB/BBBBBBBB/BBBBBBBB:10x4,8x5:m .AAAAAA/AAAAAAA/BBBBAAA/BBBAAAA/BBBBBBB/BBBBBB.:10x4,8x5:m AABBBBBB/AA..BBBB/AAAABBBB/AAAA..BB/AAAAAABB:6x6,12x3:m AAAAAAAA/BA.AAAAA/BB.BA.AA/BBBBB.BA/BBBBBBBB:9x4,6x6:m AAAAAAA/B.AAAAA/BBB.AAA/BBBBBAA/BBBBBBA/BBBBBBB:8x5:m AAAAAAAA/BA.AAAAA/BB.BAAAA/BBBBB.AA/BBBBBBBA/BBBBBBBB:9x5:m AABBBBBB/A...BBBB/AAABBBBB/AAAA.BBB/AAAAAABB:6x6,12x3:m AAAAAA/B.AAAA/BBBAAA/BBBBAA/BBBBBA/BBBBBB:7x5:m AAAAAAAA/AAAAAAAA/AAA..BBB/AAA..BBB/BBBBBBBB/BBBBBBBB:11x4:m AAAAAA/BAAAAA/BB.AAA/BBBBAA/BBBBBA/BBBBBB:7x5:m AAAAAAA/BAAAAAA/BB.AAAA/BBBBAAA/BBBBBAA/BBBBBBA/BBBBBBB:8x6:m AAAAAAA/AAAAAAA/AA...BB/AA...BB/BBBBBBB/BBBBBBB:9x4:m AAAAAAA/B.AAAAA/BBBAAAA/BBBBAAA/BBBBBAA/BBBBBBA/BBBBBBB:8x6:m AAAAAAA/AAAAAAB/AAAAABB/AAA.BBB/AABBBBB/ABBBBBB/BBBBBBB:8x6:m AAAAAAAA/AAAA.AAB/AA.B.ABB/ABBB.BBB/BBBBBBBB:9x4:m AAAAAAAA/AAA..AAB/AABBAABB/ABB..BBB/BBBBBBBB:9x4:m .AAAAAA/.AAAAAA/BBBBAAA/BBBBAAA/BBBBBBB/BBBBBBB:10x4 AAAAAAAA/BA..AAAA/BB.BBAAA/BBBBBBAA/BBBBBBBA/BBBBBBBB:9x5 ..AAAAAA/..AAAAAA/BBBBBAAA/BBBBBAAA/BBBBBBBB/BBBBBBBB:11x4 .AAAAAA/...AAAA/BBBAAAA/BBBBBAA/BBBBBAA/BBBBBBB/BBBBBBB:9x5 AAAAAAA/A..AAAA/BB.AAAA/BB.BBAA/BBBBBAA/BBBBBBB/BBBBBBB:9x5 AAAAAAA/BAAAAAA/BB..AAA/BBBBBAA/BBBBBBA/BBBBBBB:8x5 AAAAAAA/B..AAAA/BBBBAAA/BBBBBAA/BBBBBBA/BBBBBBB:8x5 AAAAAAAA/BA...AAA/BB.BBBAA/BBBBBBBA/BBBBBBBB:9x4 AAAAAAAA/....AAAA/BBBBAAAA/BBBBBBBB/BBBBBBBB:12x3 AAAAAAA/BA.AAAA/BB.BAAA/BBBBBAA/BBBBBBA/BBBBBBB:8x5 AABBBBBB/AAA.BBBB/AA...BBB/AAAABBBB/AAAAAABB:6x6",
};

function erzeuge(level: Level, rng: Rng): Draft {
  const [bild, masse, mehrere] = pick(rng, TEPPICHE[level].split(" ")).split(":"), reihen = bild.split("/"), spalten = reihen[0].length, zeilen = reihen.length;
  const ziele = masse.split(",").map((m) => m.split("x").map(Number) as [number, number]), [breit, hoch] = ziele[0];
  const loecher = [...reihen.join("")].flatMap((z, i): Zelle[] => (z === "." ? [[i % spalten, Math.floor(i / spalten)]] : []));
  const brett: TeppichBrett = { art: "teppich", spalten, zeilen, loecher, ziele, ...(level === 1 ? { umriss: true as const } : {}) };
  const loesung: TeppichStand = { art: "teppich", farben: [...reihen.join("")].map((z) => (z === "A" ? 1 : 0)) };
  const teile = teppichTeile(brett, loesung), lage = teppichLage(brett, loesung)!, rx = lage.a[1] - lage.b[1], ry = lage.a[2] - lage.b[2], n = breit * hoch;
  const breiter = breit > spalten, lueckenzahl = stueckeVon(loecher).length, rand = loecher.some(([x, y]) => x === 0 || y === 0 || x === spalten - 1 || y === zeilen - 1);
  const luecke = lueckenzahl === 1 ? `verschwindet ${rand ? "die Lücke" : "das Loch"}` : `verschwinden die ${rand ? "Lücken" : "Löcher"}`;
  const groessen = teile.a.length === teile.b.length ? "haben beide Teile gleich viele Kästchen" : null, vorn = mehrere ? "Bei einer Lösung " : "";
  const wort = (d: number, ab: string, zu: string) => `${Math.abs(d)} ${d > 0 ? ab : zu}`;
  return knobelAufgabe({
    frage: `Zerschneide den Teppich in genau zwei Teile, die zusammen ein Rechteck ohne Loch ergeben${level === 1 ? `:\n${breit} Kästchen breit und ${hoch} hoch.` : level === 2 ? `. Es soll ${breit} Kästchen breit sein.` : "."}`,
    regelzeile: "Die Teile darfst du drehen und wenden.",
    brett, formeln: true, ablauf: { dauer: 3.2 }, loesung, regeln: [{ r: "teppich.zwei" }, { r: "teppich.passt" }],
    tipps: [
      level === 1 ? `Der neue Teppich ist ${breiter ? "breiter und flacher" : "schmaler und höher"}. Wohin müssen die Kästchen wandern?` : level === 2 ? "Zähle die Kästchen. Wie hoch wird der neue Teppich?" : "Zähle die Kästchen. Welche Rechtecke sind genauso groß?",
      level === 1 ? "Schneide keine gerade Linie, sondern eine Treppe." : level === 2 ? "Schneide eine Treppe. Ihre Stufen sind so groß wie der Unterschied der Seiten." : "Suche eins, das nur wenig breiter oder schmaler ist. Schneide eine Treppe.",
      level === 3 ? `Bei einer Lösung ist das neue Rechteck ${breit} breit und ${hoch} hoch.`
        : groessen ? (vorn ? `${vorn}${groessen}.` : "Beide Teile haben gleich viele Kästchen.")
          : `${vorn ? `${vorn}hat ein Teil` : "Ein Teil hat"} ${teile.a.length} Kästchen, das andere ${teile.b.length}.`,
    ],
    weg: [
      { titel: "Kästchen zählen", text: `Der Teppich hat ${n} Kästchen. ${level === 3 ? "Ein Rechteck mit so vielen Kästchen ist zum Beispiel" : "Das passt zum neuen Rechteck"}:`, rechnung: [`${breit} · ${hoch} = ${n}`] },
      { titel: "Unterschied der Seiten", text: `Vorher war er ${spalten} breit und ${zeilen} hoch. Er wird um ${Math.abs(breit - spalten)} ${breiter ? "breiter" : "schmaler"} und um ${Math.abs(hoch - zeilen)} ${hoch < zeilen ? "flacher" : "höher"}.` },
      { titel: "Treppe schneiden", text: `Eine Treppe mit solchen Stufen macht genau das. Das eine Teil rückt ${wort(rx, "nach rechts", "nach links")} und ${wort(ry, "nach unten", "nach oben")}, und alles ist geschlossen.` },
    ],
    ...(level === 1 ? { ueberraschungen: [{ text: `Beim Schieben um eine Stufe ${luecke} von selbst.`, wenn: [{ r: "teppich.geschoben" }] }] } : {}),
    ...(level === 3 && ziele.length === 2 ? { ueberraschungen: [{ text: "Aus demselben Teppich geht auch ein Rechteck mit {1}.", werte: [{ m: "teppich.anderes" }] }] } : {}),
  });
}

export const teppich = raetselBlock("knobel-zuo-rechtecke", erzeuge);
