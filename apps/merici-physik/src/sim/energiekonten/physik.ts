// Energiekonten: dünne Schicht über den Szenen des Bewegungslabors (content/physik/sims). Eine Fahrt wird einmal in festen Schritten gerechnet und
// aufgezeichnet; eine Lage ist dann nur eine Schrittnummer (`tick`). So hängen alle Prüfungen allein vom Zustand ab und kommen aus der Simulation.
// Alle Energien in Kästchen: 1 Kästchen Höhe = 1 Kästchen Höhenenergie.
import type { SimZustand } from "../kern/typen";
import { KONTEN, KONTO_IDS, rundeZehntel, type KontenWerte, type KontoId } from "../../content/physik/konten";
import { createSim, type SceneId, type Sim } from "../../content/physik/sims";

export const SZENEN_LISTE: readonly { id: SceneId; name: string; umgebung: string }[] = [
  { id: "skatepark", name: "Skatepark", umgebung: "Bahn, Rollen und Luft" },
  { id: "pendel", name: "Fadenpendel", umgebung: "Faden, Aufhängung und Luft" },
  { id: "flummi", name: "Flummi", umgebung: "Ball, Boden und Luft" },
  { id: "trampolin", name: "Trampolin", umgebung: "Sprungtuch, Federn und Luft" },
  { id: "federpendel", name: "Federpendel", umgebung: "Feder und Luft" },
  { id: "achterbahn", name: "Achterbahn", umgebung: "Schienen, Räder und Luft" },
  { id: "kugelbahn", name: "Murmelbahn", umgebung: "Bahn, Murmel und Luft" },
];
export const S = { skatepark: 0, pendel: 1, flummi: 2, trampolin: 3, federpendel: 4, achterbahn: 5, murmelbahn: 6 } as const;
/** Szenen, in denen die Starthöhe wählbar ist (bei den anderen passen die Stellen nur zur festen Starthöhe) */
export const MIT_STARTHOEHE: number[] = [S.skatepark, S.pendel, S.achterbahn];

export const SCHRITT = 1 / 240;
const MAX_TICKS = 240 * 90;
export const PLAETZE = [1, 2, 3] as const;
export type Platz = (typeof PLAETZE)[number];
const BIT: Record<KontoId, number> = { H: 1, B: 2, S: 4, C: 8, T: 16 };
export const ALLE_VERDECKT = 31;
export const verdeckt = (...ids: KontoId[]): number => ids.reduce((a, id) => a + BIT[id], 0);

export interface EkZustand extends SimZustand {
  szene: number; start: number; umgebung: boolean; sockel: boolean; batterie: boolean;
  /** Lage: Nummer des Rechenschritts seit dem Start */
  tick: number;
  /** Die Szene läuft gerade (dann gibt es keine Lage zum Prüfen) */
  laeuft: boolean;
  /** Bitmaske der Konten, die die Anzeige mit „?“ verdeckt */
  verdeckt: number;
  /** Plätze für eigene Säulen: 0 = keiner, sonst 10 · (Nummer der Stelle ab 1) + Durchgang */
  p1: number; p2: number; p3: number;
  /** Summe unter den eigenen Säulen zeigen */
  summe: boolean;
  messen: boolean;
  /** Bedienung: Szene, Starthöhe, Umgebung und Kasten wählbar */
  zSzene: boolean; zStart: boolean; zUmgebung: boolean; zKasten: boolean;
}

export const saeulenId = (konto: KontoId, platz: Platz): string => `${konto.toLowerCase()}${platz}`;
/** Kennung eines Platzes: Stelle (Index ab 0) und der wievielte Durchgang */
export const platzCode = (stelle: number, durchgang = 1): number => 10 * (stelle + 1) + durchgang;
export const SAEULEN_IDS: string[] = PLAETZE.flatMap((p) => KONTO_IDS.map((k) => saeulenId(k, p)));

export const START: EkZustand = {
  szene: 0, start: 8, umgebung: false, sockel: true, batterie: true, tick: 0, laeuft: false, verdeckt: 0, p1: 0, p2: 0, p3: 0,
  summe: true, messen: true, zSzene: true, zStart: true, zUmgebung: true, zKasten: true,
  ...Object.fromEntries(SAEULEN_IDS.map((id) => [id, 0])),
};

