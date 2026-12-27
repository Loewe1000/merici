// knobel-zahl-achilles: Immer halb so weit. Wer den Käfer immer auf das Blatt zulaufen lässt, steht nach ein paar Schritten wieder in derselben Lage, nur kleiner.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { KAEFER_RICHTUNG, KAEFER_ZEICHEN, type KaeferBrett, kaeferDa, kaeferLauf, zeichenkette } from "@schule/luecken/src/content/knobel/art-kaefer";
import type { Level, Rng } from "../../types";
import { type Draft, coin, pick, raetselBlock } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

/** erster Schritt : Blatt. Start ist beim Doppelten des ersten Schritts, der Strahl geht bis zum Vierfachen */
const SCHLEIFE = eintraege(`21:36 42:48 42:96 42:120 42:24 42:144 15:36 15:24 45:96 15:44 30:56 30:32 60:48 30:16 15:52 45:144 15:4 30:112 31:32 62:120 62:128 31:24 62:40 31:16 31:108 31:28 62:24 31:8
  31:116 62:224 62:240 62:8 14:36 35:90 15:38 45:114 31:114 31:102 31:78 62:156 20:56 35:98 15:34 30:68 31:106 31:98 31:86 31:70 62:140 31:90 31:82 62:164 31:74`);
const ANLAUF = eintraege(`30:110 45:15 21:39 42:90 14:10 21:69 21:9 21:75 42:162 14:2 30:18 45:153 30:94 30:22 60:196 45:39 30:106 45:21 60:228 45:9 30:2 60:236 14:51 28:102 30:109 12:46 30:115 20:74
  40:148 30:107 14:47 42:141 14:43 28:90 14:41 28:78 28:62 30:103 30:101 30:91 60:194 14:37 28:66 20:66 30:99 50:155 30:89 30:83 12:38 24:76 36:102 24:52`);
/** erster Schritt : Blatt (rechts, hoch), Start in der Mitte */
const GITTER = eintraege(`7:-6,4 7:-2,-8 7:-4,8 7:4,-2 7.5:-2,8 7.5:-7,2 7.5:-4,2 7.5:-8,-3 7.5:4,-2 7.5:-9,4 7.5:-1,6 7:-4,-4 7:5,1 7.5:2,9 7:11,-1 7:-1,-9 7.5:7,-6 7:-2,2 7:-2,-2 7.5:-12,2
  7.5:-7,3 7.5:7,1 7.5:2,-2 7.5:-7,-7 7.5:6,-6 7.5:11,-1 7.5:1,-1 7.5:1,3 7.5:-1,-3 7.5:1,-11 7.5:-3,1 7.5:2,6`);

/** alle Programme, die zum Blatt führen; zuerst die kürzesten */
export function programme(b: KaeferBrett): number[][][] {
  const arten = b.strahl ? 3 : 5, listen = (bis: number) => { const out: number[][] = [[]]; for (const f of out) if (f.length < bis) for (let k = 0; k < arten; k++) out.push([...f, k]); return out; };
  const schleifen = listen(b.plaetze[1]).slice(1);
  return listen(b.plaetze[0]).flatMap((a) => schleifen.filter((s) => kaeferDa(b, [a, s])).map((s) => [a, s])).sort((p, q) => p.flat().length - q.flat().length);
}
const ZAHL = ["", "eine Karte", "zwei Karten", "drei Karten", "vier Karten", "fünf Karten"], zahl = (x: number) => String(x).replace(".", ",").replace("-", "−");

