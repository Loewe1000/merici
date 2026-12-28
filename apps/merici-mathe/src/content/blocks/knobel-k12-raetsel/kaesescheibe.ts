// knobel-ebene-zuordnen: Die Käsescheibe. Jede Seite der Scheibe liegt in einer Würfelfläche; aus ihrer Länge liest man mit Pythagoras die beiden Schenkel auf
// den Kanten zurück. Gespeichert: Kantenlänge, drei Marken des Schnitts und an wie vielen Stellen des Würfels diese Scheibe steckt.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { cm, ebeneAus, ECKNAMEN, type KaesewuerfelBrett, maasse, marken, orte, type Schnittfigur, schnittfigur, seiten } from "@schule/luecken/src/content/knobel/art-kaesewuerfel";
import { ebeneDurch, gleich3, minus3, ortText, type V, type V3 } from "@schule/luecken/src/content/knobel/raum";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock, sample, shuffle } from "../util-knobel5";
import { eintraege } from "../knobel-k9-raetsel/fassungen";
import { ebeneTex } from "./ebene-tex";
import { raumlage, raumpunkte } from "./raumlage";

const EINFACH = eintraege(`4003044403x48 4002044402x36 4001044401x24 4000044400x6 4034043444x24 4034042444x48 4034041444x48 4034040444x24 4024042444x24 4024041444x48
  4024040444x24 4014041444x24 4014040444x24 4004040444x8 4034043144x8 4034043244x24 4034043344x24 4034042344x48 4034041344x24 4034042244x24
  4024042344x24 4024041344x24 4014041344x8 4024042244x8 5004055504x60 5003055503x48 5002055502x36 5001055501x24 5000055500x6 5045054555x24 5045053555x48
  5045052555x48 5045051555x48 5045050555x24 5035053555x24 5035052555x48 5035051555x48 5035050555x24 5025052555x24 5025051555x48 5025050555x24
  5015051555x24 5015050555x24 5005050555x8 6005066605x72 6004066604x60 6003066603x48 6002066602x36 6001066601x24 6000066600x6 6056065666x24
  6056064666x48 6056063666x48 6056062666x48 6056061666x48 6056060666x24 6046064666x24 6046063666x48 6046062666x48 6046061666x48 6046060666x24
  6036063666x24 6036062666x48 6036061666x48 6036060666x24 6026062666x24 6026061666x48 6026060666x24 6016061666x24 6016060666x24 6006060666x8`);
const VIERECKE = eintraege(`4034040441x48 4040434441x48 4024040441x48 4040424441x48 4014040441x48 4004040414x24 4034040442x48 4034040443x48 4024030434x36 4014030424x48
  4004030414x24 4024040434x48 4004040424x24 4014040442x48 4024040443x48 4004020424x12 4004040434x24 4014040443x48 4014040434x48 4014040424x48
  4003014403x12 4024042434x24 4014041434x24 4003034403x24 4034041442x48 4034041443x48 4003024403x24 4034042443x48 4041434442x48 4002034402x24
  4024041442x48 4024041443x48 4024041434x48 4001034401x12 4014041424x24 4002024402x12 5005050515x24 5035040545x48 5025040535x72 5015040525x48
  5005040515x24 5005050525x24 5015030535x24 5005030525x24 5005050535x24 5005050545x24 5004015504x12 5035053545x24 5025052545x24 5015051545x24
  5004045504x24 5004025504x24 5035051545x48 5003045503x24 5004035504x24 5001045501x12 5015051525x24 5015051535x24 5003025503x12
  5025052535x24 5003035503x24 5002035502x12 6006060616x24 6046050656x60 6036050646x96 6026050636x72 6016050626x48 6006050616x24 6036060646x48
  6006060626x24 6046060656x48 6026040646x36 6016040636x48 6006040626x24 6026060646x48 6006060636x24 6036060656x48 6006030636x12 6006060646x24
  6006060656x24 6005016605x12 6046064656x24 6036063656x24 6026062656x24 6016061656x24 6005056605x24 6005026605x24 6046062656x48 6004056604x24
  6005036605x24 6003056603x24 6005046605x24 6002056602x24 6001056601x12 6016061626x24 6016061636x24 6016061646x24 6004026604x12 6036063646x24
  6026062646x24 6004046604x24 6004036604x24 6003046603x24 6002046602x12 6026062636x24 6003036603x12`);
