// knobel-koerper-kegelglas: Auf den Kopf gestellt. Dasselbe Wasser füllt einmal die unteren und einmal die oberen Teile; gesucht ist die Reihenfolge.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { aufDenKopf, darfHin, type FlaschenBrett, type FlaschenStand, FLASCHENTEILE, type Flaschenteil, istStumpf, type Schicht, schichten, staende } from "@schule/luecken/src/content/knobel/art-flasche";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

/** so viel Mal so hoch * enge Kegel Wasser = Teile */
const VIER = eintraege(`2*13=K1+Z2+S13+S13 2*7=K2+Z1+Z1+S12 2*19=Z2+S12+S23+S23 2*19=Z2+S12+S12+S23 2*19=Z2+Z2+S12+S23 2*13=K1+Z2+Z2+S13 2*7=K2+Z1+S12+S12 3*27=K1+Z3+S13+S13 3*12=H1+Z1+Z2+S12
  3*19=K3+Z1+S12+S23 3*7=K1+Z1+Z1+S12 3*27=K1+Z3+S12+S23 3*27=H1+Z2+Z3+S13 3*19=K2+Z1+Z2+S23 2*7=K2+Z1+Z2+S12 2*19=Z2+Z3+S12+S23 2*7=K2+Z1+S12+S13 2*19=Z2+S12+S23+S13
  2*7=K2+Z1+S12+S23 2*12=K3+Z1+Z2+S12 2*12=K3+Z1+Z2+S23 2*7=K2+Z1+Z3+S12 2*13=K1+Z2+S12+S13 2*12=K3+Z1+Z2+S13 2*13=K1+Z2+Z3+S13 2*13=K1+Z2+S23+S13`);
const FUENF = eintraege(`2*30=Z1+Z1+Z2+Z2+Z3 2*54=Z1+Z2+Z2+Z3+Z3 2*31=Z1+Z2+Z2+S23+K2 2*12=Z1+Z2+Z2+S12+K3 2*7=Z1+S12+S12+S23+K2 2*7=Z1+Z2+S12+S12+K2 3*12=Z1+Z2+S12+S12+H1 2*12=Z1+Z2+Z2+Z3+K3
  3*19=Z1+S12+S12+S23+K3 3*19=Z1+Z1+S12+S23+K3 2*38=Z1+Z2+S23+S23+K2 2*14=Z1+Z1+S12+S12+K1 2*12=Z1+Z1+Z2+S12+K3 3*12=Z1+Z1+Z2+S12+H1 2*7=Z1+Z3+S12+S12+K2
  2*22=Z1+Z1+Z2+S23+K2 2*19=Z1+Z2+Z2+S12+S23 2*19=Z2+Z3+S12+S12+S23 2*19=Z2+Z2+Z3+S12+S23 2*34=Z1+Z2+Z2+Z3+S12 3*27=Z1+Z2+Z2+Z3+S23 2*39=Z1+Z2+Z3+S12+H1
  3*27=Z2+Z3+S12+S23+K1 2*26=Z1+Z2+S12+S23+K2 2*7=Z1+Z3+S12+S23+K2 2*26=Z1+Z1+S12+S23+K1 2*12=Z1+Z2+S12+S23+K3 2*12=Z1+Z2+S12+S12+K3 3*12=Z1+Z2+S12+S23+H1
  2*34=Z1+Z1+Z3+S12+K1`);
const GLEICH = eintraege(`1*28=Z2+S12+S23+K3+H1 1*21=Z1+Z2+S23+K3+H1 1*35=Z2+S12+S23+K2+K3 1*43=Z2+Z2+Z3+S23+K2 1*16=Z2+Z3+S12+K2+K3 1*19=Z1+Z2+S12+K2+K3 1*34=Z1+Z2+S23+K1+K2 1*42=Z1+Z2+Z3+K2+K3
  1*42=Z1+Z2+Z3+K1+K3 1*42=Z1+Z2+Z3+K1+K2 1*34=Z1+Z2+Z3+S23+K2 1*14=Z1+Z2+S12+S12+H1 1*38=Z2+Z3+S12+S23+K2 1*14=Z2+S12+S12+S23+H1 1*11=Z2+Z3+S12+S12+H1 1*23=Z1+Z1+Z2+S12+K3
  1*9=Z1+Z2+S12+S12+K1 1*11=Z1+Z1+Z2+Z3+K3 1*11=Z1+Z1+Z2+S23+K3 1*26=Z1+Z2+Z2+S12+K1 1*11=Z2+Z2+Z3+S12+H1 1*11=Z2+Z3+Z3+S12+H1 1*36=Z1+Z1+Z2+Z3+K2 1*42=Z1+Z2+Z2+S23+K3
  1*60=Z1+Z2+Z3+Z3+K2 1*40=Z1+Z2+Z3+S12+K2 1*9=Z1+Z2+Z3+S12+K1 1*56=Z2+Z3+S12+S23+H1 1*43=Z1+Z1+Z2+Z3+S23 1*45=Z1+Z2+Z2+Z3+S12`);

