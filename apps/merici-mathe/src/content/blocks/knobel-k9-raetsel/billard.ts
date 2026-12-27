// knobel-trig-gitter: Über Bande. Eine Billardkugel so anstoßen, dass sie nach einigen Banden die rote trifft; aufgeklappt ist der Weg gerade.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { BIS, type BillardBrett, billardPasst, lauf, stossText } from "@schule/luecken/src/content/knobel/art-billard";
import type { Level, Rng } from "../../types";
import { type Draft, coin, pick, raetselBlock, randInt, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";

type Ort = [number, number];
interface Stoss { hoch: number; rechts: number }
const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : a);
/** alle 220 Richtungen, gekürzt */
const RICHTUNGEN: Stoss[] = [1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((h) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((r) => ggt(h, r) === 1).flatMap((r) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => ({ hoch: a * h, rechts: b * r }))));
const ZAHL = ["", "eine", "zwei", "drei", "vier"];
/** Tische: höchstens 5 Kästchen hoch, damit die Kästchen am Handy groß bleiben */
const TISCHE: Ort[] = [[6, 4], [7, 4], [8, 4], [9, 4], [7, 5], [8, 5], [9, 5]];

/** Tisch auslosen, bis die Zahl der Lösungen stimmt und kein Stoß 1 zu 1 trifft */
function tisch(level: Level, rng: Rng): { brett: BillardBrett; alle: Stoss[] } {
  const banden = level === 1 ? pick(rng, [1, 2, 2]) : level === 2 ? pick(rng, [3, 4]) : undefined, [wenig, viel] = level === 1 ? [2, 6] : level === 2 ? [3, 7] : [2, 4];
  for (;;) {
    const groesse = pick(rng, TISCHE), ort = (): Ort => [randInt(rng, 1, groesse[0] - 1), randInt(rng, 1, groesse[1] - 1)], start = ort(), rot = ort();
    if (Math.abs(start[0] - rot[0]) + Math.abs(start[1] - rot[1]) < 2) continue;
    let brett: BillardBrett = { art: "billard", tisch: groesse, start, rot, ...(banden ? { banden } : {}) };
    if (level === 3) {
      // Münzen auf eine Bahn legen, die nach 2 bis 5 Banden trifft
      const los = pick(rng, RICHTUNGEN), l = lauf(brett, los);
      if (l.wie !== "rot" || l.banden < 2 || l.banden > 5) continue;
      const dabei: Ort[] = [];
      for (let x = 1; x < groesse[0]; x++) for (let y = 1; y < groesse[1]; y++) if ((x !== start[0] || y !== start[1]) && (x !== rot[0] || y !== rot[1]) && lauf({ ...brett, muenzen: [[x, y]] }, los).muenzen.length) dabei.push([x, y]);
      if (dabei.length < 2) continue;
      brett = { ...brett, muenzen: shuffle(rng, dabei).slice(0, 2) };
    }
    if ([1, -1].some((h) => [1, -1].some((r) => billardPasst(brett, { hoch: h, rechts: r })))) continue;
    const alle = RICHTUNGEN.filter((s) => billardPasst(brett, s));
    // mindestens eine Lösung mit kleinen Zahlen
    if (alle.length >= wenig && alle.length <= viel && alle.some((s) => Math.abs(s.hoch) + Math.abs(s.rechts) <= 9)) return { brett, alle };
  }
}
const wohin = (s: Stoss) => `nach ${s.rechts < 0 ? "links" : "rechts"} ${s.hoch < 0 ? "unten" : "oben"}`;

