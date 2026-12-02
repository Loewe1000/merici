// Jahrgang 12/13 · Kapitel 10 (Datei a): normv-diskret-stetig, normv-glockenkurve-parameter, normv-ereignis-flaeche (10.1).
// Siehe scratchpad q/DESIGN-KAP10.md. Bausteine: util-k12-k10.ts, util-k12-k10a.ts.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { blk, choiceOpts, fml, nf, pick, randInt, retry, selGap, shuffle, tableOf, text, wl, type MOpt } from "./util-k12-k8";
import { roundDec } from "./util-k12-k9";
import { dText, step } from "./util-k12-k9a";
import { NCTX, bellCoord, bellFn, bellWin, gridRound, nctxLead, nevAreas, nevProb, nevTex, nevText, normCdf, nTexFix, niceAxis, normPdf, type NCtx, type NEv } from "./util-k12-k10";
import { NT, cl } from "./util-k12-k2c";
import { aligned, choiceBal, edgeOk, f4, fmtD, mis, snap, t4 } from "./util-k12-k10a";
import { bellAt, bellCoord as bellPic } from "@schule/luecken/src/content/bell";
import { keyLike, keyless } from "@schule/luecken/src/content/helpers";

type Draft = ReturnType<BlockDef["generate"]>;

// ===========================================================================
// normv-diskret-stetig

interface Sit { t: string; stetig: boolean; grenz?: boolean }
const DISKRET: Sit[] = [
  "Anzahl der Fehler in einem Text", "Zahl der Sechsen bei 20 Würfen", "Anzahl der Kinder in einer Familie", "Zahl der Gäste in einem Kino", "Anzahl der Tore in einem Fußballspiel",
  "Zahl der defekten Teile in einer Lieferung", "Anzahl der Klingelzeichen bis zum Abheben", "Zahl der Zimmer einer Wohnung", "Anzahl der Buchstaben eines Nachnamens", "Zahl der Äpfel an einem Baum",
  "Anzahl der Treffer bei 10 Würfen auf ein Ziel", "Zahl der Fahrgäste in einem Bus", "Anzahl der Stufen einer Treppe", "Zahl der Pannen eines Zuges in einer Woche",
].map((t) => ({ t, stetig: false }));
const STETIG: Sit[] = [
  "Masse einer Kiwi", "Länge eines Schulwegs", "Wartezeit an einer Bushaltestelle", "Temperatur um 12 Uhr", "Füllmenge einer Saftflasche", "Reaktionszeit beim Bremsen",
  "Schlafdauer in einer Nacht", "Durchmesser eines Apfels", "Fahrtdauer eines Zuges", "Laufzeit eines Akkus", "Bremsweg eines Autos", "Dicke eines Blatts Papier", "Geschwindigkeit eines Radfahrers", "Körpergröße einer Person",
].map((t) => ({ t, stetig: true }));
const GRENZ_STETIG: Sit[] = [
  "Körpergröße, in ganzen Zentimetern angegeben", "Wartezeit an einer Ampel, in ganzen Sekunden angegeben", "Masse eines Neugeborenen, in ganzen Gramm angegeben", "Laufzeit eines Marathons, auf die Sekunde gerundet angegeben", "Länge eines Gartenwegs, in ganzen Metern angegeben",
].map((t) => ({ t, stetig: true, grenz: true }));
const GRENZ_DISKRET: Sit[] = [
  "Anzahl der Reiskörner in einer Packung", "Anzahl der Besucher eines Stadions an einem Spieltag", "Anzahl der Schritte bei einem Marathon", "Anzahl der Zeichen in einem langen Roman", "Anzahl der Sandkörner in einem Eimer",
].map((t) => ({ t, stetig: false, grenz: true }));

function sitMsg(s: Sit): string {
  if (s.stetig) return s.grenz ? "Die gemessene Größe kann jeden Wert annehmen; gerundet wird nur die Angabe." : "Hier wird gemessen: Jeder Wert in einem Bereich ist möglich, nicht nur ganze Zahlen.";
  return s.grenz ? "Es wird gezählt; die Werte sind ganze Zahlen." : "Hier wird gezählt: Es sind nur ganze Zahlen möglich.";
}
function sitTable(sits: Sit[]): Content {
  return tableOf([["Zufallsgröße"], ["Art"]], sits.map((s) => [[s.t], [selGap(["diskret", "stetig"], s.stetig ? 1 : 0, { [s.stetig ? 0 : 1]: sitMsg(s) })]]));
}
const sitWorked = (sits: Sit[]) => [wl("Zählen oder messen", "Wird gezählt, ist die Zufallsgröße diskret; wird gemessen, ist sie stetig.", undefined, sits.map((s) => `${s.t}: ${s.stetig ? "gemessen → stetig" : "gezählt → diskret"}`))];

function stetigArt(rng: Rng, hard: boolean): Content {
  const ok: MOpt[] = hard
    ? [{ text: "Ein Histogramm: Die Wahrscheinlichkeit eines Intervalls ist eine Fläche.", ok: true }, { text: "Histogramm: Über einem Bereich steht die Wahrscheinlichkeit als Fläche.", ok: true }]
    : [{ text: "Sie wird gemessen und kann jeden Wert in einem Bereich annehmen.", ok: true }, { text: "Sie kann jeden Wert in einem Bereich annehmen, nicht nur ganze Zahlen.", ok: true }, { text: "Ihre Werte entstehen durch Messen, nicht durch Zählen.", ok: true }];
  const bads: MOpt[] = hard
    ? [{ text: "Ein Säulendiagramm: Über jedem Einzelwert steht seine Wahrscheinlichkeit.", ok: false, msg: "Bei einer stetigen Zufallsgröße hat ein einzelner Wert keine Wahrscheinlichkeit größer als 0." },
      { text: "Eine Strichliste, in der jeder Messwert einzeln vorkommt.", ok: false, msg: "Eine Strichliste zählt einzelne Werte; stetige Größen betrachtet man in Intervallen." },
      { text: "Ein Kreisdiagramm mit einem Sektor für jeden möglichen Wert.", ok: false, msg: "Es gibt unendlich viele mögliche Werte; man fasst sie in Intervallen zusammen." },
      { text: "Eine Wertetabelle mit allen möglichen Werten.", ok: false, msg: "Es gibt zu viele mögliche Werte für eine Tabelle; man gibt Intervalle an." }]
    : [{ text: "Sie wird gezählt und hat nur ganze Zahlen als Werte.", ok: false, msg: "Das beschreibt eine diskrete Zufallsgröße." },
      { text: "Sie hat höchstens zehn mögliche Werte.", ok: false, msg: "Die Zahl der möglichen Werte unterscheidet nicht diskret von stetig: gezählt oder gemessen?" },
      { text: "Ihre Werte stehen in einer Tabelle mit Wahrscheinlichkeiten für jeden Wert.", ok: false, msg: "Für jeden Einzelwert eine Wahrscheinlichkeit gibt es nur bei diskreten Größen." },
      { text: "Ihre Wahrscheinlichkeiten ergeben nie zusammen 1.", ok: false, msg: "Die Gesamtwahrscheinlichkeit ist immer 1." }];
  return choiceBal(rng, ok, bads);
}

