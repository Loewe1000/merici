// Eingabe-Labor: Layout-Varianten desselben Tastenfelds. Alle nutzen dieselbe Tastenlogik (keys.ts → applyKey/applyTermKey).
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Check, ChevronDown, GripHorizontal, Keyboard } from "lucide-react";
import { NumberPad } from "../NumberPad";
import { TermPad } from "../TermPad";
import { allKeys, type KeySet, type PadKey, type Spec } from "./keys";

export interface Device { id: string; label: string; w: number; h: number; kind: "phone" | "tablet" | "laptop" }
export const DEVICES: Device[] = [
  { id: "phone", label: "Handy hoch", w: 390, h: 780, kind: "phone" },
  { id: "ipadh", label: "iPad hoch", w: 820, h: 1080, kind: "tablet" },
  { id: "ipadq", label: "iPad quer", w: 1100, h: 760, kind: "tablet" },
  { id: "laptop", label: "Laptop", w: 1280, h: 720, kind: "laptop" },
];

export interface VP {
  spec: Spec;
  keys: KeySet;
  onKey: (value: string) => void;
  go: { enabled: boolean; onGo: () => void };
  device: Device;
  /** Aufgabenbereich; extra erscheint direkt am Feld (für die schwebende Variante) */
  task: (extra?: ReactNode) => ReactNode;
}

// ---------------------------------------------------------------------------
// Bausteine

function K({ k, onKey, style, className = "" }: { k: PadKey; onKey: (v: string) => void; style?: CSSProperties; className?: string }) {
  return <button type="button" className={"il-key g-" + k.group + " " + className} style={style} aria-label={k.aria} onClick={() => onKey(k.value)}>{k.label}</button>;
}
const Spacer = () => <span className="il-spacer" aria-hidden="true" />;

function Go({ go, style, className = "" }: { go: VP["go"]; style?: CSSProperties; className?: string }) {
  return <button type="button" className={"il-go " + className} style={style} disabled={!go.enabled} onClick={go.onGo}>Prüfen<Check size={18} strokeWidth={2.6} /></button>;
}

const isWide = (d: Device) => d.w >= 1000;
const rest = (keys: KeySet): PadKey[] => [...keys.vars, ...keys.specials];

// ---------------------------------------------------------------------------
// V0 – heute (Referenz mit den echten Komponenten)

function Reference({ spec, onKey, go, task }: VP) {
  const pad = spec.mode === "number"
    ? <NumberPad decimal={!!spec.decimal} signed={spec.signed} onKey={(k) => onKey(k)} action={<button type="button" className="button primary pad-go" disabled={!go.enabled} onClick={go.onGo}>Prüfen</button>} />
    : <TermPad vars={spec.vars} fraction={spec.fraction} powers={spec.powers} roots={spec.roots} trig={spec.trig} pi={spec.pi} exp={spec.exp} ln={spec.ln} equation={spec.equation} onKey={onKey} action={<button type="button" className="button primary pad-go" disabled={!go.enabled} onClick={go.onGo}>Prüfen</button>} />;
  return <div className="il-stage il-ref">{task()}<div className="il-dock bottom" data-pad>{pad}</div></div>;
}

// ---------------------------------------------------------------------------
// V1 – Kompakt-Block (4 Reihen: Ziffern | Rechenzeichen | Aufgaben-Sondertasten)

