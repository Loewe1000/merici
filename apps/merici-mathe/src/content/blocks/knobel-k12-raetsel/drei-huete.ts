// knobel-test-positiv: Drei Hüte. Jeder sieht nur die Hüte der anderen; gewonnen ist ein Fall, wenn mindestens einer richtig ruft und keiner falsch.
// Fassungen: Personen vertauschen (6) und bei jeder Person Rot und Blau tauschen (8).
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { andere, fallGewonnen, gesamt, gewicht, type HueteBrett, hueteLoesungen, hutBruch, kachelDa, kachelIm } from "@schule/luecken/src/content/knobel/art-huete";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, randInt, shuffle } from "../util-knobel5";
import { teilTipp } from "../knobel-k10-raetsel/teil-tipp";
import { zahlwort } from "../knobel-k10-raetsel/fassungen";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

const NAMEN: [string, string, string] = ["Ida", "Tom", "Mia"], ER = ["sie", "er", "sie"];
// mögliche Fälle als Bits (hexadezimal, Fall = 1·Ida rot + 2·Tom rot + 4·Mia rot); Stufe 1: dazu die Zahl der Siege; Stufe 2: immer alle acht, dazu feste Kacheln mit
// Ruf (. nichts, r, b); Stufe 3: Wahrscheinlichkeiten für Rot (12 = 1/2) und der größte erreichbare Anteil
const LISTEN = [
  eintraege("e55 ad5 3d5 d95 e65 7c5 9d5 765 b95 e35 5e5 da5 e76 7e6 bd6 db6 ee5 de5 7b5 be5 3f5 f95 d75 bb5 fa5 775 f35 ed5 b75 7d5 7f6"),
  eintraege("ff5.6. ff9.A. ff0.3. ff1.2. ff8.B. ff4.7. ff2.7b9. ff0b1.B. ff5.6.A. ff3r7.B. ff5r7.Ab ff0.2r7. ff3r8.9r ff2.8rBb ff1b4.Br ff1.3r6b ff2b9bB. ff4r9.Bb ff5r6b7. ff9.A.Br ff5.8.Ar ff0.3.5."),
  eintraege("12-23-34:19/24 45-23-23:37/45 23-15-23:37/45 13-14-23:29/36 12-15-15:42/50 23-13-15:37/45 34-14-14:52/64 34-13-14:39/48 34-15-12:33/40 34-45-13:50/60 23-35-13:35/45 34-45-12:33/40 13-45-34:50/60 12-35-14:31/40 12-14-14:26/32 13-13-34:29/36 15-45-12:42/50 14-34-14:52/64 34-34-13:39/48 23-23-15:37/45 45-13-23:37/45 25-23-23:35/45 15-34-13:50/60 13-23-45:37/45 23-13-14:29/36 45-12-14:33/40 34-15-13:50/60 14-23-14:39/48 15-14-13:50/60 14-12-34:26/32"),
];
const FARBE = ["blau", "rot"], RUF = ["", "Rot", "Blau"];
const huete = (fall: number) => NAMEN.map((_, p) => FARBE[(fall >> p) & 1]).join(", ");
/** „wenn sie zwei rote Hüte sieht“ */
function sieht(k: number): string {
  const p = k >> 2, [a, b] = andere(p), u = k & 1, v = (k >> 1) & 1;
  return u === v ? `wenn ${ER[p]} zwei ${FARBE[u]}e Hüte sieht` : `wenn ${ER[p]} ${NAMEN[a]} mit ${FARBE[u]}em und ${NAMEN[b]} mit ${FARBE[v]}em Hut sieht`;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const roh = pick(rng, LISTEN[level - 1]), platz = shuffle(rng, [0, 1, 2]), dreh = randInt(rng, 0, 7);
  // Fall und Kachel in der neuen Fassung: Person p sitzt auf platz[p], Bit p von dreh tauscht dort die Farben
  const fall = (f: number) => [0, 1, 2].reduce((n, p) => n + ((((f ^ dreh) >> p) & 1) << platz[p]), 0), kachel = (k: number) => { const p = k >> 2, [a, b] = andere(p); return kachelIm(fall(((k & 1) << a) + (((k >> 1) & 1) << b)), platz[p]); };
  const bits = level === 3 ? 255 : parseInt(roh.slice(0, 2), 16), faelle = [...Array(8).keys()].filter((f) => (bits >> f) & 1).map(fall).sort((x, y) => x - y);
  const fest = level === 2 ? (roh.slice(2).match(/../g) ?? []).map(([k, r]): [number, number] => { const alt = parseInt(k, 16), t = (dreh >> (alt >> 2)) & 1; return [kachel(alt), r === "." ? 0 : (r === "r") === !t ? 1 : 2]; }).sort((x, y) => x[0] - y[0]) : [];
  const rot = level === 3 ? roh.split(":")[0].split("-").map((x, p): [number, number, number] => { const z = Number(x[0]), n = Number(x[1]); return [platz[p], (dreh >> p) & 1 ? n - z : z, n]; }).sort((x, y) => x[0] - y[0]).map(([, z, n]): [number, number] => [z, n]) : null;
  const ziel = level === 1 ? Number(roh[2]) : level === 2 ? 6 : Number(roh.split(":")[1].split("/")[0]);
  const brett: HueteBrett = { art: "huete", namen: NAMEN, faelle, ...(fest.length ? { fest } : {}), ...(rot ? { rot } : {}), ziel }, alle = hueteLoesungen(brett), rufe = (l: number[]) => l.filter(Boolean).length, wenig = Math.min(...alle.map(rufe)), eigen = pick(rng, alle.filter((l) => rufe(l) === wenig));
  const n = faelle.length, immer = ziel === n, lose = level === 2, fallzahl = zahlwort(n);
  const { tipp, mehr } = teilTipp(rng, alle, eigen, (l) => ({ art: "huete", rufe: l }), (l) => l.flatMap((r, k) => (r && !fest.some(([f]) => f === k) ? [`ruft ${NAMEN[k >> 2]} „${RUF[r]}“, ${sieht(k)}`] : [])));
  const verloren = faelle.filter((f) => !fallGewonnen(eigen, f)), plan = NAMEN.flatMap((q, p) => { const r = eigen.slice(4 * p, 4 * p + 4).flatMap((x, i) => (x ? [`„${RUF[x]}“, ${sieht(4 * p + i)}`] : [])); return r.length ? [`${q} ruft\n${r.join("\n")}`] : []; });
  const allein = Math.max(...NAMEN.map((_, p) => [0, 1, 2, 3].filter((v) => kachelDa(brett, 4 * p + v)).length)), einer = rot ? rot.map(([z, m]) => [Math.max(z, m - z), m]).reduce((x, y) => (x[0] * y[1] >= y[0] * x[1] ? x : y)) : null;
  return knobelAufgabe({
    frage: `Ida, Tom und Mia sehen nur die Hüte der anderen. Lege fest, wer wann die eigene Hutfarbe ruft, sodass sie ${immer ? `in allen ${fallzahl} Fällen` : rot ? `mit mindestens ${hutBruch(brett, ziel)} Wahrscheinlichkeit` : `in ${lose ? "mindestens " : ""}${zahlwort(ziel)} der ${fallzahl} Fälle`} gewinnen.`,
    regelzeile: "Alle rufen zugleich. Gewonnen ist, wenn mindestens einer richtig ruft und keiner falsch.",
    brett, regeln: [{ r: "huete.gewonnen" }], loesung: { art: "huete", rufe: eigen }, formeln: true, ablauf: { dauer: 4 },
    tipps: [
      rot ? "Rechne die acht Fälle aus. Welche sind so selten, dass man sie verlieren darf?" : lose ? "Ein einzelner Ruf ist immer nur in der Hälfte der Fälle richtig. In wie vielen Fällen darf überhaupt jemand falsch rufen?" : "Such eine Lage, in der einer an den Hüten der anderen seinen eigenen erkennt, weil der andere Fall nie vorkommt.",
      rot ? "Opfere wenige seltene Fälle. In jedem anderen Fall muss einer rufen, der nur in einem geopferten Fall falsch liegt." : lose ? "Lass die falschen Rufe alle in denselben Fall fallen, die richtigen dagegen in lauter verschiedene Fälle." : immer ? "Jeder mögliche Fall braucht jemanden, der ihn abdeckt. Beginne mit den Rufen, die gar nicht falsch sein können." : "Sichere Rufe zuerst. Danach opferst du einen Fall und lässt alle falschen Rufe dort zusammenfallen.",
      tipp,
    ],
    ...mehr,
    weg: [
      ...(rot ? [
        { titel: "Fälle gewichten", text: `So oft kommt jeder Fall unter ${gesamt(brett)} vor, Reihenfolge Ida, Tom, Mia:\n${faelle.map((f) => `${huete(f)}: ${gewicht(brett, f)}`).join("\n")}` },
        { titel: "Billig verlieren", text: "Jeder gewonnene Fall braucht einen Nachbarfall, der verloren geht und sich nur in einem Hut unterscheidet. Gesucht sind also seltene Fälle, die zusammen alle anderen als Nachbarn haben." },
      ] : lose ? [
        { titel: "Rufe zählen", text: "Jeder Ruf gilt für zwei Fälle: In einem ist er richtig, im anderen falsch. Richtige und falsche Rufe gibt es also gleich viele." },
        { titel: "Falsche bündeln", text: "Ein verlorener Fall kann drei falsche Rufe auf einmal schlucken. Sechs richtige Rufe in sechs Fällen kosten so nur zwei verlorene Fälle." },
      ] : [
        { titel: "Sichere Rufe", text: "Fällt einer von zwei Fällen weg, die für jemanden gleich aussehen, dann weiß er seine Hutfarbe." },
        immer ? { titel: "Alle Fälle abdecken", text: "Hier lässt sich jeder mögliche Fall mit einem sicheren Ruf gewinnen." } : { titel: "Einen Fall opfern", text: "Nicht jeder Fall lässt sich sicher gewinnen. Alle falschen Rufe kommen deshalb in dieselben Fälle." },
      ]),
      { titel: "Ein Plan", text: `${plan.join("\n")}` },
      { titel: "Was verloren geht", text: verloren.length ? `Verloren ${verloren.length === 1 ? "geht nur der Fall" : "gehen nur die Fälle"}\n${verloren.map(huete).join("\n")}${rot ? `\nGewonnen wird mit ${hutBruch(brett, ziel)}.` : ""}` : "Kein Fall geht verloren." },
    ],
    ueberraschung: rot ? `Allein wäre ${einer!.join("/")} das Beste, zusammen sind es ${hutBruch(brett, ziel)}.` : lose ? "Jeder einzelne Ruf stimmt nur mit 1/2. Zusammen gewinnen sie trotzdem mit 3/4, weil sich alle im selben Moment irren." : immer ? "Keiner sieht den eigenen Hut, und trotzdem geht es nie schief." : `Einer allein, der immer rät, käme hier nur auf ${allein} von ${n} Fällen.`,
  });
}
export const dreiHuete = raetselBlock("knobel-test-positiv", erzeuge);