function dsStufe1(rng: Rng): Draft {
  const two = (a: Sit[], b: Sit[]): Sit[] => shuffle(rng, [...shuffle(rng, a).slice(0, 2), ...shuffle(rng, b).slice(0, 2)]);
  const sits = two(DISKRET, STETIG);
  const s1 = { ...step("Entscheide für jede Zufallsgröße: diskret oder stetig?", [sitTable(sits)], `Gehe die vier Zeilen durch, zuerst „${sits[0].t}“: Wird diese Größe gezählt oder gemessen?`, "Zählen → diskret, messen → stetig.", sitWorked(sits)),
    hintRetry: `Bei „${sits[0].t}“: Sind nur ganze Anzahlen möglich, oder gibt es beliebig feine Zwischenwerte? Prüfe so auch „${sits[1].t}“.` };
  const s2 = step("Woran erkennt man eine stetige Zufallsgröße?", [stetigArt(rng, false)], "Nimm die erste Antwort: Wird dort gemessen oder gezählt?", "Eine stetige Zufallsgröße wird gemessen und kann jeden Wert in einem Bereich annehmen.",
    [wl("Merkmal", "Stetige Zufallsgrößen entstehen durch Messen; jeder Wert in einem Bereich ist möglich.")]);
  return { steps: [s1, s2], context: "diskret-stetig 1" };
}
function dsStufe2(rng: Rng): Draft {
  const k = pick(rng, [1, 2, 3]);
  const sits = shuffle(rng, [...shuffle(rng, GRENZ_STETIG).slice(0, k), ...shuffle(rng, GRENZ_DISKRET).slice(0, 4 - k)]);
  const s1 = { ...step("Entscheide: diskret oder stetig? Achte auf das, was wirklich gezählt oder gemessen wird.", [sitTable(sits)], sits[0].stetig ? `Nimm aus den vier Zeilen „${sits[0].t}“: Was ist gemessen, was nur gerundet?` : `Nimm aus den vier Zeilen „${sits[0].t}“: Wird hier gezählt, auch wenn die Zahl groß ist?`, "Gemessene Größen sind stetig, auch wenn die Angabe gerundet ist; Zählungen sind diskret, auch bei großen Zahlen.", sitWorked(sits)),
    hintRetry: `Bei „${sits[0].t}“: ${sits[0].stetig ? "Gibt es beliebig feine Zwischenwerte, auch wenn die Angabe gerundet ist" : "Sind nur ganze Anzahlen möglich, auch wenn die Zahl groß ist"}? Prüfe so auch die zweite Zeile.` };
  const s2 = step("Welche Darstellung passt zu einer stetigen Zufallsgröße?", [stetigArt(rng, true)], "Vergleiche die vier Antworten: Wo steht die Wahrscheinlichkeit eines Bereichs?", "Ein Histogramm: Die Wahrscheinlichkeit eines Intervalls ist eine Fläche.",
    [wl("Darstellung", "Bei stetigen Zufallsgrößen gibt es Wahrscheinlichkeiten nur für Intervalle. Im Histogramm sind sie Flächen über dem Intervall.")]);
  return { steps: [s1, s2], context: "diskret-stetig 2" };
}
const AUSS: { t: string; ok: boolean; msg: string }[] = [
  { t: "Bei einer stetigen Zufallsgröße ist $P(X=a)=0$ für jeden Wert $a$.", ok: true, msg: "Ein einzelner Wert hat keine Breite, also keine Fläche." },
  { t: "Bei stetigen Zufallsgrößen sind $P(X<a)$ und $P(X\\le a)$ gleich.", ok: true, msg: "Der Wert $a$ selbst hat die Wahrscheinlichkeit 0." },
  { t: "Bei stetigen Zufallsgrößen gibt man Wahrscheinlichkeiten für Intervalle an.", ok: true, msg: "Nur Intervalle haben eine Fläche." },
  { t: "Wahrscheinlichkeiten stetiger Zufallsgrößen sind Flächeninhalte unter der Dichtekurve.", ok: true, msg: "Genau so sind sie definiert." },
  { t: "Die Gesamtfläche unter der Dichtekurve beträgt 1.", ok: true, msg: "Die Gesamtwahrscheinlichkeit ist 1." },
  { t: "Wenn $P(X=1{,}2)=0$ gilt, kann der Wert $1{,}2$ nicht vorkommen.", ok: false, msg: "Wahrscheinlichkeit 0 für einen Einzelwert heißt nicht, dass er unmöglich ist." },
  { t: "Bei stetigen Zufallsgrößen ist $P(X\\le a)$ kleiner als $P(X<a)$.", ok: false, msg: "Beide sind gleich, weil $P(X=a)=0$ gilt." },
  { t: "Die Höhe der Dichtekurve an einer Stelle ist eine Wahrscheinlichkeit.", ok: false, msg: "Nur Flächen unter der Kurve sind Wahrscheinlichkeiten." },
  { t: "Die Wahrscheinlichkeiten aller Einzelwerte ergeben zusammen 1.", ok: false, msg: "Jeder Einzelwert hat die Wahrscheinlichkeit 0." },
  { t: "Die Dichtekurve einer stetigen Zufallsgröße kann nie größer als 1 sein.", ok: false, msg: "Nur die Fläche darunter ist begrenzt; bei kleinem $\\sigma$ ist die Kurve höher als 1." },
];
function dsStufe3(rng: Rng): Draft {
  const k = pick(rng, [1, 2, 3]);
  const sel = [...shuffle(rng, AUSS.filter((a) => a.ok)).slice(0, k), ...shuffle(rng, AUSS.filter((a) => !a.ok)).slice(0, 4 - k)];
  const opts: MOpt[] = sel.map((a) => ({ text: a.t, ok: a.ok, ...(a.ok ? {} : { msg: a.msg }) }));
  const s1 = step("Welche Aussagen über stetige Zufallsgrößen sind richtig?", [choiceOpts(rng, opts, true)], "Vergleiche bei den vier Aussagen die Fläche über einem einzelnen Wert mit der Fläche eines Intervalls.", "Richtig sind die Aussagen, die zu Flächen über Intervallen passen.",
    [wl("Prüfung", "Jede Aussage wird mit der Fläche unter der Dichtekurve geprüft.", undefined, sel.map((a) => `${a.t}: ${a.ok ? "richtig" : "falsch"}`)),
      wl("Wichtig", "Ein einzelner Wert hat keine Fläche; Wahrscheinlichkeiten gibt es nur für Intervalle.", "P(X=a)=0\\;\\Rightarrow\\;P(X<a)=P(X\\le a)")]);
  const wert = pick(rng, ["1,2 g", "5,0 cm", "12,0 s", "37,0 °C", "1,50 m"]);
  const okW: MOpt[] = [
    { text: "Ein einzelner Wert hat keine Breite und damit keine Fläche; er kann trotzdem auftreten.", ok: true },
    { text: "Über einem einzelnen Wert hat die Fläche die Breite null; Wahrscheinlichkeiten gibt es nur für Intervalle.", ok: true },
    { text: "Ein einzelner Wert ist kein Intervall: Er hat keine Breite, also auch keine Fläche.", ok: true }];
  const badW: MOpt[] = [
    { text: `Der Wert ${wert} kommt in Wirklichkeit nie vor, deshalb ist seine Wahrscheinlichkeit null.`, ok: false, msg: "Wahrscheinlichkeit 0 für einen Einzelwert heißt nicht, dass er unmöglich ist." },
    { text: "Die Messung ist zu ungenau, um diesen Wert überhaupt eindeutig zu erkennen.", ok: false, msg: "Das liegt nicht an der Messung, sondern an der Breite eines Einzelwerts." },
    { text: "Alle Einzelwahrscheinlichkeiten müssen sich zu null summieren, damit die Verteilung stimmt.", ok: false, msg: "Die Gesamtwahrscheinlichkeit ist 1." },
    { text: "Stetige Zufallsgrößen haben keine Verteilung, die man durch Wahrscheinlichkeiten beschreiben kann.", ok: false, msg: "Die Verteilung wird durch die Dichtekurve beschrieben." },
    { text: "Es gibt nur diesen einen Messwert, alle anderen Werte sind unmöglich.", ok: false, msg: "Jeder Wert in einem Bereich ist möglich." }];
  const s2 = step(`Warum ist P(X = ${wert.split(" ")[0]}) = 0, obwohl der Wert gemessen werden kann?`, [choiceBal(rng, okW, badW)], `Was hat ein Intervall, was der einzelne Wert ${wert} nicht hat?`, "Ein einzelner Wert hat keine Fläche, ein Intervall schon.",
    [wl("Erklärung", "Die Wahrscheinlichkeit ist eine Fläche. Über einem einzelnen Wert hat sie die Breite null und damit den Inhalt 0.", "P(X=a)=0\\;\\Rightarrow\\;P(X<a)=P(X\\le a)")]);
  return { steps: [s1, s2], context: "diskret-stetig 3" };
}
export const diskretStetigBlock: BlockDef = blk("normv-diskret-stetig", (level, rng) => (level === 1 ? dsStufe1(rng) : level === 2 ? dsStufe2(rng) : dsStufe3(rng)));

// ===========================================================================
// normv-glockenkurve-parameter

