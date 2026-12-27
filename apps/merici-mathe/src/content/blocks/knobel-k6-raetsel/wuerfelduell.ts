// knobel-zwei-wuerfel: Würfelduell. Würfel mit Karten beschriften, sodass der richtige öfter gewinnt. Es zählt nur, wie oft, nicht wie hoch.
import { karten, kartenBrett, knobelAufgabe, type KartenBrett, type StandVon, type Teil } from "@schule/luecken/src/content/knobel";
import { siege, WUERFELNAME, type Wuerfelfarbe } from "@schule/luecken/src/content/knobel/bild-duell";
import type { Level, Rng } from "../../types";
import { gruppen } from "../knobel-k5-raetsel/suche-c";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** „4,7,11;1,2,3,5“: feste Würfel, zuletzt die Karten */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => e.split(";").map((t) => t.split(",").map(Number)));
const EINER = liste(`4,7,11;1,2,3,5,6,8,10,12 2,4,11;1,3,5,7,8,9,10,12 2,6,11;1,3,4,7,8,9,10,12 1,7,12;2,4,5,6,8,9,10,11 4,6,10;1,2,5,7,8,9,11,12 4,5,8;1,2,3,6,9,10,11,12
  3,9,11;1,2,4,5,6,7,10,12 1,3,9;2,4,5,6,7,8,10,11 2,7,12;1,3,4,5,6,8,9,10 1,7,10;2,3,4,5,6,8,9,11 5,6,9;1,2,3,4,7,8,11,12 1,4,10;2,3,5,7,8,9,11,12
  3,5,10;1,2,4,6,7,8,9,11 4,6,8;1,3,5,7,9,10,11,12 6,9,11;1,3,4,5,7,8,10,12 2,7,11;1,3,4,6,8,9,10,12 2,8,11;1,3,4,5,6,7,10,12 3,4,12;1,5,6,7,8,9,10,11
  2,7,12;1,3,4,5,6,8,9,11 5,6,9;2,3,4,7,8,10,11,12 3,7,12;1,2,4,5,6,8,9,11 1,4,11;2,3,6,7,8,9,10,12 5,8,10;1,2,3,4,6,7,9,12 4,6,8;1,2,3,5,7,9,10,12
  4,5,7;1,2,3,6,8,9,10,11 1,8,11;2,4,5,6,7,9,10,12 6,8,9;1,2,3,4,5,7,10,11 3,5,10;1,2,4,6,7,9,11,12 2,5,12;1,4,6,7,8,9,10,11 1,7,9;2,4,5,6,8,10,11,12
  5,9,11;1,2,3,4,7,8,10,12 6,9,10;1,2,3,5,7,8,11,12 6,7,8;1,2,3,5,9,10,11,12 3,8,9;1,2,4,5,6,7,10,12 1,2,11;3,4,6,7,8,9,10,12 4,9,11;1,2,3,5,6,7,8,12
  5,7,9;2,3,4,6,8,10,11,12 1,5,11;3,4,6,7,8,9,10,12 2,6,11;1,3,5,7,8,9,10,12 1,8,11;3,4,5,6,7,9,10,12 2,8,11;1,3,4,5,6,9,10,12 2,4,10;1,3,5,6,7,8,9,12
  1,2,12;3,4,5,7,8,9,10,11 2,9,10;1,3,4,5,6,7,8,12 5,7,9;1,2,3,4,6,8,10,12 1,5,11;2,3,4,6,7,9,10,12 1,6,11;2,3,5,7,8,9,10,12 1,7,12;2,3,4,5,6,8,9,10
  1,6,11;2,3,4,5,7,8,9,10 3,8,10;2,4,5,6,7,9,11,12 3,9,11;1,2,4,6,7,8,10,12 4,5,7;1,2,3,6,8,9,10,12 4,8,10;1,2,3,6,7,9,11,12 3,8,10;1,2,4,5,6,7,9,11
  5,7,12;2,3,4,6,8,9,10,11 1,9,11;3,4,5,6,7,8,10,12 2,5,10;1,3,4,6,7,8,9,12 1,5,10;2,3,4,6,7,8,9,11 4,6,10;1,2,3,5,7,8,11,12 4,6,11;1,2,3,5,7,9,10,12`);
