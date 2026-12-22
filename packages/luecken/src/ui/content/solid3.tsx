// Ansicht des 3D-Bausteins (t:"solid3d", sowie coord3 mit Körpern/rotatable). Immer zuerst die statische SVG-Fassung
// (Parallelprojektion mit verdeckten Kanten, aus derselben Szene wie die 3D-Ansicht) – sie ist Ladezeit-Bild, Fallback ohne WebGL,
// bei „weniger Bewegung“ und im Export. Danach, nur wenn der Knoten sichtbar wird und drehbar ist, wird three.js geladen
// (dynamischer Import, eigener Chunk) und ersetzt das Bild durch dieselbe Ansicht zum Drehen (Ziehen / Pfeiltasten).
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { svgName } from "./mathName";
import { Box, RotateCcw } from "lucide-react";
import type { Coord3Content, Solid3Content } from "../../content/types";
import { buildScene, stateScenes, type Scene3 } from "../../content/solid3";
import { solid3Alt, solid3Text } from "../../content/solid3text";
import { fitPoints, plainLabel, projFromView, svgModel, unionBox, type SvgModel } from "../../content/solid3proj";
import { dot, type V3 } from "../../content/solid3geom";
import type { GlBox, GlStage } from "./solid3gl";
import { useWidth } from "./geometry";
import { SvgLabel } from "./vecLabel";
import { parseVecLabel } from "./vecLabelParse";

const MAX_W = 560;
const MAX_H = 420;

/** Größe für die vergrößerte Ansicht (Vollbild): Breite des Behälters, Höhe des Fensters abzüglich Leisten */
export function useBigSize(): [React.RefObject<HTMLDivElement | null>, number, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<[number, number]>(() => [typeof window === "undefined" ? 900 : window.innerWidth, typeof window === "undefined" ? 600 : window.innerHeight]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setSize((old) => { const w = Math.round(el.clientWidth), h = Math.round(window.innerHeight); return Math.abs(old[0] - w) >= 2 || Math.abs(old[1] - h) >= 2 ? [w, h] : old; });
    update();
    window.addEventListener("resize", update);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    ro?.observe(el);
    return () => { window.removeEventListener("resize", update); ro?.disconnect(); };
  }, []);
  return [ref, Math.max(320, size[0]), Math.max(300, size[1] - 190)];
}

/** „Weniger Bewegung“ gewünscht? (ändert sich selten; beim Mounten lesen) */
function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// ---------------------------------------------------------------------------
// SVG-Zeichnung aus dem Modell

/** Zeichnung eines SvgModel (Flächen, Linien, Pfeilspitzen, Punkte, Beschriftungen) – als <g>, auch in coord3 einsetzbar */
export function S3Shapes({ model }: { model: SvgModel }) {
  return (
    <g className="s3-shapes">
      {model.fills.map((f, i) => <path key={"f" + i} className={`s3-fill ${f.tone} ${f.role}`} d={f.d} fillOpacity={f.op} />)}
      {model.strokes.map((k, i) => <path key={"k" + i} className={`s3-k ${k.tone} w${k.weight} ${k.role}${k.hidden ? " hid" : ""}${k.dashed ? " dashed" : ""}`} d={k.d} />)}
      {model.arrows.map((a, i) => <path key={"a" + i} className={`s3-arrow ${a.tone}${a.hid ? " hid" : ""}`} d={a.d} />)}
      {model.dots.map((d, i) => <circle key={"d" + i} className={`s3-dot ${d.tone}${d.hollow ? " hollow" : ""}`} cx={d.x.toFixed(1)} cy={d.y.toFixed(1)} r={d.small ? 2.3 : 4.6} />)}
      {model.labels.map((l, i) => parseVecLabel(l.text) ? (
        <SvgLabel key={"l" + i} className={`s3-label ${l.tone} ${l.role}`} x={l.x} y={l.y} size={15} text={l.text} textAnchor={l.anchor} />
      ) : (
        <text key={"l" + i} className={`s3-label ${l.tone} ${l.role}`} x={l.x.toFixed(1)} y={l.y.toFixed(1)} textAnchor={l.anchor} dominantBaseline="central">{svgName(plainLabel(l.text))}</text>
      ))}
    </g>
  );
}

// ---------------------------------------------------------------------------
// 3D-Ansicht zuschalten

interface GlOpts {
  /** 3D ist für diesen Knoten vorgesehen */
  enabled: boolean;
  /** automatisch starten, solange sichtbar (sonst erst auf Knopfdruck) */
  auto: boolean;
  label: string;
}
/**
 * Verwaltet three.js: lädt es erst bei Bedarf, erstellt die Bühne und übergibt Szene und Lage. Die Bühne lebt nur, solange der Knoten
 * sichtbar ist (Browser erlauben nur etwa 16 WebGL-Kontexte – auf einer langen Seite würden sonst die ersten verloren gehen und blieben
 * als starres Bild zurück); die gedrehte Ansicht wird beim Wiederkommen wiederhergestellt.
 */
