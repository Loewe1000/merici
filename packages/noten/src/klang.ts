/**
 * Klang für Musik-Aufgaben: kleine Synthese mit Web Audio, keine Dateien, kein Netz.
 *
 * - Der AudioContext entsteht erst nach einer Nutzeraktion (`entsperren`), so verlangt es Safari.
 * - Klavierähnlicher Ton: einige Teiltöne mit schnellem Anschlag und Abklingen (Prototyp; später Samples).
 * - Klick für das Metronom, betont und unbetont.
 * - Audio-Sitzung (`navigator.audioSession.type`, Safari ab iOS 17): „playback“ soll auch bei eingeschaltetem
 *   Stummschalter klingen, „ambient“ folgt dem Schalter. Ob das auf den Schul-iPads greift, prüft die Testseite.
 * - Alles läuft über einen Kompressor und einen festen Höchstpegel (`MASTER`), damit es im Klassenraum nie laut wird.
 */

export const MASTER = 0.3;

let ctx: AudioContext | null = null;
let ausgang: GainNode | null = null;

type Sitzung = "auto" | "playback" | "ambient" | "transient" | "transient-solo" | "play-and-record";
interface AudioSession {
  type: Sitzung;
}
const sitzung = (): AudioSession | undefined => (navigator as unknown as { audioSession?: AudioSession }).audioSession;

export const sitzungVerfuegbar = () => !!sitzung();
export const sitzungTyp = () => sitzung()?.type ?? null;
export function setzeSitzung(typ: Sitzung) {
  const s = sitzung();
  if (s) s.type = typ;
}

export const kontext = () => ctx;

/** Muss aus einem Klick oder einer Berührung heraus aufgerufen werden. */
export function entsperren(): AudioContext {
  if (!ctx) {
    if (sitzung() && sitzung()!.type === "auto") setzeSitzung("playback");
    ctx = new AudioContext({ latencyHint: "interactive" });
    const komp = ctx.createDynamicsCompressor();
    komp.threshold.value = -18;
    komp.ratio.value = 4;
    ausgang = ctx.createGain();
    ausgang.gain.value = MASTER;
    ausgang.connect(komp).connect(ctx.destination);
    // stiller Puffer: weckt die Ausgabe auf älteren iOS-Versionen
    const leer = ctx.createBuffer(1, 1, ctx.sampleRate);
    const q = ctx.createBufferSource();
    q.buffer = leer;
    q.connect(ctx.destination);
    q.start();
  }
  if (ctx.state !== "running") void ctx.resume();
  return ctx;
}

export const frequenzVon = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

const TEILTOENE = [
  { f: 1, pegel: 1, abklingen: 1.6 },
  { f: 2, pegel: 0.5, abklingen: 0.9 },
  { f: 3, pegel: 0.22, abklingen: 0.5 },
  { f: 4, pegel: 0.12, abklingen: 0.3 },
  { f: 5.02, pegel: 0.05, abklingen: 0.18 },
];

/** Läuft der Kontext? „interrupted“ (Anruf, Sperre) und „suspended“ zählen als nein. */
export const laeuft = () => ctx?.state === "running";

/**
 * Führt `tun` aus, sobald der Kontext läuft. Läuft er noch nicht (erste Berührung, nach einer Unterbrechung),
 * wird erst `resume()` abgewartet: sonst würden Töne auf einer stehenden Uhr geplant und später gebündelt klingen.
 */
export function wennBereit(tun: (c: AudioContext) => void) {
  const c = entsperren();
  if (c.state === "running") tun(c);
  else
    c.resume().then(
      () => {
        if (c.state === "running") tun(c);
      },
      () => {},
    );
}

/** Klavierähnlicher Ton. `nach`: Verzögerung in Sekunden ab jetzt (Standard: sofort). */
export function spieleTon(midi: number, opts: { dauer?: number; pegel?: number; nach?: number } = {}) {
  wennBereit((c) => ton(c, midi, opts));
}

function ton(c: AudioContext, midi: number, opts: { dauer?: number; pegel?: number; nach?: number }) {
  const t0 = c.currentTime + (opts.nach ?? 0);
  const dauer = opts.dauer ?? 1.4;
  const pegel = (opts.pegel ?? 0.8) / 1.9;
  const f0 = frequenzVon(midi);
  // hohe Töne klingen schneller ab
  const kurz = Math.max(0.35, Math.min(1.3, 330 / f0));
  for (const tt of TEILTOENE) {
    const f = f0 * tt.f;
    if (f > 12000) continue;
    const osc = c.createOscillator();
    osc.frequency.value = f;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(pegel * tt.pegel, t0 + 0.005);
    g.gain.setTargetAtTime(0, t0 + 0.005, tt.abklingen * kurz * 0.45);
    g.gain.setTargetAtTime(0, t0 + dauer, 0.06);
    osc.connect(g).connect(ausgang!);
    osc.start(t0);
    osc.stop(t0 + dauer + 0.5);
  }
}