const STD_AUSS: { t: string; ok: boolean; msg: string }[] = [
  { t: "Die Wendestellen liegen bei $x=-1$ und $x=1$.", ok: true, msg: "Die Wendestellen sind bei $\\mu\\pm\\sigma$, hier bei $\\pm 1$." },
  { t: "Die Fläche unter der Kurve beträgt 1.", ok: true, msg: "Die Gesamtwahrscheinlichkeit ist 1." },
  { t: "Die Kurve ist symmetrisch zur y-Achse.", ok: true, msg: "Sie ist eine gerade Funktion." },
  { t: "Es gilt $\\varphi(x)>0$ für alle $x$.", ok: true, msg: "Die e-Funktion wird nie null." },
  { t: "Für große $|x|$ nähert sich die Kurve der x-Achse.", ok: true, msg: "Der Exponent geht gegen $-\\infty$." },
  { t: "Die Kurve schneidet die x-Achse bei $x=-3$ und $x=3$.", ok: false, msg: "Die Kurve nähert sich der x-Achse, schneidet sie aber nie." },
  { t: "Der Hochpunkt liegt bei $(0\\,|\\,1)$.", ok: false, msg: "Der Hochpunkt liegt bei etwa $0{,}4$." },
  { t: "Die Wendestellen liegen bei $x=-2$ und $x=2$.", ok: false, msg: "Die Wendestellen liegen bei $\\pm 1$." },
  { t: "Links von der y-Achse fällt die Kurve.", ok: false, msg: "Links vom Hochpunkt steigt die Kurve." },
  { t: "Die Fläche unter der Kurve beträgt 0,5.", ok: false, msg: "Die ganze Fläche beträgt 1; 0,5 ist die Hälfte." },
  { t: "Für $x<0$ ist $\\varphi(x)$ negativ.", ok: false, msg: "Die Kurve liegt immer oberhalb der x-Achse." },
];
function gkStufe1(rng: Rng): Draft {
  const pic = bellCoord(0, 1, { win: { xMin: -4, xMax: 4, xStep: 1 }, yStep: 0.1, yMax: 0.5 });
  const v1 = pick(rng, [0, 1, 2, 3]);
  const q1: [string, number, Mistake[], string][] = [
    ["Die Kurve ist symmetrisch zur Geraden x = ", 0, [mis(1, "Das ist eine Wendestelle, keine Symmetrieachse.", "Die Symmetrieachse geht durch den Hochpunkt.", "Spiegele den linken Ast.")], "Symmetrieachse: x = 0"],
    ["Die rechte Wendestelle liegt bei x = ", 1, [mis(0, "Bei x = 0 liegt der Hochpunkt.", "Die Wendestellen liegen links und rechts neben dem Hochpunkt.", "Wo wechselt die Krümmung?")], "rechte Wendestelle: x = 1"],
    ["Die linke Wendestelle liegt bei x = ", -1, [mis(1, "Achte auf das Vorzeichen: Die Stelle liegt links von der y-Achse.", "Die linke Wendestelle liegt auf der negativen Seite.", "Spiegele die rechte Wendestelle.")], "linke Wendestelle: x = −1"],
    ["Der Hochpunkt liegt bei x = ", 0, [mis(1, "Das ist eine Wendestelle, kein Hochpunkt.", "Der Hochpunkt ist der höchste Punkt der Kurve.", "Wo ist die Kurve am höchsten?")], "Hochpunkt: x = 0"],
  ];
  const [lab1, a1, m1, ex1] = q1[v1];
  const hint1 = ["Vergleiche die beiden Äste links und rechts des Hochpunkts: Wo liegen sie spiegelbildlich?", "Gehe vom Hochpunkt (x = 0) nach rechts bis zur Änderung der Krümmung: Welches x liest du ab?", "Gehe vom Hochpunkt (x = 0) nach links bis zur Änderung der Krümmung: Welches x liest du ab?", "Vergleiche die beiden Seiten der Kurve: Wo liegt der höchste Punkt?"][v1];
  const s1 = step("Lies an der Kurve ab.", [text(lab1, nf(a1, { mistakes: m1 }))], hint1, ex1,
    [wl("Ablesen", "Die Standardkurve $\\varphi$ ist symmetrisch zur y-Achse, ihr Hochpunkt liegt bei x = 0, ihre Wendestellen bei x = −1 und x = 1.", "\\varphi(x)=\\frac{1}{\\sqrt{2\\pi}}\\cdot e^{-\\frac{x^{2}}{2}}")]);
  const v2 = pick(rng, [0, 1, 2, 3]);
  const q2: [string, Content][] = [
    ["Wie hoch ist der Hochpunkt der Kurve? Lies möglichst genau ab.", text("Hochpunkt (0 | ", NT(0.4, 0.02, [mis(0.5, "Lies die Höhe an der y-Achse ab, nicht den obersten Gitterwert.", "0,5 ist nur der obere Rand des Bildes.", "Wo schneidet die Höhe des Hochpunkts die y-Achse?"), mis(1, "1 ist die Fläche unter der Kurve, nicht ihre Höhe.", "Die Höhe liest man an der y-Achse ab.", "Verfolge den Hochpunkt waagerecht zur y-Achse.")]), ")")],
    ["Wie hoch ist die Kurve bei x = 1? Lies möglichst genau ab.", text("φ(1) ≈ ", NT(0.24, 0.03, [mis(0.4, "Das ist die Höhe am Hochpunkt (x = 0).", "Bei x = 1 liegt die Kurve niedriger.", "Gehe von x = 1 nach oben bis zur Kurve.")]))],
    ["Wie hoch ist die Kurve bei x = 2? Lies möglichst genau ab.", text("φ(2) ≈ ", NT(0.05, 0.02, [mis(0.4, "Das ist die Höhe am Hochpunkt (x = 0).", "Bei x = 2 ist die Kurve schon sehr flach.", "Gehe von x = 2 nach oben bis zur Kurve.")]))],
    ["Wie groß ist der Flächeninhalt zwischen der ganzen Kurve und der x-Achse?", text("Fläche = ", nf(1, { mistakes: [mis(0.5, "Die Hälfte liegt links von x = 0; gefragt ist die ganze Fläche.", "Die Kurve ist symmetrisch: Beide Hälften zusammen ergeben die ganze Fläche.", "Eine Wahrscheinlichkeitsverteilung hat die Gesamtwahrscheinlichkeit …?"), mis(0.4, "0,4 ist die Höhe des Hochpunkts, nicht die Fläche.", "Die Fläche ist der Flächeninhalt unter der ganzen Kurve.", "Die Gesamtwahrscheinlichkeit einer Verteilung ist immer gleich.")] }))],
  ];
  const [ins2, c2] = q2[v2];
  const ans2 = [0.4, 0.24, 0.05, 1][v2];
  const hint2 = ["Gehe vom Hochpunkt waagerecht zur y-Achse: Zwischen welchen zwei Gitterlinien liegt er?", "Gehe von x = 1 nach oben bis zur Kurve und waagerecht zur y-Achse: Welche Höhe liest du ab?", "Gehe von x = 2 nach oben bis zur Kurve und waagerecht zur y-Achse: Welche Höhe liest du ab?", "Die Kurve ist symmetrisch: Wie groß ist die Fläche der beiden Hälften zusammen?"][v2];
  const s2 = step(ins2, [c2], hint2, v2 === 3 ? "Fläche = 1" : `Höhe ≈ ${fmtD(ans2, 2)}`,
    [wl("Ablesen", v2 === 3 ? "Die Dichtekurve einer Wahrscheinlichkeitsverteilung schließt die Fläche 1 mit der x-Achse ein." : "Die Höhe der Kurve wird an der y-Achse abgelesen.", v2 === 3 ? "\\int_{-\\infty}^{\\infty}\\varphi(x)\\,\\mathrm{d}x=1" : `\\varphi(0)=\\frac{1}{\\sqrt{2\\pi}}\\approx 0{,}4`)]);
  const k = pick(rng, [1, 2, 3]);
  const sel = [...shuffle(rng, STD_AUSS.filter((a) => a.ok)).slice(0, k), ...shuffle(rng, STD_AUSS.filter((a) => !a.ok)).slice(0, 4 - k)];
  const s3 = step("Welche Aussagen gelten für diese Kurve?", [choiceOpts(rng, sel.map((a) => ({ text: a.t, ok: a.ok, ...(a.ok ? {} : { msg: a.msg }) })), true)], "Vergleiche die vier Aussagen mit dem Bild: Wo liegen Hochpunkt und Wendestellen?", "Richtig sind die Aussagen, die zum Bild der Standardkurve passen.",
    [wl("Prüfung", "Jede Aussage wird am Bild geprüft.", undefined, sel.map((a) => `${a.t}: ${a.ok ? "richtig" : "falsch"}`))]);
  return { intro: [text("Die Kurve zeigt die Dichte φ der Standardnormalverteilung."), pic], steps: [s1, s2, s3], context: "glocke 1" };
}