const KREIS = liste(`1,6,11;3,4,9;2,5,7,8,10,13,14,15 5,11,13;7,10,12;1,2,3,4,6,8,9,15 1,9,15;3,7,12;2,4,6,8,10,11,13,14 2,12,14;4,7,11;1,3,6,8,9,10,13,15
  5,10,13;2,4,15;1,3,6,8,9,11,12,14 2,7,13;4,6,10;1,3,8,9,11,12,14,15 4,11,14;6,9,13;1,2,3,5,8,10,12,15 7,11,12;4,6,15;1,2,5,8,9,10,13,14
  2,9,12;4,6,7;1,3,5,8,10,11,14,15 3,11,15;5,9,14;1,4,6,7,8,10,12,13 3,13,14;5,8,11;1,2,4,6,7,10,12,15 4,7,9;3,6,11;2,5,8,10,12,13,14,15
  3,9,14;5,7,8;1,2,4,6,10,11,12,15 3,9,12;6,7,11;1,2,4,5,8,10,13,14 5,8,12;2,3,15;1,4,6,7,9,10,11,14 5,8,11;3,6,13;1,2,4,7,10,12,14,15 3,4,13;1,7,9;2,5,6,8,11,12,14,15
  5,8,9;3,4,12;1,6,7,10,11,13,14,15 7,8,14;6,12,13;1,2,3,4,5,9,10,11 4,9,12;1,8,14;2,3,6,7,10,11,13,15 3,7,14;5,6,12;1,2,4,8,9,11,13,15
  2,13,14;4,9,10;1,3,5,6,8,11,12,15 5,8,14;3,10,12;2,4,6,7,9,11,13,15 3,4,12;1,7,10;2,5,6,8,9,11,14,15 7,9,10;2,4,15;1,3,5,6,8,11,13,14
  8,11,13;3,5,15;1,2,4,6,7,9,12,14 3,11,13;5,7,10;2,4,6,8,9,12,14,15 3,7,13;1,6,15;2,4,5,8,9,10,11,14 2,12,14;6,8,9;1,3,4,7,10,11,13,15
  3,6,12;1,8,10;2,4,5,7,9,13,14,15 1,10,15;5,9,13;2,3,4,6,7,11,12,14 3,10,12;1,7,15;2,5,6,8,9,11,13,14 5,10,15;7,9,14;1,3,4,6,8,11,12,13
  5,6,7;2,4,11;1,3,8,9,10,12,14,15 5,8,14;2,11,12;3,4,6,7,9,10,13,15 3,8,12;2,5,14;1,6,7,9,10,11,13,15 6,9,15;5,12,13;1,2,3,4,8,10,11,14
  6,8,15;4,11,12;1,2,3,5,7,9,10,13 5,7,14;1,9,13;3,4,6,8,10,11,12,15 6,8,9;2,3,13;1,4,7,10,11,12,14,15 3,9,13;5,6,12;1,2,4,7,10,11,14,15
  4,6,11;2,5,13;1,3,7,8,10,12,14,15 7,10,12;4,5,15;1,2,3,6,8,9,11,13 1,9,14;4,5,11;2,3,6,7,10,12,13,15 5,11,13;1,10,15;2,3,4,7,8,9,12,14
  5,11,12;3,10,14;1,2,4,7,8,9,13,15 1,11,14;5,6,7;2,4,8,9,10,12,13,15 5,11,12;3,4,15;1,2,6,8,9,10,13,14 2,10,14;4,8,12;3,5,6,7,9,11,13,15
  5,9,11;4,8,13;1,2,3,6,10,12,14,15 10,11,12;2,4,15;1,3,5,6,7,9,13,14 4,5,12;2,7,10;1,3,6,8,9,11,13,15 1,9,15;4,7,13;2,3,5,6,8,10,11,14
  6,12,13;4,9,15;1,2,3,5,7,8,11,14 7,12,13;5,11,15;1,2,3,4,8,9,10,14 3,11,13;1,7,15;4,5,6,8,9,10,12,14 7,10,15;2,12,14;1,3,5,6,8,9,11,13
  2,10,14;6,8,9;1,4,5,7,11,12,13,15 2,9,13;5,7,12;1,4,6,8,10,11,14,15 4,5,15;3,8,11;1,2,6,7,9,10,12,14`);