/** Kurzer, leiser Ton beim Ziehen über eine neue Stufe. */
export const tick = (midi: number) => spieleTon(midi, { dauer: 0.12, pegel: 0.35 });

/** Metronom-Klick. */
function klick(c: AudioContext, wann: number, betont: boolean) {
  const osc = c.createOscillator();
  osc.frequency.value = betont ? 1760 : 1175;
  const g = c.createGain();
  g.gain.setValueAtTime(0, wann);
  g.gain.linearRampToValueAtTime(betont ? 0.9 : 0.6, wann + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0008, wann + 0.06);
  osc.connect(g).connect(ausgang!);
  osc.start(wann);
  osc.stop(wann + 0.08);
}

export interface KlangInfo {
  zustand: string;
  abtastrate: number | null;
  baseLatencyMs: number | null;
  outputLatencyMs: number | null;
  sitzung: string | null;
  zeitpfad: string;
}

export function info(): KlangInfo {
  const ms = (v: number | undefined) => (typeof v === "number" ? Math.round(v * 1000 * 10) / 10 : null);
  return {
    zustand: ctx?.state ?? "noch nicht gestartet",
    abtastrate: ctx?.sampleRate ?? null,
    baseLatencyMs: ms(ctx?.baseLatency),
    outputLatencyMs: ms((ctx as AudioContext & { outputLatency?: number })?.outputLatency),
    sitzung: sitzungTyp(),
    zeitpfad: !ctx ? "?" : hatAusgabeZeit() ? "getOutputTimestamp" : "currentTime minus Latenz",
  };
}

const hatAusgabeZeit = () => {
  const ts = ctx?.getOutputTimestamp?.();
  return !!ts && typeof ts.contextTime === "number" && typeof ts.performanceTime === "number" && ts.performanceTime > 0;
};

/**
 * Rechnet einen Zeitstempel (`event.timeStamp` oder `performance.now()`) in die Zeit der Audio-Uhr um, die in
 * diesem Moment aus dem Lautsprecher zu hören war. Mit `getOutputTimestamp` ist die Ausgabeverzögerung schon
 * enthalten; ohne (ältere Safari-Versionen) wird `outputLatency` bzw. `baseLatency` abgezogen.
 * Ohne laufenden Kontext: null (die Uhr steht dann).
 */
export function aufAudioUhr(ereignisZeit: number): number | null {
  const c = ctx;
  if (!c || c.state !== "running") return null;
  const ts = c.getOutputTimestamp?.();
  if (ts && typeof ts.contextTime === "number" && typeof ts.performanceTime === "number" && ts.performanceTime > 0) {
    return ts.contextTime + (ereignisZeit - ts.performanceTime) / 1000;
  }
  const latenz = (c as AudioContext & { outputLatency?: number }).outputLatency || c.baseLatency || 0;
  return c.currentTime - latenz - (performance.now() - ereignisZeit) / 1000;
}

export interface Metronom {
  start: number;
  dt: number;
  stopp: () => void;
}

/**
 * Metronom mit Vorausplanung: ein Zeitgeber alle 25 ms plant die Schläge der nächsten 120 ms auf der
 * Audio-Uhr. So bleibt der Takt genau, auch wenn der Hauptthread kurz hängt. Schläge, deren Zeit schon
 * vorbei ist (Safari drosselt Zeitgeber im Hintergrund), werden übersprungen statt gebündelt nachgeholt.
 * Startet erst, wenn der Kontext läuft; `onStart` meldet die Startzeit.
 */
export function metronom(opts: { bpm: number; schlaege: number; proTakt: number; ton: boolean; onStart: (m: Metronom) => void }) {
  let timer: ReturnType<typeof setInterval> | undefined;
  let gestoppt = false;
  const stopp = () => {
    gestoppt = true;
    if (timer) clearInterval(timer);
  };
  wennBereit((c) => {
    if (gestoppt) return;
    const dt = 60 / opts.bpm;
    const start = c.currentTime + 0.3;
    let naechster = 0;
    timer = setInterval(() => {
      if (c.state !== "running") return;
      while (naechster < opts.schlaege && start + naechster * dt < c.currentTime + 0.12) {
        const wann = start + naechster * dt;
        if (opts.ton && wann >= c.currentTime - 0.02) klick(c, wann, naechster % opts.proTakt === 0);
        naechster++;
      }
      if (naechster >= opts.schlaege) clearInterval(timer);
    }, 25);
    opts.onStart({ start, dt, stopp });
  });
  return { stopp };
}