function gkStufe2(rng: Rng): Draft {
  const sigma = pick(rng, [2, 4, 6, 8]);
  const mu = pick(rng, [6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 22, 24].filter((m) => m % (sigma / 2) === 0));
  const st = sigma / 2;
  const win = { xMin: mu - 5 * st, xMax: mu + 5 * st, xStep: st };
  const pic = bellCoord(mu, sigma, { win, inflection: true, maxLabels: 7 });
  const swap = rng() < 0.5;
  const sMu = step("Lies μ ab.", [text("μ = ", nf(mu, { mistakes: [mis(mu - sigma, "Das ist eine Wendestelle. μ ist die Stelle des Hochpunkts.", "Die markierten Punkte sind die Wendepunkte, nicht der Hochpunkt.", "Wo ist die Kurve am höchsten?"), mis(mu + sigma, "Das ist eine Wendestelle. μ ist die Stelle des Hochpunkts.", "Die markierten Punkte sind die Wendepunkte, nicht der Hochpunkt.", "Wo ist die Kurve am höchsten?")] }))],
    `Vergleiche den Hochpunkt mit den Wendestellen ${mu - sigma} und ${mu + sigma}: Wo liegt er?`, `μ = ${mu}`,
    [wl("μ ablesen", "Der Hochpunkt liegt in der Mitte zwischen den beiden Wendestellen.", `\\mu=\\frac{${mu - sigma}+${mu + sigma}}{2}=${mu}`)]);
  const sSig = { ...step("Bestimme σ aus den markierten Wendepunkten.", [text("σ = ", nf(sigma, { mistakes: [mis(2 * sigma, "Das ist der Abstand zwischen beiden Wendestellen; gesucht ist der Abstand von μ.", "σ ist der Abstand von μ zu einer Wendestelle.", "Messe von der Mitte aus."), mis(mu - sigma, "Das ist die Stelle der linken Wendestelle, nicht ihr Abstand von μ.", "σ = Abstand = Unterschied der x-Werte.", "Ziehe μ von der Wendestelle ab.")] }))],
    `Wo liegen μ = ${mu} und die rechte Wendestelle ${mu + sigma}? Welche Differenz bildest du?`, `σ = ${sigma}`,
    [wl("σ ablesen", "Die Wendestellen liegen bei μ − σ und μ + σ.", `\\mu\\pm\\sigma=${mu - sigma}\\ \\text{und}\\ ${mu + sigma}\\;\\Rightarrow\\;\\sigma=${mu + sigma}-${mu}=${sigma}`)]),
    hintRetry: `Die Wendestellen liegen bei ${mu - sigma} und ${mu + sigma}. Ihr Abstand ist ${mu + sigma} − ${mu - sigma} = ${2 * sigma}; welchen Abstand hat eine Wendestelle von μ?` };
  const peak = 0.3989 / sigma;
  const okH = roundDec(peak, 2);
  const cand = [0.4, roundDec(1 / sigma, 2), roundDec(0.4 * sigma, 2), roundDec(0.4 / (sigma * sigma), 2), roundDec(0.2 / sigma + 0.05, 2)].filter((v) => Math.abs(v - okH) >= 0.03);
  const bads: MOpt[] = [...new Set(cand.filter((v) => v !== okH))].map((v) => ({ text: fmtD(v, 2).replace(/0$/, ""), ok: false, msg: "Die Höhe des Hochpunkts ist etwa 0,4 : σ." }));
  const sH = { ...step("Wie hoch ist der Hochpunkt etwa?", [choiceBal(rng, { text: fmtD(okH, 2).replace(/0$/, ""), ok: true }, bads)], `Die Höhe des Hochpunkts ist etwa 0,4 : σ. Setze das σ der Kurve ein und rechne.`, `etwa ${fmtD(okH, 2)}`,
    [wl("Höhe", "Die Höhe des Hochpunkts ist $\\varphi_{\\mu;\\sigma}(\\mu)$.", `\\varphi_{\\mu{;}\\,\\sigma}(\\mu)=\\frac{1}{\\sigma\\cdot\\sqrt{2\\pi}}\\approx\\frac{0{,}4}{${sigma}}\\approx ${nTexFix(okH, 2)}`)]),
    hintRetry: `Für σ = ${sigma} steht im Nenner σ · √(2π) ≈ ${sigma} · 2,51 = ${fmtD(sigma * 2.51, 2)}. Teile 0,4 durch diese Zahl.` };
  return { intro: [text("Die Kurve zeigt die Dichte einer normalverteilten Zufallsgröße. Die beiden Wendepunkte sind markiert."), pic], steps: swap ? [sSig, sMu, sH] : [sMu, sSig, sH], context: `glocke 2 mu=${mu} s=${sigma}` };
}

