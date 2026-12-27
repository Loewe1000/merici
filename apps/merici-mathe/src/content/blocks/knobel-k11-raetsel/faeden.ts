// Knobelaufgabe „Bunte Fäden“ (knobel-k11-endverhalten): Karten mit Funktionstermen so verteilen, dass die Graphen weit draußen (und in Stufe 3 bei x = 0)
// in der verlangten Reihenfolge übereinanderliegen. Je Eintrag Karten aus Hochzahl und Faktor (groß = positiv; Z E K = 10, 1, 0,1; A bis E = 1 bis 5),
// Reihenfolge rechts und in der Mitte; links liegt immer A, B, C … Dazu Spiegelbilder in beiden Richtungen. Alle Lösungen sucht der Code.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type FaedenBrett, type FaedenStand, type Fadenterm, fadenName, ORTE, reihenfolge, termText, ueber, verkehrt } from "@schule/luecken/src/content/knobel/art-faeden";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { auswahlen, teilTipp } from "../knobel-k10-raetsel/teil-tipp";

const LISTE = [
  "4Z.4k.1k.1e.3Z.3z.2e-2130 1k.1E.1K.4k.2E.2K.3z-1230 4K.4E.3Z.1k.2z.3k.4k-2013 2k.2E.4z.1k.3k.1z.3Z-2130 2Z.1k.2K.4E.3z.3Z.1E-3021 2K.4K.1e.1z.3Z.4e.1E-3021 1z.4E.2z.3z.1e.2K.4e-2130 4k.2Z.3E.1E.1e.4Z.3z-3021 3k.2Z.3e.4Z.3z.4z.1Z-0231 1z.3Z.4Z.4z.3e.2z.2k-1230 3E.2z.3e.3Z.2K.1k.1e-3021 1e.2z.3K.3z.2k.4K.1K-1230 3z.1Z.3K.2Z.1e.2z.2K-3021 4z.4Z.2E.1z.1K.3Z.1k-2013 2E.1e.3z.4K.3E.2k.4k-2013 3Z.4k.4K.1Z.2z.3k.2E-2103 3K.4K.1k.3Z.2E.2e.3e-1230 4E.2K.3E.3K.2E.1z.3k-0231 3E.3Z.4e.2Z.4E.2k.4Z-2013 3E.4e.1K.4Z.2z.4K.3Z-2103 1K.4e.3Z.2K.1Z.1k.4E-0312 2Z.3E.3K.4k.2z.4z.4E-0321 2Z.1e.3k.2z.1K.3Z.4Z-1320 2k.1k.4E.1K.4z.3E.2e-3102 4K.1E.1Z.2K.2e.3k.2Z-1320 2z.1k.4k.3Z.1z.2K.4z-3012 4K.3K.1Z.2z.4e.4Z.2K-2013 4E.2E.3z.1K.2K.1E.4Z-1230",
  "4A1a.3A2a.4a3c.4A1c.4a3b.4A2C.4A1B-02143 4a1A.4A3b.4A2b.4A1a.3A2B.4A2c.4a1C-12043 4A2a.3A1c.3A1C.3a2c.4a1c.4A2C.3A2B-01342 4a2B.3a1A.4A3B.4A3c.3A2b.4a1A.4a1b-02143 4a1C.4a2B.4a1c.4a3b.4a1B.4A3a.3A1B-01342 4a2a.4a2A.4A2b.3A2a.4A2C.4a2c.4a3B-04123 4A1c.3A2C.4A2C.4a3B.3A2c.4A1a.4a3C-10243 4a3c.4A2b.3A2a.3a1C.3a1c.3A1C.3a1b-23104 3a2c.4A3C.4a2b.3a2b.4a2B.3A2B.3a1a-20134 4a3C.4a1b.4A2B.3a1C.3A1c.4a2c.4A3B-10423 4A3a.4a3b.3A2C.3a1A.4A2a.4a2c.4a1c-10324 3A2a.4a1C.4A1B.3A2b.4A2a.3a1a.3A1A-01342 4A3B.4A1a.4A2b.3A1C.3A1A.3a1C.4A1C-21043 4A3a.4a1C.4A2c.4A1a.3a2B.4A3B.4a2B-12034 4a1b.4A3C.4A2b.4a1c.3A1a.3A1C.3A2C-10324 4A3c.4a3A.4A3b.3A1c.3A1B.3a2A.3A2A-10342 4A2b.3a2a.3a2A.4A3B.3a1a.3A1A.4a1B-10324 4A1C.3a1B.4a3c.4a2B.3A1b.3a2a.3a1C-31024 3a2A.3A2A.4a1a.4a3a.3A2B.3A2b.4A2C-12043 3A1B.3A2c.4a2A.4A1B.4a3a.3A2C.4A1c-10243 3A2C.3A1C.4a3c.4A2a.3a1A.3A2B.3a2C-02341 4a1A.3A2A.3A2B.4A2C.3a2C.3a2c.3a1A-04123 4a1B.3A2C.4A2C.4a3C.3a2a.4a1a.4a1C-04321 4a3B.4A1B.4a3c.4a3a.3a2a.3A2a.4A1C-10432 4A2c.4A1B.3a2b.3A2b.4a3b.3a1A.4A3C-01423 4A2A.4a2b.4a1c.4a1a.4a3A.3A1a.4a3b-03241 4a3B.3A1B.3A1A.3A2B.3a1c.3a1B.4A1b-13204 4A2C.4a2b.4A3C.3A1C.4A1C.3a1B.4A3b-31204",
  "3a2a0A.4a3B0b.4a2b0D.4a2A0d.3A2a0c.4A3B0B.4a2B0E.4A3b0a-10243-12043 3a1B0a.4a2B0C.3a2A0D.3A2B0A.3A1B0d.4A1A0B.3a1A0c.3a2B0E-04132-10432 4a3b0d.4A1B0b.3A2A0a.4A3A0c.3a2A0e.4a1A0E.4A1b0C.3A1b0A-10324-30142 4a3A0a.4a1b0c.4A2b0E.3a1b0D.3A2B0e.4A1B0d.4a2B0b.3A1B0B-01342-12403 4A1B0D.4A2a0E.3a1A0e.3A1B0b.4a2a0C.4a1a0d.4a3B0A.4a2b0a-10423-43120 4A2B0b.4a1A0d.4A3A0A.3a2B0E.3A1a0e.3a1b0D.3a1a0B.4a2b0C-20134-04132 4A3A0e.3A1b0D.4A1A0a.4a3B0b.4a3A0d.4A3b0c.3A1A0A.3A2a0E-21043-34102 4a3B0C.4a1B0E.4A3b0e.4a1a0b.4a1A0B.3a2b0A.4a2a0a.4A3B0D-10423-14230 4A1B0a.4A3B0C.3a2A0c.3A1a0E.4A1A0B.4A2b0b.3a2B0D.4A2a0d-30124-30241 4A3A0e.4a3B0a.3a1B0c.4a2b0B.3a1b0C.4A3B0D.3A1B0E.4A2B0b-02143-20341 4a3A0c.4a1b0d.4a3a0A.3A2B0b.4a2b0B.3A1B0D.3a1a0C.3a2A0e-10423-10342 4a1a0D.4A3a0C.4A3b0c.3a2b0a.4A1B0A.4a3b0b.4A1b0d.3A2b0E-10324-34201 3a2b0c.4A1B0d.3A1a0b.3A2a0e.3a1b0B.4a1a0C.3a2B0A.3A2B0D-04123-21304 3a2a0a.3a1b0e.3A2A0A.4A1A0c.4A3b0b.4a2A0E.3a1A0B.4a3b0d-21043-41230 4A1b0B.4A2b0e.3A1B0D.3a2B0c.4A3a0A.4a1B0C.3a1A0d.3a1B0a-12043-10432 3a2A0e.4A1b0B.3a2b0D.4a2b0b.3A2b0C.3a1A0d.4a3b0c.4A3a0A-10243-10432 4a2B0E.4a1B0b.3a1B0C.4A1a0D.4A3B0a.3A2a0A.4a3A0e.4a3a0B-02143-31204 4a3B0c.4A1A0a.4A1b0b.3A1A0B.4A1B0D.3A1b0C.3a1B0E.3a2B0A-21043-23410 4A3A0e.4A1B0C.4a3b0B.3A2B0D.4A3a0d.4a2A0E.4A2B0c.4A1A0b-02143-42310 4A2A0A.3A2A0c.3A2a0e.3a2A0C.3A1A0E.3A2B0d.4a3b0B.4a1B0D-02341-31024 4A1A0c.3A1B0B.4A2A0D.3a1A0A.3a2b0d.3A2a0C.4A1a0E.4a1B0b-01423-10423 4A3b0A.3A2B0c.4a2a0B.3A2A0E.4a3b0C.4a1B0b.4A1A0D.3a2b0d-01342-12430 4A2a0E.3A1b0A.3a2a0D.3A2A0c.3A2b0B.3A1B0e.3a2B0a.4a1B0C-02431-03124 4a3A0c.4a1B0C.4a3a0b.4A2b0d.3a2B0E.3A2a0D.4a1A0B.4A3A0A-10324-23410 4A2b0e.4A1a0b.3A2B0d.3a1B0C.3A1A0A.4A2B0B.4A1b0D.3a1a0c-01432-03241 3A1a0E.3a2b0B.3A2b0b.3a2A0d.3A1A0C.4a3A0a.4A2B0D.3a1a0e-32401-23140 4a3b0d.4a3B0C.3A2B0e.4A1b0c.4a1A0A.4A2B0D.4a2b0B.4A3B0b-01432-04312 4a2a0e.4a2B0C.4a3a0A.3A1a0E.4A3B0B.4A1a0d.4a2b0b.3a2A0D-01342-13240",
];
const FAKTOR = (z: string) => ({ Z: 100, E: 10, K: 1 } as Record<string, number>)[z] ?? 0, namen = (l: readonly number[]) => l.map(fadenName).join(", ");
function lies(t: string, level: Level): Fadenterm {
  return (t.match(/../g) ?? []).map(([h, z]) => { const gross = z.toUpperCase(), betrag = level === 1 ? FAKTOR(gross) : ("ABCDE".indexOf(gross) + 1) * 10; return [Number(h), z === gross ? betrag : -betrag]; });
}

