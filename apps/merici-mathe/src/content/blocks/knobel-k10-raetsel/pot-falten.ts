// knobel-pot-falten: Die Filzdecke. Beim Falten geht nichts verloren: jede Faltung schiebt eine 2 oder eine 3 von der Länge oder Breite in die Dicke.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { amZiel, buchstabe, gefaltet, masseText, type Masse, seite, teiler, type Zug } from "@schule/luecken/src/content/knobel/art-falten";
import type { Level, Rng } from "../../types";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";

const masse = (t: string) => t.split(".").map(Number) as Masse;
/** Länge.Breite.Dicke; genau eine Lösung mit 3 bis 5 Faltungen beider Sorten, immer die längste Seite zu halbieren führt nie zum Würfel */
const WUERFEL = `486.108.3 240.180.5 162.36.1 96.72.2 324.18.1 72.24.1 432.36.3 324.162.3 216.72.3 144.12.1 144.108.3 216.108.2 324.72.2 108.54.1 360.120.5 288.24.2 144.48.2 48.36.1 288.48.1
  192.72.1 576.24.1 144.96.1 486.324.1 216.216.1 324.144.1 384.288.1 432.108.1 576.192.1 288.192.2 384.144.2 432.432.2 576.96.2 432.288.3 576.216.3 192.144.4
  288.96.4 432.216.4 576.48.4 576.384.4 540.270.5 288.216.6 432.144.6`.split(/\s+/);
/** Decke>Kiste; eine oder zwei Lösungen mit 2 bis 5 Faltungen */
const KISTE = `576.48.1>12.32.72 256.81.1>9.32.72 96.24.3>8.12.72 192.96.3>24.32.72 384.9.1>9.16.24 144.64.3>8.48.72 288.8.2>8.12.48 108.54.1>9.24.27 432.64.1>8.48.72 324.64.1>16.27.48
  432.27.1>18.24.27 288.36.3>18.24.72 192.81.1>9.36.48 324.24.2>12.27.48 216.18.1>9.12.36 256.72.1>12.32.48 192.81.2>16.27.72 432.32.1>16.24.36 486.36.1>9.27.72
  96.48.3>8.24.72 128.72.3>12.32.72 192.27.2>9.24.48 162.64.1>9.32.36 384.96.1>16.32.72 324.48.1>8.27.72 192.108.1>16.18.72 162.96.1>9.24.72 162.144.1>12.27.72
  108.96.2>8.36.72 288.64.1>16.24.48 108.108.2>9.48.54 48.24.3>8.12.36 576.24.2>16.24.72 256.54.1>9.24.64 96.81.3>12.27.72 288.54.2>9.48.72 192.27.1>8.9.72 96.81.2>8.27.72
  256.81.2>27.32.48 81.36.3>9.18.54 162.128.1>16.27.48 288.128.3>32.48.72 256.162.2>32.48.54 128.96.3>16.32.72 576.36.1>12.32.54 162.16.1>8.12.27 128.54.3>9.32.72
  162.54.2>18.27.36 324.32.1>8.24.54 256.162.1>24.27.64 192.96.1>16.32.36 96.54.1>8.12.54 256.144.1>12.48.64 432.16.1>8.18.48 384.18.2>9.32.48 288.48.3>16.36.72
  216.64.1>9.32.48 72.64.2>12.16.48 54.48.1>8.12.27 144.96.3>16.36.72 108.36.3>9.18.72 324.256.1>32.48.54 576.24.1>18.24.32 288.27.3>16.27.54 72.36.3>8.18.54
  486.16.1>16.18.27 486.192.1>36.48.54 72.64.3>16.24.36 162.128.2>18.36.64 192.36.1>9.24.32 216.24.1>8.18.36 216.32.1>12.18.32 576.54.3>24.54.72 384.32.3>8.64.72
  108.32.3>9.16.72 72.24.2>8.9.48 96.36.1>9.16.24 384.18.3>16.18.72 486.24.2>12.36.54 81.48.1>9.12.36`.split(/\s+/);