const zahl = (v: unknown, standard: number, min: number, max: number, schritt: number): number => {
  const x = typeof v === "number" && Number.isFinite(v) ? v : standard;
  return Math.min(max, Math.max(min, Math.round(x / schritt) * schritt));
};
const PLATZ_MAX = 69;
const BEREICH: Record<string, [number, number, number]> = {
  szene: [0, SZENEN_LISTE.length - 1, 1], start: [1, 9, 0.5], tick: [0, MAX_TICKS, 1], verdeckt: [0, ALLE_VERDECKT, 1], p1: [0, PLATZ_MAX, 1], p2: [0, PLATZ_MAX, 1], p3: [0, PLATZ_MAX, 1],
};

export function normalisiere(z: Partial<SimZustand>): EkZustand {
  const out: SimZustand = {};
  for (const [id, standard] of Object.entries(START)) {
    const v = z[id];
    out[id] = typeof standard === "boolean" ? (typeof v === "boolean" ? v : standard) : zahl(v, standard, ...(BEREICH[id] ?? [0, 15, 0.5]));
  }
  if (out.szene === S.achterbahn) out.start = Math.max(3, out.start as number);
  else out.start = Math.min(8, out.start as number);
  // Die Murmelbahn gibt es nur wie in echt
  if (out.szene === S.murmelbahn) out.umgebung = true;
  return out as EkZustand;
}

/** Welche Fahrt gehört zum Zustand? (gleiche Kennung = gleiche Aufzeichnung) */
export const fahrtKennung = (z: EkZustand): string => [z.szene, MIT_STARTHOEHE.includes(z.szene) ? z.start : 8, z.umgebung, z.szene === S.murmelbahn && z.batterie].join("|");

/** Szene bauen, an den Start gestellt; jede Stelle zählt bei jedem Durchgang (sonst verlangt die Szene beim ersten Mal die feste Reihenfolge) */
export function baueSim(z: EkZustand): Sim {
  const sim = createSim(SZENEN_LISTE[z.szene]!.id, {
    friction: z.umgebung,
    ...(MIT_STARTHOEHE.includes(z.szene) ? { startHeight: z.start } : {}),
    ...(z.szene === S.murmelbahn ? { battery: z.batterie, inside: z.sockel } : {}),
  });
  sim.durchlaufFertig = true;
  return sim;
}
/** Szene zurück an den Start (gleiche Zählung wie `baueSim`) */
export const aufAnfang = (sim: Sim): void => { sim.reset(); sim.durchlaufFertig = true; };

/** Halt der Fahrt: eine Stelle der Szene oder ein Umkehrpunkt ohne Stelle (`stelle` −1) */
export interface Halt { tick: number; stelle: number; durchgang: number; umkehr: boolean }
export interface Fahrt {
  stellen: { name: string; text: string }[];
  konten: KontoId[];
  skala: number;
  /** letzter Schritt der Aufzeichnung */
  ende: number;
  /** Ohne Umgebung: Die Bewegung wiederholt sich, nach `ende` geht es von vorn los */
  schleife: boolean;
  halte: Halt[];
  gesamt: number;
  /** ab diesem Schritt ist der Wagen aus dem Looping gefallen */
  absturz: number | null;
  /** am Ende steht alles still */
  ruht: boolean;
  werte(tick: number): Record<KontoId, number>;
}