/** alle passenden Stapel; gleiche Teile vertauscht zählen nur einmal */
export function stapel(b: FlaschenBrett): FlaschenStand[] {
  const out: FlaschenStand[] = [], da = new Set<string>(), n = b.teile.length;
  const weiter = (plaetze: number[]) => {
    if (plaetze.length < n) { for (let k = 0; k < n; k++) if (!plaetze.includes(k) && darfHin(b, k, plaetze.length) && !b.teile.some((t, i) => i < k && t === b.teile[k] && !plaetze.includes(i))) weiter([...plaetze, k]); return; }
    const stuempfe = plaetze.filter((k) => istStumpf(b.teile[k]));
    for (let m = 0; m < 1 << stuempfe.length; m++) {
      const s: FlaschenStand = { art: "flasche", plaetze, weit: stuempfe.filter((_, i) => (m >> i) & 1) }, [auf, kopf] = staende(b, s)!;
      if (Math.abs(kopf - b.mal * auf) > 1e-6) continue;
      const name = plaetze.map((k) => b.teile[k] + (s.weit.includes(k) ? "-" : "")).join();
      if (!da.has(name)) { da.add(name); out.push(s); }
    }
  };
  weiter([]);
  return out;
}
const der = (t: Flaschenteil) => { const { name } = FLASCHENTEILE[t]; return name === "Halbkugel" ? "die Halbkugel" : `der ${name.replace(/^(eng|mittler|weit|klein|schräg|groß)er/, "$1e")}`; };
const menge = (x: number) => `${x} ${x === 1 ? "enger" : "enge"} Kegel`;

function erzeuge(level: Level, rng: Rng): Draft {
  const [vorn, hinten] = pick(rng, level === 1 ? VIER : level === 2 ? FUENF : GLEICH).split("="), [mal, wasser] = vorn.split("*").map(Number), teile = shuffle(rng, hinten.split("+") as Flaschenteil[]);
  const brett: FlaschenBrett = { art: "flasche", teile, wasser, mal: mal as 1 | 2 | 3 }, alle = stapel(brett), eigen = pick(rng, alle), unten = (s: FlaschenStand) => teile[s.plaetze[0]!], oben = (s: FlaschenStand) => teile[s.plaetze[teile.length - 1]!];
  const wo = (s: FlaschenStand) => (level === 3 ? `Ganz unten steht ${der(unten(s))}, ganz oben ${der(oben(s))}.` : `Ganz unten steht ${der(unten(s))}.`), drei = tippDrei(alle, eigen, (s) => s, wo, (s) => wo(s).replace("Ganz unten steht", "Bei einer Lösung steht ganz unten"));
  const richtig = schichten(brett, eigen) as Schicht[], [auf, kopf] = staende(brett, eigen)!;
  /** „13 = 13“, „30 = 27 + 3“; mit Rest im angebrochenen Teil */
  const fuellt = (s: Schicht[]) => { const t: number[] = []; let rest = wasser; for (const x of s) { if (rest <= 0) break; const voll = FLASCHENTEILE[x.t].inhalt; t.push(Math.min(rest, voll)); rest -= voll; } return `${t.join(" + ")}${t.length > 1 ? ` = ${wasser}` : ""}`; };
  const hoch = (x: number) => (Math.abs(x - Math.round(x)) < 1e-6 ? String(Math.round(x)) : x.toFixed(2).replace(".", ","));
  return knobelAufgabe({
    frage: `Staple alle Teile zu einer Flasche. Sie wird gefüllt und dann umgedreht. ${mal === 1 ? "Das Wasser soll beide Male gleich hoch stehen." : `Auf dem Kopf soll das Wasser genau ${mal === 2 ? "doppelt" : "dreimal"} so hoch stehen.`}`,
    regelzeile: `Jedes Teil ist 1 cm hoch, r ist der Radius in cm. Das Wasser füllt genau ${wasser} enge Kegel mit Radius 1.`,
    brett, regeln: [{ r: "flasche.staende" }], loesung: eigen, formeln: true, ablauf: { dauer: 4 },
    tipps: [
      level === 1 ? "Wo soll die Flasche weit sein, damit das Wasser niedrig steht?" : level === 2 ? "Dasselbe Wasser füllt einmal die unteren und einmal die oberen Teile. Welche Teile fassen zusammen gleich viel?" : "Eine spiegelgleiche Flasche geht mit diesen Teilen nicht. Unten und oben müssen verschieden aussehen und doch gleich viel fassen.",
      level === 1 ? "Rechne aus, wie viele enge Kegel in jedes Teil passen. Ein Kegelstumpf ist ein großer Kegel ohne Spitze." : level === 2 ? "Suche ein weites Teil, das genau so viel fasst wie mehrere andere zusammen." : "Rechne, wie viel leer bleibt. Manchmal ist es leichter, zwei gleich große Lufträume zu suchen.",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Alles in engen Kegeln messen", text: "So viele enge Kegel passen hinein", rechnung: [...new Set(teile)].map((t) => `${FLASCHENTEILE[t].name}: ${FLASCHENTEILE[t].inhalt}`) },
      { titel: "Aufrecht", text: `Von unten sind ${menge(wasser)} verteilt auf`, rechnung: [fuellt(richtig)] },
      { titel: "Auf dem Kopf", text: "Vom anderen Ende her sind es", rechnung: [fuellt(aufDenKopf(richtig))] },
      { titel: "Wasserstand", text: `Das Wasser steht ${mal === 1 ? `beide Male ${hoch(auf)} cm` : `erst ${hoch(auf)} cm und dann ${hoch(kopf)} cm`} hoch.` },
    ],
    ueberraschung: level === 1 ? "Ein Kegelglas, das bis zur halben Höhe gefüllt ist, ist nur zu einem Achtel voll." : level === 2 ? "In den kleinen Kegelstumpf passt so viel wie in 7 enge Kegel." : "Die Halbkugel fasst genau zwei enge Kegel, der enge Zylinder genau drei.",
  });
}
export const flasche = raetselBlock("knobel-koerper-kegelglas", erzeuge);