const FUENF_SECHS = eintraege(`4004030240x48 4030340434x24 4003020104x12 4003030104x8 4003030204x12 4014030240x24 4002020204x4 5040450545x24 5030450535x24 5004040105x8 5040250545x24
  5040350545x24 5003030205x8 6006050360x48 6006360636x48 6006040460x48 6006050260x48 6006040360x24 6050560656x24 6040560646x24 6005030106x12
  6005050106x8 6026050460x48 6005050206x24 6016050260x48 6026050260x24 6005050306x12 6026050360x48 6036050360x24 6016050360x48 6050460656x24
  6046360656x48 6016040460x24 6004030206x12 6004040206x8 6004040306x12 6003030306x4`);

const punktTex = (p: V): string => `(${p.map((x) => { for (let n = 1; n < 40; n++) if (Math.abs(x * n - Math.round(x * n)) < 1e-9) return n === 1 ? Math.round(x) : `\\tfrac{${Math.round(x * n)}}{${n}}`; return x; }).join(" \\mid ")})`;

function erzeuge(level: Level, rng: Rng): Draft {
  const e = pick(rng, level === 1 ? EINFACH : level === 2 ? VIERECKE : FUENF_SECHS), k = +e[0], lagen = +e.slice(11), um = raumlage(rng, 0, k), ebene = ebeneAus(raumpunkte(e.slice(1, 10)).map(um))!;
  const figur = schnittfigur(k, ebene), n = figur.ecken.length, ab = Math.floor(rng() * n), rum = coin(rng) ? 1 : n - 1, gedreht: Schnittfigur = { ...figur, ecken: figur.ecken.map((_, i) => figur.ecken[(ab + i * rum) % n]) };
  const alle = maasse(gedreht), liste = seiten(alle, n), ecken = orte(gedreht), brett: KaesewuerfelBrett = { art: "kaesewuerfel", kante: k, ecken: n, maasse: alle };
  // drei Marken auf dem Schnitt, am liebsten Ecken der Scheibe
  const marke = ecken.filter((p) => p.every(Number.isInteger)), dazu = marken(k).filter((p) => p[0] * ebene.n[0] + p[1] * ebene.n[1] + p[2] * ebene.n[2] === ebene.d && !marke.some((q) => gleich3(p, q)));
  const vorn = shuffle(rng, marke), wahl = [...vorn, ...dazu], drei = wahl.flatMap((a, i) => wahl.slice(i + 1).flatMap((b, j) => wahl.slice(i + j + 2).map((c): V3[] => [a, b, c]))).find(([a, b, c]) => ebeneDurch(a, b, c))!;
  // Schenkel jeder Seite auf den Würfelkanten, wenn sie ganz sind; 0 = parallel zu einer Kante
  const schenkel = ecken.map((p, i) => minus3(ecken[(i + 1) % n], p).map(Math.abs).filter((x) => x > 1e-9).sort((a, b) => a - b)), ganz = liste.flatMap((q, i) => (schenkel[i].every((x) => Math.abs(x - Math.round(x)) < 1e-9) ? [{ q, s: schenkel[i].map(Math.round) }] : []));
  const einmalig = ganz.filter((g, i) => !ganz.slice(0, i).some((h) => h.s.join() === g.s.join())), schief = sample(rng, einmalig.filter((g) => g.s.length === 2), 1)[0];
  const tipps: [string, string] = n === 3 ? [
    "Eine Scheibe mit drei Ecken schneidet drei Würfelflächen, die an einer Ecke zusammenstoßen.",
    "Jede Seite der Scheibe ist die Hypotenuse eines rechtwinkligen Dreiecks an der Würfelecke. Suche drei Schenkel, die zu allen drei Seiten passen.",
  ] : n === 4 ? [
    "Gegenüberliegende Würfelflächen sind parallel. Was heißt das für die Seiten der Scheibe?",
    `Jede Seite liegt in einer Würfelfläche. Zerlege ihr Quadrat in die Summe zweier Schenkelquadrate, zum Beispiel $${schief.s[1]}^2 + ${schief.s[0]}^2 = ${schief.q[0]}$.`,
  ] : [
    "Zähle die Ecken der Scheibe. Wie viele Würfelflächen schneidet der Schnitt, und welche davon sind parallel?",
    `Parallele Seiten der Scheibe liegen in gegenüberliegenden Würfelflächen. Zu jeder Seite gehören zwei Schenkel auf den Kanten, zum Beispiel zu ${cm(schief.q)} die Schenkel ${schief.s.join(" und ")}.`,
  ];
  return knobelAufgabe({
    frage: "Schneide den Käsewürfel mit einem geraden Schnitt so durch, dass genau diese Scheibe entsteht.",
    regelzeile: `Setze drei Punkte auf die Kanten, der Schnitt geht durch alle drei. Der Würfel hat ${k} cm lange Kanten.`,
    brett, regeln: [{ r: "kaesewuerfel.scheibe" }], loesung: { art: "kaesewuerfel", punkte: drei }, formeln: true, ablauf: { dauer: 3.8 },
    tipps: [...tipps, `Bei einer Lösung sitzen zwei der Punkte bei ${ortText(drei[0])} und ${ortText(drei[1])}.`],
    weg: [
      { titel: "Ecken zählen", text: `Die Scheibe ist ein ${ECKNAMEN[n]}. Also schneidet die Ebene ${["drei", "vier", "fünf", "sechs"][n - 3]} Würfelflächen, in jeder liegt eine Seite.${n > 3 ? " Seiten in gegenüberliegenden Flächen sind parallel." : ""}` },
      { titel: "Schenkel", text: "Zu diesen Seiten gehören ganze Schenkel auf den Würfelkanten, alles in cm.", rechnung: einmalig.map(({ q, s }) => (s.length > 1 ? `$\\sqrt{${s[0]}^2 + ${s[1]}^2} ${Number.isInteger(Math.sqrt(q[0])) ? "=" : "\\approx"} ${cm(q).replace(",", "{,}")}$` : `$${cm(q)}\\quad\\text{(parallel zu einer Kante)}$`)) },
      { titel: "Schnitt", text: "Setz die Seiten passend aneinander. Eine Lösung geht durch diese Punkte.", rechnung: [`$${drei.map(punktTex).join(";\\ \\ ")}$`] },
      { titel: "Kontrolle", text: "Die Ebene und ihre Schnittpunkte mit den Kanten sind diese.", rechnung: [`$${ebeneTex(ebene)}$`, ...Array.from({ length: Math.ceil(n / 3) }, (_, i) => `$${ecken.slice(3 * i, 3 * i + 3).map(punktTex).join(";\\ \\ ")}$`)] },
    ],
    ueberraschung: n < 5 ? `Diese Scheibe steckt an ${lagen} verschiedenen Stellen im Würfel.`
      : n === 5 ? "Ein regelmäßiges Fünfeck gelingt nie: Beim Fünfeck sind immer zwei Paare von Seiten parallel."
      : "Mehr als sechs Ecken gehen nie: Der Würfel hat nur sechs Flächen, und jede liefert höchstens eine Seite.",
  });
}
export const kaesescheibe = raetselBlock("knobel-ebene-zuordnen", erzeuge);
