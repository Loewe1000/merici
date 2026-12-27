// knobel-ausreisser: Beide werden besser. Wer unter dem Durchschnitt der alten und über dem der neuen Gruppe liegt, hebt mit seinem Wechsel beide.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { GRUPPEN, schnitt, schnittPaar, schnittText, wohnt, type GruppenBrett, type GruppenStand, type Wechsel } from "@schule/luecken/src/content/knobel/art-gruppen";
import { vergleiche } from "@schule/luecken/src/content/knobel/bruch";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** „2,7,9/1,4,8“: Punkte je Gruppe; Stufe 3 dazu eine längste Folge „12RB“: das Kind mit 12 Punkten von Rot nach Blau */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => { const [g, folge = ""] = e.split("="); return { gruppen: g.split("/").map((t) => t.split(",").map(Number)), folge: folge ? folge.split(",") : [] }; });
const ZWEI = liste(`2,7,9,15,18/1,4,8,13,19 3,8,12,17,20/5,9,10,15,18 0,2,13,14,17/1,4,9,10,18 3,5,6,13,20/0,2,4,12,16 0,1,9,10,11/3,5,6,15,18 0,7,12,14,17/5,6,9,15,20
  1,5,7,12,19/2,3,6,8,17 1,4,5,17,19/3,8,9,11,20 0,2,9,13,16/4,7,8,18,20 0,6,9,16,18/2,3,8,12,13 0,10,12,14,17/2,4,7,8,19 4,9,10,14,15/5,7,8,16,18
  1,6,7,9,18/2,8,11,12,19 1,6,7,8,15/2,4,10,19,20 3,12,16,17,20/6,7,10,11,14 1,4,10,15,18/0,5,9,12,17 5,7,8,10,15/0,13,14,17,19 5,6,7,16,19/0,2,3,9,18
  2,8,11,13,18/5,6,12,15,17 3,5,6,13,14/0,1,4,7,16 1,6,12,15,17/7,8,10,13,16 1,5,12,14,20/3,4,7,8,16 0,6,13,16,20/9,11,12,17,18 0,3,13,17,20/4,11,14,15,18
  0,1,7,15,16/2,6,8,10,17 5,6,7,12,20/0,4,11,13,15 5,6,8,11,18/4,9,12,13,16 1,8,9,12,15/3,7,10,19,20 3,4,6,10,11/1,5,7,8,19 4,8,10,14,16/3,5,7,15,18
  5,10,16,17,18/2,8,14,15,20 0,1,12,16,20/3,8,10,15,17 0,3,8,13,19/6,7,9,11,20 1,2,5,10,15/0,3,11,12,13 0,4,11,13,19/1,7,8,10,12 1,4,10,11,20/5,6,9,14,16
  0,4,7,14,15/2,3,8,18,20 4,5,9,13,15/0,12,14,17,20 4,5,8,16,19/1,7,12,17,20 4,7,11,15,19/6,12,14,16,18`);
const DREI = liste(`4,10,11,17/6,7,9,20/2,3,19 1,5,6,16/8,15,18,19/2,11,14 5,11,12,18/1,3,7,19/8,13,15 1,3,4,6/2,8,17,19/12,15,18 7,11,12,14/4,9,17,18/3,5,10 3,10,13,18/1,8,14,19/2,4,12
  7,12,13,18/9,10,15,16/5,8,14 3,13,14,16/8,11,15,18/2,4,12 3,10,12,17/1,2,4,15/7,8,9 6,9,11,12/2,10,13,17/4,8,15 7,12,15,18/3,8,10,13/5,6,19
  5,12,17,18/8,11,14,15/1,7,16 4,6,11,19/7,9,12,16/3,5,10 4,12,16,18/6,8,11,13/7,9,20 4,7,8,13/1,12,19,20/9,10,11 5,8,9,10/2,7,16,19/12,13,14
  5,14,16,19/2,10,13,17/1,3,11 1,11,16,18/2,9,19,20/3,10,14 6,8,11,19/3,5,16,20/13,14,15 4,7,9,18/3,6,10,13/5,8,14 5,6,9,16/7,10,11,18/2,12,13
  9,10,17,20/7,15,16,18/3,6,12 8,9,13,18/1,5,11,17/2,12,19 5,7,12,16/2,4,17,19/13,14,15 3,4,8,13/9,10,11,12/5,7,15 9,11,13,17/1,12,19,20/2,4,18
  9,11,13,19/1,15,16,18/2,4,6 7,11,15,19/2,3,9,20/5,6,10 1,7,11,13/3,12,15,18/9,14,16 4,9,14,17/5,7,8,12/6,10,20 4,8,9,11/7,12,15,20/3,10,17 2,9,15,18/3,5,7,13/6,10,20
  1,11,16,20/7,12,17,18/2,9,10 3,6,12,19/13,14,15,16/10,18,20 3,5,12,16/9,10,18,19/2,6,13 1,2,3,4/8,13,15,16/11,18,19 4,6,17,19/1,2,3,12/5,7,9
  8,12,15,19/1,2,11,18/4,9,14 7,13,15,17/9,11,14,18/8,10,12 2,5,19,20/1,4,11,16/10,14,18`);
