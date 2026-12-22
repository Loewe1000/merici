// Skizze vergrößern: kleiner Lupen-Knopf an jeder reinen Anzeige-Skizze (nicht an Figuren mit Eingabe) und eine Vollbild-Ansicht
// mit Zwei-Finger-Zoom, Verschieben, Mausrad und Doppeltipp = zurücksetzen. Gezoomt wird über die viewBox des SVG-Klons –
// so bleibt alles gestochen scharf und die Beschriftungen wachsen mit der Figur. Keine Wertung, kein Protokoll.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Maximize2, Minus, Plus, RotateCcw, X } from "lucide-react";
import type { Content } from "../../content/types";
import { Solid3View } from "./solid3";
import { Coord3View } from "./coord3";

/** Reine Anzeige? Alles mit Eingabe (Punkt setzen, ziehen, Lücke, Zirkel, Geodreieck, Kästchen färben …) bekommt keine Lupe. */
export function isStaticSketch(node: Content): boolean {
  switch (node.t) {
    case "figure": return !node.angle && !node.tool && !node.compass?.length && !node.place?.length;
    case "grid": return !node.shade && !node.place?.length;
    case "coord":
      return !node.place?.length && !node.compass?.length && !node.draw?.length && !node.sliders?.length && !node.labelGaps?.length
        && !node.slopes?.some((s) => typeof s.dxLabel === "object" || typeof s.dyLabel === "object");
    case "coord3": case "solid3d": return true;
    case "sketch": return true;
    case "bars": return node.values.every((v) => typeof v === "number");
    case "numberline": return !node.point && !node.labelGaps?.length;
    case "map": return true;
    case "hist": return !node.draw && !node.gaps?.length;
    case "boxplot": return !node.draw;
    // mehrere Geräte nebeneinander: die Lupe vergrößert nur ein SVG, darum nur bei einem einzelnen Gerät
    case "chance": return node.devices.length === 1;
    case "dist": case "arrowdiag": return true;
    case "pie": case "strip": return !node.draw;
    case "balance": case "share": return true;
    case "unitcircle": return !node.point;
    // Bildfolge: mehrere Bilder – nur Einzelbild vergrößern
    case "constr": return node.show !== undefined && node.show !== "strip";
    default: return false;
  }
}

/** Drehbarer 3D-Knoten: die große Ansicht ist selbst drehbar (statt eines starren Bildes) */
function isRotatable3(node: Content): boolean {
  return node.t === "solid3d" ? node.rotatable !== false : node.t === "coord3" ? !!node.rotatable : false;
}

/** Das größte SVG der Skizze (ohne reine Symbole) */
function pickSvg(host: Element): SVGSVGElement | null {
  let best: SVGSVGElement | null = null, area = 0;
  host.querySelectorAll<SVGSVGElement>("svg.ct-svg").forEach((svg) => {
    const r = svg.getBoundingClientRect();
    if (r.width * r.height >= area) { best = svg; area = r.width * r.height; }
  });
  return best;
}

