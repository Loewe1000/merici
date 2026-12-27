// knobel-koerper-archimedes: Zwei Enten. Gleicher Inhalt genügt nicht, die Wasserflächen müssen auf jeder Höhe zusammen gleich groß sein (Satz des Archimedes).
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type EntenBrett, flaecheVon, type Gefaess, GEFAESSE, gleichHoch } from "@schule/luecken/src/content/knobel/art-enten";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

/** links fest = Vorrat */
const FEHLT = eintraege(`Z2=KU2+KO2+HS+HK+B+B Z2=KU2+KO2+HS+HK+HK+SU Z2=KU2+KO2+HS+HK+HK+S12 Z2=KU2+KO1+KO2+HS+B+B Z2=KU1+KU1+KU2+KO2+HS+HK Z2=KU2+KO2+HS+B+B+S21 Z2=KU2+KO2+HS+HK+SU+SU
  Z2=KU2+KO2+HS+B+B+S12 Z1+S12=KU2+KO1+HS+B+B+SU Z1+S21=KU1+KO2+HK+B+B+SU S12+S21=KU1+KU1+KU2+KO1+HK+Z2 S21=KU1+KO1+KO2+HK+B HK=KU1+KO2+B+B+S21 S21=KU1+KU2+KO2+HK+B
  S12=KU1+KU2+KO1+HS+B HK=KO1+KO2+B+B+S21 Z1=KU1+KU2+HS+B+SU S12=KU2+KO1+KO2+B+Z2 Z1=KU1+B+SU+S12+S21 HS=KU2+B+B+SU+Z1 HS=KU2+KO1+HK+B+B Z1+Z2=KU2+KO2+HS+HK+B+SU
  HK+S12=KO1+KO2+HS+B+SU+Z2 S12+S21=KU1+KU2+KO1+HK+SU+Z2 S12+S21=KU1+KO1+KO2+HS+B+Z2 HS+S21=KU1+KU2+HK+B+Z1+Z2 HK+S12=KO1+KO2+HS+B+Z1+Z2 S12+S21=KU1+KU2+KO1+KO2+HS+HK
  S12+S21=KU1+KO1+KO2+HS+HK+Z2 HS+S21=KU1+KU2+KO2+HK+B+Z2 HK+S12=KO1+KO2+HS+B+S21+Z2 S12+S21=KU1+KU2+KO1+KO2+HS+Z2 HS+S21=KU1+KU2+HK+B+SU+Z2`);
const VIELE = eintraege(`S12+S21=KU1+KU2+KO1+KO2+HS+HK+Z2 Z1+Z2=KU2+KU2+KO2+HS+HK+B+SU S12+S21=KU1+KU1+KO1+KO2+HS+Z1+Z2 S12+Z1=KU1+KU2+KO1+HS+B+B+SU S21+Z1=KU1+KO1+KO2+HK+B+B+SU
  S21+Z2=KU1+KU2+KO2+KO2+HS+HK+B S12+Z2=KU2+KU2+KO1+KO2+HS+HK+B HS+S21=KU1+KU2+KO2+HK+B+Z2+Z2 HK+S12=KO1+KO1+KO2+HS+B+SU+Z2 S12+S21=KU1+KU2+KU2+KO1+KO2+HS+Z2
  S12+Z1=KU2+KO1+HS+HK+B+B+SU S21+Z1=KU1+KU2+KO2+HK+B+B+SU HS+S21=KU1+KU2+HK+B+B+Z1+Z2 S12+S21=KU1+KU2+KO1+KO1+HK+Z1+Z2 S12+S21=KU1+KO1+KO2+HS+HS+HK+Z2
  HK+S12=KO1+KO2+HS+B+S21+Z2+Z2 Z1+Z2=KU2+KO2+KO2+HS+HK+B+SU S12+Z1=KU2+KO1+HS+B+B+SU+Z2 S21+Z1=KU1+KO2+HS+HK+B+B+SU HS+S21=KU1+KU2+KO1+KO2+HK+B+Z2
  HK+S12=KO1+KO2+HS+B+S21+Z1+Z2 S12+S21=KU1+KU2+KO1+HS+HK+Z1+Z2 Z1+Z2=KU2+KO2+HS+HK+B+SU+S12`);
