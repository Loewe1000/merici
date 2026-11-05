// Bühne für die Szenen der Lehrkräfte-Touren: feste Zeichenfläche (560 × 320), die auf die Breite des Fensters skaliert
// wird, mit animiertem Zeiger. Eine Szene ist eine Bildfolge: jedes Bild hat eine Dauer und eine Zeigerposition; alles
// andere (Häkchen, Karten, Dialoge) ergibt sich aus dem Bildindex. Bewegung kommt aus CSS-Übergängen und -Animationen.
// „Anhalten/Abspielen“: bei reduzierter Bewegung (prefers-reduced-motion) steht zuerst das Endbild, Abspielen auf Wunsch.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Maximize2, Pause, Play, X } from "lucide-react";

export const STAGE_W = 560;
export const STAGE_H = 320;
/** Maßstab der vergrößerten Ansicht und Schwelle, unter der „Vergrößern“ angeboten wird */
const ZOOM_SCALE = 1.2;
const ZOOM_BELOW = 0.85;
const MIN_HEIGHT_SCALE = 0.6;

/** Bild einer Szene: Dauer bis zum nächsten Bild, Zeigerspitze (x < 0 = Zeiger aus), klick = Klick-Welle in diesem Bild */
export interface Frame { ms: number; x: number; y: number; click?: boolean }
export const fr = (ms: number, x: number, y: number, click = false): Frame => ({ ms, x, y, click });
/** Bild ohne Zeiger */
export const still = (ms: number): Frame => ({ ms, x: -40, y: -40 });

export interface Scene {
  frames: readonly Frame[];
  render: (f: number) => ReactNode;
}

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function usePlayer(frames: readonly Frame[], playing: boolean, resetKey: string): number {
  const last = frames.length - 1;
  const [index, setIndex] = useState(playing ? 0 : last);
  useEffect(() => { setIndex(playing ? 0 : last); }, [resetKey, playing, last]);
  useEffect(() => {
    if (!playing) return;
    const hold = frames[index]?.ms ?? 800;
    const timer = window.setTimeout(() => setIndex(index >= last ? 0 : index + 1), index >= last ? hold + 1800 : hold);
    return () => window.clearTimeout(timer);
  }, [index, playing, frames, last]);
  return playing ? index : last;
}

function StageBox({ scene, f, scale, width, className = "" }: { scene: Scene; f: number; scale: number; width: number; className?: string }) {
  const frame = scene.frames[f] ?? scene.frames[0];
  const showPointer = frame.x >= 0;
  return (
    <div className={"tt-frame " + className} style={{ width, height: STAGE_H * scale }}>
      <div className="tt-stage" data-f={f} aria-hidden="true" style={{ transform: `scale(${scale})` }}>
        {scene.render(f)}
        <span className={"tt-ptr" + (showPointer ? " on" : "")} style={{ left: frame.x, top: frame.y } as CSSProperties}>
          {frame.click && <i key={f} className="tt-ripple" />}
          <svg width="22" height="22" viewBox="0 0 24 24"><path d="M5 3l14 8-6.2 1.6L9.6 19z" fill="#fff" stroke="#1d2b2f" strokeWidth="1.6" strokeLinejoin="round" /></svg>
        </span>
      </div>
    </div>
  );
}