const FOLGE = liste(`12,13,17/7,10,16/2,3,15=12RB,13RB,7BG,10BG,12BG,13BG 13,16,19/2,8,18/11,15,20=13RB,16RG,11GB,15GB,16GB 8,11,13,19/2,9,10/14,16,17=14GR,8RB,11RB,16GR,13RB,14RB,16RB
  2,4,5,15/11,12,14,19/1,8=5RG,11BG,12BG,14BG,8GR 2,7,10,16/9,11,14,17/12,15=9BR,11BR,14BG,12GR,14GR 4,6,11/15,18,19/0,8,9=6RG,15BG,18BG,8GR,9GR
  0,3,12,17/13,15,16,18/10,20=13BR,16BG,10GR,15BR,16GR 9,14,19/1,2,7/6,11,17=9RB,14RG,6GB,11GB,14GB 0,1,7/11,13,18/3,9,19=11BG,13BG,3GR,9GR,11GR,13GR
  0,2,8,12/10,14,16/6,9,13=10BG,14BG,6GR,9GR,10GR,13GR 1,3,6,7/12,13,18/5,11,19=12BG,13BG,5GR,11GR,12GR,13GR 0,1,8,9/5,17,20/14,15,19=15GB,5BR,15BR,17BG,14GR,17GR
  8,16,18/5,7,20/0,3,9=5BG,8RG,16RB,7BG,16BG 4,8,11,16/10,19,20/0,1,9=10BR,4RG,8RG,10RG,11RG,19BR,16RG 6,7,8/11,14,18/10,15,16=14BG,10GR,14GR,15GB,11BR,15BR
  2,5,11/13,16,20/7,12,19=13BG,16BG,7GR,12GR,13GR,16GR 4,9,16/12,18,19/10,13,20=10GR,12BR,18BG,13GR,18GR 9,11,16,17/6,10,12,19/4,7=6BG,9RG,11RG,16RB,10BG,12BG,16BG
  0,1,5,17/13,14,18/8,11,19=13BG,14BG,8GR,11GR,13GR,14GR 9,12,19,20/0,6,18/1,3,11=9RB,12RB,19RB,6BG,9BG,12BG 12,14,16,19/2,3,5,6/9,13=12RG,14RG,16RG,9GB,12GB,13GB,14GB
  6,9,17/10,13,15/2,4,5=10BG,13BR,6RG,9RG,13RG 3,7,13,16/0,2,6/11,14,18=11GR,3RB,7RB,13RB,14GR,11RB,14RB 8,11,13,19/12,16,17/1,4,18=8RG,13RG,12BG,16BR,11RG,16RG
  2,3,7,17/10,11,15,19/0,4=3RG,7RG,10BR,11BR,15BR,10RG,11RG 2,3,9,14/5,6,13,15/0,1=2RG,3RG,5BG,6BG,13BR,9RG,13RG
  8,9,11,19/0,5,16/12,17,18=12GR,8RB,9RB,11RB,17GR,12RB,17RB 1,4,16/14,15,18/8,12,19=14BG,15BG,8GR,12GR,14GR,15GR 0,1,6,9/12,13,14,20/5,19=13BG,14BG,5GR,12BR,13GR,14GR
  9,16,18,20/0,1,5/3,12,19=3GB,9RB,16RG,18RG,12GB,16GB,18GB 7,11,15,16/3,6,8/13,14,17=13GR,7RB,14GR,11RB,13RB,14RB,15RB
  10,14,17,19/4,15,18/1,2,8=14RB,4BG,10RG,17RB,14BG,15BG,17BG 9,10,15,19/2,8,16/14,17,18=14GR,9RB,10RB,15RB,17GR,14RB,17RB
  9,15,17,20/2,5,18/11,12,19=9RB,15RG,17RG,11GB,12GB,15GB,17GB 10,13,16,17/1,3,5,11/0,8=10RB,5BG,13RG,16RG,8GB 5,7,13,17/8,10,11,14/3,9=8BG,11BR,7RG,11RG,10BG
  2,6,17/0,1,3/5,13,14=2RB,5GB,13GR,6RB,13RB 9,11,18,19/0,7,8,20/1,12=9RB,11RB,18RB,7BG,8BG,9BG,11BG 1,3,5,6/4,14,17,18/0,7=4BR,14BR,4RG,5RG,17BR,6RG
  10,13,18/6,8,15/1,4,11=10RB,13RB,6BG,8BG,10BG,13BG`);