/** „1,3“: Karten, die auf Rot und Blau festliegen */
const NEUN = liste(`1,3 1,4 1,8 5,3 5,4 5,8 9,3 9,4 9,8 1,5 1,7 6,3 6,5 6,7 8,3 8,5 8,7 6,4 8,4 7,3 7,5 8,6 7,4 2,1 2,6 2,8 3,1 3,6 3,8 9,1 9,6 3,7 4,1 4,6 4,8 4,7 2,5 2,9 6,1 6,9 7,1
  7,9 3,2 4,2 8,2 3,4 3,9 5,2 5,9 7,2 4,3 4,9`).map((e) => e[0]);

const FARBEN: Wuerfelfarbe[] = ["rot", "blau", "gruen"], PLAETZE = [[0, 1, 2], [3, 4, 5], [6, 7, 8]], ab = (g: number) => ({ farbe: FARBEN[g], plaetze: PLAETZE[g] });
/** Würfel g bei (0, y): Feld und drei Plätze; fest = Nummern fester Karten */
const wuerfel = (g: number, y: number, fest: (number | undefined)[] = []): Teil[] => [
  { k: "bild", x: 0, y, b: 3.5, h: 1.7, bild: { art: "duellwuerfel", farbe: FARBEN[g] } },
  ...[0, 1, 2].map((i): Teil => ({ k: "platz", x: 0.17 + i * 1.08, y: y + 0.57, name: `${WUERFELNAME[FARBEN[g]]}, ${i + 1}. Zahl`, ...(fest[i] === undefined ? {} : { fest: fest[i] }) })),
];
const oefter = (a: number, b: number, mehr = {}) => ({ r: "duell.oefter", a: ab(a), b: ab(b), ...mehr });
const lege = (zahlen: readonly number[], alle: readonly number[]): StandVon<KartenBrett> => ({ art: "karten", plaetze: zahlen.map((z) => alle.indexOf(z)) });
const REGELZEILE = "Jede Zahl steht auf zwei gegenüberliegenden Seiten, alle Seiten kommen gleich oft.";
const summe = (l: readonly number[]) => l.reduce((a, b) => a + b, 0);

function einer(rng: Rng): Draft {
  const [rot, vorrat] = pick(rng, EINER), alle = [...rot, ...vorrat], loesungen = gruppen(vorrat.length, 3).map((g) => g.map((i) => vorrat[i - 1])).filter((b) => summe(b) < summe(rot) && siege(b, rot) >= 5), muster = loesungen[0], mehrere = loesungen.length > 1;
  const verrat = (l: number[]) => `Bei ${mehrere ? "einer" : "der"} Lösung trägt Blau die ${Math.max(...l)}.`, schlaegt = (z: number) => rot.filter((r) => z > r).length, [a, b, c] = [...muster].reverse();
  const brett = kartenBrett([...wuerfel(0, 0, [0, 1, 2]), ...wuerfel(1, 1.95), { k: "bild", x: 3.7, y: 0.05, b: 3.3, h: 3.6, bild: { art: "duelltafel", a: ab(1), b: ab(0), erst: "geprueft" } }], karten(...alle));
  return knobelAufgabe({
    brett, loesung: lege([...rot, ...muster], alle), formeln: true, ablauf: { dauer: 2 }, regelzeile: REGELZEILE,
    frage: "Beschrifte den blauen Würfel mit drei Karten. Er soll öfter gewinnen als der rote, obwohl seine Zahlen zusammen kleiner sind.",
    regeln: [{ r: "duell.kleiner", klein: PLAETZE[1], gross: PLAETZE[0], namen: ["Blau", "Rot"] }, oefter(1, 0, { mitGegner: true })],
    anzeige: [{ name: "Summe Rot", wert: { m: "duell.summe", plaetze: PLAETZE[0] } }, { name: "Summe Blau", wert: { m: "duell.summe", plaetze: PLAETZE[1] } }],
    tipps: ["Es zählt nicht, wie hoch Blau gewinnt. Es zählt nur, wie oft.", "Notiere je Karte, wie viele rote Zahlen sie schlägt. Gesucht sind zusammen mindestens 5.", verrat(muster)],
    ...(mehrere ? { tippJeLoesung: loesungen.map((l) => ({ loesung: lege([...rot, ...l], alle), tipp: verrat(l) })) } : {}),
    weg: [
      { titel: "Zwei starke Karten", text: `Die ${a} schlägt ${schlaegt(a) === 3 ? "alle drei roten Zahlen" : `${schlaegt(a)} rote Zahlen`}, die ${b} schlägt ${schlaegt(b)}.` },
      { titel: "Die dritte Karte", text: `Die Summe muss kleiner als ${summe(rot)} bleiben. Dafür reicht die ${c}${schlaegt(c) ? `, sie schlägt noch ${schlaegt(c)}` : ". Sie verliert immer, das macht nichts"}.` },
      { titel: "Zählen", text: `Blau gewinnt ${siege(muster, rot)} von 9 Paaren.`, rechnung: [`${[...muster].join(" + ")} = ${summe(muster)}`, `${[a, b, c].map(schlaegt).join(" + ")} = ${siege(muster, rot)}`] },
    ],
    ueberraschung: "Blau würfelt im Durchschnitt weniger als Rot und gewinnt trotzdem öfter.",
  });
}