/** Zeichnung mit Lupe oben rechts (Knopf liegt in der Ecke der Skizze, halbtransparent) */
export function SketchZoom({ node, children }: { node: Content; children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const [has, setHas] = useState(false);
  const [clone, setClone] = useState<SVGSVGElement | null>(null);
  const [big3, setBig3] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const eligible = isStaticSketch(node);
  useLayoutEffect(() => {
    const el = host.current;
    // in Auswahl-/Zuordnungskarten und Knöpfen: Tippen gehört der Karte
    setHas(!!el && eligible && !el.closest("button, [role=button], label, .choice-card, .match-card, .no-zoom") && !!pickSvg(el));
  });
  // im Lösungsweg: ist die rechte obere Ecke der Skizze leer (Stäbe, Strecken …), liegt die Lupe dort statt in einem eigenen
  // Streifen darüber (kein leerer Rand über der Zeichnung) – sie verdeckt so nichts
  useLayoutEffect(() => {
    const el = host.current;
    if (!el || !has || !el.closest(".ww-show")) return;
    const fit = () => {
      const svg = pickSvg(el);
      if (!svg) return;
      const s = svg.getBoundingClientRect(), hr = el.getBoundingClientRect();
      // Lupenfeld relativ zur Skizze, falls sie oben bündig säße: rechts 40 px, oben 36 px
      const right = hr.right - s.left, left = right - 40;
      const busy = [...svg.querySelectorAll("path, line, polyline, polygon, rect, circle, ellipse, text, image")].some((n) => {
        const r = n.getBoundingClientRect();
        if (!r.width && !r.height) return false;
        return r.right - s.left > left && r.left - s.left < right && r.top - s.top < 36;
      });
      el.classList.toggle("zoom-beside", !busy);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [has]);
  if (!eligible) return <>{children}</>;
  return (
    <div className="zoom-host" ref={host}>
      {children}
      {has && (
        <button type="button" className="zoom-btn" ref={btn} aria-label="Skizze vergrößern" title="Skizze vergrößern" data-keep-enter
          onClick={() => { if (isRotatable3(node)) { setBig3(true); return; } const svg = host.current && pickSvg(host.current); if (svg) setClone(svg.cloneNode(true) as SVGSVGElement); }}>
          <Maximize2 size={15} aria-hidden="true" />
        </button>
      )}
      {big3 && createPortal(<Zoom3Dialog node={node} onClose={() => { setBig3(false); window.requestAnimationFrame(() => btn.current?.focus()); }} />, document.body)}
      {clone && createPortal(<ZoomDialog svg={clone} onClose={() => { setClone(null); window.requestAnimationFrame(() => btn.current?.focus()); }} />, document.body)}
    </div>
  );
}

/**
 * Lupe für eine Bildkarte (Zuordnen mit Bildkarten): eigener Knopf NEBEN der Karte (die Karte selbst ist ein Knopf zum
 * Ziehen/Antippen). Vergrößert das Bild der Karte im Geschwister-Element `.match-card` (bzw. dreht einen 3D-Körper).
 */
export function CardZoom({ node, label }: { node: Content; label: string }) {
  const btn = useRef<HTMLButtonElement>(null);
  const [has, setHas] = useState(true);
  const [clone, setClone] = useState<SVGSVGElement | null>(null);
  const [big3, setBig3] = useState(false);
  const rot = isRotatable3(node);
  const host = () => btn.current?.parentElement?.querySelector(".match-card") ?? null;
  useLayoutEffect(() => {
    const h = host();
    const ok = rot || (!!h && !!pickSvg(h));
    if (ok !== has) setHas(ok);
  });
  const back = () => window.requestAnimationFrame(() => btn.current?.focus());
  return (
    <>
      <button type="button" className="match-zoom" ref={btn} hidden={!has} aria-label={`${label} vergrößern`} title="Vergrößern" data-keep-enter
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => { e.stopPropagation(); if (rot) { setBig3(true); return; } const h = host(); const svg = h && pickSvg(h); if (svg) setClone(svg.cloneNode(true) as SVGSVGElement); }}>
        <Maximize2 size={14} aria-hidden="true" />
      </button>
      {big3 && createPortal(<Zoom3Dialog node={node} onClose={() => { setBig3(false); back(); }} />, document.body)}
      {clone && createPortal(<ZoomDialog svg={clone} onClose={() => { setClone(null); back(); }} />, document.body)}
    </>
  );
}

/** Große, drehbare Ansicht eines 3D-Knotens (Körper, Raumkoordinaten): dieselbe Darstellung, nur groß; Ziehen dreht */
function Zoom3Dialog({ node, onClose }: { node: Content; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current!;
    if (!dialog.open) dialog.showModal();
    closeRef.current?.focus();
    return () => { if (dialog.open) dialog.close(); };
  }, []);
  return (
    <dialog ref={dialogRef} className="zoom-dialog" aria-label="Ansicht vergrößert"
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onKeyDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
      <div className="zoom-bar">
        <span className="zoom-hint">Ziehen dreht die Ansicht · Doppeltipp: zurück</span>
        <button type="button" className="zoom-tool close" ref={closeRef} aria-label="Schließen" onClick={onClose}><X size={24} aria-hidden="true" /></button>
      </div>
      <div className="zoom-stage3">
        {node.t === "solid3d" ? <Solid3View node={node} big /> : node.t === "coord3" ? <Coord3View node={node} big /> : null}
      </div>
    </dialog>
  );
}

const MIN_S = 1, MAX_S = 12;
interface View { s: number; cx: number; cy: number }

function ZoomDialog({ svg, onClose }: { svg: SVGSVGElement; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const label = svg.getAttribute("aria-label") || "Skizze";
  const base = useRef((svg.getAttribute("viewBox") ?? "0 0 100 100").split(/[\s,]+/).map(Number) as [number, number, number, number]);
  const [bx, by, bw, bh] = base.current;
  const view = useRef<View>({ s: 1, cx: bx + bw / 2, cy: by + bh / 2 });
  const [scale, setScale] = useState(1);

  const apply = () => {
    const v = view.current;
    const w = bw / v.s, h = bh / v.s;
    svg.setAttribute("viewBox", `${v.cx - w / 2} ${v.cy - h / 2} ${w} ${h}`);
    setScale(v.s);
  };
  /** Pixel je viewBox-Einheit (meet) */
  const k = () => {
    const r = stageRef.current!.getBoundingClientRect();
    const v = view.current;
    return { k: Math.min(r.width / (bw / v.s), r.height / (bh / v.s)), r };
  };
  const clampView = () => {
    const v = view.current;
    v.s = Math.min(MAX_S, Math.max(MIN_S, v.s));
    v.cx = Math.min(bx + bw, Math.max(bx, v.cx));
    v.cy = Math.min(by + bh, Math.max(by, v.cy));
    if (v.s === MIN_S) { v.cx = bx + bw / 2; v.cy = by + bh / 2; }
  };
  /** Zoom um eine Bildschirmstelle (clientX/Y) */
  const zoomAt = (factor: number, clientX: number | null, clientY: number | null) => {
    const { k: k0, r } = k();
    const v = view.current;
    const ox = clientX === null ? 0 : clientX - (r.left + r.width / 2);
    const oy = clientY === null ? 0 : clientY - (r.top + r.height / 2);
    const px = v.cx + ox / k0, py = v.cy + oy / k0;
    v.s *= factor;
    v.s = Math.min(MAX_S, Math.max(MIN_S, v.s));
    const k1 = k().k;
    v.cx = px - ox / k1; v.cy = py - oy / k1;
    clampView();
    apply();
  };
  const reset = () => { view.current = { s: 1, cx: bx + bw / 2, cy: by + bh / 2 }; apply(); };
  const zoomRef = useRef(zoomAt);
  zoomRef.current = zoomAt;

  // SVG-Klon einsetzen: füllt die Fläche, alle Eingabe-Reste weg
  useLayoutEffect(() => {
    const stage = stageRef.current!;
    ["width", "height", "style", "tabindex", "data-gap", "data-fit"].forEach((a) => svg.removeAttribute(a));
    svg.setAttribute("role", "img");
    svg.classList.remove("is-interactive", "is-editable");
    svg.classList.add("zoom-svg");
    stage.appendChild(svg);
    apply();
    return () => { svg.remove(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const dialog = dialogRef.current!;
    if (!dialog.open) dialog.showModal();
    closeRef.current?.focus();
    return () => { if (dialog.open) dialog.close(); };
  }, []);

  // Mausrad (nicht passiv, sonst scrollt die Seite)
  useEffect(() => {
    const stage = stageRef.current!;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const f = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018));
      zoomRef.current(f, e.clientX, e.clientY);
    };
    stage.addEventListener("wheel", wheel, { passive: false });
    return () => stage.removeEventListener("wheel", wheel);
  }, []);

  // Zeiger: ein Finger/Maus = verschieben, zwei Finger = zoomen; Doppeltipp = zurücksetzen; Tipp neben die Figur = schließen
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ moved: 0, startedWith: 0, lastTap: 0, pinch: 0 });
  const down = (e: React.PointerEvent) => {
    try { stageRef.current!.setPointerCapture(e.pointerId); } catch { /* ohne Zeiger-Erfassung weiter */ }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (pointers.current.size === 1) { g.moved = 0; g.startedWith = 1; }
    else g.startedWith = 2;
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      g.pinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };
  const move = (e: React.PointerEvent) => {
    const p = pointers.current.get(e.pointerId);
    if (!p) return;
    const g = gesture.current;
    if (pointers.current.size === 1) {
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      g.moved += Math.abs(dx) + Math.abs(dy);
      p.x = e.clientX; p.y = e.clientY;
      if (view.current.s > MIN_S) {
        const kk = k().k;
        view.current.cx -= dx / kk; view.current.cy -= dy / kk;
        clampView();
        apply();
      }
    } else if (pointers.current.size === 2) {
      const before = [...pointers.current.values()];
      const mx0 = (before[0].x + before[1].x) / 2, my0 = (before[0].y + before[1].y) / 2;
      p.x = e.clientX; p.y = e.clientY;
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      g.moved += 10;
      if (g.pinch > 0 && dist > 0) {
        const kk = k().k;
        view.current.cx -= (mx - mx0) / kk; view.current.cy -= (my - my0) / kk;
        zoomAt(dist / g.pinch, mx, my);
      }
      g.pinch = dist;
    }
  };
  const up = (e: React.PointerEvent) => {
    const g = gesture.current;
    const wasSingle = pointers.current.size === 1 && g.startedWith === 1;
    pointers.current.delete(e.pointerId);
    if (!wasSingle || g.moved > 8 || e.type === "pointercancel") return;
    const now = performance.now();
    if (now - g.lastTap < 320) { g.lastTap = 0; reset(); return; }
    g.lastTap = now;
    // Tipp neben die Zeichnung (außerhalb der Grundfläche der Figur) schließt
    const { k: kk, r } = k();
    const v = view.current;
    const ux = v.cx + (e.clientX - (r.left + r.width / 2)) / kk, uy = v.cy + (e.clientY - (r.top + r.height / 2)) / kk;
    if (ux < bx || ux > bx + bw || uy < by || uy > by + bh) { window.setTimeout(() => { if (gesture.current.lastTap === now) onClose(); }, 330); }
  };

  const keys = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomAt(1.4, null, null); }
    else if (e.key === "-") { e.preventDefault(); zoomAt(1 / 1.4, null, null); }
    else if (e.key === "0") { e.preventDefault(); reset(); }
    else if (e.key.startsWith("Arrow") && view.current.s > MIN_S) {
      e.preventDefault();
      const step = (bw / view.current.s) * 0.15;
      if (e.key === "ArrowLeft") view.current.cx -= step;
      if (e.key === "ArrowRight") view.current.cx += step;
      if (e.key === "ArrowUp") view.current.cy -= step;
      if (e.key === "ArrowDown") view.current.cy += step;
      clampView(); apply();
    }
  };

  return (
    <dialog ref={dialogRef} className="zoom-dialog" aria-label={label + ", vergrößert"}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onKeyDown={keys}
      onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
      <div className="zoom-bar">
        <span className="zoom-hint">Zoomen: zwei Finger</span>
        <button type="button" className="zoom-tool" aria-label="Verkleinern" disabled={scale <= MIN_S} onClick={() => zoomAt(1 / 1.4, null, null)}><Minus size={20} aria-hidden="true" /></button>
        <button type="button" className="zoom-tool" aria-label="Vergrößern" disabled={scale >= MAX_S} onClick={() => zoomAt(1.4, null, null)}><Plus size={20} aria-hidden="true" /></button>
        <button type="button" className="zoom-tool" aria-label="Zurücksetzen" disabled={scale === 1} onClick={reset}><RotateCcw size={20} aria-hidden="true" /></button>
        <button type="button" className="zoom-tool close" ref={closeRef} aria-label="Schließen" onClick={onClose}><X size={24} aria-hidden="true" /></button>
      </div>
      <div className="zoom-stage" ref={stageRef} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
    </dialog>
  );
}
