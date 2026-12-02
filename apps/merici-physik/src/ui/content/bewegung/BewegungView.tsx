// Simulation einer Bewegungsszene (t: "bewegung"): Canvas 2D mit Zollstock und den Stellen A–E / 1–6, abspielen, Zeitlupe,
// „zu A“ springen, an den Stellen anhalten, optional Wärmebild und mitlaufende Energiekonten. Aus dem Bewegungslabor (gleicher
// Autor); Physik: src/content/physik/sims, Zeichnen: ./draw.ts. Läuft nur, solange die Szene sichtbar ist und gespielt wird,
// und startet nie von selbst (auch nicht ohne „reduzierte Bewegung“) – die Kinder drücken Abspielen.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { MapPinCheck, MapPinOff, Pause, Play, RotateCcw, Snail, Thermometer } from "lucide-react";
import type { BewegungContent, KontenContent } from "../../../content";
import { kontenLive, type KontenWerte } from "../../../content/physik/konten";
import { createSim, sceneInfo, visibleKonten, type Sim } from "../../../content/physik/sims";
import { KontenView } from "../konten";
import { markenOrte, zeichneSzene } from "./draw";
import "./bewegung.css";

const FULL = { x0: 0, y0: 0, x1: 1200, y1: 700 };
const NEUTRAL_END = "Die Szene ist zu Ende.";
const DEFAULT_END = "Alles steht still. Die Energie ist jetzt als thermische Energie in der Umgebung.";
const BATTERY_END = "Die Batterie ist leer. Die Murmel bleibt liegen.";

/** Anzeige der mitlaufenden Konten: auf Zehntel gerundet (eine Nachkommastelle), damit nur bei sichtbarer Änderung neu gezeichnet wird */
const liveValues = (sim: Sim): KontenWerte => kontenLive(sim.energien(), visibleKonten(sim));

