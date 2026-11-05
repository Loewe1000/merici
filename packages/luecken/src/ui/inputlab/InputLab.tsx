// Eingabe-Labor (#/dev/eingabe): Layout-Varianten des Tastenfelds im Vergleich. Nur Entwicklungsmodus, nichts wird gespeichert.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import "@app/src/ui/inputlab/inputlab.css";
import { NumberPad } from "../NumberPad";
import { TermPad } from "../TermPad";
import { PAD_LAYOUT_INFO, PadSettingsDialog } from "@app/src/ui/PadSettings";
import { setPadLayout, usePadLayout } from "../padPrefs";
import { EXAMPLES, allKeys, applyKeyValue, displayRaw, keysFor, readingOf, type Example } from "./keys";
import { DEVICES, VARIANTS, adaptiveTier, type Device, type Variant } from "./variants";

const params = new URLSearchParams(window.location.search);
const pick = <T,>(value: string | null, list: T[], idx: (t: T) => string, fallback: T): T => list.find((t) => idx(t) === value) ?? fallback;

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

function Frame({ variant, example, device, theme, raw, onKey, flash, onGo, fixedScale }: {
  variant: Variant; example: Example; device: Device; theme: "light" | "dark"; raw: string;
  onKey: (v: string) => void; flash: boolean; onGo: () => void; fixedScale?: number;
}) {
  const [boxRef, width] = useWidth<HTMLDivElement>();
  const scale = fixedScale ?? (width > 0 ? Math.min(1, width / device.w) : 1);
  const keys = keysFor(example.spec);
  const text = displayRaw(example.spec, raw);
  const pending = raw.endsWith("^");
  const task = (extra?: React.ReactNode) => (
    <div className="il-task">
      <p className="il-lead">{example.lead}</p>
      <div className="il-fieldline">
        <span className="il-prefix">{example.prefix}</span>
        <span className="il-fieldwrap">
          <span className="il-field" data-field>{pending ? text.slice(0, -1) : text}{pending && <em className="il-pend">ⁿ</em>}<i className="il-caret" /></span>
          {extra}
        </span>
        {example.unit && <span className="il-unit">{example.unit}</span>}
      </div>
      {flash && <p className="il-flash">Vorschau: hier würde geprüft</p>}
      <div className="il-fig" aria-hidden="true">Figur / weiterer Aufgabentext</div>
    </div>
  );
  return (
    <div ref={boxRef} className="il-framebox" style={{ height: device.h * scale }}>
      <div className="il-frame" data-scale={scale} data-theme={theme} data-kind={device.kind} data-dev={device.id} style={{ width: device.w, height: device.h, transform: `scale(${scale})` }}>
        <div className="il-top"><X size={22} /><span className="il-progress"><i style={{ width: "33%" }} /></span><span className="il-count">2 / 6</span></div>
        {variant.Comp({ spec: example.spec, keys, onKey, go: { enabled: raw !== "", onGo }, device, task })}
      </div>
    </div>
  );
}

function measure(): Record<string, number | string> | null {
  const frame = document.querySelector<HTMLElement>(".il-frame");
  if (!frame) return null;
  const fr = frame.getBoundingClientRect();
  const pads = [...frame.querySelectorAll<HTMLElement>("[data-pad]")];
  const buttons = pads.flatMap((p) => [...p.querySelectorAll<HTMLElement>("button")]).filter((b) => b.offsetParent !== null && !b.classList.contains("il-mini") && !b.closest(".il-float-bar"));
  let top = Infinity, bottom = 0, left = Infinity, right = 0, area = 0;
  for (const p of pads) { const r = p.getBoundingClientRect(); top = Math.min(top, r.top); bottom = Math.max(bottom, r.bottom); left = Math.min(left, r.left); right = Math.max(right, r.right); area += r.width * r.height; }
  const kind = frame.dataset.kind;
  const R = kind === "phone" ? 260 : kind === "tablet" ? 300 : 0;
  let minW = Infinity, minH = Infinity, near = 0;
  for (const b of buttons) {
    const r = b.getBoundingClientRect();
    minW = Math.min(minW, r.width); minH = Math.min(minH, r.height);
    const cx = r.left + r.width / 2 - fr.left, cy = r.top + r.height / 2 - fr.top;
    const corners = kind === "phone" ? [[fr.width, fr.height]] : [[0, fr.height], [fr.width, fr.height]];
    if (R && corners.some(([x, y]) => Math.hypot(cx - x, cy - y) <= R)) near++;
  }
  const task = frame.querySelector<HTMLElement>(".il-task");
  const tr = task?.getBoundingClientRect();
  return {
    frameW: Math.round(fr.width), frameH: Math.round(fr.height),
    padH: Math.round(bottom - top), padHPct: Math.round(((bottom - top) / fr.height) * 100),
    padW: Math.round(right - left), padWPct: Math.round(((right - left) / fr.width) * 100),
    padAreaPct: Math.round((area / (fr.width * fr.height)) * 100),
    keys: buttons.length, minKeyW: Math.round(minW), minKeyH: Math.round(minH),
    thumbPct: R ? Math.round((near / buttons.length) * 100) : -1,
    taskW: tr ? Math.round(tr.width) : 0, taskH: tr ? Math.round(tr.height) : 0,
  };
}

