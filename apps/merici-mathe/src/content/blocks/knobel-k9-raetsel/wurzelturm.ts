// knobel-wurzel-quadratzahl: Alle Wurzeln weg. Karten in geschachtelte Wurzeln legen, bis alles zu einer ganzen Zahl zusammenfällt.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { falle, turmText, type WurzelturmBrett } from "@schule/luecken/src/content/knobel/art-wurzelturm";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";

/** nur die Karten; Lösungen, Tipps und Weg rechnet der Generator aus */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => e.split(".").map(Number));
/** Karten 2 bis 49, 2 bis 4 Lösungen */
const EIN_TURM = liste(`4.18.20.25.42.49 9.12.16.21.29.45 4.6.9.13.22.49 4.19.30.34.36.43 4.6.9.16.22.33 4.16.19.20.25.31 2.5.9.12.16.45 9.29.36.42.45.49 5.11.16.21.25.44 10.16.19.32.36.45 5.9.12.21.36.49
  2.4.18.25.29.47 2.9.25.31.42.44 4.7.13.20.25.33 4.6.13.25.31.33 2.4.9.30.34.47 2.9.18.29.46.49 4.22.25.31.44.46 2.9.36.42.43.49 4.16.20.25.33.46 5.6.9.33.46.49 10.19.29.36.42.49
  3.10.19.25.31.36 10.25.30.31.36.43 2.16.18.42.45.49 5.10.16.21.32.36 5.10.12.16.36.45 2.18.30.36.43.49 12.16.18.29.45.49 2.6.9.30.36.43 2.4.22.26.44.49 2.4.11.21.25.46 4.12.14.21.25.45
  2.4.6.25.45.46 9.13.21.25.44.46 9.22.42.43.45.49 4.9.18.37.46.49 3.12.16.21.31.36 6.9.11.19.33.49 2.4.16.25.34.43 2.4.9.20.25.46 2.4.19.33.36.43 2.4.6.9.22.35 2.6.9.33.36.46 9.12.16.22.28.45
  5.6.9.12.28.49 2.9.31.33.46.49 5.9.12.33.42.49 3.9.33.36.37.46 10.12.16.29.42.49 2.4.12.16.23.44 12.16.30.32.36.43 3.9.19.30.36.46 6.9.19.30.31.36 2.3.9.22.46.49 4.6.8.9.22.34
  4.16.19.31.32.45 6.9.20.21.31.49 2.4.11.22.39.49 4.11.12.15.21.25 4.7.16.22.25.31 2.4.25.29.31.46 4.16.20.21.31.34 9.12.17.18.45.49 18.30.36.42.44.49 9.13.29.41.45.49 4.11.14.16.21.32
  4.9.29.42.43.49 6.9.25.29.31.43 5.9.10.16.46.49 2.4.34.43.45.49 3.25.30.33.36.43 4.9.12.32.33.47 4.20.25.33.36.43 4.25.29.30.42.47 4.10.19.20.22.36 9.33.34.42.45.49 2.9.13.22.45.49
  2.4.39.42.46.49 4.11.19.21.25.34 4.7.9.14.18.45 4.18.20.22.29.49 4.10.12.25.34.45 9.10.19.36.43.45 2.4.10.12.16.32 2.4.14.32.45.49 6.9.11.25.29.45 9.19.20.30.33.49 4.20.22.25.34.42
  4.18.23.25.40.44`);
