import type { Value } from "../engine.ts";
import { gruppe, UniverseError, type Universe } from "./types.ts";

/**
 * Musikwerkstatt („Nutrottos Spieluhr“): Eine Spieluhr mit Notenrolle. Zeit läuft nach rechts (in Schlägen),
 * die Tonhöhe nach oben (Zahlen 0 bis 14 auf der C-Dur-Tonleiter). Das Programm setzt Töne und Trommelschläge
 * nacheinander auf die Rolle; das Ziel ist eine Melodie, die als blasse Vorlage zu sehen und zu hören ist.
 *
 * Jeder Befehl, der etwas spielt, rückt die Spieluhr weiter (`state.time`, in Schlägen). Es gibt keine Töne
 * übereinander: Die Rolle ist eine Folge. Die Prüfung vergleicht die gespielte Folge mit dem Ziel und meldet
 * den ersten Unterschied mit Takt und Schlag („Takt 3, Schlag 2: erwartet e, gespielt d“).
 *
 * Der Ton selbst kommt aus der Ansicht (WebAudio, `components/universes/musikAudio.ts`). Diese Datei kennt nur
 * die Regeln und ist ohne Ton vollständig prüfbar.
 */

export type MusikInstrument = "spieluhr" | "floete";
export type MusikLane = "ton" | "trommel";

export interface MusikNote {
  lane: MusikLane;
  /** Ton: 0 bis 14 (0 = c1). Trommel: 0 = kleine, 1 = große. */
  pitch: number;
  /** Beginn in Schlägen seit dem Anfang der Rolle. */
  start: number;
  /** Dauer in Schlägen. */
  dur: number;
  /** Lautstärke 1 (leise) bis 5 (laut). */
  vel: number;
  inst: MusikInstrument;
  /** Schon vor dem Start auf der Rolle (Teil der Vorlage, nicht vom Programm gespielt). */
  fest?: boolean;
}

export interface MusikState {
  notes: MusikNote[];
  /** Position der Spieluhr in Schlägen. */
  time: number;
  instrument: MusikInstrument;
  volume: number;
  /** Wie viele Noten der Notenkarte schon gespielt sind. */
  cardPos: number;
  beatsPerBar: number;
}

/** Zufall für „Neue Welt“: eine Notenkarte, die als Eingabe ankommt. */
export interface MusikRandom {
  kind: "karte";
  /** folge: erst die Anzahl, dann die Töne · ende: die Töne, am Schluss −1 · liste: eine Liste. */
  form: "folge" | "ende" | "liste";
  /** Anzahl der Töne (von … bis …). */
  count: [number, number];
  /** Tonhöhen (kleinste und größte Zahl). */
  range: [number, number];
  /** Dauer jedes Tons in Schlägen (Standard 1). */
  dur?: number;
  /** Was das Programm tun soll: spielen · rückwärts spielen · höchsten Ton allein spielen · verschoben spielen. */
  ziel: "spielen" | "krebs" | "hoechster" | "transponieren";
  /** Verschiebung (von … bis …), nur bei „transponieren“; sie kommt als erste Eingabe. */
  shift?: [number, number];
  /** Zusätzlich die Anzahl der Töne ausgeben. */
  anzahl?: boolean;
}

export interface MusikSetup {
  /**
   * Die Melodie, die das Programm spielen soll, als Notentext. Zeichen durch Leerzeichen getrennt:
   * `<Ton>[:<Dauer>][@<Lautstärke>][~f]`; Ton als Zahl 0 bis 14 oder Name (c1 bis h1, c2 bis h2, c3; „c“ ohne Ziffer ist c1),
   * `r` Pause, `T` große Trommel, `t` kleine Trommel; `|` Taktstrich (wird geprüft); `~f` Flöte.
   * Beispiel: "0:1 1:1 2:1 3:1 | 4:2 4:2".
   */
  melody: string;
  /** Noten, die schon auf der Rolle liegen; die Spieluhr steht danach. Gehören zur Vorlage (davor). */
  given?: string;
  /** Notenkarte für „nächste Note der Karte spielen“, im selben Notentext. */
  card?: string;
  /** Schläge im Takt (Standard 4). */
  beatsPerBar?: number;
  /** Instrument zu Beginn (Standard Spieluhr) und Lautstärke (Standard 3). */
  instrument?: MusikInstrument;
  volume?: number;
  /** Die Prüfung vergleicht auch die Lautstärke und das Instrument jedes Tons. */
  checkVolume?: boolean;
  checkInstrument?: boolean;
  /** Schläge pro Minute beim Abspielen (Standard 100). */
  tempo?: number;
  /** Name der Melodie, wird über der Rolle gezeigt. */
  name?: string;
  /** Werte für „nächste Eingabe“ (bei „Neue Welt“ vom Zufall gesetzt). */
  inputs?: Value[];
  /** Werte, die das Programm ausgeben muss. */
  output?: Value[];
  random?: MusikRandom;
}

export const MAX_BEATS = 64;
export const PITCH_MAX = 14;
export const DEFAULT_VOLUME = 3;
export const DEFAULT_TEMPO = 100;

// ---------------------------------------------------------------- Töne und Namen