function Block({ p, small = false }: { p: VP; small?: boolean }) {
  const { keys, onKey, go, spec } = p;
  const d = keys.d;
  const side = rest(keys);
  const cols = Math.max(1, Math.ceil(side.length / 4));
  return (
    <div className={"il-block" + (small ? " small" : "")}>
      <div className="il-blk il-digits" style={{ flex: "3 1 0" }}>
        {[7, 8, 9, 4, 5, 6, 1, 2, 3].map((n) => <K key={n} k={d[n]} onKey={onKey} />)}
        {keys.comma ? <K k={keys.comma} onKey={onKey} /> : <Spacer />}
        <K k={d[0]} onKey={onKey} />
        <K k={keys.back} onKey={onKey} />
      </div>
      <div className="il-blk il-ops" style={{ flex: "2 1 0", gridTemplateColumns: "repeat(2, 1fr)" }}>
        {spec.mode === "term" ? (
          <>
            {keys.ops.slice(0, 2).map((k) => <K key={k.id} k={k} onKey={onKey} />)}
            {keys.ops.slice(2).map((k) => <K key={k.id} k={k} onKey={onKey} />)}
            {keys.parens.map((k) => <K key={k.id} k={k} onKey={onKey} />)}
            <Go go={go} style={{ gridColumn: "1 / span 2" }} />
          </>
        ) : (
          <>
            {keys.sign && <K k={keys.sign} onKey={onKey} style={{ gridColumn: "1 / span 2" }} />}
            <Go go={go} style={{ gridColumn: "1 / span 2", gridRow: keys.sign ? "2 / span 3" : "1 / span 4" }} />
          </>
        )}
      </div>
      {side.length > 0 && (
        <div className="il-blk il-spec" style={{ flex: cols + " 1 0", gridAutoFlow: "column", gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {side.map((k) => <K key={k.id} k={k} onKey={onKey} />)}
        </div>
      )}
    </div>
  );
}

function Compact(p: VP) {
  return <div className="il-stage">{p.task()}<div className="il-dock bottom" data-pad><Block p={p} /></div></div>;
}

// ---------------------------------------------------------------------------
// V2 – Ziffern + eine Kontextleiste

function Context(p: VP) {
  const { keys, onKey, go, spec } = p;
  const d = keys.d;
  const strip = rest(keys);
  return (
    <div className="il-stage">
      {p.task()}
      <div className="il-dock bottom" data-pad>
        <div className="il-ctx">
          {spec.mode === "term" && strip.length > 0 && (
            <div className="il-strip">{strip.map((k) => <K key={k.id} k={k} onKey={onKey} />)}</div>
          )}
          {spec.mode === "term" ? (
            <div className="il-grid" style={{ gridTemplateColumns: "repeat(5, 1fr)" }}>
              {[7, 8, 9].map((n) => <K key={n} k={d[n]} onKey={onKey} />)}{keys.ops.slice(0, 2).map((k) => <K key={k.id} k={k} onKey={onKey} />)}
              {[4, 5, 6].map((n) => <K key={n} k={d[n]} onKey={onKey} />)}{keys.ops.slice(2).map((k) => <K key={k.id} k={k} onKey={onKey} />)}
              {[1, 2, 3].map((n) => <K key={n} k={d[n]} onKey={onKey} />)}{keys.parens.map((k) => <K key={k.id} k={k} onKey={onKey} />)}
              {keys.comma && <K k={keys.comma} onKey={onKey} />}<K k={d[0]} onKey={onKey} /><K k={keys.back} onKey={onKey} />
              <Go go={go} style={{ gridColumn: "4 / span 2" }} />
            </div>
          ) : (
            <div className="il-grid" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
              {[7, 8, 9].map((n) => <K key={n} k={d[n]} onKey={onKey} />)}<K k={keys.back} onKey={onKey} />
              {[4, 5, 6].map((n) => <K key={n} k={d[n]} onKey={onKey} />)}{keys.sign ? <K k={keys.sign} onKey={onKey} /> : <Spacer />}
              {[1, 2, 3].map((n) => <K key={n} k={d[n]} onKey={onKey} />)}
              {keys.comma ? <K k={keys.comma} onKey={onKey} /> : <Spacer />}<K k={d[0]} onKey={onKey} />
              <Go go={go} style={{ gridColumn: 4, gridRow: "3 / span 2" }} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// V3 – Zwei Ebenen („123“ / „x² √ sin“), merkt sich die Ebene

const LAYER_KEY = "inputlab-layer";
function readLayer(): "A" | "B" {
  try { return localStorage.getItem(LAYER_KEY) === "B" ? "B" : "A"; } catch { return "A"; }
}

function Layers(p: VP) {
  const { keys, onKey, go, spec } = p;
  const [layer, setLayer] = useState<"A" | "B">(readLayer);
  useEffect(() => { try { localStorage.setItem(LAYER_KEY, layer); } catch { /* egal */ } }, [layer]);
  const d = keys.d;
  const side = rest(keys);
  if (spec.mode === "number") return <Context {...p} />;
  const press = (v: string) => { onKey(v); if (v === "^") setLayer("A"); };
  // wenige Sondertasten: keine Ebene nötig, sie stehen in einer Zusatzspalte
  if (side.length <= 4) {
    const s = (i: number) => (side[i] ? <K k={side[i]} onKey={onKey} /> : <Spacer />);
    return (
      <div className="il-stage">
        {p.task()}
        <div className="il-dock bottom" data-pad>
          <div className="il-grid" style={{ gridTemplateColumns: "repeat(6, 1fr)" }}>
            {[7, 8, 9].map((n) => <K key={n} k={d[n]} onKey={onKey} />)}{keys.ops.slice(0, 2).map((k) => <K key={k.id} k={k} onKey={onKey} />)}{s(0)}
            {[4, 5, 6].map((n) => <K key={n} k={d[n]} onKey={onKey} />)}{keys.ops.slice(2).map((k) => <K key={k.id} k={k} onKey={onKey} />)}{s(1)}
            {[1, 2, 3].map((n) => <K key={n} k={d[n]} onKey={onKey} />)}{keys.parens.map((k) => <K key={k.id} k={k} onKey={onKey} />)}{s(2)}
            {keys.comma && <K k={keys.comma} onKey={onKey} />}<K k={d[0]} onKey={onKey} /><K k={keys.back} onKey={onKey} />{s(3)}
            <Go go={go} style={{ gridColumn: "5 / span 2" }} />
          </div>
        </div>
      </div>
    );
  }
  const toggleLabel = layer === "A" ? side.slice(0, 3).map((k) => k.label).join(" ") : "123";
  const toggle = <button type="button" className="il-key il-toggle" aria-label={layer === "A" ? "Sondertasten einblenden" : "Ziffern einblenden"} onClick={() => setLayer(layer === "A" ? "B" : "A")}>{toggleLabel}</button>;
  return (
    <div className="il-stage">
      {p.task()}
      <div className="il-dock bottom" data-pad>
        <div className="il-grid" style={{ gridTemplateColumns: "repeat(5, 1fr)" }}>
          {layer === "A" ? (
            <>
              {[7, 8, 9].map((n) => <K key={n} k={d[n]} onKey={press} />)}{keys.ops.slice(0, 2).map((k) => <K key={k.id} k={k} onKey={press} />)}
              {[4, 5, 6].map((n) => <K key={n} k={d[n]} onKey={press} />)}{keys.ops.slice(2).map((k) => <K key={k.id} k={k} onKey={press} />)}
              {[1, 2, 3].map((n) => <K key={n} k={d[n]} onKey={press} />)}{keys.parens.map((k) => <K key={k.id} k={k} onKey={press} />)}
              {keys.comma && <K k={keys.comma} onKey={press} />}<K k={d[0]} onKey={press} />
            </>
          ) : (
            <>
              {side.slice(0, 15).map((k) => <K key={k.id} k={k} onKey={press} />)}
              {Array.from({ length: Math.max(0, 15 - side.length) }).map((_, i) => <Spacer key={i} />)}
              <Spacer /><Spacer />
            </>
          )}
          <K k={keys.back} onKey={press} style={{ gridColumn: 3, gridRow: 4 }} />
          {toggle}
          <Go go={go} className="noicon" />
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// V4 – Geteilt (Ziffern links, Terme rechts; schmale Geräte: Rückfall auf V1)

function Split(p: VP) {
  const { keys, onKey, go, spec, device } = p;
  if (!isWide(device)) return <Compact {...p} />;
  const d = keys.d;
  const right = spec.mode === "term" ? [...keys.ops, ...keys.parens, ...rest(keys)] : [];
  return (
    <div className="il-stage row split">
      <div className="il-dock left" data-pad>
        <div className="il-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
          {[7, 8, 9, 4, 5, 6, 1, 2, 3].map((n) => <K key={n} k={d[n]} onKey={onKey} />)}
          {keys.comma ? <K k={keys.comma} onKey={onKey} /> : <Spacer />}<K k={d[0]} onKey={onKey} /><K k={keys.back} onKey={onKey} />
        </div>
      </div>
      {p.task()}
      <div className="il-dock right" data-pad>
        <div className="il-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
          {right.map((k) => <K key={k.id} k={k} onKey={onKey} />)}
          {spec.mode === "number" && keys.sign && <K k={keys.sign} onKey={onKey} style={{ gridColumn: "1 / span 3" }} />}
          <Go go={go} style={{ gridColumn: "1 / span 3", minHeight: "calc(var(--kh) * 1.15)" }} />
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// V5 – Schwebend am Feld (Karte unter der Lücke, verschiebbar, einklappbar)

function Floating(p: VP) {
  const [open, setOpen] = useState(true);
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const [left, setLeft] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const start = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const cardW = p.device.kind === "phone" ? p.device.w - 16 : 420;
  useLayoutEffect(() => {
    let el: HTMLElement | null = wrapRef.current;
    let x = 0;
    while (el && !el.classList.contains("il-frame")) { x += el.offsetLeft; el = el.offsetParent as HTMLElement | null; }
    const wanted = Math.max(8, Math.min(x, p.device.w - cardW - 8));
    if (wanted - x !== left) setLeft(wanted - x);
  });
  const down = (e: React.PointerEvent) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); start.current = { px: e.clientX, py: e.clientY, x: drag.x, y: drag.y }; };
  const move = (e: React.PointerEvent) => {
    const s = start.current; if (!s) return;
    const scale = (e.currentTarget as HTMLElement).closest<HTMLElement>(".il-frame")?.dataset.scale;
    const f = scale ? Number(scale) : 1;
    setDrag({ x: s.x + (e.clientX - s.px) / f, y: s.y + (e.clientY - s.py) / f });
  };
  const card = open ? (
    <div className="il-float" data-pad style={{ width: cardW, left, transform: `translate(${drag.x}px, ${drag.y}px)` }}>
      <div className="il-float-bar">
        <span className="il-grip" onPointerDown={down} onPointerMove={move} onPointerUp={() => { start.current = null; }} aria-label="Tastenfeld verschieben"><GripHorizontal size={22} /></span>
        <button type="button" className="il-mini" onClick={() => setOpen(false)} aria-label="Tastenfeld einklappen"><ChevronDown size={20} /></button>
      </div>
      <Block p={p} small />
    </div>
  ) : (
    <button type="button" className="il-float-pill" style={{ left }} onClick={() => setOpen(true)}><Keyboard size={18} /> Tastenfeld</button>
  );
  return <div className="il-stage">{p.task(<div ref={wrapRef} className="il-float-anchor">{card}</div>)}</div>;
}

// ---------------------------------------------------------------------------
// V6 – Adaptive Dichte (Tastenzahl → Größe; Gruppen mit Farben; ⌫/Prüfen fest rechts)

export function adaptiveTier(count: number): { id: "L" | "M" | "S"; scale: number } {
  if (count <= 14) return { id: "L", scale: 1.3 };
  if (count <= 22) return { id: "M", scale: 1 };
  return { id: "S", scale: 0.86 };
}

function Adaptive(p: VP) {
  const { keys, onKey, go, spec } = p;
  const tier = adaptiveTier(allKeys(keys).length);
  const d = keys.d;
  const grp = (list: PadKey[], cols: number, cls: string) => list.length > 0 && (
    <div className={"il-ag " + cls} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, flex: `${cols} 1 calc(var(--kh) * ${(cols * 0.95).toFixed(2)})` }}>{list.map((k) => <K key={k.id} k={k} onKey={onKey} />)}</div>
  );
  const specials = keys.specials;
  return (
    <div className="il-stage">
      {p.task()}
      <div className="il-dock bottom" data-pad>
        <div className={"il-adapt t" + tier.id} style={{ "--ks": tier.scale } as CSSProperties}>
          <div className="il-groups">
            {grp([...[7, 8, 9, 4, 5, 6, 1, 2, 3].map((n) => d[n]), ...(keys.comma ? [keys.comma] : []), d[0]], 3, "digits")}
            {spec.mode === "term" && grp([...keys.ops, ...keys.parens], 2, "ops")}
            {grp(keys.vars, Math.min(2, keys.vars.length), "vars")}
            {grp(specials, specials.length > 6 ? 3 : Math.min(2, specials.length), "specials")}
          </div>
          <div className="il-fixed">
            <K k={keys.back} onKey={onKey} />
            {keys.sign && <K k={keys.sign} onKey={onKey} />}
            <Go go={go} className="grow" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

export interface Variant {
  id: number;
  name: string;
  short: string;
  pros: string[];
  cons: string[];
  effort: string;
  Comp: (p: VP) => ReactNode;
  fallback?: (d: Device) => string | null;
}

export const VARIANTS: Variant[] = [
  {
    id: 0, name: "Produktiv (Referenz)", short: "Die echten Komponenten TermPad und NumberPad mit der echten CSS, inzwischen mit dem übernommenen Kompakt-Block (Querformat ab 900 px: flache Leiste unten, zwei Reihen). Die produktive Einstellung „Tastenfeld“ steht oben auf dieser Seite.",
    pros: ["Bekannt, bereits getestet", "Alle Tasten auf einen Blick"],
    cons: ["7 Spalten × 4 Reihen bei Termen, nimmt viel Höhe/Breite", "Sondertasten verstreut, keine Rangfolge", "Hinweis: die echte CSS reagiert auf das Browserfenster, nicht auf den Rahmen. Im Einzelrahmen am Laptop ist das daher nur eine Näherung, die Screenshots (Fenster = Gerät) sind exakt"],
    effort: "keiner",
    Comp: Reference,
  },
  {
    id: 1, name: "Kompakt-Block", short: "Ziffern 3×4 links, Rechenzeichen/Klammern/Prüfen als Mitte, Variablen und Sondertasten als eigene Spalte(n) rechts, höchstens 4 Reihen.",
    pros: ["Fester Ziffernblock, klare Gruppen", "Nur 4 Reihen, Prüfen an fester Stelle", "Geringer Umbau: nur Anordnung (CSS-Grid)"],
    cons: ["Bei Kl. 11 schmale Tasten (3 Sonderspalten)", "Handy: Tasten ca. 40 px breit"],
    effort: "gering (1 Komponente, reine Anordnung)",
    Comp: Compact,
  },
  {
    id: 2, name: "Ziffern + Kontextleiste", short: "Ein fester Ziffern-/Operatorblock; darüber EINE Leiste nur mit Variablen und Sondertasten (nach Häufigkeit).",
    pros: ["Block bleibt bei jeder Aufgabe gleich (Muskelgedächtnis)", "Sondertasten klar abgesetzt, nach Häufigkeit sortiert"],
    cons: ["5. Reihe (Leiste) kostet Höhe", "Bei Kl. 11 auf dem Handy sehr schmale Leistentasten"],
    effort: "gering bis mittel",
    Comp: Context,
  },
  {
    id: 3, name: "Zwei Ebenen", short: "Grundebene „123 + − · :“; Umschalter blendet Sondertasten ein (nur die der Aufgabe), merkt sich die Ebene, „xⁿ“ springt zurück. Bei ≤ 4 Sondertasten gar keine Ebene.",
    pros: ["Wenige, große Tasten je Ebene", "Bei Kl. 8 keine Ebene nötig (adaptiv)", "Bekannt von Desmos/MathLive"],
    cons: ["Wechseln kostet Tipps (3x² = Ziffer, Wechsel, x)", "Kinder sehen nicht alle Möglichkeiten gleichzeitig", "Zustand der Ebene muss verständlich sein"],
    effort: "mittel (Zustand, Testen der Wechsellogik)",
    Comp: Layers,
  },
  {
    id: 4, name: "Geteilt (quer)", short: "Breite Geräte: Ziffern links, Terme rechts, Aufgabe in der Mitte; Handy und iPad hoch fallen auf den Kompakt-Block zurück.",
    pros: ["Zwei Daumen, sehr große Tasten", "Aufgabe bekommt die volle Höhe"],
    cons: ["Aufgabe wird schmal (Breite 1100 → ca. 550 px)", "Nur Querformat sinnvoll, sonst Rückfall", "Augen wandern zwischen Rändern"],
    effort: "mittel (Player-Layout, Schmal-/Breit-Logik)",
    Comp: Split,
    fallback: (d) => (isWide(d) ? null : "Rückfall auf Kompakt-Block (zu schmal zum Teilen)"),
  },
  {
    id: 5, name: "Schwebend am Feld", short: "Dasselbe Tastenfeld kompakt als Karte direkt unter der Lücke; verschiebbar und einklappbar.",
    pros: ["Keine feste Höhe unten: Aufgabe hat den ganzen Bildschirm", "Kurze Wege vom Feld zu den Tasten"],
    cons: ["Karte verdeckt Aufgabenteile darunter (Figuren!)", "Verschieben ist zusätzliche Bedienung", "Handy: Karte weit weg vom Daumen", "Schwierig bei mehreren Lücken"],
    effort: "hoch (Positionierung, Scrollen, mehrere Felder)",
    Comp: Floating,
  },
  {
    id: 6, name: "Adaptive Dichte", short: "Tastenzahl bestimmt Größe (wenige = groß, viele = klein); Gruppen mit Abstand und Farbe; ⌫ und Prüfen immer rechts an derselben Stelle.",
    pros: ["Zahlenlücken bekommen große Tasten", "Gruppenfarben erleichtern die Suche", "Prüfen/⌫ immer am selben Ort"],
    cons: ["Tastengröße ändert sich von Aufgabe zu Aufgabe", "Umbrüche der Gruppen je Gerät schwer vorhersagbar", "Farben nicht allein als Information (Kontrast prüfen)"],
    effort: "mittel (Dichte-Regel, Gruppen-Styles, Tests auf Geräten)",
    Comp: Adaptive,
  },
];