function zeichneAuf(z: EkZustand): Fahrt {
  const sim = baueSim(z);
  sim.heizAn = false;
  const spalten = Object.fromEntries(KONTO_IDS.map((k) => [k, [] as number[]])) as Record<KontoId, number[]>;
  const merke = () => { const e = sim.energien(); for (const k of KONTO_IDS) spalten[k].push(Math.max(0, e[KONTEN[k].sim] ?? 0)); };
  merke();
  const start = sim.objektOrt() as { x: number; y: number };
  const halte: Halt[] = [{ tick: 0, stelle: 0, durchgang: 1, umkehr: false }];
  const zaehler = new Map<number, number>([[0, 1]]);
  let ende = 0, schleife = false, absturz: number | null = null;
  const H = spalten.H, B = spalten.B;
  for (let i = 1; i <= MAX_TICKS; i++) {
    const hit = sim.schritt(SCHRITT, true);
    merke();
    ende = i;
    if (absturz === null && sim.phase === "absturz") absturz = i;
    // Umkehrpunkt: höchster Punkt, an dem (fast) keine Bewegungsenergie mehr da ist
    const umkehr = absturz === null && i > 2 && H[i - 1]! > 0.3 && H[i - 1]! >= H[i - 2]! && H[i - 1]! >= H[i]! && (H[i - 1]! > H[i - 2]! || H[i - 1]! > H[i]!) && B[i - 1]! < 0.15;
    if (hit !== null && hit >= 0) {
      const n = (zaehler.get(hit) ?? 0) + 1;
      zaehler.set(hit, n);
      halte.push({ tick: i, stelle: hit, durchgang: n, umkehr: B[i]! < 0.15 && H[i]! > 0.3 });
    } else if (umkehr && i - 1 - halte.at(-1)!.tick > 3) halte.push({ tick: i - 1, stelle: -1, durchgang: 0, umkehr: true });
    if (!z.umgebung && halte.at(-1)!.umkehr && i - halte.at(-1)!.tick < 2) {
      const ort = sim.objektOrt() as { x: number; y: number };
      if (Math.hypot(ort.x - start.x, ort.y - start.y) < 0.3) { schleife = true; break; }
    }
    if (sim.fertig) break;
    // Ohne Umgebung endet die Fahrt beim Herausfallen kurz vor dem Boden: Das Konto T gibt es dort noch nicht
    if (absturz !== null && !z.umgebung && spalten.T[i]! > 1e-6) { for (const k of KONTO_IDS) spalten[k].pop(); ende = i - 1; break; }
  }
  const gesamt = KONTO_IDS.reduce((a, k) => a + spalten[k][0]!, 0);
  const da = new Set(sim.konten as string[]);
  return {
    stellen: sim.marken.map((m) => ({ name: m.name, text: m.text })), konten: KONTO_IDS.filter((k) => da.has(KONTEN[k].sim)), skala: sim.skala,
    ende, schleife, halte, gesamt, absturz, ruht: !!sim.fertig,
    werte: (tick) => { const i = Math.min(ende, Math.max(0, tick)); return Object.fromEntries(KONTO_IDS.map((k) => [k, spalten[k][i]!])) as Record<KontoId, number>; },
  };
}

const speicher = new Map<string, Fahrt>();
export function fahrt(z: EkZustand): Fahrt {
  const k = fahrtKennung(z);
  let f = speicher.get(k);
  if (!f) {
    // wenige Fahrten behalten (die Starthöhe erzeugt beim Ziehen viele)
    if (speicher.size >= 12) speicher.delete(speicher.keys().next().value!);
    speicher.set(k, (f = zeichneAuf(z)));
  }
  return f;
}

/** Halt genau an dieser Lage (sonst null) */
export const haltBei = (f: Fahrt, tick: number): Halt | null => f.halte.find((h) => h.tick === tick) ?? null;
/** nächster Halt nach dieser Lage; bei einer Schleife beginnt es von vorn */
export const naechsterHalt = (f: Fahrt, tick: number): number => f.halte.find((h) => h.tick > tick)?.tick ?? (f.schleife ? 0 : f.ende);

/** Konten, die im Zustand vorkommen: thermische Energie nur mit Umgebung, bei der geschlossenen Murmelbahn nur Höhe und Bewegung */
export function kontenVon(z: EkZustand): KontoId[] {
  const f = fahrt(z);
  if (z.szene === S.murmelbahn && !z.sockel) return ["H", "B"];
  return f.konten.filter((k) => k !== "T" || z.umgebung);
}

