// knobel-lgs-zahlen: Das Zahlenschloss. An Hebeln ziehen, bis alle Ringe auf 0 stehen; jeder Hebel dreht mehrere Ringe zugleich.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { HEBEL } from "@schule/luecken/src/content/knobel/form-schloss";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** „43:42.23.40:2.1.4:C“: Ringe am Anfang, je Hebel die Drehung der Ringe, Züge der Musterlösung, Hebel im dritten Tipp. Stufe 2: höchstens so viele Züge wie die Musterlösung */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => { const [ringe, hebel, zuege, tipp] = e.split(":"); return { ringe: [...ringe].map(Number), hebel: hebel.split(".").map((h) => [...h].map(Number)), zuege: zuege.split(".").map(Number), tipp: tipp ? HEBEL.findIndex((h) => h === tipp) : 0 }; });
type Eintrag = ReturnType<typeof liste>[number];
const ZWEI = liste(`97:30.41:3.3:A 14:03.31:1.3:B 27:23.31:3.4:B 44:21.31:2.4:B 71:32.43:3.1:A 81:01.13:3.2:A 17:23.34:3.1:A 47:03.34:5.2:A 92:41.12:2.3:B 18:10.23:1.4:B 47:34.23:2.5:B 53:13.32:3.4:B 52:34.31:1.4:B 83:34.01:4.1:A 82:03.13:4.2:A
  75:30.23:1.5:B 47:23.10:1.4:B 14:23.12:2.5:B 11:21.12:3.3:A 16:41.10:4.3:A 44:13.12:4.2:A 89:23.13:5.2:A 95:30.31:2.5:B 91:21.14:5.1:A 56:34.43:3.4:B 99:43.34:3.3:A 71:12.01:3.3:A 28:10.43:2.4:B 34:31.21:5.1:A 33:13.41:1.4:B`);
const DREI_KURZ = liste(`43:42.23.40:2.1.4:C 85:12.02.15:1.4.1:B 41:22.51.30:4.1.1:A 34:33.15.45:2.1.5:C 77:41.13.50:1.4.1:B 32:50.12.51:1.2.4:C 79:15.24.40:1.4.1:B 39:30.12.03:1.4.1:B 75:01.42.12:1.2.5:C 37:45.14.34:1.4.3:B 66:30.25.53:1.3.3:B
  53:53.30.25:4.1.1:A 77:34.14.23:3.2.1:A 45:34.35.40:5.1.2:A 26:32.45.05:2.3.1:B 15:43.13.02:2.1.3:C 81:54.35.32:2.1.3:C 29:11.15.32:4.1.1:A 14:40.11.43:3.3.1:A 54:25.33.13:1.3.4:C 77:41.50.35:3.1.2:A 46:33.12.30:4.1.1:A
  15:25.12.02:3.3.2:A 41:01.54.10:5.1.1:A 82:22.13.55:2.3.1:B 41:21.10.55:4.3.1:A 16:10.02.23:1.1.4:C 96:12.13.24:1.2.4:C 73:30.31.24:4.3.1:A 17:22.51.32:4.1.2:A 96:55.52.25:1.2.3:C 48:13.55.44:3.1.2:A 74:15.43.05:5.2.1:A
  96:05.13.54:1.1.4:C 99:14.44.53:2.1.3:C 38:21.54.01:1.5.1:B`);
const DREI_RINGE = liste(`925:011.101.110:1.4.7 853:211.121.112:1.4.6 645:322.232.223:4.6.5 215:411.141.114:2.9.1 495:233.323.332:1.6.2 215:011.101.110:3.2.6 736:211.121.112:2.6.3 697:322.232.223:6.3.5 176:411.141.114:6.4.1 521:233.323.332:7.4.3
  154:011.101.110:1.5.4 673:211.121.112:3.2.6 937:322.232.223:5.1.7 947:411.141.114:7.2.1 415:233.323.332:4.1.5 321:011.101.110:5.4.3 178:211.121.112:8.2.1 719:322.232.223:5.1.3 369:411.141.114:5.4.3 712:233.323.332:7.1.2
  732:011.101.110:6.2.1 596:211.121.112:5.1.4 659:322.232.223:4.5.1 826:411.141.114:1.3.5 716:233.323.332:3.7.2 235:011.101.110:2.3.5 354:211.121.112:5.3.4 152:322.232.223:7.3.6 853:411.141.114:1.2.6 895:233.323.332:1.2.8`);

