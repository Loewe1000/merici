// knobel-volumen-wuerfelgebaeude: ein Gebäude, das von vorn und von rechts aussieht wie verlangt, mit wenigen Würfeln.
import { knobelAufgabe, vonRechts, vonVorn } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, raetselBlock } from "../util-knobel5";
import { bilder, stellen, ziehe } from "./felder";
import { reihe } from "./suche";
import { hoehenAus, tuermeSatz, turmOrte } from "./tuerme";

/** Höhenplan einer Lösung mit der kleinsten Zahl von Würfeln, T Baum. Die Ansichten ergeben sich daraus. */
export const PLAENE: Record<Level, string[]> = {
  1: bilder(`.2./..3/3.. .2./.2./3.1 3.3/.2./..1 33./..1/..2 ..2/1../.3. ..1/1../.3. ..2/32./..1 .3./.2./3.1 .2./..1/33. .23/..1/1.. ..3/3../.1. .2./..1/3.. ..1/322/..1 .3./.32/1.. ..1/323/..1
    ..2/..3/13. .3./.3./1.1 2.3/..1/.1. .2./2../.31 .33/..2/1.2 3../..1/32. ..3/..3/12. 33./..1/..1 ..1/33./..1 ..2/..2/31. ..1/.1./2.3 2../.3./.31 232/..1/..1 ..3/..2/112 3../2../211
    ..3/..2/21. ..3/1../.2. ..1/2.3/.1. ..2/..2/33. ..3/.1./2.3`),
  2: bilder(`.3./44./..1 .2./43./..1 ..1/1../.33 .34/..2/2.. ..2/.1./1.3 44./..2/..1 ..2/4../.3. ..3/3../.44 3.3/.1./..2 4.4/.1./..2 3.4/.2./..1 ..2/.2./4.3 4.4/.1./..3 ..2/1../.44 4../..1/42.
    ..2/..1/33. ..2/4../32. .2./..1/3.. 4.4/..2/.2. ..1/2../.4. 24./..1/..1 ..3/4.4/.3. ..4/.1./1.2 ..1/..1/44. .1./3../4.2 .3./..4/3.4 ..3/..4/12. ..4/3../.2. ..2/.3./13. .44/..1/1..
    .2./..1/44. ..4/2../.13 ..1/44./..3 2../.3./.31 3.4/..1/.2. 3../4.2/.1. 4../4../.31 ..4/3../.14`),
  3: bilder(`.1../.T1T/..42/3TTT 2T.T/...4/T1TT/321. .2../..3./.TT4/3TTT ..2./.3../.TT1/3TTT 2TT./T2T./.T.1/..3. 3..2/T1TT/.4.T/.21T 2T../T..3/.1.T/.T1T .T1T/24../..T1/TT.3 2..T/..42/TT1T/.1T.
    T.23/3.T./.2T4/T.1T .T3./.TT1/24../TT.1 T.T4/2T../..1./T4.T T.T2/TT3./2.../.3T4 .3TT/T.2T/..4./3T.1 .T2./1TTT/..T1/43.. .TT2/..2./14T3/TT.1 ..3T/4..2/3TTT/.1T. 4TT./..1./42.3/TTT2
    .T2T/1.T./T4T./...3 ..1./1T../T2.4/TTT2 T..1/234T/T..2/.T1T 43T./.T23/.TT1/T..1 ..T3/TT.2/TT4./24.. T2TT/..T4/4.3./.T.1 T1TT/T..2/3.34/T..1 T3../.T2./TT.1/1T2. .4TT/.T3./TT2./1..1
    4.../2.TT/.1TT/T.42 .1.T/TT4T/.T4./3..1 ...1/TT1./3T.T/43T3 1T.T/T..3/..4./T2T4 4.../T1TT/4..1/3T2T TT2./.3.T/3TT./...1 TTT2/T..3/1.T./.32. T2../TT1T/1.../.T24 .2T./3..4/TT1./2T.T
    TT4T/1T../.2.T/...4 T.3./T.3T/.2.1/1.TT T31T/..T1/.4T./23T. ..4T/.3../.1TT/3TT1`),
};

const WUERFEL = { m: "wuerfel" }, summe = (l: readonly number[]) => l.reduce((a, b) => a + b, 0);