/** drei Würfel untereinander, neben jedem die Tafel gegen den nächsten im Kreis */
const dreier = (fest: (number | undefined)[][], erst: boolean[]): Teil[] => [
  ...[0, 1, 2].flatMap((g) => wuerfel(g, g * 1.85, fest[g])),
  ...[0, 1, 2].map((g): Teil => ({ k: "bild", x: 3.7, y: g * 1.85, b: 3.3, h: 1.7, bild: { art: "duelltafel", a: ab(g), b: ab((g + 1) % 3), ...(erst[g] ? { erst: "geprueft" as const } : {}) } })),
];

function kreis(rng: Rng): Draft {
  const [rot, blau, vorrat] = pick(rng, KREIS), alle = [...rot, ...blau, ...vorrat], loesungen = gruppen(vorrat.length, 3).map((g) => g.map((i) => vorrat[i - 1])).filter((g) => siege(g, rot) >= 5 && siege(blau, g) >= 5), muster = loesungen[0], mehrere = loesungen.length > 1;
  const verrat = (l: number[]) => `Bei ${mehrere ? "einer" : "der"} Lösung trägt Grün die ${l[1]}.`, schlaegt = (z: number, w: readonly number[]) => w.filter((r) => z > r).length;
  return knobelAufgabe({
    // die Nummern der ersten sechs Karten sind die festen Würfel
    brett: kartenBrett(dreier([[0, 1, 2], [3, 4, 5], []], [false, true, true]), alle.map((z) => ({ text: String(z) }))), loesung: { art: "karten", plaetze: [0, 1, 2, 3, 4, 5, ...muster.map((z) => 6 + vorrat.indexOf(z))] }, formeln: true, ablauf: { dauer: 2 }, regelzeile: REGELZEILE,
    frage: "Rot gewinnt öfter gegen Blau. Beschrifte Grün so, dass Grün öfter gegen Rot gewinnt und trotzdem Blau öfter gegen Grün.",
    regeln: [oefter(2, 0), oefter(1, 2)],
    tipps: ["Grün darf nicht zu stark sein, sonst schlägt es auch Blau.", "Notiere zu jeder Karte: Wie viele rote schlägt sie, wie viele blaue?", verrat(muster)],
    ...(mehrere ? { tippJeLoesung: loesungen.map((l) => ({ loesung: { art: "karten" as const, plaetze: [0, 1, 2, 3, 4, 5, ...l.map((z) => 6 + vorrat.indexOf(z))] }, tipp: verrat(l) })) } : {}),
    weg: [
      { titel: "Gegen Rot", text: `Von den drei grünen Karten ${muster.join(", ")} schlägt jede so viele rote:`, rechnung: [`${muster.map((z) => schlaegt(z, rot)).join(" + ")} = ${siege(muster, rot)}`] },
      { titel: "Gegen Blau", text: `So viele blaue schlagen sie zusammen. Blau gewinnt also ${siege(blau, muster)} von 9:`, rechnung: [`${muster.map((z) => schlaegt(z, blau)).join(" + ")} = ${siege(muster, blau)}`] },
      { titel: "Beides passt", text: "Grün gewinnt öfter gegen Rot, Blau öfter gegen Grün." },
    ],
    ueberraschung: "Rot schlägt Blau, Blau schlägt Grün und Grün schlägt Rot. Einen besten Würfel gibt es nicht.",
  });
}

