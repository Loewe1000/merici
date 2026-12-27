// knobel-exp-seerosen: Ein Gärtner für alle. Mehrere Teiche wachsen zu, geschnitten wird nur einer am Tag: Wachstum in Nächte übersetzen und einen Dienstplan bauen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type GaertnerBrett, type GaertnerStand, type TeichAngabe, TEICHNAMEN } from "@schule/luecken/src/content/knobel/art-gaertner";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { reihung } from "./fassungen";

/** je Teich Größe, Faktor (a = 1,5, b = 2, c = 2,5, d = 3, e = 4) und Anfangsbestand, in Stufe 2 der freie Tag */
const RAETSEL: Record<Level, string> = {
  1: `200c10-20e1-6a2 24e4-80b2-24b3 20d1-40b5-100b10 24a1-60d3-60e1 20b4-50b10-30e1 150c15-12a5-15c2 50e1-50c10-200b4 200b8-100d15-30e2 30b8-150c1-24e3 40e1-40b2-40b1
    120d1-120c10-12c3 5b1-40c1-80b10 60b4-40b5-60e1 200b1-15d4-200e3 120d5-80b1-40e4 40b4-24a8-24d5 60e1-200c20-40b5 20b1-24b2-15c1 40c10-50e5-120b8 40b10-60e5-150b2
    24a15-60b2-30e5 80c2-120b1-20d2 20d3-100b3-60c20 100d2-15c1-60b8 150d1-150b15-24d1 15a3-80c1-40e5 24d3-10a1-80b4 30b3-10d1-60b3 8a3-150b4-24d5 40e8-60b3-150c1`,
  2: `20e3-120c1-200b2:4 40c10-80b3-40d5:3 200b4-100b4-24d4:7 15b4-30d1-20a5:8 200e3-200c4-20b4:6 100b2-150e20-10b1:6 80c8-200c4-80e2:8 80c20-60d5-15a1:6 24a1-120b20-20e3:5
    50b4-8c1-150b10:4 200b8-6b1-120b8:5 80e15-100d15-120c1:5 120e4-100b8-60d5:8 120d4-120e3-100c2:6 80d15-60c10-30b1:3 40d10-100e10-24a5:7 15b5-200c3-80c2:8
    120b1-200d20-200e15:7 200e4-60b4-100d5:5 120e10-20b4-50b8:5 200b20-24a2-10d3:7 10a2-30d2-200d5:4 80b10-150e5-150d8:8 30e3-15a3-12a2:7 5a1-60d5-80b20:4 40b1-100b1-8c3:4
    12c2-24a10-12a4:7 120d8-12b3-80b3:6 120b20-8c1-80b5:4 150e10-80b3-100e4:4`,
  3: `12a1-8a5-100d2-100e3 4a2-5a1-12a1-120b3 64b3-200d10-120b8-200e8 120b15-10a2-20c2-30b8 100e3-12a3-16b4-120b5 10a5-30c2-40c8-120b2 100b2-100d8-50b20-200e4
    200e1-40c5-60b20-10a1 100e1-60b3-6a3-10a2 30c1-120b8-20c4-12a3 8a5-6a1-30c2-10a1 64b3-40c8-20c1-8a4 200e5-100b3-12a2-30c3 8a4-50d1-6a3-120b3 120b20-10a2-20c5-200d5
    8a5-50d1-30b2-100b4 30c3-32b2-120b5-8a5 12b5-120b10-200e8-100b8 12a4-100b8-32b5-20c4 200d10-8a4-120b5-4a1 81d10-120b3-50d10-12a1 60b2-40c1-12b5-8a2 30d5-20c2-100b5-120b4
    5a1-10a1-64b20-200d3 24b10-30c10-10a1-60b1 32b8-81d3-50b1-10a1 12a3-200d8-12b5-60b5 200d10-120b10-8a5-16b2 30c3-60b1-50b1-200d3 200d5-10a1-30d5-60b1`,
};
const FAKTOR: Record<string, number> = { a: 1.5, b: 2, c: 2.5, d: 3, e: 4 };