/** Karten 2 bis 81, 1 bis 3 Turmpaare mit gleichem Ergebnis */
const ZWEI_TUERME = liste(`27.36.40.43.49.74.75.81 2.4.5.9.13.45.47.50 4.9.40.41.61.64.73.79 2.5.9.13.30.36.43.45 2.3.6.9.33.39.42.49 11.16.20.25.45.72.74.76 7.10.12.16.19.32.72.81 4.20.23.25.36.40.44.76
  2.4.5.6.16.18.42.47 4.11.12.14.17.20.60.64 4.19.34.36.58.67.73.75 4.17.19.34.56.62.64.70 2.4.6.16.40.45.74.79 4.14.16.19.21.32.45.61 2.10.29.40.49.74.75.81 9.12.13.18.29.32.40.81
  7.8.12.16.64.73.77.79 2.10.29.36.42.49.58.60 2.3.9.19.33.36.43.77 16.17.28.49.55.57.64.73 6.9.17.22.41.44.46.64 8.10.19.25.31.36.58.78 11.16.21.25.29.32.41.45 6.8.9.17.20.25.59.61
  9.12.16.21.31.32.44.49 8.25.41.42.44.45.49.57 10.17.19.20.25.31.39.64 2.3.10.25.29.44.49.74 11.20.25.31.36.58.73.77 18.20.40.41.42.49.64.74 2.3.4.7.29.49.57.79 2.4.7.11.14.49.72.74
  2.3.4.7.16.20.27.81 18.40.41.42.51.64.72.81 5.9.16.28.33.54.61.78 2.4.5.7.9.42.46.49 4.5.9.12.19.36.47.49 2.4.6.7.9.14.67.78 2.3.4.7.22.30.32.36 2.4.7.8.9.14.29.61 4.7.9.17.22.61.65.73
  7.8.9.12.40.61.73.81 2.4.18.23.25.26.44.71 9.10.12.13.16.32.36.65 2.3.4.6.7.13.36.42 4.5.6.7.11.12.25.71 4.7.13.25.36.38.46.75 7.11.16.21.25.27.76.78 2.4.9.14.21.42.49.64
  2.4.11.14.16.21.50.81 2.4.8.11.14.18.49.76 8.9.12.13.32.47.56.64 2.4.9.14.36.43.77.79 4.10.11.16.23.25.31.60 2.3.4.7.12.25.31.79 2.4.6.7.12.13.25.44 4.7.11.15.18.49.74.79
  4.8.11.23.25.59.64.77 2.3.29.36.43.49.63.64 2.4.7.12.14.41.77.81 2.4.5.7.11.22.25.58 2.4.5.7.8.34.47.64 4.16.20.22.25.65.74.81 2.3.4.7.19.20.30.36 2.4.5.6.7.16.68.79 9.11.16.18.25.44.73.81
  2.3.9.33.42.43.49.80 7.16.19.27.29.36.75.81 5.7.9.13.16.36.43.74 2.4.7.9.14.68.70.78 2.4.5.14.16.45.60.68 2.3.4.6.7.14.36.45 2.4.6.7.9.29.30.46 2.4.6.10.12.14.25.31 4.7.9.16.31.33.58.81
  7.9.12.25.32.44.76.81 2.5.7.10.16.36.45.46 2.4.5.7.9.13.49.80 2.3.6.36.42.49.57.63 2.4.7.16.21.31.34.49 3.4.20.25.30.36.46.56 4.11.18.20.21.23.25.27 4.9.16.22.25.44.65.78 4.7.8.9.27.43.62.78
  2.4.11.14.20.25.44.48 3.10.13.23.27.36.58.81 2.4.5.7.11.25.32.77 2.5.6.9.13.25.49.80 2.4.5.8.14.16.57.60 2.3.4.6.7.25.36.57`);
