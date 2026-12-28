// knobel-qvek-rechtwinklig: Auf Papier unmöglich. Im Raum gehen Vierecke mit genau drei und Fünfecke mit fünf rechten Winkeln, man muss die Ebene verlassen.
// Fassungen: Koordinatenachsen vertauschen und spiegeln (48).
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { ECKNAMEN, type KnickfigurBrett, knickLoesungen, seiten2, skalare } from "@schule/luecken/src/content/knobel/art-knickfigur";
import { minus3, ortText, type V3 } from "@schule/luecken/src/content/knobel/raum";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";
import { raumlage, raumpunkte, vektorTex } from "./raumlage";

// Ecken A und B als sechs Ziffern
const FEST = [
  eintraege(`033031 401431 243221 230210 310332 001401 014234 201003 131113 210012 423403 103301 420422 021023 202402 003001 324122 223421 213433 121141 300320
    000040 213210 021321 414234 344044 432132 140440 403203 124121`),
  eintraege(`213414 213424 424404 424243 220121 022002 312112 423214 241442 232422 332333 310212 141340 422332 120001 133124 040240 321113 323303 442222 243042
    341443 434124 133214 442232 224323 322302 321233 211221 023110`),
  eintraege(`000002 022031 242332 123134 133144 344244 230131 323233 130031 144234 414424 040010 013043 201401 230030 431434 203221 331311 130433 000200 341311
    121341 434444 402400 430230 331313 114141 130103 043044 140142`),
];
const wurzel = (n: number) => (Number.isInteger(Math.sqrt(n)) ? String(Math.sqrt(n)) : `√${n}`);

function erzeuge(level: Level, rng: Rng): Draft {
  const lage = raumlage(rng, 0, 4), [A, B] = raumpunkte(pick(rng, FEST[level - 1])).map(lage);
  const brett: KnickfigurBrett = { art: "knickfigur", feld: 4, fest: [A, B], ecken: level === 1 ? 4 : 5, rechte: level === 1 ? 3 : 5, ...(level === 3 ? { gleich: 4 } : {}) };
  const alle = knickLoesungen(brett), eigen = pick(rng, alle), ganz = [A, B, ...eigen], s = skalare(ganz), n = ganz.length;
  const winkel = (i: number) => `Ecke ${ECKNAMEN[i]}\n$${vektorTex(minus3(ganz.at(i - 1)!, ganz[i]))}\\cdot${vektorTex(minus3(ganz[(i + 1) % n], ganz[i]))}=${String(s[i])}$`;
  // je Ort von C eine Lösung genügt für den Tipp zur nächsten
  const je = [eigen, ...alle.filter((l, i) => alle.findIndex((m) => String(m[0]) === String(l[0])) === i && String(l[0]) !== String(eigen[0]))];
  const kurz = (l: V3[]) => Math.sqrt(Math.min(...((q) => q.filter((x) => q.filter((y) => y === x).length === 4))(seiten2([A, B, ...l]))) || 0);
  const satz = (l: V3[]) => (level === 1 ? `C${ortText(l[0])}.` : level === 2 ? `C${ortText(l[0])} und D${ortText(l[1])}.` : `C${ortText(l[0])}, und die vier gleichen Seiten sind ${wurzel(Math.round(kurz(l) ** 2))} lang.`);
  const drei = tippDrei(je, eigen, (frei) => ({ art: "knickfigur" as const, frei }), (l) => `Bei jeder Lösung ist ${satz(l)}`, (l) => `Bei einer Lösung ist ${satz(l)}`);
  return knobelAufgabe({
    frage: level === 1 ? "Baue ein Viereck $ABCD$ mit genau drei rechten Winkeln. A und B stehen fest." : level === 2 ? "Baue ein Fünfeck $ABCDE$ mit fünf rechten Winkeln. A und B stehen fest." : "Baue ein Fünfeck $ABCDE$ mit fünf rechten Winkeln und genau vier gleich langen Seiten. A und B stehen fest.",
    regelzeile: "Auf einem Blatt Papier geht das nicht. Die Koordinaten laufen von 0 bis 4.",
    brett, regeln: [{ r: "knickfigur.verschieden" }, { r: "knickfigur.winkel" }, ...(level === 3 ? [{ r: "knickfigur.seiten" }] : [])], loesung: { art: "knickfigur", frei: eigen }, formeln: true, ablauf: { dauer: 3.4 },
    tipps: [
      level === 1 ? "In der Ebene folgt aus drei rechten Winkeln sofort der vierte. Welche Ecke kannst du aus der Ebene herausheben?" : level === 2 ? "Im ebenen Fünfeck ergeben die Winkel zusammen 540°, hier sind es nur 450°. Stell dir ein geknicktes Blatt vor." : "Geh in Gedanken an den Kanten von Würfeln entlang. Wie oft kannst du rechtwinklig abbiegen, bevor du zurück musst?",
      level === 1 ? "Setze zuerst C so, dass bei B ein rechter Winkel entsteht. Für D müssen dann noch zwei Skalarprodukte 0 werden, das dritte darf es nicht." : level === 2 ? "Bieg an jeder Ecke rechtwinklig ab und verlass dabei auch die Ebene. Für die letzte Ecke E müssen drei Skalarprodukte zugleich 0 werden, bei D, bei E und bei A." : "Probiere vier gleich lange Schritte, jeder senkrecht zum vorigen. Die fünfte Seite muss an beiden Enden senkrecht anstoßen.",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Rechter Winkel", text: "Ein rechter Winkel heißt: Das Skalarprodukt der beiden Seitenvektoren an der Ecke ist 0." },
      ...(level === 2 ? [{ titel: "Der Reihe nach", text: "Leg C so, dass bei B ein rechter Winkel entsteht, dann D so, dass er bei C entsteht. Probiere danach, ob ein E zu den drei übrigen Ecken passt." }] : []),
      { titel: "Eine Lösung", text: eigen.map((p, i) => ECKNAMEN[i + 2] + ortText(p)).join("\n") },
      { titel: "Die rechten Winkel", text: "Diese Skalarprodukte sind 0:", rechnung: s.flatMap((x, i) => (x === 0 ? [winkel(i)] : [])) },
      ...(level === 1 ? [{ titel: "Der vierte Winkel", text: "Hier ist das Skalarprodukt nicht 0:", rechnung: s.flatMap((x, i) => (x ? [winkel(i)] : [])) }] : []),
      ...(level === 3 ? [{ titel: "Die Seiten", text: `Die Seitenlängen von AB bis EA:\n${seiten2(ganz).map(wurzel).join(", ")}` }] : []),
    ],
    ueberraschung: level === 1 ? "In der Ebene kommt der vierte rechte Winkel von selbst dazu. Im Raum nicht." : level === 2 ? "Fünf rechte Winkel ergeben zusammen 450°. In der Ebene hat jedes Fünfeck 540°." : "Vier gleich lange Seiten gehen, fünf nie: Ein Fünfeck mit lauter gleichen Seiten und gleichen Winkeln liegt immer in einer Ebene.",
  });
}
export const aufPapierUnmoeglich = raetselBlock("knobel-qvek-rechtwinklig", erzeuge);
