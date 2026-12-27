// knobel-kons-thales: Zwei Pflöcke. Alle Seile von A nach B sollen rechtwinklig abknicken.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { istRecht, kreuz, quadrat, type SetzenBrett, type SetzLinie } from "@schule/luecken/src/content/knobel/art-setzen";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { BRETT, GITTER, mitte, ort, punkte } from "./gitterpunkte";

/** Stufe 1: Mauer (zwei Punkte), C, D, Lösung A, B. Stufe 2: rote Mauer, blaue Mauer, C, D, Lösung. Stufe 3: C, D, E, Lösung. */
const RAETSEL: Record<Level, string> = {
  1: `007736620055 00a502330042 02a2609052a2 05a5922105a5 707751547075 209771474297 05a067850581 03a331612373 05a055222462 03a335652373 007785272277
    00a5929663a5 02a2869502a2 05a012030543 00a0845500a0 37a024323782 01a641340143 178092663580 066065361560 05a5509205a5 01a605670185 02a210140252
    06a1472125a1 05a547773585 02a2261502a2 00a561502163 02a7278123a7 05a001270581 05a5501205a5 00a5872521a5`,
  2: `01a6077006330116 06a6169263727692 37a060a487524693 4047159196a44691 06a6209700440620 37a0159126333753 1591808742161586 303705a050673681
    109400a081633180 077047a121870783 2790169251564592 03a3a0a7104613a0 2790909761232793 1296a0a7941012a0 077007a2609452a2 077060a464723460
    000703a390360093 07a730a703120763 07a730a716731796 404705a5678743a5 07a2909723412693 077027a376423484 000727a321450127 06a657a282524693
    1780a0a7931517a5 02a2038721050245 05a5808730500583 279040a687534595 169250a5778754a5 03a307a7529243a7`,
  3: `3205420675 81a74127a3 3151622264 6240642046 3444161766 1640470374 8672773683 6785270581 4592651290 1710060176 3307140677 4263760675 8051916084
    0454312136 2363860687 5734335097 47973136a1 7667622673 23253137a1 5323641467 3343640677 80864442a4 6365a787a1 7323521586 3141770773 1181702077
    57247722a4 7537153157 9461637490 6734542765`,
};

function erzeuge(level: Level, rng: Rng): Draft {
  const p = punkte(pick(rng, RAETSEL[level].split(/\s+/))), [A, B] = p.slice(-2), mauern: SetzLinie[] = level === 1 ? [{ von: p[0], bis: p[1] }] : level === 2 ? [{ von: p[0], bis: p[1], ton: "rot" }, { von: p[2], bis: p[3], ton: "blau" }] : [];
  const knicke = p.slice(2 * mauern.length, -2), M = mitte(A, B), [C] = knicke;
  // Haben alle Lösungen dieselbe Mitte? Dann darf Tipp 3 sie ohne „Bei einer Lösung“ nennen.
  const auf = (i: number) => GITTER.filter((q) => (!mauern[i] || kreuz(mauern[i].von, mauern[i].bis, q) === 0) && !knicke.some((k) => k[0] === q[0] && k[1] === q[1]));
  const mitten = new Set<string>(), aufB = auf(level === 2 ? 1 : 0);
  for (const a of auf(0)) for (const b of aufB) if (quadrat(a, b) && knicke.every((k) => istRecht(k, a, b))) mitten.add(mitte(a, b).join());
  const nur = (i: number) => (mauern.length ? { nur: Math.min(i, mauern.length - 1) } : {}), radius = quadrat(A, C) && Math.sqrt(quadrat(A, B)) / 2, lage = `Die Mitte liegt bei ${ort(M)}`;
  return knobelAufgabe({
    frage: level === 1 ? "Von Pflock A nach Pflock B laufen zwei Seile, eins über C, eins über D. Setze A und B auf die Mauer, sodass beide Seile rechtwinklig abknicken."
      : level === 2 ? "Von Pflock A nach Pflock B laufen zwei Seile, eins über C, eins über D. Setze A auf die rote und B auf die blaue Mauer, sodass beide Seile rechtwinklig abknicken."
        : "Von Pflock A nach Pflock B laufen drei Seile: über C, über D und über E. Setze A und B so, dass alle drei rechtwinklig abknicken.",
    brett: { ...BRETT, zeigt: "seile", ...(mauern.length ? { linien: mauern } : {}), fest: knicke.map((bei, i) => ({ bei, name: "CDE"[i] })), setze: [{ name: "A", ...nur(0) }, { name: "B", ...nur(1) }] } satisfies SetzenBrett,
    loesung: { art: "setzen", punkte: [A, B] }, regeln: [{ r: "setzen.seile" }], formeln: true, ablauf: { dauer: 2.8 },
    tipps: [
      ["Achte zuerst nur auf das Seil über C. Welche Paare auf der Mauer passen dort?", "Setze A irgendwo auf Rot. Wo müsste B liegen, damit es bei C stimmt?", "Suche nicht A und B, sondern die Mitte dazwischen. Was weißt du über sie?"][level - 1],
      ["Denke an den Kreis mit dem Durchmesser AB. Seine Mitte ist gleich weit von C und D weg.", "Die Mitte von AB ist gleich weit von C und D weg. Suche solche Mitten.", "Die Mitte ist von C, D und E gleich weit entfernt. Zwei Mittelsenkrechte treffen sich dort."][level - 1],
      `${mitten.size > 1 ? "Bei einer Lösung liegt die" : "Die"} Mitte zwischen A und B ${mitten.size > 1 ? "" : "liegt "}bei ${ort(M)}.`,
    ],
    weg: [
      level === 1 ? { titel: "Die Mitte suchen", text: `Gesucht ist die Stelle auf der Mauer, die von C und D gleich weit weg ist. ${lage}.` }
        : level === 2 ? { titel: "Die Mitte suchen", text: `Alle Stellen, die von C und D gleich weit weg sind, liegen auf der Mittelsenkrechten von CD. Dort liegt auch die Mitte von AB. ${lage}.` }
          : { titel: "Die Mitte suchen", text: `Gleich weit von C, D und E weg ist nur der Schnittpunkt der Mittelsenkrechten. ${lage}.` },
      { titel: "Wie weit bis C?", text: `Von dort bis C sind es ${Number.isInteger(radius) ? fmt(radius) : `etwa ${fmt(Math.round(radius * 10) / 10)}`} Kästchen. So weit müssen auch A und B weg sein, auf entgegengesetzten Seiten.` },
      { titel: "A und B", text: `${["Auf der Mauer sind das", "Auf der roten und der blauen Mauer passen", "Auf diesem Kreis passen zum Beispiel"][level - 1]} A${ort(A)} und B${ort(B)}.` },
    ],
    ueberraschung: ["Alle Punkte mit einem rechten Winkel über AB liegen auf einem Kreis. C und D gehören dazu.", "C und D liegen auf dem Kreis mit dem Durchmesser AB.", "AB ist ein Durchmesser des Umkreises von CDE. Andere Durchmesser gehen auch, wenn ihre Enden auf Gitterpunkten liegen."][level - 1],
  });
}

export const pfloecke = raetselBlock("knobel-kons-thales", erzeuge);