/** Karten 2 bis 60, 4 oder 5 verschiedene ganze Ergebnisse, das größte geht auf 1 oder 2 Arten */
const GROESSTER = liste(`2.4.6.14.16.25.49.53 4.5.8.12.16.25.27.37 4.6.8.16.25.32.50.53 6.9.10.12.32.36.50.58 4.6.9.10.16.49.50.60 3.4.5.8.28.32.49.50 3.5.9.13.16.32.36.49 4.7.8.9.32.41.42.49 7.9.10.16.36.37.41.49
  4.6.8.16.24.32.49.52 4.8.28.32.49.50.54.56 4.5.7.16.21.27.43.45 2.4.6.11.16.32.49.50 3.5.9.13.16.25.27.49 4.6.25.26.41.45.49.50 4.5.7.15.16.25.36.45 4.8.10.16.18.25.49.54
  2.8.16.18.25.40.50.54 4.8.17.25.32.45.47.49 2.9.16.24.36.49.50.58 6.17.20.25.26.36.50.54 7.9.12.25.27.28.36.43 7.18.20.25.26.36.39.54 6.8.9.18.30.36.54.58 6.9.19.20.25.36.45.48
  6.19.20.25.26.36.45.54 2.8.9.24.32.36.50.52 3.6.7.9.27.33.36.54 3.6.7.9.27.28.36.40 4.5.8.12.21.45.49.51 4.6.9.16.25.33.39.50 2.6.10.14.16.24.25.36 2.7.9.18.27.43.49.55 4.9.16.22.25.36.45.48
  6.9.13.16.20.25.36.53 2.4.14.16.25.27.49.57 2.3.4.7.27.28.41.47 2.9.16.18.20.27.49.50 3.4.5.11.16.25.28.48 2.4.8.18.22.32.50.60 4.9.10.13.15.16.36.49 4.8.18.23.27.32.50.54
  3.4.9.16.27.48.50.58 2.8.10.18.25.28.49.50 5.10.15.20.25.28.39.45 4.8.9.32.44.49.50.54 3.4.7.9.16.27.48.55 4.5.11.16.17.25.36.44 2.7.9.27.28.38.48.49 6.16.24.25.26.46.49.54
  4.5.8.12.16.21.27.36 2.4.8.16.27.32.36.60 4.5.8.18.32.49.54.60 4.8.12.20.25.32.39.54 5.11.16.17.25.45.49.51 2.4.10.16.18.36.39.49 3.5.9.12.16.27.41.48 4.6.8.16.25.36.48.49
  2.9.16.18.22.25.49.54 2.4.6.17.32.34.50.54 3.4.5.8.18.19.20.58 6.7.9.16.25.34.39.49 3.8.9.12.16.18.32.58 4.16.17.22.24.25.36.49 4.5.8.12.22.25.48.49 2.4.18.28.32.34.50.54 2.4.7.8.9.32.50.54
  4.6.16.25.36.50.52.60 4.7.9.16.27.37.45.58 4.5.8.12.25.27.36.55 4.5.8.9.32.36.48.52 4.5.12.16.25.29.32.54 4.8.20.25.31.32.49.54 4.8.9.32.33.35.50.54 2.9.15.16.25.45.49.50
  2.4.24.26.28.32.50.54 4.8.9.25.32.48.52.59 4.5.9.16.25.48.49.56 4.5.6.12.16.25.36.57 8.18.24.32.36.50.52.57 2.7.9.12.15.27.48.49 6.7.16.25.26.28.36.37 4.6.26.36.47.49.50.54
  2.13.16.36.45.49.50.52 6.10.16.17.25.26.36.59 4.7.9.16.24.36.40.49 2.6.18.30.36.46.54.60 4.7.9.25.27.32.36.55 3.9.10.12.16.19.36.49 4.8.20.25.32.48.54.56`);

type Turm = { zahlen: number[]; wert: number };
/** alle Türme, die ganz zusammenfallen: von innen aufgebaut, Sackgassen fallen sofort weg */
function tuerme(karten: readonly number[], zeichen: readonly string[]): Turm[] {
  const out: Turm[] = [];
  const weiter = (platz: number, innen: number | null, zahlen: number[]) => {
    if (platz < 0) { out.push({ zahlen, wert: innen! }); return; }
    for (const k of karten) {
      if (zahlen.includes(k)) continue;
      const unter = innen === null ? k : zeichen[platz] === "+" ? k + innen : k * innen, w = Math.round(Math.sqrt(unter));
      if (w * w === unter) weiter(platz - 1, w, [k, ...zahlen]);
    }
  };
  weiter(zeichen.length, null, []);
  return out;
}
const istQuadrat = (n: number) => Number.isInteger(Math.sqrt(n));
const undListe = (z: readonly number[]) => (z.length < 2 ? z.join("") : `${z.slice(0, -1).join(", ")} und ${z.at(-1)}`);
/** „√(42 + 7) = √49 = 7“ von innen nach außen */
const zusammenfall = (zeichen: readonly string[], zahlen: readonly number[]) => falle(zeichen, zahlen).map((w) => (w.innen === null ? `√${w.unter} = ${w.wert}` : `√(${w.karte} ${zeichen[w.platz]} ${w.innen}) = √${w.unter} = ${w.wert}`));
const stand = (karten: readonly number[], zahlen: readonly number[]) => ({ art: "wurzelturm" as const, plaetze: zahlen.map((z) => karten.indexOf(z)) });
const GANZ = { r: "wurzelturm.ganz" };

