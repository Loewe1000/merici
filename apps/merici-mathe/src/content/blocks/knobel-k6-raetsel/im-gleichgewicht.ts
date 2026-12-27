// knobel-datensatz-vorgaben: Im Gleichgewicht. Steine auf einer Wippe: Drehpunkt = Mittelwert, höchster Turm = Modalwert, Reihe = Spannweite.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { hoechste, spannweite, tuerme, uebergewicht, verschobenZahl, type WippeBrett, type WippeStand } from "@schule/luecken/src/content/knobel/art-wippe";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** „123378>1“: Plätze der Steine, dann der gesuchte Turm, in Stufe 2 auch die Spannweite; in Stufe 3 folgt alles aus den Steinen */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => { const [steine, turm, spanne] = e.split(/[>,]/); return { steine: [...steine].map(Number), turm: Number(turm ?? 0), spanne: Number(spanne ?? 0) }; });
const TURM = liste(`123378>1 111447>4 124566>2 113568>3 112347>2 123558>1 112356>2 233358>5 122346>1 347778>8 126678>7 124557>3 235677>2 235578>3 333456>5 145578>8 356778>8 223458>5
  124458>6 122478>1 234456>6 245667>7 234588>3 134448>3 334578>7 134688>6 245568>8 456678>5 134457>1 145668>7 223467>7 155568>8 255888>5 125556>6 345567>7 124788>6
  255567>7 122256>1 115557>1 125688>7`);
const SPANNE = liste(`1124578>5,6 1145557>1,7 1234468>2,6 2223568>5,4 1233388>2,6 1445678>7,6 2457888>5,4 1256678>7,6 1122267>1,7 1346678>4,5 1122258>5,4 1333567>5,5 1123777>1,7
  1246778>6,6 2444678>7,7 1477788>4,4 1446668>4,5 2223478>3,7 1133355>1,6 1236788>2,6 1355678>7,6 1223578>3,6 1226888>2,6 1334888>3,5 1245788>4,6 2233378>2,7
  1224568>5,5 1133346>1,7 2346668>4,5 2446667>4,3 1335556>3,6 2226788>8,7 4566678>7,3 3455567>6,3 1233568>2,6 2377788>8,7 1233345>4,3 1113778>7,6 1123678>7,6
  1345778>3,5`);
const UM_EINS = liste(`112356 1124445 234456 134556 135777 145677 124557 366777 122256 2233344 234555 123345 126777 124467 1333477 445557 125556 1244467 345567 3455666 456777 234447
  1112457 1112367 255567 245667 1355777 113337 236667 1335556 1245556 1333567 111456 2246777 345666 333456 2333467`);

const P = 8;
/** alle Lagen von n Steinen, der Größe nach */
const lagen = (n: number, ab = 1): number[][] => (n === 0 ? [[]] : Array.from({ length: P - ab + 1 }, (_, i) => ab + i).flatMap((p) => lagen(n - 1, p).map((r) => [p, ...r])));
/** welche Steine weg müssen und welche dazukommen, der Größe nach gepaart */
function zuege(alt: readonly number[], neu: readonly number[]): [number, number][] {
  const a = tuerme(alt, P), b = tuerme(neu, P), mehr = (x: number[], y: number[]) => x.flatMap((n, p) => Array.from({ length: Math.max(0, n - y[p]) }, () => p)), weg = mehr(a, b), dazu = mehr(b, a);
  return weg.map((p, i) => [p, dazu[i]]);
}
const stand = (lage: readonly number[]): WippeStand => ({ art: "wippe", lage: [...lage] });

