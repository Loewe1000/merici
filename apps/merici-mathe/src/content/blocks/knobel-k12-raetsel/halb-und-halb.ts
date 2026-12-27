// knobel-qlgs-legierung: Halb und halb. Eine Mischung aus zwei Töpfen liegt im Farbdreieck genau in der Mitte, also sucht man rückwärts den Partner gegenüber.
// Fassungen: Rot, Gelb und Blau vertauschen (sechs je Eintrag).
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type FarbdreieckBrett, mitte, rezept, rezeptText } from "@schule/luecken/src/content/knobel/art-farbdreieck";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";
import { reihung } from "../knobel-k10-raetsel/fassungen";

// je Topf drei Zeichen: Rot, Gelb, Blau in Sechzehnteln (g = 16); Stufe 1 mit sechs Zeichen: vorn ein vierter Topf
const EINER = eintraege(`40c169 088e11 880196 a24 c22 04ca15 466 2a4 268 80814b 0c4259 a42 844871 4a2 2c2 4c0b32 42a 682 22c 24a 826 40c547 0c4295 c40b32 484b41 862 646 286 84441b c40538`);
const VIER = eintraege(`754 a33 673 565 32b 3b2 3a3 33a 763 637 376 655 556 745 b32 736 727 772 475 b23 2b3 547 277 23b 574 457 367`);
const ZWEI = eintraege(`a42b23 22c3b2 4a2e11 439c13 457493 32ba42 42a691 21d637 1693a3 556a24 727a42 592952 394934 51a952 367529 1c3547 457862 14b547 22cb32 24a763 2c2763 24ab23 32b565 349b41
  646682 1962a4 295a15 628a24 376592 42aa51`);
type Paar = [string, string];

/** alle Wege mit genau n Mischungen zu allen Zielen, jeder Satz Töne einmal */
function wege(toepfe: readonly string[], ziele: readonly string[], n: number): Paar[][] {
  const out = new Map<string, Paar[]>();
  const weiter = (da: string[], w: Paar[], offen: readonly string[]) => {
    const rest = n - w.length;
    if (!rest) { out.set(da.slice(toepfe.length).sort().join(), w); return; }
    da.forEach((a, i) => da.slice(i + 1).forEach((b) => {
      const neu = mitte(a, b), ziel = offen.includes(neu);
      if (da.includes(neu) || (offen.length >= rest && !ziel)) return;
      weiter([...da, neu], [...w, [a, b]], ziel ? offen.filter((z) => z !== neu) : offen);
    }));
  };
  weiter([...toepfe], [], ziele);
  return [...out.values()];
}
const klammer = (ton: string) => (rezept(ton).filter((x) => x > 0).length > 1 ? `(${rezeptText(ton)})` : rezeptText(ton)), groesse = (ton: string) => rezept(ton).reduce((a, b) => a + b, 0);

