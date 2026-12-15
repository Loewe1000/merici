/**
 * Klang der Musikwerkstatt: kleine Synthese mit WebAudio, keine Dateien.
 *
 * - Spieluhr: ein weicher Ton mit zwei leisen Obertönen, die schnell verklingen (wie ein Glockenspiel).
 * - Flöte: ein Sinuston mit etwas Atem und einem kaum hörbaren Vibrato.
 * - Trommeln: die große klingt tief und kurz, die kleine ist ein heller, kurzer Schlag.
 *
 * Die Lautstärke ist begrenzt: ein Kompressor und ein fester Höchstwert (`MASTER`) liegen vor dem Ausgang,
 * die Stufen 1 bis 5 liegen weit auseinander, aber nie über dem Höchstwert. Der AudioContext entsteht erst nach
 * einer Nutzeraktion (`entsperren`, Klick oder Taste), vorher bleibt alles stumm. Ton an oder stumm ist eine
 * Voreinstellung des Browsers (localStorage, in try/catch). Ohne Wahl auf dem Gerät gilt der Ton aus dem Konto („Mein Konto“,
 * Einstellungen für alle Fächer, Paket 17.5, kern/src/ui/geraetPrefs.ts), sonst „an“. Pegel bleibt ein Gerätewert.
 */
import { beiKontoTon, kontoTon } from "@schule/kern/src/ui/geraetPrefs";
import { pitchHz, type MusikInstrument, type MusikLane } from "../../../course/universes/musik";

const KEY = "nutrotto:musik:ton"; // Speicher-Schlüssel: alter Name aus Kompatibilität
/** Höchste Gesamtlautstärke vor dem Ausgang. */
export const MASTER = 0.3;
/** Regler „leise · mittel · laut“ vor dem Ausgang (Anteil an `MASTER`). */
export const PEGEL = [0.35, 0.65, 1];
const PEGEL_KEY = "nutrotto:musik:pegel"; // Speicher-Schlüssel: alter Name aus Kompatibilität
/** Lautstärkestufen 1 bis 5, Anteil an der Höchstlautstärke. */
export const STUFEN = [0.18, 0.32, 0.5, 0.72, 1];

export interface Treffer {
  lane: MusikLane;
  /** Ton: 0 bis 14. Trommel: 0 klein, 1 groß. */
  pitch: number;
  vel: number;
  inst: MusikInstrument;
  /** Länge der Note in Sekunden (die Spieluhr klingt von selbst ab). */
  dauer: number;
}

export interface Oberton {
  verhaeltnis: number;
  pegel: number;
  /** Zeit bis fast zur Stille in Sekunden. */
  abklingen: number;
}
/** Die Teiltöne eines Spieluhrtons: Grundton, Oktave, zwei Oktaven plus ein Hauch. Summe der Pegel höchstens 1,6. */
export const SPIELUHR: Oberton[] = [
  { verhaeltnis: 1, pegel: 1, abklingen: 1.3 },
  { verhaeltnis: 2, pegel: 0.45, abklingen: 0.55 },
  { verhaeltnis: 4.01, pegel: 0.12, abklingen: 0.22 },
];

export const stufe = (vel: number) => STUFEN[Math.min(5, Math.max(1, Math.round(vel))) - 1];

// ---------------------------------------------------------------- Ton an / stumm

/** Wahl auf diesem Gerät: true, false oder null (keine Wahl, dann gilt der Ton aus dem Konto) */
const lesen = (): boolean | null => {
  try {
    const wert = globalThis.localStorage?.getItem(KEY);
    return wert === "aus" ? false : wert === "an" ? true : null;
  } catch {
    return null;
  }
};
let geraet = lesen();
const tonAn = (): boolean => geraet ?? kontoTon() ?? true;
const leseStufe = (): number => {
  try {
    const wert = Number(globalThis.localStorage?.getItem(PEGEL_KEY));
    return wert >= 1 && wert <= 3 ? Math.round(wert) : 3;
  } catch {
    return 3;
  }
};
let pegelStufe = leseStufe();
export const getPegel = () => pegelStufe;
export function setPegel(stufeNeu: number) {
  pegelStufe = Math.min(3, Math.max(1, Math.round(stufeNeu)));
  try {
    globalThis.localStorage?.setItem(PEGEL_KEY, String(pegelStufe));
  } catch {
    /* ohne Speicher gilt die Wahl nur für diese Sitzung */
  }
  if (ausgang && ctx) ausgang.gain.setTargetAtTime(MASTER * PEGEL[pegelStufe - 1], ctx.currentTime, 0.02);
  hoerer.forEach((rufen) => rufen());
}
const hoerer = new Set<() => void>();
export const istTonAn = () => tonAn();
export function setTonAn(wert: boolean) {
  geraet = wert;
  try {
    globalThis.localStorage?.setItem(KEY, wert ? "an" : "aus");
  } catch {
    /* ohne Speicher gilt die Wahl nur für diese Sitzung */
  }
  if (!wert) alleStoppen();
  else entsperren();
  hoerer.forEach((hoerer) => hoerer());
}
export function beiTonWechsel(rufen: () => void) {
  hoerer.add(rufen);
  return () => void hoerer.delete(rufen);
}
// Ton aus dem Konto geändert (Anmelden, „Mein Konto“): wirkt nur ohne Wahl auf diesem Gerät
beiKontoTon(() => {
  if (geraet !== null) return;
  if (!tonAn()) alleStoppen();
  hoerer.forEach((rufen) => rufen());
});