function neun(rng: Rng): Draft {
  const [r, b] = pick(rng, NEUN), frei = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((z) => z !== r && z !== b), alle = [r, b, ...frei], loesungen: number[][][] = [];
  for (const i of gruppen(7, 2)) for (const j of gruppen(7, 2)) {
    if (j.some((x) => i.includes(x))) continue;
    const rot = [r, ...i.map((x) => frei[x - 1])], blau = [b, ...j.map((x) => frei[x - 1])], gruen = frei.filter((z) => !rot.includes(z) && !blau.includes(z));
    if (siege(rot, blau) >= 5 && siege(blau, gruen) >= 5 && siege(gruen, rot) >= 5) loesungen.push([rot, blau, gruen]);
  }
  const verteilt = (l: number[][]) => l.every((w) => w.filter((z) => z >= 7).length === 1), muster = loesungen.find(verteilt)!, mehrere = loesungen.length > 1, zeile = (w: readonly number[]) => [...w].sort((x, y) => x - y);
  const verrat = (l: number[][]) => { const [x, y, z] = zeile(l[2]); return `Bei ${mehrere ? "einer" : "der"} Lösung trägt Grün die ${x}, die ${y} und die ${z}.`; }, liegt = (l: number[][]): StandVon<KartenBrett> => ({ art: "karten", plaetze: l.flat().map((z) => alle.indexOf(z)) });
  return knobelAufgabe({
    brett: kartenBrett(dreier([[0], [1], []], [false, false, false]), karten(...alle)), loesung: liegt(muster), formeln: true, ablauf: { dauer: 1.5 }, regelzeile: REGELZEILE,
    frage: "Verteile die Zahlen 1 bis 9 auf drei Würfel. Rot soll öfter gegen Blau gewinnen, Blau öfter gegen Grün und Grün öfter gegen Rot.",
    regeln: [oefter(0, 1), oefter(1, 2), oefter(2, 0)],
    tipps: ["Gewinnt ein Würfel gegen beide anderen, ist er zu stark. Nimm ihm eine große Karte weg.", "Bei einer Lösung liegen 7, 8 und 9 auf drei verschiedenen Würfeln.", verrat(muster)],
    ...(mehrere ? { tippJeLoesung: loesungen.map((l) => ({ loesung: liegt(l), tipp: verrat(l) })) } : {}),
    weg: [
      { titel: "Die großen Zahlen", text: "7, 8 und 9 kommen auf drei verschiedene Würfel, sonst wird einer zu stark." },
      { titel: "Eine Lösung", text: muster.map((w, g) => `${WUERFELNAME[FARBEN[g]]} trägt ${zeile(w).join(", ")}.`).join(" ") },
      { titel: "Zählen", text: `Rot gewinnt ${siege(muster[0], muster[1])} von 9 gegen Blau, Blau ${siege(muster[1], muster[2])} gegen Grün, Grün ${siege(muster[2], muster[0])} gegen Rot.` },
    ],
    ueberraschung: "Lass jemanden zuerst einen Würfel aussuchen. Du findest immer einen, der dagegen öfter gewinnt.",
  });
}

export const wuerfelduell = raetselBlock("knobel-zwei-wuerfel", (level: Level, rng) => (level === 1 ? einer(rng) : level === 2 ? kreis(rng) : neun(rng)));