/** alle Gefäße, auf zwei Seiten zu verteilen */
const ALLE = eintraege(`KU1+HS+SU+S21+Z1+Z2 KO1+KO2+HS+HK+B+S12 KU2+KO1+KO2+HK+B+S12 KU1+KU2+HS+HK+B+S21 KO1+HK+SU+S12+Z1+Z2 KU1+KU2+KO2+HS+B+S21 KU1+KU2+KO1+KO2+S12+S21 KU1+KO1+HS+HK+S12+S21
  KU1+KU2+KO2+HS+SU+S21+Z1 KU2+KO1+KO2+HK+SU+S12+Z1 KU1+KU2+KO2+HK+B+S21+Z2 KU2+KO1+KO2+HS+B+S12+Z2 KU2+KO1+HS+HK+B+S12+Z2 KU1+KO2+HS+HK+B+S21+Z2 KU1+KO1+SU+S12+S21+Z1+Z2
  KU1+KU1+KO1+B+SU+S12+Z1 KU1+KO1+KO1+B+SU+S21+Z1 KU2+KO2+HS+HK+B+SU+Z1 KU1+KO1+KO2+HK+S12+S21+Z2 KU1+KU2+KO1+HS+S12+S21+Z2 KO1+KO2+HS+HK+SU+S12+Z1 KU1+KU2+HS+HK+SU+S21+Z1
  KU1+KO1+KO2+SU+S12+S21+Z1 KU1+KU2+KO1+SU+S12+S21+Z1`);

/** Auswahlen (Nummern) für rechts; gleiche Gefäße zählen nur einmal */
export function auswahlen(b: EntenBrett): number[][] {
  const n = b.vorrat.length, out: number[][] = [], da = new Set<string>(), ganz = flaecheVon(b.vorrat), links = b.links ? flaecheVon(b.links) : null;
  for (let m = 1; m < 1 << n; m++) {
    const wahl = Array.from({ length: n }, (_, i) => i).filter((i) => (m >> i) & 1), f = flaecheVon(wahl.map((i) => b.vorrat[i]));
    if (!gleichHoch(f, links ?? [ganz[0] - f[0], ganz[1] - f[1], ganz[2] - f[2]])) continue;
    const name = wahl.map((i) => b.vorrat[i]).sort().join();
    if (!da.has(name)) { da.add(name); out.push(wahl); }
  }
  return out;
}
const VORN: Gefaess[] = ["KO2", "B", "HS", "KO1", "SU", "HK", "S21", "KU2", "S12", "KU1", "Z2", "Z1"];
const gross = (t: string) => t[0].toUpperCase() + t.slice(1);
const DREI = ["unten", "Mitte", "oben"], viertel = (x: number) => (Number.isInteger(x) ? String(x) : `${Math.floor(x) || ""}${Math.floor(x) ? " " : ""}${{ 0.25: "1/4", 0.5: "1/2", 0.75: "3/4" }[x % 1]}`);
/** Wasserfläche unten, auf halber Höhe und oben, in Flächen des schmalen Zylinders */
const werte = (g: Gefaess[]) => { const [a, b, c] = flaecheVon(g); return [a, a + b / 2 + c / 4, a + b + c]; };
const zeile = (name: string, w: number[]) => `${name}: ${w.map((x, i) => `${DREI[i]} ${viertel(x)}`).join(", ")}`;