function erzeuge(level: Level, rng: Rng): Draft {
  const bild = ziehe(rng, PLAENE[level]), hoehen = hoehenAus(bild), n = bild.length, baeume = stellen(bild, "T"), min = summe(hoehen), erlaubt = level === 1 ? min + 2 : min;
  const vorn = vonVorn(hoehen, n), rechts = vonRechts(hoehen, n);
  const tuerme = hoehen.map((h, i) => ({ h, i, x: i % n, y: Math.floor(i / n) })).filter((t) => t.h > 0).sort((a, b) => b.h - a.h);
  const beide = tuerme.filter((t) => vorn[t.x] === t.h && rechts[t.y] === t.h), eine = tuerme.filter((t) => !beide.includes(t));
  const genannt = level === 3 ? tuerme.find((t) => t.h < tuerme[0].h) ?? tuerme[0] : tuerme[0];
  const groesste = summe(hoehen.map((_, i) => (baeume.some(([x, y]) => y * n + x === i) ? 0 : Math.min(vorn[i % n], rechts[Math.floor(i / n)]))));
  return knobelAufgabe({
    frage: `Baue ein Gebäude, das von vorn und von rechts so aussieht wie am Rand gezeigt.${baeume.length ? " Auf den Bäumen darf nichts stehen." : ""} Du hast höchstens ${fmt(erlaubt)} Würfel.`,
    regelzeile: "Stehen Türme hintereinander, siehst du nur, wie hoch der höchste ist.",
    brett: { art: "bauen", spalten: n, zeilen: n, hoch: Math.max(...hoehen), ansichten: { vorn, rechts }, hoehenwahl: true, ...(baeume.length ? { baeume } : {}) },
    regeln: [{ r: "ansichten" }, { r: "hoechstens", wert: WUERFEL, ziel: erlaubt, satz: "Beide Ansichten stimmen. Du hast {ist} Würfel verbaut, höchstens {soll} sind da." }],
    anzeige: [{ name: "Würfel", wert: WUERFEL, ziel: `bis ${erlaubt}` }],
    loesung: { art: "bauen", hoehen },
    tipps: [
      level === 1 ? "Welcher Turm ist auf beiden Ansichten der höchste? Wo muss er stehen?" : level === 2 ? "Welche Höhe kommt auf einer Ansicht öfter vor als auf der anderen?" : "Fang mit der Höhe an, für die am wenigsten Felder frei sind.",
      level === 1 ? `Suche Kreuzungen, an denen Spalte und Zeile dieselbe Höhe haben.${eine.length ? " Was dann noch fehlt, darf hinter einem höheren Turm stehen." : ""}`
        : level === 2 ? "Jeder Turm soll möglichst für beide Ansichten da sein. Türme für nur eine Ansicht versteckst du hinter höheren."
          : "Suche für jede Höhe die Kreuzungen ohne Baum. Gibt es nur eine, steht der Turm fest.",
      `In einer Lösung steht ${turmOrte([genannt.i], n)} ein Turm mit ${genannt.h === 1 ? "einem" : fmt(genannt.h)} ${genannt.h === 1 ? "Würfel" : "Würfeln"}.`,
    ],
    weg: [
      { titel: "Ein Turm für beide", text: `Steht ein Turm auf der Kreuzung von zwei gleichen Höhen, zählt er für beide Ansichten.${beide.length ? ` Hier geht das bei ${beide.length === 1 ? "einem Turm" : `${fmt(beide.length)} Türmen`}, ${beide.length === 1 ? "er hat" : "sie haben"} ${beide.length === 1 ? "die Höhe" : "die Höhen"} ${reihe(beide.map((t) => fmt(t.h)))}.` : ""}` },
      ...(eine.length ? [{ titel: "Der Rest", text: eine.length === 1 ? `Der Turm der Höhe ${eine[0].h} ist nur für eine Ansicht da. In der anderen versteckt er sich bei einem höheren.` : `Die Türme der Höhen ${reihe(eine.map((t) => fmt(t.h)))} sind jeweils nur für eine Ansicht da. In der anderen verstecken sie sich bei einem höheren.` }] : []),
      { titel: "Würfel zählen", text: tuermeSatz(hoehen), rechnung: [`${tuerme.map((t) => fmt(t.h)).join(" + ")} = ${min}`] },
    ],
    ueberraschung: level === 2 ? `Türme nur für vorn und Türme nur für rechts wären zusammen ${fmt(summe(vorn) + summe(rechts))} Würfel.`
      : `Mit bis zu ${fmt(groesste)} Würfeln sähe es von beiden Seiten noch genauso aus.`,
  });
}

export const vonZweiSeiten = raetselBlock("knobel-volumen-wuerfelgebaeude", erzeuge);
