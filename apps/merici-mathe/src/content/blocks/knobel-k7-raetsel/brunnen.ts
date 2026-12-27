// knobel-kons-umkreis: Wo stehen die Brunnen? Gegeben sind nur die Grenzen zwischen den Einzugsgebieten.
import { knobelAufgabe, type Punkt } from "@schule/luecken/src/content/knobel";
import { gebiet, quadrat, type SetzenBrett, type SetzLinie } from "@schule/luecken/src/content/knobel/art-setzen";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { BRETT, ort, type P, punkte } from "./gitterpunkte";

/** Stufe 1: der Brunnen, der steht, und die zwei gesuchten. Stufe 2: zwölf Stellen, dann die Buchstaben der vier Brunnen. Stufe 3: die drei Brunnen einer Lösung. Tipp 3 nennt immer den ersten gesuchten. */
const RAETSEL: Record<Level, string> = {
  1: `474095 815785 55a472 161003 050257 950541 9652a2 141155 651013 754081 7032a6 551152 367430 255511 a36701 235650 5357a2 17a780 371573 33a060 927470
    255795 353197 529396 22a245 56a143 169410 733066 266471 265112`,
  2: `46769615134373a210407090BAEJ 367614345494327210305090GCEK 264676a61443a312204070a0JCGK 8615355584135382113151a0KDEI 476696254574033352a21130LBCG
    47762544649413422171a150LBFI 367614549412327210305090HAGK 66452474a453123292614080HBDI 0747872565a4034383a22161DEHK 57063686a6245494a2315090CHKL
    073756257594135282013170BAFJ 4777972565a443832261a120KADJ 064666862464022242822060GBEI 4767872565a52343832161a1KEFH a72666144474a22161004080KBCG
    471635740333539361003090EBJK 165676963454741252923070BDEI 072756769654942352922190ICEH 367614345412327210507090JEHI 075726a64584134363711040LCGK
    4787a7165474033292613090GABD 276706468514649372013150LAFI 67a7759534032262a2411080EABJ 47764514649433012181a150BADF 471666960433537311619130CBDL
    974676153454941342729170ECGJ 67871646a685247301519170LCDE 074787256503438321610080FDIJ 1777a746145474a433729160HBCD 3756962544a4638332519170LBCD`,
  3: `4610a0 a68040 909366 044084 826002 278101 713164 670137 135331 274123 202386 663360 973194 212457 306300 311793 a24275 345652 668462 462024 436561
    115173 663326 222680 858167 572451 216334 42a275 572421 a54725`,
};

