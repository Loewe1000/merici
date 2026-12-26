// knobel-rech-paeckchen: Päckchen färben, bis die Gewichte in allen Zeilen und Spalten stimmen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { auswahlen, merke, reihe } from "./suche";

/** Gewichte zeilenweise, dahinter die einzige Lösung. Bei allen gibt es eine Reihe mit nur einer Möglichkeit. */
export const STUFE1 = (
  "642242532:011101110 551252122:101010101 615253642:100010101 133352211:001110110 144534633:110101011 446414366:011100010 222256531:011101110 156636354:110101001 " +
  "332166626:100110011 525555412:011010100 142261224:100110001 414426144:110110001 343155451:010010101 121522553:101010100 434524134:110001110 264264414:110101001 " +
  "611463155:001010101 635633123:011110001 541223622:010101001 661166631:011101010 143515433:101010100 313141133:110001110 653412311:110011101 434112154:101100010 " +
  "464166535:110101001 135326336:001100011 525322332:011001110 211334231:110011001 362624226:010011100 666633232:011101010 254224451:011010101 114143456:010101010 " +
  "163626643:011110001 425255622:110101001 131325315:010001101 223424622:010101010 334315332:001101010 535111424:101010010 136626653:011100011 331622253:100001110"
).split(" ").map((a) => a.split(":"));
/** Gewichte 4 mal 4. Bei allen passen für sich genommen mindestens zwei Gewichte in jede Reihe, aber nur eines geht zusammen auf. */
export const STUFE2 = (
  "4398743439748743 2256957226455927 6523265363655336 1163312686346341 5972732926979247 7428783487414283 7271673221677128 9765528665888659 7168671614378671 7547548448567435 " +
  "5445563464564576 2845453853445453 6465485353642547 7164267457266317 3979739557379713 2636396863569673 3424443873544843 2744741289273278 2786772382578872 7575775815975976 " +
  "4568528368558225 1745424776141471 5246245185144175 4473335435414934 6285365775165863 9473493186946749 6277365776365763 2379729987324827 8625526295322859 7847843545684784 " +
  "1583583641588445 1972518986919318 5662262532562539 6897764957688676 8474984727844388 4977279474999243 4933931439433499 3258483273868123 3575715957655347 3514543293252153"
).split(" ");
/** Gewichte, vier Zeilen mit fünf. Bei allen gibt es genau eine Aufteilung in zwei gleich schwere Farben (und dieselbe mit getauschten Farben). */
export const STUFE3 = (
  "53734843727835761711 65533863838285363663 84185515767813543526 82611736132845537471 74137274724761654351 38481188671126851282 46262236471563778252 48628423146481166143 " +
  "41276477314861342334 22176721172853238731 36427117432458321267 56414546184641348211 31727176777285838748 14748182611176315286 11242342341165112627 34131581314331321311 " +
  "13433117256571561443 84653223633552571235 42125447212311361511 72342184831721773532 14315131146255441135 44866466718781883621 41636572374167257213 31132587423328456418 " +
  "21188827345524652676 75367768614348348183 85113655243825418265 12111486281425826521 41357215317113251354 77358144562113384235 41113632432264244718 63537242516241325113 " +
  "32713327351453114511 52351532627843877545 42123823161781133624 24468763481236864248 56551173724524724666 64741142656113311451 43436541113273541212"
).split(" ");

interface Reihe { name: string; felder: number[] }
const reihenVon = (spalten: number, zeilen: number): Reihe[] => [
  ...Array.from({ length: zeilen }, (_, y) => ({ name: `${y + 1}. Zeile`, felder: Array.from({ length: spalten }, (_, x) => y * spalten + x) })),
  ...Array.from({ length: spalten }, (_, x) => ({ name: `${x + 1}. Spalte`, felder: Array.from({ length: zeilen }, (_, y) => y * spalten + x) })),
];
const zahlen = (text: string) => [...text].map(Number);
/** Gewicht der gefärbten Päckchen einer Reihe */
const wiegt = (r: Reihe, g: readonly number[], farbe: readonly number[]) => r.felder.reduce((s, f) => s + (farbe[f] ? g[f] : 0), 0);
/** alle Färbungen einer Reihe mit diesem Gewicht, die zu dem passen, was schon feststeht */
const moeglich = (r: Reihe, g: readonly number[], ziel: number, fest: readonly (number | null)[] = []) =>
  auswahlen([0, 1], r.felder.length).filter((a) => a.every((x, i) => (fest[r.felder[i]] ?? x) === x) && a.reduce((s, x, i) => s + x * g[r.felder[i]], 0) === ziel);
const kg = (werte: readonly number[]) => reihe(werte.map((w) => `${w} kg`));
const texte = (g: readonly number[]) => g.map(String);
const gefaerbt = (r: Reihe, g: readonly number[], farbe: readonly number[]) => r.felder.filter((f) => farbe[f]).map((f) => g[f]);

