// knobel-term-quadrate: Alle Fliesen. Aus denselben Quadraten und Streifen verschiedene Rechtecke legen, ohne Rest.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { fliesenVon, gleichesRechteck, type Rechteck } from "@schule/luecken/src/content/knobel/form-fliesen";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** „2.1.6.9>2.3.6.3“: je Rechteck lange, kurze Kanten der ersten und der zweiten Seite. Stufe 1: das erste liegt schon da; sonst die zwei bzw. drei Lösungen */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => e.split(">").map((r) => r.split(".").map(Number) as unknown as Rechteck));
const EINS_LIEGT = liste(`2.1.6.9>2.3.6.3 3.2.8.2>4.1.6.4 1.4.6.2>3.1.2.8 1.4.2.4>1.2.2.8 1.2.6.3>2.1.3.6 2.3.2.8>1.4.4.6 1.2.4.6>2.3.2.4 3.1.8.6>4.3.6.2 2.4.3.5>1.2.6.10 3.1.3.9>1.3.9.3 1.2.8.2>4.1.2.4 2.1.4.6>2.3.4.2 3.1.3.6>1.2.9.3 1.6.2.4>1.2.2.12
  3.2.4.6>2.3.6.4 2.1.2.4>1.2.4.2 1.5.2.2>1.1.2.10 1.1.9.6>3.2.3.3 1.5.2.6>1.3.2.10 1.5.6.2>3.1.2.10 3.1.6.8>3.4.6.2 2.1.6.8>3.4.4.2 1.1.3.12>1.4.3.3 1.1.9.3>3.1.3.3 1.4.2.6>1.3.2.8 1.1.2.6>1.3.2.2 1.1.3.9>1.3.3.3 2.6.4.3>1.3.8.6
  4.1.6.2>3.1.8.2 3.3.3.4>1.1.9.12 1.1.6.2>3.1.2.2 1.2.3.12>1.4.3.6 3.3.3.3>1.1.9.9 1.2.6.9>2.3.3.6`);
const ZWEI = liste(`6.8.1.3>3.4.2.6 8.4.2.1>4.2.4.2 4.10.1.2>2.5.2.4 8.2.1.5>4.1.2.10 4.6.1.5>2.3.2.10 6.9.1.3>2.3.3.9 3.12.1.3>1.4.3.9 9.3.2.3>3.1.6.9 6.3.1.4>2.1.3.12 6.12.1.2>3.6.2.4 9.3.2.1>3.1.6.3 8.6.2.1>4.3.4.2 4.10.1.1>2.5.2.2 6.2.2.3>3.1.4.6
  6.9.1.1>2.3.3.3 8.6.1.2>4.3.2.4 6.4.1.3>3.2.2.6 4.2.1.4>2.1.2.8 6.3.1.3>2.1.3.9 4.2.1.3>2.1.2.6 8.2.2.1>4.1.4.2 4.10.1.3>2.5.2.6 8.10.1.2>4.5.2.4 2.10.1.2>1.5.2.4 6.4.1.4>3.2.2.8 6.10.1.1>3.5.2.2 6.8.1.1>3.4.2.2 4.2.1.6>2.1.2.12
  6.10.2.1>3.5.4.2 9.6.3.1>3.2.9.3`);
