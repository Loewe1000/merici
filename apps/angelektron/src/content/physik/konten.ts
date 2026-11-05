// Energiekonten (Säulen): Konten, Farben und Rechenhilfen. Farben und Namen aus dem Bewegungslabor (gleicher Autor) bzw.
// den Arbeitsblättern (MATERIAL-ENERGIE-7.md 4.2). Alle Werte in Kästchen (Einheit der Skala, nicht Joule).
import type { Energien } from "./sims/basis";

export const KONTO_IDS = ["H", "B", "S", "C", "T"] as const;
export type KontoId = (typeof KONTO_IDS)[number];

export interface KontoInfo {
  id: KontoId;
  /** Fachwort im Unterricht (klein geschrieben, wie im Satz) */
  name: string;
  /** Linienfarbe (Oberkante der Säule, Buchstabe) */
  farbe: string;
  /** Füllfarbe */
  hell: string;
  /** Schlüssel in den Energien der Simulation */
  sim: keyof Energien;
}

export const KONTEN: Record<KontoId, KontoInfo> = {
  H: { id: "H", name: "Höhenenergie", farbe: "#1f4fb5", hell: "#5b8ff0", sim: "hoehe" },
  B: { id: "B", name: "Bewegungsenergie", farbe: "#c77800", hell: "#ffb52e", sim: "bewegung" },
  S: { id: "S", name: "Spannenergie", farbe: "#7a2fa8", hell: "#b67be0", sim: "spann" },
  C: { id: "C", name: "chemische Energie", farbe: "#1e7d3a", hell: "#4cc46c", sim: "chemisch" },
  T: { id: "T", name: "thermische Energie", farbe: "#b3261e", hell: "#ef5b4c", sim: "thermisch" },
};

/** Werte je Konto (fehlende Konten = 0) */
export type KontenWerte = Partial<Record<KontoId, number>>;

/** Rundung auf Zehntel (Werte wie 7,6 und 0,4; vermeidet 0,30000000000000004) */
export const rundeZehntel = (v: number) => Math.round(v * 10 + 1e-9) / 10;

/** Zahl mit Komma wie im Unterricht („7,6“), ganze Zahlen ohne Komma */
export const kaestchenText = (v: number) => String(rundeZehntel(v)).replace(".", ",");

/** Zahl mit Komma und immer genau einer Nachkommastelle („8,0“, „7,6“): mitlaufende Konten der Simulation */
export const kaestchenGenau = (v: number) => rundeZehntel(v).toFixed(1).replace(".", ",");

/** Summe aller Konten */
export const kontenSumme = (werte: KontenWerte) => rundeZehntel(KONTO_IDS.reduce((sum, id) => sum + (werte[id] ?? 0), 0));

/** Energien der Simulation → Konten auf Zehntel gerundet (die genauen Zahlen der Arbeitsblätter, z. B. 7,6 und 0,4) */
export function kontenGenau(e: Energien, konten: readonly KontoId[]): KontenWerte {
  const out: KontenWerte = {};
  for (const id of konten) out[id] = rundeZehntel(Math.max(0, e[KONTEN[id].sim] ?? 0));
  return out;
}

/**
 * Auf ganze und halbe Kästchen gerundet, SO dass die Summe erhalten bleibt: Alle Konten außer `rest` werden auf Halbe gerundet,
 * `rest` ist der Rest zur Summe `total`. Aufrunden darf die Summe nicht über `total` heben (sonst käme z. B. 8,5 heraus): dann
 * wird das am stärksten aufgerundete Konto um ein Halbes zurückgenommen. Rundet man jede Säule für sich, schwankt die Summe
 * (z. B. 7,9 oder 8,1); so nie.
 */
export function halbeMitSumme(werte: KontenWerte, total: number, rest: KontoId = "T"): KontenWerte {
  const out: KontenWerte = {};
  let sum = 0;
  for (const id of KONTO_IDS) {
    const v = werte[id];
    if (v === undefined || id === rest) continue;
    out[id] = Math.round(v * 2) / 2;
    sum += out[id]!;
  }
  while (sum > total + 1e-9) {
    let worst: KontoId | null = null, diff = 0;
    for (const id of KONTO_IDS) { const v = werte[id]; if (v === undefined || id === rest || (out[id] ?? 0) < 0.5) continue; const d = (out[id] ?? 0) - v; if (d > diff || worst === null) { worst = id; diff = d; } }
    if (worst === null) break;
    out[worst] = (out[worst] ?? 0) - 0.5; sum -= 0.5;
  }
  if (werte[rest] !== undefined) out[rest] = Math.max(0, Math.round((total - sum) * 10) / 10);
  return out;
}