const NAMES = ["c", "d", "e", "f", "g", "a", "h"];
/** Name eines Tons: c1 d1 … h1 (0 bis 6), dann c2 … h2, dann c3. „c“ ohne Ziffer gilt weiter als c1. */
export function toneName(pitch: number): string {
  if (pitch < 0 || pitch > PITCH_MAX) return String(pitch);
  const octave = Math.floor(pitch / 7);
  return NAMES[pitch % 7] + String(octave + 1);
}
export const drumName = (pitch: number) => (pitch === 1 ? "große Trommel" : "kleine Trommel");
export const instrumentName = (inst: MusikInstrument) => (inst === "floete" ? "Flöte" : "Spieluhr");

/** Ton aus Zahl oder Name; `undefined`, wenn es ihn nicht gibt. */
export function toPitch(value: Value | undefined): number | undefined {
  if (typeof value === "number") {
    return Number.isInteger(value) && value >= 0 && value <= PITCH_MAX ? value : undefined;
  }
  if (typeof value === "string") {
    const match = /^([a-h])([123])?$/.exec(value.trim().toLowerCase());
    if (!match) return undefined;
    const index = NAMES.indexOf(match[1]);
    if (index < 0) return undefined;
    const octave = match[2] ? Number(match[2]) - 1 : 0;
    const pitch = index + 7 * octave;
    return pitch <= PITCH_MAX ? pitch : undefined;
  }
  return undefined;
}

/** Frequenz in Hertz: Zahl 0 ist das eingestrichene c (262 Hz), 7 das zweigestrichene (c2), 14 das c3; die Leiter folgt C-Dur. */
const SEMITONES = [0, 2, 4, 5, 7, 9, 11];
export function pitchHz(pitch: number): number {
  const semitones = SEMITONES[pitch % 7] + 12 * Math.floor(pitch / 7);
  return 261.6256 * 2 ** (semitones / 12);
}

// ---------------------------------------------------------------- Takt und Schlag

const FRACTIONS: Record<string, string> = { "0.25": "¼", "0.5": "½", "0.75": "¾" };
/** Schlagzahl für Menschen: 1, 1½, 2 … */
export function beatText(position: number): string {
  const beat = Math.floor(position) + 1;
  const rest = Math.round((position - Math.floor(position)) * 100) / 100;
  return rest === 0 ? String(beat) : `${beat}${FRACTIONS[String(rest)] ?? ""}`;
}
export function positionText(start: number, perBar = 4): string {
  const bar = Math.floor(start / perBar + 1e-9) + 1;
  return `Takt ${bar}, Schlag ${beatText(start - (bar - 1) * perBar)}`;
}
const beatsDativ = (dur: number) =>
  dur === 1 ? "1 Schlag" : `${Number.isInteger(dur) ? dur : String(dur).replace(".", ",")} Schlägen`;
const beatsText = (dur: number) =>
  dur === 1 ? "1 Schlag" : `${Number.isInteger(dur) ? dur : String(dur).replace(".", ",")} Schläge`;
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;

// ---------------------------------------------------------------- Notentext

interface Token {
  kind: "ton" | "trommel" | "pause" | "takt";
  pitch: number;
  dur: number;
  vel?: number;
  inst?: MusikInstrument;
}

/** Zerlegt einen Notentext. Wirft einen Fehler mit Hinweis auf das Zeichen (Autorenfehler). */
export function parseNotes(text: string): Token[] {
  const tokens: Token[] = [];
  for (const raw of text.split(/\s+/).filter(Boolean)) {
    if (raw === "|") {
      tokens.push({ kind: "takt", pitch: 0, dur: 0 });
      continue;
    }
    const match = /^(r|T|t|\d+|[a-h][123]?)(?::(\d+(?:\.\d+)?))?(?:@([1-5]))?(~f)?$/.exec(raw);
    if (!match) throw new Error(`Notentext: „${raw}“ ist kein Zeichen`);
    const [, head, durText, velText, flute] = match;
    const dur = durText === undefined ? 1 : Number(durText);
    if (!(dur > 0) || !near(dur * 4, Math.round(dur * 4)))
      throw new Error(`Notentext: Dauer von „${raw}“ muss ein Vielfaches von ¼ sein`);
    const common = {
      dur,
      ...(velText ? { vel: Number(velText) } : {}),
      ...(flute ? { inst: "floete" as const } : {}),
    };
    if (head === "r") tokens.push({ kind: "pause", pitch: 0, ...common });
    else if (head === "T") tokens.push({ kind: "trommel", pitch: 1, ...common });
    else if (head === "t") tokens.push({ kind: "trommel", pitch: 0, ...common });
    else {
      const pitch = toPitch(/^\d+$/.test(head) ? Number(head) : head);
      if (pitch === undefined) throw new Error(`Notentext: „${raw}“ ist kein Ton`);
      tokens.push({ kind: "ton", pitch, ...common });
    }
  }
  return tokens;
}