/** Reihenfolge, in der man ohne Raten weiterkommt: immer die nächste Reihe mit nur einer Möglichkeit, die etwas Neues verrät */
export function ohneRaten(g: readonly number[], reihen: readonly Reihe[], ziele: readonly number[]): Reihe[] {
  const fest: (number | null)[] = g.map(() => null), folge: Reihe[] = [];
  for (;;) {
    const i = reihen.findIndex((r, j) => r.felder.some((f) => fest[f] === null) && moeglich(r, g, ziele[j], fest).length === 1);
    if (i < 0) return folge;
    moeglich(reihen[i], g, ziele[i], fest)[0].forEach((x, k) => { fest[reihen[i].felder[k]] = x; });
    folge.push(reihen[i]);
  }
}

function ziele(rng: Rng): Draft {
  const [g, loesung] = pick(rng, STUFE1).map(zahlen), reihen = reihenVon(3, 3), soll = reihen.map((r) => wiegt(r, g, loesung));
  const weg = ohneRaten(g, reihen, soll), erste = weg[0], zweite = weg[1], mit = (r: Reihe) => gefaerbt(r, g, loesung), ziel = (r: Reihe) => soll[reihen.indexOf(r)];
  return knobelAufgabe({
    frage: "Färbe Päckchen, bis jede Zeile und jede Spalte genau so viel wiegt, wie am Rand steht. Nur gefärbte Päckchen zählen.",
    brett: { art: "faerben", spalten: 3, zeilen: 3, farben: 1, form: "paket", kreuz: true, texte: texte(g), reihen: { zeigt: "summe", zeilen: soll.slice(0, 3), spalten: soll.slice(3), einheit: "kg" } },
    regeln: [{ r: "reihenZiele" }],
    loesung: { art: "faerben", farben: loesung },
    tipps: [
      "Fang nicht irgendwo an. In welcher Zeile oder Spalte gibt es nur eine einzige Möglichkeit?",
      "Setze ein Kreuz auf Päckchen, die sicher nicht mitkommen. Dann bleibt in den anderen Reihen weniger übrig.",
      `In der ${erste.name} ${mit(erste).length === 1 ? "kommt nur dieses mit" : "kommen genau diese mit"}: ${kg(mit(erste))}.`,
    ],
    weg: [
      { titel: "Nur eine Möglichkeit", text: `In der ${erste.name} gehen ${ziel(erste)} kg nur mit ${kg(mit(erste))}.` },
      { titel: "Weiter", text: `Jetzt steht in der ${zweite.name} schon etwas fest. ${mit(zweite).length ? `Dort ${mit(zweite).length === 1 ? "passt" : "passen"} nur noch ${kg(mit(zweite))}.` : "Dort kommt nichts mit."} So folgt eine Reihe aus der anderen.` },
    ],
    ueberraschung: "Es gibt 512 Möglichkeiten zu färben. Nur diese eine stimmt.",
  });
}

/** Färbungen mit genau zwei Päckchen je Zeile und Spalte (90 Stück) */
const ZWEIER = merke(() => {
  const zeilen = auswahlen([0, 1], 4).filter((z) => z.reduce((a, b) => a + b, 0) === 2);
  return auswahlen(zeilen, 4).map((z) => z.flat()).filter((f) => [0, 1, 2, 3].every((x) => f[x] + f[x + 4] + f[x + 8] + f[x + 12] === 2));
});
/** alle Färbungen, bei denen jede Reihe gleich viel wiegt, dazu die Gewichte, die für sich genommen in jeder Reihe gehen */
export const gleichSchwer = merke((gewichte: string): { loesungen: number[][]; moeglich: number[] } => {
  const g = zahlen(gewichte), reihen = reihenVon(4, 4);
  const paare = reihen.map((r) => new Set(r.felder.flatMap((a, i) => r.felder.slice(i + 1).map((b) => g[a] + g[b]))));
  return {
    loesungen: ZWEIER().filter((f) => new Set(reihen.map((r) => wiegt(r, g, f))).size === 1),
    moeglich: [...paare[0]].filter((s) => paare.every((p) => p.has(s))).sort((a, b) => a - b),
  };
});