export function BewegungView({ node }: { node: BewegungContent }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<Sim | null>(null);
  const visible = useRef(true);
  const frame = useRef(0);
  const last = useRef(0);

  const [start, setStart] = useState(node.startHeight ?? 8);
  const options = useMemo(
    () => ({ friction: node.friction, startHeight: node.scene === "achterbahn" ? start : node.startHeight, battery: node.battery, inside: node.inside }),
    [node.friction, node.scene, node.startHeight, node.battery, node.inside, start],
  );
  // Stellen und Titel passend zu denselben Einstellungen wie die Simulation (niedrigerer Start: „Start“ statt „Stelle A“)
  const info = useMemo(() => sceneInfo(node.scene, options), [node.scene, options]);
  /** noPlay: nur Standbild mit Zollstock, nichts zum Abspielen oder Springen (Vorhersage) */
  const still = !!node.noPlay;
  const focusIndex = node.focus ? info.marks.findIndex((m) => m.name === node.focus) : -1;
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const [stops, setStops] = useState(!!node.stops);
  const [heat, setHeat] = useState(false);
  const [active, setActive] = useState(focusIndex);
  const [ended, setEnded] = useState<string | null>(null);
  const [live, setLive] = useState<KontenWerte>({});
  const [width, setWidth] = useState(0);
  /** kurze Einblendung nach dem Antippen eines Schalters („Anhalten an den Stellen: an“) */
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number>(0);
  const say = useCallback((text: string) => {
    setToast(text);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  }, []);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);
  /** Ort der Plaketten in Szenenkoordinaten: darüber liegen die Antippflächen zum Springen */
  const [orte, setOrte] = useState<{ x: number; y: number }[]>([]);
  const flags = useRef({ playing, slow, stops, heat, active });
  flags.current = { playing, slow, stops, heat, active };

  /** Stellen gibt es in jeder Szene gleich (auch Achterbahn): alle Simulationen sind gleich bedienbar */
  // marks: false gilt nur bei verschobenem Start (Stellen-Buchstaben passen dann nicht); sonst haben alle Szenen ihre Stellen
  const drawMarks = info.marks.length > 0 && !(node.marks === false && node.startHeight !== undefined);
  const showMarks = drawMarks && !still;
  const rahmen = info.frame ?? FULL;
  const aspect = (rahmen.x1 - rahmen.x0) / (rahmen.y1 - rahmen.y0);

  const draw = useCallback(() => {
    const canvas = canvasRef.current, sim = simRef.current;
    if (!canvas || !sim || !canvas.width) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const f = flags.current;
    const scale = canvas.width / (rahmen.x1 - rahmen.x0);
    ctx.setTransform(scale, 0, 0, scale, -rahmen.x0 * scale, -rahmen.y0 * scale);
    // Standbild (Vorhersage): keine gestrichelten Hilfslinien, sie würden die Gegenseite verraten
    zeichneSzene(ctx, sim, { marken: drawMarks, aktiv: f.active, waermebild: f.heat, bahn: !still, legende: false, rahmen });
  }, [drawMarks, rahmen, still]);

  /** Zustand der Szene in die Oberfläche übernehmen (Konten, Ende) */
  const sync = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    if (node.showKonten) {
      const next = liveValues(sim);
      setLive((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    }
  }, [node.showKonten]);

  // Szene bauen (neu bei geänderten Einstellungen) und an die Startstelle stellen
  useEffect(() => {
    const sim = createSim(node.scene, options);
    sim.heizAn = !!node.heatmap;
    if (focusIndex > 0 && !sim.springeZu(focusIndex)) sim.reset();
    simRef.current = sim;
    setOrte(markenOrte(sim));
    setPlaying(false);
    setEnded(null);
    setActive(Math.max(focusIndex, 0));
    flags.current.active = Math.max(focusIndex, 0);
    sync();
    draw();
  }, [node.scene, node.heatmap, options, focusIndex, sync, draw]);

  // Größe der Fläche: Breite des Behälters, scharf mit devicePixelRatio
  useLayoutEffect(() => {
    const element = wrapRef.current;
    if (!element) return;
    const update = () => setWidth(Math.round(element.clientWidth));
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !width) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round((width / aspect) * dpr);
    draw();
  }, [width, aspect, draw]);

  // nur laufen, solange sichtbar
  useEffect(() => {
    const element = wrapRef.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      visible.current = entries.some((e) => e.isIntersecting);
      if (visible.current) draw();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [draw]);

  // Animationsschleife (nur wenn gespielt wird)
  useEffect(() => {
    if (!playing) return;
    last.current = 0;
    const tick = (t: number) => {
      frame.current = requestAnimationFrame(tick);
      if (!visible.current) { last.current = 0; return; }
      const sim = simRef.current;
      if (!sim) return;
      const dt = Math.min(1 / 30, last.current ? (t - last.current) / 1e3 : 0);
      last.current = t;
      const f = flags.current;
      const factor = f.slow ? 0.25 * (sim.lupenTempo?.() ?? 1) : 1;
      const hit = sim.schritt(dt * factor, f.stops);
      if (sim.heizAn) sim.waerme.schritt(dt * (f.slow ? 0.25 : 1));
      if (hit !== null && f.stops) {
        setPlaying(false);
        setActive(hit);
        flags.current.active = hit;
      } else if (f.active !== -1) {
        setActive(-1);
        flags.current.active = -1;
      }
      if (sim.fertig) {
        setPlaying(false);
        // status: false (Aufgabe fragt, wo die Energie steckt): die Abschlussmeldung beschreibt nur, was man sieht, nicht wo die Energie ist
        setEnded(node.status === false ? NEUTRAL_END : sim.meldung ?? (sim.id === "kugelbahn" ? BATTERY_END : DEFAULT_END));
      }
      sync();
      draw();
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [playing, draw, sync]);

  // Zustand geändert (Wärmebild, aktive Stelle): neu zeichnen
  useEffect(() => { draw(); }, [heat, active, draw]);

  const toggle = () => {
    const sim = simRef.current;
    if (!sim) return;
    if (!playing) {
      if (sim.fertig) { sim.reset(); setEnded(null); }
      setActive(-1);
      flags.current.active = -1;
    }
    setPlaying(!playing);
  };
  const restart = () => {
    const sim = simRef.current;
    if (!sim) return;
    sim.reset();
    setPlaying(false);
    setEnded(null);
    setActive(0);
    flags.current.active = 0;
    sync();
    draw();
  };
  const jump = (index: number) => {
    const sim = simRef.current;
    if (!sim) return;
    if (!sim.springeZu(index)) sim.reset();
    setPlaying(false);
    setEnded(null);
    setActive(index);
    flags.current.active = index;
    sync();
    draw();
  };
  const mark = active >= 0 ? info.marks[active] : null;
  const statusShown = (node as { status?: boolean }).status !== false && !node.focus;
  /** Stellentexte nur ansagen, wenn die Statuszeile sie zeigt (sonst verraten sie die Lösung): dann nur „Stelle C“ */
  const markText = (m: { name: string; text: string }) => (statusShown ? `${drawMarks ? `${m.name}: ` : ""}${m.text}` : drawMarks ? m.name : "");
  const label = still
    ? `Standbild ${info.title}${mark && markText(mark) ? `, ${markText(mark)}` : ""}. Zum Ansehen mit Zollstock, die Simulation lässt sich hier nicht abspielen.${node.caption ? " " + node.caption : ""}`
    : `Simulation ${info.title}. ${playing ? "Läuft." : mark ? `Steht${statusShown ? ` an ${drawMarks ? `Stelle ${mark.name}: ` : ""}${mark.text}` : drawMarks ? ` an Stelle ${mark.name}` : ""}.` : "Steht."}${node.caption ? " " + node.caption : ""}`;
  const konten: KontenContent | null = node.showKonten
    ? { t: "konten", scale: info.scale as 8 | 10 | 15, sum: true, genau: true, stellen: [{ ...(mark ? { label: mark.name } : { caption: "Gerade jetzt" }), values: live }], title: "Energiekonten" }
    : null;

  // Statuszeile („Stelle A: Start“): bei Aufgaben mit Stellenfrage (focus) oder mit status: false aus, sie würde die Lösung verraten
  const statusText = statusShown ? (mark ? (drawMarks ? <><b>Stelle {mark.name}</b>: {mark.text}</> : <>{mark.text}</>) : playing ? "" : " ") : " ";

  return (
    <div className={"ct-bewegung" + (konten ? " with-konten" : "")} role="group" aria-label={still ? `${info.title}: Standbild, nicht abspielbar` : `${info.title}: Simulation mit Bedienknöpfen`}>
      <div className="bw-main" ref={wrapRef}>
        <div className="bw-stage" style={{ maxWidth: `${Math.round(Math.min(640, 380 * aspect))}px` }}>
          <div className="bw-frame" style={{ aspectRatio: `${rahmen.x1 - rahmen.x0} / ${rahmen.y1 - rahmen.y0}` }}>
          <canvas ref={canvasRef} className={"bw-canvas" + (still ? " still" : "")} role="img" aria-label={label} />
          {showMarks && (
            <div className="bw-pins" role="group" aria-label="Zu einer Stelle springen">
              {info.marks.map((m, i) => orte[i] && (
                <button key={m.name} type="button" className={"bw-pin" + (active === i && !playing ? " on" : "")} aria-label={statusShown ? `Zu Stelle ${m.name}: ${m.text}` : `Zu Stelle ${m.name}`} title={`Zu Stelle ${m.name}`}
                  style={{ left: `${((orte[i].x - rahmen.x0) / (rahmen.x1 - rahmen.x0)) * 100}%`, top: `${((orte[i].y - rahmen.y0) / (rahmen.y1 - rahmen.y0)) * 100}%` }} onClick={() => jump(i)} />
              ))}
            </div>
          )}
          </div>
          {heat && !still && (
            <div className="bw-legend" role="img" aria-label="Wärmebild: dunkel ist kalt, hell ist warm">
              <b>Wärmebild</b>
              <span className="bw-legend-bar" aria-hidden="true" />
              <span className="bw-legend-ends" aria-hidden="true"><span>kalt</span><span>warm</span></span>
            </div>
          )}
          {!still && <div className="bw-bar" role="group" aria-label="Simulation steuern">
            <button type="button" className="bw-btn primary" onClick={toggle} aria-pressed={playing} aria-label={playing ? "Pause" : "Abspielen"} title={playing ? "Pause" : "Abspielen"}>
              {playing ? <Pause size={22} aria-hidden="true" /> : <Play size={22} aria-hidden="true" />}
              <span className="bw-cap" aria-hidden="true">{playing ? "Pause" : "Abspielen"}</span>
            </button>
            <button type="button" className="bw-btn" onClick={restart} aria-label="Neustart" title="Neustart"><RotateCcw size={22} aria-hidden="true" /><span className="bw-cap" aria-hidden="true">Neustart</span></button>
            <button type="button" className={"bw-btn" + (slow ? " on" : "")} onClick={() => { setSlow(!slow); say(`Zeitlupe: ${slow ? "aus" : "an"}`); }} aria-pressed={slow} aria-label="Zeitlupe" title={slow ? "Zeitlupe ist an" : "Zeitlupe ist aus"}><Snail size={22} aria-hidden="true" /><span className="bw-cap" aria-hidden="true">Zeitlupe</span></button>
            {showMarks && (
              <button type="button" className={"bw-btn" + (stops ? " on" : "")} onClick={() => { setStops(!stops); say(`Anhalten an den Stellen: ${stops ? "aus" : "an"}`); }} aria-pressed={stops} aria-label="An den Stellen anhalten" title={stops ? "An den Stellen anhalten: an" : "An den Stellen anhalten: aus"}>
                {stops ? <MapPinCheck size={22} aria-hidden="true" /> : <MapPinOff size={22} aria-hidden="true" />}
                <span className="bw-cap" aria-hidden="true">Anhalten</span>
              </button>
            )}
            {node.heatmap && <button type="button" className={"bw-btn" + (heat ? " on" : "")} onClick={() => { setHeat(!heat); say(`Wärmebild: ${heat ? "aus" : "an"}`); }} aria-pressed={heat} aria-label="Wärmebild" title={heat ? "Wärmebild ist an" : "Wärmebild ist aus"}><Thermometer size={22} aria-hidden="true" /><span className="bw-cap" aria-hidden="true">Wärmebild</span></button>}
          </div>}
        </div>
        <p className={"bw-status" + (statusShown ? "" : " quiet")} aria-live="polite">
          {toast ?? ended ?? statusText}
        </p>
        {node.scene === "achterbahn" && node.startAdjust && (
          <label className="bw-range">
            <span>Starthöhe: <b>{String(start).replace(".", ",")}</b> Kästchen</span>
            <input type="range" min={3} max={9} step={0.5} value={start} onChange={(e) => setStart(Number(e.target.value))} />
          </label>
        )}
      </div>
      {konten && <div className="bw-konten"><KontenView node={konten} /></div>}
    </div>
  );
}
