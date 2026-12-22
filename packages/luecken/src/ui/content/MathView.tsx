// Formel (TeX-Teilmenge → natives MathML mit Temml) mit Lücken MITTEN in der Formel.
// Die Platzhalter \slot{i} werden durch <mn><span class="mm-slot"></span></mn> ersetzt; in diese HTML-Wirte rendern
// Portale die bekannten Felder (NumberField, TermField, SelectField) – Ziffernfeld, Tab-Reihenfolge, Prüfung,
// Fehlerkarten (data-gap) und „Lösung zeigen“ bleiben dadurch unverändert.
// • <mn> statt <mtext>: mtext gilt in MathML Core als „space-like“ – das = davor verlöre seine Abstände.
// • Feldgrößen in rem (content.css), sonst schrumpfen Felder in Brüchen/Exponenten unter Fingergröße.
// • Auswahl-Lücken (Rechenbefehl) stehen als Kästchen in der Formel; die Knöpfe dazu stehen darunter.
// • Zu breite Formeln (Handy, Vorschau-Karten) werden samt Feldern per zoom eingepasst (bis 60 %), sonst waagerecht scrollbar.
//   Mit narrowTex (z. B. Koordinatengleichung) wird statt starker Verkleinerung die zweizeilige Fassung gesetzt.
import { createContext, Fragment, useContext, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { renderMath } from "../../content/math";
import { type MathSlot } from "../../content/types";
import { NumberField, SelectField, TermField, type FieldVariant } from "./gaps";
import "./math.css";

const MATHML = "http://www.w3.org/1998/Math/MathML";

/** benannte Stellen (\mk{id}{…}), die gerade Koralle markiert sein sollen (nach dem 2. Fehlversuch) */
export const MathMarkContext = createContext<ReadonlySet<string>>(new Set());

export function MathMarks({ ids, children }: { ids: readonly string[]; children: ReactNode }) {
  const key = [...new Set(ids)].sort().join("|");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const value = useMemo(() => new Set(ids), [key]);
  return <MathMarkContext.Provider value={value}>{children}</MathMarkContext.Provider>;
}

/**
 * Gestapelte Fassung für schmale Bildschirme, statt die Formel auf 60 % zu verkleinern (und dann doch zu scrollen):
 * • Eine Lückenzeile aus mehreren, mit \qquad/\quad getrennten Teilen („(y + 6)²:  a = ☐  b = ☐“) wird untereinander gesetzt
 *   (linksbündig). Teile ohne Lücke (der einleitende Term) bleiben mit dem folgenden Teil in einer Zeile.
 * • Sonst eine Gleichungskette mit mindestens zwei „=“ („14² = (10 + ☐)² = 100 + ☐ + ☐ = ☐“): jede Gleichung eine Zeile,
 *   die Gleichheitszeichen untereinander.
 * null, wenn nichts zu trennen ist (oder keine Lücke vorkommt).
 */
export function stackedTex(tex: string): string | null {
  if (!tex.includes("\\slot{")) return null;
  const below = cmdBelowTex(tex);
  if (below) return below;
  const quad: string[] = [];
  const eq: string[] = [];
  let depth = 0, fromQuad = 0, fromEq = 0;
  for (let i = 0; i < tex.length; i++) {
    const ch = tex[i];
    if (ch === "{") depth++;
    else if (ch === "}") depth--;
    else if (ch === "=" && depth === 0 && !/[<>!:]/.test(tex[i - 1] ?? "")) { eq.push(tex.slice(fromEq, i)); fromEq = i + 1; }
    else if (ch === "\\") {
      const word = /^\\([A-Za-z]+)/.exec(tex.slice(i))?.[1] ?? "";
      if (word === "begin" || word === "left") depth++;
      else if (word === "end" || word === "right") depth--;
      else if (depth === 0 && (word === "qquad" || word === "quad")) { quad.push(tex.slice(fromQuad, i)); fromQuad = i + 1 + word.length; }
      i += Math.max(word.length, 1);
    }
  }
  quad.push(tex.slice(fromQuad));
  eq.push(tex.slice(fromEq));
  const lines: string[] = [];
  let carry = "";
  for (const raw of quad) {
    const part = raw.trim();
    if (!part) continue;
    if (!part.includes("\\slot{")) { carry = carry ? `${carry}\\quad ${part}` : part; continue; }
    lines.push(carry ? `${carry}\\quad ${part}` : part);
    carry = "";
  }
  if (carry) lines.push(carry);
  if (lines.length > 1) return `\\begin{array}{l}${lines.join(" \\\\ ")}\\end{array}`;
  if (quad.length === 1 && eq.length >= 3) {
    const rows = eq.slice(1).map((part, k) => (k === 0 ? `${eq[0].trim()} &= ${part.trim()}` : `&= ${part.trim()}`));
    return `\\begin{aligned}${rows.join(" \\\\ ")}\\end{aligned}`;
  }
  return null;
}

/** Position von „&&“ auf oberster Ebene (nicht in {…}); die letzte, wenn last */
function topAmpAmp(row: string, last: boolean): number {
  let depth = 0, found = -1;
  for (let i = 0; i < row.length; i++) {
    const ch = row[i];
    if (ch === "\\") { i++; continue; }
    if (ch === "{") depth++;
    else if (ch === "}") depth--;
    else if (ch === "&" && row[i + 1] === "&" && depth === 0) { found = i; if (!last) return i; i++; }
  }
  return found;
}

/**
 * Gleichungsketten (aligned mit Spalte „| Rechenbefehl“ hinter „&&“): bei Platzmangel steht der Befehl unter der Zeile,
 * linksbündig unter dem „=“ (die Gleichheitszeichen bleiben untereinander). null, wenn keine Zeile einen Befehl hat.
 */
function cmdBelowTex(tex: string): string | null {
  const open = "\\begin{aligned}", close = "\\end{aligned}";
  if (!tex.startsWith(open) || !tex.endsWith(close) || tex.split("\\begin{").length !== 2) return null;
  const rows = tex.slice(open.length, tex.length - close.length).split(/\s*\\\\\s*/);
  let any = false;
  const out: string[] = [];
  for (const row of rows) {
    const at = topAmpAmp(row, true);
    const tail = at >= 0 ? row.slice(at + 2).trim() : "";
    if (at < 0 || !(tail.includes("mm-cmd") || tail.startsWith("\\cmd{"))) { out.push(row); continue; }
    const head = row.slice(0, at).trim();
    any = true;
    out.push(head, "&".repeat((head.match(/&/g) ?? []).length) + "\\quad " + tail);
  }
  return any ? `${open}${out.join(" \\\\ ")}${close}` : null;
}

interface Host { el: HTMLElement; index: number; label: string; variant?: FieldVariant }
/** Platz für die Auswahl-Optionen direkt unter der Zeile mit dem Umformungs-Kästchen (Gleichungsketten) */
interface TrayAt { el: HTMLElement; space: Element; index: number }

/** Mathe-Schrift erst laden, wenn die erste Formel erscheint (font-display: block, kurz) */
let fontRequested = false;
function requestFont() {
  if (fontRequested || typeof document === "undefined" || !document.fonts?.load) return;
  fontRequested = true;
  // Spaltenausrichtung in aligned: Chromium braucht -webkit-right, Safari verträgt es nicht (math.css, mm-blink)
  if ("userAgentData" in navigator) document.documentElement.classList.add("mm-blink");
  document.fonts.load('1em "MM Math"').catch(() => { /* Rückfall: Systemschrift „math“ */ });
}

const text = (element: Element | null | undefined) => (element?.textContent ?? "").replace(/\s+/g, "");

/** Sprechtext für eine Lücke aus ihrer Lage in der Formel: „rechte Seite, Zeile 3“, „Zähler“, „Exponent“ */
function slotLabel(mn: Element): { label: string; variant?: FieldVariant } {
  const parts: string[] = [];
  let variant: FieldVariant | undefined;
  const frac = mn.closest("mfrac");
  if (frac) {
    const inNum = frac.firstElementChild?.contains(mn);
    parts.push(inNum ? "Zähler" : "Nenner");
    variant = "frac";
  }
  const script = mn.closest("msup, msub, msubsup");
  if (script && !script.firstElementChild?.contains(mn)) { parts.push("Exponent"); variant = "exp"; }
  const cell = mn.closest("mtd");
  const row = cell?.parentElement;
  if (cell && row && !frac) {
    const cells = [...row.children];
    const at = cells.indexOf(cell);
    if (mn.closest(".mm-cmd") || cell.querySelector(".mm-cmd")) parts.push("Rechenbefehl");
    else if (text(cell).startsWith("=")) parts.push("rechte Seite");
    else if (text(cells[at + 1]).startsWith("=")) parts.push("linke Seite");
  }
  const table = row?.parentElement;
  if (row && table && table.children.length > 1) {
    // eine Befehlszeile unter der Gleichung (schmale Fassung) zählt zur Gleichungszeile darüber
    const cmdOnly = (r: Element) => !text(r).includes("=") && !!r.querySelector(".mm-cmd");
    const rows = [...table.children].filter((r) => !cmdOnly(r));
    const own = cmdOnly(row) ? row.previousElementSibling ?? row : row;
    parts.push(`Zeile ${rows.indexOf(own) + 1}`);
  }
  return { label: parts.length ? parts.join(", ") : "Lücke in der Formel", variant };
}

function SlotField({ gap, host, box }: { gap: MathSlot | undefined; host: Host; box: boolean }) {
  if (!gap) return <span className="mm-missing">?</span>;
  if (gap.gap === "number") return <NumberField gap={gap} variant={host.variant} label={host.label} />;
  if (gap.gap === "term") return <TermField gap={gap} label={host.label} />;
  return <SelectField gap={gap} label={host.label} display={box ? "box" : undefined} />;
}

/** Bogen zwischen zwei benannten Stellen: Pfad in Pixeln relativ zur Formel-Box */
interface ArcPath { d: string; tone: 1 | 2; head: string }

/** Strecke vom Mittelpunkt von a zum Mittelpunkt von b, an den Rändern der (um pad vergrößerten) Kästen gekappt */
function clipSegment(a: DOMRect, b: DOMRect, pad: number): [number, number, number, number] {
  const ax = a.left + a.width / 2, ay = a.top + a.height / 2, bx = b.left + b.width / 2, by = b.top + b.height / 2;
  const dx = bx - ax, dy = by - ay;
  const reach = (r: DOMRect) => Math.min(dx === 0 ? Infinity : (r.width / 2 + pad) / Math.abs(dx), dy === 0 ? Infinity : (r.height / 2 + pad) / Math.abs(dy));
  const ta = reach(a), tb = reach(b);
  return [ax + dx * ta, ay + dy * ta, bx - dx * tb, by - dy * tb];
}

export function MathView({ tex, narrowTex, slots = [], inline = false, big = false, align, label, className = "", arcs }: {
  tex: string;
  /** Bögen zwischen benannten Stellen (\mk{id}{…}), siehe MathContent.arcs */
  arcs?: readonly { from: string; to: string; tone: 1 | 2 }[];
  /** zweizeilige Fassung für schmale Bildschirme (z. B. Koordinatengleichung): statt die Formel stark zu verkleinern */
  narrowTex?: string | null;
  slots?: readonly MathSlot[];
  /** im Fließtext (Textgröße, keine Knopfreihe) */
  inline?: boolean;
  /** im Fließtext trotzdem Brüche in voller Größe (\displaystyle) – z. B. Freitexte für Kinder */
  big?: boolean;
  align?: "center" | "left";
  /** Sprechtext für die ganze Formel */
  label?: string;
  className?: string;
}) {
  // schmale Fassung, sobald die breite Formel mehr als 10 % verkleinert werden müsste; wide = gemessene Breite der breiten Fassung
  const stacked = useMemo(() => (slots.length > 0 && !inline ? stackedTex(tex) : null), [tex, slots.length, inline]);
  const altTex = narrowTex ?? stacked;
  const [narrow, setNarrow] = useState<{ tex: string; wide: number } | null>(null);
  const useNarrow = !!altTex && narrow?.tex === altTex;
  const html = useMemo(() => renderMath(useNarrow ? altTex! : tex, { display: !inline || big }), [tex, altTex, useNarrow, inline, big]);
  const ref = useRef<HTMLSpanElement>(null);
  const outer = useRef<HTMLElement>(null);
  const [hosts, setHosts] = useState<Host[]>([]);
  const [trayAt, setTrayAt] = useState<TrayAt | null>(null);
  const slotsRef = useRef(slots);
  slotsRef.current = slots;
  const marks = useContext(MathMarkContext);

  // MathML setzen und Lücken-Wirte anlegen – vor dem Zeichnen, damit autoFit/revealField richtig messen
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    requestFont();
    root.innerHTML = html;
    const list: Host[] = [];
    root.querySelectorAll("[data-slot]").forEach((node) => {
      const index = Number(node.getAttribute("data-slot"));
      const mn = document.createElementNS(MATHML, "mn");
      // Klassen des Platzhalters behalten (z. B. mm-cmd, wenn Temml \class direkt an das Element hängt)
      mn.setAttribute("class", ["mm-slot-mn", node.getAttribute("class") ?? ""].join(" ").trim());
      const el = document.createElement("span");
      el.className = "mm-slot";
      mn.append(el);
      node.replaceWith(mn);
      list.push({ el, index, ...slotLabel(mn) });
    });
    // Rechenbefehl-Auswahl in einer Kettenzeile mit weiteren Zeilen darunter: Optionen DIREKT unter diese Zeile (Platzhalterzeile in der Formel),
    // erst danach die neue Zeile – die Reihenfolge ist „zuerst Umformung wählen, dann neue Terme eingeben“
    let between: TrayAt | null = null;
    if (!inline) {
      for (const host of list) {
        if (slotsRef.current[host.index]?.gap !== "select" || !host.el.parentElement?.closest(".mm-cmd")) continue;
        const row = host.el.closest("mtr");
        if (!row?.nextElementSibling) continue;
        const cols = row.children.length;
        const tr = document.createElementNS(MATHML, "mtr");
        const td = document.createElementNS(MATHML, "mtd");
        td.setAttribute("columnspan", String(cols));
        td.setAttribute("class", "mm-tray-row");
        const space = document.createElementNS(MATHML, "mspace");
        space.setAttribute("height", "3.2rem");
        const mn = document.createElementNS(MATHML, "mn");
        const el = document.createElement("span");
        el.className = "mm-tray-host";
        mn.append(el);
        td.append(space, mn);
        tr.append(td);
        row.after(tr);
        between = { el, space, index: host.index };
        break;
      }
    }
    setTrayAt(between);
    setHosts(list);
  }, [html, inline]);

  // benannte Stellen markieren (Koralle + Unterstrich, nicht nur Farbe)
  useLayoutEffect(() => {
    ref.current?.querySelectorAll("[data-mk]").forEach((element) => {
      element.classList.toggle("mm-hit", marks.has(element.getAttribute("data-mk") ?? ""));
    });
  }, [html, marks, hosts]);

  // Bögen („über Kreuz“) zwischen benannten Stellen messen und als SVG hinter die Formel legen
  const [arcPaths, setArcPaths] = useState<ArcPath[]>([]);
  const arcKey = arcs ? arcs.map((a) => `${a.from}>${a.to}:${a.tone}`).join("|") : "";
  useLayoutEffect(() => {
    const box = outer.current, root = ref.current;
    if (!arcKey || inline || !box || !root) { setArcPaths([]); return; }
    const list = arcKey.split("|").map((item) => { const [pair, tone] = item.split(":"); const [from, to] = pair.split(">"); return { from, to, tone: Number(tone) as 1 | 2 }; });
    const measure = () => {
      const base = box.getBoundingClientRect();
      const zoom = parseFloat(root.style.zoom || "1") || 1;
      const out: ArcPath[] = [];
      for (const item of list) {
        const a = root.querySelector(`[data-mk="${item.from}"]`), b = root.querySelector(`[data-mk="${item.to}"]`);
        if (!a || !b) continue;
        const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        if (!ra.width || !rb.width) continue;
        const [x1, y1, x2, y2] = clipSegment(ra, rb, 5 * zoom);
        const ox = base.left - box.scrollLeft, oy = base.top - box.scrollTop;
        const p = [x1 - ox, y1 - oy, x2 - ox, y2 - oy];
        // leicht gebogen (Bogen statt Gerade), Spitze am Ende in Richtung der Kurve
        const mx = (p[0] + p[2]) / 2, my = (p[1] + p[3]) / 2, dx = p[2] - p[0], dy = p[3] - p[1];
        const len = Math.hypot(dx, dy) || 1;
        const bend = (item.tone === 1 ? 1 : -1) * Math.min(14, len * 0.12);
        const cx = mx - (dy / len) * bend, cy = my + (dx / len) * bend;
        const tx = p[2] - cx, ty = p[3] - cy, tl = Math.hypot(tx, ty) || 1, ux = tx / tl, uy = ty / tl, w = 6 * Math.max(zoom, 0.8);
        const head = `M${p[2] - ux * w * 1.5 - uy * w},${p[3] - uy * w * 1.5 + ux * w} L${p[2]},${p[3]} L${p[2] - ux * w * 1.5 + uy * w},${p[3] - uy * w * 1.5 - ux * w}`;
        out.push({ d: `M${p[0]},${p[1]} Q${cx},${cy} ${p[2]},${p[3]}`, tone: item.tone, head });
      }
      setArcPaths((old) => (JSON.stringify(old) === JSON.stringify(out) ? old : out));
    };
    measure();
    void document.fonts?.ready.then(measure);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(root);
    return () => observer.disconnect();
  }, [html, arcKey, inline, hosts]);

  // zu breite Formeln einpassen (nicht im Fließtext)
  useLayoutEffect(() => {
    const box = outer.current;
    const root = ref.current;
    if (inline || !box || !root) return;
    // ganze Formel samt Feldern verkleinern (bis 60 %), sonst waagerecht scrollen
    const fit = () => {
      root.style.zoom = "";
      const math = root.querySelector("math");
      const width = box.clientWidth;
      if (!math || width <= 0) return;
      const need = root.offsetWidth; // gleiche Einheit wie clientWidth (auch unter einem zoom der Vorschau-Karte)
      if (altTex && !useNarrow && (width - 2) / need < 0.9) { setNarrow({ tex: altTex, wide: need }); return; }
      if (useNarrow && narrow && width >= narrow.wide + 2) { setNarrow(null); return; }
      if (need > width + 1) root.style.zoom = String(Math.max(0.6, (width - 2) / need));
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    observer.observe(root); // Felder wachsen beim Tippen
    return () => observer.disconnect();
  }, [html, hosts, inline, altTex, useNarrow, narrow]);

  // Breite der Formel (für die Optionen in der Platzhalterzeile) und Höhe des Platzes passend zu den Optionen
  useLayoutEffect(() => {
    const root = ref.current;
    if (!trayAt || !root) return;
    const tray = trayAt.el.firstElementChild as HTMLElement | null;
    if (!tray) return;
    const sync = () => {
      // so breit wie die Aufgabe (nicht nur die Formel), damit die Optionen in einer Reihe bleiben; im selben Zoom wie die Formel
      const zoom = parseFloat(root.style.zoom || "1") || 1;
      const width = (outer.current?.clientWidth ?? root.offsetWidth) / zoom - 4;
      if (width > 0) trayAt.el.style.setProperty("--mm-tray-w", `${Math.floor(width)}px`);
      const height = Math.ceil(tray.offsetHeight);
      if (height > 0) trayAt.space.setAttribute("height", `${height}px`);
    };
    sync();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(sync);
    observer.observe(tray);
    observer.observe(root);
    if (outer.current) observer.observe(outer.current);
    return () => observer.disconnect();
  }, [trayAt, hosts, html]);

  const selects = inline ? [] : hosts.filter((host) => slots[host.index]?.gap === "select" && host.index !== trayAt?.index);
  const tray = trayAt && slots[trayAt.index]?.gap === "select" ? createPortal(
    <div className="mm-trays between"><SelectField gap={slots[trayAt.index] as Extract<MathSlot, { gap: "select" }>} label={hosts.find((host) => host.index === trayAt.index)?.label ?? "Rechenbefehl"} display="tray" /></div>,
    trayAt.el, "tray",
  ) : null;
  const fields = hosts.map((host) => createPortal(<SlotField gap={slots[host.index]} host={host} box={!inline} />, host.el, `s${host.index}`));
  const aria = label ? { role: "math", "aria-label": label } : {};

  if (inline) {
    return (
      <span ref={outer as React.RefObject<HTMLSpanElement>} className={"mm-math inline " + className}>
        <span ref={ref} className="mm-formula" {...aria} />
        {fields}
      </span>
    );
  }
  return (
    <div ref={outer as React.RefObject<HTMLDivElement>} className={"mm-math" + (align === "left" ? " left" : "") + (arcKey ? " has-arcs" : "") + (className ? " " + className : "")}>
      {arcPaths.length > 0 && (
        <svg className="mm-arcs" aria-hidden="true" focusable="false">
          {arcPaths.map((arc, i) => (
            <g key={i} className={"mm-arc t" + arc.tone}>
              <path d={arc.d} fill="none" />
              <path d={arc.head} fill="none" />
            </g>
          ))}
        </svg>
      )}
      <span ref={ref} className="mm-formula" {...aria} />
      {fields}
      {tray}
      {selects.length > 0 && (
        <div className="mm-trays">
          {selects.map((host) => (
            <Fragment key={host.index}>
              <SelectField gap={slots[host.index] as Extract<MathSlot, { gap: "select" }>} label={host.label} display="tray" />
            </Fragment>
          ))}
        </div>
      )}
    </div>
  );
}

/** Text mit $…$-Formeln (TeX): Formeln inline gesetzt, der Rest über render (z. B. RichText) */
export function splitMath(text: string): { math: boolean; value: string }[] {
  const out: { math: boolean; value: string }[] = [];
  let last = 0;
  for (const match of text.matchAll(/\$([^$\n]+)\$/g)) {
    const start = match.index ?? 0;
    if (start > last) out.push({ math: false, value: text.slice(last, start) });
    out.push({ math: true, value: match[1] });
    last = start + match[0].length;
  }
  if (last < text.length) out.push({ math: false, value: text.slice(last) });
  return out;
}