function gkStufe3(rng: Rng): Draft {
  const { m1, m2, s1, s2 } = retry(() => {
    const a = pick(rng, [8, 10, 12, 14]), d = pick(rng, [-6, -5, -4, -3, 3, 4, 5, 6]);
    const x1 = pick(rng, [1, 1.5, 2]), x2 = pick(rng, [3, 4, 5]);
    return x2 >= 1.5 * x1 + 0.5 ? { m1: a, m2: a + d, s1: x1, s2: x2 } : null;
  });
  const curves = [{ mu: m1, s: s1 }, { mu: m1, s: s2 }, { mu: m2, s: s1 }];
  const lo = Math.min(m1, m2) - 3.5 * s2, hi = Math.max(m1, m2) + 3.5 * s2;
  const ax = niceAxis(lo, hi, 12);
  const letters = shuffle(rng, ["A", "B", "C"]);
  const peak = (s: number) => normPdf(0, 0, s);
  const pic = bellCoord(curves[0].mu, curves[0].s, {
    win: { xMin: ax.min, xMax: ax.max, xStep: ax.step }, peak: peak(Math.min(s1, s2)),
    extra: [{ fn: bellFn(curves[1].mu, curves[1].s), color: "coral" }, { fn: bellFn(curves[2].mu, curves[2].s), color: "muted" }],
  });
  pic.points = curves.map((c, i) => ({ at: [c.mu, peak(c.s) + pic.yMax * 0.07] as [number, number], label: letters[i] }));
  const txt = (c: { mu: number; s: number }) => `μ = ${dText(c.mu)}; ${c.s === s2 ? "niedrige" : "hohe"} Kurve`;
  const order = shuffle(rng, [0, 1, 2]);
  const right = ["A", "B", "C"];
  const answer = order.map((ci) => right.indexOf(letters[ci]));
  const mist: { left: number; right: number; message: string; why: string }[] = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (j !== answer[i]) mist.push({ left: i, right: j, message: "Gleiche Lage des Gipfels heißt gleiches μ; verschieden hoch heißt verschiedenes σ.", why: "μ verschiebt die Kurve nach links oder rechts, σ macht sie höher und schmaler oder niedriger und breiter." });
  const sMatch = { ...step("Ordne die Parameter den Kurven zu.", [{ t: "match", left: order.map((ci) => txt(curves[ci])), right, answer, mistakes: mist }],
    `Lies die Gipfel bei x = ${dText(m1)} und x = ${dText(m2)} ab, dann vergleiche die Höhen der drei Kurven.`, order.map((ci) => `${txt(curves[ci])} → ${letters[ci]}`).join("; "),
    [wl("Lage", "Der Gipfel liegt bei μ.", undefined, order.map((ci) => `${letters[ci]}: Gipfel bei x = ${dText(curves[ci].mu)}`)),
      wl("Höhe", "Je kleiner σ, desto höher und schmaler die Kurve (Höhe etwa 0,4 : σ).", undefined, order.map((ci) => `${letters[ci]}: ${curves[ci].s === s2 ? "niedrig, also größeres σ" : "hoch, also kleineres σ"}`))]),
    hintRetry: `Zwei Gipfel liegen bei x = ${dText(m1)}, einer bei x = ${dText(m2)}. Suche zuerst den Buchstaben über dem Gipfel bei x = ${dText(m2)}.` };
  const bigger = rng() < 0.5;
  const okA: MOpt = bigger ? { text: "Die Kurve wird niedriger und breiter, die Fläche bleibt 1.", ok: true } : { text: "Die Kurve wird höher und schmaler, die Fläche bleibt 1.", ok: true };
  const badsA: MOpt[] = bigger
    ? [{ text: "Die Kurve wird höher und schmaler.", ok: false, msg: "Ein größeres σ streckt die Kurve in die Breite; sie wird niedriger." },
      { text: "Die Kurve verschiebt sich nach rechts.", ok: false, msg: "Die Lage bestimmt μ, nicht σ." },
      { text: "Die Kurve wird niedriger, die Fläche darunter wird kleiner.", ok: false, msg: "Die Fläche unter der Kurve bleibt immer 1." },
      { text: "Die Kurve wird höher, die Fläche darunter wird größer.", ok: false, msg: "Die Fläche unter der Kurve bleibt immer 1." }]
    : [{ text: "Die Kurve wird niedriger und breiter.", ok: false, msg: "Ein kleineres σ staucht die Kurve in die Breite; sie wird höher." },
      { text: "Die Kurve verschiebt sich nach links.", ok: false, msg: "Die Lage bestimmt μ, nicht σ." },
      { text: "Die Kurve wird höher, die Fläche darunter wird größer.", ok: false, msg: "Die Fläche unter der Kurve bleibt immer 1." },
      { text: "Die Kurve wird niedriger, die Fläche darunter wird kleiner.", ok: false, msg: "Die Fläche unter der Kurve bleibt immer 1." }];
  const sWirk = step(`Was ändert sich, wenn σ ${bigger ? "größer" : "kleiner"} wird (μ bleibt gleich)?`, [choiceBal(rng, okA, badsA)], `Ist die Kurve mit σ = ${dText(s2)} höher oder niedriger als die mit σ = ${dText(s1)}?`, okA.text,
    [wl("Wirkung", "σ bestimmt Breite und Höhe, die Fläche unter der Kurve ist immer 1.", "\\varphi_{\\mu{;}\\,\\sigma}(\\mu)=\\frac{1}{\\sigma\\cdot\\sqrt{2\\pi}}")]);
  const sS = { ...step("Bestimme σ der niedrigsten Kurve aus ihrer Höhe.", [text("σ ≈ ", NT(s2, 0.45, [mis(roundDec(0.4 * s2, 1), "Je höher die Kurve, desto kleiner σ: Die Höhe ist etwa 0,4 : σ.", "Die Höhe wurde mit σ multipliziert statt 0,4 durch sie zu teilen.", "Löse „Höhe = 0,4 : σ“ nach σ auf.")]))],
    `Lies die Höhe der niedrigsten Kurve am Gipfel ab: Welche Zahl ergibt mit dieser Höhe multipliziert 0,4?`, `σ ≈ ${dText(s2)}`,
    [wl("Höhe ablesen", `Die niedrigste Kurve hat die Höhe etwa ${fmtD(peak(s2), 2)}.`),
      wl("Auflösen", "Aus Höhe = 0,4 : σ folgt:", `\\sigma\\approx\\frac{0{,}4}{${nTexFix(peak(s2), 2)}}\\approx ${dText(s2)}`)]),
    hintRetry: `Am Gipfel der niedrigsten Kurve liest du die Höhe ${fmtD(peak(s2), 2)} ab. Dann gilt ${fmtD(peak(s2), 2)} = 0,4 : σ.` };
  return { intro: [text("Die drei Kurven gehören zu normalverteilten Zufallsgrößen. Zwei Kurven haben gleiches σ, zwei haben gleiches μ."), pic], steps: [sMatch, sWirk, sS], context: `glocke 3 ${m1};${s1}/${s2}` };
}
export const glockenkurveBlock: BlockDef = blk("normv-glockenkurve-parameter", (level, rng) => (level === 1 ? gkStufe1(rng) : level === 2 ? gkStufe2(rng) : gkStufe3(rng)));

// ===========================================================================
// normv-ereignis-flaeche

/** Grenzen auf Vielfache des Gitterschritts legen (Gitterlinie), Ereignis wählen */
function evOn(rng: Rng, _c: NCtx, mu: number, sigma: number, win: { xMin: number; xMax: number; xStep: number }, kinds: NEv["kind"][]): NEv {
  return retry(() => {
    const kind = pick(rng, kinds);
    const g = (z: number) => snap(mu + z * sigma, win.xStep);
    const zs = [-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2];
    const a = g(pick(rng, zs));
    if (Math.abs(a - mu) < 0.4 * sigma || a <= win.xMin || a >= win.xMax) return null;
    if (kind === "btw" || kind === "btwx") {
      const b = g(pick(rng, zs));
      if (b - a < 3 * win.xStep || Math.abs(b - mu) < 0.4 * sigma || b >= win.xMax) return null;
      return { kind, a, b } as NEv;
    }
    const pv = nevProb({ kind, a }, mu, sigma);
    return pv > 0.02 && pv < 0.98 ? ({ kind, a } as NEv) : null;
  });
}
const num = (v: number): string => dText(v);
function efPic(c: NCtx, mu: number, sigma: number, ev: NEv, win: { xMin: number; xMax: number; xStep: number }): Content {
  return bellCoord(mu, sigma, { win, areas: nevAreas(ev, bellFn(mu, sigma), win), hideY: true, xLabel: `${c.letter} in ${c.unit}`, maxLabels: 5, vl: ev.b === undefined ? [ev.a] : [ev.a, ev.b] });
}
function efStufe1(rng: Rng): Draft {
  const c = pick(rng, NCTX), [mu, sigma] = pick(rng, c.pairs);
  const win = bellWin(mu, sigma);
  const ev = evOn(rng, c, mu, sigma, win, ["le", "ge", "btw"]);
  const mir = (v: number) => snap(2 * mu - v, win.xStep);
  const cand: NEv[] = ev.kind === "le" ? [{ kind: "ge", a: ev.a }, { kind: "le", a: mir(ev.a) }, { kind: "btw", a: ev.a, b: mir(ev.a) }, { kind: "ge", a: mir(ev.a) }]
    : ev.kind === "ge" ? [{ kind: "le", a: ev.a }, { kind: "ge", a: mir(ev.a) }, { kind: "btw", a: mir(ev.a), b: ev.a }, { kind: "le", a: mir(ev.a) }]
    : [{ kind: "le", a: ev.b! }, { kind: "ge", a: ev.a }, { kind: "btw", a: ev.a, b: mir(ev.a) }, { kind: "btw", a: mir(ev.b!), b: ev.b! }, { kind: "ge", a: ev.b! }];
  const same = (e: NEv, f: NEv) => e.kind === f.kind && e.a === f.a && e.b === f.b;
  const bads = cand.filter((e, i) => !same(e, ev) && cand.findIndex((f) => same(e, f)) === i && (e.kind !== "btw" || (e.b! > e.a))).map((e) => ({ text: `$${nevTex(e, c.letter)}$`, ok: false, msg: e.kind !== ev.kind && (e.a === ev.a) && e.kind !== "btw" ? "Prüfe, ob die Fläche links oder rechts von der Grenze liegt." : "Lies die Grenzen der schraffierten Fläche an der x-Achse ab." } as MOpt));
  const hint1 = ev.b !== undefined
    ? `Zwischen welchen zwei Grenzen ist die Fläche an der x-Achse schraffiert? Eine der Grenzen ist ${num(ev.a)} ${c.unit}.`
    : `Wo liegt die schraffierte Fläche zur Grenze ${num(ev.a)} ${c.unit}: links oder rechts davon?`;
  const s1 = step("Welches Ereignis gehört zur schraffierten Fläche?", [choiceBal(rng, { text: `$${nevTex(ev, c.letter)}$`, ok: true }, bads)], hint1, nevText(ev, c.letter),
    [wl("Fläche lesen", ev.kind === "le" ? `Die Fläche reicht von links bis zur Grenze ${num(ev.a)} ${c.unit}.` : ev.kind === "ge" ? `Die Fläche reicht von der Grenze ${num(ev.a)} ${c.unit} bis nach rechts.` : `Die Fläche liegt zwischen den Grenzen ${num(ev.a)} ${c.unit} und ${num(ev.b!)} ${c.unit}.`, nevTex(ev, c.letter))]);
  const flip = rng() < 0.5;
  const choices = pick(rng, [0, 1, 2]);
  const A = ev.a;
  const rows: { lead: string; tail: string; ans: boolean; why: string }[] = [
    { lead: `P(${c.letter} < ${num(A)}) und P(${c.letter} ≤ ${num(A)}) sind`, tail: "", ans: true, why: "Der einzelne Wert hat keine Fläche." },
    { lead: `P(${c.letter} > ${num(A)}) und P(${c.letter} ≥ ${num(A)}) sind`, tail: "", ans: true, why: "Der einzelne Wert hat keine Fläche." },
    { lead: `P(${c.letter} ≤ ${num(A)}) und P(${c.letter} ≥ ${num(A)}) sind`, tail: "", ans: Math.abs(A - mu) < 1e-9, why: "Sie liegen auf verschiedenen Seiten der Grenze." },
  ];
  const r = rows[choices];
  const opts = flip ? ["verschieden", "gleich"] : ["gleich", "verschieden"];
  const ansIdx = opts.indexOf(r.ans ? "gleich" : "verschieden");
  const hintS2 = choices === 2
    ? `Wo liegt ${num(A)} ${c.unit} im Verhältnis zu μ = ${num(mu)} ${c.unit}: links, rechts oder genau darauf?`
    : `Wie viel Fläche hat der einzelne Wert ${num(A)} ${c.unit} unter der Kurve?`;
  const s2 = step("Ergänze.", [text(r.lead + " ", selGap(opts, ansIdx, { [1 - ansIdx]: r.ans ? "Ein einzelner Wert hat keine Fläche: Beide Wahrscheinlichkeiten stimmen überein." : "Die Flächen liegen links und rechts der Grenze und sind verschieden groß." }), ".")],
    hintS2, r.ans ? "gleich" : "verschieden",
    [wl("Einzelwert", r.why, r.ans ? `P(${c.letter}=a)=0\\;\\Rightarrow\\;P(${c.letter}<a)=P(${c.letter}\\le a)` : `P(${c.letter}\\le a)\\neq P(${c.letter}\\ge a)`)]);
  return { intro: [text(`${nctxLead(c, mu, sigma)} Die Fläche unter der Dichtekurve ist schraffiert.`), efPic(c, mu, sigma, ev, win)], steps: [s1, s2], context: `ereignis 1 ${c.id}` };
}