const teiler = (a: number, b: number): number => (b ? teiler(b, a % b) : Math.abs(a));
/** Grenzen zwischen den Gebieten der Brunnen, dazu die Gerade a · x + b · y = c in kleinsten Zahlen */
function grenzen(brunnen: P[]): Pick<SetzenBrett, "linien" | "geraden"> {
  const linien: SetzLinie[] = [], geraden: [number, number, number][] = [], rund = (p: Punkt): P => [Math.round(p[0] * 1e6) / 1e6, Math.round(p[1] * 1e6) / 1e6];
  brunnen.forEach((p, i) => {
    const feld = gebiet(brunnen, i, [-0.5, -0.5, 10.5, 7.5]);
    for (const q of brunnen.slice(i + 1)) feld.forEach((von, k) => {
      const bis = feld[(k + 1) % feld.length];
      if (quadrat(von, bis) < 1e-9 || [von, bis].some((m) => Math.abs(quadrat(m, p) - quadrat(m, q)) > 1e-6)) return;
      const g = [2 * (q[0] - p[0]), 2 * (q[1] - p[1]), q[0] ** 2 + q[1] ** 2 - p[0] ** 2 - p[1] ** 2], t = g.reduce(teiler);
      linien.push({ von: rund(von), bis: rund(bis) }); geraden.push(g.map((x) => x / t) as [number, number, number]);
    });
  });
  return { linien, geraden };
}

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, RAETSEL[level].split(/\s+/)), alle = punkte(level === 2 ? eintrag.slice(0, 24) : eintrag), namen = eintrag.slice(24);
  const brunnen = level === 2 ? [...namen].map((n) => alle[n.charCodeAt(0) - 65]) : alle, gesucht = level === 1 ? brunnen.slice(1) : brunnen;
  const brett: SetzenBrett = { ...BRETT, zeigt: "brunnen", ...grenzen(brunnen), gesucht: gesucht.length, wort: ["Brunnen", "Brunnen"], ...(level === 1 ? { fest: [{ bei: brunnen[0] }] } : {}), ...(level === 2 ? { stellen: alle } : {}) };
  const haus = "Jedes Haus holt Wasser am nächsten Brunnen, die Linien sind die Grenzen.", start = gesucht[0];
  return knobelAufgabe({
    frage: `${haus} ${["Ein Brunnen steht schon, setze die zwei anderen.", "An vier der zwölf Stellen steht ein Brunnen. An welchen?", "Setze die drei Brunnen."][level - 1]}`,
    brett, loesung: { art: "setzen", punkte: gesucht }, regeln: [{ r: "setzen.brunnen" }], formeln: true, ablauf: { dauer: 2.6 },
    tipps: level === 1 ? [
      "Ein Haus auf der Grenze hat es zu beiden Brunnen gleich weit. Probiere das an einem Punkt der Grenze aus.", "Klappe den Brunnen an der Grenze um. Dort steht der Nachbar.",
      `Einer der fehlenden Brunnen hat die x-Koordinate ${start[0]}.`,
    ] : level === 2 ? [
      "Ein Haus auf der Grenze hat es zu beiden Brunnen gleich weit. Welche zwei Stellen passen zu einer Grenze?", "Klappe eine Stelle an ihrer Grenze um. Triffst du dort keine andere Stelle, steht hier kein Brunnen.",
      `An der Stelle ${namen[0]} steht ein Brunnen.`,
    ] : [
      "Setze einen Brunnen und klappe ihn an einer Grenze um. Klappe weiter, bis du einmal herum bist.", "Kommst du nicht am Start an? Die Mitte zwischen Start und Ankunft zeigt dir die Richtung.",
      `Bei einer Lösung steht ein Brunnen bei ${ort(start)}.`,
    ],
    weg: level === 1 ? [
      { titel: "An der Grenze umklappen", text: `Zu beiden Seiten einer Grenze stehen die Brunnen spiegelbildlich. Klappt man ${ort(brunnen[0])} an der ersten Grenze um, landet man bei ${ort(gesucht[0])}.` },
      { titel: "Die zweite Grenze", text: `Umgeklappt an der anderen Grenze seines Gebiets landet derselbe Brunnen bei ${ort(gesucht[1])}.` },
      { titel: "Prüfen", text: "Die dritte Grenze liegt zwischen den beiden neuen Brunnen. Auch dort ist jeder das Spiegelbild des anderen." },
    ] : level === 2 ? [
      { titel: "Eine Stelle annehmen", text: "Man nimmt in einem Gebiet eine Stelle an und klappt sie an jeder Grenze dieses Gebiets um." },
      { titel: "Umklappen", text: "Dort muss jedes Mal wieder eine der zwölf Stellen liegen. Klappt das nicht, steht an der angenommenen Stelle kein Brunnen." },
      { titel: "Übrig bleiben vier", text: `Nur ${[...namen].sort().join(", ").replace(/, (?=.$)/, " und ")} passen überall zusammen.` },
    ] : [
      { titel: "Einmal herum", text: "Man setzt einen Brunnen und klappt ihn an allen drei Grenzen nacheinander um. Meistens landet man neben dem Start." },
      { titel: "Die richtige Richtung", text: "Die Linie vom Treffpunkt der Grenzen durch die Mitte zwischen Start und Ankunft ist die richtige. Von dort aus kommt man genau wieder am Start an." },
      { titel: "Gitterpunkte", text: `Auf dieser Linie sucht man einen Gitterpunkt, dessen Spiegelbilder auch Gitterpunkte sind. Zum Beispiel passen ${brunnen.map(ort).join(", ").replace(/, (?=[^,]*$)/, " und ")}.` },
    ],
    ueberraschung: ["Wo sich die drei Grenzen treffen, ist es zu allen drei Brunnen gleich weit.", "An jedem Treffpunkt sind drei Brunnen gleich weit entfernt. Der vierte ist weiter weg.", "Rücken alle drei Brunnen gleich weit auf den Treffpunkt zu, bleiben die Grenzen dieselben."][level - 1],
  });
}

export const brunnen = raetselBlock("knobel-kons-umkreis", erzeuge);