function erzeuge(level: Level, rng: Rng): Draft {
  const z = [...pick(rng, level === 1 ? EINER : level === 2 ? VIER : ZWEI)].map((c) => parseInt(c, 17) * 4), um = shuffle(rng, [0, 1, 2]);
  const toene = Array.from({ length: z.length / 3 }, (_, i) => um.map((k) => z[3 * i + k]).join("-")), vierter = level === 1 && toene.length > 1, ziele = vierter ? toene.slice(1) : toene, n = level + 2;
  const brett: FarbdreieckBrett = { art: "farbdreieck", toepfe: ["64-0-0", "0-64-0", "0-0-64", ...(vierter ? toene.slice(0, 1) : [])], ziele, mischungen: n };
  const alle = wege(brett.toepfe, ziele, n), eigen = pick(rng, alle), stand = (w: Paar[]) => ({ art: "farbdreieck" as const, paare: w });
  // Tipp 3: der feinere Topf aus der letzten Mischung bzw. die beiden ersten Töpfe
  const teil = (w: Paar[]) => (level === 3 ? w.slice(0, 2).map(([a, b]) => rezeptText(mitte(a, b))).join("\n") : rezeptText([...w.find(([a, b]) => mitte(a, b) === ziele[0])!].sort((a, b) => groesse(b) - groesse(a))[0]));
  const drei = tippDrei(alle, eigen, stand, (w) => `${level === 3 ? "Zuerst entstehen diese zwei Töpfe" : "In der letzten Mischung steckt dieser Topf"}:\n${teil(w)}`, (w) => `Bei einer Lösung ${level === 3 ? "entstehen zuerst diese zwei Töpfe" : "steckt in der letzten Mischung dieser Topf"}:\n${teil(w)}`);
  const einzeln = level === 3 ? ziele.map((q) => [1, 2, 3, 4, 5].find((k) => wege(brett.toepfe, [q], k).length)!) : [];
  return knobelAufgabe({
    frage: level === 3 ? "Mische beide bestellten Farbtöne. Du darfst zusammen 5-mal mischen, immer zwei Töpfe zu gleichen Teilen." : `Mische den bestellten Farbton. Du darfst ${n}-mal mischen, immer zwei Töpfe zu gleichen Teilen.`,
    regelzeile: (vierter ? "Ein Topf ist schon gemischt. " : "") + "Jeder Topf darf beliebig oft benutzt werden. „1 Rot, 3 Blau“ heißt: 1 Teil Rot und 3 Teile Blau.",
    brett, regeln: [{ r: "farbdreieck.ziel" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 0.7 * n + 0.5 },
    tipps: [
      "Mische zwei Töpfe und sieh nach, wo die Mischung im Dreieck landet. Wo landet sie immer?",
      level === 1 ? "Denk vom Ziel aus rückwärts: Nimm einen Topf, den du hast. Der Partner müsste genau gegenüber liegen, gleich weit hinter dem Ziel."
        : level === 2 ? "Denk vom Ziel aus rückwärts. Nur mit Rot, Gelb und Blau als Partner führt aber kein Weg zurück: Einmal liegen sich zwei gemischte Töpfe gegenüber." : "Für jeden Farbton einzeln reichen die Schritte nicht. Welcher Zwischentopf hilft beiden?",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Mischen im Dreieck", text: "Die Mischung liegt immer genau in der Mitte zwischen den beiden Töpfen." },
      { titel: "Rückwärts denken", text: level === 1 ? "Zu einem Topf, den man hat, gehört der Partner, der vom Ziel aus genau gegenüber liegt. Den stellt man vorher her." : level === 2 ? "Nimmt man vom Ziel aus rückwärts immer eine Grundfarbe als Partner, kommt man nie bei den Grundfarben an. In einem Schritt mischt man also zwei schon gemischte Töpfe." : "Man verfolgt beide Ziele rückwärts und sucht Zwischentöpfe, die in beiden Wegen vorkommen." },
      { titel: "Mischen", text: eigen.map(([a, b], i) => `${i + 1}. ${klammer(a)} mit ${klammer(b)}`).join("\n") },
    ],
    ueberraschung: level === 1 ? (vierter ? "Gleich viel Rot, Gelb und Blau bekommst du so nie: Die Anteile sind immer Halbe, Viertel, Achtel und so weiter, niemals genau Drittel." : "Jeder Farbton aus Achteln, der alle drei Farben enthält, ist mit genau drei Mischungen zu schaffen.")
      : level === 2 ? "Ob ein Farbton drei oder vier Mischungen braucht, verrät allein der Nenner: Sechzehntel brauchen immer mindestens vier." : `Einzeln brauchen die beiden Farbtöne ${reihung(einzeln)} Mischungen. Weil sie sich Töpfe teilen, reichen zusammen 5.`,
  });
}
export const halbUndHalb = raetselBlock("knobel-qlgs-legierung", erzeuge);
