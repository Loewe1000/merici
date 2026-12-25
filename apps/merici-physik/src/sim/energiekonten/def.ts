// Beschreibung der Energiekonten-Simulation für den Baukasten: Bedienung (Szene, Starthöhe, Umgebung, Kasten der Murmelbahn), Messspalten, Auswertung.
// Es gibt keine 3D-Bühne: Szene und Säulen zeichnet panel.tsx.
import { KONTO_IDS } from "../../content/physik/konten";
import type { MessErgebnis, ReglerDef, SimDef } from "../kern/typen";
import { ALLE_VERDECKT, MIT_STARTHOEHE, PLAETZE, S, START, SZENEN_LISTE, fahrt, haltBei, kennzahlen, normalisiere, type EkZustand } from "./physik";

const de = (v: number) => String(v).replace(".", ",");
const verborgen = (id: string, name: string, max: number, schritt = 1): ReglerDef => ({ id, art: "regler", name, min: 0, max, schritt, versteckt: true });
const verborgenerSchalter = (id: string, name: string): ReglerDef => ({ id, art: "schalter", name, versteckt: true });
const KONTO_NAME = { H: "Höhenenergie", B: "Bewegungsenergie", S: "Spannenergie", C: "chemische Energie", T: "thermische Energie" } as const;

export const EK_REGLER: ReglerDef[] = [
  { id: "szene", art: "wahl", name: "Szene", optionen: SZENEN_LISTE.map((s, i) => ({ wert: i, name: s.name })), wenn: { id: "zSzene", in: [1] } },
  { id: "start", art: "regler", name: "Starthöhe", einheit: "Kästchen", min: 1, max: 9, schritt: 0.5, stellen: 1, wenn: [{ id: "zStart", in: [1] }, { id: "szene", in: MIT_STARTHOEHE }] },
  { id: "umgebung", art: "schalter", name: "Umgebung", an: "mit (wie in echt)", aus: "ohne", wenn: [{ id: "zUmgebung", in: [1] }, { id: "szene", in: [0, 1, 2, 3, 4, 5] }] },
  { id: "sockel", art: "schalter", name: "Kasten unter der Bahn", kurz: "Kasten", an: "offen", aus: "zu", wenn: [{ id: "zKasten", in: [1] }, { id: "szene", in: [S.murmelbahn] }] },
  { id: "batterie", art: "schalter", name: "Batterie", an: "eingelegt", aus: "herausgenommen", wenn: [{ id: "zKasten", in: [1] }, { id: "szene", in: [S.murmelbahn] }, { id: "sockel", in: [1] }] },
  // Lage und eigene Säulen stellt das Kind in der Anzeige ein, die übrigen Größen legt das Level fest
  verborgen("tick", "Lage", 21600),
  verborgenerSchalter("laeuft", "Szene läuft"),
  verborgen("verdeckt", "Verdeckte Konten", ALLE_VERDECKT),
  ...PLAETZE.map((p) => verborgen(`p${p}`, `Platz ${p}`, 69)),
  verborgenerSchalter("summe", "Summe zeigen"),
  verborgenerSchalter("messen", "Messtabelle"),
  verborgenerSchalter("zSzene", "Szene wählbar"),
  verborgenerSchalter("zStart", "Starthöhe wählbar"),
  verborgenerSchalter("zUmgebung", "Umgebung wählbar"),
  verborgenerSchalter("zKasten", "Kasten wählbar"),
  ...PLAETZE.flatMap((p) => KONTO_IDS.map((k) => verborgen(`${k.toLowerCase()}${p}`, `${KONTO_NAME[k]}, Diagramm ${p}`, 15, 0.5))),
];

/** Lage in Worten */
export function lageText(z: EkZustand): string {
  const f = fahrt(z);
  const halt = haltBei(f, Math.min(z.tick, f.ende));
  if (halt && halt.stelle >= 0) return `Stelle ${f.stellen[halt.stelle]!.name}`;
  return halt?.umkehr ? "am Umkehrpunkt" : f.ruht && z.tick >= f.ende ? "am Ende" : "zwischen zwei Stellen";
}