/** vier Karten: Fläche zu Ereignis */
function efStufe2(rng: Rng): Draft {
  const c = pick(rng, NCTX), [mu, sigma] = pick(rng, c.pairs);
  const win = { xMin: cl(mu - 3 * sigma, 6), xMax: cl(mu + 3 * sigma, 6), xStep: sigma };
  const ev = evOn(rng, c, mu, sigma, win, ["btwx", "gt", "lt", "ge"]);
  const mir = (v: number) => snap(2 * mu - v, win.xStep);
  const evs: NEv[] = ev.kind === "btwx" ? [ev, { kind: "btw", a: ev.a, b: ev.b! }, { kind: "ge", a: ev.a }, { kind: "btw", a: mir(ev.b!), b: mir(ev.a) }]
    : ev.kind === "gt" ? [ev, { kind: "lt", a: ev.a }, { kind: "gt", a: mir(ev.a) }, { kind: "btw", a: mir(ev.a), b: ev.a }]
    : ev.kind === "lt" ? [ev, { kind: "gt", a: ev.a }, { kind: "lt", a: mir(ev.a) }, { kind: "btw", a: ev.a, b: mir(ev.a) }]
    : [ev, { kind: "le", a: ev.a }, { kind: "ge", a: mir(ev.a) }, { kind: "btw", a: mir(ev.a), b: ev.a }];
  // Karten: gleiche Fläche wie die Ereignisse mit anderer Schreibweise (≤ statt <) sind absichtlich verschieden gewählt: jede Karte hat eine andere Fläche
  const area = (e: NEv) => `${Math.round(nevProb(e, mu, sigma) * 1e6)}`;
  const uniq: NEv[] = [];
  for (const e of evs) if (e.kind !== "btw" || e.b! > e.a) if (!uniq.some((u) => area(u) === area(e))) uniq.push(e);
  if (uniq.length < 4) return efStufe2(rng);
  const order = shuffle(rng, [0, 1, 2, 3]);
  const letters = ["A", "B", "C", "D"];
  const cards = order.map((i) => bellCoord(mu, sigma, { win, areas: nevAreas(uniq[i], bellFn(mu, sigma), win), hideY: true, xLabel: "", maxLabels: 6, vl: ev.b === undefined ? [ev.a] : [ev.a, ev.b] }));
  const ansIdx = order.indexOf(0);
  const s1 = step(`Welche Fläche gehört zum Ereignis „${c.qName} ${nevWords2(ev, c.unit)}“?`, [{ t: "choice", options: letters, answer: [ansIdx], cards, mistakes: letters.map((_l, i) => i).filter((i) => i !== ansIdx).map((i) => ({ option: i, message: "Die Fläche passt nicht zu den Grenzen im Text: Prüfe die Seite und beide Grenzen." })) }],
    ev.b === undefined ? `Bei „${nevWords2(ev, c.unit)}“ gibt es nur die Grenze ${num(ev.a)} ${c.unit}: Liegt die Fläche links oder rechts davon? Welche Karte schraffiert genau diese Seite?` : `Bei „${nevWords2(ev, c.unit)}“ liegt die Fläche zwischen ${num(ev.a)} und ${num(ev.b)} ${c.unit}. Welche Karte schraffiert genau dieses Stück?`, `Karte ${letters[ansIdx]}`,
    [wl("Text lesen", nevWords2(ev, c.unit), nevTex(ev))]);
  const q = pick(rng, [0, 1, 2]);
  const A = ev.a;
  const qs: { ins: string; opts: [string, boolean, string?][]; ex: string; w: string }[] = [
    { ins: `${nevText({ kind: "le", a: A }, c.letter).replace("≤", "=")} ist …`, opts: [["0", true], ["klein, aber größer als 0", false, "Bei einer stetigen Zufallsgröße hat ein einzelner Wert keine Fläche."], ["0,5", false, "Ein einzelner Wert hat keine Fläche; 0,5 wäre die Fläche der halben Kurve."], ["nicht definiert", false, "Die Wahrscheinlichkeit ist definiert: Sie ist 0."]], ex: "0", w: "P(X=a)=0" },
    { ins: `P(${c.letter} < ${num(A)}) + P(${c.letter} ≥ ${num(A)}) ist …`, opts: [["0", false, "Beide Flächen zusammen ergeben die ganze Fläche."], ["0,5", false, "Beide Flächen zusammen ergeben die ganze Fläche."], ["1", true], ["nicht definiert", false, "Die Summe ist definiert: Sie ist 1."]], ex: "1", w: `P(X<a)+P(X\\ge a)=1` },
    { ins: `P(${c.letter} ≤ μ) ist (μ ist der Erwartungswert) …`, opts: [["0", false, "Links von μ liegt die Hälfte der Fläche."], ["0,5", true], ["1", false, "Links von μ liegt nur die Hälfte der Fläche."], ["nicht definiert", false, "Die Wahrscheinlichkeit ist definiert: Sie ist 0,5."]], ex: "0,5", w: `P(X\\le\\mu)=0{,}5` },
  ];
  const Q = qs[q];
  const hint2 = q === 0 ? `Der einzelne Wert ${num(A)} ${c.unit} hat keine Breite: Wie groß ist seine Fläche?` : q === 1 ? `Welche zwei Flächen links und rechts von ${num(A)} ${c.unit} ergänzen sich zur ganzen Fläche?` : `Die Kurve ist symmetrisch zu μ = ${num(mu)} ${c.unit}: Welcher Anteil liegt links davon?`;
  const s2 = step("Wähle die richtige Aussage.", [text(Q.ins), choiceOpts(rng, Q.opts.map(([t, ok, m]) => ({ text: t, ok, ...(m ? { msg: m } : {}) })))], hint2, Q.ex,
    [wl("Fläche", q === 0 ? "Über einem einzelnen Wert hat die Fläche die Breite null." : q === 1 ? "Die beiden Flächen decken zusammen die ganze Fläche ab." : "Die Kurve ist symmetrisch zu x = μ.", Q.w)]);
  const sub = rng() < 0.5;
  const rowsF = sub
    ? [{ a: `P(${c.letter} > a) = P(${c.letter} `, ans: "≥", why: "Der Wert a selbst hat keine Fläche." }, { a: `P(${c.letter} < a) = P(${c.letter} `, ans: "≤", why: "Der Wert a selbst hat keine Fläche." }]
    : [{ a: `P(${c.letter} < a) = P(${c.letter} `, ans: "≤", why: "Der Wert a selbst hat keine Fläche." }, { a: `P(${c.letter} > a) = P(${c.letter} `, ans: "≥", why: "Der Wert a selbst hat keine Fläche." }];
  const rf = rowsF[randInt(rng, 0, 1)];
  const gtCase = rf.ans === "≥";
  const optsS = shuffle(rng, gtCase ? ["≥", "≤", "<"] : ["≤", "≥", ">"]);
  const ai = optsS.indexOf(rf.ans);
  const msgS: Record<number, string> = {};
  optsS.forEach((_o, i) => { if (i !== ai) msgS[i] = "Dieses Zeichen zeigt auf die andere Seite von a oder nimmt den Rand nicht mit; gesucht ist die gleich große Wahrscheinlichkeit mit Rand."; });
  const s3 = step("Ergänze so, dass beide Wahrscheinlichkeiten gleich sind; der Rand a darf dazugenommen werden.", [text(rf.a, selGap(optsS, ai, msgS), " a)")],
    `Der einzelne Wert a hat die Fläche 0: Dürfen „<“ und „≤“ dann dasselbe bedeuten?`, rf.ans, [wl("Rand", rf.why, "P(X=a)=0\\;\\Rightarrow\\;P(X<a)=P(X\\le a)")]);
  return { intro: [text(nctxLead(c, mu, sigma))], steps: [s1, s2, s3], context: `ereignis 2 ${c.id}` };
}
const nevWords2 = (ev: NEv, unit: string): string => {
  const a = `${num(ev.a)} ${unit}`, b = ev.b === undefined ? "" : `${num(ev.b)} ${unit}`;
  return ev.kind === "btwx" ? `mehr als ${a}, aber höchstens ${b}` : ev.kind === "gt" ? `mehr als ${a}` : ev.kind === "lt" ? `weniger als ${a}` : ev.kind === "ge" ? `mindestens ${a}` : ev.kind === "le" ? `höchstens ${a}` : `von ${a} bis ${b}`;
};