/** Die produktiven Tastenfelder (TermPad/NumberPad) mit der gewählten Einstellung „Tastenfeld“, ohne Rahmen – wie im Player unten angedockt.
 *  „Schwebend“ gibt es nur im Player (es hängt an der aktiven Lücke), hier erscheint dafür der Kompakt-Block. */
function ProductionPads({ example, raw, press, go }: { example: Example; raw: string; press: (v: string) => void; go: () => void }) {
  const layout = usePadLayout();
  const [settings, setSettings] = useState(false);
  const [allSpecial, setAllSpecial] = useState(params.get("allspecial") === "1");
  const spec = allSpecial ? { ...example.spec, equation: true, powers: true, roots: true, fraction: true, trig: true, pi: true, exp: true, ln: true } : example.spec;
  const action = <button type="button" className="button primary pad-go" disabled={raw === ""} onClick={go}>Prüfen</button>;
  return (
    <section className="il-prod" aria-label="Produktives Tastenfeld">
      <h2>Produktives Tastenfeld</h2>
      <div className="il-controls">
        <fieldset><legend>Einstellung „Tastenfeld“</legend>
          {PAD_LAYOUT_INFO.map((o) => <button key={o.id} type="button" className={"il-seg" + (layout === o.id ? " on" : "")} onClick={() => setPadLayout(o.id)}>{o.name}</button>)}
          <button type="button" className="il-seg" onClick={() => setSettings(true)}>Dialog öffnen</button>
          {example.spec.mode === "term" && <label className="il-seg"><input type="checkbox" checked={allSpecial} onChange={(e) => setAllSpecial(e.target.checked)} /> alle Sondertasten</label>}
        </fieldset>
      </div>
      <p className="il-mono">{raw ? displayRaw(spec, raw) : "–"}</p>
      <div className="il-prod-pad">
        {spec.mode === "term"
          ? <TermPad vars={spec.vars} fraction={spec.fraction} powers={spec.powers} roots={spec.roots} trig={spec.trig} pi={spec.pi} exp={spec.exp} ln={spec.ln} equation={spec.equation} layout={layout === "layers" ? "layers" : "block"} onKey={press} action={action} />
          : <NumberPad decimal={!!spec.decimal} signed={spec.signed} onKey={(k) => press(k)} action={action} />}
      </div>
      {settings && <PadSettingsDialog onClose={() => setSettings(false)} />}
    </section>
  );
}