function einTurm(karten: number[], rng: Rng): Draft {
  const zeichen: WurzelturmBrett["zeichen"] = ["+", "+", "+"], alle = tuerme(karten, zeichen), eigen = pick(rng, alle), n = zeichen.length;
  const { tipp, mehr } = tippDrei(alle, eigen, (l) => stand(karten, l.zahlen), (l) => `Ganz innen steht die ${l.zahlen[n]}, links daneben die ${l.zahlen[n - 1]}.`, (l) => `Bei einer Lösung steht ganz innen die ${l.zahlen[n]}, links daneben die ${l.zahlen[n - 1]}.`);
  return knobelAufgabe({
    frage: "Lege vier der sechs Karten so, dass am Ende eine ganze Zahl herauskommt.",
    brett: { art: "wurzelturm", karten, zeichen, tuerme: 1, laufend: true }, regeln: [GANZ], loesung: stand(karten, eigen.zahlen), formeln: true, ablauf: { dauer: 2.8 },
    tipps: ["Welche Wurzel musst du zuerst ausrechnen? Welche Karten kommen dort infrage?", "Ganz innen muss eine Quadratzahl stehen. Such dann eine Karte, die mit dem Ergebnis zusammen wieder eine Quadratzahl ergibt.", tipp], ...mehr,
    weg: [
      { titel: "Innen anfangen", text: `Die innerste Wurzel wird zuerst ausgerechnet. Dort passt nur eine Quadratzahl. Hier sind das ${undListe(karten.filter(istQuadrat))}.` },
      { titel: "Karte für Karte", text: "Danach muss jede Karte zusammen mit der Wurzel rechts von ihr wieder eine Quadratzahl ergeben. Passt keine, geh einen Schritt zurück." },
      { titel: "Der Turm fällt", text: "So fällt der Turm zusammen", rechnung: zusammenfall(zeichen, eigen.zahlen) },
    ],
    ueberraschung: "√(6 + √(6 + √(6 + …))) hört nie auf und ergibt doch genau 3.",
  });
}

function zweiTuerme(karten: number[], rng: Rng): Draft {
  const zeichen: WurzelturmBrett["zeichen"] = ["+", "+"], einzeln = tuerme(karten, zeichen);
  const paare = einzeln.flatMap((a, i) => einzeln.slice(i + 1).flatMap((b) => (a.wert === b.wert && !a.zahlen.some((z) => b.zahlen.includes(z)) ? [[a, b]] : []))), eigen = pick(rng, paare);
  const nr = (p: Turm[]) => stand(karten, p.flatMap((l) => l.zahlen)), satz = (p: Turm[]) => `ergeben beide Türme ${p[0].wert}.`;
  const { tipp, mehr } = tippDrei(paare.flatMap(([a, b]) => [[a, b], [b, a]]), eigen, nr, ([a]) => `Beide Türme ergeben ${a.wert}.`, (p) => `Bei einer Lösung ${satz(p)}`);
  const gross = Math.max(...einzeln.flatMap((l) => l.zahlen).filter((z) => !istQuadrat(z))), zeile = (l: Turm) => `${turmText(zeichen, l.zahlen)} = ${l.wert}`;
  return knobelAufgabe({
    frage: "Lege sechs der acht Karten so, dass beide Türme dieselbe ganze Zahl ergeben.",
    brett: { art: "wurzelturm", karten, zeichen, tuerme: 2 }, regeln: [GANZ, { r: "wurzelturm.gleich" }], loesung: nr(eigen), formeln: true, ablauf: { dauer: 2.4 },
    tipps: [`Fang bei den großen Karten an. Was muss zu ${gross} dazukommen, damit eine Quadratzahl entsteht?`, "Mal angenommen, ein Turm ergibt 5. Dann steht unter seiner äußersten Wurzel zusammen 25. Geh so von außen nach innen.", tipp], ...mehr,
    weg: [
      { titel: "Innen anfangen", text: `Ganz innen passen nur Quadratzahlen. Hier sind das ${undListe(karten.filter(istQuadrat))}.` },
      { titel: "Alle ganzen Türme", text: "Von dort gibt es nur wenige Türme, die ganz zusammenfallen", rechnung: [...einzeln].sort((a, b) => a.wert - b.wert).map(zeile) },
      { titel: "Zwei gleiche", text: "Gesucht sind zwei mit gleichem Ergebnis und ohne gemeinsame Karte", rechnung: eigen.map(zeile) },
    ],
    ueberraschung: "Bleibt innen eine Wurzel stehen, hilft außen keine Karte mehr. Dann kommt nie eine ganze Zahl heraus.",
  });
}