/** gesuchte rechte Randfläche rechts von x: „?“ an einer kurzen Zeigerlinie aus der Fläche nach rechts oben – frei von Kurve und Grenzlinie */
function withAsk(pic: Extract<Content, { t: "coord" }>, x: number, mu: number, sigma: number): Extract<Content, { t: "coord" }> {
  const top = bellAt(mu, sigma, x);
  const lines: NonNullable<typeof pic.lines> = [...(pic.lines ?? []), { points: [[x + 0.25 * sigma, bellAt(mu, sigma, x + 0.25 * sigma) * 0.4], [x + 0.8 * sigma, top + 0.16]], label: "?", color: "muted" }];
  return { ...pic, lines };
}

function efStufe3(rng: Rng): Draft {
  const { c, mu, sigma, sym } = retry(() => {
    const c0 = pick(rng, NCTX.filter((x) => x.dec === 0)), [m0, s0] = pick(rng, c0.pairs);
    const sy = (() => {
      const z = pick(rng, [0.75, 1, 1.25, 1.5, 1.75, 2]);
      const d = gridRound(z * s0, 0);
      if (d <= 0) return null;
      const q = normCdf(m0 - d, m0, s0);
      const q4 = roundDec(q, 4);
      const mid = 1 - 2 * q;
      return edgeOk(q, 4) && q > 0.005 && edgeOk(mid, 4) && roundDec(1 - 2 * q4, 4) === roundDec(mid, 4) ? { d, q4, mid4: roundDec(1 - 2 * q4, 4) } : null;
    })();
    return sy ? { c: c0, mu: m0, sigma: s0, sym: sy } : null;
  });
  const phi = (x: number | string) => `\\Phi_{${num(mu).replace(",", "{,}")}{;}\\,${num(sigma).replace(",", "{,}")}}(${typeof x === "number" ? num(x).replace(",", "{,}") : x})`;
  const win = bellWin(mu, sigma);
  const upper = pick(rng, [1, 1.5, 2].map((z) => gridRound(mu + z * sigma, 0)));
  const lowB = gridRound(mu - pick(rng, [0.5, 1, 1.5]) * sigma, 0), highB = gridRound(mu + pick(rng, [1, 1.5, 2]) * sigma, 0);
  void win;
  const swapOrder = rng() < 0.5;
  const f1 = fml([`P(${c.letter}\\ge ${upper})=1-\\Phi_{${num(mu).replace(",", "{,}")}{;}\\,${num(sigma).replace(",", "{,}")}}(`, nf(upper, { mistakes: [mis(roundDec(2 * mu - upper, 0), "Setze die Grenze des Ereignisses ein, nicht ihr Spiegelbild.", "Im Ereignis steht die Grenze, die oben in P(X ≥ …) angegeben ist.", "Lies die Grenze im Ereignis ab.")] }), ")"]);
  // Am Handy zu breit für eine Zeile: Ereignis oben, Φ-Differenz darunter (zählt wie die einzeilige Fassung)
  const f2Of = (stack: boolean) => fml([`${stack ? "\\begin{aligned}&" : ""}P(${lowB}\\le ${c.letter}\\le ${highB})${stack ? "\\\\&" : ""}=\\Phi_{${num(mu).replace(",", "{,}")}{;}\\,${num(sigma).replace(",", "{,}")}}(`, nf(highB, { mistakes: [mis(lowB, "Von der größeren Zahl die kleinere: Φ(b) − Φ(a) mit b > a.", "Die obere Grenze gehört zum ersten Φ.", "Welche Grenze ist größer?")] }), `)-\\Phi_{${num(mu).replace(",", "{,}")}{;}\\,${num(sigma).replace(",", "{,}")}}(`, nf(lowB, { mistakes: [mis(highB, "Von der größeren Zahl die kleinere: Φ(b) − Φ(a) mit b > a.", "Die untere Grenze gehört zum zweiten Φ.", "Welche Grenze ist kleiner?")] }), `)${stack ? "\\end{aligned}" : ""}`]);
  const f2 = keyLike(f2Of(true), f2Of(false));
  void swapOrder;
  const s1 = step("Setze die Grenzen in die Φ-Ausdrücke ein.", [f1, f2], `Bei P(${c.letter} ≥ ${num(upper)}) liegt die gesuchte Fläche rechts von ${num(upper)}: Wie schreibst du sie mit der Fläche links davon? Beim Intervall von ${num(lowB)} bis ${num(highB)} brauchst du beide Grenzen: Welche gehört in das erste Φ?`, `1 − Φ(${num(upper)}) und Φ(${num(highB)}) − Φ(${num(lowB)})`,
    [wl("Rechter Rand", `Die Fläche rechts von ${num(upper)} ${c.unit} ist das Komplement der Fläche links davon (${c.letter} in ${c.unit}).`, `P(${c.letter}\\ge ${num(upper).replace(",", "{,}")})=1-${phi(upper)}`),
      wl("Zwischen zwei Grenzen", "Von der Fläche links der oberen Grenze zieht man die Fläche links der unteren Grenze ab.", `P(${num(lowB).replace(",", "{,}")}\\le ${c.letter}\\le ${num(highB).replace(",", "{,}")})=${phi(highB)}-${phi(lowB)}`)]);
  // Symmetrie mit gegebenem Wert (siehe oben)
  const lowS = mu - sym.d, highS = mu + sym.d;
  const intro2 = `${c.setup} ${c.letter} (in ${c.unit}) ist normalverteilt mit μ = ${num(mu)} und σ = ${num(sigma)}. Gegeben: P(${c.letter} ≤ ${num(lowS)}) = ${f4(sym.q4)}.`;
  // Symmetrie-Skizze: gegebene Randfläche links markiert, die rechte (gesucht) erst im Lösungsweg
  const symPic = (solution: boolean) => ((pic) => (solution ? pic : withAsk(pic, highS, mu, sigma)))(bellPic({
    mu, sigma, axis: true, marks: [lowS, highS], xLabel: `${c.letter} in ${c.unit}`,
    // beide Ränder gleich schraffiert; Aufgabe: der gesuchte rechte Rand nur mit „?“ gekennzeichnet (ohne Zahl)
    areas: solution ? [{ to: lowS }, { from: highS }, { from: lowS, to: highS, color: "muted", plain: true }] : [{ to: lowS }, { from: highS }],
    ticks: [{ at: lowS, label: num(lowS) }, { at: mu, label: `μ\u2009=\u2009${num(mu)}` }, { at: highS, label: num(highS) }],
  }));
  const sS2 = { ...step(`Bestimme P(${c.letter} ≥ ${num(highS)}). Nutze die Symmetrie der Kurve.`, [keyless(symPic(false)), text(`P(${c.letter} ≥ ${num(highS)}) = `, nf(sym.q4, { round: 4, mistakes: [mis(roundDec(1 - sym.q4, 4), "Das ist die Fläche der Mitte und des anderen Rands zusammen; gesucht ist der rechte Rand.", "Beide Ränder liegen gleich weit von μ entfernt und sind gleich groß.", "Spiegele die Grenze an μ.")] }))],
    `Die Grenzen ${num(lowS)} und ${num(highS)} liegen gleich weit von μ = ${num(mu)} entfernt: Was folgt für die beiden Randflächen?`, f4(sym.q4),
    [{ ...wl("Symmetrie", `Die Grenzen ${num(lowS)} und ${num(highS)} liegen gleich weit von μ = ${num(mu)} entfernt.`, aligned([`${c.letter === "X" ? "P(X\\ge" : `P(${c.letter}\\ge`} ${num(highS).replace(",", "{,}")})&=P(${c.letter}\\le ${num(lowS).replace(",", "{,}")})`, `&=${t4(sym.q4)}`])), show: [symPic(true)] }]),
    hintRetry: `Spiegele ${num(highS)} an μ = ${num(mu)}: Das ergibt ${num(lowS)}, dort ist die Fläche ${f4(sym.q4)} angegeben. Welche Fläche gehört dann rechts von ${num(highS)}?` };
  const sS3 = { ...step(`Bestimme P(${num(lowS)} ≤ ${c.letter} ≤ ${num(highS)}) mit dem gegebenen Wert.`, [text(`P(${num(lowS)} ≤ ${c.letter} ≤ ${num(highS)}) = `, nf(sym.mid4, { round: 4, mistakes: [mis(roundDec(1 - sym.q4, 4), "Hier fehlt die zweite Randfläche: Links und rechts liegt je ein gleich großer Rand außerhalb.", "Es wurde nur ein Rand abgezogen.", "Wie viele Ränder liegen außerhalb des Intervalls?"), mis(roundDec(2 * sym.q4, 4), "Das ist die Summe der Ränder; gesucht ist die Mitte.", "Die Mitte ist das Komplement der beiden Ränder.", "Ziehe die Ränder von 1 ab.")] }))],
    `Die ganze Fläche ist 1, außerhalb liegen zwei gleich große Ränder von je ${f4(sym.q4)}: Welche Fläche bleibt in der Mitte?`, f4(sym.mid4),
    [wl("Mitte", "Die Mitte ist die ganze Fläche ohne beide Ränder.", `P(${num(lowS).replace(",", "{,}")}\\le ${c.letter}\\le ${num(highS).replace(",", "{,}")})=1-2\\cdot P(${c.letter}\\le ${num(lowS).replace(",", "{,}")})=1-2\\cdot ${t4(sym.q4)}=${t4(sym.mid4)}`)]),
    hintRetry: `Beide Ränder zusammen haben die Fläche 2 · ${f4(sym.q4)} = ${f4(roundDec(2 * sym.q4, 4))}. Diese Summe ziehst du von der ganzen Fläche 1 ab.` };
  const varMid = rng() < 0.5;
  const okS: MOpt = varMid ? { text: "$P(\\mu-a\\le X\\le\\mu+a)=1-2\\cdot P(X\\le\\mu-a)$", ok: true } : { text: "$P(X\\ge\\mu+a)=P(X\\le\\mu-a)$", ok: true };
  const badS: MOpt[] = varMid
    ? [{ text: "$P(\\mu-a\\le X\\le\\mu+a)=1-P(X\\le\\mu-a)$", ok: false, msg: "Hier fehlt der zweite Rand: Links und rechts liegt je ein Rand außerhalb." },
      { text: "$P(\\mu-a\\le X\\le\\mu+a)=2\\cdot P(X\\le\\mu-a)$", ok: false, msg: "Das wäre die Summe der beiden Ränder; gesucht ist die Mitte." },
      { text: "$P(\\mu-a\\le X\\le\\mu+a)=1-2\\cdot P(X\\le\\mu+a)$", ok: false, msg: "Der Rand links liegt links von μ − a, nicht von μ + a." },
      { text: "$P(\\mu-a\\le X\\le\\mu+a)=P(X\\le\\mu-a)$", ok: false, msg: "Die Mitte ist viel größer als ein einzelner Rand." }]
    : [{ text: "$P(X\\ge\\mu+a)=1-P(X\\le\\mu-a)$", ok: false, msg: "Das wäre die Fläche in der Mitte und rechts zusammen, nicht der rechte Rand." },
      { text: "$P(X\\ge\\mu+a)=P(X\\le\\mu+a)$", ok: false, msg: "Links von μ + a liegt mehr als die Hälfte der Fläche; rechts davon weniger." },
      { text: "$P(X\\le\\mu-a)=2\\cdot P(X\\ge\\mu+a)$", ok: false, msg: "Beide Ränder sind gleich groß, nicht doppelt so groß." },
      { text: "$P(X\\ge\\mu+a)=P(X\\ge\\mu-a)$", ok: false, msg: "Rechts von μ − a liegt viel mehr Fläche als rechts von μ + a." }];
  // Mitte: linke Seite einmal über den Auswahlkarten, in den Karten nur die rechte Seite (am Handy sonst abgeschnitten); zählt wie die volle Gleichung
  const chS = choiceBal(rng, okS, badS) as Extract<Content, { t: "choice" }>;
  const MID = "$P(\\mu-a\\le X\\le\\mu+a)=";
  const s4Content: Content[] = varMid && chS.options.every((o) => o.startsWith(MID))
    ? [keyless(fml(["P(\\mu-a\\le X\\le\\mu+a)=\\;\\ldots"])), keyLike({ ...chS, options: chS.options.map((o) => `$${o.slice(MID.length)}`) }, chS)]
    : [chS];
  const sS4 = step(varMid ? "Welche Gleichung für die Fläche in der Mitte folgt aus der Symmetrie?" : "Welche Gleichung folgt aus der Symmetrie der Normalverteilung?", s4Content, varMid ? "Die zwei Ränder links und rechts von μ sind gleich groß: Was ziehst du von der ganzen Fläche 1 ab?" : "Spiegele μ + a an μ: Welche der zwei Randflächen ist dann gleich groß?", varMid ? "P(μ − a ≤ X ≤ μ + a) = 1 − 2 · P(X ≤ μ − a)" : "P(X ≥ μ + a) = P(X ≤ μ − a)",
    [wl("Spiegelung", varMid ? "Die Mitte ist die ganze Fläche ohne die beiden gleich großen Ränder." : "Spiegelt man die Kurve an der Geraden x = μ, geht der rechte Rand in den linken Rand über.", varMid ? "P(\\mu-a\\le X\\le\\mu+a)=1-2\\cdot P(X\\le\\mu-a)" : "P(X\\ge\\mu+a)=P(X\\le\\mu-a)")]);
  void upper;
  return { intro: [text(intro2)], steps: [s1, sS2, sS3, sS4], context: `ereignis 3 ${c.id}` };
}
export const ereignisFlaecheBlock: BlockDef = blk("normv-ereignis-flaeche", (level, rng) => (level === 1 ? efStufe1(rng) : level === 2 ? efStufe2(rng) : efStufe3(rng)));