/** Messspalte „Stelle“: 10 · Szene + Nummer der Stelle, in der Tabelle steht der Name aus dem Bild */
const stellenName = (ort: number): string => fahrt(normalisiere({ szene: Math.floor(ort / 10) })).stellen[ort % 10]?.name ?? "";

function messen(roh: EkZustand): MessErgebnis {
  const z = normalisiere(roh);
  if (z.laeuft) return { ok: false, grund: "Halte die Szene zuerst an." };
  const f = fahrt(z);
  const halt = haltBei(f, Math.min(z.tick, f.ende));
  if (!halt || halt.stelle < 0) return { ok: false, grund: "Miss genau an einer Stelle. Der Knopf „Nächste Stelle“ bringt dich hin." };
  const w = f.werte(halt.tick);
  return { ok: true, werte: { ort: 10 * z.szene + halt.stelle, n: halt.durchgang, H: w.H, B: w.B, T: w.T } };
}

export const ENERGIEKONTEN: SimDef = {
  id: "energiekonten",
  titel: "Energiekonten",
  kuerzel: "E7",
  regler: EK_REGLER,
  spalten: [
    { id: "ort", symbol: "Stelle", tex: "\\text{Stelle}", name: "Stelle in der Szene", einheit: "", faktor: 1, stellen: 0, text: stellenName },
    { id: "n", symbol: "Mal", tex: "\\text{Mal}", name: "Zum wievielten Mal an dieser Stelle", einheit: "", faktor: 1, stellen: 0 },
    { id: "H", symbol: "H", name: "Höhenenergie in Kästchen", einheit: "", faktor: 1, stellen: 1 },
    { id: "B", symbol: "B", name: "Bewegungsenergie in Kästchen", einheit: "", faktor: 1, stellen: 1 },
    { id: "T", symbol: "T", name: "thermische Energie in Kästchen", einheit: "", faktor: 1, stellen: 1 },
  ],
  ansichten: [{ id: "vorn", name: "Ansicht" }],
  messbar: (z) => z.messen === true,
  auswertungen: [{
    id: "T-n",
    titel: "$T$ gegen Durchgang",
    hinweis: "Jeder Punkt ist eine Messung: nach rechts der Durchgang, nach oben die thermische Energie $T$ in Kästchen.",
    x: { symbol: "Durchgang", tex: "\\text{Durchgang}", einheit: "", faktor: 1 },
    y: { symbol: "T", einheit: "", faktor: 1 },
    modell: "punkte",
    konstant: ["ort", "start"],
    punkte: (zeilen) => zeilen.map((z) => [z.werte.n!, z.werte.T!] as [number, number]),
  }],
  kartenZusammen: true,
  start: START,
  normalisiere,
  messen: (z) => messen(z as EkZustand),
  aufbau: (z) => `${String(z.szene)}|${String(z.umgebung)}`,
  doppelt: (_z, tab, m) => (tab.zeilen.some((x) => x.werte.ort === m.ort && x.werte.n === m.n && Math.abs(x.werte.H! + x.werte.B! + x.werte.T! - m.H! - m.B! - m.T!) < 0.05) ? "Diese Messung steht schon in der Tabelle. Geh weiter zum nächsten Durchgang." : null),
  kennzahlen: (z) => kennzahlen(normalisiere(z)),
  erklaerung: {
    titel: "Was zeigen die Säulen?",
    absaetze: [
      "Jede Säule ist ein Energiekonto. Gezählt wird in Kästchen: Eine Höhe von 1 Kästchen gibt 1 Kästchen Höhenenergie.",
      "Ohne Umgebung ist ein gedachter Versuch ohne Reibung und ohne Luft. Mit Umgebung läuft es wie in echt.",
    ],
  },
  status: (roh) => {
    const z = normalisiere(roh);
    const s = SZENEN_LISTE[z.szene]!;
    const hoehe = MIT_STARTHOEHE.includes(z.szene) ? `, Start ${de(z.start)} Kästchen hoch` : "";
    return `${s.name}${hoehe}, ${z.umgebung ? "mit" : "ohne"} Umgebung.`;
  },
};