/** vier Decken, ! = nur aus dieser wird ein Würfel, v = nur ihr Rauminhalt passt */
const VIER = `216.216.3/432.54.2v/576.24.1!/144.48.1 144.72.1/128.18.6v/486.324.1!/144.48.1 54.16.2v/486.216.3/243.144.1/216.216.1! 486.162.2!/288.216.3/324.54.2/81.18.4v
  243.72.2/486.243.1/288.192.2!/375.72.1v 144.48.2!/324.24.6v/144.96.2/486.18.1 324.144.1!/216.24.1/90.50.6v/432.324.1 360.60.5/288.216.6!/576.384.1/500.27.2v
  216.216.2/144.128.1/384.144.2!/162.96.3v 270.120.5/324.12.1/288.96.4!/243.48.4v 375.18.4v/324.144.2/432.144.1/432.288.3! 144.24.2/432.54.2v/576.216.3!/216.18.1
  432.144.3/384.288.1!/72.64.3v/48.36.3 300.90.1v/48.48.1/576.108.3/288.24.2! 324.162.3!/450.60.1v/96.48.2/288.288.2 288.108.1/144.108.3!/324.216.1/540.50.1v
  216.16.4v/288.72.3/324.72.2!/432.81.1 576.24.2/54.32.1v/576.96.2!/384.192.1 162.12.3v/144.24.2/162.24.1/48.36.1! 72.36.1/288.96.6/360.120.5!/225.24.5v
  432.324.1/324.288.1/125.108.2v/432.36.3! 486.216.3/125.64.1v/240.180.5!/486.162.3 96.36.4v/216.144.2/216.108.2!/243.162.1 125.108.2v/48.24.1/486.324.3/576.192.1!
  216.72.2/144.96.1!/486.48.2v/576.64.2 243.24.1v/384.144.4/288.96.2/576.48.4! 256.27.2v/192.144.4!/324.48.2/162.36.3 108.72.1/160.25.2v/243.81.1!/486.162.3
  576.96.1/216.24.1/486.108.3!/108.64.2v 324.24.6v/72.24.1!/108.108.1/486.81.2`.split(/\s+/);

/** alle Faltungen ohne Reihenfolge: Länge halb, Länge drittel, Breite halb, Breite drittel */
type Anzahl = [number, number, number, number];
const zugfolge = (n: Anzahl): string => n.map((k, i) => ("lLbB"[i] as Zug).repeat(k)).join("");
function wege(decke: Masse, kiste?: Masse): Anzahl[] {
  const out: Anzahl[] = [], geht = (n: number, z: number, d: number) => n % (2 ** z * 3 ** d) === 0;
  for (let a = 0; geht(decke[0], a, 0); a++) for (let b = 0; geht(decke[0], a, b); b++) for (let c = 0; geht(decke[1], c, 0); c++) for (let d = 0; geht(decke[1], c, d); d++) if (a + b + c + d && amZiel(gefaltet(decke, zugfolge([a, b, c, d]))!, kiste)) out.push([a, b, c, d]);
  return out;
}
const hoch = (n: number) => (n > 1 ? [...String(n)].map((z) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(z)]).join("") : "");
function primzahlen(n: number): Map<number, number> { const m = new Map<number, number>(); for (let p = 2; n > 1; p++) while (n % p === 0) { m.set(p, (m.get(p) ?? 0) + 1); n /= p; } return m; }
/** „2² · 3³“ */
const zerlegt = (n: number): string => [...primzahlen(n)].map(([p, k]) => `${p}${hoch(k)}`).join(" · ") || "1";
const zeile = (n: number) => { const z = zerlegt(n); return z === String(n) ? z : `${n} = ${z}`; };
const satz = (n: Anzahl) => { const t = n.flatMap((k, i) => (k ? [`${k}-mal die ${seite("lLbB"[i]) ? "Breite" : "Länge"} ${teiler("lLbB"[i]) === 2 ? "halbieren" : "dritteln"}`] : [])); return t.length > 1 ? `${t.slice(0, -1).join(", ")} und ${t.at(-1)}` : t[0]; };
/** Maße, die nicht umbrechen */
const fest = (m: Masse) => masseText(m).replace(/ /g, "\u00a0");
const einmal = <T>(l: readonly T[]) => [...new Set(l)];