export interface PlatzInfo { platz: Platz; stelle: number; durchgang: number; tick: number; name: string; soll: Record<KontoId, number> }
/** Platz für eigene Säulen: welche Stelle, welcher Durchgang und die Energien der Simulation dort (null: keiner, oder die Stelle wird so oft nicht erreicht) */
export function platzInfo(z: EkZustand, platz: Platz): PlatzInfo | null {
  const code = z[`p${platz}`] as number;
  if (!code) return null;
  const stelle = Math.floor(code / 10) - 1, durchgang = code % 10;
  const f = fahrt(z);
  const halt = f.halte.find((h) => h.stelle === stelle && h.durchgang === durchgang);
  if (!halt) return null;
  return { platz, stelle, durchgang, tick: halt.tick, name: f.stellen[stelle]!.name, soll: f.werte(halt.tick) };
}
export const eigeneSaeulen = (z: EkZustand, platz: Platz): KontenWerte => Object.fromEntries(kontenVon(z).map((k) => [k, z[saeulenId(k, platz)] as number]));

/** So weit darf eine Säule daneben liegen: Eingestellt werden halbe Kästchen, die Simulation liefert mit Umgebung auch 7,6 */
export const SAEULEN_TOL = 0.35;
export const LAGE = { laeuft: "läuft", zwischen: "zwischen" } as const;

export function kennzahlen(z: EkZustand): Record<string, number | string | boolean> {
  const f = fahrt(z);
  const out: Record<string, number | string | boolean> = { szene: SZENEN_LISTE[z.szene]!.id, start: z.start, umgebung: z.umgebung, batterie: z.batterie, sockel: z.sockel };
  const tick = Math.min(z.tick, f.ende);
  const halt = haltBei(f, tick);
  out.stelle = z.laeuft ? LAGE.laeuft : halt && halt.stelle >= 0 ? f.stellen[halt.stelle]!.name : LAGE.zwischen;
  if (!z.laeuft) {
    const w = f.werte(tick);
    for (const k of KONTO_IDS) out[k] = rundeZehntel(w[k]);
    out.steht = true;
    out.durchgang = halt?.durchgang ?? 0;
    // „fast oben“ zählt auch: Wer mit der Hand anhält, trifft den Umkehrpunkt selten auf den Schritt genau
    out.umkehr = tick > 0 && f.halte.some((h) => h.umkehr && Math.abs(h.tick - tick) <= 14);
    out.ruhe = f.ruht && tick >= f.ende;
    out.spruenge = f.konten.includes("S") ? f.halte.filter((h) => h.stelle === 3 && h.tick < tick).length : 0;
    const oben = f.halte.find((h) => h.stelle === 2);
    out.looping = z.szene === S.achterbahn && !!oben && tick >= oben.tick && (f.absturz === null || tick < f.absturz);
  }
  for (const p of PLAETZE) {
    const info = platzInfo(z, p);
    if (!info) continue;
    const ids = kontenVon(z), eigene = eigeneSaeulen(z, p);
    const summe = ids.reduce((a, k) => a + eigene[k]!, 0) - Math.round(ids.reduce((a, k) => a + info.soll[k], 0) * 2) / 2;
    // Eine Zahl, solange die Zahl der Kästchen nicht stimmt (so viele zu viel oder zu wenig), sonst 0 oder „falsch verteilt“: je Platz genau eine Meldung
    out[`saeulen${p}`] = summe !== 0 || ids.every((k) => Math.abs(eigene[k]! - info.soll[k]) <= SAEULEN_TOL) ? summe : "falsch verteilt";
  }
  return out;
}

/** Schrittnummer der ersten Lage, für die `passt` gilt (für Musterlösungen und Tests) */
export function tickBei(teil: Partial<SimZustand>, passt: (w: Record<KontoId, number>, tick: number, f: Fahrt) => boolean): number {
  const f = fahrt(normalisiere(teil));
  for (let i = 0; i <= f.ende; i++) if (passt(f.werte(i), i, f)) return i;
  return -1;
}
export function tickAnStelle(teil: Partial<SimZustand>, stelle: number, durchgang = 1): number {
  return fahrt(normalisiere(teil)).halte.find((h) => h.stelle === stelle && h.durchgang === durchgang)?.tick ?? -1;
}