/**
 * Auf ganze und halbe Kästchen gerundet, Summe genau `total` (ohne ein Konto als Rest auszuzeichnen): Jedes Konto wird auf ein
 * halbes Kästchen abgerundet, die fehlenden halben Kästchen bekommen die Konten mit dem größten abgeschnittenen Rest. So ändert
 * sich kein Konto um mehr als ein halbes Kästchen, genaue Werte (4, 3,5) bleiben, und ein leeres Konto (T vor der Reibung) bleibt leer.
 */
export function halbeVerteilt(werte: KontenWerte, total: number): KontenWerte {
  const ids = KONTO_IDS.filter((id) => werte[id] !== undefined);
  const halb = ids.map((id) => Math.max(0, werte[id]!) * 2);
  const boden = halb.map((x) => Math.floor(x + 1e-9));
  let fehlt = Math.round(total * 2) - boden.reduce((a, b) => a + b, 0);
  const reihe = ids.map((_, i) => i).sort((a, b) => (halb[b] - boden[b]) - (halb[a] - boden[a]) || a - b);
  for (let k = 0; fehlt > 0 && k < reihe.length; k++, fehlt--) boden[reihe[k]]++;
  return Object.fromEntries(ids.map((id, i) => [id, boden[i] / 2]));
}

/** Konten in der üblichen Reihenfolge H B S C T (die Reihenfolge der Schlüssel zählt im Fingerabdruck der Aufgaben) */
export const kontenGeordnet = (werte: KontenWerte): KontenWerte =>
  Object.fromEntries(KONTO_IDS.filter((id) => werte[id] !== undefined).map((id) => [id, werte[id]]));

/**
 * Energien der Simulation → Konten für die Anzeige: nur ganze und halbe Kästchen, die Summe aller gezeigten Konten ist an jeder
 * Stelle und zu jeder Zeit dieselbe (auf Halbe gerundete Gesamtenergie, z. B. 8). Der Rest zur Summe steht im Konto T (wenn
 * gezeigt), sonst in B. Szenen mit einmaligem Ablauf (Bogenschuss …, `verteilt`) runden nach dem Verfahren der größten Reste (`halbeVerteilt`).
 */
export function kontenAusEnergien(e: Energien, konten: readonly KontoId[], verteilt = false): KontenWerte {
  const genau: KontenWerte = {};
  for (const id of konten) genau[id] = Math.max(0, e[KONTEN[id].sim] ?? 0);
  const total = Math.round(2 * konten.reduce((sum, id) => sum + (genau[id] ?? 0), 0)) / 2;
  if (verteilt) return kontenGeordnet(halbeVerteilt(genau, total));
  return kontenGeordnet(halbeMitSumme(genau, total, konten.includes("T") ? "T" : konten.includes("B") ? "B" : konten[konten.length - 1]));
}

/**
 * Energien der Simulation → Konten für die mitlaufende Anzeige: auf Zehntel gerundet, die Säulen bewegen sich dadurch fast stetig, die Summe
 * ist trotzdem immer die auf Zehntel gerundete Gesamtenergie (Verfahren der größten Reste). Ein leeres Konto (T vor der Reibung) bleibt leer.
 */
export function kontenLive(e: Energien, konten: readonly KontoId[]): KontenWerte {
  const ids = KONTO_IDS.filter((id) => konten.includes(id));
  const genau = ids.map((id) => Math.max(0, e[KONTEN[id].sim] ?? 0) * 10);
  const boden = genau.map((x) => Math.floor(x + 1e-9));
  let fehlt = Math.round(genau.reduce((a, b) => a + b, 0)) - boden.reduce((a, b) => a + b, 0);
  const reihe = ids.map((_, i) => i).sort((a, b) => (genau[b] - boden[b]) - (genau[a] - boden[a]) || a - b);
  for (let k = 0; fehlt > 0 && k < reihe.length; k++, fehlt--) boden[reihe[k]]++;
  return Object.fromEntries(ids.map((id, i) => [id, boden[i] / 10]));
}
