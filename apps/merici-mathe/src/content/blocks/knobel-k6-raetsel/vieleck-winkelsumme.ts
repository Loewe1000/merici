// knobel-vieleck-winkelsumme: eine Figur so zerschneiden, dass die Stücke eine Bestellung von Winkelsummen erfüllen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { winkelsumme, zerlege, type Randschnitt, type ZerlegenBrett } from "@schule/luecken/src/content/knobel/art-zerlegen";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { zahlwort } from "../knobel-k5-raetsel/suche";

const FIGUREN: Record<string, [name: string, artikel: string, ecken: [number, number][]]> = {
  Q: ["Quadrat", "das", [[0, 0], [6, 0], [6, 6], [0, 6]]], T: ["Trapez", "das", [[0, 0], [8, 0], [6, 5], [2, 5]]], D: ["Dreieck", "das", [[0, 0], [8, 0], [3, 6]]],
  F: ["Fünfeck", "das", [[1, 0], [6, 0], [8, 4], [4, 7], [0, 4]]], S: ["Sechseck", "das", [[2, 0], [6, 0], [8, 3], [6, 6], [2, 6], [0, 3]]], R: ["Rechteck", "das", [[0, 0], [8, 0], [8, 5], [0, 5]]],
};
/** Figur und Schnitte einer Lösung, jeder von Marke zu Marke (3 · Ecke + Drittel); die Bestellung folgt daraus. + am Ende: mehrere Lösungen */
export const SCHNITTE: Record<Level, string> = {
  1: `Q1-4.5-10+ Q1-5.1-7+ Q1-7.4-10+ Q1-5.2-7+ Q0-5.2-7+ Q0-5.3-9+ Q0-6.2-8+ Q0-5.2-10+ T1-7.4-10+ T1-5.2-7+ T0-6.2-9+ T0-5.3-10+ T0-5.2-9+ T0-5.2-10+
    D1-4.5-8+ D1-5.2-4+ D0-4.2-6+ D1-4.2-5+ F4-13.7-11+ F4-13.6-12+ F1-9.3-9+ F1-5.7-11+ F0-8.3-11+ F1-8.4-11+ F1-7.7-13+ F0-7.2-9+ F7-12.8-13+ F2-9.7-11+`,
  2: `F4-11.7-10+ F1-8.5-12+ F1-7.8-14+ F3-9.6-12+ F3-9.6-11+ F2-9.6-12+ F7-10.8-11+ F4-9.6-11+ F1-7.2-8+ S0-9.4-13+ S0-8.3-12+ S0-6.0-9+ S0-5.3-15+
    S1-11.2-10+ S0-9.3-12+ S1-7.2-8+ D0-4.2-8.5-7+ D1-5.1-8.2-7+ D0-4.3-8.5-7+ D0-4.2-5.2-8+ D0-4.3-8.4-8+ D1-4.1-8.5-7+ D1-4.4-8.5-7+ R1-8.2-7+ R0-6.3-9
    R1-4.2-5+ R1-7.2-8+`,
  3: `Q1-4.2-5.7-10+ Q1-4.4-10.5-11+ Q1-4.4-11.5-10+ Q0-5.0-7.3-9+ Q1-5.2-8.7-11+ Q1-4.7-11.8-10+ Q1-5.2-8.4-10+ Q0-5.1-7.4-8+ Q1-4.2-7.5-10+ T1-4.2-5.7-10+
    T1-4.4-11.5-10+ T1-4.4-10.5-11+ T0-5.0-6.3-9+ T0-6.2-6.2-9+ T1-7.2-4.5-10+ T0-4.2-5.2-11+ T1-5.2-7.4-8+ F4-13.5-11.7-10+ F2-11.4-11.5-10+
    F1-4.7-10.8-11+ F4-14.5-13.7-11+ F1-7.2-8.10-14+ F1-7.4-11.8-10+ F1-6.3-9.6-11+ F0-9.4-9.6-12+ F4-8.6-10.8-11+ F1-11.2-8.4-10+ D0-4.1-7.3-8+
    D1-4.2-8.5-7+ D1-8.2-4.5-7`,
};
const punktKlasse = (s: readonly (readonly [number, number])[][], ecken: [number, number][]) => {
  // Kreuzungen im Inneren: Ecken von Stücken, die auf keiner Seite der Figur liegen
  const innen = new Set<string>();
  for (const [x, y] of s.flat()) if (ecken.every((a, i) => { const b = ecken[(i + 1) % ecken.length]; return Math.abs((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) > 1e-6; })) innen.add(`${x.toFixed(4)} ${y.toFixed(4)}`);
  return innen.size;
};

function erzeuge(level: Level, rng: Rng): Draft {
  const text = pick(rng, SCHNITTE[level].split(/\s+/)), mehrere = text.endsWith("+"), [name, , ecken] = FIGUREN[text[0]], schnitte = text.slice(1).replace("+", "").split(".").map((s) => s.split("-").map(Number) as Randschnitt);
  const stuecke = zerlege({ ecken }, schnitte), bestellung = stuecke.map((s) => winkelsumme(s.length)).sort((a, b) => a - b), n = schnitte.length, k = stuecke.length;
  const brett: ZerlegenBrett = { art: "zerlegen", name, ecken, schnitte: n, bestellung, tipp: schnitte[0] };
  const ganz = winkelsumme(ecken.length), zusammen = bestellung.reduce((a, b) => a + b, 0), kreuzungen = punktKlasse(stuecke, ecken), aufSeiten = new Set(schnitte.flat().filter((m) => m % 3)).size;
  const anEcken = schnitte.flat().filter((m) => m % 3 === 0).length;
  return knobelAufgabe({
    frage: `Zerschneide die Figur mit ${n} geraden Schnitten in Stücke mit genau diesen Winkelsummen.`,
    regelzeile: "Jeder Schnitt geht von Marke zu Marke.",
    brett, regeln: [{ r: "zerlegen.bestellung" }], loesung: { art: "zerlegen", schnitte }, formeln: true, ablauf: { dauer: 1.2 + 0.35 * k },
    tipps: [
      level === 1 ? "Übersetze die Bestellung: 180° ist ein Dreieck, 360° ein Viereck." : level === 2 ? "Sieh nach, ob die Schnitte sich kreuzen müssen." : "Zähle die Stücke. Wie oft müssen sich die Schnitte kreuzen?",
      level === 1 ? (n === 2 ? `Bestellt sind ${k} Stücke. Kreuzen sich die Schnitte dann oder nicht?` : "Zähle die Stücke. Wie oft müssen sich die Schnitte kreuzen?") : level === 2 ? "Ein Schnitt durch eine Ecke bringt weniger neue Ecken." : "Eine Kreuzung bringt 360° dazu, ein Schnittende auf einer Seite 180°.",
      mehrere ? "Bei einer Lösung liegt ein Schnitt auf der gestrichelten Linie." : "Ein Schnitt liegt auf der gestrichelten Linie.",
    ],
    weg: [
      { titel: "Stücke zählen", text: `${n} Schnitte ohne Kreuzung geben ${n + 1} Stücke. Bestellt sind ${k}. ${kreuzungen ? `Also müssen sich Schnitte im Inneren kreuzen, hier an ${kreuzungen === 1 ? "einer Stelle" : `${zahlwort(kreuzungen)} Stellen`}.` : "Also kreuzen sie sich im Inneren nicht."}` },
      ...(zusammen > ganz ? [{ titel: "Winkel zählen", text: `Die Figur hat ${ganz}°. So viel kommt durch die Schnitte dazu.`, rechnung: [`${zusammen}° − ${ganz}° = ${zusammen - ganz}°`] }] : []),
      { titel: "Schnittenden", text: `Jede Kreuzung bringt 360°, jede benutzte Marke auf einer Seite 180°, eine Ecke nichts. Also braucht man ${aufSeiten === 0 ? "keine Marke" : aufSeiten === 1 ? "genau eine Marke" : `${zahlwort(aufSeiten)} Marken`} auf den Seiten.${aufSeiten + anEcken < 2 * n ? " Hier enden zwei Schnitte an derselben Marke." : ""}${anEcken ? " Die anderen Enden liegen auf Ecken." : ""}` },
    ],
    ...(zusammen > ganz ? { ueberraschung: `Die Figur hatte ${ganz}°, deine Stücke haben zusammen ${zusammen}°. Der Rest ist an den Schnitten entstanden.` } : {}),
  });
}

export const vieleckWinkelsumme = raetselBlock("knobel-vieleck-winkelsumme", erzeuge);