/** Noten und Ende (in Schlägen) eines Notentexts; `|` müssen auf Taktgrenzen liegen. */
export function buildNotes(
  text: string,
  options: { perBar?: number; instrument?: MusikInstrument; volume?: number; fest?: boolean } = {},
): { notes: MusikNote[]; end: number } {
  const perBar = options.perBar ?? 4;
  const notes: MusikNote[] = [];
  let time = 0;
  for (const token of parseNotes(text)) {
    if (token.kind === "takt") {
      if (!near(time % perBar, 0) && !near((time % perBar) - perBar, 0))
        throw new Error(`Notentext: Taktstrich bei Schlag ${time}, aber ein Takt hat ${perBar} Schläge`);
      continue;
    }
    if (token.kind !== "pause")
      notes.push({
        lane: token.kind,
        pitch: token.pitch,
        start: time,
        dur: token.dur,
        vel: token.vel ?? options.volume ?? DEFAULT_VOLUME,
        inst: token.inst ?? options.instrument ?? "spieluhr",
        ...(options.fest ? { fest: true } : {}),
      });
    time += token.dur;
  }
  return { notes, end: time };
}

const targets = new WeakMap<MusikSetup, MusikNote[]>();
/** Die Vorlage: alle Noten, die am Ende auf der Rolle liegen sollen (auch die schon vorhandenen). */
export function targetOf(setup: MusikSetup): MusikNote[] {
  let found = targets.get(setup);
  if (!found) {
    found = buildNotes(`${setup.given ?? ""} ${setup.melody}`, {
      perBar: setup.beatsPerBar,
      instrument: setup.instrument,
      volume: setup.volume,
    }).notes;
    const givenCount = setup.given ? parseNotes(setup.given).filter((t) => t.kind !== "takt" && t.kind !== "pause").length : 0;
    found.forEach((note, i) => {
      if (i < givenCount) note.fest = true;
    });
    targets.set(setup, found);
  }
  return found;
}
/** Die Notenkarte als Liste von Tönen und Pausen (Pausen als `lane: "ton"` mit `pitch: -1`). */
export function cardOf(setup: MusikSetup): { pitch: number; dur: number; pause: boolean }[] {
  return setup.card
    ? parseNotes(setup.card)
        .filter((token) => token.kind !== "takt")
        .map((token) => ({ pitch: token.kind === "ton" ? token.pitch : -1, dur: token.dur, pause: token.kind === "pause" }))
    : [];
}

/** Notentext einer Folge, für Bildschirmleser und die Textansicht: „Takt 1: c · d · e · f“. */
export function notesAsText(notes: readonly MusikNote[], perBar = 4, withVolume = false): string[] {
  const bars = new Map<number, string[]>();
  let end = 0;
  for (const note of notes) {
    if (note.start > end + 1e-9)
      bars.set(Math.floor(end / perBar + 1e-9) + 1, [
        ...(bars.get(Math.floor(end / perBar + 1e-9) + 1) ?? []),
        `Pause (${beatsText(note.start - end)})`,
      ]);
    end = note.start + note.dur;
    const bar = Math.floor(note.start / perBar + 1e-9) + 1;
    const label =
      note.lane === "trommel"
        ? note.pitch === 1
          ? "große Trommel"
          : "kleine Trommel"
        : toneName(note.pitch);
    const parts = [near(note.dur, 1) ? "" : beatsText(note.dur), withVolume && note.lane === "ton" ? `Lautstärke ${note.vel}` : ""].filter(Boolean);
    bars.set(bar, [...(bars.get(bar) ?? []), parts.length ? `${label} (${parts.join(", ")})` : label]);
  }
  return [...bars].map(([bar, items]) => `Takt ${bar}: ${items.join(" · ")}`);
}

// ---------------------------------------------------------------- Prüfung

const describe = (note: MusikNote) =>
  note.lane === "trommel" ? drumName(note.pitch) : `${toneName(note.pitch)} (Zahl ${note.pitch})`;
const shortName = (note: MusikNote) =>
  note.lane === "trommel" ? drumName(note.pitch) : toneName(note.pitch);

/**
 * Schrittdauer des Laufs (ms bei Tempo 1×): Die Töne bestimmen den Takt (die Ansicht hält den Lauf an, bis der nächste Ton fällig ist),
 * ein Befehl ohne Ton (Schleifenkopf, Variable, Bedingung) kostet darum nur diesen kurzen Schritt und reißt kein Loch in die Musik.
 */
export const MUSIK_STEP_MS = 40;

/**
 * Zeitplan der Wiedergabe für die Anzeige: Die Ansicht trägt ein, wann der Ton jedes Schritts klingt und wann alles verklungen ist
 * (performance.now, ms); die Oberfläche lässt Block und Zeile erst dann leuchten und zeigt das Ergebnis erst nach dem letzten Ton.
 */
const schrittZeiten = new Map<number, number>();
let endeAt = 0;
export const zeitplan = {
  schritt(steps: number, at: number) {
    schrittZeiten.set(steps, at);
  },
  hole: (steps: number): number | undefined => schrittZeiten.get(steps),
  ende(at: number) {
    endeAt = at;
  },
  endeZeit: (): number | undefined => (endeAt > 0 ? endeAt : undefined),
  leere() {
    schrittZeiten.clear();
    endeAt = 0;
  },
};