function erzeuge(level: Level, rng: Rng): Draft {
  const [vorn, hinten] = pick(rng, level === 1 ? SCHLEIFE : level === 2 ? ANLAUF : GITTER).split(":"), schritt = Number(vorn), roh = hinten.split(",").map(Number), strahl = level < 3;
  // Fassungen: rechts und links vertauscht, im Gitter auch oben und unten und die beiden Richtungen
  const quer = coin(rng), hoch = coin(rng), kipp = coin(rng), start: [number, number] = strahl ? [2 * schritt, 0] : [0, 0];
  const ziel: [number, number] = strahl ? [quer ? 4 * schritt - roh[0] : roh[0], 0] : (() => { const [x, y] = [quer ? -roh[0] : roh[0], hoch ? -roh[1] : roh[1]]; return kipp ? [y, x] : [x, y]; })();
  const brett: KaeferBrett = { art: "kaefer", schritt, start, ziel, plaetze: [[0, 5], [2, 4], [1, 4]][level - 1] as [number, number], ...(strahl ? { strahl: [0, 4 * schritt] } : {}) }, alle = programme(brett);
  // Muster: das kürzeste Programm ohne Aussetzen, sonst das kürzeste
  const eigen = alle.find((p) => !p.flat().includes(2)) ?? alle[0], stand = (p: number[][]) => ({ art: "kaefer" as const, faecher: p }), wie = ([, s]: number[][]) => `${ZAHL[s.length]} und beginnt mit ${KAEFER_ZEICHEN[s[0]]}.`;
  const drei = tippDrei(alle, eigen, stand, (p) => `Die Schleife hat ${wie(p)}`, (p) => `Bei einer Lösung hat die Schleife ${wie(p)}`), [an, schleife] = eigen, lauf = kaeferLauf(brett, eigen, an.length + schleife.length);
  // Rechnung bis zum Ende der ersten Runde; danach ist es dieselbe Lage in klein
  const achse = strahl || schleife.concat(an).every((k) => KAEFER_RICHTUNG[k][1] === 0) ? 0 : null, weg = an.concat(schleife).map((k, i) => ({ d: KAEFER_RICHTUNG[k][0], s: schritt / 2 ** i })), abstand = (p: [number, number]) => ziel[0] - p[0], vorher = lauf[an.length], nachher = lauf[lauf.length - 1], mal = 2 ** schleife.length;
  return knobelAufgabe({
    frage: `Der Käfer läuft ohne Ende, jeder Schritt ist halb so lang wie der vorige. ${level === 1 ? "Lege eine Schleife, sodass er am Blatt zur Ruhe kommt." : "Erst kommt der Anlauf, dann immer wieder die Schleife. Er soll am Blatt zur Ruhe kommen."}`,
    regelzeile: `${strahl ? `Start bei ${start[0]}, Blatt bei ${ziel[0]}, erster Schritt ${zahl(schritt)} cm.` : `Der erste Schritt ist ${zahl(schritt)} Kästchen lang.`} Bei ○ setzt er einen Schritt lang aus, auch der zählt beim Halbieren mit.`,
    brett, regeln: [{ r: "kaefer.ruht" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 4 },
    tipps: [
      strahl ? "Wie weit kann der Käfer nach dem ersten Schritt insgesamt noch kommen?" : "Wie weit ist es zum Blatt nach rechts oder links, wie weit nach oben oder unten?",
      strahl ? "Lass ihn immer auf das Blatt zulaufen und schreib die Richtungen auf. Irgendwann wiederholen sie sich." : "Lass ihn immer in die Richtung laufen, in der noch mehr fehlt. Schreib die Richtungen auf.",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Rest", text: "Alle weiteren Schritte zusammen sind höchstens so lang wie der letzte Schritt. Weiter weg darf das Blatt dann nicht mehr sein." },
      { titel: "Immer hin zum Blatt", text: "Nach jedem Schritt neu entscheiden, bis sich die Lage im Kleinen wiederholt. Dort fängt die Schleife an." },
      ...(achse === 0 ? [{ titel: "Eine Runde", text: `Am Anfang der Schleife fehlen bis zum Blatt ${zahl(Math.abs(abstand(vorher)))} cm, am Ende der Runde ${zahl(Math.abs(abstand(nachher)))} cm. Das ist genau der ${mal}. Teil, und auch der nächste Schritt ist ${mal}-mal so kurz`, rechnung: [`${zahl(start[0])}${weg.map(({ d, s }) => (d ? ` ${d > 0 ? "+" : "−"} ${zahl(s)}` : "")).join("")} = ${zahl(nachher[0])}`] }] : []),
      { titel: "Karten", text: `${an.length ? `Anlauf ${zeichenkette(an)}, dann Schleife` : "Schleife"} ${zeichenkette(schleife)}.` },
    ],
    ueberraschung: level === 2 ? "Nach zehn Schritten ist er schon weniger als 2 mm vom Blatt entfernt. Ganz da ist er nie." : `Unendlich viele Schritte, und zusammen sind es doch höchstens ${zahl(2 * schritt)}\u00a0${strahl ? "cm" : "Kästchen"}.`,
  });
}
export const kaefer = raetselBlock("knobel-zahl-achilles", erzeuge);