export function InputLab() {
  const [variantId, setVariantId] = useState(() => Number(params.get("v") ?? 1) || 0);
  const [exId, setExId] = useState(() => Number(params.get("e") ?? 4) || 1);
  const [device, setDevice] = useState<Device>(() => pick(params.get("d"), DEVICES, (d) => d.id, DEVICES[0]));
  const [theme, setTheme] = useState<"light" | "dark">(() => (params.get("t") === "dark" ? "dark" : "light"));
  const [all, setAll] = useState(params.get("all") === "1");
  const shot = params.get("shot") === "1";
  const example = EXAMPLES.find((e) => e.id === exId) ?? EXAMPLES[0];
  const variant = VARIANTS.find((v) => v.id === variantId) ?? VARIANTS[1];
  const [raw, setRaw] = useState("");
  const [seq, setSeq] = useState<string[]>([]);
  const [flash, setFlash] = useState(false);
  const timer = useRef<number | null>(null);

  const reset = useCallback(() => { setRaw(""); setSeq([]); setFlash(false); }, []);
  useEffect(reset, [exId, reset]);

  const press = useCallback((value: string) => {
    setRaw((r) => applyKeyValue(example.spec, r, value));
    const label = allKeys(keysFor(example.spec)).find((k) => k.value === value)?.label ?? value;
    setSeq((s) => [...s.slice(-19), label]);
  }, [example]);

  const play = () => {
    reset();
    example.demo.forEach((value, i) => window.setTimeout(() => press(value), 260 * (i + 1)));
  };
  const go = () => { setFlash(true); if (timer.current) window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setFlash(false), 1600); };

  // Screenshot-Modus: nur der Rahmen in Originalgröße, Demo-Eingabe vorbelegt, Messwerte als JSON im DOM
  useEffect(() => {
    if (!shot) return;
    if (params.get("demo") === "1") example.demo.forEach((v) => press(v));
    const id = window.setTimeout(() => {
      const data = measure();
      const node = document.createElement("script");
      node.id = "il-metrics"; node.type = "application/json"; node.textContent = JSON.stringify(data);
      document.body.appendChild(node);
    }, 400);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (shot) {
    return <div className="il-shot" data-theme={theme}><Frame variant={variant} example={example} device={device} theme={theme} raw={raw} onKey={press} flash={false} onGo={go} fixedScale={1} /></div>;
  }

  const reading = readingOf(example.spec, raw);
  const tier = adaptiveTier(allKeys(keysFor(example.spec)).length);
  const fallback = variant.fallback?.(device);
  const frameProps = { example, device, theme, raw, onKey: press, flash, onGo: go };

  return (
    <main className="il-page">
      <h1>Eingabe-Labor</h1>
      <p className="il-intro">Layout-Varianten desselben Tastenfelds (gleiche Tastenlogik wie TermPad/NumberPad). Nur Entwicklungsmodus, nichts wird gespeichert. Die Tasten sind je Beispiel festgelegt und verraten keine Lösung.</p>

      <div className="il-controls">
        <fieldset><legend>Variante</legend>{VARIANTS.map((v) => <button key={v.id} type="button" className={"il-seg" + (v.id === variantId && !all ? " on" : "")} onClick={() => { setVariantId(v.id); setAll(false); }}>{v.id} {v.name}</button>)}<button type="button" className={"il-seg" + (all ? " on" : "")} onClick={() => setAll(true)}>alle nebeneinander</button></fieldset>
        <fieldset><legend>Beispiel</legend>{EXAMPLES.map((e) => <button key={e.id} type="button" className={"il-seg" + (e.id === exId ? " on" : "")} onClick={() => setExId(e.id)}>{e.id} {e.title}</button>)}</fieldset>
        <fieldset><legend>Gerät</legend>{DEVICES.map((d) => <button key={d.id} type="button" className={"il-seg" + (d.id === device.id ? " on" : "")} onClick={() => setDevice(d)}>{d.label} ({d.w}×{d.h})</button>)}</fieldset>
        <fieldset><legend>Darstellung</legend>{(["light", "dark"] as const).map((t) => <button key={t} type="button" className={"il-seg" + (t === theme ? " on" : "")} onClick={() => setTheme(t)}>{t === "light" ? "hell" : "dunkel"}</button>)}</fieldset>
      </div>

      <ProductionPads example={example} raw={raw} press={press} go={go} />

      <section className="il-live">
        <div className="il-live-row"><strong>Tippfolge</strong><span className="il-seq">{seq.length ? seq.map((s, i) => <kbd key={i}>{s}</kbd>) : <em>noch nichts getippt</em>}</span></div>
        <div className="il-live-row"><strong>Anzeige</strong><span className="il-mono">{raw ? displayRaw(example.spec, raw) : "–"}</span></div>
        <div className="il-live-row"><strong>Wird gelesen als</strong>
          <span>{reading.html ? <span className="il-math" dangerouslySetInnerHTML={{ __html: reading.html }} /> : reading.text || "–"} <em className={"il-state " + reading.status}>{reading.status}</em></span>
        </div>
        <div className="il-live-row"><button type="button" className="button secondary small" onClick={play}>Beispiel eintippen</button><button type="button" className="button ghost small" onClick={reset}>Zurücksetzen</button></div>
      </section>

      {all ? (
        <div className={"il-all" + (device.kind === "phone" ? " phone" : "")}>
          {VARIANTS.map((v) => (
            <figure key={v.id}><figcaption>{v.id} {v.name}</figcaption><Frame variant={v} {...frameProps} /></figure>
          ))}
        </div>
      ) : (
        <div className="il-single">
          <div className="il-stagebox" style={{ maxWidth: device.w }}><Frame variant={variant} {...frameProps} /></div>
          <aside className="il-info">
            <h2>{variant.id} {variant.name}</h2>
            <p>{variant.short}</p>
            {fallback && <p className="il-note">{fallback}</p>}
            <h3>Vorteile</h3><ul>{variant.pros.map((t) => <li key={t}>{t}</li>)}</ul>
            <h3>Nachteile</h3><ul>{variant.cons.map((t) => <li key={t}>{t}</li>)}</ul>
            <h3>Übernahme-Aufwand</h3><p>{variant.effort}</p>
            {variant.id === 6 && <p className="il-note">Dichte bei diesem Beispiel: {tier.id} ({allKeys(keysFor(example.spec)).length} Tasten, Faktor {tier.scale})</p>}
          </aside>
        </div>
      )}
      <p><a href="#/dev">Zur Entwickler-Vorschau</a></p>
    </main>
  );
}