/** Wie weit der Lauf der Musik vorauslaufen soll (ms, ohne Murmelflug): reicht, damit auch ein verspäteter Zeitgeber keine Lücke lässt. */
export const MUSIK_VORLAUF_MS = 500;

/**
 * Wie lange die Ansicht den Lauf nach einem Befehl anhält (ms): bis der nächste Befehl gerade rechtzeitig vor dem Ende
 * des geplanten Stücks kommt. `queued`: so viel Musik ist noch geplant; `lead`: Murmelflug; `stepMs`: Schrittdauer.
 */
export function haltezeit(queued: number, lead: number, stepMs: number): number {
  return queued - lead - MUSIK_VORLAUF_MS - stepMs;
}

/** Beginn des nächsten Stücks: nahtlos hinter dem geplanten Ende; nur wenn die Musik schon verklungen ist, mit Murmelflug-Vorlauf neu. */
export function naechsterStart(now: number, queueEnd: number, lead: number): number {
  return queueEnd >= now ? queueEnd : now + lead;
}

/** Ordnungszahl als Wort (ohne Punkt, damit kein Satzende entsteht): „dritte“. */
const ORDINALS = ["erste", "zweite", "dritte", "vierte", "fünfte", "sechste", "siebte", "achte", "neunte", "zehnte", "elfte", "zwölfte"];
export const ordinal = (n: number) => ORDINALS[n - 1] ?? `Nummer ${n}`;

/**
 * Zählung für „Richtig N von M“ und den Fortschrittsbalken: die Töne vor dem ersten Fehler (wie die Meldung).
 * Wartet am Ende noch eine Pause zu viel, zählt sie als weiterer Posten („4 von 5“), damit nie „4 von 4“ neben einem Fehler steht.
 */
export function zaehlung(state: MusikState, setup: MusikSetup): { right: number; total: number } {
  const target = targetOf(setup);
  const wanted = target.filter((note) => !note.fest).length;
  const mine = state.notes.filter((note) => !note.fest).length;
  const fixed = state.notes.filter((note) => note.fest).length;
  const problem = firstProblem(state.notes, target, setup);
  if (problem) return { right: Math.min(wanted, Math.max(0, Math.min(problem.index - fixed, mine))), total: wanted };
  const last = target[target.length - 1];
  const extra = last ? state.time - (last.start + last.dur) : 0;
  const right = Math.min(mine, wanted);
  return extra > 1e-9 ? { right, total: wanted + 1 } : { right, total: wanted };
}

const gleich = (a: MusikNote | undefined, b: MusikNote | undefined) =>
  !!a && !!b && a.lane === b.lane && a.pitch === b.pitch;

/**
 * Ab `i` um eine Stelle verschoben? 1: ein Schlag zu viel, -1: einer fehlt, 0: weder noch (oder nicht eindeutig,
 * etwa bei vertauschten Tönen). Nur wenn auch die Länge der Folge dazu passt.
 */
function verschoben(played: readonly MusikNote[], target: readonly MusikNote[], i: number): -1 | 0 | 1 {
  const passt = (p: number, t: number) =>
    gleich(played[p], target[t]) && (!played[p + 1] || !target[t + 1] || gleich(played[p + 1], target[t + 1]));
  const zuViel = played.length > target.length && passt(i + 1, i);
  const fehlt = played.length < target.length && passt(i, i + 1);
  return zuViel ? 1 : fehlt ? -1 : 0;
}

