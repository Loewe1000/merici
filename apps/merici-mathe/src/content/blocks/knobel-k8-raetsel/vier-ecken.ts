// knobel-term-zauber: Vier Ecken. Eine Zahlentafel in Rechtecke zerlegen, bei denen die zwei Eckprodukte sich um verlangte Zahlen unterscheiden.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import type { Rechteck } from "@schule/luecken/src/content/knobel/art-rechtecke";
import { liegtIn, type TafelBrett } from "@schule/luecken/src/content/knobel/art-tafel";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { ziffern } from "../knobel-k7-raetsel/gitterpunkte";

/** Spalten, Zeilen, dann je Rechteck Spalte, Zeile, Breite, Höhe; Stufe 1 dazu die Stelle des Schilds. Das erste Rechteck steht in Tipp 3 (Stufe 1 und 2). + = nicht bei jeder Lösung */
const RAETSEL: Record<Level, string> = {
  1: `65006350034204432244 65004512402352432254 55005220023312322342 67034436004332402250422545 56203422002403043225342234 66202634002403402640042215 56023414003200302443342234
    67004713402351432443 65004330402351034204432254 65004322402341033203333254 65204551002302032204 55003501302231322334 66224434006251022413 55203534002310032213
    56005432043214342245 55302542003301033213+ 55023312003220302231322332 55302532003311033213+ 66024405006251422443 65204542002211022312 66003605303251323454
    65002504202320402540232224 65204342002310034224432243 67204743002411042315 66002612202322402443232334442245 56003401302231322444043224 56003320302432033324342244
    56203430002301032305243245 55003302302330033213332243 66036355002312204332 56003611302430342235 55005331032213233234 67004735402451442346 55302541003211023322
    67004521402442442346054216 67004503402541056235`,
  2: `764036002220260224 762254002220520224 5723340022203302220423 67202500224025022305323532 662244002220420224 562234002220320224 570352002320330552 773344002320530334
    760353002320335026 572334002220330225 762053002303333343 760254002220325026 673035003202330562 572235002320320324 672045002202230562 7620260022403302244333 770255002220325027
    772255002220520225 6732350022204202320433 7632440022205202320432 773245002220520235 5724330023203222320324 672245002220420225 772255002320520324 672245002320420324
    7642340023202340320343 7620520024223252240452 7623530022202340330224 7620340022502602220452 76235300222023403302220422 6623430022202340230224 763244003230420234
    672344002320430324 670463002220420262`,
  3: `780027203450272434 870027202740344443 680023203222234223032325234523 670052022522254225 67003230320232323204233423 870072024342430572 680032303202323232143244230632
    680023202340230332333205232532 67003230320232323204232432 760025202540334333+ 860032303260230232422363230432 670052125204333433 670052025204333433+ 760025205222522452
    8600333025503303335333 860023202340236023032323325332 860032402360230223222343236323 760025203350252333 680023203222320323243206323632 880035305353350553+
    860032303260230223223263233432 6800520233323305333533 680032303202323232042324322632 870027204360272334 780072023442340672 67003230321223322305323532 8800343027503404345434
    780072023432340672 8800720243424305434543 8600333033602503333333 6800333033035205333533 780034302751270434 870043402760270343 780027202740344434`,
};