function erzeuge(level: Level, rng: Rng): Draft {
  const e = pick(rng, level === 1 ? TURM : level === 2 ? SPANNE : UM_EINS), { steine } = e, n = steine.length, eins = level === 3 ? 1 : 0;
  const mittel = steine.reduce((a, b) => a + b, 0) / n + eins, turm = eins ? hoechste(steine, P)[0] + 1 : e.turm, spanne = eins ? spannweite(steine) + 1 : e.spanne;
  const brett: WippeBrett = { art: "wippe", plaetze: P, steine, mittel, pfeil: turm, ...(level > 1 ? { spanne: true } : {}) };
  const geht = lagen(n).filter((l) => { const h = hoechste(l, P); return uebergewicht(brett, l) === 0 && h.length === 1 && h[0] === turm && (level === 1 || spannweite(l) === spanne); });
  const zahl = level < 3 ? 2 : Math.min(...geht.map((l) => verschobenZahl(brett, l))), loesungen = geht.filter((l) => verschobenZahl(brett, l) === zahl), muster = loesungen[0], mehrere = loesungen.length > 1;
  const weit = (z: [number, number]) => Math.abs(z[1] - z[0]), wichtig = (l: readonly number[]) => { const z = zuege(steine, l); return z.find((x) => x[1] === turm) && level < 3 ? z.find((x) => x[1] === turm)! : [...z].sort((a, b) => weit(b) - weit(a))[0]; };
  const verrat = (l: readonly number[]): string => { const [von, auf] = wichtig(l); return `Bei ${mehrere ? "einer" : "der"} ${level === 3 ? "besten " : ""}Lösung wandert ein Stein von der ${von} auf die ${auf}.`; };
  const zug = zuege(steine, muster), satz = ([von, auf]: [number, number]) => `Ein Stein rückt von der ${von} auf die ${auf}, also ${weit([von, auf]) === 1 ? "einen Platz" : `${weit([von, auf])} Plätze`} nach ${auf > von ? "rechts" : "links"}.`, auf = tuerme(steine, P)[turm];
  return knobelAufgabe({
    brett, loesung: stand(muster), formeln: true, ablauf: { dauer: 2.5 },
    frage: level === 1 ? `Verschiebe genau zwei Steine. Die Wippe soll wieder im Gleichgewicht sein, und der höchste Turm soll auf der ${turm} stehen.`
      : level === 2 ? `Verschiebe genau zwei Steine. Die Wippe soll im Gleichgewicht sein, der höchste Turm auf der ${turm} stehen und die Spannweite ${spanne} sein.`
        : "Mittelwert, Modalwert und Spannweite sollen alle drei um genau 1 größer werden. Verschiebe dafür möglichst wenige Steine.",
    regeln: [
      ...(level < 3 ? [{ r: "wippe.verschoben", zahl: 2 }] : []), { r: "wippe.gerade" }, { r: "wippe.turm", ziel: turm }, ...(level > 1 ? [{ r: "wippe.spannweite", ziel: spanne }] : []),
      ...(level === 3 ? [{ r: "bestes", wert: { m: "wippe.verschoben" }, richtung: "klein", ziel: zahl, name: "Die Zahl der Steine", satz: "Alles stimmt, du hast {ist} Steine verschoben. Es geht mit weniger." }] : []),
    ],
    anzeige: [{ name: "Verschoben", wert: { m: "wippe.verschoben" }, ...(level < 3 ? { ziel: 2 } : { bisher: "klein" as const }) }],
    regelzeile: level === 1 ? "Der Drehpunkt ist der Mittelwert, der höchste Turm zeigt den Modalwert." : level === 2 ? "Drehpunkt: Mittelwert. Höchster Turm: Modalwert. Vom ersten bis zum letzten Stein: Spannweite." : "Drehpunkt: neuer Mittelwert. Pfeil: neuer Modalwert. Vom ersten bis zum letzten Stein: Spannweite.",
    tipps: [
      ...(level === 1 ? ["Schieb einen Stein um 2 Plätze. Was muss ein anderer tun, damit die Wippe wieder gerade steht?", `Sorge zuerst für den Turm auf der ${turm}. Gleiche dann mit dem zweiten Stein aus.`] as const
        : level === 2 ? [`Welche Steine am Rand müssen weg oder dazukommen, damit die Spannweite ${spanne} wird?`, "Ein Zug soll möglichst zwei Dinge zugleich erledigen."] as const
          : ["Der Mittelwert steigt um 1. Um wie viele Plätze müssen die Steine zusammen nach rechts?", "Wie weit müssen der erste und der letzte Stein auseinander? Entscheide zuerst, welcher von beiden sich bewegt."] as const),
      verrat(muster),
    ],
    ...(mehrere ? { tippJeLoesung: loesungen.map((l) => ({ loesung: stand(l), tipp: verrat(l) })) } : {}),
    weg: [
      level < 3 ? { titel: "Der Turm", text: `Auf der ${turm} ${auf === 0 ? "liegt noch kein Stein" : auf === 1 ? "liegt ein Stein" : `liegen ${auf} Steine`}. Am Ende sollen es dort mehr sein als überall sonst.` }
        : { titel: "Zusammen", text: `Es sind ${n} Steine. Steigt der Mittelwert um 1, müssen sie zusammen ${n} Plätze nach rechts.` },
      level === 1 ? { titel: "Ausgleich", text: "Rückt ein Stein nach rechts, muss der andere genauso weit nach links." }
        : { titel: "Die Spannweite", text: `Am Anfang ist sie ${spannweite(steine)}, gesucht ist ${spanne}. In dieser Lösung reicht die Reihe von ${Math.min(...muster)} bis ${Math.max(...muster)}.` },
      { titel: mehrere ? "Eine Lösung" : "Die Lösung", text: zug.map(satz).join(" ") },
    ],
    ueberraschung: level === 3 ? "Alle Steine um 1 zu verschieben hätte nicht gereicht. Die Spannweite wäre gleich geblieben." : "Am Mittelwert merkt niemand, dass du etwas verschoben hast.",
  });
}

export const imGleichgewicht = raetselBlock("knobel-datensatz-vorgaben", erzeuge);
