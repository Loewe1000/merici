// knobel-uhr-spiegel: Die Uhr im Spiegel. Eine Digitaluhr so stellen, dass ihr Bild im Spiegel oder auf dem Kopf etwas Bestimmtes zeigt.
import { knobelAufgabe, type RegelAngabe } from "@schule/luecken/src/content/knobel";
import { alsUhr, dauerText, minutenVon, uhrBrett, uhrImBild, type UhrBild } from "@schule/luecken/src/content/knobel/form-digitaluhr";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/**
 * Stufe 1: Bild (s = Spiegel, k = Kopf) : von : bis : Lösung. Stufe 2: links minus rechts in Minuten : von : bis : eine Lösung.
 * Stufe 3: Bild : Minuten später als die Uhr : eine Lösung; ! = einzige Lösung
 */
const UHREN: Record<Level, string[]> = {
  1: "s:5:10:0520 s:5:8:0520 s:3:6:0520 s:4:9:0520 s:15:20:1521 s:13:18:1521 s:13:20:1521 s:13:19:1521 s:2:5:0250 s:2:4:0250 s:19:21:2005 s:16:21:2005 s:18:21:2005 s:17:21:2005 s:9:11:1001 s:7:11:1001 s:6:11:1001 s:8:11:1001 s:12:14:1251 s:12:15:1251 s:22:24:2255 s:4:8:0520 k:2:4:0220 k:2:5:0220 k:3:7:0550 k:3:9:0550 k:4:10:0550 k:12:14:1221 k:12:15:1221 k:13:16:1551 k:15:17:1551 k:15:20:1551 k:16:21:2002 k:17:21:2002 k:18:21:2002 k:22:24:2222 k:6:11:1001 k:7:11:1001 k:9:11:1001".split(" "),
  2: "30:0:10:0200 30:10:20:1200 -30:0:10:0500 -30:10:20:1500 33:0:24:2200 -147:0:24:2250 -150:0:24:0250 -150:0:10:0250 -150:10:20:1250 150:0:24:0520 150:0:10:0520 150:10:20:1520 -177:0:24:2050 180:0:10:0020 180:10:20:1020 -180:0:10:0050 -180:10:20:1050 183:0:24:2020 210:0:24:0220 210:0:10:0220 210:10:20:1220 -210:0:24:0550 -210:0:10:0550 -210:10:20:1550 213:0:24:2220".split(" "),
  3: "s:20:0150 s:50:0010 s:70:0050 s:210:0220 s:230:0120 s:280:0020 s:316:1505! s:319:0501! s:366:1515! s:369:0511! s:386:1555! s:389:0551! s:526:1205! s:529:0201! s:546:1105! s:549:0101! s:576:1215! s:579:0211! s:596:1005 s:599:0001 s:616:1155! s:619:0151! s:646:1015! s:649:0011! s:666:1055! s:669:0051! k:50:0010 k:100:0020 k:150:0250 k:200:0150 k:250:0050 k:349:0501 k:399:0511 k:449:0521 k:499:0201 k:549:0101 k:599:0001 k:649:0011 k:699:0021".split(" "),
};
const BILD: Record<string, UhrBild> = { s: "spiegel", k: "kopf" }, WO: Record<UhrBild, string> = { spiegel: "im Spiegel", kopf: "auf dem Kopf" };
const gross = (s: string): string => s[0].toUpperCase() + s.slice(1), zwei = (n: number): string => String(n).padStart(2, "0");

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, UHREN[level]), teile = eintrag.replace("!", "").split(":"), ziffern = [...teile.at(-1)!], uhr = alsUhr(ziffern), stunde = ziffern.slice(0, 2).join("");
  const bild = BILD[teile[0]] ?? "spiegel", wo = WO[bild], loesung = { art: "zahlen" as const, texte: ziffern }, immer = { loesung, formeln: true, ablauf: { dauer: 1.2 }, regelzeile: "Eine 1 bleibt immer eine 1." };
  if (level === 1) {
    const von = Number(teile[1]), bis = Number(teile[2]);
    /** Minuten, die aus einer Stunde im Bild werden */
    const stunden = Array.from({ length: bis - von }, (_, i) => zwei(von + i)).flatMap((h) => { const aus = uhrImBild([...h, "0", "0"], bild); return aus ? [{ h, m: aus.slice(2).join("") }] : []; });
    return knobelAufgabe({
      ...immer, brett: uhrBrett([bild]), regeln: [{ r: "uhr.gleich", bild, von, bis }],
      frage: `Zwischen ${von} und ${bis} Uhr gibt es genau eine Uhrzeit, die ${wo} genauso aussieht. Stelle sie ein.`,
      tipps: [`Probiere alle Ziffern aus. Welche sind ${wo} noch Ziffern?`, "Die erste Ziffer bestimmt die letzte. Die zweite bestimmt die dritte.", `Die Uhr beginnt mit ${stunde}.`],
      weg: [
        { titel: "Welche Stunden bleiben übrig?", text: `${gross(wo)} ergeben nur diese Stunden wieder Ziffern: ${stunden.map((q) => q.h).join(", ")}.` },
        { titel: "Was steht dann hinten?", text: `${stunden.map(({ h, m }) => `Aus ${h} wird hinten ${m}${Number(m) > 59 ? ", das sind zu viele Minuten" : ""}.`).join(" ")} Es bleibt nur ${uhr}.` },
      ],
      ueberraschung: "Am ganzen Tag gibt es nur 11 solche Uhrzeiten.",
    });
  }
  if (level === 2) {
    const minuten = Number(teile[0]), von = Number(teile[1]), bis = Number(teile[2]), fenster = bis - von === 24 ? "" : von === 0 ? `vor ${bis} Uhr` : `zwischen ${von} und ${bis} Uhr`, viel = Math.abs(minuten);
    const regeln: RegelAngabe[] = [{ r: "uhr.links", minuten }, ...(fenster ? [{ r: "uhr.fenster", von, bis, text: fenster }] : [])];
    // Nur 2 und 5 sehen links und rechts verschieden aus: Stelle der Uhr → Minuten Unterschied
    const macht = [3, 30, 180].map((m, i) => ({ stelle: ["ersten", "zweiten", "dritten"][i], z: ziffern[i], m })).filter((q) => q.z === "2" || q.z === "5").reverse();
    return knobelAufgabe({
      ...immer, brett: uhrBrett(["spiegel", "kopf"]), regeln,
      frage: `Links siehst du die Uhr im Spiegel, rechts auf dem Kopf. Links soll es genau ${dauerText(viel)} ${minuten > 0 ? "später" : "früher"} sein als rechts.${fenster ? ` Die Uhr selbst zeigt eine Zeit ${fenster}.` : ""}`,
      tipps: [
        "Stelle nacheinander jede Ziffer ein. Welche sehen links und rechts verschieden aus?",
        `Nur 2 und 5 machen einen Unterschied. An welcher Stelle sind es ${viel >= 120 ? "3 Stunden" : viel >= 27 ? "30 Minuten" : "3 Minuten"}?`,
        `Bei einer Lösung beginnt die Uhr mit ${stunde}.`,
      ],
      weg: [
        { titel: "Welche Ziffern machen den Unterschied?", text: "Nur 2 und 5 sehen links und rechts verschieden aus. Aus einer 2 wird links eine 5, rechts bleibt sie eine 2. Bei der 5 ist es umgekehrt." },
        { titel: "An welcher Stelle?", text: `${macht.map(({ stelle, z, m }) => `Eine ${z} an der ${stelle} Stelle macht links ${dauerText(m)} ${z === "2" ? "mehr" : "weniger"}.`).join(" ")} Das passt zum Beispiel bei ${uhr}.` },
        { titel: "Nachsehen", text: `Bei ${uhr} steht links ${alsUhr(uhrImBild(ziffern, "spiegel")!)} und rechts ${alsUhr(uhrImBild(ziffern, "kopf")!)}.` },
      ],
      ueberraschung: "0, 1 und 8 sehen im Spiegel und auf dem Kopf gleich aus. Nur 2 und 5 verraten den Unterschied.",
    });
  }
  const minuten = Number(teile[1]), dort = uhrImBild(ziffern, bild)!, hinten = dort.slice(2).join("");
  return knobelAufgabe({
    ...immer, brett: uhrBrett([bild]), regeln: [{ r: "uhr.spaeter", bild, minuten }],
    frage: `${gross(wo)} ist es genau ${dauerText(minuten)} später als auf der Uhr. Wie spät ist es auf der Uhr?`,
    tipps: ["Schreibe alle Stunden auf, die im Bild noch richtige Minuten ergeben.", "Die Stunde auf der Uhr bestimmt die Minuten im Bild.", `${eintrag.endsWith("!") ? "Die Uhr beginnt" : "Bei einer Lösung beginnt die Uhr"} mit ${stunde}.`],
    weg: [
      { titel: "Welche Stunden sind möglich?", text: `Beide Ziffern müssen ${wo} Ziffern bleiben und zusammen weniger als 60 ergeben. Eine Möglichkeit ist die Stunde ${stunde}.` },
      { titel: "Von der Stunde zu den Minuten", text: `Aus ${stunde} werden ${wo} die Minuten ${hinten}. ${dauerText(minuten)} früher sind es auf der Uhr ${ziffern.slice(2).join("")} Minuten.` },
      { titel: "Nachsehen", text: `${uhr} wird ${wo} zu ${alsUhr(dort)}. Das sind ${dauerText(minutenVon(dort)! - minutenVon(ziffern)!)} später.` },
    ],
    ueberraschung: `Nur 121 der 1440 Uhrzeiten eines Tages ergeben ${wo} wieder eine Uhrzeit.`,
  });
}

export const spiegeluhr = raetselBlock("knobel-uhr-spiegel", erzeuge);