const DREI = liste(`1.1.8.4>2.1.4.4>2.2.4.2 1.1.4.8>1.2.4.4>2.2.2.4 1.1.4.12>1.3.4.4>2.2.2.6 1.1.12.4>2.2.6.2>3.1.4.4 1.2.8.4>2.1.4.8>2.4.4.2 1.1.8.12>2.2.4.6>2.3.4.4 1.1.4.16>1.4.4.4>2.2.2.8 1.1.12.8>2.2.6.4>3.2.4.4 1.2.4.12>1.3.4.8>2.4.2.6
  1.3.8.4>2.1.4.12>2.6.4.2 1.2.12.4>2.4.6.2>3.1.4.8 1.1.12.12>2.2.6.6>3.3.4.4 2.1.12.4>3.1.8.4>4.2.6.2 1.1.12.16>2.2.6.8>3.4.4.4 1.2.8.12>2.3.4.8>2.4.4.6 1.2.12.8>2.4.6.4>3.2.4.8 1.4.8.4>2.1.4.16>2.8.4.2 2.1.8.12>2.3.8.4>4.2.4.6
  2.1.12.8>3.2.8.4>4.2.6.4 1.2.4.16>1.4.4.8>2.4.2.8 1.3.12.4>2.6.6.2>3.1.4.12 1.4.12.4>2.8.6.2>3.1.4.16 3.1.12.8>3.2.12.4>6.2.6.4 2.3.12.4>3.1.8.12>4.6.6.2 1.3.8.12>2.3.4.12>2.6.4.6 1.3.4.16>1.4.4.12>2.6.2.8
  1.3.12.8>2.6.6.4>3.2.4.12 1.2.12.16>2.4.6.8>3.4.4.8 2.1.12.16>3.4.8.4>4.2.6.8`);

const REGEL = "Ein Streifen ist so lang wie das große Quadrat und so breit wie das kleine.";
const KANTE = "Eine lange Kante heißt x, eine kurze ist 1 lang.";
const x = (n: number) => (n === 1 ? "x" : `${n}x`);
const seite = (lang: number, kurz: number) => `(${x(lang)} + ${kurz})`;
const mal = ([p, q, r, s]: Rechteck) => `${seite(p, q)} · ${seite(r, s)}`;
const andersherum = ([p, q, r, s]: Rechteck): Rechteck => [r, s, p, q];
const kanten = ([p, q]: Rechteck) => `${p} lange und ${q} ${q === 1 ? "kurze Kante" : "kurze Kanten"}`;

/** Welche Seite wird halbiert oder gedrittelt, damit aus dem liegenden Rechteck das neue wird? breit = diese Seite zuerst */
function umlegen(alt: Rechteck, neu: Rechteck): { breit: Rechteck; geteilt: Rechteck; drittel: boolean } {
  for (const f of [2, 3]) for (const breit of [alt, andersherum(alt)]) {
    const geteilt: Rechteck = [breit[0] / f, breit[1] / f, breit[2] * f, breit[3] * f];
    if (gleichesRechteck(geteilt, neu)) return { breit, geteilt, drittel: f === 3 };
  }
  throw new Error("Fliesen: die zwei Rechtecke gehen nicht durch Teilen auseinander hervor");
}