const reihe = (w: readonly (number | string)[]) => w.join(", ").replace(/, (?=[^,]*$)/, " und ");

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, RAETSEL[level].split(/\s+/)), [n, zeilen, ...rest] = ziffern(eintrag.replace("+", "")), je = level === 1 ? 6 : 4, mehrere = eintrag.endsWith("+");
  const stuecke = Array.from({ length: rest.length / je }, (_, i) => rest.slice(i * je, (i + 1) * je)), rechtecke = stuecke.map((s) => s.slice(0, 4) as Rechteck), wert = ([, , b, h]: readonly number[]) => n * (b - 1) * (h - 1), werte = rechtecke.map(wert).sort((a, b) => a - b);
  const schilder = stuecke.map((s): [number, number, number] => [s[4], s[5], wert(s)]).sort((a, b) => a[1] - b[1] || a[0] - b[0]), alle = Array.from({ length: n * zeilen }, (_, i): [number, number] => [i % n, Math.floor(i / n)]);
  const brett: TafelBrett = { art: "tafel", spalten: n, zeilen, ...(level === 1 ? { schilder } : level === 2 ? { soll: werte } : { grau: alle.filter((z) => !rechtecke.some((r) => liegtIn(r, z))) }) };
  const [a] = rechtecke, w = wert(a), doppelt = werte.filter((x) => x === w).length > 1, formen = [...new Set(rechtecke.map(([, , b, h]) => `${b} mal ${h}`))];
  return knobelAufgabe({
    frage: ["Zerlege die ganze Tafel in Rechtecke, jedes mit genau einem Schild. Darauf steht, um wie viel sich seine zwei Eckprodukte unterscheiden.", `Zerlege die ganze Tafel in ${werte.length} Rechtecke. Ihre zwei Eckprodukte sollen sich um ${reihe(werte)} unterscheiden.`, "Zerlege die ganze Tafel in Rechtecke. Bei allen sollen sich die zwei Eckprodukte um dieselbe Zahl unterscheiden."][level - 1],
    regelzeile: `Eckprodukt heißt: zwei Ecken multiplizieren, die sich schräg gegenüberliegen.${level === 3 ? " Graue Felder bleiben frei." : ""}`,
    brett, loesung: { art: "tafel", rechtecke }, regeln: [{ r: "tafel.passt" }], formeln: true, ablauf: { dauer: Math.min(3.6, 0.6 + 0.6 * rechtecke.length) },
    tipps: [
      level === 3 ? "Zwei Rechtecke können verschieden aussehen und trotzdem denselben Unterschied haben. Suche so ein Paar." : "Zieh ein Rechteck auf und verschiebe es, ohne es größer zu machen. Was wird aus dem Unterschied?",
      ["Der Unterschied hängt nur von der Größe ab. Mach ein Rechteck einen Schritt breiter oder höher und vergleiche.", `Teile jede Zahl durch ${n}, so breit ist die Tafel. Was sagt das Ergebnis über die Größe?`, "An jedem grauen Feld und in jeder Ecke der Tafel passt nur wenig. Fang dort an."][level - 1],
      level === 3 ? `${mehrere ? "Bei einer Lösung ist der Unterschied" : "Der Unterschied ist"} überall ${w}.` : level === 2 ? `Bei einer Lösung ist ${doppelt ? "ein" : "das"} Rechteck mit ${w} genau ${a[2]} Felder breit und ${a[3]} hoch.`
        : mehrere ? `Bei einer Lösung ist ein Rechteck mit einem Schild ${w} genau ${a[2]} Felder breit und ${a[3]} hoch.` : `${doppelt ? "Ein Rechteck mit einem" : "Das Rechteck mit dem"} Schild ${w} ist ${a[2]} Felder breit und ${a[3]} hoch.`,
    ],
    weg: [
      { titel: "Ecken mit n", text: `Die Tafel ist ${n} breit. Oben links steht $n$. Geht es 3 nach rechts und 2 nach unten, stehen an den Ecken`, rechnung: [`n`, `n + 3`, `n + ${2 * n}`, `n + ${2 * n + 3}`] },
      { titel: "Eckprodukte vergleichen", text: "Die Eckprodukte unterscheiden sich dann um", rechnung: [`(n + 3) · (n + ${2 * n}) − n · (n + ${2 * n + 3}) = 3 · ${2 * n} = ${6 * n}`] },
      { titel: "Was übrig bleibt", text: "Das $n$ fällt weg. Der Unterschied ist immer Breite der Tafel mal Schritte nach rechts mal Schritte nach unten." },
      level === 1 ? { titel: "Schilder teilen", text: `Teile jedes Schild durch ${n}. Dann weißt du, welche Größen passen.`, rechnung: rechtecke.map((r) => `${wert(r)} : ${n} = ${r[2] - 1} · ${r[3] - 1}`) }
        : level === 2 ? { titel: "Eine passende Zerlegung", text: "Diese Größen füllen zusammen die Tafel.", rechnung: rechtecke.map((r) => `${wert(r)} = ${n} · ${r[2] - 1} · ${r[3] - 1}`) }
          : { titel: "Eine passende Zerlegung", text: `Mit Rechtecken von ${reihe(formen)} Feldern lässt sich die Tafel ganz zerlegen.`, rechnung: [...new Set(rechtecke.map((r) => `${n} · ${r[2] - 1} · ${r[3] - 1} = ${w}`))] },
    ],
    ...(level === 3 ? { ueberraschungen: [{ text: "Es kommt überall {1} heraus, obwohl in der Tafel keine Zahl zweimal steht.", werte: [{ m: "tafel.unterschied" }] }] } : { ueberraschung: level === 1 ? "Welche Zahlen in den Ecken stehen, ist egal. Es zählt nur, wie groß das Rechteck ist." : "Du kannst deine Zerlegung spiegeln, dann stimmt sie immer noch." }),
  });
}

export const vierEcken = raetselBlock("knobel-term-zauber", erzeuge);