// ---------------------------------------------------------------- Audiokette

type Kette = { ctx: AudioContext; bus: GainNode; rauschen: AudioBuffer };
let ctx: AudioContext | null = null;
let ausgang: GainNode | null = null;
let verdichter: DynamicsCompressorNode | null = null;
let bus: GainNode | null = null;
let rauschen: AudioBuffer | null = null;

function kontext(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor: typeof AudioContext | undefined =
    typeof window === "undefined" ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext);
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
    const kompressor = ctx.createDynamicsCompressor();
    kompressor.threshold.value = -20;
    kompressor.knee.value = 24;
    kompressor.ratio.value = 6;
    kompressor.attack.value = 0.003;
    kompressor.release.value = 0.2;
    ausgang = ctx.createGain();
    ausgang.gain.value = MASTER * PEGEL[pegelStufe - 1];
    verdichter = kompressor;
    kompressor.connect(ausgang);
    ausgang.connect(ctx.destination);
    // Eine Sekunde weißes Rauschen für Atem und Trommelfell.
    rauschen = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const daten = rauschen.getChannelData(0);
    for (let i = 0; i < daten.length; i++) daten[i] = Math.random() * 2 - 1;
  } catch {
    ctx = null;
  }
  return ctx;
}
function frischerBus(): Kette | null {
  const c = kontext();
  if (!c || !rauschen || !verdichter) return null;
  if (!bus) {
    bus = c.createGain();
    bus.gain.value = 1;
    bus.connect(verdichter);
  }
  return { ctx: c, bus, rauschen };
}

/** Nach einer Nutzeraktion aufrufen: legt den AudioContext an und lässt ihn laufen. */
export function entsperren() {
  if (!tonAn()) return;
  const c = kontext();
  if (c && c.state === "suspended") void c.resume().catch(() => undefined);
}
/** Hört auf die erste Aktion der Person (Klick, Taste, Berührung) und entsperrt dann den Ton. */
export function entsperrenBeiAktion(): () => void {
  if (typeof window === "undefined") return () => undefined;
  const los = () => entsperren();
  const arten = ["pointerdown", "keydown", "touchend"] as const;
  for (const art of arten) window.addEventListener(art, los, { capture: true });
  return () => {
    for (const art of arten) window.removeEventListener(art, los, { capture: true });
  };
}

/** Bricht alle geplanten und klingenden Töne ab. */
export function alleStoppen() {
  if (!ctx || !bus) return;
  const alt = bus;
  bus = null;
  try {
    alt.gain.cancelScheduledValues(ctx.currentTime);
    alt.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
  } catch {
    /* Kette schon abgebaut */
  }
  setTimeout(() => {
    try {
      alt.disconnect();
    } catch {
      /* schon getrennt */
    }
  }, 200);
}

// ---------------------------------------------------------------- Stimmen

function huelle(g: GainNode, t: number, spitze: number, abklingen: number, anstieg = 0.004) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(spitze, t + anstieg);
  g.gain.exponentialRampToValueAtTime(0.0001, t + anstieg + abklingen);
}

function spieluhr({ ctx: c, bus: b }: Kette, t: number, hz: number, pegel: number, dauer: number) {
  // Lange Töne klingen länger nach, damit man den Unterschied auch hört (bis fast doppelt so lang).
  const lang = Math.min(1.8, Math.max(1, dauer / 1.1));
  for (const teil of SPIELUHR) {
    const abklingen = teil.abklingen * lang;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "sine";
    o.frequency.value = hz * teil.verhaeltnis;
    huelle(g, t, pegel * teil.pegel * 0.6, abklingen);
    o.connect(g).connect(b);
    o.start(t);
    o.stop(t + abklingen + 0.1);
  }
}