/** Der Vergleich der gespielten Folge mit der Vorlage: Problem-Text oder `undefined`. Trommelschläge zählen ohne Dauer. */
export function firstProblem(
  played: readonly MusikNote[],
  target: readonly MusikNote[],
  setup: MusikSetup,
): { index: number; text: string } | undefined {
  const perBar = setup.beatsPerBar ?? 4;
  for (let i = 0; i < Math.max(played.length, target.length); i++) {
    const want = target[i];
    const got = played[i];
    if (!want && got)
      return {
        index: i,
        text: `Hier ist das Ziel zu Ende, aber du spielst weiter: ${positionText(got.start, perBar)} kommt noch ${describe(got)}. Das ist zu viel.`,
      };
    if (want && !got) {
      const before = played[i - 1];
      return {
        index: i,
        text: before
          ? `Die Melodie ist noch nicht fertig (zuletzt ${shortName(before)}). ${positionText(want.start, perBar)} fehlt noch ${describe(want)}.`
          : `Es wurde noch nichts gespielt. ${positionText(want.start, perBar)} soll ${describe(want)} beginnen.`,
      };
    }
    if (!want || !got) continue;
    const where = positionText(want.start, perBar);
    if (want.lane !== got.lane || want.pitch !== got.pitch) {
      // Die Rolle nennt die Stelle (Takt und Schlag); die Meldung spricht über den Block bzw. die Zeile, die den Ton gespielt hat.
      // Weitere falsche Töne danach: nur die Zahl, nicht die Lösung.
      let more = 0;
      for (let k = i + 1; k < Math.min(played.length, target.length); k++)
        if (played[k].lane !== target[k].lane || played[k].pitch !== target[k].pitch) more++;
      const noun = (n: number) => (want.lane === "ton" ? (n === 1 ? "Ton" : "Töne") : n === 1 ? "Schlag" : "Schläge");
      const laterText = more > 0 ? `Danach ${more === 1 ? `ist noch 1 weiterer ${noun(1)}` : `sind noch ${more} weitere ${noun(2)}`} falsch. ` : "";
      if (want.lane !== got.lane)
        return {
          index: i,
          text:
            want.lane === "ton"
              ? `${where}: Hier gehört der Ton ${shortName(want)} hin, keine Trommel. [[Zeile]]Prüfe, wo dein Trommel-Block steht.`
              : `${where}: Hier gehört die ${drumName(want.pitch)} hin, kein Ton. [[Zeile]]Prüfe, wo dein Ton-Block steht.`,
        };
      const shift = verschoben(played, target, i);
      if (shift)
        return {
          index: i,
          text: `${where}: Gespielt wird ${shortName(got)}, das Ziel ist ${shortName(want)}. [[Zeile]]${
            shift > 0
              ? `Bei dir ist hier ein ${noun(1)} zu viel.`
              : `Bei dir fehlt hier ein ${noun(1)}.`
          } Prüfe, wie oft die Wiederholung läuft und wie viele Blöcke du gesetzt hast.`,
        };
      if (want.lane === "ton")
        return {
          index: i,
          text: `${where}: Gespielt wird ${shortName(got)} (Zahl ${got.pitch}), das Ziel ist ${shortName(want)} (Zahl ${want.pitch}). [[Zeile]]Hier kommt die ${got.pitch} an, gebraucht wird die ${want.pitch}. Prüfe, welche Zahl der Ton-Block bekommt. ${laterText}`.trim(),
        };
      return {
        index: i,
        text: `${where}: Gespielt wird ${shortName(got)}, hier gehört ${shortName(want)} hin. [[Zeile]]Wähle hier die ${want.pitch === 1 ? "große" : "kleine"} Trommel. ${laterText}${
          want.pitch === 1 && near(want.start % perBar, 0)
            ? "Auf dem ersten Schlag des Takts hat das Ziel die große Trommel, dein Programm die kleine."
            : `Das Ziel hat hier die ${want.pitch === 1 ? "große" : "kleine"} Trommel, dein Programm die ${got.pitch === 1 ? "große" : "kleine"}.`
        }`,
      };
    }
    if (!near(want.start, got.start)) {
      // Trommeln zählen ohne Dauer (außer beim letzten Schlag); ist der Ton davor zu lang oder zu kurz, ohne dass eine Pause dazwischen liegt, ist das die Ursache.
      const before = target[i - 1];
      const mine = played[i - 1];
      if (before && mine && !near(before.dur, mine.dur) && near(mine.start + mine.dur, got.start))
        return {
          index: i,
          text: `${positionText(before.start, perBar)}: ${shortName(before)} soll ${beatsText(before.dur)} dauern, deine dauert ${beatsText(mine.dur)}.`,
        };
      return {
        index: i,
        text:
          got.start > want.start
            ? `${where}: Hier soll ${shortName(want)} beginnen, bei dir beginnt es erst bei ${positionText(got.start, perBar)}. Davor ist eine Pause zu lang.`
            : `${where}: Hier soll ${shortName(want)} beginnen, bei dir beginnt es schon bei ${positionText(got.start, perBar)}. Davor fehlt eine Pause.`,
      };
    }
    // Trommeln zählen ohne Dauer, außer beim letzten Schlag: Danach kommt nichts, woran man sie sonst merkt.
    if ((want.lane === "ton" || i === target.length - 1) && !near(want.dur, got.dur))
      return {
        index: i,
        text: `${where}: ${shortName(want)} soll ${beatsText(want.dur)} dauern, dein Ton dauert ${beatsText(got.dur)}.`,
      };
    if (setup.checkVolume && want.lane === "ton" && want.vel !== got.vel)
      return {
        index: i,
        text: `${where}: ${shortName(want)} soll Lautstärke ${want.vel} haben, dein Ton hat Lautstärke ${got.vel}.`,
      };
    if (setup.checkInstrument && want.lane === "ton" && want.inst !== got.inst)
      return {
        index: i,
        text: `${where}: ${shortName(want)} soll auf der ${instrumentName(want.inst)} gespielt werden, dein Ton klingt nach ${instrumentName(got.inst)}.`,
      };
  }
  return undefined;
}

function outputProblems(setup: MusikSetup, output: Value[]): string[] {
  const wanted = setup.output;
  if (!wanted) return [];
  const shown = (values: Value[]) => values.map((value) => JSON.stringify(value)).join(", ");
  if (!output.length) return ["Es wurde noch nichts ausgegeben. Gib die gesuchte Zahl mit „gib … aus“ aus."];
  if (output.length !== wanted.length)
    return [
      `Ausgegeben: ${shown(output)}. Erwartet ${wanted.length === 1 ? "wird genau ein Wert" : `werden ${wanted.length} Werte`}, ausgegeben wurden ${output.length}. Prüfe, wie oft und wo „gib … aus“ läuft.`,
    ];
  const index = output.findIndex((value, i) => JSON.stringify(value) !== JSON.stringify(wanted[i]));
  return index < 0 ? [] : [`Ausgegeben: ${shown(output)}. Der ${index + 1}. Wert stimmt nicht. Prüfe die Rechnung.`];
}