/** Vergrößerte Ansicht (Handy hochkant): Szene in lesbarer Größe, wischbar; der Ausschnitt folgt dem Zeiger */
function Zoom({ scene, f, onClose }: { scene: Scene; f: number; onClose: () => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  // so groß wie möglich, aber so, dass ein mittiger Dialog (etwa 480 Zeichenflächen-Pixel breit) ganz sichtbar bleibt
  const [z] = useState(() => Math.max(0.75, Math.min(ZOOM_SCALE, (window.innerWidth - 24) / 480)));
  const frame = scene.frames[f] ?? scene.frames[0];
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); event.stopImmediatePropagation(); onClose(); }
      else if (event.key === "ArrowRight" || event.key === "ArrowLeft") event.stopImmediatePropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  // Start: Mitte der Szene (dort liegt meist der Dialog), danach folgt der Ausschnitt dem Zeiger
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    box.scrollLeft = Math.max(0, (STAGE_W * z - box.clientWidth) / 2 + 12);
    box.scrollTop = Math.max(0, (STAGE_H * z - box.clientHeight) / 2 + 12);
  }, [z]);
  useEffect(() => {
    const box = boxRef.current;
    if (!box || frame.x < 0) return;
    const px = frame.x * z, py = frame.y * z;
    const inX = px > box.scrollLeft + 60 && px < box.scrollLeft + box.clientWidth - 60;
    const inY = py > box.scrollTop + 40 && py < box.scrollTop + box.clientHeight - 40;
    if (!inX || !inY) box.scrollTo({ left: Math.max(0, px - box.clientWidth / 2), top: Math.max(0, py - box.clientHeight / 2), behavior: reducedMotion() ? "auto" : "smooth" });
  }, [f, frame.x, frame.y, z]);
  return (
    <div className="tt-zoom" role="dialog" aria-modal="true" aria-label="Szene vergrößert">
      <div className="tt-zoom-bar">
        <span>Wischen zum Verschieben</span>
        <button ref={closeRef} type="button" className="tour-skip" onClick={onClose}>Schließen <X size={18} aria-hidden="true" /></button>
      </div>
      <div ref={boxRef} className="tt-zoom-box"><StageBox scene={scene} f={f} scale={z} width={STAGE_W * z} /></div>
    </div>
  );
}

export function Stage({ scene, resetKey, caption }: { scene: Scene; resetKey: string; caption: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [zoom, setZoom] = useState(false);
  const [playing, setPlaying] = useState(() => !reducedMotion());
  const f = usePlayer(scene.frames, playing, resetKey);
  useEffect(() => { setZoom(false); }, [resetKey]);
  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    // Breite des Fensters, aber nur so hoch, wie das Tour-Fenster neben Kopf, Text und Fuß noch Platz hat (kein Scrollen)
    const fit = () => {
      const frame = wrap.firstElementChild as HTMLElement | null;
      const panel = wrap.closest<HTMLElement>(".tour-panel");
      const body = wrap.closest<HTMLElement>(".tour-body");
      let height = (window.innerHeight - 340) / STAGE_H;
      if (frame && panel && body) {
        const max = parseFloat(getComputedStyle(panel).maxHeight);
        const limit = Number.isFinite(max) ? max : panel.clientHeight;
        const others = panel.scrollHeight - body.clientHeight + body.scrollHeight - frame.offsetHeight;
        height = (limit - others - 2) / STAGE_H;
      }
      const widthScale = (wrap.clientWidth - 2) / STAGE_W;
      // Höhe begrenzt den Maßstab nur bis MIN_HEIGHT_SCALE; niedrige Fenster (Handy quer) scrollen lieber, als die Szene unlesbar zu verkleinern
      const next = Math.max(0.3, Math.min(1.3, widthScale, Math.max(MIN_HEIGHT_SCALE, height)));
      setScale((value) => (Math.abs(value - next) < 0.005 ? value : next));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(wrap);
    window.addEventListener("resize", fit);
    return () => { observer.disconnect(); window.removeEventListener("resize", fit); };
  }, [resetKey, caption]);
  return (
    <figure className="tt-fig">
      <div ref={wrapRef} className="tt-wrap">
        <StageBox scene={scene} f={f} scale={scale} width={STAGE_W * scale} />
      </div>
      <figcaption className="tt-cap">
        <span>{caption}</span>
        <span className="tt-cap-actions">
          {scale < ZOOM_BELOW && (
            <button type="button" className="tt-play" onClick={() => setZoom(true)}><Maximize2 size={15} aria-hidden="true" /> Vergrößern</button>
          )}
          <button type="button" className="tt-play" onClick={() => setPlaying((value) => !value)} aria-label={playing ? "Animation anhalten" : "Animation abspielen"}>
            {playing ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />} {playing ? "Anhalten" : "Abspielen"}
          </button>
        </span>
      </figcaption>
      {zoom && <Zoom scene={scene} f={f} onClose={() => setZoom(false)} />}
    </figure>
  );
}

/** Absolut platziertes Kästchen in der Zeichenfläche */
export function Abs({ x, y, w, h, className = "", style, children }: { x: number; y: number; w?: number; h?: number; className?: string; style?: CSSProperties; children?: ReactNode }) {
  return <div className={"tt-abs " + className} style={{ left: x, top: y, width: w, height: h, ...style }}>{children}</div>;
}