function gleich(rng: Rng): Draft {
  const gewichte = pick(rng, STUFE2), g = zahlen(gewichte), { loesungen: [loesung], moeglich: gehen } = gleichSchwer(gewichte), reihen = reihenVon(4, 4), gewicht = wiegt(reihen[0], g, loesung);
  return knobelAufgabe({
    frage: "Färbe in jeder Zeile und in jeder Spalte genau zwei Päckchen. Alle Zeilen und alle Spalten sollen gleich viel wiegen.",
    brett: { art: "faerben", spalten: 4, zeilen: 4, farben: 1, form: "paket", kreuz: true, texte: texte(g), reihen: { zeigt: "summe", einheit: "kg" } },
    regeln: [{ r: "jeReihe", anzahl: 2 }, { r: "alleReihenGleich" }],
    regelzeile: "Nur gefärbte Päckchen zählen. Wie viel es ist, findest du selbst heraus.",
    loesung: { art: "faerben", farben: loesung },
    tipps: [
      "Welche Gewichte schafft die 1. Zeile überhaupt? Und welche davon schafft auch die 2. Zeile?",
      `In dieser Aufgabe kommen nur noch ${reihe(gehen, "oder")} kg in Frage. Nimm eines davon und probiere es in allen Reihen.`,
      `Jede Reihe wiegt ${gewicht} kg.`,
    ],
    weg: [
      { titel: "Welche Gewichte gehen?", text: `In allen Reihen möglich sind ${reihe(gehen, "oder")} kg. Nur mit ${gewicht} kg passen Zeilen und Spalten zusammen.` },
      { titel: "Färben", text: `Von oben nach unten sind es in jeder Zeile zwei Päckchen mit zusammen ${gewicht} kg.`, rechnung: reihen.slice(0, 4).map((r) => `${gefaerbt(r, g, loesung).join(" + ")} = ${gewicht}`) },
    ],
    ueberraschung: "Es gibt 90 Arten, in jeder Reihe genau zwei Päckchen zu färben. Nur bei dieser einen wiegen alle Reihen gleich viel.",
  });
}

/** alle Aufteilungen, bei denen in jeder Reihe beide Farben gleich schwer sind */
export const zweiFarben = merke((gewichte: string): number[][] => {
  const g = zahlen(gewichte), reihen = reihenVon(5, 4), ganz = (r: Reihe) => r.felder.reduce((s, f) => s + g[f], 0);
  const spaltenPassen = (f: number[]) => reihen.slice(4).every((r) => wiegt(r, g, f) * 2 === ganz(r));
  let da: number[][] = [[]];
  for (const r of reihen.slice(0, 4)) { const zeile = moeglich(r, g, ganz(r) / 2); da = da.flatMap((f) => zeile.map((z) => [...f, ...z])); }
  return da.filter(spaltenPassen);
});

function rotBlau(rng: Rng): Draft {
  const gewichte = pick(rng, STUFE3), g = zahlen(gewichte), loesung = zweiFarben(gewichte)[0], reihen = reihenVon(5, 4);
  const halb = (r: Reihe) => r.felder.reduce((s, f) => s + g[f], 0) / 2;
  // zwei Möglichkeiten heißt hier: eine Aufteilung und dieselbe mit getauschten Farben
  const klar = reihen.find((r) => moeglich(r, g, halb(r)).length === 2)!, eine = gefaerbt(klar, g, loesung), andere = klar.felder.filter((f) => !loesung[f]).map((f) => g[f]);
  const [wenige, viele] = eine.length <= andere.length ? [eine, andere] : [andere, eine], zeile = klar.name.endsWith("Zeile");
  return knobelAufgabe({
    frage: "Färbe jedes Päckchen rot oder blau. In jeder Zeile und jeder Spalte sollen Rot und Blau gleich schwer sein.",
    brett: { art: "faerben", spalten: 5, zeilen: 4, farben: 2, wechsel: true, palette: ["rot", "blau"], form: "paket", texte: texte(g), reihen: { zeigt: "farben", einheit: "kg" } },
    regeln: [{ r: "alleGefaerbt", was: "Päckchen", eins: "Päckchen" }, { r: "farbenGleich" }],
    loesung: { art: "faerben", farben: loesung.map((x) => 2 - x) },
    tipps: [
      "Wie schwer ist eine ganze Zeile? Wie viel davon muss dann rot sein?",
      "Schreibe dir zu jeder Zeile und jeder Spalte die Hälfte ihres Gewichts auf. Suche eine Reihe, bei der es nur eine Aufteilung gibt, und fang dort an.",
      wenige.length === 1 ? `In der ${klar.name} hat das Päckchen mit ${wenige[0]} kg eine Farbe für sich allein.` : `In der ${klar.name} haben diese die gleiche Farbe: ${kg(wenige)}. Die übrigen haben die andere.`,
    ],
    weg: [
      { titel: "Nur eine Aufteilung", text: `Die ${klar.name} wiegt ${2 * halb(klar)} kg, also ${halb(klar)} kg je Farbe. Das geht nur mit ${reihe(wenige)} in der einen Farbe und ${reihe(viele)} in der anderen.` },
      { titel: "Weiter", text: `Von dort aus geht es über die ${zeile ? "Spalten" : "Zeilen"} weiter. In jeder steht schon eine Farbe fest.` },
    ],
    ueberraschung: "Tausche überall Rot und Blau. Es stimmt immer noch. Eine dritte Lösung gibt es nicht.",
  });
}

export const paeckchen = raetselBlock("knobel-rech-paeckchen", (level: Level, rng: Rng) => (level === 1 ? ziele(rng) : level === 2 ? gleich(rng) : rotBlau(rng)));
