import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Play, Square, Volume2, VolumeX } from "lucide-react";
import { useFigur } from "../../../course/useFigur";
import { createState } from "../../../course/engine";
import { SLOW_MOTION } from "../../../course/slowMotion";
import {
  DEFAULT_TEMPO,
  MAX_BEATS,
  cardOf,
  drumName,
  firstProblem,
  haltezeit,
  zeitplan,
  naechsterStart,
  MUSIK_STEP_MS,
  instrumentName,
  notesAsText,
  positionText,
  targetOf,
  toneName,
  type MusikNote,
  type MusikSetup,
  type MusikState,
  zaehlung,
} from "../../../course/universes/musik";
import { Button } from "../ds";
import type { UniverseViewProps } from "./UniverseView";
import {
  alleStoppen,
  beiTonWechsel,
  getPegel,
  setPegel,
  entsperren,
  entsperrenBeiAktion,
  istTonAn,
  setTonAn,
  spielen,
} from "./musikAudio";
import { FLUG_MS, erzeugeMaschine, type Maschine, type MusikPose, type Spalte, type Stift } from "./musik3d";
import "./musik.css";

/*
 * Notenrolle: Zeit läuft nach rechts (ein Schlag = BEAT_W), Tonhöhe nach oben (eine Zeile je Ton).
 * Links stehen die Tasten mit Zahl und Name (anklickbar zum Anhören), darunter die Spuren der Trommeln und, wenn die
 * Aufgabe die Lautstärke prüft, die Spur der Lautstärke. Die Vorlage liegt blass auf der Rolle, gespielte Töne sind
 * kräftig, ein Lauflicht (Spaltenband und Schlagpunkte) und der Abspielstrich laufen mit.
 *
 * Der Takt der Wiedergabe: Jeder Befehl des Programms wird sofort als Stück eingeplant (`queueEnd`). Die Ansicht meldet
 * „beschäftigt“ bis kurz vor dem Ende des Stücks, damit das Programm im Rhythmus weiterläuft.
 */
const KEY_W = 78;
const PAD = 6;
const MIN_ROWS = 4;
/** Eine Spur ohne Ton zeigt sich nur, wenn dort gespielt wird oder gespielt werden soll. */

type Seg = { from: number; to: number; start: number; end: number; note?: MusikNote; kind: "note" | "rest" };
type Lit = { kind: "own" | "target"; index: number } | null;

const reducedMotion = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function roundUpBars(beats: number, perBar: number) {
  return Math.min(MAX_BEATS, Math.max(perBar, Math.ceil(beats / perBar - 1e-9) * perBar));
}