function erzeuge(level: Level, rng: Rng): Draft {
  const [k, r, m] = pick(rng, LISTE[level - 1].split(" ")).split("-"), seite = coin(rng), kopf = coin(rng), zahlen = (t: string) => [...t].map(Number);
  const karten = shuffle(rng, k.split(".").map((t) => lies(t, level).map(([h, f]): [number, number] => [h, f * (seite && h % 2 ? -1 : 1) * (kopf ? -1 : 1)])));
  // gespiegelt tauschen links und rechts oder oben und unten; danach heißen die Fäden links wieder der Reihe nach A, B, C …
  const dreh = (l: number[]) => (kopf ? [...l].reverse() : l), alt = zahlen(r), links = dreh(seite ? alt : alt.map((_, i) => i)), rechts = dreh(seite ? alt.map((_, i) => i) : alt), neu = (l: number[]) => l.map((x) => links.indexOf(x)), n = links.length;
  const brett: FaedenBrett = { art: "faeden", karten, rechts: neu(rechts), ...(m ? { mitte: neu(dreh(zahlen(m))) } : {}) };
  // links von oben nach unten sortiert, dann bleibt nur die Auswahl
  const sortiert = karten.map((_, i) => i).sort((a, b) => ueber(karten[b], karten[a], "links")), alle = auswahlen(karten.length, n).map((w) => w.map((i) => sortiert[i])).filter((w) => ORTE.every((wo) => !verkehrt(brett, w.map((i) => karten[i]), wo)));
  const eigen = pick(rng, alle), terme = eigen.map((i) => karten[i]), { tipp, mehr } = teilTipp(rng, alle, eigen, (w): FaedenStand => ({ art: "faeden", plaetze: w }), (w) => w.map((c, i) => `bekommt Faden ${fadenName(i)} die Karte ${termText(karten[c])}`));
  return knobelAufgabe({
    frage: level === 3 ? "Jeder Faden ist ein Graph. Gib jedem die Karte, mit der weit links, bei x = 0 und weit rechts die Reihenfolge stimmt." : "Jeder Faden ist ein Graph. Gib jedem eine Karte, sodass die Fäden ganz weit links und ganz weit rechts so übereinanderliegen wie gezeigt.",
    regelzeile: "Ganz weit heißt: jenseits aller Kreuzungen.",
    brett, regeln: [{ r: "faeden.reihenfolge" }], loesung: { art: "faeden", plaetze: eigen }, formeln: true, ablauf: { dauer: 3.4 },
    tipps: [
      ["Welcher Faden liegt links ganz oben, und wo liegt er rechts? Was für ein Graph läuft so?", "Manche Karten fangen gleich an. Welche liegt weit draußen trotzdem höher, links und rechts?", "Die Mitte ist am leichtesten zu lesen. Was bleibt von einer Karte übrig, wenn x = 0 ist?"][level - 1],
      ["Weit draußen zählt zuerst die Hochzahl, dann der Faktor. Ist sie ungerade, liegt der Faden auf einer Seite oben, auf der anderen unten.", "Sind die vorderen Teile gleich, entscheidet der hintere. Ist seine Hochzahl ungerade, liegt links ein anderer Faden oben als rechts.", "Bei x = 0 zählt nur die Zahl ohne x. Ganz weit draußen entscheidet der erste Teil, in dem sich zwei Karten unterscheiden."][level - 1],
      tipp,
    ], ...mehr,
    weg: [
      { titel: "Weit draußen", text: "Weit draußen entscheidet bei zwei Fäden der höchste Teil, in dem sie sich unterscheiden. Bei gerader Hochzahl liegt derselbe Faden links und rechts oben, bei ungerader wechseln sie." },
      ...(level === 3 ? [{ titel: "Die Mitte", text: "In der Mitte ist x = 0. Dort bleibt nur die Zahl ohne x übrig." }] : []),
      { titel: "Die Karten", text: `So passt es:\n${terme.map((t, i) => `${fadenName(i)}: ${termText(t)}`).join("\n")}` },
      { titel: "Probe", text: `Von oben nach unten:\nlinks ${namen(reihenfolge(terme, "links"))}${level === 3 ? `\nMitte ${namen(reihenfolge(terme, "mitte"))}` : ""}\nrechts ${namen(reihenfolge(terme, "rechts"))}` },
    ],
    ueberraschung: ["Nicht jede Reihenfolge ist möglich: Aus A, B, C, D links kann bei ganzrationalen Funktionen rechts nie B, D, A, C werden.", "Von zwei Fäden mit gleichem vorderen Teil entscheidet weit draußen der hintere, auch wenn man ihn dort kaum noch sieht.", "Die Zahl ohne x bestimmt die ganze Mitte. Weit draußen zählt sie nur noch, wenn sonst alles gleich ist."][level - 1],
  });
}

export const faeden = raetselBlock("knobel-k11-endverhalten", erzeuge);