/** so viele Nächte übersteht ein Teich mit diesem Bestand */
const haelt = (t: TeichAngabe, m: number): number => { let n = 0; for (let da = m * t.faktor; da < t.groesse; da *= t.faktor) n++; return n; };
/** alle Pläne, bei denen kein Teich zuwächst. frist = so viele Nächte hält jeder Teich noch */
function suche(teiche: readonly TeichAngabe[], tage: number, frei?: number): number[][] {
  const frisch = teiche.map((t) => haelt(t, 1)), out: number[][] = [];
  const tiefer = (plan: number[], frist: number[]) => {
    const t = plan.length;
    if (t === tage) { out.push(plan); return; }
    const freiHeute = t + 1 === frei, wahl = freiHeute ? [-1] : teiche.map((_, i) => i);
    for (const i of wahl) {
      const neu = frist.map((f, k) => (k === i ? frisch[k] : f) - 1);
      if (neu.some((f) => f < 0)) continue;
      // Tage bis zum Ende: Teiche mit gleicher Frist brauchen verschiedene Tage
      const eng = [...neu].sort((a, b) => a - b);
      if (eng.some((f, k) => f < k && t + 1 + k < tage)) continue;
      tiefer([...plan, i], neu);
    }
  };
  tiefer([], teiche.map((t) => haelt(t, t.start)));
  return out;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const [liste, freiText] = pick(rng, RAETSEL[level].split(/\s+/)).split(":"), tage = [8, 10, 12][level - 1], frei = freiText ? Number(freiText) : undefined;
  const teiche = shuffle(rng, liste.split("-").map((t): TeichAngabe => { const m = /^(\d+)([a-e])(\d+)$/.exec(t)!; return { groesse: Number(m[1]), faktor: FAKTOR[m[2]], start: Number(m[3]) }; }));
  const brett: GaertnerBrett = { art: "gaertner", teiche, tage, ...(frei ? { frei } : {}) }, alle = suche(teiche, tage, frei), eigen = pick(rng, alle), stand = (plan: number[]): GaertnerStand => ({ art: "gaertner", plan });
  // der Teich, der am wenigsten Nächte durchhält
  const frisch = teiche.map((t) => haelt(t, 1)), eng = frisch.indexOf(Math.min(...frisch)), tageVon = (plan: number[]) => plan.flatMap((p, t) => (p === eng ? [t + 1] : []));
  const satz = (plan: number[]) => `ist Teich ${TEICHNAMEN[eng]} an ${tageVon(plan).length === 1 ? "Tag" : "den Tagen"} ${reihung(tageVon(plan))} dran.`;
  // je Tagesfolge genügt ein Plan
  const verschieden = [eigen, ...alle].filter((p, i, l) => l.findIndex((q) => satz(q) === satz(p)) === i).slice(0, 12);
  const { tipp, mehr } = tippDrei(verschieden, eigen, stand, (p) => `Bei jeder Lösung ${satz(p)}`, (p) => `Bei einer Lösung ${satz(p)}`);
  const naechte = (n: number) => `${n} ${n === 1 ? "Nacht" : "Nächte"}`;
  return knobelAufgabe({
    frage: `Ein Gärtner schneidet jeden Tag einen Teich auf 1 m² Seerosen zurück. ${frei ? `An Tag ${frei} hat er frei. ` : ""}Plane ${tage} Tage so, dass kein Teich zuwächst.`,
    regelzeile: "Tagsüber wird geschnitten, über Nacht wächst jeder Teich. Wie viel am Anfang da ist, steht am Teich.",
    brett, loesung: stand(eigen), formeln: true, ablauf: { dauer: 4 },
    regeln: [{ r: "gaertner.offen" }],
    tipps: [
      "Wie viele Nächte hält ein frisch geschnittener Teich durch? Zähle das für jeden Teich.",
      ["Trag zuerst den Teich ein, der am wenigsten Nächte durchhält. Er braucht feste Tage, die anderen kommen in die Lücken.", "Nimm dir zuerst die Tage rund um den freien Tag vor. Welche Teiche müssen kurz davor geschnitten sein, damit sie zwei Nächte schaffen?", "Immer nur den dringendsten Teich zu schneiden, geht hier schief. Schau, an welchem Tag zwei Teiche zugleich drankommen müssten, und ziehe einen davon vor."][level - 1],
      tipp,
    ], ...mehr,
    weg: [
      { titel: "Frisch geschnitten", text: `Von 1 m² aus ${teiche.length === 4 ? "halten die vier Teiche" : "halten die drei Teiche"} so lange durch: ${reihung(teiche.map((_, i) => `${TEICHNAMEN[i]} ${naechte(frisch[i])}`))}.` },
      { titel: "Am Anfang", text: `Mit dem Bestand vom Anfang sind es weniger: ${reihung(teiche.map((t, i) => `${TEICHNAMEN[i]} ${naechte(haelt(t, t.start))}`))}.` },
      { titel: "Plan", text: `Teich ${TEICHNAMEN[eng]} ist der engste und bekommt zuerst seine Tage: ${reihung(tageVon(eigen))}. Die anderen füllen die Lücken.` },
    ],
    ueberraschung: ["Ein Teich, der doppelt so groß ist und sich täglich verdoppelt, hält nur eine einzige Nacht länger durch.", "Ein Teich mit zehnfacher Größe hält nicht zehnmal so lange durch, sondern nur ein paar Nächte länger.", "Wer immer nur das Dringendste erledigt, verliert hier. Man muss einmal einen Teich vorziehen, der noch Zeit hätte."][level - 1],
  });
}

export const expSeerosen = raetselBlock("knobel-exp-seerosen", erzeuge);