export default function MusikView({ task, state, speed, onAnimationBusyChange, onReady }: UniverseViewProps) {
  const setup = task.universeSetup as MusikSetup;
  const uid = useId().replace(/:/g, "");
  const initial = useMemo(() => createState(task).universe as MusikState, [task]);
  const current = (state.universe ?? initial) as MusikState;
  const target = useMemo(() => targetOf(setup), [setup]);
  const card = useMemo(() => cardOf(setup), [setup]);
  const perBar = current.beatsPerBar;
  const [ton, setTon] = useState(istTonAn());
  const [pegel, setPegelState] = useState(getPegel());
  const figur = useFigur();
  useEffect(
    () =>
      beiTonWechsel(() => {
        setTon(istTonAn());
        setPegelState(getPegel());
      }),
    [],
  );
  // Ohne Ton muss niemand auf die Musik warten: Die Rolle läuft etwas schneller.
  const beatMs = 60000 / (setup.tempo ?? DEFAULT_TEMPO) / (speed * SLOW_MOTION) / (ton ? 1 : 1.6);
  useEffect(() => entsperrenBeiAktion(), []);

  // --- Maschine (3D) ---------------------------------------------------------------------------------------------
  const machine = useRef<Maschine | null>(null);
  const stage3dEl = useRef<HTMLDivElement>(null);
  const stageBox = useRef<HTMLDivElement>(null);
  const [ready3d, setReady3d] = useState(false);
  /** Ohne WebGL gibt es keine Bühne: Die Notenrolle bekommt den Platz. */
  const [ohne3d, setOhne3d] = useState(false);
  useEffect(() => {
    const element = stage3dEl.current;
    if (!element) return;
    let made: Maschine | null = null;
    // Erst nach dem ersten Bild anlegen: Die Aufgabe ist sofort bedienbar, die Bühne folgt.
    const timer = setTimeout(() => {
      made = erzeugeMaschine(element);
      if (!made) return setOhne3d(true);
      machine.current = made;
      setReady3d(true);
    }, 200);
    return () => {
      clearTimeout(timer);
      made?.dispose();
      machine.current = null;
      setReady3d(false);
    };
  }, []);
  // Die 3D-Fläche liegt hinter der ganzen Ansicht (die Welt reicht bis zum Rand). Der freie Platz zwischen den Karten ist das
  // Fenster zur Maschine: Seine Lage bekommt die Kamera als Abstand oben und unten.
  const viewEl = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const view = viewEl.current;
    const flaeche = stage3dEl.current;
    const fenster = stageBox.current;
    if (!view || !flaeche || !fenster) return;
    // Tablet quer: Das Schild der Melodie steht oben zwischen Zählern und Knöpfen der Bühne; ihre Breite ist je Aufgabe verschieden.
    const kopf = [...(view.closest(".st-stage")?.querySelectorAll<HTMLElement>(".world-stats, .world-actions") ?? [])];
    let vorher = "";
    let breit = 0;
    const ordne = () => {
      const rand = view.getBoundingClientRect();
      // Platz für zweistellige Zähler von Anfang an, damit das Schild mitten im Lauf nicht umbricht
      const reserve = Number(view.dataset.ziffern ?? 0) * 9;
      for (const el of kopf) {
        const r = el.getBoundingClientRect();
        const links = el.classList.contains("world-stats");
        view.style.setProperty(links ? "--musik-kopf-links" : "--musik-kopf-rechts", `${Math.round(links ? r.right - rand.left + reserve : rand.right - r.left)}px`);
      }
      const unterkante = Math.max(...[...view.children].filter((el) => el !== flaeche).map((el) => (el as HTMLElement).offsetTop + (el as HTMLElement).offsetHeight));
      const hoehe = Math.max(view.clientHeight, Math.ceil(unterkante) + 8);
      const oben = fenster.offsetTop;
      const unten = Math.max(0, hoehe - oben - fenster.offsetHeight);
      view.style.setProperty("--musik-fuss", `${oben + fenster.offsetHeight}px`);
      const stand = `${view.clientWidth}|${hoehe}|${oben}|${unten}`;
      if (stand === vorher) return;
      vorher = stand;
      const gleichHoch = flaeche.style.height === `${hoehe}px` && flaeche.clientWidth === breit;
      breit = flaeche.clientWidth;
      flaeche.style.height = `${hoehe}px`;
      flaeche.style.setProperty("--w-oben", `${oben}px`);
      flaeche.style.setProperty("--w-unten", `${unten}px`);
      // Ändert sich die Größe, richtet sich die Bühne von selbst neu ein (kein zweites Bild)
      if (gleichHoch) window.dispatchEvent(new Event("weltrand"));
      machine.current?.passe();
    };
    const observer = new ResizeObserver(ordne);
    for (const el of [view, ...view.children, ...kopf]) if (el !== flaeche) observer.observe(el);
    ordne();
    return () => observer.disconnect();
  }, [task, ready3d]);
  /** Der Murmelflug dauert FLUG_MS: Klang und Wiedergabe beginnen um diese Zeit später (ohne Murmelflug sofort). */
  const lead = ready3d && !reducedMotion() ? FLUG_MS : 0;
  const leadRef = useRef(lead);
  leadRef.current = lead;

  // --- Zeitplan der Wiedergabe -----------------------------------------------------------------------------------
  const segs = useRef<Seg[]>([]);
  const queueEnd = useRef(0);
  const frame = useRef(0);
  const busyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const busy = useRef(false);
  const last = useRef<MusikState | null>(null);
  const keyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [head, setHead] = useState(current.time);
  const [lit, setLit] = useState<Lit>(null);
  const [playing, setPlaying] = useState(false);
  const [replay, setReplay] = useState<"own" | "target" | null>(null);
  const replaying = useRef<"own" | "target" | null>(null);
  const [live, setLive] = useState("");
  const [pressed, setPressed] = useState<number | null>(null);
  const [roving, setRoving] = useState(0);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const currentRef = useRef(current);
  currentRef.current = current;

  const setBusy = useCallback(
    (value: boolean) => {
      if (busy.current === value) return;
      busy.current = value;
      onAnimationBusyChange(value);
    },
    [onAnimationBusyChange],
  );

  const stopFrames = () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
  };
  const clear = useCallback(
    (keepHead?: number) => {
      stopFrames();
      clearTimeout(busyTimer.current);
      zeitplan.leere();
      segs.current = [];
      queueEnd.current = 0;
      replaying.current = null;
      setReplay(null);
      setLit(null);
      setPlaying(false);
      if (keepHead !== undefined) setHead(keepHead);
      alleStoppen();
      machine.current?.leeren();
      setBusy(false);
    },
    [setBusy],
  );

  /** Zeichnet jedes Bild neu, solange Stücke laufen: Abspielstrich und leuchtende Note. */
  const loop = useCallback(() => {
    const reduced = reducedMotion();
    const tick = () => {
      const now = performance.now();
      const list = segs.current;
      const active = list.find((seg) => seg.start <= now && now < seg.end);
      setPlaying(true);
      const next = list.find((seg) => seg.start > now);
      if (active) {
        const t = (now - active.start) / (active.end - active.start);
        setHead(reduced ? active.from : active.from + (active.to - active.from) * t);
        const mine = replaying.current;
        const index = active.note
          ? mine === "target"
            ? target.indexOf(active.note)
            : currentRef.current.notes.indexOf(active.note)
          : -1;
        setLit(index >= 0 ? { kind: mine === "target" ? "target" : "own", index } : null);
      } else {
        setLit(null);
        if (next) setHead(next.from);
        else if (list.length && now >= queueEnd.current) {
          setHead(replaying.current ? (replaying.current === "target" ? lastBeat(target) : currentRef.current.time) : currentRef.current.time);
          segs.current = [];
          setPlaying(false);
          if (replaying.current) {
            replaying.current = null;
            setReplay(null);
          }
          frame.current = 0;
          return;
        }
      }
      frame.current = requestAnimationFrame(tick);
    };
    if (!frame.current) frame.current = requestAnimationFrame(tick);
  }, [target]);

  useEffect(() => {
    onReady?.(true);
    return () => {
      onReady?.(false);
      clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Neue Aufgabe: Ansicht zurücksetzen.
  useEffect(() => {
    last.current = null;
    clear(initial.time);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);

  /** Neue Töne und Pausen aus dem letzten Programmschritt einplanen und abspielen. */
  useEffect(() => {
    const before = last.current;
    last.current = current;
    if (!before || state.steps === 0 || current.notes.length < before.notes.length || current.time < before.time) {
      clear(current.time);
      return;
    }
    if (replaying.current) clear(current.time);
    const fresh = current.notes.slice(before.notes.length);
    if (!fresh.length && current.time === before.time) return;
    const now = performance.now();
    let cursor = before.time;
    const plan: Seg[] = [];
    let start = naechsterStart(now, queueEnd.current, leadRef.current);
    const add = (seg: Omit<Seg, "start" | "end">) => {
      const length = (seg.to - seg.from) * beatMs;
      plan.push({ ...seg, start, end: start + length });
      start += length;
    };
    for (const note of fresh) {
      if (note.start > cursor + 1e-9) add({ from: cursor, to: note.start, kind: "rest" });
      add({ from: note.start, to: note.start + note.dur, kind: "note", note });
      cursor = note.start + note.dur;
    }
    if (current.time > cursor + 1e-9) add({ from: cursor, to: current.time, kind: "rest" });
    const sound = istTonAn();
    if (sound) entsperren();
    machine.current?.einsaetze(plan.filter((seg) => seg.note).map((seg) => ({ at: seg.start, key: keyOf(seg.note!), vel: seg.note!.vel, floete: seg.note!.inst === "floete" })));
    for (const seg of plan)
      if (seg.note)
        spielen(
          { lane: seg.note.lane, pitch: seg.note.pitch, vel: seg.note.vel, inst: seg.note.inst, dauer: (seg.end - seg.start) / 1000 },
          Math.max(0, (seg.start - performance.now()) / 1000),
        );
    segs.current = [...segs.current.filter((seg) => seg.end > now), ...plan];
    queueEnd.current = start;
    // Für die Anzeige: Block und Zeile dieses Schritts leuchten, wenn sein Ton klingt (bzw. die Pause beginnt); das Ergebnis kommt nach dem Ende.
    const hit = plan.find((seg) => seg.note) ?? plan[0];
    if (hit) zeitplan.schritt(state.steps, hit.start);
    zeitplan.ende(start);
    const lastNote = fresh[fresh.length - 1];
    if (lastNote)
      setLive(
        lastNote.lane === "trommel"
          ? `${drumName(lastNote.pitch)}, ${positionText(lastNote.start, perBar)}`
          : `${toneName(lastNote.pitch)}, ${positionText(lastNote.start, perBar)}`,
      );
    // Das Programm läuft im Takt weiter: erst kurz vor dem Ende des Stücks geht es zum nächsten Befehl.
    const wait = haltezeit(start - now, leadRef.current, MUSIK_STEP_MS / (speedRef.current * SLOW_MOTION));
    clearTimeout(busyTimer.current);
    if (wait > 0) {
      setBusy(true);
      busyTimer.current = setTimeout(() => setBusy(false), wait);
    } else setBusy(false);
    loop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  // --- Anhören ---------------------------------------------------------------------------------------------------
  const abspielen = (kind: "own" | "target") => {
    if (replaying.current === kind) {
      clear(currentRef.current.time);
      return;
    }
    clear(0);
    const notes = kind === "target" ? target : currentRef.current.notes;
    if (!notes.length) return;
    const now = performance.now() + 60 + leadRef.current;
    entsperren();
    let cursor = 0;
    let at = now;
    const plan: Seg[] = [];
    for (const note of notes) {
      if (note.start > cursor + 1e-9) {
        const length = (note.start - cursor) * beatMs;
        plan.push({ from: cursor, to: note.start, start: at, end: at + length, kind: "rest" });
        at += length;
      }
      const length = note.dur * beatMs;
      plan.push({ from: note.start, to: note.start + note.dur, start: at, end: at + length, kind: "note", note });
      spielen(
        { lane: note.lane, pitch: note.pitch, vel: note.vel, inst: note.inst, dauer: length / 1000 },
        (at - performance.now()) / 1000,
      );
      at += length;
      cursor = note.start + note.dur;
    }
    machine.current?.einsaetze(plan.filter((seg) => seg.note).map((seg) => ({ at: seg.start, key: keyOf(seg.note!), vel: seg.note!.vel, floete: seg.note!.inst === "floete" })));
    segs.current = plan;
    queueEnd.current = at;
    replaying.current = kind;
    setReplay(kind);
    loop();
  };

  const previewKey = (pitch: number) => {
    entsperren();
    spielen({ lane: "ton", pitch, vel: 3, inst: currentRef.current.instrument, dauer: 0.6 }, 0);
    setPressed(pitch);
    clearTimeout(keyTimer.current);
    keyTimer.current = setTimeout(() => setPressed(null), 1600);
  };
  useEffect(() => () => clearTimeout(keyTimer.current), []);

  // --- Maße ------------------------------------------------------------------------------------------------------
  const scroller = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 640, height: 300 });
  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const measure = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);
  const { width } = size;
  const TOP = 34;

  // Handy: Die feste Leiste unten (Start/Pause, später „Geschafft“) darf die Schilder am Fuß der Bühne nie zudecken. Statt auf ein
  // Zeitfenster zu warten, richtet die Ansicht die Bühne immer wieder neu aus: beim Start, wenn die Erfolgsleiste erscheint und
  // wenn sich die Seite ändert. Auf dem Tablet (hochkant) rückt beim Start die ganze Welt (Bühne und Rolle) ins Bild, nicht der Editor.
  useEffect(() => {
    if (state.steps === 0) return;
    const schmal = window.innerWidth < 700;
    const mittel = window.innerWidth >= 700 && window.innerWidth < 1000;
    const quer = window.innerWidth >= 1000;
    if (!schmal && !mittel && !quer) return;
    const box = stageBox.current;
    if (!box) return;
    const sichern = () => {
      if (quer) {
        // Passt die Bühne in niedrigen Fenstern nicht ganz unter die Aufgabe, rollt die linke Spalte beim Start zu ihr.
        const spalte = box.closest<HTMLElement>(".st-task__left");
        const stage = box.closest<HTMLElement>(".st-stage");
        if (!spalte || !stage) return;
        // Auch der Kasten darunter (Variablen, Eingabe) kommt mit ins Bild, solange die Bühne oben nicht angeschnitten wird.
        const oben = stage.getBoundingClientRect().top - spalte.getBoundingClientRect().top;
        const weg = Math.min(spalte.scrollHeight - spalte.clientHeight - spalte.scrollTop, oben);
        if (Math.abs(weg) > 1) spalte.scrollBy({ top: weg, behavior: reducedMotion() ? "auto" : "smooth" });
        return;
      }
      if (mittel) {
        const view = box.closest<HTMLElement>(".musik-view");
        const vr = view?.getBoundingClientRect();
        if (view && vr && (vr.top < 56 || vr.bottom > window.innerHeight)) view.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" });
        return;
      }
      const dock = document.querySelector<HTMLElement>(".st-dock");
      const hoehe = dock ? dock.getBoundingClientRect().height : 100;
      const grenze = window.innerHeight - hoehe - 12;
      const r = box.getBoundingClientRect();
      // Auch nach oben: Wer im Editor startet, sieht beim Abspielen Rolle und Bühne, nicht die Blöcke.
      if (Math.abs(r.bottom - grenze) > 4) window.scrollBy({ top: r.bottom - grenze, behavior: "auto" });
    };
    const first = state.steps === 1;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (first) timer = setTimeout(sichern, 0);
    let sawDone = !!document.querySelector(".st-dock--done");
    // Tablet quer: Kommt im Lauf ein Kasten unter der Bühne dazu, rückt die Spalte nach.
    const spalte = quer ? box.closest<HTMLElement>(".st-task__left") : null;
    let inhalt = spalte?.scrollHeight ?? 0;
    let pruefung = 0;
    const observer = new MutationObserver(() => {
      if (spalte && !pruefung)
        pruefung = requestAnimationFrame(() => {
          pruefung = 0;
          if (spalte.scrollHeight > inhalt + 1) sichern();
          inhalt = spalte.scrollHeight;
        });
      const done = !!document.querySelector(".st-dock--done");
      if (done && !sawDone) sichern();
      sawDone = done;
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    return () => {
      if (timer) clearTimeout(timer);
      cancelAnimationFrame(pruefung);
      observer.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.steps === 1, state.steps > 0]);

  const played = current.notes;
  const tones = [...target, ...played].filter((note) => note.lane === "ton");
  const hasTone = tones.length > 0;
  const hasDrum = [...target, ...played].some((note) => note.lane === "trommel");
  /** Die Orgelpfeifen der Flöte stehen nur in Aufgaben auf der Bühne, in denen es die Flöte gibt. */
  const mitFloete = !hasTone ? "keine" : target.some((note) => note.inst === "floete") ? "wichtig" : task.available.includes("setInstrument") ? "kulisse" : "keine";
  const volumeShown = !!setup.checkVolume && hasTone;
  const endBeat = Math.max(
    current.time,
    ...target.map((note) => note.start + note.dur),
    ...played.map((note) => note.start + note.dur),
    0,
  );
  const beats = roundUpBars(Math.max(endBeat, perBar * 2), perBar);
  let lo = hasTone ? Math.min(...tones.map((n) => n.pitch)) - 1 : 0;
  let hi = hasTone ? Math.max(...tones.map((n) => n.pitch)) + 1 : 0;
  lo = Math.max(0, lo);
  hi = Math.min(14, hi);
  while (hasTone && hi - lo + 1 < MIN_ROWS) {
    if (hi < 14) hi++;
    if (hi - lo + 1 < MIN_ROWS && lo > 0) lo--;
  }
  const toneRows = hasTone ? hi - lo + 1 : 0;
  const beatW = Math.max(26, Math.min(130, Math.floor((width - 2 * PAD) / beats)));
  const rollW = beats * beatW + 2 * PAD;
  // Tablet quer: wenig Höhe. Bei Notenkarte oder vielen Zeilen rückt die Bühne unter die Rolle.
  const flach = typeof window !== "undefined" && !!window.matchMedia?.("(min-width: 1000px) and (max-height: 900px)").matches;
  const zeilen = toneRows + (hasDrum ? 2 : 0);
  const eng = card.length > 0 || zeilen >= 7;
  /** Sehr viele Zeilen (oder Notenkarte und Trommeln dazu) auf dem Tablet quer: flache Zeilen, keine Lochreihe; der Platz gehört der Maschine */
  const dicht = flach && (toneRows > 10 || (card.length > 0 && zeilen >= 8));
  const loch = dicht ? 4 : 14;
  const minRow = volumeShown ? 26 : flach && toneRows > 10 ? 15 : 17;
  const gapDrum = hasTone && hasDrum ? 10 : 0;
  const fixed = TOP + Math.min(8, loch) + gapDrum;
  const minHeight = fixed + toneRows * minRow + (hasDrum ? 2 * 23 : 0);
  // Bei wenigen Zeilen sind die Stifte hoch genug für ihren Namen
  const pref = fixed + toneRows * (volumeShown ? 26 : dicht ? minRow : zeilen <= (card.length ? 5 : 7) ? 22 : 18) + (hasDrum ? 2 * (dicht ? 23 : 34) : 0);
  const unit = hasTone || hasDrum ? Math.floor((size.height - fixed) / Math.max(1, toneRows + (hasDrum ? 2.6 : 0))) : 22;
  const ROW_H = Math.max(minRow, Math.min(hasTone ? 30 : 46, unit));
  const DRUM_H = Math.max(width < 460 && !dicht ? 30 : 23, Math.min(52, Math.round(ROW_H * 1.3)));
  const yTone = (pitch: number) => TOP + (hi - pitch) * ROW_H;
  const drumTop = TOP + toneRows * ROW_H + gapDrum;
  const drumRows = hasDrum ? 2 * DRUM_H : 0;
  const height = drumTop + drumRows + loch;
  const x = (beat: number) => PAD + beat * beatW;
  const gridW = beats * beatW;

  // Nach dem Lauf zeigt die Rolle die erste abweichende Stelle (Form und Farbe, nicht nur Farbe).
  const finished = state.status === "success" || state.status === "error";
  const problem = finished && !replay ? firstProblem(played, target, setup) : undefined;
  const wrongIndex = problem && problem.index < played.length ? problem.index : -1;
  const problemStart = problem ? (target[problem.index]?.start ?? played[problem.index]?.start ?? 0) : 0;
  // Nach einem Lauf mit Fehler steht der Abspielkopf an der Fehlerstelle (Linie, „!“ und Text stimmen überein).
  const headShown = problem && !playing && !replay ? problemStart : head;

  // Der Abspielstrich bleibt im sichtbaren Bereich.
  useEffect(() => {
    const element = scroller.current;
    if (!element || element.scrollWidth <= element.clientWidth) return;
    const px = x(head);
    if (px < element.scrollLeft + 24 || px > element.scrollLeft + element.clientWidth - 24)
      element.scrollLeft = Math.max(0, px - element.clientWidth * 0.4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [head, beatW]);

  // --- Maschine (3D): Spalten, Stifte, Stellung, Leuchten -------------------------------------------------------
  const spalten = useMemo<Spalte[]>(() => {
    const list: Spalte[] = [];
    if (hasTone) for (let p = lo; p <= hi; p++) list.push({ key: `t${p}`, art: "ton", pitch: p, name: toneName(p) });
    if (hasDrum) {
      list.push({ key: "d0", art: "klein", pitch: 0, name: "klein" });
      list.push({ key: "d1", art: "gross", pitch: 1, name: "groß" });
    }
    return list;
  }, [hasTone, hasDrum, lo, hi]);
  useEffect(() => {
    machine.current?.planen(spalten, beats, perBar, mitFloete);
    machine.current?.stifte(pinsOf(replay === "target" ? target : played));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spalten, beats, perBar, mitFloete, ready3d]);
  useEffect(() => {
    machine.current?.stifte(pinsOf(replay === "target" ? target : played));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [played, replay, target]);
  const leadBeats = beatMs > 0 ? lead / beatMs : 0;
  useEffect(() => {
    machine.current?.stellung(head + (playing ? leadBeats : 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [head, playing, ready3d]);
  const litNote = lit ? (lit.kind === "target" ? target[lit.index] : played[lit.index]) : undefined;
  const litKey = litNote ? keyOf(litNote) : pressed !== null ? `t${pressed}` : null;
  useEffect(() => {
    machine.current?.leuchten(litKey);
  }, [litKey, ready3d]);

  const targetText = notesAsText(target, perBar, volumeShown);
  const playedText = notesAsText(
    played.filter((note) => !note.fest),
    perBar,
    volumeShown,
  );
  const mine = played.filter((note) => !note.fest).length;
  const wantedNotes = target.filter((note) => !note.fest);
  const wanted = wantedNotes.length;
  const zahl = zaehlung(current, setup);
  const label = `Notenrolle${setup.name ? ` „${setup.name}“` : ""}: Das Ziel hat ${wanted} ${wanted === 1 ? "Ton" : "Töne"}, du hast ${mine} gespielt.`;
  const beatLit = Math.floor(head + 1e-9);
  /** Lautstärke als Dicke des Stifts: 1 ist schmal, 5 füllt die Zeile. */
  const inset = width < 460 ? 4 : 3;
  const thick = (vel: number) => (ROW_H - (width < 460 ? 8 : 6)) * (volumeShown ? 0.36 + 0.128 * vel : 1);
  const noteY = (note: MusikNote) => yTone(note.pitch) + 2 + (ROW_H - 4 - thick(note.vel)) / 2;
  const anyFloete = [...target, ...played].some((note) => note.inst === "floete");
  const sameSpot = (p: MusikNote, note: MusikNote) =>
    p.lane === note.lane && p.pitch === note.pitch && Math.abs(p.start - note.start) < 1e-6 && Math.abs(p.dur - note.dur) < 1e-6;
  /** Ein gespielter Ton, der alles Geprüfte trifft, verdeckt sein Ziel. */
  const deckt = (note: MusikNote) =>
    played.some(
      (p) => sameSpot(p, note) && (!setup.checkVolume || p.vel === note.vel) && (!setup.checkInstrument || p.inst === note.inst),
    );
  const zielKasten = (note: MusikNote, key: string, more: string) => {
    const h = thick(note.vel);
    const box = {
      x: x(note.start) + inset,
      y: noteY(note),
      width: Math.max(6, note.dur * beatW - 2 * inset),
      height: h,
      rx: Math.min(h / 2, 9),
    };
    // Sehr kurze Töne: feine Striche in ganzer Zahl und kleine Rundung, damit das Kästchen ein Kästchen bleibt
    const klein = box.width < 26;
    if (klein) box.rx = Math.min(box.rx, 3);
    return (
      <g key={key}>
        <rect {...box} pathLength={klein ? 40 : undefined} className={`musik-ziel t${note.pitch % 7}${klein ? " is-klein" : ""}${more}`} />
        {note.inst === "floete" && <rect {...box} fill={`url(#${uid}-floete)`} />}
      </g>
    );
  };

  // Figur an der Kurbel (3D, in der Maschine)
  const pose: MusikPose =
    playing || lit ? "schlag" : state.status === "success" && !replay ? "jubel" : state.status === "error" && !replay ? "huch" : "ruhe";
  useEffect(() => {
    machine.current?.figur(figur);
    machine.current?.pose(pose);
  }, [figur, pose, ready3d]);

  const ziffern = zahl.total > 9 ? Number(zahl.right < 10) + Number(state.steps < 10) : 0;
  return (
    <div ref={viewEl} data-ziffern={ziffern} className={`musik-view w-voll${eng ? " is-eng" : ""}${toneRows > 10 ? " is-viel" : ""}${volumeShown ? " is-laut" : ""}${card.length ? " is-karte" : ""}`} role="group" aria-label={`Nutrottos Spieluhr${setup.name ? `: ${setup.name}` : ""}`}>
      {/* Hintergrund der ganzen Ansicht: die Murmel-Spieluhr auf ihrer Gartenbühne, Nutrotto kurbelt die Walze */}
      <div className="musik-szene" ref={stage3dEl} aria-hidden="true" />
      <div className="musik-hud">
        <p className="musik-aufgabe">
          <strong>{task.title}</strong> {firstSentence(task.description)}{" "}
          <button
            type="button"
            className="musik-zur-stelle"
            onClick={() => document.querySelector(".st-taskcard")?.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" })}
          >
            Ganze Aufgabe
          </button>
        </p>
        <div className="musik-ziel-box">
          <span className="musik-ziel-kicker">Spiele diese Melodie</span>
          {setup.name && <strong className="musik-ziel-name">{setup.name}</strong>}
          {zahl.total > 0 && !card.length ? (
            <span
              className="musik-fortschritt"
              role="progressbar"
              aria-label="Fortschritt"
              title="Richtig gespielt: So viele Töne vom Anfang stimmen schon mit dem Ziel überein."
              aria-valuemin={0}
              aria-valuemax={zahl.total}
              aria-valuenow={zahl.right}
              aria-valuetext={`${zahl.right} von ${zahl.total} richtig`}
            >
              <i style={{ width: `${Math.min(1, zahl.right / zahl.total) * 100}%` }} />
              {/* ein Fach je Ton */}
              <b style={{ backgroundSize: `${100 / zahl.total}% 100%` }} />
            </span>
          ) : null}
        </div>
        <div className="musik-controls">
          <div className="musik-lautsprecher" role="group" aria-label="Lautsprecher">
            <button
              type="button"
              role="switch"
              aria-checked={ton}
              className={`musik-ton${ton ? " is-on" : ""}`}
              onClick={() => setTonAn(!ton)}
              title="Ton an oder stumm schalten. Die Notenrolle zeigt auch ohne Ton alles."
            >
              {ton ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
              <span className="musik-ton-text">{ton ? "Ton an" : "Ton aus"}</span>
            </button>
            <label className="musik-pegel" title="Mein Lautsprecher: leiser oder lauter. Mit Kopfhörern erst leise einstellen.">
              <input
                type="range"
                min={1}
                max={3}
                step={1}
                value={pegel}
                disabled={!ton}
                onChange={(event) => setPegel(Number(event.target.value))}
                aria-label="Mein Lautsprecher: 1 leise, 3 laut"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Fenster zur Maschine: hier bleibt die Szene frei */}
      <div className={`musik-maschine${ohne3d ? " is-leer" : ""}`} aria-hidden="true" ref={stageBox} />

      {card.length > 0 && (
        <div className="musik-karte">
          <strong>Notenkarte (Ton, Dauer)</strong>
          <ol className="musik-card" aria-label="Notenkarte">
            {card.map((entry, i) => (
              <li
                key={i}
                className={i < current.cardPos ? "is-done" : i === current.cardPos ? "is-next" : undefined}
                aria-label={`${entry.pause ? "Pause" : toneName(entry.pitch)}, ${entry.dur} ${entry.dur === 1 ? "Schlag" : "Schläge"}${i < current.cardPos ? ", schon gespielt" : ""}`}
              >
                <span aria-hidden="true">{entry.pause ? "–" : toneName(entry.pitch)}</span>
                <small aria-hidden="true">{entry.dur}</small>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Arbeitsblatt: die abgewickelte Notenrolle */}
      <div className="musik-blatt">
      {hasTone && (() => {
        const pitches = [...new Set(tones.map((note) => note.pitch))].sort((x, y) => x - y);
        const octave = (pitch: number) => /\d+$/.exec(toneName(pitch))?.[0] ?? "";
        const same = pitches.every((pitch) => octave(pitch) === octave(pitches[0]));
        return (
          <p className="musik-zuordnung" aria-label="Töne als Zahlen">
            {pitches.map((pitch, i) => (
              <span key={pitch}>
                {i > 0 ? " · " : ""}
                <strong>{pitch}</strong> = {same ? toneName(pitch).replace(/\d+$/, "") : toneName(pitch)}
              </span>
            ))}
          </p>
        );
      })()}
        <div className="musik-rollen" style={{ minHeight, maxHeight: height + 2, flexBasis: pref }}>
          <svg className="musik-kamm" width={KEY_W} height={height} viewBox={`0 0 ${KEY_W} ${height}`}>
            <rect x="0" y="0" width={KEY_W} height={height} className="musik-kamm-grund" />
            <rect x="0" y="0" width={KEY_W} height={TOP} className="musik-kamm-kopf" />
            <text x={KEY_W / 2} y={TOP / 2 + 4} textAnchor="middle" className="musik-kamm-titel">
              {hasTone ? "Töne" : "Trommeln"}
            </text>
            <g role="group" aria-label="Töne anhören">
              {hasTone &&
                Array.from({ length: toneRows }, (_, i) => {
                  const pitch = hi - i;
                  const keyLit =
                    pressed === pitch ||
                    (litNote?.lane === "ton" && litNote.pitch === pitch);
                  // Tiefe Töne sind lange, hohe Töne kurze Stäbe, wie auf der Bühne
                  const tineW = KEY_W - 9 - (pitch / 14) * 8;
                  return (
                    <g
                      key={pitch}
                      role="button"
                      tabIndex={roving === pitch ? 0 : -1}
                      aria-label={`Ton ${pitch}, ${toneName(pitch)}, anhören`}
                      className={`musik-taste t${pitch % 7}${keyLit ? " is-lit" : ""}`}
                      onClick={() => previewKey(pitch)}
                      onFocus={() => setRoving(pitch)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          previewKey(pitch);
                        }
                        const move = event.key === "ArrowUp" ? 1 : event.key === "ArrowDown" ? -1 : 0;
                        if (move) {
                          event.preventDefault();
                          const next = Math.min(hi, Math.max(lo, pitch + move));
                          setRoving(next);
                          (event.currentTarget.parentElement?.querySelector(`[data-pitch="${next}"]`) as SVGElement | null)?.focus();
                        }
                      }}
                      data-pitch={pitch}
                    >
                      <rect x={6} y={yTone(pitch) + 1.5} width={tineW} height={ROW_H - 3} rx={Math.min(6, (ROW_H - 3) / 2)} className="musik-taste-flaeche" />
                      <rect x={8} y={yTone(pitch) + 2.5} width={tineW - 4} height={Math.max(2, (ROW_H - 3) * 0.32)} rx="3" fill={`url(#${uid}-glanz)`} className="musik-glanz-flaeche" />
                      <rect x={10} y={yTone(pitch) + 3.5} width={24} height={ROW_H - 7} rx={Math.min(5, (ROW_H - 7) / 2)} className="musik-taste-schild" />
                      <text x={22} y={yTone(pitch) + ROW_H / 2 + (dicht ? 4.5 : 5)} textAnchor="middle" className="musik-taste-text musik-taste-zahl">
                        {pitch}
                      </text>
                      <text x={40} y={yTone(pitch) + ROW_H / 2 + (dicht ? 4.5 : 5)} className="musik-taste-text">
                        {toneName(pitch)}
                      </text>
                    </g>
                  );
                })}
              {hasDrum &&
                [1, 0].map((pitch) => (
                  <g key={`t${pitch}`}>
                    <rect x={7} y={drumTop + (pitch === 1 ? 0 : DRUM_H) + 2} width={KEY_W - 14} height={DRUM_H - 4} rx="7" className="musik-taste-flaeche" />
                    <g className="musik-trommel-symbol">
                      <rect x={19 - (pitch === 1 ? 7 : 4.5)} y={drumTop + (pitch === 1 ? 0 : DRUM_H) + DRUM_H / 2 - (pitch === 1 ? 3.5 : 2)} width={pitch === 1 ? 14 : 9} height={pitch === 1 ? 9 : 6} rx="1.5" />
                      <ellipse cx={19} cy={drumTop + (pitch === 1 ? 0 : DRUM_H) + DRUM_H / 2 - (pitch === 1 ? 3.5 : 2)} rx={pitch === 1 ? 7 : 4.5} ry={pitch === 1 ? 3.2 : 2.2} className="musik-trommel-fell" />
                    </g>
                    <text x={29} y={drumTop + (pitch === 1 ? 0 : DRUM_H) + DRUM_H / 2 + 4} className="musik-taste-text musik-trommel-name">
                      {pitch === 1 ? "groß" : "klein"}
                    </text>
                  </g>
                ))}
            </g>
          </svg>

          <i className="musik-holzrolle" aria-hidden="true" />
          <div
            className="musik-scroll"
            ref={scroller}
            tabIndex={0}
            role="region"
            aria-label="Notenrolle, zum Lesen waagerecht verschiebbar"
          >
            <svg className="musik-roll" width={rollW} height={height} viewBox={`0 0 ${rollW} ${height}`} role="group" aria-label={label}>
              <defs>
                <linearGradient id={`${uid}-glanz`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#fff" stopOpacity="0.7" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </linearGradient>
                <radialGradient id={`${uid}-stift`} cx="35%" cy="30%" r="75%">
                  <stop offset="0" stopColor="#fff6d2" />
                  <stop offset="0.45" stopColor="#efbf52" />
                  <stop offset="1" stopColor="#99691a" />
                </radialGradient>
                <pattern id={`${uid}-falsch`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <line x1="0" y1="0" x2="0" y2="6" className="musik-falsch-streifen" strokeWidth="2.2" />
                </pattern>
                <pattern id={`${uid}-loch`} width={beatW / 4} height="14" x={PAD} y={height - 14} patternUnits="userSpaceOnUse">
                  <rect x={beatW / 8 - 2.5} y="5" width="5" height="4" rx="1.6" className="musik-loch" />
                </pattern>
                <pattern id={`${uid}-floete`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
                  <line x1="0" y1="0" x2="0" y2="6" className="musik-floete-streifen" strokeWidth="2" />
                </pattern>
              </defs>
              <g aria-hidden="true">
                <rect x="0" y="0" width={rollW} height={height} className="musik-papier" />
                {/* Zeilen: Töne mit c sind etwas stärker getönt, damit man sich zurechtfindet */}
                {hasTone &&
                  Array.from({ length: toneRows }, (_, i) => {
                    const pitch = hi - i;
                    return (
                      <rect
                        key={i}
                        x={PAD}
                        y={TOP + i * ROW_H}
                        width={gridW}
                        height={ROW_H}
                        className={pitch % 7 === 0 ? "musik-zeile-c" : i % 2 ? "musik-zeile-b" : "musik-zeile-a"}
                      />
                    );
                  })}
                {hasDrum && <rect x={PAD} y={drumTop} width={gridW} height={drumRows} className="musik-zeile-b" />}
                {/* Lochreihe am unteren Rand: hier greifen die Zähne der Rollen */}
                {!dicht && <rect x={PAD} y={height - loch} width={gridW} height={loch} fill={`url(#${uid}-loch)`} />}
                <rect x="0" y="0" width={rollW} height={TOP} className="musik-lineal" />
                {playing && <rect x={x(beatLit)} y={TOP} width={beatW} height={height - TOP} className="musik-lauflicht" />}
                {problem && (
                  <rect x={x(problemStart)} y={TOP} width={beatW} height={height - TOP} className="musik-fehlband" />
                )}
                {Array.from({ length: beats + 1 }, (_, b) => (
                  <line
                    key={b}
                    x1={x(b)}
                    x2={x(b)}
                    y1={b % perBar === 0 ? 2 : TOP - 10}
                    y2={height}
                    className={b % perBar === 0 ? "musik-taktstrich" : "musik-schlagstrich"}
                  />
                ))}
                {Array.from({ length: Math.floor(beats / perBar) }, (_, bar) => (
                  <text key={bar} x={x(bar * perBar) + 6} y={14} className="musik-takt-nr">
                    {beatW * perBar >= 84 ? `Takt ${bar + 1}` : bar + 1}
                  </text>
                ))}
                {Array.from({ length: beats }, (_, b) => {
                  const on = playing && b === beatLit;
                  return (
                    <g key={b}>
                      {on && <circle cx={x(b) + beatW / 2} cy={TOP - 10} r={width < 460 ? 7.5 : 9} className="musik-schlag-licht" />}
                      <text x={x(b) + beatW / 2} y={TOP - 6} textAnchor="middle" className={`musik-schlag-nr${b % perBar === 0 ? " is-eins" : ""}${on ? " is-lit" : ""}`}>
                        {(b % perBar) + 1}
                      </text>
                    </g>
                  );
                })}
                {hasTone &&
                  Array.from({ length: toneRows + 1 }, (_, i) => (
                    <line key={i} x1={PAD} x2={PAD + gridW} y1={TOP + i * ROW_H} y2={TOP + i * ROW_H} className="musik-zeile" />
                  ))}
                {hasDrum && (
                  <>
                    <line x1={PAD} x2={PAD + gridW} y1={drumTop + DRUM_H} y2={drumTop + DRUM_H} className="musik-zeile" />
                    <line x1={PAD} x2={PAD + gridW} y1={drumTop} y2={drumTop} className="musik-spurrand" />
                    <line x1={PAD} x2={PAD + gridW} y1={drumTop + drumRows} y2={drumTop + drumRows} className="musik-spurrand" />
                  </>
                )}

                {/* Vorlage: Geister-Noten in der Farbe der Tonhöhe, gestrichelt */}
                {target.map((note, i) => {
                  const isLit = lit?.kind === "target" && lit.index === i;
                  if (note.lane === "trommel") {
                    // Richtig gespielte Schläge blenden ihren Ziel-Ring aus (wie bei Tönen der Chip sein Ziel deckt).
                    if (!isLit && played.some((p) => p.lane === "trommel" && p.pitch === note.pitch && Math.abs(p.start - note.start) < 1e-6)) return null;
                    const cy = drumTop + (note.pitch === 1 ? 0 : DRUM_H) + DRUM_H / 2;
                    return (
                      <circle
                        key={`z${i}`}
                        cx={x(note.start) + Math.min(beatW * 0.35, 12)}
                        cy={cy}
                        r={note.pitch === 1 ? 11 : 8}
                        className={`musik-ziel-trommel${isLit ? " is-lit" : ""}`}
                      />
                    );
                  }
                  // Ein richtig gespielter Ton deckt sein Ziel: Das gestrichelte Ziel darunter schimmerte sonst als welliger Rand um den Chip.
                  if (deckt(note) && !isLit) return null;
                  return zielKasten(note, `z${i}`, `${note.fest ? " is-fest" : ""}${isLit ? " is-lit" : ""}`);
                })}

                {/* Gespielt: farbige Stifte mit Metallkopf */}
                {played.map((note, i) => {
                  const isLit = lit?.kind === "own" && lit.index === i;
                  const wrong = i === wrongIndex;
                  if (note.lane === "trommel") {
                    const cx = x(note.start) + Math.min(beatW * 0.35, 12);
                    const cy = drumTop + (note.pitch === 1 ? 0 : DRUM_H) + DRUM_H / 2;
                    const r = note.pitch === 1 ? 9.5 : 6.5;
                    return (
                      <g key={`g${i}`}>
                        <circle
                          cx={cx}
                          cy={cy}
                          r={r}
                          className={`musik-trommel${isLit ? " is-lit" : ""}${wrong ? " is-falsch" : ""}${note.fest ? " is-fest" : ""}`}
                        />
                        <ellipse cx={cx - r * 0.25} cy={cy - r * 0.35} rx={r * 0.45} ry={r * 0.25} fill={`url(#${uid}-glanz)`} className="musik-glanz-flaeche" />
                      </g>
                    );
                  }
                  const w = Math.max(6, note.dur * beatW - 2 * inset);
                  const h = thick(note.vel);
                  const y0 = noteY(note);
                  const x0 = x(note.start) + inset;
                  const rx = Math.min(h / 2, 9);
                  const pin = w >= 36;
                  // Der Name steht nur auf dem Stift, wenn er hineinpasst; sonst nennt ihn die Taste links in derselben Zeile.
                  const benannt = h >= 13.5 && w >= (pin ? 40 : 25);
                  const pinR = Math.max(2.2, Math.min(3.8, h * 0.17));
                  return (
                    <g key={`g${i}`} className={`musik-stift t${note.pitch % 7}`}>
                      <rect x={x0 + 1} y={y0 + 2.5} width={w} height={h} rx={rx} className="musik-stift-schatten" />
                      <rect
                        x={x0}
                        y={y0}
                        width={w}
                        height={h}
                        rx={rx}
                        className={`musik-ton-note ${note.inst}${isLit ? " is-lit" : ""}${wrong ? " is-falsch" : ""}${note.fest ? " is-fest" : ""}`}
                      />
                      {note.inst === "floete" && <rect x={x0} y={y0} width={w} height={h} rx={rx} fill={`url(#${uid}-floete)`} />}
                      {wrong && <rect x={x0} y={y0} width={w} height={h} rx={rx} fill={`url(#${uid}-falsch)`} />}
                      <rect x={x0 + 2} y={y0 + 1.5} width={Math.max(2, w - 4)} height={Math.max(2, h * 0.34)} rx={Math.min(rx, 4)} fill={`url(#${uid}-glanz)`} className="musik-glanz-flaeche" />
                      {pin && (
                        <circle cx={x0 + rx * 0.9 + 3} cy={y0 + h / 2} r={pinR} fill={`url(#${uid}-stift)`} className="musik-metallstift" />
                      )}
                      {benannt && (
                        <text x={pin ? x0 + rx * 0.9 + 3 + pinR + 5 : x0 + w / 2} textAnchor={pin ? "start" : "middle"} y={y0 + h / 2 + 4.5} className={`musik-note-text${wrong ? " is-falsch-text" : ""}`}>
                          {toneName(note.pitch)}
                        </text>
                      )}
                    </g>
                  );
                })}
                {/* Lautstärke oder Instrument falsch: Die Ziel-Kontur liegt über dem Stift, sonst wäre sie verdeckt. */}
                {target.map((note, i) =>
                  note.lane === "ton" && !deckt(note) && played.some((p) => sameSpot(p, note))
                    ? zielKasten(note, `u${i}`, " is-drueber")
                    : null,
                )}
                {/* Die Stelle, an der es nicht passt: Zahl des Schlags mit „!“ (auch wenn dort ein Ton fehlt) */}
                {problem && (
                  <g>
                    <rect x={x(problemStart) + 1} y={TOP - 17} width={beatW - 2} height={16} rx="8" className="musik-falsch-marke" />
                    <text x={x(problemStart) + beatW / 2} y={TOP - 4.5} textAnchor="middle" className="musik-falsch-zeichen">
                      {Math.abs((problemStart % perBar) - Math.round(problemStart % perBar)) < 1e-6 ? `${Math.round(problemStart % perBar) + 1} !` : "!"}
                    </text>
                  </g>
                )}
                {/* Abspielstrich */}
                <line x1={x(headShown)} x2={x(headShown)} y1={TOP - 2} y2={height} className="musik-strich" />
                <path d={width < 460 ? `M ${x(headShown) - 4} ${TOP - 1} L ${x(headShown) + 4} ${TOP - 1} L ${x(headShown)} ${TOP + 5} Z` : `M ${x(headShown) - 6} ${TOP - 2} L ${x(headShown) + 6} ${TOP - 2} L ${x(headShown)} ${TOP + 7} Z`} className="musik-strich-kopf" />
              </g>
            </svg>
          </div>
          <i className="musik-holzrolle" aria-hidden="true" />
        </div>
        {problem && state.error?.message && (
          <p className="musik-kurz">
            Das Zeichen „!“ zeigt, wo es nicht passt. Was zu tun ist, steht im Hinweis unten.{" "}
            <button
              type="button"
              className="musik-zur-stelle"
              onClick={() => {
                const target = document.querySelector<HTMLElement | SVGElement>(".cm-error-line, .nutrotto-block-error");
                (target ?? document.querySelector(".st-editor"))?.scrollIntoView({ block: "center", behavior: reducedMotion() ? "auto" : "smooth" });
              }}
            >
              Zur Fehlerstelle
            </button>
          </p>
        )}
        <div className="musik-blatt-fuss">
          <div className="musik-gruppe" role="group" aria-label="Anhören">
            <Button
              size="small"
              variant="secondary"
              onClick={() => abspielen("target")}
              icon={replay === "target" ? <Square size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
              aria-pressed={replay === "target"}
              aria-label={replay === "target" ? "Ziel anhalten" : "Ziel anhören"}
            >
              <span>
                {replay === "target" ? "Anhalten" : "Ziel"}
                {replay === "target" ? "" : <span className="musik-hoeren"> anhören</span>}
              </span>
            </Button>
            <span
              className="musik-eigen-wrap"
              title={!played.some((note) => !note.fest) && !replay ? "Erst starten, dann kannst du dein Spiel anhören." : undefined}
            >
            <Button
              size="small"
              variant="secondary"
              onClick={() => abspielen("own")}
              disabled={!played.some((note) => !note.fest) && !replay}
              icon={replay === "own" ? <Square size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
              aria-pressed={replay === "own"}
              aria-label={replay === "own" ? "Mein Spiel anhalten" : "Mein Spiel anhören"}
            >
              <span>
                {replay === "own" ? "Anhalten" : "Mein Spiel"}
                {replay === "own" ? "" : <span className="musik-mehr musik-hoeren"> anhören</span>}
              </span>
            </Button>
            </span>
          </div>
          <p className="musik-legende">
            <span className="musik-leg">
              <i className={hasTone ? "musik-leg-ziel" : "musik-leg-ziel musik-leg-ring"} aria-hidden="true" /> Ziel
            </span>
            <span className="musik-leg">
              <i className={hasTone ? "musik-leg-ton" : "musik-leg-punkt"} aria-hidden="true" /> dein Spiel
            </span>
            {volumeShown && <span className="musik-leg">Dicker Stift = lauter</span>}
            {anyFloete && (
              <span className="musik-leg">
                <i className="musik-leg-floete" aria-hidden="true" /> Flöte
              </span>
            )}
            {problem && (
              <span className="musik-leg">
                <i className="musik-leg-falsch" aria-hidden="true">
                  !
                </i>{" "}
                hier passt es nicht
              </span>
            )}
          </p>
          {hasTone && (task.available.includes("setInstrument") || current.instrument !== "spieluhr" || task.available.includes("setVolume") || current.volume !== 3) && (
            <div className="musik-schild" aria-label="Stand der Spieluhr">
              {(task.available.includes("setInstrument") || current.instrument !== "spieluhr") && (
                <span>
                  <span className="musik-wort">Instrument </span>
                  <strong>{instrumentName(current.instrument)}</strong>
                </span>
              )}
              {(task.available.includes("setVolume") || current.volume !== 3) && (
                <span>
                  <span className="musik-wort">Lautstärke </span>
                  <strong aria-label={`${current.volume} von 5`}>
                    <span aria-hidden="true">{"●".repeat(current.volume)}</span>
                    <span aria-hidden="true" className="musik-dim">
                      {"●".repeat(5 - current.volume)}
                    </span>
                  </strong>
                </span>
              )}
            </div>
          )}
        </div>
        <p className="musik-live" role="status" aria-live="polite">
          {live ? `Zuletzt gespielt: ${live}` : ""}
        </p>
      </div>

      <button
        type="button"
        className="musik-programm"
        onClick={() => document.querySelector(".st-editor")?.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" })}
      >
        Programm ↓
      </button>

      <details className="musik-text">
        <summary>Noten in Worten</summary>
        <div className="musik-text-body">
          <h4>Ziel</h4>
          <ul>{targetText.length ? targetText.map((line) => <li key={line}>{line}</li>) : <li>Keine Töne.</li>}</ul>
          <h4>Dein Spiel</h4>
          <ul>{playedText.length ? playedText.map((line) => <li key={line}>{line}</li>) : <li>Noch nichts gespielt.</li>}</ul>
          <p className="musik-dim">
            Töne sind Zahlen von 0 (c1) bis 14 (c3, das höchste c); „c“ ohne Ziffer heißt c1. Der Ton ist leise eingestellt. Mit Kopfhörern prüfst du zuerst die Lautstärke am Gerät.
          </p>
        </div>
      </details>
    </div>
  );
}

/** Ende der letzten Note einer Folge. */
function lastBeat(notes: readonly MusikNote[]) {
  return notes.reduce((end, note) => Math.max(end, note.start + note.dur), 0);
}
/** Spalte der Maschine (und Farbklasse) einer Note. */
const keyOf = (note: MusikNote) => (note.lane === "trommel" ? (note.pitch === 1 ? "d1" : "d0") : `t${note.pitch}`);
const pinsOf = (notes: readonly MusikNote[]): Stift[] => notes.map((note) => ({ start: note.start, key: keyOf(note) }));

/** Erster Satz einer Beschreibung (für die Kurzaufgabe oben auf dem Handy). */
const firstSentence = (text: string | undefined) => {
  const match = (text ?? "").match(/^[\s\S]*?[.!?](?=\s|$)/);
  return (match ? match[0] : (text ?? "")).trim();
};