const kinderAus = (gruppen: number[][]): GruppenBrett["kinder"] => gruppen.flatMap((punkte, g) => punkte.map((p): [number, number] => [p, g]));
const stand = (zuege: Wechsel[]): GruppenStand => ({ art: "gruppen", zuege: [...zuege] });
const steigen = (brett: GruppenBrett, zuege: readonly Wechsel[]): boolean => { const a = wohnt(brett, []), b = wohnt(brett, zuege); return Array.from({ length: brett.gruppen }, (_, g) => g).every((g) => { const x = schnitt(brett, a, g), y = schnitt(brett, b, g); return !!x && !!y && vergleiche(y, x) > 0; }); };
/** alle richtigen Wechsel von genau bzw. höchstens zwei Kindern */
function loese(brett: GruppenBrett, genau: boolean): Wechsel[][] {
  const einzeln = brett.kinder.flatMap(([, g], i) => Array.from({ length: brett.gruppen }, (_, nach): Wechsel => [i, nach]).filter((w) => w[1] !== g));
  return [...(genau ? [] : einzeln.map((w) => [w])), ...einzeln.flatMap((a, i) => einzeln.slice(i + 1).filter((b) => b[0] !== a[0]).map((b) => [a, b]))].filter((z) => steigen(brett, z));
}

