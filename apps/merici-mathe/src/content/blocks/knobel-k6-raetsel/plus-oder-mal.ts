// knobel-groesste-summe: Plus oder mal? Zahlen, bei denen zwei verschiedene Rechnungen dasselbe ergeben.
import { knobelAufgabe, type StandVon, type ZahlenBrett } from "@schule/luecken/src/content/knobel";
import { bruch, bruchLesen, bruchText, durch, istGanz, mal, minus, plus, vergleiche, type Bruch } from "@schule/luecken/src/content/knobel/bruch";
import type { PlusmalAngabe } from "@schule/luecken/src/content/knobel/form-plusmal";
import type { Level, Rng } from "../../types";
import { aufzaehlung } from "../knobel-k5-raetsel/suche-c";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** gegebene Zahl; die zweite ist a : (a − 1) */
const PAARE = `3 4 5 6 7 8 9 10 11 12 3/2 5/2 7/2 9/2 11/2 4/3 5/3 7/3 8/3 10/3 11/3 5/4 7/4 9/4 11/4 6/5 7/5 8/5 9/5 11/5 12/5`.trim().split(/\s+/);
/** „1/3:5,8“: gegebene Zahl und zwei ganze Zahlen dazu */
const DREIER = `6/5:1,11 5/4:1,9 3/7:3,12 7/6:1,13 7/5:1,6 3/5:2,13 2/7:4,30 1/7:12,17 1/2:3,7 3/2:1,5 9/8:1,17 4/3:2,2 6/7:2,4 1/5:7,18 3/8:3,27 1/4:5,21 9/7:1,8 1/3:5,8 5/3:1,4
  1/6:7,43 3/4:3,3 8/7:1,15 1/8:13,21 2/5:3,17 4/7:3,5 2/3:2,8`.trim().split(/\s+/).map((e) => { const [g, m] = e.split(":"); return { gegeben: g, muster: m.split(",").map(Number) }; });
/** „10,2:49,7“: Nenner und Zähler */
const ZAEHLER = `2,2:9,3 2,4:9,6 2,6:9,9 2,8:9,12 3,3:16,4 3,6:16,8 3,9:16,12 4,4:25,5 4,8:25,10 5,5:36,6 6,2:25,5 6,3:25,5 6,4:25,10 6,6:25,10 6,8:25,20 6,9:25,15 7,7:64,8 8,8:81,9
  10,2:49,7 10,4:49,14 10,5:49,7 10,6:49,21 10,8:49,28 12,3:49,7 12,4:49,7 12,8:49,14 12,9:49,21 14,2:81,9 14,4:81,18 14,6:81,27 14,7:81,9 14,8:81,36 15,3:64,8
  15,5:64,8 15,6:64,16 15,9:64,24 20,4:81,9 20,5:81,9 20,8:81,18`.trim().split(/\s+/).map((e) => { const [n, m] = e.split(":").map((t) => t.split(",").map(Number)); return { nenner: n, muster: m }; });

const stand = (...texte: (number | string)[]): StandVon<ZahlenBrett> => ({ art: "zahlen", texte: texte.map(String) });
const feld = (name: string, titel: string) => ({ name, titel, stellen: 2, von: 1, bis: 99 });
const brett = (felder: ZahlenBrett["felder"], plusmal: PlusmalAngabe): ZahlenBrett => ({ art: "zahlen", form: "plusmal", felder, plusmal });
const GLEICH = { r: "plusmal.gleich" };
/** Bruch als Text, ganze Zahlen mit Nenner 1 */
const mitNenner = ([z, n]: Bruch): string => `${z}/${n}`;