// ---------------------------------------------------------------- Zufall

const between = (random: () => number, [min, max]: [number, number]) => min + Math.floor(random() * (max - min + 1));

/** Die Welt einer Notenkarte: Eingaben, Vorlage und erwartete Ausgabe passen zu den Tönen (und der Verschiebung). */
export function karteSetup(setup: MusikSetup, rule: MusikRandom, pitches: number[], shift = 0): MusikSetup {
  const dur = rule.dur ?? 1;
  const play = (list: number[]) => list.map((p) => `${p}:${dur}`).join(" ");
  const count = pitches.length;
  const maximum = Math.max(...pitches);
  const melody =
    rule.ziel === "krebs"
      ? play([...pitches].reverse())
      : rule.ziel === "hoechster"
        ? `${maximum}:2`
        : rule.ziel === "transponieren"
          ? play(pitches.map((p) => p + shift))
          : play(pitches);
  const inputs: Value[] =
    rule.form === "liste"
      ? [pitches]
      : rule.form === "ende"
        ? [...pitches, -1]
        : rule.ziel === "transponieren"
          ? [shift, count, ...pitches]
          : [count, ...pitches];
  const next: MusikSetup = { ...setup, melody, inputs };
  if (rule.ziel === "hoechster") next.output = [maximum];
  else if (rule.anzahl) next.output = [count];
  else delete next.output;
  return next;
}

/** Eine zufällige Notenkarte. */
function karte(setup: MusikSetup, rule: MusikRandom, random: () => number): MusikSetup {
  const count = between(random, rule.count);
  let pitches: number[] = [];
  for (let attempt = 0; attempt < 12; attempt++) {
    pitches = Array.from({ length: count }, () => between(random, rule.range));
    // Rückwärts gespielt muss sich etwas ändern, sonst bestünde ein Programm, das gar nicht umkehrt.
    const same = pitches.every((p, i) => p === pitches[pitches.length - 1 - i]);
    if (rule.ziel !== "krebs" || !same) break;
  }
  const shift = rule.ziel === "transponieren" ? between(random, rule.shift ?? [1, 2]) : 0;
  return karteSetup(setup, rule, pitches, shift);
}

// ---------------------------------------------------------------- Befehle

const UNITS = "Töne sind Zahlen von 0 (c1) bis 14 (c3, das höchste c)";

const NO_CARD = "Hier gibt es keine Notenkarte. Lies mit „nächste Eingabe“.";

function toDuration(value: Value | undefined, what: string): number {
  if (typeof value !== "number" || !Number.isFinite(value))
    throw new UniverseError(`${what} braucht eine Dauer als Zahl, zum Beispiel 1 für einen Schlag.`, "dauer");
  if (value <= 0 || value > 8)
    throw new UniverseError(
      `Die Dauer ${value} geht nicht. Sie muss mehr als 0 und höchstens 8 Schläge betragen (1 ist ein Schlag).`,
      "dauer",
    );
  if (!near(value * 4, Math.round(value * 4)))
    throw new UniverseError(
      `Die Dauer ${value} geht nicht. Nimm ganze, halbe oder viertel Schläge, zum Beispiel 0.5, 1 oder 2.`,
      "dauer",
    );
  return value;
}

function place(state: MusikState, note: Omit<MusikNote, "start" | "vel" | "inst">, extra: Partial<MusikNote> = {}) {
  if (state.time + note.dur > MAX_BEATS + 1e-9)
    throw new UniverseError(
      `Die Notenrolle ist voll: Sie hat Platz für ${MAX_BEATS} Schläge. Prüfe, wie oft deine Wiederholung läuft.`,
      "roll_full",
    );
  state.notes.push({ ...note, start: state.time, vel: state.volume, inst: state.instrument, ...extra });
  state.time += note.dur;
}

const INSTRUMENTS: Record<string, MusikInstrument> = {
  spieluhr: "spieluhr",
  floete: "floete",
  flöte: "floete",
  music_box: "spieluhr",
  flute: "floete",
};