function floete({ ctx: c, bus: b, rauschen: buffer }: Kette, t: number, hz: number, pegel: number, dauer: number) {
  const ende = t + Math.max(0.2, dauer);
  const o = c.createOscillator();
  const o2 = c.createOscillator();
  const g = c.createGain();
  const g2 = c.createGain();
  o.type = "sine";
  o2.type = "triangle";
  o.frequency.value = hz;
  o2.frequency.value = hz * 2;
  g2.gain.value = 0.08;
  // Ein Hauch Vibrato, der erst nach dem Anblasen einsetzt.
  const lfo = c.createOscillator();
  const lfoGain = c.createGain();
  lfo.frequency.value = 5;
  lfoGain.gain.setValueAtTime(0, t);
  lfoGain.gain.linearRampToValueAtTime(hz * 0.004, t + 0.35);
  lfo.connect(lfoGain);
  lfoGain.connect(o.frequency);
  lfoGain.connect(o2.frequency);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(pegel * 0.55, t + 0.05);
  g.gain.setValueAtTime(pegel * 0.5, Math.max(t + 0.06, ende - 0.1));
  g.gain.linearRampToValueAtTime(0.0001, ende + 0.08);
  o.connect(g);
  o2.connect(g2).connect(g);
  g.connect(b);
  // Atem: gefiltertes Rauschen, sehr leise.
  const atem = c.createBufferSource();
  const filter = c.createBiquadFilter();
  const ag = c.createGain();
  atem.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = hz * 2;
  filter.Q.value = 2;
  ag.gain.setValueAtTime(0.0001, t);
  ag.gain.linearRampToValueAtTime(pegel * 0.05, t + 0.03);
  ag.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
  atem.connect(filter).connect(ag).connect(b);
  for (const knoten of [o, o2, lfo]) {
    knoten.start(t);
    knoten.stop(ende + 0.12);
  }
  atem.start(t);
  atem.stop(t + 0.3);
}

function trommel({ ctx: c, bus: b, rauschen: buffer }: Kette, t: number, gross: boolean, pegel: number) {
  if (gross) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(52, t + 0.14);
    huelle(g, t, pegel * 0.95, 0.38, 0.003);
    o.connect(g).connect(b);
    o.start(t);
    o.stop(t + 0.5);
  }
  const n = c.createBufferSource();
  const f = c.createBiquadFilter();
  const g = c.createGain();
  n.buffer = buffer;
  f.type = gross ? "lowpass" : "bandpass";
  f.frequency.value = gross ? 500 : 2400;
  f.Q.value = gross ? 0.7 : 0.9;
  huelle(g, t, pegel * (gross ? 0.35 : 0.5), gross ? 0.05 : 0.11, 0.002);
  n.connect(f).connect(g).connect(b);
  n.start(t);
  n.stop(t + 0.2);
  if (!gross) {
    const o = c.createOscillator();
    const og = c.createGain();
    o.type = "triangle";
    o.frequency.value = 190;
    huelle(og, t, pegel * 0.3, 0.08, 0.002);
    o.connect(og).connect(b);
    o.start(t);
    o.stop(t + 0.15);
  }
}

/**
 * Spielt einen Ton oder Trommelschlag in `verzoegerung` Sekunden. Ohne Ton (stumm), ohne Entsperren
 * oder ohne WebAudio passiert nichts: Alles Wichtige zeigt auch die Notenrolle.
 */
export function spielen(treffer: Treffer, verzoegerung = 0, nochmal = true) {
  if (!tonAn()) return;
  const kette = frischerBus();
  if (!kette) return;
  if (kette.ctx.state !== "running") {
    // Der Ton läuft erst, wenn der Browser den Kontext freigibt: einmal abwarten, statt den ersten Ton zu verlieren.
    // Der Zeitpunkt bleibt dabei absolut: Dauert das Freigeben, rückt der Ton nicht samt Verzögerung nach hinten.
    const faellig = performance.now() + Math.max(0, verzoegerung) * 1000;
    if (nochmal)
      void kette.ctx.resume().then(() => spielen(treffer, Math.max(0, (faellig - performance.now()) / 1000), false), () => undefined);
    return;
  }
  const t = kette.ctx.currentTime + Math.max(0, verzoegerung) + 0.01;
  const pegel = stufe(treffer.vel);
  if (treffer.lane === "trommel") trommel(kette, t, treffer.pitch === 1, pegel);
  else if (treffer.inst === "floete") floete(kette, t, pitchHz(treffer.pitch), pegel, treffer.dauer);
  else spieluhr(kette, t, pitchHz(treffer.pitch), pegel, treffer.dauer);
}