function erzeuge(level: Level, rng: Rng): Draft {
  const [a, b] = pick(rng, level === 1 ? FEHLT : level === 2 ? VIELE : ALLE).split("="), codes = (t: string) => t.split("+") as Gefaess[];
  const brett: EntenBrett = level === 3 ? { art: "enten", vorrat: shuffle(rng, codes(a)) } : { art: "enten", links: shuffle(rng, codes(a)), vorrat: shuffle(rng, codes(b)) };
  const gefunden = auswahlen(brett), n = brett.vorrat.length, rest = (w: number[]) => Array.from({ length: n }, (_, i) => i).filter((i) => !w.includes(i)), namen = (w: number[]) => w.map((i) => brett.vorrat[i]);
  // Stufe 3: jede Verteilung steht zweimal in der Suche (Seiten vertauscht), für die Tipps genügt eine
  const alle = level === 3 ? gefunden.filter((w, i) => !gefunden.slice(0, i).some((q) => namen(rest(q)).sort().join() === namen(w).sort().join())) : gefunden, eigen = pick(rng, alle);
  const stand = (w: number[]) => ({ art: "enten" as const, faecher: level === 3 ? [rest(w), w] : [[], w] });
  const paar = (w: number[]) => { const seite = namen(w.length * 2 >= n ? w : rest(w)), p = VORN.filter((g) => seite.includes(g)).slice(0, 2); return `${GEFAESSE[p[0]].der} und ${GEFAESSE[p[1]].der}`; };
  const eins = (w: number[]) => GEFAESSE[VORN.find((g) => namen(w).includes(g))!].der;
  const drei = level === 3 ? tippDrei(alle, eigen, stand, (w) => `${gross(paar(w))} stehen auf derselben Seite.`, (w) => `Bei einer Lösung stehen ${paar(w)} auf derselben Seite.`) : tippDrei(alle, eigen, stand, (w) => `${gross(eins(w))} gehört dazu.`, (w) => `Bei einer Lösung gehört ${eins(w)} dazu.`);
  const rechts = namen(eigen), links = brett.links ?? namen(rest(eigen)), kurz = (g: Gefaess) => gross(GEFAESSE[g].der.replace(/^(der|die|das) /, "").replace(/^(schmal|breit|umgedreht)e /, "$1er ").replace(" mit der Spitze nach ", ", Spitze ")), verschieden = (g: Gefaess[]) => [...new Set(g)];
  return knobelAufgabe({
    frage: `Aus beiden Hähnen fließt gleich viel Wasser. ${level === 3 ? "Verteile alle Gefäße" : "Stelle rechts Gefäße auf"}, sodass beide Enten immer gleich hoch schwimmen.`,
    regelzeile: "Auf jeder Seite sind die Gefäße unten verbunden, das Wasser steht dort überall gleich hoch. Alle sind 10 cm hoch, im Bild sind sie schmaler.",
    brett, regeln: [{ r: "enten.gleich" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 4 },
    tipps: [
      level === 1 ? "Welche Gefäße sind unten breit, welche erst oben? Vergleiche beide Seiten ganz unten." : level === 2 ? "Ganz unten und ganz oben lässt sich am leichtesten vergleichen. Welche Karten scheiden schon aus?" : "Welche Gefäße sind ganz unten breit? Verteile zuerst die.",
      level === 1 ? "Schau dir die Wasserflächen in halber Höhe an. Alle Kreise links müssen zusammen so groß sein wie alle rechts." : level === 2 ? "Vergleiche nur drei Höhen: ganz unten, in der Mitte und ganz oben." : "Rechne für unten, Mitte und oben aus, wie viel auf jede Seite gehört. Es ist immer die Hälfte von allem.",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: level === 3 ? "Alles zusammen" : "Links", text: `So groß sind die Wasserflächen, gemessen in Kreisen mit r = 5 cm${level === 3 ? ". Auf jede Seite gehört die Hälfte" : ""}`, rechnung: level === 3 ? [zeile("Alle", werte(brett.vorrat)), zeile("Eine Seite", werte(rechts))] : [...(links.length > 1 ? links.map((g) => zeile(kurz(g), werte([g]))) : []), zeile(links.length > 1 ? "Zusammen" : kurz(links[0]), werte(links))] },
      { titel: level === 3 ? "Eine Seite" : "Rechts", text: "Diese Gefäße ergeben zusammen dieselben drei Werte", rechnung: verschieden(rechts).map((g) => zeile(`${rechts.filter((q) => q === g).length > 1 ? `${rechts.filter((q) => q === g).length} mal ` : ""}${kurz(g)}`, werte(rechts.filter((q) => q === g)))) },
      ...(level === 3 ? [{ titel: "Die andere Seite", text: "Der Rest passt dann von selbst", rechnung: links.map((g) => zeile(kurz(g), werte([g]))) }] : []),
    ],
    ueberraschung: level === 1 ? "Kugel und Sanduhr füllen sich zusammen so gleichmäßig wie ein Zylinder." : level === 2 ? "Kuppel und breiter Kegel mit der Spitze nach unten sind zusammen auf jeder Höhe so weit wie ein Zylinder." : "Stimmt es unten, auf halber Höhe und ganz oben, dann stimmt es bei diesen Gefäßen überall.",
  });
}
export const enten = raetselBlock("knobel-koerper-archimedes", erzeuge);