function erzeuge(level: Level, rng: Rng): Draft {
  const basis = { regeln: [{ r: "falten.form" }], formeln: true, ablauf: { dauer: 2.6 } };
  if (level === 3) {
    const vier = shuffle(rng, pick(rng, VIER).split("/")), decken = vier.map((t) => masse(t.replace(/[!v]/, ""))), i = vier.findIndex((t) => t.endsWith("!")), v = vier.findIndex((t) => t.endsWith("v")), n = wege(decken[i])[0], ziel = gefaltet(decken[i], zugfolge(n))!;
    const inhalt = (d: Masse) => d[0] * d[1] * d[2], kante = Math.round(Math.cbrt(inhalt(decken[v]))), geht = (g: number) => { while (g % kante === 0 && g > kante) { const q = g / kante; if (q % 2 === 0) g /= 2; else if (q % 3 === 0) g /= 3; else return false; } return g === kante; };
    // Tipp 3 nennt die richtige Decke und eine, die schon am Rauminhalt scheitert
    const falsch = [0, 1, 2, 3].filter((k) => k !== i && k !== v), paar = [i, pick(rng, falsch)].sort((x, y) => x - y).map(buchstabe), schuld = geht(decken[v][0]) ? 1 : 0;
    return knobelAufgabe({
      ...basis, frage: "Nur eine dieser vier Decken lässt sich genau zu einem Würfel falten. Suche sie und falte sie.", regelzeile: "Länge und Breite kannst du halbieren und dritteln. Es bleiben ganze Zentimeter.",
      brett: { art: "falten", decken }, loesung: { art: "falten", wahl: i, zuege: decken.map((_, k) => (k === i ? zugfolge(n) : "")) },
      tipps: ["Beim Falten wird die Decke nicht mehr und nicht weniger. Was gilt für den Rauminhalt eines Würfels?", "Zerlege den Rauminhalt jeder Decke in Zweien und Dreien. Beim Würfel kommt jede Kante dreimal vor.", `Es ist eine der Decken ${paar.join(" oder ")}.`],
      weg: [
        { titel: "Dreierpacks", text: "Ein Würfel hat drei gleiche Kanten. In seinem Rauminhalt kommt also jede Primzahl in Dreierpacks vor. Alle Hochzahlen sind durch 3 teilbar." },
        { titel: "Rauminhalte", text: `Das passt nur bei ${buchstabe(Math.min(i, v))} und ${buchstabe(Math.max(i, v))}.`, rechnung: decken.map((d) => `${d.filter((x) => x > 1).join(" · ")} = ${zerlegt(inhalt(d))}`) },
        { titel: `Decke ${buchstabe(v)}`, text: `Der Rauminhalt passt zur Kante ${kante} cm. Aber die ${schuld ? "Breite" : "Länge"} von ${decken[v][schuld]} cm lässt sich nicht auf ${kante} cm falten.` },
        { titel: `Decke ${buchstabe(i)}`, text: `${satz(n)}. Aus ${fest(decken[i])} wird ${fest(ziel)}.` },
      ],
      ueberraschung: `Auch Decke ${buchstabe(v)} hat genau den Rauminhalt eines Würfels. Trotzdem lässt sie sich nicht zu einem falten.`,
    });
  }
  const [d, k] = pick(rng, level === 1 ? WUERFEL : KISTE).split(">"), decke = masse(d), kiste = k ? masse(k) : undefined, alle = wege(decke, kiste), n = alle[0], ziel = gefaltet(decke, zugfolge(n))!, stand = (l: Anzahl) => ({ art: "falten" as const, wahl: 0, zuege: [zugfolge(l)] }), dick = (l: Anzahl) => gefaltet(decke, zugfolge(l))![2];
  const ende = { titel: "Falten", text: `${satz(n)}. Aus ${fest(decke)} wird ${fest(ziel)}.` };
  if (!kiste) return knobelAufgabe({
    ...basis, frage: `Die Decke ist ${decke[0]} cm lang, ${decke[1]} cm breit und ${decke[2]} cm dick. Falte sie, bis sie genau ein Würfel ist.`, regelzeile: "Beim Halbieren liegt alles doppelt, beim Dritteln dreifach. Es bleiben ganze Zentimeter.",
    brett: { art: "falten", decken: [decke] }, loesung: stand(n),
    tipps: ["Halbiere eine Seite. Was wird kleiner, was wird größer, und was bleibt gleich?", "Zerlege alle drei Maße in Zweien und Dreien. Jede Faltung schiebt eine 2 oder eine 3 von einer Seite zur Dicke.", `Der fertige Würfel ist ${ziel[2]} cm hoch.`],
    weg: [
      { titel: "Zerlegen", text: "Alle drei Maße in Primzahlen", rechnung: decke.map(zeile) },
      { titel: "Verteilen", text: "Beim Falten geht nichts verloren. Alle Zweien und Dreien verteilen sich gleichmäßig auf drei Kanten.", rechnung: [zeile(ziel[2])] },
      ende,
    ],
    ueberraschung: "Ein Blatt Papier, 0,1 mm dick und 3,28 m im Quadrat, wäre nach zehn Halbierungen ein Würfel mit rund 10 cm Kante.",
  });
  const t = tippDrei(alle, n, stand, (l) => `Das Paket wird ${dick(l)} cm dick.`, (l) => `Bei einer Lösung wird das Paket ${dick(l)} cm dick.`), mal = dick(n) / decke[2];
  return knobelAufgabe({
    ...basis, ...t.mehr, frage: `Falte die Decke so, dass sie genau in die Kiste passt. Die Kiste ist ${fest(kiste)}\u00a0cm groß, wie herum ist egal.`, regelzeile: `Decke: ${decke[0]} × ${decke[1]} cm, ${decke[2]} cm dick. Länge und Breite kannst du halbieren und dritteln.`,
    brett: { art: "falten", decken: [decke], kiste }, loesung: stand(n),
    tipps: ["Eine der drei Kistenkanten wird am Ende die Dicke. Welche erreichst du mit Verdoppeln und Verdreifachen überhaupt?", "Zerlege alle Maße in Zweien und Dreien. Jede Faltung schiebt eine 2 oder eine 3 von einer Seite zur Dicke.", t.tipp],
    weg: [
      { titel: "Zerlegen", text: "Erst die Decke, dann die Kiste", rechnung: einmal([...decke, ...kiste].map(zeile)) },
      { titel: "Dicke", text: `Die Dicke wächst von ${decke[2]} cm auf ${dick(n)} cm, auf das ${mal}-Fache. Diese Zweien und Dreien müssen aus Länge und Breite kommen.`, rechnung: [zeile(mal)] },
      ende,
    ],
    ueberraschung: "Die Reihenfolge der Faltungen ist egal. Am Ende wird das Paket immer gleich groß.",
  });
}
export const potFalten = raetselBlock("knobel-pot-falten", erzeuge);