function erzeuge(level: Level, rng: Rng): Draft {
  const { brett, alle } = tisch(level, rng), stand = (s: Stoss) => ({ art: "billard" as const, hoch: s.hoch, rechts: s.rechts }), gross = (s: Stoss) => Math.abs(s.hoch) + Math.abs(s.rechts), leicht = [...alle].sort((a, b) => gross(a) - gross(b)), eigen = leicht[1] && gross(leicht[1]) === gross(leicht[0]) && coin(rng) ? leicht[1] : leicht[0];
  const l = lauf(brett, eigen), [dx, dy] = [l.ende[0] - brett.start[0], l.ende[1] - brett.start[1]], seite = l.stoesse.filter(([x]) => Number.isInteger(x / brett.tisch[0])).length, oben = l.banden - seite, teiler = ggt(Math.abs(dx), Math.abs(dy));
  const drei = (s: Stoss) => `startet die Kugel ${wohin(s)}${level === 2 ? `, und es geht ${Math.abs(s.hoch)} ${s.hoch < 0 ? "runter" : "hoch"}` : level === 3 ? ` und prallt ${lauf(brett, s).banden}-mal ab` : ""}.`, tipp = tippDrei(alle, eigen, stand, (s) => `Bei jeder Lösung ${drei(s)}`, (s) => `Bei einer Lösung ${drei(s)}`);
  const mal = (n: number) => (n === 1 ? "einmal" : `${n}-mal`), klappen = [seite ? `${mal(seite)} zur Seite` : "", oben ? `${mal(oben)} nach ${eigen.hoch > 0 ? "oben" : "unten"}` : ""].filter(Boolean).join(" und ");
  return knobelAufgabe({
    frage: level === 3 ? "Triff die rote Kugel und sammle vorher beide Münzen ein." : `Stoße die weiße Kugel so an, dass sie genau nach ${brett.banden === 1 ? "einer Bande" : `${ZAHL[brett.banden!]} Banden`} die rote trifft.`,
    regelzeile: `An jeder Bande prallt die Kugel im gleichen Winkel ab.${level === 3 ? " Nach höchstens 9 Banden bleibt sie liegen." : ""}`,
    brett, regeln: [{ r: "billard.trifft" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 3.4 },
    tipps: level === 1 ? ["Leg in Gedanken einen Spiegel an die Bande. Wo liegt das Spiegelbild der roten Kugel?", "Klapp den Tisch über die Bande. Ziele geradeaus auf das Spiegelbild und zähle, wie viel es hoch und rechts geht.", tipp.tipp]
      : level === 2 ? ["Jede Bande ist einmal Umklappen. Wie oft zur Seite, wie oft nach oben oder unten?", "Zeichne mehrere geklappte Tische neben- und übereinander. In jedem liegt ein Bild der roten Kugel.", tipp.tipp]
      : ["Auch die Münzen haben Spiegelbilder. Alle drei Ziele müssen auf einer einzigen Geraden liegen.", "Zeichne die Bilder von Münzen und roter Kugel in geklappte Tische. Suche eine Gerade durch alle drei Sorten.", tipp.tipp], ...tipp.mehr,
    weg: [
      { titel: "Tisch umklappen", text: `Klapp den Tisch ${klappen} um. Dann wird der Weg der Kugel gerade.` },
      { titel: "Zum Spiegelbild zählen", text: `Von der weißen Kugel zum Bild der roten sind es ${stossText({ hoch: dy, rechts: dx })}.` },
      ...(level === 3 ? [{ titel: "Die Münzen", text: `Auf derselben Geraden liegen die Bilder der Münzen, eins bei ${l.muenzen.map((m) => stossText({ hoch: m.ort[1] - brett.start[1], rechts: m.ort[0] - brett.start[0] })).join(", das andere bei ")}.` }] : []),
      ...(teiler > 1 ? [{ titel: "Kürzen", text: `Beide Zahlen durch ${teiler} teilen. Die Richtung bleibt gleich: ${stossText(eigen)}.`.replace("gleich: ", "gleich, also ") }] : [{ titel: "Die Richtung", text: `Beide Zahlen sind höchstens ${BIS}. Das ist schon der Stoß.` }]),
    ],
    ueberraschung: level === 1 ? "Klappt man den Tisch an jeder Bande um, wird aus dem Zickzack eine gerade Linie." : level === 2 ? `${alle.length === 2 ? "Es gibt noch eine andere Richtung" : `Es gibt noch ${alle.length - 1} andere Richtungen`} mit genau ${ZAHL[brett.banden!]} Banden. Jede zielt auf ein anderes Spiegelbild.` : "Auf dem aufgeklappten Tisch liegen die Bilder beider Münzen und der roten Kugel auf einer einzigen Geraden.",
  });
}
export const billard = raetselBlock("knobel-trig-gitter", erzeuge);