function erzeuge(level: Level, rng: Rng): Draft {
  const { gruppen, folge } = pick(rng, level === 1 ? ZWEI : level === 2 ? DREI : FOLGE), G = gruppen.length as 2 | 3, brett: GruppenBrett = { art: "gruppen", gruppen: G, kinder: kinderAus(gruppen), ...(level === 3 ? { kette: true } : {}) };
  const punkte = (z: Wechsel) => brett.kinder[z[0]][0], start = wohnt(brett, []);
  // Stufe 3: Folge aus der Liste in Züge umrechnen
  const ausFolge = (): Wechsel[] => { const zuege: Wechsel[] = []; for (const f of folge) { const p = parseInt(f, 10), [von, nach] = [...f.replace(/\d/g, "")].map((x) => "RBG".indexOf(x)), wo = wohnt(brett, zuege); zuege.push([brett.kinder.findIndex(([q], i) => q === p && wo[i] === von), nach]); } return zuege; };
  const loesungen = level === 3 ? [ausFolge()] : loese(brett, level === 1), muster = loesungen[0], mehrere = loesungen.length > 1;
  /** Kind, dessen Wechsel für sich schon beide Gruppen hebt (für Tipp 2 der Stufe 2) */
  const allein = (z: Wechsel): boolean => { const w = wohnt(brett, [z]); return [start[z[0]], z[1]].every((g) => vergleiche(schnitt(brett, w, g)!, schnitt(brett, start, g)!) > 0); };
  const verrat = (l: Wechsel[]): string => {
    if (level === 3) return `Bei einer besten Lösung geht zuerst das Kind mit ${punkte(l[0])} Punkten von ${GRUPPEN[start[l[0][0]]]} nach ${GRUPPEN[l[0][1]]}.`;
    const wer = level === 1 ? Math.max(...l.map(punkte)) : punkte(l.find(allein) ?? l[0]);
    return `Bei ${mehrere ? "einer" : "der"} Lösung wechselt das Kind mit ${wer} ${wer === 1 ? "Punkt" : "Punkten"}.`;
  };
  const da = wohnt(brett, muster), S = (g: number, wo = start) => schnitt(brett, wo, g)!, paar = muster.map(punkte), nachher = Array.from({ length: G }, (_, g) => { const [a, b] = schnittPaar(S(g), S(g, da)); return `${GRUPPEN[g]} ${a} → ${b}`; });
  const wandert = (z: Wechsel) => `Das Kind mit ${punkte(z)} Punkten geht von ${GRUPPEN[start[z[0]]]} nach ${GRUPPEN[z[1]]}.`;
  return knobelAufgabe({
    brett, loesung: stand(muster), formeln: true, ablauf: { dauer: level === 3 ? 4 : 2.5 },
    frage: level === 1 ? "Genau zwei Kinder wechseln in die andere Gruppe. Danach soll der Durchschnitt in beiden Gruppen höher sein als vorher."
      : level === 2 ? "Höchstens zwei Kinder wechseln die Gruppe. Danach soll der Durchschnitt in allen drei Gruppen höher sein als vorher."
        : "Schick nacheinander Kinder in andere Gruppen, so oft wie möglich. Bei jedem Wechsel muss der Durchschnitt in beiden Gruppen steigen.",
    regeln: level === 3 ? [{ r: "bestes", wert: { m: "gruppen.wechsel" }, richtung: "gross", ziel: muster.length, name: "Die Zahl der Wechsel", satz: "Du hast {ist} Wechsel geschafft. Es gehen noch mehr." }] : [{ r: "gruppen.wechsel", zahl: 2, ...(level === 2 ? { hoechstens: true } : {}) }, { r: "gruppen.steigen" }],
    anzeige: [{ name: level === 3 ? "Wechsel" : "Gewechselt", wert: { m: "gruppen.wechsel" }, ...(level === 3 ? { bisher: "gross" as const } : { ziel: level === 2 ? "höchstens 2" : 2 }) }],
    regelzeile: level === 3 ? "Ein Kind darf mehrmals wechseln." : "Zahl: Quizpunkte. Dicker Strich: Durchschnitt.",
    tipps: [
      ...(level === 1 ? ["Schick ein einzelnes Kind hinüber und beobachte beide Striche. Wann steigt der Strich der alten Gruppe?", "Denk dir beide Kinder zusammen als Paar. Wo liegt der Durchschnitt des Paares, wo liegen die beiden Striche?"] as const
        : level === 2 ? ["Alle drei Gruppen müssen sich ändern. Wie viele Kinder müssen dafür mindestens wechseln?", "Welches Kind liegt unter seinem Strich, aber über dem einer anderen Gruppe?"] as const
          : ["Wer liegt unter dem Strich seiner Gruppe, aber über einem anderen Strich?", "Jeder Wechsel verschiebt zwei Striche. Schick zuerst das Kind, das danach nicht mehr könnte."] as const),
      verrat(muster),
    ],
    ...(mehrere ? { tippJeLoesung: loesungen.map((l) => ({ loesung: stand(l), tipp: verrat(l) })) } : {}),
    weg: level === 1
      ? [
        { titel: "Wer hilft wem?", text: `Rot liegt bei ${schnittText(S(0))}, Blau bei ${schnittText(S(1))}. Eine Gruppe steigt, wenn sie Schwächere abgibt oder Stärkere bekommt.` },
        start[muster[0][0]] === start[muster[1][0]]
          ? { titel: "Das Paar", text: `${paar[0]} und ${paar[1]} haben zusammen den Durchschnitt ${schnittText([paar[0] + paar[1], 2])}. Das liegt zwischen den beiden Strichen.` }
          : { titel: "Ein Tausch", text: `${paar[0]} und ${paar[1]} tauschen die Gruppen.` },
        { titel: "Nachrechnen", text: "So ändern sich die Durchschnitte.", rechnung: nachher },
      ]
      : level === 2
        ? [
          { titel: "Wie viele?", text: "Ein Kind berührt nur zwei Gruppen. Für drei Gruppen müssen also zwei wechseln." },
          { titel: "Wer?", text: muster.map(wandert).join(" ") },
          { titel: "Nachrechnen", text: "So ändern sich die Durchschnitte.", rechnung: nachher },
        ]
        : [
          { titel: "Wer darf?", text: "Ein Wechsel hebt beide Gruppen, wenn das Kind unter dem alten und über dem neuen Durchschnitt liegt." },
          { titel: "Die Reihenfolge", text: `So klappen ${muster.length} Wechsel. In Klammern steht der neue Durchschnitt.`, rechnung: muster.map((z, i) => { const vor = wohnt(brett, muster, i), nach = wohnt(brett, muster, i + 1), a = vor[z[0]], b = z[1]; return `${punkte(z)} von ${GRUPPEN[a]} (${schnittText(S(a, nach))}) nach ${GRUPPEN[b]} (${schnittText(S(b, nach))})`; }) },
        ],
    ueberraschung: level === 1 ? "Beide Gruppen sind besser geworden, obwohl kein Kind mehr Punkte hat." : level === 2 ? "Alle drei Gruppen sind besser geworden, obwohl kein Kind mehr Punkte hat." : "Bei jedem Wechsel wurden beide Gruppen besser, und kein Kind hat einen Punkt mehr.",
  });
}

export const beideBesser = raetselBlock("knobel-ausreisser", erzeuge);