function groesster(karten: number[], rng: Rng): Draft {
  const zeichen: WurzelturmBrett["zeichen"] = ["·", "+", "·"], ganze = tuerme(karten, zeichen), beste = Math.max(...ganze.map((l) => l.wert)), alle = ganze.filter((l) => l.wert === beste), eigen = pick(rng, alle);
  const { tipp, mehr } = tippDrei(alle, eigen, (l) => stand(karten, l.zahlen), (l) => `Ganz außen, also links, steht die ${l.zahlen[0]}.`, (l) => `Bei einer Lösung steht ganz außen, also links, die ${l.zahlen[0]}.`);
  const aussen = eigen.zahlen[0], dazu = (beste * beste) / aussen, werte = [...new Set(ganze.map((l) => l.wert))].sort((a, b) => a - b);
  const [gross, quadrat, klein] = [[45, 9, 5], [27, 9, 3], [20, 4, 5], [28, 4, 7]].find(([a, , c]) => !(karten.includes(a) && karten.includes(c)))!;
  return knobelAufgabe({
    frage: "Lege vier der acht Karten so, dass eine ganze Zahl herauskommt, und zwar eine möglichst große.",
    brett: { art: "wurzelturm", karten, zeichen, tuerme: 1 }, loesung: stand(karten, eigen.zahlen), formeln: true, ablauf: { dauer: 2.8 },
    regeln: [GANZ, { r: "bestes", wert: { m: "wurzelturm.wert" }, ziel: beste, satz: "Dein Turm ergibt {ist}. Es geht noch größer.", weiter: true }],
    anzeige: [{ name: "Dein Turm", wert: { m: "wurzelturm.wert" }, bisher: "gross", erst: "geprueft" }],
    tipps: ["Welche Karte soll ganz außen stehen? Womit multipliziert wird sie zu einer Quadratzahl?", `Zerlege die großen Karten. ${gross} ist ${quadrat} · ${klein}, darum ist ${klein} · ${gross} eine Quadratzahl.`, tipp], ...mehr,
    weg: [
      { titel: "Außen anfangen", text: `Ganz außen lohnt sich eine große Karte. Zu jeder gibt es nur wenige Zahlen, die daraus eine Quadratzahl machen. Bei der ${aussen} ist es hier die ${dazu}`, rechnung: [`${aussen} · ${dazu} = ${aussen * dazu}`] },
      { titel: "Rückwärts", text: `Diese ${dazu} muss von innen kommen. So geht es Karte für Karte rückwärts, bis ganz innen eine Quadratzahl steht.` },
      { titel: "Der Turm fällt", text: "So fällt der Turm zusammen", rechnung: zusammenfall(zeichen, eigen.zahlen) },
      { titel: "Größer geht nicht", text: `Mit diesen Karten sind nur die Ergebnisse ${undListe(werte)} möglich.` },
    ],
    ueberraschung: "√(5 · √(5 · √(5 · …))) hört nie auf und ergibt doch genau 5.",
  });
}

export const wurzelturm = raetselBlock("knobel-wurzel-quadratzahl", (level: Level, rng: Rng) => (level === 1 ? einTurm(pick(rng, EIN_TURM), rng) : level === 2 ? zweiTuerme(pick(rng, ZWEI_TUERME), rng) : groesster(pick(rng, GROESSTER), rng)));
