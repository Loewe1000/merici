// knobel-parabel-hirte: Viel Weide, wenig Zaun. Eine Weide färben, die mit wenig Zaun möglichst groß wird; Mauer und Wasser kosten keinen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import type { WeideBrett, WeideStand } from "@schule/luecken/src/content/knobel/art-weide";
import type { Level, Rng } from "../../types";
import { coin, type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";

/**
 * Zaun : größte Weide : größtes Rechteck (Stufe 1 und 2) : Mauer : Wasser : alle größten Weiden, die erste ist die Musterlösung. Je Zeile der Wiese zwei
 * Hexziffern, das niedrigste Bit ist die linke Spalte. Leere Zeilen am Ende fehlen. In Stufe 3 erst die Schafe, dann die Ziegen; mit vertauschten Tieren gilt jede Lösung noch einmal.
 */
const RAETSEL: Record<Level, string> = {
  1: `11:17:15:ff:001808:f8e0f0f8-fce0f0f0-1f07070707-ffe707 8:10:9:ff:0010:f0e0e0-1e0e0e-3f0f 9:14:12:ff:00002060:f8f8d8-3c3c1c1c-7c7c5c-fcfcc0-3e3e1e
    8:13:12:ff:00101010:f0e0e0e0-1e0e0e0e-1f0f0f 9:14:12:ff:0000101010:f0f0e0e0-1e1e0e0e-1f1f0f 12:23:21:ff:0000002060:fcfcfcdc-3e3e3e1e1e-7e7e7e5e-fefefec0-3f3f3f1f
    12:23:21:ff:00000040c0:7c7c7c3c3c-fcfcfcbc-7e7e7e3e 11:17:16:ff:0004:7c787878-fcf8fc-fef8f8 9:14:12:ff:00000808:78787070-f8f8f0-0f0f0707
    13:27:24:ff:0000001808:7f7f7f0707-ffffffe0-ffffff07 9:14:12:ff:00000203:1e1e1c1c-3e3e3c-1f1f1d 11:19:16:ff:000018:fefee6-7f7f67-ffffe0-ffff07
    12:21:20:ff:001030:1f0f0f0f0f-7f6f0f0f-ffefcf 8:11:10:ff:00000203:1e1e1c-0f0f0d-1f1f01 14:25:24:ff:00080c:f8f0f0f0f0f0-f8f0f0fcfc-fcf4f0f8f8-fef6f0f0f0-fff7f3f0
    13:27:24:ff:0000001030:fefefeee-3f3f3f2f0f-7f7f7f6f-ffffffe0 13:26:25:ff:004040:7e3e3e3e3e-7f3f3f7f-ff3f3f3f 10:14:12:ff:0018:f8e0e0e0-1f070707-ffe7
    14:29:28:ff:0000000040c0:fcfcfcfcbc-7e7e7e7e3e-fefefefe80 13:23:20:ff:001030:1f0f0f1f1f-3f2f0f0f0f-ffef0f0f 10:14:12:ff:0010:1f0f1f-3f0f0f
    10:17:16:ff:000018:fefee0-7f7f07 11:19:18:ff:00000040c0:f8f8f8b8-7c7c7c3c-fcfcfc80 11:18:16:ff:0006:7e787878-fef8fc-fff8f8
    12:27:24:ff:0000004440:fefefe3838-7f7f7f3838-ffffff38 13:23:20:ff:00080c:f8f0f0f8f8-fcf4f0f0f0-fff7f0f0 12:23:20:ff:00004000c0:7c7c3c7c3c-fcfcbcfc-7e7e3e7e
    9:17:14:ff:0000180c04:1f1f070303-3f3f0703-7f7f07 10:14:12:ff:c8:30f0f0f0-30787878-363e3e 10:14:12:ff:001800000002:f8e0e0e0-1f070707-ffe7
    8:13:12:ff:00901010:f860e0e0-1e0e0e0e-1f0f0f 8:10:9:ff:001000004060:7060606020-f0e0e0-1e0e0e-3f0f 14:29:28:ff:000000000203:7e7e7e7e7c-3f3f3f3f3d-7f7f7f7f01
    14:25:24:ff:001030:1f0f0f0f0f0f-1f0f0f3f3f-3f2f0f1f1f-7f6f0f0f0f-ffefcf0f`,
  2: `14:25:18:f0:c000008c:3cfcfc707070-3efefe7070-3fffff70 15:25:16:0f:001000000c:0f0f7f7f70-0f2f3f3f33-1f0f3f3f33-3f2f3f3f30-3f2f3f3f03
    11:16:12:0f:04006602:7a7e181c-3b3f181c-7b7f19 14:28:18:3f:000040fc:3f3f3f030f0f-7f7f3f030707-ffffbf0307 12:18:10:0f:0604301202:383a0e0c1c1c-393b0f0c1c-393b0f0d0c
    11:15:10:f0:b090:4060e0e0e0e0-406070707070-4060f0f0f0-4060787878 10:20:15:f8:0000801820:fcfc7c6040-fcfc7ce0-fcfc7c64
    15:30:21:0f:00000022020e:7e7e7e5c7c70-7f7f7f1c3c30-7f7f7f5c7c-ffffff1c1c 15:32:18:0f:0020a08282:1f1f5f7c7cfc-1f1f5f7c7c7e-1f1f5f7d7c7c-1f5f5f7c7c7c-3f1f5f7c7c7c
    15:21:16:07:404c08:0030f0f8f8f8-0030747c7c7c-3c3070787878-0f03070f0f0f-3f33373f 12:18:14:f8:800010:70f0e0f0f0-78f8e0e0e0-78f8e8f8
    12:24:16:3f:1010003022:0f0f1f0f1c3c-0f0f1f0f1c1e-0f0f1f0f1d1c-0f0f3f0f1c1c-2f2f3f0f1d 15:29:18:f0:80c00400c0:7838f8fe3e3e-7c3cf8fc3c7c-7e3efafe3e
    14:27:18:f8:700302002020:0c3c3d3f1f1f-0c7c7c7e5e1e-8cfcfcfc1c1c-0e7c7c7e1e1e 13:23:18:f0:c0800030c040:3c7cfccc3c-3e7efece-3f7fffc0
    12:26:20:f8:000404001030:f8f8f8f8e8c0-f8f8f8fce0c0-f8f8f8fcec-fcf8f8f8e0c0 13:23:16:fc:002000004040:3c1c3c3c3c3c-7c5c7c7c3c-fcdcfcfc
    14:22:18:07:000000c48040:3c3c3c387838-7c7c7c3878-3e3e3e3878 14:29:25:fc:000040000060:fcfc3c7c7c1c-fcfcbcfcfc-7e7e3e7e7e
    15:23:16:e0:001010000040:e0e0e0f8f8b8-e0e0e8f8f838-f0e0e0f8f838 13:22:16:07:0010002008:0f0f1f1f17-0f0f3f1f07-1f0f1f1f07
    13:23:16:fc:00001e02:fcfce0f0f0-fefee0e0e0-fefee0fc 10:15:10:0f:012108:0e0e070707-1e1e161e-1e1e070f-1e1e1707-3e1e0707
    11:21:12:fc:00200330:fcdcfccc-fedefcc0-fedefc0c-ffdffc 12:29:25:f8:00014100001c:7e7e3e7e7e-7e7e3e3f3f-fefe3e3e3e
    13:23:18:f0:020001101010:1c1e1e0f0f0f-3c3e3e0e0e0e-7c7e7e0e0e-fcfefee0-fcfefe0e 13:23:15:3f:0404001002:3b3b3f0f1c-3b3b3f0f0d-3b3b3f2f0c-7b7b7f0f
    14:27:15:3f:0101081808:7e7e77070707-fefef6e0f0-fefef6e606-fefef70707-fefef7e7 10:16:12:0f:00000002080c:1e1e1e1c04-0f0f0f0c06-0f0f0f0d04
    10:15:10:3f:2460:181c7c7c-1a1e1e1e-1b1f3f 13:24:16:fc:00001058:fefeeea6-7f7f6f27-ffffef20`,
  3: `15:9:7f:0203:1c1c1c.60606070-0c0c0c1c.707070-0c0c0e0c.707070-0c0c0e06.707070 14:8:7f:0000000003:03030303.0c0c0c0c-03030303.1c1c0c-03030303.3c3c-0f0f.00000f0f
    16:12:7f:404000000003:07070707.38383838-0303030707.3c3c3c-3f3f.00000f0f0f 16:12:7f:0000404040:0e0e0e0e.7070303030-0f0f0f.7070303030-07070707.38383838-7e7e.00003c3c3c
    16:12:7f:000000003010:0e0e0e0e.70707070-0f0f0f.70707070-07070707.38383838
    16:14:7f:404000000e:0f0f0f06.3030707870-0f0f0707.3030787830-070f0f0e.3830707070-07070f0f.3838707030
    13:8:7f:000002030101:0e0e0c.707030-070705.383818-070705.7878-0e0e0c.0000000c0e0e 14:8:7f:000000006060:18181818.60606060-1c1c18.60606060-1e1e.60606060-7878.00007878
    16:12:7f:00180006:1f070701.60607878-0f070f01.70607078-07070f09.78607070-7e6606.0000787878
    15:11:7f:0020280c:07070703.3818103038-07070703.7818103030-07070703.78585030-3e1e06.000010303c3c
    15:9:7f:000000404001:0e0e0e.707070-0f0e0c.707070-0f0f08.707070-070707.383838-787840.0000383838
    15:10:7f:00000404:0f0f03.30303838-0f0f03.707078-07070303.38381818-07070303.38383808-07070303.783838-07070303.787818
    12:9:7f:0000202c:0e0e0e.70705010-07070602.38381810-070707.38381810-070707.783818
    16:13:7f:0001030203:0f0e0c0c0c.7070703030-0f0e0c0c0c.7070707010-7f7e.00007c3c3c-7f7e.00007c7c1c 15:11:7f:000203000404:0f0d0c0c.70707030-7e7c.00003c3c38-3f3d.00003c3c38
    16:10:7f:1010:0e0e0c0c.60607070-0e0e0e08.60607070-0f0e0e.60607070-0f0f0c.60607070 14:9:7f:000302:0e0c0c0c.707070-0f0c0c08.707070-0f0c0c04.707070
    13:8:7f:4060:070706.381838-070703.38181c-030707.3c1818 14:9:7f:0000404040:0e0e0e.70703020-070707.383838-7c78.0000383838
    12:9:7f:0003011030:0f0c0e.70703020-0f0c0e.707070-1f1c10.00000e0e0e 14:8:7f:1010:0e0e06.606078-0f0f.60606060-0f0f.606078-03030303.0c0c0c0c-0f0f.00001e1e-0f0f.00000f0f
    14:9:7f:000000020606:0e0e0e.707070-070707.1818181c-07070604.383838-070707.383838
    14:10:7f:0000404060:0e0e0c0c.70703030-0e0e0e08.70703030-0f0e0e.70703030-0f0f0c.70703030-7c7c.00003c3c18
    13:9:7f:00040407:1f0303.607838-0f0b03.30303818-0f0b03.707070-0f0b03.707038-1f0303.00383838-1f0303.20383818
    13:8:7f:202060:06060606.18181818-070706.18181818-1e1e.00001e1e 12:8:7f:00001808:0e0e06.707060-06060606.7878-0f0f.707060-070706.7878
    13:9:7f:00404000080c:0c0c0c0c04.70303030-070707.383838-7c3c.00003c3c04
    13:10:7f:0002022220:0e0c0c1c.70707040-0f0c0c0c.70707010-7c7c.00003c1c1c-3e3c20.00001c1c1e-7e3c.00003c1c1c-3f3c.00003c1c1c
    14:10:7f:602000000038:1e1e0c.0000303c3c-1e1e06.0000383c38-1f1f.00003c3838 16:11:7f:7301:0c0e0e0e.0070707060-0c0e0e0e.0070707030-0c0e0707.00707878
    12:7:7f:203828:1e0604.0000103838-1e0604.0000101c1c-1f06.0000103838-1f06.0000161e-1f03.00040707-1f06.00010707`,
};

/** Fläche des besten Rechtecks an einer langen Mauer ohne Wasser */
const frei = (zaun: number, spalten: number) => Math.max(...[1, 2, 3, 4, 5, 6].map((x) => x * Math.min(spalten, zaun - 2 * x)));

function erzeuge(level: Level, rng: Rng): Draft {
  const teile = pick(rng, RAETSEL[level].split(/\s+/)).split(":"), spalten = level === 3 ? 7 : 8, zeilen = 6, um = coin(rng), tausch = level === 3 && coin(rng);
  const zaun = Number(teile[0]), beste = Number(teile[1]), rechteck = level === 3 ? 0 : Number(teile[2]), [mauerHex, wasserHex, loesungen] = teile.slice(-3);
  // Nummern der Kästchen einer Maske, auf Wunsch links und rechts vertauscht
  const nummern = (hex: string) => (hex.match(/../g) ?? []).map((h) => parseInt(h, 16)).flatMap((m, y) => Array.from({ length: spalten }, (_, x) => x).filter((x) => (m >> (um ? spalten - 1 - x : x)) & 1).map((x) => y * spalten + x));
  const brett: WeideBrett = { art: "weide", spalten, zeilen, wasser: nummern(wasserHex), mauer: nummern(mauerHex), zaun, herden: level === 3 ? 2 : 1 };
  const stand = (l: string, anders = tausch): WeideStand => { const farben: number[] = Array(spalten * zeilen).fill(0); l.split(".").forEach((h, f) => nummern(h).forEach((i) => { farben[i] = (f === 0) === anders ? 2 : 1; })); return { art: "weide", farben }; };
  const alle = loesungen.split("-").flatMap((l) => (level === 3 ? [stand(l), stand(l, !tausch)] : [stand(l)])), eigen = alle[0];
  const mauern = (s: WeideStand, f: number) => brett.mauer.filter((x) => s.farben[x] === f).length, kaestchen = (n: number) => `${n} Kästchen`;
  const mass = (s: WeideStand) => { const xs = s.farben.flatMap((f, i) => (f ? [i % spalten] : [])), ys = s.farben.flatMap((f, i) => (f ? [Math.floor(i / spalten)] : [])); return { tief: Math.max(...ys) + 1, hoch: Math.max(...ys) - Math.min(...ys) + 1, breit: Math.max(...xs) - Math.min(...xs) + 1 }; };
  const satz = (s: WeideStand) => [`reicht die Weide ${mass(s).tief} Kästchen tief und liegt an ${mauern(s, 1)} Kästchen der Mauer.`, `reicht die Weide über ${mass(s).hoch} Zeilen und ${mass(s).breit} Spalten.`, `liegen die Schafe an ${mauern(s, 1)} und die Ziegen an ${mauern(s, 2)} Kästchen der Mauer.`][level - 1];
  const { tipp, mehr } = tippDrei(alle, eigen, (s) => s, (s) => `Bei jeder Lösung ${satz(s)}`, (s) => `Bei einer Lösung ${satz(s)}`);
  const k = level === 3 ? 3 : 2, flaeche = `x · (${zaun} − ${k}x)`, ohneWasser = level === 1 ? frei(zaun, spalten) : 0;
  return knobelAufgabe({
    frage: level === 3 ? `Färbe zwei gleich große Weiden, eine für Schafe, eine für Ziegen, so groß wie möglich. Du hast ${zaun} Stück Zaun, an Mauer und Teich brauchst du keinen.` : `Färbe eine zusammenhängende Weide, so groß wie möglich. Du hast ${zaun} Stück Zaun, an Mauer und Teich brauchst du keinen.`,
    regelzeile: level === 3 ? "Zaun zwischen den Weiden zählt nur einmal." : "Ein Stück Zaun ist so lang wie eine Kästchenseite.",
    brett, loesung: eigen, formeln: true, ablauf: { dauer: 3 },
    anzeige: level === 3 ? [{ name: `Zaun, höchstens ${zaun}`, wert: { m: "weide.zaun" } }] : [{ name: "Kästchen", wert: { m: "weide.groesse" }, bisher: "gross" }, { name: `Zaun, höchstens ${zaun}`, wert: { m: "weide.zaun" } }],
    regeln: [{ r: "weide.einstueck" }, { r: "weide.zaun" }, ...(level === 3 ? [{ r: "weide.gleich" }] : []), { r: "bestes", wert: { m: "weide.groesse" }, ziel: beste, richtung: "gross", satz: level === 3 ? "Jede Weide hat {ist} Kästchen. Es geht noch größer." : "Deine Weide hat {ist} Kästchen. Es geht noch größer." }],
    tipps: [
      ["Ist an der Mauer wirklich ein Quadrat am besten? Und was spart der Teich?", "Wo ist die Grenze geschenkt? Achte auf Mauer und Wasser.", "Lege die Weiden so, dass ein Zaun für beide zählt."][level - 1],
      [`Ist die Weide x tief, bleiben von der Mauer aus ${zaun} − 2x Zaun für die lange Seite. Wann ist ${flaeche} am größten? Schieb die Weide dann ans Wasser.`, "Such erst das beste Rechteck an der Mauer. Verforme es dann so, dass Wasser am Rand oder mitten in der Weide liegt.", `Liegen beide an der Mauer, gehen drei Zäune von ihr weg. Sind sie x lang, bleiben ${zaun} − 3x für den langen Zaun davor.`][level - 1],
      tipp,
    ], ...mehr,
    weg: level === 1 ? [
      { titel: "An der Mauer", text: "An einer langen Mauer fällt eine Seite weg. Mit Tiefe x ist die Fläche", rechnung: [flaeche] },
      { titel: "Der Scheitel", text: `Der Scheitel dieser Parabel liegt bei x = ${fmt(zaun / 4)}. Mit ganzen Kästchen sind ohne Wasser ${ohneWasser} Kästchen möglich.` },
      { titel: "Ans Wasser", text: `Am Ufer kostet die Grenze nichts. ${rechteck > ohneWasser ? `Ein Rechteck am Wasser schafft ${kaestchen(rechteck)}.` : "Mit einem Rechteck wird es hier trotzdem nicht mehr."}` },
      { titel: "Um das Wasser herum", text: `Eine Weide, die um das Wasser herumreicht, schafft ${beste}. Größer geht es mit ${zaun} Stück Zaun nicht.` },
    ] : level === 2 ? [
      { titel: "Erst ein Rechteck", text: `Das beste Rechteck hat hier ${kaestchen(rechteck)}.` },
      { titel: "Dann verformen", text: "An Wasser und Mauer kostet die Grenze nichts. Auch ein Teich mitten in der Weide kostet keinen Zaun. So bleibt Zaun für weitere Kästchen." },
      { titel: "Ergebnis", text: `Größer als ${kaestchen(beste)} geht es mit ${zaun} Stück Zaun nicht.` },
    ] : [
      { titel: "Nebeneinander", text: "Liegen beide Weiden nebeneinander an der Mauer, ist die Fläche zusammen", rechnung: [flaeche] },
      { titel: "Der Scheitel", text: `Der Scheitel liegt bei x ${zaun % 3 === 0 ? "=" : "≈"} ${fmt(Math.round((zaun / 6) * 100) / 100)}. Ganze Kästchen und Wasser verschieben das noch ein wenig.` },
      { titel: "Ergebnis", text: `Größer als ${kaestchen(beste)} je Weide geht es mit ${zaun} Stück Zaun nicht.` },
    ],
    ueberraschung: ["Ohne Wasser ist die beste Weide an einer langen Mauer kein Quadrat, sondern doppelt so lang wie tief.", `Mit einem Rechteck kommst du hier nur auf ${kaestchen(rechteck)}.`, "Ohne Wasser wären die Weiden am größten, wenn die Hälfte des Zauns in der langen Seite steckt und die andere Hälfte in den drei kurzen."][level - 1],
  });
}

export const parabelHirte = raetselBlock("knobel-parabel-hirte", erzeuge);