function eineZahl(rng: Rng): Draft {
  const text = pick(rng, PAARE), a = bruchLesen(text)!, b = durch(a, minus(a, [1, 1]))!, beide = bruchText(plus(a, b)), zwischen = vergleiche(b, [2, 1]) < 0, ganz = istGanz(b), x = bruchText(b);
  return knobelAufgabe({
    brett: brett([feld("z", "Zähler"), feld("n", "Nenner")], { glieder: [{ fest: text }, { bruch: ["z", "n"] }] }), loesung: stand(...b), regeln: [GLEICH], formeln: true, ablauf: { dauer: 1.2 },
    frage: `2\u00a0+\u00a02 ergibt dasselbe wie 2\u00a0·\u00a02. Finde eine Zahl, mit der das auch bei ${istGanz(a) ? `der ${text}` : text} klappt.`,
    regelzeile: "Eine ganze Zahl schreibst du mit dem Nenner 1.",
    tipps: ["Probiere eine 2 und dann eine 1. Welche Rechnung ergibt jeweils mehr?", zwischen ? "Die Zahl liegt zwischen 1 und 2. Probiere Brüche." : "Die Zahl ist mindestens 2. Taste dich an sie heran.", ganz ? "Es ist eine ganze Zahl." : `Gekürzt ist der Nenner ${b[1]}.`],
    weg: [
      zwischen ? { titel: "Eingrenzen", text: "Bei 1 ist Mal kleiner, bei 2 ist Mal größer. Die Zahl liegt dazwischen." } : { titel: "Eingrenzen", text: vergleiche(b, [2, 1]) === 0 ? "Bei 1 ist Mal kleiner. Bei 2 passt es schon." : "Bei 1 und bei 2 ist Mal noch kleiner. Die Zahl ist also größer als 2." },
      { titel: "Passt es?", text: istGanz(a) ? `${text} mal ${x} sind ${a[0]} Ganze und noch einmal ${x}. Das ist dasselbe wie Plus.` : `Mit ${x} ergeben beide Rechnungen ${beide}.`, rechnung: [`${text} + ${x} = ${beide}`, `${text} · ${x} = ${beide}`] },
    ],
    ueberraschung: `Vergleiche ${mitNenner(a)} und ${mitNenner(b)}. Siehst du, was bei allen solchen Paaren gleich ist?`,
  });
}

function dreiZahlen(rng: Rng): Draft {
  const { gegeben, muster } = pick(rng, DREIER), v = bruchLesen(gegeben)!, loesungen: number[][] = [];
  for (let x = 1; x < 100; x++) for (let y = x; y < 100; y++) if (v[0] * x * y === v[0] + v[1] * (x + y)) loesungen.push([x, y]);
  const verrat = (l: readonly number[]) => `Bei ${loesungen.length > 1 ? "einer" : "der"} Lösung ist eine Zahl die ${Math.min(...l)}.`, zuKlein = Array.from({ length: Math.floor(v[1] / v[0]) }, (_, i) => i + 1), gleich = (l: readonly number[]) => bruchText(mal(v, bruch(l[0] * l[1])));
  const sortiert = [...loesungen.filter((l) => l[0] !== Math.min(...muster)), [...muster].sort((a, b) => a - b)];
  return knobelAufgabe({
    brett: brett([feld("x", "zweite Zahl"), feld("y", "dritte Zahl")], { glieder: [{ fest: gegeben }, { feld: "x" }, { feld: "y" }] }), loesung: stand(...muster), regeln: [GLEICH], formeln: true, ablauf: { dauer: 1.2 },
    frage: `1\u00a0+\u00a02\u00a0+\u00a03 ergibt dasselbe wie 1\u00a0·\u00a02\u00a0·\u00a03. Finde zwei ganze Zahlen, mit denen das auch bei ${gegeben} klappt.`,
    tipps: ["Halte eine Zahl fest und vergrößere die andere. Wann holt Mal das Plus nie ein?", `${gegeben} mal die eine Zahl muss mehr als 1 sein. Geh diese Zahlen der Reihe nach durch.`, verrat(muster)],
    ...(loesungen.length > 1 ? { tippJeLoesung: loesungen.flatMap((l) => [l, [l[1], l[0]]]).map((l) => ({ loesung: stand(...l), tipp: verrat(l) })) } : {}),
    weg: [
      { titel: "Was nie reicht", text: zuKlein.length ? `Mit ${aufzaehlung(zuKlein)} als zweiter Zahl bleibt Mal immer kleiner.` : `Schon ${gegeben} allein ist größer als 1. Alle Zahlen kommen infrage.` },
      { titel: "Der Reihe nach", text: `Bei den nächsten Zahlen wird die dritte so lange größer, bis beide Rechnungen gleich sind.` },
      ...sortiert.map((l) => ({ titel: `Mit der ${l[0]}`, text: `Bei ${l[1]} sind beide Ergebnisse ${gleich(l)}.`, rechnung: [`${gegeben} + ${l[0]} + ${l[1]} = ${gleich(l)}`, `${gegeben} · ${l[0]} · ${l[1]} = ${gleich(l)}`] })),
    ],
    ueberraschung: "Mit lauter ganzen Zahlen geht es nur ein einziges Mal: 1, 2 und 3.",
  });
}