export const musik: Universe<MusikState, MusikSetup> = {
  id: "musik",
  title: "Musikwerkstatt",
  tagline: "Nutrottos Spieluhr: Setze Töne und Trommelschläge auf die Notenrolle und spiele eine Melodie.",
  colour: "#b0508f",
  gruppen: [
    gruppe("Spielen", "action", "play", "playCard", "drum", "rest"),
    gruppe("Einstellen", "extra", "setInstrument", "setVolume"),
  ],
  commands: [
    {
      name: "play",
      block: "Ton %1 spielen, Dauer %2",
      params: [
        { label: "Ton (0 = c1, 1 = d1, 2 = e1 …)", type: "number", default: 0 },
        { label: "Dauer in Schlägen", type: "number", default: 1 },
      ],
      tooltip: "Spielt einen Ton. Töne sind Zahlen: 0 ist c (c1), 1 ist d, 2 ist e, 3 ist f, 4 ist g, 5 ist a, 6 ist h, 7 ist das hohe c (c2). Die Dauer zählt in Schlägen: 1 ist ein Schlag.",
    },
    {
      name: "rest",
      block: "Pause, Dauer %1",
      params: [{ label: "Dauer in Schlägen", type: "number", default: 1 }],
      tooltip: "Die Spieluhr wartet so viele Schläge, ohne einen Ton zu spielen.",
    },
    {
      name: "drum",
      block: "%1 Trommel schlagen, Dauer %2",
      params: [
        {
          label: "Trommel",
          type: "string",
          options: [
            ["große", "gross"],
            ["kleine", "klein"],
          ],
          default: "klein",
        },
        { label: "Dauer in Schlägen", type: "number", default: 1 },
      ],
      tooltip: "Schlägt die große oder die kleine Trommel. Danach geht die Spieluhr um die Dauer weiter.",
    },
    {
      name: "setInstrument",
      block: "Instrument wechseln zu %1",
      params: [
        {
          label: "Instrument",
          type: "string",
          options: [
            ["Spieluhr", "spieluhr"],
            ["Flöte", "floete"],
          ],
          default: "spieluhr",
        },
      ],
      tooltip: "Alle Töne danach klingen nach diesem Instrument, bis du es wieder wechselst.",
    },
    {
      name: "setVolume",
      block: "Lautstärke setzen auf %1",
      params: [{ label: "Lautstärke 1 (leise) bis 5 (laut)", type: "number", default: 3 }],
      tooltip: "Alle Töne danach haben diese Lautstärke, von 1 (leise) bis 5 (laut), bis du sie änderst.",
    },
    {
      name: "playCard",
      block: "nächste Note der Karte spielen",
      tooltip: "Liest die nächste Note von der Notenkarte und spielt sie mit ihrer Dauer. Eine Pause auf der Karte ist eine Pause.",
    },
  ],
  queries: [
    {
      name: "bar",
      block: "Takt",
      returns: "number",
      tooltip: "Die Nummer des Takts, in dem die Spieluhr gerade steht. Der erste Takt hat die Nummer 1.",
    },
    {
      name: "beat",
      block: "Schlag im Takt",
      returns: "number",
      tooltip: "Der Schlag im Takt, an dem die Spieluhr gerade steht, von 1 bis zur Zahl der Schläge im Takt.",
    },
    {
      name: "isAccent",
      block: "Schlag ist betont",
      returns: "boolean",
      tooltip: "Wahr, wenn die Spieluhr genau am Anfang eines Takts steht, also auf dem ersten Schlag.",
    },
    {
      name: "isUnaccented",
      block: "Schlag ist unbetont",
      returns: "boolean",
      tooltip: "Wahr, solange die Spieluhr mitten im Takt steht. Am Anfang eines Takts, auf dem ersten Schlag, ist es falsch.",
    },
    {
      name: "cardHasNotes",
      block: "Karte hat noch Noten",
      returns: "boolean",
      tooltip: "Wahr, solange auf der Notenkarte noch Noten liegen, die nicht gespielt sind.",
    },
  ],
  create(setup) {
    const perBar = setup.beatsPerBar ?? 4;
    const given = setup.given
      ? buildNotes(setup.given, { perBar, instrument: setup.instrument, volume: setup.volume, fest: true })
      : { notes: [], end: 0 };
    return {
      notes: given.notes,
      time: given.end,
      instrument: setup.instrument ?? "spieluhr",
      volume: setup.volume ?? DEFAULT_VOLUME,
      cardPos: 0,
      beatsPerBar: perBar,
    };
  },
  run(state, name, args, setup) {
    if (name === "play") {
      if (args[0] === -1 && setup.random?.form === "ende")
        throw new UniverseError("−1 ist das Stoppzeichen, kein Ton.", "pitch");
      const pitch = toPitch(args[0]);
      if (pitch === undefined)
        throw new UniverseError(
          `Diesen Ton gibt es nicht${typeof args[0] === "number" ? `: ${args[0]}` : ""}. ${UNITS}, ganze Zahlen.`,
          "pitch",
        );
      const dur = toDuration(args[1], "Ton spielen");
      const at = state.time;
      place(state, { lane: "ton", pitch, dur });
      return `Ton ${toneName(pitch)} (Zahl ${pitch}), ${beatsText(dur)}, ab ${positionText(at, state.beatsPerBar)}.`;
    }
    if (name === "rest") {
      const dur = toDuration(args[0], "Pause");
      if (state.time + dur > MAX_BEATS + 1e-9)
        throw new UniverseError(
          `Die Notenrolle ist voll: Sie hat Platz für ${MAX_BEATS} Schläge. Prüfe, wie oft deine Wiederholung läuft.`,
          "roll_full",
        );
      state.time += dur;
      return `Pause: ${beatsText(dur)}. Die Spieluhr steht bei ${positionText(state.time, state.beatsPerBar)}.`;
    }
    if (name === "drum") {
      const kind = String(args[0]).toLowerCase();
      const big = ["gross", "groß", "grosse", "große", "big"].includes(kind);
      if (!big && !["klein", "kleine", "small"].includes(kind))
        throw new UniverseError("Diese Trommel kenne ich nicht. Wähle die große oder die kleine Trommel.", "drum");
      const dur = toDuration(args[1], "Trommel schlagen");
      const at = state.time;
      place(state, { lane: "trommel", pitch: big ? 1 : 0, dur });
      return `${drumName(big ? 1 : 0)}, ab ${positionText(at, state.beatsPerBar)}.`;
    }
    if (name === "setInstrument") {
      const inst = INSTRUMENTS[String(args[0]).toLowerCase()];
      if (!inst) throw new UniverseError("Dieses Instrument kenne ich nicht. Wähle Spieluhr oder Flöte.", "instrument");
      state.instrument = inst;
      return `Ab jetzt klingt es nach ${instrumentName(inst)}.`;
    }
    if (name === "setVolume") {
      const level = args[0];
      if (typeof level !== "number" || !Number.isInteger(level) || level < 1 || level > 5)
        throw new UniverseError(
          `Die Lautstärke ${typeof level === "number" ? level : "?"} gibt es nicht. Sie geht von 1 (leise) bis 5 (laut), ganze Zahlen.`,
          "volume",
        );
      state.volume = level;
      return `Lautstärke ${level}.`;
    }
    if (name === "playCard") {
      if (!setup.card) throw new UniverseError(NO_CARD, "card_empty");
      const card = cardOf(setup);
      if (state.cardPos >= card.length)
        throw new UniverseError(
          "Die Notenkarte ist leer, es liegt keine Note mehr darauf. Frage vorher „Karte hat noch Noten“.",
          "card_empty",
        );
      const entry = card[state.cardPos++];
      if (entry.pause) {
        if (state.time + entry.dur > MAX_BEATS + 1e-9)
          throw new UniverseError(`Die Notenrolle ist voll: Sie hat Platz für ${MAX_BEATS} Schläge.`, "roll_full");
        state.time += entry.dur;
        return `Auf der Karte steht eine Pause von ${beatsDativ(entry.dur)}.`;
      }
      const at = state.time;
      place(state, { lane: "ton", pitch: entry.pitch, dur: entry.dur });
      return `Von der Karte: ${toneName(entry.pitch)}, ${beatsText(entry.dur)}, ab ${positionText(at, state.beatsPerBar)}.`;
    }
    throw new UniverseError("Diesen Befehl der Spieluhr gibt es nicht.");
  },
  ask(state, name, _args, setup): Value {
    if (name === "bar") return Math.floor(state.time / state.beatsPerBar + 1e-9) + 1;
    if (name === "beat") return Math.floor((state.time % state.beatsPerBar) + 1e-9) + 1;
    if (name === "isAccent") return near(state.time % state.beatsPerBar, 0);
    if (name === "isUnaccented") return !near(state.time % state.beatsPerBar, 0);
    if (name === "cardHasNotes") {
      if (!setup.card) throw new UniverseError(NO_CARD, "card_empty");
      return state.cardPos < cardOf(setup).length;
    }
    throw new UniverseError("Diesen Sensor der Spieluhr gibt es nicht.");
  },
  goal(state, setup, run) {
    const problems = outputProblems(setup, run.output);
    const target = targetOf(setup);
    const found = firstProblem(state.notes, target, setup);
    if (found) return [found.text, ...problems];
    // Alle Noten stimmen, aber am Ende wartet die Spieluhr noch: eine Pause zu viel hinter dem letzten Ton.
    const last = target[target.length - 1];
    const extra = last ? state.time - (last.start + last.dur) : 0;
    if (extra > 1e-9)
      return [
        `Alle Töne stimmen, aber am Ende wartet die Spieluhr noch ${beatsText(extra).replace(" Schläge", " Schläge lang").replace("1 Schlag", "1 Schlag lang")}. Lass die letzte Pause weg.`,
        ...problems,
      ];
    return problems;
  },
  vary(setup, random) {
    return setup.random ? karte(setup, setup.random, random) : setup;
  },
  stepMs: () => MUSIK_STEP_MS,
  anzeigeZeit: (steps) => zeitplan.hole(steps),
  endeZeit: () => zeitplan.endeZeit(),
  progress: (state) => state.notes.filter((note) => !note.fest).length,
  errorAt(state, setup) {
    const problem = firstProblem(state.notes, targetOf(setup), setup);
    if (!problem) return undefined;
    // Index unter den gespielten, nicht festen Noten (feste Noten liegen davor, kein Befehl hat sie gespielt).
    const fixed = state.notes.filter((note) => note.fest).length;
    const own = problem.index - fixed;
    return own >= 0 && problem.index < state.notes.length ? own : undefined;
  },
  stats(state, setup) {
    const mine = state.notes.filter((note) => !note.fest).length;
    // Mit Notenband soll das Programm die Länge nicht kennen müssen: Die Zahl der Töne bleibt verborgen.
    // Takt und Schlag stehen in der Rolle (Ansicht), nicht noch einmal hier.
    if (setup.card) return [{ label: "Gespielt", value: String(mine) }];
    const z = zaehlung(state, setup);
    return [{ label: "Richtig", value: `${z.right} von ${z.total}` }];
  },
};