function useGl(opts: GlOpts, scene: () => Scene3, box: GlBox | null, view: { az: number; el: number } | null, fit: V3[] | undefined, deps: unknown[]) {
  const wrap = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<GlStage | null>(null);
  const saved = useRef<{ az: number; el: number } | null>(null);
  const [manual, setManual] = useState(false);
  const [visible, setVisible] = useState(false);
  const [lost, setLost] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const canTry = opts.enabled && !failed && typeof window !== "undefined";
  const want = canTry && (manual || (opts.auto && visible));
  // Sichtbarkeit verfolgen (mit etwas Vorlauf)
  useEffect(() => {
    if (!canTry || !opts.auto) return;
    const el = wrap.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { setVisible(true); return; }
    const io = new IntersectionObserver((entries) => { const e = entries[entries.length - 1]; if (e) setVisible(e.isIntersecting); }, { rootMargin: "160px" });
    io.observe(el);
    return () => io.disconnect();
  }, [canTry, opts.auto]);
  // Bühne laden und erstellen; beim Verlassen des Bildschirms wieder freigeben
  useEffect(() => {
    if (!want) return;
    if (lost > 3) { setFailed(true); return; }
    let cancelled = false;
    let made: GlStage | null = null;
    (async () => {
      try {
        const mod = await import("./solid3gl");
        if (cancelled || !host.current) return;
        made = mod.createStage(host.current, { label: opts.label, onLost: () => { if (!cancelled) setLost((n) => n + 1); } });
        stage.current = made;
        setReady(true);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      if (made) { saved.current = made.getView(); made.dispose(); }
      stage.current = null;
      setReady(false);
    };
    // label ändert die Bühne nicht
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [want, lost]);
  // Szene übergeben
  useEffect(() => {
    if (!ready || !stage.current || !box) return;
    try {
      stage.current.update(scene(), box, { keepView: true, view: view ?? undefined, fit, restore: saved.current ?? undefined });
      saved.current = null;
    } catch { setFailed(true); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, box, view, fit, ...deps]);
  // Die Bühne hat width: min(W px, 100 %) – so trägt sie nicht zur Mindestbreite der Karte bei (sonst ragte sie aus schmalen
  // Rasterzellen heraus). Ist sie schmaler als die Zeichenfläche, schrumpft das SVG mit – die 3D-Fläche hat feste Pixel und
  // würde seitlich in die Nachbarschaft ragen: dann ebenso verkleinern
  const boxW = box?.W ?? 0;
  useLayoutEffect(() => {
    const el = wrap.current, h = host.current;
    if (!el || !h || !boxW) return;
    const fit = () => {
      const k = Math.min(1, el.clientWidth / boxW);
      h.style.transform = k < 0.999 ? `scale(${k.toFixed(4)})` : "";
      h.style.transformOrigin = "0 0";
    };
    fit();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [boxW]);
  return { wrap, host, ready, failed, start: () => setManual(true), reset: () => stage.current?.reset(), canTry, want };
}

// ---------------------------------------------------------------------------
// Knopfleiste

function Bar({ gl, fold, sweep, onFold, onSweep, startable }: {
  gl: { ready: boolean; reset: () => void; start: () => void; want: boolean };
  fold?: number; sweep?: number; onFold: (v: number) => void; onSweep: (v: number) => void; startable: boolean;
}) {
  const show = gl.ready || startable || fold !== undefined || sweep !== undefined;
  if (!show) return null;
  return (
    <div className="s3-bar">
      {fold !== undefined && (
        <label className="s3-range">
          <span>Falten</span>
          <input type="range" min={0} max={1} step={0.01} value={1 - fold} onChange={(e) => onFold(1 - Number(e.target.value))} aria-label="Netz falten" />
        </label>
      )}
      {sweep !== undefined && (
        <label className="s3-range">
          <span>Drehen</span>
          <input type="range" min={0.02} max={1} step={0.01} value={sweep} onChange={(e) => onSweep(Number(e.target.value))} aria-label="Drehwinkel der Fläche" />
        </label>
      )}
      {gl.ready && <button type="button" className="s3-btn" onClick={gl.reset} data-keep-enter><RotateCcw size={15} aria-hidden="true" />Ansicht zurücksetzen</button>}
      {!gl.ready && startable && <button type="button" className="s3-btn" onClick={gl.start} disabled={gl.want} data-keep-enter><Box size={15} aria-hidden="true" />3D</button>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// solid3d

export function Solid3View({ node, big }: { node: Solid3Content; big?: boolean }) {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const [bigRef, bigW, bigH] = useBigSize();
  const [fold, setFold] = useState(() => 1);
  const [sweep, setSweep] = useState(1);
  const avail = big ? bigW : Math.min(measured, MAX_W);
  const maxH = big ? bigH : MAX_H;
  const scene = useMemo(() => buildScene(node, { fold, sweep }), [node, fold, sweep]);
  const view = scene.view;
  const pr = useMemo(() => projFromView(view), [view]);
  // Feste Kamera: Reglerstellungen (Falten, Drehen) ändern den Bildausschnitt nie – er wird einmal aus allen Zuständen samt Beschriftungen bestimmt
  const frame = useMemo(() => {
    const states = stateScenes(node, buildScene(node));
    if (states.length < 2) return null;
    const fit = states.flatMap(fitPoints);
    const minBox = unionBox(states.map((st) => svgModel(st, pr, { avail, maxH, fit })));
    return { fit, minBox };
  }, [node, pr, avail, maxH]);
  const model = useMemo(() => svgModel(scene, pr, { avail, maxH, fit: frame?.fit, minBox: frame?.minBox }), [scene, pr, avail, maxH, frame]);
  const reduced = useMemo(prefersReducedMotion, []);
  const rotatable = node.rotatable !== false;
  const label = solid3Alt(node);
  const box = useMemo<GlBox>(() => ({ W: model.w, H: model.h, vx: model.vx, vy: model.vy, u: model.u, cx: model.cx, cy: model.cy }), [model]);
  const gl = useGl({ enabled: rotatable, auto: rotatable && !reduced, label }, () => scene, box, view, frame?.fit, [scene]);
  const hasFold = scene.controls.fold && !node.noFold ? fold : undefined;
  const hasSweep = scene.controls.sweep ? sweep : undefined;
  return (
    <div className="ct-s3" ref={(el) => { (ref as { current: HTMLDivElement | null }).current = el; (bigRef as { current: HTMLDivElement | null }).current = el; }}>
      <div className={"s3-stage" + (gl.ready ? " is-3d" : "")} style={{ width: `min(${model.w}px, 100%)` }} ref={gl.wrap}>
        <svg className="ct-svg s3" viewBox={`${model.vx.toFixed(1)} ${model.vy.toFixed(1)} ${model.w} ${model.h}`} width={model.w} height={model.h} style={{ maxWidth: "100%" }} role="img" aria-label={label}>
          <title>{label}</title>
          <desc>{solid3Text(node)}</desc>
          <S3Shapes model={model} />
        </svg>
        <div className="s3-gl" ref={gl.host} style={{ width: model.w, height: model.h }} />
      </div>
      <Bar gl={gl} fold={hasFold} sweep={hasSweep} onFold={setFold} onSweep={setSweep} startable={rotatable && reduced && gl.canTry} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// coord3: zusätzliche Elemente im Schrägbild und drehbare 3D-Ansicht

/** Zeichnung der Zusätze (Körper, Schnitte, rechte Winkel …) im Schrägbild von coord3 – in dasselbe Bild wie die Achsen */
export function coord3Extras(node: Coord3Content, lay: { u: number; ox: number; oy: number }, proj: import("../../content/solid3proj").Proj): SvgModel | null {
  const scene = buildScene(node, { extrasOnly: true });
  if (!scene.meshes.length && !scene.lines.length && !scene.polys.length && !scene.dots.length && !scene.labels.length) return null;
  return svgModel(scene, proj, { viewport: { u: lay.u, ox: lay.ox, oy: lay.oy }, margin: 0 });
}

/** 3D-Zuschaltung für coord3 mit rotatable: liefert Host (Bühne), Zustand und Leiste */
export function Coord3Gl({ node, W, H, vx, vy, children }: { node: Coord3Content; W: number; H: number; vx: number; vy: number; children: ReactNode }) {
  const reduced = useMemo(prefersReducedMotion, []);
  const scene = useMemo(() => buildScene(node), [node]);
  const box = useMemo<GlBox>(() => {
    // dieselbe Mitte und derselbe Maßstab wie bei der Bühne üblich: Inhalt passend in die Zeichenfläche
    const pr = projFromView(scene.view);
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of fitPoints(scene)) {
      const x = dot(pr.R, p), y = dot(pr.U, p);
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    const wU = Math.max(maxX - minX, 1e-9), hU = Math.max(maxY - minY, 1e-9);
    const u = Math.min((W - 60) / wU, (H - 60) / hU);
    return { W: Math.round(W), H: Math.round(H), vx, vy, u, cx: vx + W / 2, cy: vy + H / 2 };
  }, [scene, W, H, vx, vy]);
  const label = "Räumliches Koordinatensystem, drehbar";
  const gl = useGl({ enabled: true, auto: !reduced, label }, () => scene, box, scene.view, undefined, [scene]);
  return (
    <div className="ct-s3">
      <div className={"s3-stage" + (gl.ready ? " is-3d" : "")} style={{ width: `min(${box.W}px, 100%)` }} ref={gl.wrap}>
        {children}
        <div className="s3-gl" ref={gl.host} style={{ width: box.W, height: box.H }} />
      </div>
      <Bar gl={gl} onFold={() => {}} onSweep={() => {}} startable={reduced && gl.canTry} />
    </div>
  );
}