function zaehler(rng: Rng): Draft {
  const { nenner: [p, q], muster } = pick(rng, ZAEHLER), loesungen: number[][] = [];
  // a/p − b/q = a/p : b/q, mit Nennern ausgerechnet: a·b·q − b·b·p = a·q·q
  for (let b = 1; b < 100; b++) for (let a = 1; a < 100; a++) if (a % p && b % q && b * (a * q - b * p) === a * q * q) loesungen.push([a, b]);
  const verrat = (l: readonly number[]) => `Bei ${loesungen.length > 1 ? "einer" : "der"} Lösung ist der zweite Zähler ${l[1]}.`, a = bruch(muster[0], p), b = bruch(muster[1], q), beide = minus(a, b), [A, B, E] = [a, b, beide].map((x) => bruchText(x));
  return knobelAufgabe({
    brett: brett([feld("a", "erster Zähler"), feld("b", "zweiter Zähler")], { minus: true, glieder: [{ zaehler: "a", nenner: p }, { zaehler: "b", nenner: q }] }), loesung: stand(...muster), regeln: [{ r: "plusmal.keineGanzen" }, GLEICH], formeln: true, ablauf: { dauer: 1.2 },
    frage: "Ergänze die beiden Zähler. Diesmal soll Minus dasselbe ergeben wie Geteilt. Keine der Zahlen darf ganz sein.",
    tipps: ["Die erste Zahl muss die größere sein. Wie groß muss die zweite mindestens sein?", "Dreh die Rechnungen um: Ergebnis plus zweite Zahl und Ergebnis mal zweite Zahl. Was fällt dir auf?", verrat(muster)],
    ...(loesungen.length > 1 ? { tippJeLoesung: loesungen.map((l) => ({ loesung: stand(...l), tipp: verrat(l) })) } : {}),
    weg: [
      { titel: "Umkehren", text: "Ergebnis und zweite Zahl ergeben mit Plus und mit Mal beide Male die erste Zahl." },
      { titel: "Ein Paar suchen", text: `${E} und ${B} sind so ein Paar. Beide Male kommt ${A} heraus:`, rechnung: [`${E} + ${B} = ${A}`, `${E} · ${B} = ${A}`] },
      { titel: "Zurückdrehen", text: `Also passen die Zähler ${muster[0]} und ${muster[1]}.`, rechnung: [`${muster[0]}/${p} − ${muster[1]}/${q} = ${E}`, `${muster[0]}/${p} : ${muster[1]}/${q} = ${E}`] },
    ],
    ueberraschung: "Dein Ergebnis und deine zweite Zahl sind ein Paar, bei dem Plus und Mal gleich sind.",
  });
}

export const plusOderMal = raetselBlock("knobel-groesste-summe", (level: Level, rng) => (level === 1 ? eineZahl(rng) : level === 2 ? dreiZahlen(rng) : zaehler(rng)));
