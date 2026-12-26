// knobel-rech-zahlenmauer: Zahlenkarten unten in die Mauer legen, bis die Spitze stimmt.
import { karten, kartenBrett, knobelAufgabe, zahlenmauer as mauer } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock, retry, sample } from "../util-knobel5";

/** Wie oft jeder untere Stein in der Spitze steckt */
export const GEWICHTE: Record<number, readonly number[]> = { 4: [1, 3, 3, 1], 5: [1, 4, 6, 4, 1] };
const spitzeVon = (unten: readonly number[]) => unten.reduce((s, z, i) => s + z * GEWICHTE[unten.length][i], 0);

/** alle Anordnungen von n der Zahlen, nach Spitze gezählt */
export function spitzen(zahlen: readonly number[], n: number): Map<number, number[][]> {
  const out = new Map<number, number[][]>();
  const lege = (unten: number[]) => {
    if (unten.length === n) { const s = spitzeVon(unten); out.set(s, [...(out.get(s) ?? []), unten]); return; }
    for (const z of zahlen) if (!unten.includes(z)) lege([...unten, z]);
  };
  lege([]);
  return out;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const steine = level === 1 ? 4 : 5, anzahl = level === 3 ? 6 : steine;
  const { zahlen, ziel, loesungen } = retry(() => {
    const gezogen = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], anzahl).sort((a, b) => a - b);
    const alle = [...spitzen(gezogen, steine)].sort((a, b) => a[0] - b[0]);
    // nicht die kleinste und nicht die größte Spitze (dafür reicht „alle Großen in die Mitte“), und nur wenige Lösungen
    const passend = alle.slice(1, -1).filter(([, liste]) => liste.length <= (level === 1 ? 4 : 8));
    return passend.length ? (([ziel, loesungen]) => ({ zahlen: gezogen, ziel, loesungen }))(pick(rng, passend)) : null;
  });
  const loesung = pick(rng, loesungen);
  const wand = mauer(Array.from({ length: steine }, () => null));
  const mitte = steine === 4 ? 1 : 2;
  const rechnungen: string[] = [];
  for (let reihe = [...loesung]; reihe.length > 1;) {
    const naechste = reihe.slice(1).map((z, i) => reihe[i] + z);
    if (naechste.length <= 2) naechste.forEach((s, i) => rechnungen.push(`${fmt(reihe[i])} + ${fmt(reihe[i + 1])} = ${fmt(s)}`));
    reihe = naechste;
  }
  return knobelAufgabe({
    frage: `Jeder Stein ist die Summe der zwei Steine darunter. Lege ${level === 3 ? "fünf der sechs Karten" : "die Karten"} so nach unten, dass ganz oben ${fmt(ziel)} steht.`,
    brett: kartenBrett(wand.teile, karten(...zahlen)),
    regeln: [{ r: "soll", wert: wand.spitze, ziel, satz: "Oben steht {ist}, gesucht ist {soll}." }],
    anzeige: [{ name: "Oben", wert: wand.spitze, ziel }],
    loesung: { art: "karten", plaetze: loesung.map((z) => zahlen.indexOf(z)) },
    tipps: [
      "Tausche zwei Steine am Rand. Tausche dann einen vom Rand mit einem aus der Mitte. Was ändert die Spitze stärker?",
      "Ist die Spitze zu klein, gehört eine größere Zahl in die Mitte. Ist sie zu groß, eine kleinere.",
      steine === 4 ? `Eine Lösung hat ganz links die ${fmt(loesung[0])} und daneben die ${fmt(loesung[1])}.` : `Bei einer Lösung liegt genau in der Mitte die ${fmt(loesung[mitte])}.`,
    ],
    weg: [
      { titel: "Beobachten", text: steine === 4 ? "Ein Stein in der Mitte steckt dreimal in der Spitze, ein Stein am Rand nur einmal." : "Der Stein in der Mitte steckt sechsmal in der Spitze, seine Nachbarn viermal, die Steine am Rand nur einmal." },
      { titel: "Anordnen", text: `Verschiebe Zahlen zwischen Rand und Mitte, bis die Spitze stimmt. Unten liegt zum Beispiel ${loesung.map(fmt).join(", ")}.` },
      { titel: "Nachrechnen", text: "Die letzten Reihen der Mauer zeigen es.", rechnung: rechnungen },
    ],
    ueberraschung: steine === 4 ? "Die Steine in der Mitte zählen dreimal bis zur Spitze, die Steine am Rand nur einmal." : "Der Stein in der Mitte zählt sechsmal bis zur Spitze, die Steine am Rand nur einmal.",
  });
}

export const zahlenmauer = raetselBlock("knobel-rech-zahlenmauer", erzeuge);
