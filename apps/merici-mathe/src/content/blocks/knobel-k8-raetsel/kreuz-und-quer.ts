// knobel-lin-bedingung: Kreuz und quer. Zwei Geraden so dazulegen, dass es genau die verlangte Zahl von Kreuzungen gibt.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { aufGerade, gerade, type GeradenBrett, kreuzungen, type Strecke } from "@schule/luecken/src/content/knobel/art-geraden";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { ort, ziffern } from "../knobel-k7-raetsel/gitterpunkte";
import { gespiegelt } from "./spiegeln";

/** Gegebene Geraden (zwei, drei, vier) zu je zwei Punkten, zwei Geraden einer Lösung (die erste steht in Tipp 3), verlangte Zahl der Kreuzungen */
const RAETSEL: Record<Level, string> = {
  1: `60a30632066000074 0791217337a017a13 4784236076a004a43 57a570a480a404a44 2672217207a702a23 20347387303707703 06204290209700a54 115750a150a550963 00340337377107a73
    17a40447404737a04 07702790707705503 46525783505707704 07856377606724a23 518781a5404730663 277416a3025770774 1347038147a147863 1640568005a586a23
    34861364808720974 27a30770202727903 37633662518700a53 308403a1149002a24 36733081619722733 12702381404717413 14573145577150574 45921255016702453 174177a1707705213
    43772753275107a74 2097169203a340a63 04106672406606a63`,
  2: `119565a2044103a316905 23753774103607a723376 257403607783253106a16 129601a6429102a200a55 24763774379504a411376 61a7348510a3115703966 61a41263217201a110615
    37742576136404a423745 24822280556101a103905 647000a5038704a401a65 26751665119701a111605 558124a2159301a103815 04a215411642000704305 45914290257100a044905
    334720a2307103a333745 071305313642000705115 044123471194118502205 2382169753a3163016506 0595158411a6116410176 70a645953394029400945 517741963773306450645 17a3167336a6169016635
    31a035832683028371a75 87a116601663168416905 374212663772374337a35 37931465219505a536956 002712670152000700576 06a60107309306a406405`,
  3: `4491237013562667139513609 5662174167911044052104209 2785258313471061039002609 2372163024710150247320278 5796318406402073014040939
    04974390277355a1045104509 378521853195258130a703a38 22763660679102a4052104209 5670248213a00034039002609 2667268457a356a206a626727 45871016136300a5155713977
    2697010746a257a7909780979 03633382055413a113a613627 0666329520810191118511728 577100550167339733a226408 13631395076750a3025757a38
    27a787a217832373808724837 1585179235a607a7101717807 50923191405602a271a671878 2373006116762097258661868 02840337439320a2038503847
    07a6065407a12781108730666 026205a515744177019706658 6690203604200765303736607 07a2808623610384238427a37 44a63660025602a7205627616 4146004501a63287157126606`,
};

const WORT = ["", "", "zwei", "drei", "vier", "fünf", "sechs"], gross = (s: string) => s[0].toUpperCase() + s.slice(1);

function erzeuge(level: Level, rng: Rng): Draft {
  const z = ziffern(pick(rng, RAETSEL[level].split(/\s+/))), ziel = z.at(-1)!, um = gespiegelt(rng), alle = Array.from({ length: level + 3 }, (_, i) => [...um(z.slice(4 * i, 4 * i + 2)), ...um(z.slice(4 * i + 2, 4 * i + 4))] as Strecke), fest = alle.slice(0, -2), eigene = alle.slice(-2), n = alle.length, voll = (n * (n - 1)) / 2;
  const brett: GeradenBrett = { art: "geraden", xMax: 10, yMax: 7, eigene: 2, fest }, durch = ([a, b, c, d]: Strecke) => `durch ${ort([a, b])} und ${ort([c, d])}`;
  // was in der Lösung Kreuzungen spart: parallele Geraden und gemeinsame Punkte
  const richtungen = new Map<string, number>();
  for (const g of alle) { const r = String(gerade(g).slice(0, 2)); richtungen.set(r, (richtungen.get(r) ?? 0) + 1); }
  const parallel = [...richtungen.values()].filter((k) => k > 1).map((k) => ({ text: `${gross(WORT[k])} Geraden sind parallel`, spart: (k * (k - 1)) / 2 }));
  const punkte = kreuzungen(alle).flatMap((p) => { const k = alle.filter((g) => Math.abs(gerade(g)[0] * p[0] + gerade(g)[1] * p[1] - gerade(g)[2]) < 1e-9).length; return k < 3 ? [] : [{ text: `${gross(WORT[k])} Geraden laufen durch ${p.every(Number.isInteger) && alle.some((g) => aufGerade(g, p)) ? ort(p) : "einen Punkt"}`, spart: (k * (k - 1)) / 2 - 1 }]; });
  const spart = [...parallel, ...punkte];
  return knobelAufgabe({
    frage: [`Zwei Geraden liegen schon da. Lege zwei dazu, sodass es genau ${ziel} Kreuzungen gibt.`, `Drei Geraden liegen schon da. Lege zwei dazu, sodass es genau ${ziel} Kreuzungen gibt.`, `Vier Geraden liegen schon da. Lege zwei dazu, sodass es insgesamt nur ${ziel} Kreuzungen gibt.`][level - 1],
    regelzeile: "Geraden enden nicht am Blattrand. Auch Kreuzungen weit draußen zählen.", brett, loesung: { art: "geraden", geraden: eigene }, regeln: [{ r: "geraden.kreuzungen", ziel }], formeln: true, ablauf: { dauer: 3.2 },
    tipps: [
      ["Lege irgendwelche Geraden und zähle. Wie wird man eine Kreuzung wieder los?", "Fünf Geraden kreuzen sich bis zu zehnmal. Wo kannst du mehrere Kreuzungen auf einmal sparen?", "Eine neue Gerade kreuzt höchstens fünf andere. Wie viele Kreuzungen kann sie sparen?"][level - 1],
      ["Parallele Geraden kreuzen sich nie. Drei Geraden durch einen Punkt haben nur eine Kreuzung.", "Zähle an einer der drei gegebenen Geraden die Kästchen nach rechts und nach oben. Genau so läuft ihre Parallele.", "Eine neue Gerade kann mehrfach sparen: parallel zu einer alten und durch alte Kreuzungen."][level - 1],
      `Bei einer Lösung geht eine Gerade ${durch(eigene[0])}.`,
    ],
    weg: [
      { titel: "Höchstens so viele", text: `${gross(WORT[n])} Geraden ohne Besonderheit haben ${voll} Kreuzungen.` },
      { titel: "Zwei Geraden dazu", text: `Die eine ${durch(eigene[0])}, die andere ${durch(eigene[1])}.` },
      { titel: "Was das spart", text: `${spart.map((s) => `${s.text}, das spart ${s.spart}`).join(". ")}.`, rechnung: [`${voll} − ${spart.map((s) => s.spart).join(" − ")} = ${ziel}`] },
    ],
    ueberraschung: ["Vier Geraden können 0, 1, 3, 4, 5 oder 6 Kreuzungen haben. Genau 2 gehen nie.", "Fünf Geraden können nie genau 2 oder 3 Kreuzungen haben, wie man sie auch legt.", `Wahllos hingelegt hätten sechs Geraden 15 Kreuzungen. Weniger als ${ziel} geht hier auf dem Gitter nicht.`][level - 1],
  });
}

export const kreuzUndQuer = raetselBlock("knobel-lin-bedingung", erzeuge);