const FRAGE_REGEL = "Am Hebel steht, wie weit er jeden Ring dreht. Nach der 9 kommt wieder die 0.";
const summe = (z: readonly number[]) => z.reduce((a, b) => a + b, 0);
const gedreht = (e: Eintrag, zuege: readonly number[], j: number) => e.ringe[j] + summe(e.hebel.map((h, i) => h[j] * zuege[i]));
/** „4 + 2 · 4 + 1 · 2 = 14“ */
const rechnung = (e: Eintrag, j: number, malZuerst: boolean) => `${[e.ringe[j], ...e.hebel.flatMap((h, i) => (h[j] ? [malZuerst ? `${e.zuege[i]} · ${h[j]}` : `${h[j]} · ${e.zuege[i]}`] : []))].join(" + ")} = ${gedreht(e, e.zuege, j)}`;
const ziehe = (z: readonly number[]) => { const t = z.map((n, i) => `${n}-mal an ${HEBEL[i]}`); return `Zieh ${t.slice(0, -1).join(", ")} und ${t.at(-1)}.`; };
/** Züge an A und B (zusammen möglichst wenige), die einen Ring stehen lassen und den anderen drehen */
function stehenLassen(e: Eintrag): { a: number; b: number; steht: number } {
  let beste = { a: 0, b: 0, steht: 0, n: 99 };
  for (const steht of [0, 1]) for (let a = 1; a < 10; a++) for (let b = 1; b < 10; b++) {
    const dreht = (j: number) => (a * e.hebel[0][j] + b * e.hebel[1][j]) % 10;
    if (dreht(steht) === 0 && dreht(1 - steht) !== 0 && a + b < beste.n) beste = { a, b, steht, n: a + b };
  }
  return beste;
}
/** wenigste Züge ohne alle drei Hebel: „Nur mit A und B …“ */
function ohneEinen(e: Eintrag): { hebel: number[]; n: number } {
  let beste = { hebel: [] as number[], n: 999 };
  for (let a = 0; a < 20; a++) for (let b = 0; b < 20; b++) for (let c = 0; c < 20; c++) {
    const z = [a, b, c], n = a + b + c;
    if ((a && b && c) || !n || n >= beste.n || !e.ringe.every((_, j) => gedreht(e, z, j) % 10 === 0)) continue;
    beste = { hebel: z.flatMap((x, i) => (x ? [i] : [])), n };
  }
  return beste;
}
/** Stufe 3: gibt es genau eine Lösung mit 0 bis 9 Zügen je Hebel? */
function einzig(e: Eintrag): boolean {
  let n = 0;
  for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) for (let c = 0; c < 10; c++) if (e.ringe.every((_, j) => gedreht(e, [a, b, c], j) % 10 === 0)) n++;
  return n === 1;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const e = pick(rng, level === 1 ? ZWEI : level === 2 ? DREI_KURZ : DREI_RINGE), n = summe(e.zuege);
  const basis = {
    brett: { art: "zahlen" as const, form: "schloss" as const, schloss: { ringe: e.ringe, hebel: e.hebel, ...(level === 2 ? { hoechstens: n } : {}) }, felder: e.hebel.map((_, i) => ({ name: HEBEL[i], titel: `Hebel ${HEBEL[i]}`, stell: "stufen" as const, stellen: 2, von: 0, bis: 99 })) },
    regeln: [{ r: "schloss.offen" }, ...(level === 2 ? [{ r: "schloss.zuege", weiter: true }] : [])],
    loesung: { art: "zahlen" as const, texte: e.zuege.map(String) }, regelzeile: FRAGE_REGEL, ablauf: { dauer: 1.3 }, formeln: true,
  };
  if (level === 1) {
    const s = stehenLassen(e);
    return knobelAufgabe({
      ...basis, frage: "Zieh an den Hebeln, bis beide Ringe auf 0 stehen.",
      tipps: ["Zieh erst nur an einem Hebel und schau zu. Welche Zahlen kommen bei jedem Ring vor?", "Bring zuerst einen Ring auf 0. Suche dann Züge, die am Ende nur den anderen Ring ändern.", `An Hebel ${HEBEL[e.tipp]} ziehst du ${e.zuege[e.tipp]}-mal.`],
      weg: [
        { titel: "Ein Ring bleibt stehen", text: `${s.a}-mal Hebel A und ${s.b}-mal Hebel B lassen Ring ${s.steht + 1} stehen und drehen nur Ring ${2 - s.steht}. Damit kannst du die Ringe nacheinander einstellen.` },
        ...[0, 1].map((j) => ({ titel: j ? "Der andere Ring" : "Die Züge", text: `${j ? "" : `${ziehe(e.zuege)} `}Ring ${j + 1}`, rechnung: [rechnung(e, j, false)] })),
        { titel: "Nur die letzte Ziffer", text: "Die Ringe zeigen nur die letzte Ziffer, und die ist beide Male 0." },
      ],
      ueberraschung: "Zieh zehnmal am selben Hebel, und alle Ringe stehen wieder wie vorher.",
    });
  }
  if (level === 2) {
    const o = ohneEinen(e), fehlen = e.ringe.map((r) => 10 - r);
    return knobelAufgabe({
      ...basis, frage: `Stell beide Ringe auf 0, mit höchstens ${n} Zügen.`,
      tipps: ["Öffne das Schloss erst einmal irgendwie und zähle deine Züge. Schreib dir auf, wie oft du welchen Hebel ziehst.", "Wie weit muss sich jeder Ring noch drehen? Es dürfen auch 10 oder 20 mehr sein.", `Bei einer Lösung ziehst du ${e.zuege[e.tipp]}-mal an Hebel ${HEBEL[e.tipp]}.`],
      weg: [
        { titel: "Die Lücken", text: `Ring 1 fehlen ${fehlen[0]} Schritte bis zur 0 oder ${fehlen[0] + 10} oder ${fehlen[0] + 20}, Ring 2 fehlen ${fehlen[1]} oder ${fehlen[1] + 10} oder ${fehlen[1] + 20}.` },
        { titel: "Beide zugleich", text: "Gesucht sind Züge, die beide Lücken zugleich füllen." },
        ...[0, 1].map((j) => ({ titel: j ? "Der andere Ring" : "Die Züge", text: `${j ? "" : `${ziehe(e.zuege)} `}Ring ${j + 1}`, rechnung: [rechnung(e, j, true)] })),
        { titel: "Zählen", text: `Das sind ${n} Züge. Mit weniger geht es nicht.` },
      ],
      ueberraschung: `Nur mit ${o.hebel.map((i) => HEBEL[i]).join(" und ")} geht das Schloss auch auf, aber erst nach ${o.n} Zügen.`,
    });
  }
  const je = summe(e.hebel[0]), alle = summe(e.ringe), [eigen, fremd] = [e.hebel[0][0], e.hebel[1][0]], mehr = eigen - fremd;
  return knobelAufgabe({
    ...basis, frage: "Zieh an den Hebeln, bis alle drei Ringe auf 0 stehen.",
    tipps: ["Was macht jeder Hebel mit der Summe aller drei Ringe? Vergleiche die drei Hebel.", `Ohne das Umspringen wächst die Summe jedes Mal um ${je}. Wie viele Züge können es dann zusammen sein?`, `${einzig(e) ? "Es sind" : "Bei einer Lösung sind es"} zusammen ${n} Züge.`],
    weg: [
      { titel: "Die Summe der Ringe", text: `Die Ringe ergeben zusammen ${alle}, jeder Zug bringt ${je} dazu. Am Ende muss die Summe auf 0 enden`, rechnung: [`${alle} + ${je} · ${n} = ${alle + je * n}`] },
      { titel: "Nur fremde Hebel", text: `Also können es ${n} Züge sein. ${fremd === 1 ? `Kämen alle von fremden Hebeln, würde jeder Ring um ${n} weitergedreht.` : `Wären alle ${n} an fremden Hebeln, käme zu jedem Ring dazu`}`, ...(fremd === 1 ? {} : { rechnung: [`${fremd} · ${n} = ${fremd * n}`] }) },
      { titel: "Der eigene Hebel", text: `Hebel A dreht Ring 1 um ${Math.abs(mehr)} ${mehr > 0 ? "weiter" : "weniger weit"} als B und C. Damit Ring 1 auf 0 steht, sind es ${e.zuege[0]}-mal A`, rechnung: [`${e.ringe[0]} + ${fremd} · ${n} ${mehr > 0 ? "+" : "−"} ${Math.abs(mehr)} · ${e.zuege[0]} = ${gedreht(e, e.zuege, 0)}`] },
      { titel: "Alle drei", text: ziehe(e.zuege) },
    ],
    ueberraschung: "Die Reihenfolge ist egal. Nur wie oft du an jedem Hebel ziehst, zählt.",
  });
}

export const schloss = raetselBlock("knobel-lgs-zahlen", erzeuge);