function erzeuge(level: Level, rng: Rng): Draft {
  const e = pick(rng, level === 1 ? EINS_LIEGT : level === 2 ? ZWEI : DREI), gelegt = level === 1 ? e.slice(1) : e, vorrat = fliesenVon(e[0]), ganz = `${x(vorrat[0]).replace("x", "x²")} + ${x(vorrat[1])} + ${vorrat[2]}`;
  const [lang, kurz] = level === 3 ? [12, 16] : [9, 12];
  const basis = {
    brett: {
      art: "zahlen" as const, form: "fliesen" as const, fliesen: { vorrat, ...(level === 1 ? { gegeben: e[0] } : {}) },
      felder: gelegt.flatMap((_, i) => (["erste Seite, lange", "erste Seite, kurze", "zweite Seite, lange", "zweite Seite, kurze"] as const).map((titel, k) => ({ name: `${"pqrs"[k]}${i + 1}`, titel: `${gelegt.length > 1 ? `Rechteck ${i + 1}, ` : ""}${titel} Kanten`, stell: "stufen" as const, stellen: 2, von: 0, bis: k % 2 ? kurz : lang }))),
    },
    regeln: [{ r: "fliesen.alle" }], loesung: { art: "zahlen" as const, texte: gelegt.flat().map(String) }, regelzeile: REGEL, ablauf: { dauer: level === 1 ? 2 : 2.6 }, formeln: true,
  };
  if (level === 1) {
    const [alt, neu] = e, { breit, geteilt, drittel } = umlegen(alt, neu);
    return knobelAufgabe({
      ...basis, frage: "Dieses Rechteck ist aus großen Quadraten, Streifen und kleinen Quadraten gelegt. Lege aus allen Fliesen ein anderes.",
      tipps: [
        "Du darfst das Rechteck in Gedanken zerschneiden und die Stücke neu aneinanderlegen.",
        drittel ? "Mach eine Seite ein Drittel so lang und die andere dreimal so lang. Bei welcher Seite geht das ohne zerschnittene Kanten?" : "Mach eine Seite halb so lang und die andere doppelt so lang. Bei welcher Seite geht das ohne halbe Kanten?",
        `An einer Seite des neuen Rechtecks liegen ${kanten(neu)}.`,
      ],
      weg: [
        { titel: "Das liegt schon", text: `${KANTE} Das gelegte Rechteck ist`, rechnung: [mal(breit)] },
        { titel: "Umlegen", text: `Die erste Seite lässt sich ${drittel ? "dritteln" : "halbieren"}. Dafür wird die andere ${drittel ? "dreimal" : "doppelt"} so lang`, rechnung: [mal(geteilt)] },
        { titel: "Dieselben Fliesen", text: "Beide Male sind es ausmultipliziert", rechnung: [ganz] },
      ],
      ueberraschung: "Beide Rechtecke sind genau gleich groß, aber ihr Umfang ist verschieden.",
    });
  }
  const zuLegen = { titel: "Als Term", text: `${KANTE} Zu legen ist`, rechnung: [ganz] }, tippKanten = `An einer Seite des einen Rechtecks liegen ${kanten(e[0])}.`;
  if (level === 2) {
    const drittel = e[1].some((n, i) => n === 3 * e[0][i]);
    return knobelAufgabe({
      ...basis, frage: "Lege aus allen Fliesen ein Rechteck. Lege dann aus denselben Fliesen noch ein anderes.",
      tipps: ["Schau zuerst nur auf die großen Quadrate, dann nur auf die kleinen. Welche Rechtecke bilden sie?", drittel ? "Kannst du bei deinem Rechteck eine Seite dritteln? Mach dafür die andere dreimal so lang." : "Kannst du bei deinem Rechteck eine Seite halbieren? Mach dafür die andere doppelt so lang.", tippKanten],
      weg: [
        zuLegen,
        { titel: "Das erste Rechteck", text: `Die großen Quadrate und die kleinen bilden je ein Rechteck. Mit ${vorrat[1]} Streifen passt`, rechnung: [mal(e[0])] },
        { titel: "Das zweite", text: "Ein gemeinsamer Faktor darf von einer Klammer in die andere wandern", rechnung: [mal(e[1])] },
      ],
      ueberraschung: "Beide Rechtecke sind genau gleich groß, aber ihr Umfang ist verschieden.",
    });
  }
  return knobelAufgabe({
    ...basis, frage: "Aus diesen Fliesen kann man drei verschiedene Rechtecke legen, jedes aus allen Fliesen. Finde alle drei.",
    tipps: ["Such zuerst irgendein Rechteck. Schau dir dann an, was an seinen Seiten liegt.", "Lässt sich eine Seite halbieren oder dritteln? Mach dafür die andere doppelt oder dreimal so lang.", tippKanten],
    weg: [zuLegen, { titel: "Das erste Rechteck", text: "Ein Rechteck ist", rechnung: [mal(e[0])] }, { titel: "Die anderen zwei", text: "Ein gemeinsamer Faktor darf von einer Klammer in die andere wandern", rechnung: [mal(e[1]), mal(e[2])] }],
    ueberraschung: "Alle drei sind genau gleich groß, aber jedes hat einen anderen Umfang.",
  });
}

export const fliesen = raetselBlock("knobel-term-quadrate", erzeuge);
