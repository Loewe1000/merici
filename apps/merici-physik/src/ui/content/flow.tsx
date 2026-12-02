// Energieflussdiagramm (t: "flow", Logik in src/content/flow.ts): Kästchen mit fettem Namen, Pfeile mit der Energieart darüber,
// gestrichelte Pfeile „an die Umgebung“ unter dem nächsten Hauptpfeil, die nach unten abknicken. Lücken (Pfeil, Kästchen, Umgebung,
// Fehlersuche) sind gewöhnliche Lücken; gewählt wird im Wortspeicher unter dem Diagramm (Chips mit Symbol und Farbe, Karten mit Bild):
// Chip auf die Lücke ziehen (Pointer Events, Maus und Finger) oder antippen (erst Lücke, dann Chip, oder erst Chip, dann Lücke).
// Die Lücke im Diagramm zeigt nur die Wahl. Energiepakete wandern per CSS-Animation (flow.css).
// Breite Diagramme werden bis 78 % verkleinert, darüber hinaus scrollt das Diagramm in seinem eigenen Kasten.
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { EnergyForm, FlowArrow, FlowBox, FlowContent, FlowEnvGap, SelectGap } from "../../content";
import { ENERGIEN, NO_ENERGY, energyName, energyOfName, isEnergyForm } from "../../content/physik/energie";
import { FLOW_PLAIN, flowArrowsAt, flowElements, flowGaps, flowText, flowWrongGap, isFlowBox, type FlowTextFormat } from "../../content/flow";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import { GapContext } from "@schule/luecken/src/ui/content/gapContext";
import { ScrollX } from "@schule/luecken/src/ui/content/ScrollX";
import { deviceIdOfName, devicePicture, trennen } from "./geraete";
import { chipTarget } from "./dragDrop";
import { tippItem, tippTarget, type TippOps, type TippResult } from "./tippRegel";
import "./flow.css";

type SelectInput = { kind: "select"; index: number | null };
type ChoiceInput = { kind: "choice"; indices: number[] };

// ---------------------------------------------------------------------------
// Kleinteile

export function EnergyIcon({ form }: { form: EnergyForm }) {
  return <svg className="fl-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: ENERGIEN[form].icon }} />;
}

/** Energieart als Beschriftung: Symbol in der Farbe der Art, Name in Tintenfarbe (lesbar in hell und dunkel) */
export function EnergyText({ name }: { name: string }) {
  const form = energyOfName(name);
  return form ? <span className={"fl-en en-" + form}><EnergyIcon form={form} /><span>{softBreak(name)}</span></span> : <span>{name}</span>;
}

/** Zusammensetzungen auf „-energie“ dürfen nur an der Fuge umbrechen („Bewegungs-“ / „energie“ mit Trennstrich), nie mitten im Wort */
const softBreak = (name: string): string => name.replace(/^(\p{L}{3,}?)(energie)$/u, "$1\u00AD$2");

export function Picture({ id }: { id: string | undefined }) {
  const picture = devicePicture(id);
  if (!picture) return null;
  return (
    <span className={"fl-pic" + (picture.src ? " raster" : "")} aria-hidden="true">
      {picture.src
        ? <img src={picture.src} alt="" draggable={false} />
        : <svg viewBox={picture.viewBox} focusable="false" dangerouslySetInnerHTML={{ __html: picture.markup }} />}
    </span>
  );
}

/** Bild eines Kästchens: ausdrücklich angegeben, sonst aus dem Namen; "" = keins */
const pictureOf = (box: FlowBox | null, name: string | null): string | undefined => {
  if (box?.picture !== undefined) return box.picture || undefined;
  return name ? deviceIdOfName(name) : undefined;
};

// ---------------------------------------------------------------------------
// Sichtbarer Bereich: nie unter der Kopfleiste oder der Leiste mit „Prüfen“

/** der Container, der senkrecht scrollt (auf dem Handy `main.player-main`, sonst das Fenster) */
function verticalScroller(el: HTMLElement): HTMLElement | Window {
  for (let up = el.parentElement; up; up = up.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(up).overflowY) && up.scrollHeight > up.clientHeight + 2) return up;
  }
  return window;
}

/** Sichtbarer Bereich für `target` (px im Fenster): der scrollende Container selbst (Kopfleiste und Prüfen-Leiste liegen außerhalb von ihm).
    Scrollt das Fenster, zählen die angehefteten (fixed oder sticky) Leisten ganz oben und ganz unten, nie ein Rahmen, der das Fenster füllt */
function freeArea(target: HTMLElement): { top: number; bottom: number } {
  const scroller = verticalScroller(target);
  if (scroller !== window) {
    const box = (scroller as HTMLElement).getBoundingClientRect();
    return { top: Math.max(0, box.top), bottom: Math.min(window.innerHeight, box.bottom) };
  }
  let top = 0, bottom = window.innerHeight;
  const middle = window.innerWidth / 2;
  const bars = (y: number) => document.elementsFromPoint(middle, y).filter((el) => {
    const position = getComputedStyle(el).position;
    return (position === "fixed" || position === "sticky") && el.getBoundingClientRect().height < window.innerHeight * 0.4;
  });
  for (const el of bars(2)) top = Math.max(top, el.getBoundingClientRect().bottom);
  for (const el of bars(window.innerHeight - 2)) bottom = Math.min(bottom, el.getBoundingClientRect().top);
  return { top, bottom };
}

/** Liegt `target` ganz im freien Bereich (mit etwas Luft)? */
function isClear(target: HTMLElement): boolean {
  const free = freeArea(target), box = target.getBoundingClientRect();
  return box.top >= free.top + 8 && box.bottom <= free.bottom - 8;
}

/** `target` senkrecht so ins Bild holen, dass es mit Abstand unter der Kopfleiste liegt (das Diagramm darüber bleibt zu sehen, der Wortspeicher darunter so weit wie möglich) */
function revealVertically(target: HTMLElement, smooth: boolean) {
  if (isClear(target)) return;
  const free = freeArea(target), box = target.getBoundingClientRect();
  const reduced = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  verticalScroller(target).scrollBy({ top: box.top - (free.top + 64), behavior: smooth && !reduced ? "smooth" : "auto" });
}

// ---------------------------------------------------------------------------
// Wortspeicher und Ziehen: gemeinsamer Zustand der Lücken im Diagramm

type FlowSlotGap = SelectGap | FlowEnvGap;
const isEnvGap = (gap: object): gap is FlowEnvGap => (gap as { t?: unknown }).t === "choice";

interface Dnd {
  /** Lücke (Nummer in den Lücken des Diagramms), die das Kind angetippt hat und die auf ein Wort wartet */
  open: number | null;
  /** angetipptes Wort im Speicher, das auf eine Lücke wartet */
  held: string | null;
  /** Wort, das gerade gezogen wird */
  dragName: string | null;
  /** Lücke unter dem Finger */
  over: object | null;
  /** Lücke, in die das Wort eben nicht passte (schüttelt kurz) */
  nope: number | null;
  accepts: (gap: object, name: string) => boolean;
  /** Lücke angetippt (gap) oder Wort im Speicher angetippt (Text); point = Stelle des Tipps (überlappende Flächen: die passende Lücke darunter) */
  press: (target: FlowSlotGap | string, point?: { x: number; y: number }) => void;
  /** Zug beginnen: aus dem Speicher (source null) oder aus einer gefüllten Lücke heraus */
  down: (event: ReactPointerEvent<HTMLElement>, name: string, source: FlowSlotGap | null) => void;
  /** Ein einzelnes Wort aus einer Umgebungs-Lücke nehmen (Tipp auf das Wort); die Lücke bleibt markiert, damit das nächste Wort dort landet */
  removeWord: (gap: FlowEnvGap, name: string) => void;
  /** Umgebungs-Lücke ganz leeren (nur per Tastatur: dort gibt es keinen Tipp auf ein einzelnes Wort) */
  clearAll: (gap: FlowEnvGap) => void;
  /** Klick, der nur das Ende eines Zugs (oder ein schon behandelter Tipp während des Scrollens) war, wird verschluckt */
  consumed: () => boolean;
}
const FlowDnd = createContext<Dnd | null>(null);

/** Klassen einer Lücke: bereit zum Ablegen (ein Wort ist gezogen oder angetippt), Ziel unter dem Finger, wartet auf ein Wort */
function dropClass(dnd: Dnd | null, gap: object, gapIndex: number): string {
  if (!dnd) return "";
  const name = dnd.dragName ?? dnd.held;
  return (name && dnd.accepts(gap, name) ? " can-drop" : "") + (dnd.over === gap ? " drop-over" : "") + (dnd.open === gapIndex && gapIndex >= 0 ? " is-open" : "") + (dnd.nope === gapIndex && gapIndex >= 0 ? " is-nope" : "");
}

// ---------------------------------------------------------------------------
// Auswahl der Glieder (Fehlersuche)

interface Picking {
  on: boolean;
  /** Kennungen, die das Kind angetippt hat */
  chosen: Set<string>;
  /** im Lösungsmodus: die falschen Glieder */
  answer: Set<string> | null;
  /** die falschen Glieder (immer bekannt, nur zum Einfärben nach dem Prüfen: richtig angetippt = grün, zu Unrecht angetippt = ✗) */
  truth: Set<string>;
  /** die letzte Prüfung war nicht richtig */
  checked: boolean;
  reveal: boolean;
  toggle: (id: string) => void;
}

/** Antipp-Fläche über einem Glied (nur in der Fehlersuche) */
function Pick({ id, picking, label, className = "" }: { id: string; picking: Picking | null; label: string; className?: string }) {
  if (!picking?.on) return null;
  const selected = picking.chosen.has(id);
  const wrong = picking.truth.has(id);
  const evaluated = picking.checked || picking.reveal;
  // richtig angetippte falsche Glieder: immer grün und „gefunden“ (nach dem Prüfen wie in der Lösung), zu Unrecht angetippte gestrichelt mit ✗,
  // übersehene falsche Glieder (nur in der Lösung) rot
  const found = selected && wrong && evaluated;
  const miss = selected && !wrong && evaluated;
  const missed = picking.reveal && !!picking.answer?.has(id) && !selected;
  const cls = ["fl-pick", className, selected && !evaluated ? "selected" : "", found ? "is-found" : "", miss ? "is-miss" : "", missed ? "is-wrong" : ""].filter(Boolean).join(" ");
  return <button type="button" className={cls} aria-pressed={selected} aria-label={found ? `${label}, gefunden: das stimmt nicht` : miss ? `${label}, zu Unrecht angetippt` : label} onClick={() => picking.toggle(id)} />;
}

// ---------------------------------------------------------------------------
// Pakete (Animation)

/** Pakete auf einem Hauptpfeil: Farbe der Energieart, mehrere nacheinander */
function Packets({ form, on }: { form: EnergyForm | null; on: boolean }) {
  if (!on) return null;
  return <span className={"fl-packets" + (form ? " en-" + form : " en-none")} aria-hidden="true">{[0, 1, 2].map((k) => <i key={k} style={{ "--k": k } as CSSProperties} />)}</span>;
}

// ---------------------------------------------------------------------------
// Pfeile

/** Pfeil mit fester Energieart oder Lücke; fan = Platz im Ausgangsfächer */
function ArrowCell({ arrow, id, label, on, picking, gapIndex, fan }: { arrow: FlowArrow; id: string; label: string; on: boolean; picking: Picking | null; gapIndex: number; fan?: boolean }) {
  const fixed = typeof arrow === "string";
  const name = fixed ? (isEnergyForm(arrow) ? energyName(arrow) : String(arrow)) : null;
  // Fehlersuche: die Antipp-Fläche (und damit der rote/grüne Kasten) reicht genau über die echte Höhe der Beschriftung (ein- oder zweizeilig)
  const box = useRef<HTMLDivElement>(null);
  const [labelH, setLabelH] = useState<number | null>(null);
  const picks = !!picking?.on && !fan;
  useLayoutEffect(() => {
    const text = box.current?.querySelector<HTMLElement>(".fl-label > .fl-en, .fl-label > span");
    if (!picks || !text) return;
    const measure = () => setLabelH((now) => (now !== null && Math.abs(now - text.offsetHeight) < 0.5 ? now : text.offsetHeight));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(text);
    return () => observer.disconnect();
  }, [picks, name]);
  return (
    <div ref={box} className={"fl-arrow" + (fan ? " fan" : "")} style={picks && labelH !== null ? ({ "--lbl-h": labelH + "px" } as CSSProperties) : undefined}>
      {fixed ? <span className="fl-label"><EnergyText name={name!} /></span> : <ArrowSlot gap={arrow} label={label} gapIndex={gapIndex} on={on} />}
      <span className="fl-shaft" aria-hidden="true" />
      {fixed && <Packets form={energyOfName(name!)} on={on} />}
      <Pick id={id} picking={picking} label={fixed ? `${label}: ${name}` : label} className="arrow" />
    </div>
  );
}

/** Lücke über dem Pfeil: zeigt die Wahl (Chip) oder „?“ */
function ArrowSlot({ gap, label, gapIndex, on }: { gap: SelectGap; label: string; gapIndex: number; on: boolean }) {
  const dnd = useContext(FlowDnd);
  const view = useGap(gap, { kind: "select", index: null } as SelectInput);
  const shown = view.mode === "solution" ? gap.answer : view.input.index;
  const own = view.mode === "solution" && !view.ownCorrect ? view.input.index : null;
  const name = shown !== null ? gap.options[shown] : null;
  const form = name ? energyOfName(name) : null;
  const inner = (
    <>
      <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} />
      {name ? <EnergyText name={name} /> : <span className="fl-q">?</span>}
      {own !== null && <s className="gap-own fl-own">{gap.options[own]}</s>}
    </>
  );
  const cls = "fl-slot gap-select" + markClass(view) + (name ? " filled" : "") + dropClass(dnd, gap, gapIndex);
  return (
    <>
      <span className="fl-label has-slot">
        {view.editable
          ? <button type="button" className={cls} data-gap={view.index} data-fl-drop={gapIndex} aria-label={name ? `${label}: ${name}, antippen zum Entfernen` : `${label}: leer, antippen oder Wort hierher ziehen`}
              onPointerDown={name && dnd ? (event) => dnd.down(event, name, gap) : undefined} onClick={(event) => { if (!dnd?.consumed()) dnd?.press(gap, { x: event.clientX, y: event.clientY }); }}>{inner}</button>
          : <span className={cls} data-gap={view.index >= 0 && !view.frozen ? view.index : undefined}>{inner}</span>}
      </span>
      {/* Pakete in der Farbe der gewählten Art (nie der richtigen, solange das Kind noch nicht fertig ist) */}
      <Packets form={form} on={on && name !== null} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Kästchen

function BoxName({ gap, label, gapIndex }: { gap: SelectGap; label: string; gapIndex: number }) {
  const dnd = useContext(FlowDnd);
  const view = useGap(gap, { kind: "select", index: null } as SelectInput);
  const shown = view.mode === "solution" ? gap.answer : view.input.index;
  const own = view.mode === "solution" && !view.ownCorrect ? view.input.index : null;
  const name = shown !== null ? gap.options[shown] : null;
  const inner = (
    <>
      <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} />
      {name && <Picture id={deviceIdOfName(name)} />}
      <b className="fl-name">{name ? trennen(name) : <span className="fl-q">?</span>}</b>
      {own !== null && <s className="gap-own fl-own">{gap.options[own]}</s>}
    </>
  );
  const cls = "fl-slot box gap-select" + markClass(view) + (name ? " filled" : "") + dropClass(dnd, gap, gapIndex);
  return view.editable
    ? <button type="button" className={cls} data-gap={view.index} data-fl-drop={gapIndex} aria-label={name ? `${label}: ${name}, antippen zum Entfernen` : `${label}: leer, antippen oder Gerät hierher ziehen`}
        onPointerDown={name && dnd ? (event) => dnd.down(event, name, gap) : undefined} onClick={(event) => { if (!dnd?.consumed()) dnd?.press(gap, { x: event.clientX, y: event.clientY }); }}>{inner}</button>
    : <span className={cls} data-gap={view.index >= 0 && !view.frozen ? view.index : undefined}>{inner}</span>;
}

interface EnvItem { name: string; id?: string; /** Wort in einer Umgebungs-Lücke: lässt sich einzeln antippen und herausnehmen */ removable?: boolean }

/** geschätzte Länge (em) des waagerechten Stücks: reicht über die Beschriftung; tiefere Pfeile knicken früher, damit nichts kreuzt */
function envLengths(items: EnvItem[], measured: number[] | null): number[] {
  const est = items.map((item, k) => (measured && measured.length === items.length ? measured[k] : 0.43 * item.name.length + 1));
  const out: number[] = [];
  for (let k = items.length - 1; k >= 0; k--) out[k] = Math.max(est[k], k === items.length - 1 ? 0 : out[k + 1] + 1);
  return out;
}

/** Gestrichelte Pfeile an die Umgebung: Stamm unter dem Kästchen, je Pfeil ein waagerechtes Stück mit Beschriftung darunter, dann der Knick nach unten */
function EnvArrows({ items, on, picking, boxLabel, children }: { items: EnvItem[]; on: boolean; picking: Picking | null; boxLabel: string; children?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  // gemessene Breite der Beschriftungen (em des Diagramms): das waagerechte Stück reicht immer über das ganze Etikett, nichts kreuzt
  const [measured, setMeasured] = useState<number[] | null>(null);
  const key = items.map((item) => item.name).join("|");
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const diagram = el.closest<HTMLElement>(".fl-diagram");
    const px = diagram ? parseFloat(getComputedStyle(diagram).fontSize) : 0;
    const labels = [...el.querySelectorAll<HTMLElement>(".fl-env-label")];
    if (!px || labels.length !== items.length) return;
    const measure = () => {
      const size = diagram ? parseFloat(getComputedStyle(diagram).fontSize) : px;
      const next = labels.map((label) => Math.ceil(((label.offsetWidth / size) + 1.1) * 10) / 10);
      setMeasured((now) => (now && now.length === next.length && now.every((v, i) => Math.abs(v - next[i]) < 0.05) ? now : next));
    };
    measure();
    // Beschriftungen haben eine Mindestschrift in px: wird das Diagramm kleiner, wächst ihre Breite in em, das Stück muss mitwachsen
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    for (const label of labels) observer.observe(label);
    return () => observer.disconnect();
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const lengths = envLengths(items, measured);
  const n = items.length;
  return (
    <div className="fl-env" ref={box} style={{ "--n": n } as CSSProperties}>
      {n > 1 && <span className="fl-trunk" style={{ "--k": n - 1 } as CSSProperties} aria-hidden="true" />}
      {n === 1 && <span className="fl-trunk" style={{ "--k": 0 } as CSSProperties} aria-hidden="true" />}
      {items.map((item, k) => {
        const form = energyOfName(item.name);
        return (
          <div key={k} className={"fl-branch" + (form ? " en-" + form : "")} style={{ "--k": k, "--n": n, "--len": lengths[k] + "em" } as CSSProperties}>
            <span className="fl-env-label" data-env-word={item.removable ? item.name : undefined}>{anzeige(item.name)}{item.removable && item.name !== NO_ENERGY && <span className="fl-env-x" aria-hidden="true">×</span>}</span>
            {on && form && <span className="fl-env-pk" aria-hidden="true"><i className="a" /><i className="b" /></span>}
            {item.id !== undefined && <Pick id={item.id} picking={picking} label={`Pfeil an die Umgebung bei ${boxLabel}: ${item.name}`} className="env" />}
          </div>
        );
      })}
      {children}
    </div>
  );
}

/** Anzeige eines Wortes: der gespeicherte Wert „keine“ erscheint als „keine Energie“ (Wert und Prüfung bleiben) */
function anzeige(name: string): string {
  return name === NO_ENERGY ? "keine Energie" : name;
}

/** Umgebung als Lücke: zeigt die gewählten Energiearten (oder „?“); Antippen öffnet die Auswahl */
function EnvSlot({ gap, label, gapIndex }: { gap: FlowEnvGap; label: string; gapIndex: number }) {
  const dnd = useContext(FlowDnd);
  const view = useGap(gap, { kind: "choice", indices: [] } as ChoiceInput);
  const indices = view.mode === "solution" ? gap.answer : view.input.indices;
  const names = indices.map((i) => gap.options[i]).filter((name): name is string => !!name && name !== NO_ENERGY);
  const none = indices.some((i) => gap.options[i] === NO_ENERGY);
  const items: EnvItem[] = names.length ? names.map((name) => ({ name, removable: true })) : [{ name: none ? NO_ENERGY : "?", removable: none }];
  const cls = "fl-env-slot gap-select" + markClass(view) + (indices.length ? " filled" : "") + dropClass(dnd, gap, gapIndex);
  const inner = (
    <>
      <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} />
      {/* Runde 7: ein gestrichelter Pfeil vom Kästchen nach unten zum Kasten; die Wörter stehen als Zeilen IM Kasten, keine Linie läuft durch ein Wort */}
      <span className="fl-envbox-stem" aria-hidden="true" />
      <span className="fl-envbox-list">
        {items.map((item, k) => {
          const form = energyOfName(item.name);
          return (
            <span key={k} className={"fl-envbox-word" + (form ? " en-" + form : "")} data-env-word={item.removable ? item.name : undefined}>
              {form && <EnergyIcon form={form} />}
              <span className="fl-envbox-name">{anzeige(item.name)}</span>
              {item.removable && item.name !== NO_ENERGY && <span className="fl-env-x" aria-hidden="true">×</span>}
            </span>
          );
        })}
      </span>
      {view.editable && gap.options.filter((option) => option !== NO_ENERGY).length > 1 && names.length > 0 && !none && <span className="fl-env-plus" aria-hidden="true">+</span>}
    </>
  );
  const style = { "--n": items.length } as CSSProperties;
  return view.editable
    ? <button type="button" className={cls} style={style} data-gap={view.index} data-fl-drop={gapIndex} aria-label={`${label}: Energie an die Umgebung${names.length ? ": " + names.join(", ") : ""}. Antippen markiert die Lücke, dann Wörter antippen oder hierher ziehen. Ein Wort in der Lücke antippen nimmt es heraus. Mit der Tastatur leert Enter sie.`} onClick={(event) => {
        if (!dnd || dnd.consumed()) return;
        // Tipp auf ein einzelnes Wort in der Lücke nimmt nur dieses heraus (ohne gewähltes Wort); die Lücke leert sich nie auf einen Schlag.
        // Tastatur (Klick ohne Zeiger): die ganze Lücke leeren, einzelne Wörter sind dort nicht erreichbar.
        const word = dnd.held ? null : (event.target as HTMLElement).closest<HTMLElement>("[data-env-word]")?.dataset.envWord ?? null;
        if (word) dnd.removeWord(gap, word);
        else if (event.detail === 0 && !dnd.held && names.length > 0) dnd.clearAll(gap);
        else dnd.press(gap, { x: event.clientX, y: event.clientY });
      }}>{inner}</button>
    : <span className={cls} style={style} data-gap={view.index >= 0 && !view.frozen ? view.index : undefined}>{inner}</span>;
}

function BoxCell({ box, pos, boxNo, on, picking, gapIndexOf }: { box: FlowBox; pos: number; boxNo: number; on: boolean; picking: Picking | null; gapIndexOf: (gap: object) => number }) {
  const label = `Kasten ${boxNo}`;
  const fixedName = typeof box.name === "string" ? box.name : null;
  const env = box.env;
  return (
    <div className="fl-boxwrap">
      <div className={"fl-box" + (box.storage ? " storage" : "")}>
        {fixedName !== null
          ? <>
              <Picture id={pictureOf(box, fixedName)} />
              <b className="fl-name">{trennen(fixedName)}</b>
            </>
          : <BoxName gap={box.name as SelectGap} label={label} gapIndex={gapIndexOf(box.name as object)} />}
        {box.sub && <span className="fl-sub">{box.sub}</span>}
        <Pick id={String(pos)} picking={picking} label={`${label}: ${fixedName ?? "?"}`} className="box" />
      </div>
      {Array.isArray(env) && env.length > 0 && <EnvArrows items={env.map((form, k) => ({ name: energyName(form), id: `${pos}.${k}` }))} on={on} picking={picking} boxLabel={label} />}
      {env && !Array.isArray(env) && <EnvSlot gap={env} label={label} gapIndex={gapIndexOf(env)} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Auswahlleiste

function moveFocus(event: KeyboardEvent<HTMLElement>) {
  const keys: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
  const step = keys[event.key];
  if (!step) return;
  const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not([disabled])")];
  const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
  if (at < 0) return;
  event.preventDefault();
  buttons[(at + step + buttons.length) % buttons.length]?.focus();
}

/** Wortspeicher unter dem Diagramm: jedes Wort einmal (auch wenn mehrere Lücken es brauchen), zum Ziehen oder Antippen */
function WordStore({ energy, devices, dnd, used, multi }: { energy: string[]; devices: string[]; dnd: Dnd; used: Set<string>; multi?: boolean }) {
  const chip = (name: string, device: boolean) => {
    const form = device ? null : energyOfName(name);
    const held = dnd.held === name;
    const moving = dnd.dragName === name;
    return (
      <button key={(device ? "d:" : "e:") + name} type="button" aria-pressed={held} aria-label={anzeige(name)}
        className={"fl-opt " + (device ? "box" : "arrow") + (form ? " en-" + form : device ? "" : " none") + (held ? " selected" : "") + (moving ? " is-dragged" : "") + (device && used.has(name) ? " is-used" : "")}
        onPointerDown={(event) => dnd.down(event, name, null)} onClick={() => { if (!dnd.consumed()) dnd.press(name); }}>
        {device && <Picture id={deviceIdOfName(name)} />}
        {form && <EnergyIcon form={form} />}
        <span>{device ? trennen(name) : anzeige(name)}</span>
      </button>
    );
  };
  return (
    <div className="fl-tray fl-store" role="group" aria-label="Wortspeicher" onKeyDown={moveFocus}>
      <span className="fl-tray-title">Wortspeicher <small aria-live="polite">{dnd.held ? `„${dnd.held}“ ist ausgewählt. Tippe jetzt die Lücke an.` : dnd.open !== null ? "Die Lücke ist markiert. Tippe jetzt ein Wort an." : `Ziehe ein Wort auf die Lücke oder tippe es an und dann die Lücke.${multi ? " Am gestrichelten Pfeil kannst du mehrere Wörter ablegen." : ""}`}</small></span>
      {energy.length > 0 && devices.length > 0 && <span className="fl-group">Energiearten</span>}
      {energy.length > 0 && <div className="fl-opts">{[...energy.filter((name) => name !== NO_ENERGY), ...energy.filter((name) => name === NO_ENERGY)].map((name) => chip(name, false))}</div>}
      {energy.length > 0 && devices.length > 0 && <span className="fl-group">Geräte</span>}
      {devices.length > 0 && <div className="fl-opts">{devices.map((name) => chip(name, true))}</div>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Diagramm

/** Verkleinerung bis 60 % (Etiketten und Namen behalten mindestens 12 px und brechen dafür zweizeilig um, die Pfeile werden dann kürzer), wenn das Diagramm breiter ist als der Platz; darüber hinaus scrollt es.
    Kurze Ketten (höchstens ein Wandler, also ein bis zwei Kästchen) dürfen bis 64 % schrumpfen: sie sollen ohne Wischen passen */
const MIN_SCALE = 0.56;
const MIN_SCALE_SHORT = 0.56;
/** Ketten mit vier und mehr Kästchen (z. B. mit Akku) dürfen bis 46 % schrumpfen: Schrift und Etiketten behalten ihre Mindestgröße, die letzte Lücke soll ohne Wischen erreichbar sein */
const MIN_SCALE_LONG = 0.46;

/** alle Optionen der Kästchen-Lücken (Geräte) */
const deviceWordsOf = (boxGaps: Set<object>): Set<string> => new Set([...boxGaps].flatMap((gap) => (gap as SelectGap).options));

/** Diagramm so scrollen, dass `target` ganz sichtbar ist; der linke Rand liegt dabei an einer Gliedgrenze (kein Pfeil, kein Kästchen angeschnitten) */
function showInDiagram(diagram: HTMLElement, target: HTMLElement, smooth: boolean, snap = false) {
  const scroller = diagram.closest<HTMLElement>(".ct-scroll");
  if (!scroller || scroller.scrollWidth <= scroller.clientWidth + 2) return;
  const view = scroller.getBoundingClientRect(), box = target.getBoundingClientRect();
  if (!snap && box.left >= view.left + 6 && box.right <= view.right - 6) return;
  const base = scroller.scrollLeft - view.left;
  let left = Math.max(0, box.left + base - 12);
  for (const cell of Array.from(diagram.children) as HTMLElement[]) {
    const edge = cell.getBoundingClientRect().left + base - 2;
    if (edge > box.left + base) break;
    if (box.right + base - edge <= view.width - 12) { left = edge < 14 ? 0 : edge; break; }
  }
  scroller.scrollTo({ left, behavior: smooth && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto" });
}

/**
 * Platz, der dem Diagramm wirklich zur Verfügung steht. Die Breite des eigenen Elements reicht nicht: Steht es in einer Spalte oder
 * Tabellenzelle ohne feste Breite, richtet sie sich nach dem (skalierten) Inhalt, wird mit jeder Verkleinerung schmaler und gibt
 * einen Platz an, der gar nicht begrenzt (Kreislauf bis zum Abbruch) oder zu groß ist (Diagramm wird nie verkleinert). Deshalb zusätzlich
 * der Innenraum des nächsten Elternelements, das scrollt oder abschneidet (z. B. das Feld der Prüfansicht): unabhängig vom Inhalt.
 */
function availableWidth(outer: HTMLElement): number {
  let room = outer.clientWidth;
  for (let up = outer.parentElement; up && up !== document.documentElement; up = up.parentElement) {
    const style = getComputedStyle(up);
    if (style.overflowX === "visible") continue;
    const inner = up.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
    if (inner > 0) room = Math.min(room, inner);
    break;
  }
  return room;
}

export function FlowView({ node }: { node: FlowContent }) {
  const gaps = flowGaps(node);
  const ctx = useContext(GapContext);
  const wrong = flowWrongGap(node);
  const gapIndexOf = (gap: object) => gaps.indexOf(gap as never);

  // gesperrt/gelöst? Dann laufen die Pakete (animate "solved"), sobald alle Lücken des Diagramms richtig sind
  const solved = !ctx || gaps.every((gap) => {
    const index = ctx.indexOf(gap);
    if (index < 0) return true;
    if (ctx.review) return ctx.review[index] === "ok";
    return ctx.mode === "done" || ctx.mode === "solution" || ctx.marks[index] === "ok";
  });
  const mode = node.animate ?? "solved";
  // Fehlersuche: das Diagramm bleibt falsch, also laufen die Pakete nur bei animate: "always"
  const on = mode === "always" || (mode === "solved" && solved && !wrong);

  // Wortspeicher und Ziehen
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;
  const storeOn = !!ctx && ctx.mode === "edit" && !ctx.review && !ctx.frozen && gaps.some((gap) => gap !== wrong && ctx.indexOf(gap) >= 0);
  const [open, setOpen] = useState<number | null>(null);
  const [held, setHeld] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ name: string; source: FlowSlotGap | null; over: object | null } | null>(null);
  const ghostPos = useRef({ x: 0, y: 0 });
  const ghost = useRef<HTMLDivElement>(null);
  const justDragged = useRef(false);
  /** Tipp, den `onPointerUp` schon als Tipp auf eine Lücke behandelt hat (der folgende Klick wird verschluckt) */
  const tapHandled = useRef(false);
  /** Zeitpunkt des letzten Scrollens (Fenster oder Diagramm): solange es scrollt, liegt eine Lücke beim Loslassen oft nicht mehr unter dem Finger */
  const lastScroll = useRef(0);
  const downAt = useRef<{ id: number; x: number; y: number; gap: number } | null>(null);
  // Wort passt nicht in die getippte Lücke (nicht in ihren Optionen oder falsche Art): Lücke schüttelt, kurze Meldung, nie ein stiller Fehlschlag
  const [nope, setNope] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  /** Sprechblase an der Lücke, in die das Wort nicht passte (Stelle im Fenster; unter der Lücke, wenn darüber die Kopfleiste liegt) */
  const [bubble, setBubble] = useState<{ x: number; y: number; below: boolean } | null>(null);
  const nopeTimer = useRef(0);
  const selfActive = useRef(false);
  useEffect(() => () => window.clearTimeout(nopeTimer.current), []);
  const reject = (gapIndex: number) => {
    window.clearTimeout(nopeTimer.current);
    setNope(null);
    window.requestAnimationFrame(() => setNope(gapIndex));
    setNotice("Das passt hier nicht.");
    const slot = inner.current?.querySelector<HTMLElement>(`[data-fl-drop="${gapIndex}"]`);
    if (slot) {
      const box = slot.getBoundingClientRect();
      const x = Math.min(Math.max(box.left + box.width / 2, 84), window.innerWidth - 84);
      const below = box.top < freeArea(slot).top + 44;
      setBubble({ x, y: below ? box.bottom : box.top, below });
    }
    nopeTimer.current = window.setTimeout(() => { setNope(null); setNotice(null); setBubble(null); }, 2600);
  };
  const accepts = (gap: object, name: string) => gap !== wrong && !!ctx && ctx.indexOf(gap) >= 0 && (gap as FlowSlotGap).options.includes(name);

  /** Das Kind hat selbst getippt: die Lücke nicht noch einmal „in Sicht holen“ (das Diagramm springt sonst) */
  const selfActivate = () => { selfActive.current = true; window.setTimeout(() => { selfActive.current = false; }, 300); };

  /** Wort in eine Lücke legen: Auswahl-Lücke ersetzt, Umgebung nimmt dazu (toggle: schon drin → wieder heraus); „keine“ schließt die anderen aus */
  const place = (gap: FlowSlotGap, name: string, how: "set" | "toggle" | "add") => {
    const now = ctxRef.current;
    if (!now || now.mode !== "edit") return;
    const index = now.indexOf(gap);
    const option = gap.options.indexOf(name);
    if (index < 0 || option < 0) return;
    selfActivate();
    now.activate(index);
    if (isEnvGap(gap)) {
      const input = now.inputs[index];
      const have = input?.kind === "choice" ? input.indices : [];
      const none = gap.options.indexOf(NO_ENERGY);
      let next: number[];
      if (option === none) next = how === "toggle" && have.includes(option) ? [] : [option];
      else {
        // gleiche Energieart nie doppelt in derselben Lücke (auch wenn sie unter zwei Nummern in den Optionen steht)
        const base = have.filter((i) => i !== none);
        const same = base.filter((i) => gap.options[i] === name);
        next = same.length ? (how === "toggle" ? base.filter((i) => gap.options[i] !== name) : base) : [...base, option];
      }
      now.set(index, { kind: "choice", indices: next });
    } else now.set(index, { kind: "select", index: option });
  };
  const clearGap = (gap: FlowSlotGap) => {
    const now = ctxRef.current;
    if (!now || now.mode !== "edit") return;
    const index = now.indexOf(gap);
    if (index < 0) return;
    selfActivate();
    now.activate(index);
    now.set(index, isEnvGap(gap) ? { kind: "choice", indices: [] } : { kind: "select", index: null });
  };
  const removeWord = (gap: FlowEnvGap, name: string) => {
    const now = ctxRef.current;
    if (!now || now.mode !== "edit") return;
    const index = now.indexOf(gap);
    if (index < 0) return;
    const input = now.inputs[index];
    const have = input?.kind === "choice" ? input.indices : [];
    selfActivate();
    now.activate(index);
    now.set(index, { kind: "choice", indices: have.filter((i) => gap.options[i] !== name) });
    // die Lücke bleibt markiert: das nächste Wort aus dem Speicher landet hier
    setHeld(null);
    setOpen(index);
  };
  const filled = (gap: FlowSlotGap) => {
    const input = ctx?.inputs[ctx.indexOf(gap)];
    return input?.kind === "select" ? input.index !== null : input?.kind === "choice" ? input.indices.length > 0 : false;
  };

  /** Lücke angetippt (Objekt) oder Wort im Speicher angetippt (Text). Die Regel steht in tippRegel.ts: Wort wählt nur aus, markierte Lücke nimmt es */
  const tippOps: TippOps<string> = {
    fits: (target, name) => { const gap = gaps[target]; return !!gap && accepts(gap, name); },
    multi: (target) => { const gap = gaps[target]; return !!gap && isEnvGap(gap); },
  };
  /** Wort gewählt: die passenden Lücken (zuerst die leeren) sanft ins Bild holen, wenn sie nicht zu sehen sind (Handy: Diagramm und Wortspeicher passen nicht zugleich) */
  const bringIntoView = (name: string) => {
    const el = inner.current;
    if (!el) return;
    const fitting = gaps.map((gap, i) => ({ gap, i })).filter(({ gap }) => accepts(gap, name));
    const empty = fitting.filter(({ gap }) => !filled(gap as FlowSlotGap));
    const first = (empty.length ? empty : fitting)[0];
    const target = first ? el.querySelector<HTMLElement>(`[data-fl-drop="${first.i}"]`) : null;
    if (!target) return;
    const smooth = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const box = target.getBoundingClientRect();
    const scroller = el.closest<HTMLElement>(".ct-scroll");
    // seitlich im Diagramm: die Lücke ganz in Sicht (auch wenn sie nur angeschnitten ist)
    if (scroller) {
      const view = scroller.getBoundingClientRect();
      if (box.left < view.left + 4 || box.right > view.right - 4) showInDiagram(el, target, smooth);
    }
    // senkrecht: mit Abstand unter der angehefteten Kopfleiste, nie halb darunter
    revealVertically(target, smooth);
  };
  const press = (pressed: FlowSlotGap | string, point?: { x: number; y: number }) => {
    if (!ctx || ctx.mode !== "edit") return;
    let target = pressed;
    // Ist ein Wort gewählt, legt ein Tipp auf eine Lücke immer ab: passt die getroffene Lücke nicht (überlappende Trefferflächen
    // benachbarter Lücken), gilt die passende Lücke unter dem Finger
    if (typeof target !== "string" && held && !accepts(target, held) && point && (point.x || point.y)) {
      for (const element of document.elementsFromPoint(point.x, point.y)) {
        const hit = element.closest("[data-fl-drop]");
        const gap = hit ? gaps[Number(hit.getAttribute("data-fl-drop"))] : undefined;
        if (gap && accepts(gap, held)) { target = gap as FlowSlotGap; break; }
      }
    }
    const state = { held, open };
    let result: TippResult<string>;
    if (typeof target === "string") result = tippItem(state, target, tippOps);
    else {
      const index = ctx.indexOf(target);
      if (index < 0) return;
      result = tippTarget(state, index, filled(target), tippOps);
      if (result.effect.kind === "none" || result.effect.kind === "clear") { selfActivate(); ctx.activate(index); }
    }
    const effect = result.effect;
    // passt das gewählte Wort nicht in die getippte Lücke: Auswahl aufheben, Lücke schüttelt, Meldung
    if (effect.kind === "reject" && typeof target !== "string") { setHeld(null); setOpen(null); reject(effect.target); return; }
    setHeld(result.state.held);
    setOpen(result.state.open);
    if (effect.kind === "reject") reject(effect.target);
    else if (typeof target === "string" && result.state.held) bringIntoView(result.state.held);
    if (effect.kind === "place") { const gap = gaps[effect.target] as FlowSlotGap; place(gap, effect.item, isEnvGap(gap) ? "toggle" : "set"); }
    else if (effect.kind === "clear") clearGap(gaps[effect.target] as FlowSlotGap);
  };

  /** Zug (Pointer Events): beginnt nach 8 px Bewegung, Ghost folgt dem Finger, am Rand des Diagramms scrollt es mit */
  const down = (event: ReactPointerEvent<HTMLElement>, name: string, source: FlowSlotGap | null) => {
    if (!ctx || ctx.mode !== "edit" || (event.pointerType === "mouse" && event.button !== 0)) return;
    const id = event.pointerId;
    const from = { x: event.clientX, y: event.clientY };
    const scroller = inner.current?.closest<HTMLElement>(".ct-scroll") ?? null;
    let moved = false, frame = 0, over: object | null = null;
    ghostPos.current = { ...from };
    const targetAt = (x: number, y: number): FlowSlotGap | null => {
      const fits = (key: string) => { const gap = gaps[Number(key)]; return !!gap && accepts(gap, name); };
      let atPointer: string | null = null;
      for (const element of document.elementsFromPoint(x, y)) {
        const key = element.closest("[data-fl-drop]")?.getAttribute("data-fl-drop");
        if (key != null && fits(key)) { atPointer = key; break; }
      }
      // Finger und gezogener Chip zusammen: auch die Lücke, auf der der Chip liegt, reagiert
      const key = chipTarget(atPointer, ghost.current, "data-fl-drop", fits, inner.current ?? document);
      return key !== null ? (gaps[Number(key)] as FlowSlotGap) : null;
    };
    const scrollLoop = () => {
      if (!moved) return;
      const { y: py } = ghostPos.current;
      // Seite mitscrollen, wenn der Finger nah am oberen oder unteren Rand ist (Wortspeicher und Diagramm passen nicht immer zusammen auf den Schirm)
      const page = inner.current ? verticalScroller(inner.current) : window;
      if (py > window.innerHeight - 110) page.scrollBy({ top: 12 });
      else if (py < 90) page.scrollBy({ top: -12 });
      if (scroller) {
        const box = scroller.getBoundingClientRect();
        const { x, y } = ghostPos.current;
        if (y > box.top - 40 && y < box.bottom + 40) {
          if (x < box.left + 44) scroller.scrollLeft -= 14;
          else if (x > box.right - 44) scroller.scrollLeft += 14;
        }
      }
      frame = requestAnimationFrame(scrollLoop);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      ghostPos.current = { x: e.clientX, y: e.clientY };
      if (!moved) {
        if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < 8) return;
        moved = true;
        justDragged.current = true;
        setHeld(null);
        setDrag({ name, source, over: null });
        frame = requestAnimationFrame(scrollLoop);
      }
      e.preventDefault();
      if (ghost.current) ghost.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
      const target = targetAt(e.clientX, e.clientY);
      if (target !== over) { over = target; setDrag((now) => (now ? { ...now, over } : now)); }
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      cancelAnimationFrame(frame);
      if (!moved) return;
      if (e.type === "pointerup") {
        if (ghost.current) ghost.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; // Stand beim Loslassen, nicht beim letzten Move
        const target = targetAt(e.clientX, e.clientY);
        if (target) {
          place(target, name, "add");
          if (source && source !== target) clearGap(source);
          setOpen(null);
        } else {
          // auf eine Lücke losgelassen, in die das Wort nicht passt: Lücke schüttelt, das Wort bleibt, wo es war
          let refused = -1;
          for (const element of document.elementsFromPoint(e.clientX, e.clientY)) {
            const hit = element.closest("[data-fl-drop]");
            if (hit) { refused = Number(hit.getAttribute("data-fl-drop")); break; }
          }
          if (refused >= 0) reject(refused);
          else if (source) clearGap(source); // aus der Lücke herausgezogen: Wort ist wieder frei
        }
      }
      setDrag(null);
      setTimeout(() => { justDragged.current = false; }, 60);
    };
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };
  const dnd: Dnd | null = storeOn ? { open, held, dragName: drag?.name ?? null, over: drag?.over ?? null, nope, accepts, press, down, removeWord, clearAll: (gap) => clearGap(gap), consumed: () => justDragged.current || tapHandled.current } : null;

  // Scrollt es gerade (sanftes Hinscrollen nach der Wort-Wahl), geht ein Klick oft ins Leere: Unter dem Finger liegt beim Loslassen eine andere Stelle als
  // beim Aufsetzen. Darum zählt, welche Lücke beim AUFSETZEN unter dem Finger lag (Treffertest über die Elemente, nicht über alte Koordinaten).
  useEffect(() => {
    const note = () => { lastScroll.current = performance.now(); setBubble(null); };
    window.addEventListener("scroll", note, { passive: true, capture: true });
    return () => window.removeEventListener("scroll", note, true);
  }, []);
  /** die Lücke unter einer Stelle im Fenster: die zum gewählten Wort passende, sonst die oberste */
  const gapAt = (x: number, y: number): number => {
    let first = -1;
    for (const element of document.elementsFromPoint(x, y)) {
      const hit = element.closest("[data-fl-drop]");
      if (!hit) continue;
      const index = Number(hit.getAttribute("data-fl-drop"));
      const gap = gaps[index];
      if (!gap) continue;
      if (first < 0) first = index;
      if (!held || accepts(gap, held)) return index;
    }
    return first;
  };
  const tapDown = (event: ReactPointerEvent<HTMLElement>) => {
    touched.current = true;
    tapHandled.current = false;
    downAt.current = null;
    if (!storeOn || event.pointerType === "mouse") return;
    if (performance.now() - lastScroll.current > 250) return;
    const gap = gapAt(event.clientX, event.clientY);
    if (gap >= 0) downAt.current = { id: event.pointerId, x: event.clientX, y: event.clientY, gap };
  };
  const tapUp = (event: ReactPointerEvent<HTMLElement>) => {
    const start = downAt.current;
    downAt.current = null;
    if (!start || start.id !== event.pointerId || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) return;
    // bleibt die Lücke unter dem Finger dieselbe, kommt der Klick ganz normal an
    if (gapAt(event.clientX, event.clientY) === start.gap) return;
    const gap = gaps[start.gap] as FlowSlotGap | undefined;
    if (!gap) return;
    tapHandled.current = true;
    window.setTimeout(() => { tapHandled.current = false; }, 400);
    press(gap, { x: start.x, y: start.y });
  };

  // Fehlersuche: Glieder antippen
  const wrongView = useGap(wrong ?? ({ t: "choice", options: [], answer: [] } as never), { kind: "choice", indices: [] } as ChoiceInput);
  const elements = flowElements(node);
  // Protokoll eines Versuchs (Bewertung ok/error/remark): die wahren Fehler zeigen. Vorschau der Aufgabe (alle Lücken „empty“): nichts verraten
  const shownReview = !!ctx?.review && ctx.review[ctx.indexOf(wrong ?? {})] !== "empty";
  const picking: Picking | null = wrong ? {
    // Protokoll-Ansicht („1. Versuch“ / „2. Versuch“): eigene Auswahl zeigen, dazu die tatsächlich falschen Glieder
    on: wrongView.editable || wrongView.mode !== "edit" || !!ctx?.review,
    chosen: new Set(wrongView.input.indices.map((i) => elements[i]?.id).filter((id): id is string => !!id)),
    answer: wrongView.mode === "solution" || wrongView.mode === "done" || shownReview ? new Set(wrong.answer.map((i) => elements[i]?.id).filter((id): id is string => !!id)) : null,
    truth: new Set(wrong.answer.map((i) => elements[i]?.id).filter((id): id is string => !!id)),
    checked: wrongView.mark === "error" && wrongView.mode === "edit",
    reveal: wrongView.mode !== "edit" || shownReview,
    toggle: (id) => {
      if (!wrongView.editable) return;
      const index = elements.findIndex((element) => element.id === id);
      const has = wrongView.input.indices.includes(index);
      wrongView.set({ kind: "choice", indices: has ? wrongView.input.indices.filter((i) => i !== index) : [...wrongView.input.indices, index] });
    },
  } : null;

  // Maße
  const wrap = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const boxCount = node.chain.filter(isFlowBox).length;
  const minScale = boxCount <= 2 ? MIN_SCALE_SHORT : boxCount >= 4 ? MIN_SCALE_LONG : MIN_SCALE;
  const [overflow, setOverflow] = useState(false);
  // Breite des Platzes, für die die Größe zuletzt bestimmt wurde: bei gleicher Breite wird das Diagramm nur noch kleiner, nie wieder größer.
  // Sonst schaukeln sich Größe und Etikettbreite gegenseitig auf (Etiketten haben eine Mindestschrift in px, ihre Breite in em hängt an der Größe).
  const sizedFor = useRef(0);
  // Sicherung gegen Endlosschleifen (React bricht nach 50 verschachtelten Updates ab und die ganze Darstellung fällt aus): höchstens so
  // viele Größenänderungen hintereinander, solange sich der Platz nicht wirklich ändert
  const changes = useRef({ n: 0, width: 0 });
  useLayoutEffect(() => {
    const outer = wrap.current, el = inner.current;
    if (!outer || !el) return;
    const measure = () => {
      const scroller = el.closest<HTMLElement>(".ct-scroll");
      if (scroller) { const wide = scroller.scrollWidth > scroller.clientWidth + 4; setOverflow((now) => (now === wide ? now : wide)); }
      const natural = el.getBoundingClientRect().width / Math.max(scale, 0.01);
      const room = availableWidth(outer);
      const need = (room - 8) / Math.max(natural, 1);
      // knapp zu breit (bis etwa 48 px): lieber etwas kleiner als seitlich scrollen
      let next = need >= minScale ? Math.min(1, need) : natural * need + 48 >= natural && need >= 0.62 ? need : minScale;
      const width = Math.round(room);
      // Nur verkleinern, wenn das Diagramm den Platz wirklich überragt. Hängt die Breite des Platzes selbst am Inhalt (Tabellenzelle,
      // Spalte ohne feste Breite), schrumpft er mit jeder Verkleinerung mit; die 8 px Rand ließen das Diagramm sonst endlos kleiner werden.
      if (next < scale && natural * scale <= room + 1) next = scale;
      if (Math.abs(changes.current.width - width) > 2) changes.current = { n: 0, width };
      const sameWidth = sizedFor.current === width;
      sizedFor.current = width;
      setScale((now) => {
        if (Math.abs(now - next) < 0.004 || (sameWidth && next > now)) return now;
        return ++changes.current.n > 12 ? now : next;
      });
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(outer);
    observer.observe(el);
    return () => observer.disconnect();
  });

  const touched = useRef(false);
  // Start: links (erstes Glied ganz); liegt die erste leere Lücke außerhalb, so weit scrollen, dass sie sichtbar ist und links nichts angeschnitten wird
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    if (touched.current) return;
    const target = el.querySelector<HTMLElement>(".fl-slot.is-error, .fl-env-slot.is-error") ?? el.querySelector<HTMLElement>(".fl-slot:not(.filled):not(.is-ok), .fl-env-slot:not(.filled):not(.is-ok)");
    if (target) showInDiagram(el, target, false, true);
  }, [scale]); // nach jeder Größenanpassung neu, solange das Kind das Diagramm noch nicht selbst bedient hat
  // Nach dem Prüfen: zur ersten falschen Lücke scrollen (auch seitlich im Diagramm und unter der Kopfleiste), das Diagramm springt nie an den Anfang
  const errorSig = gaps.map((gap) => (ctx && ctx.indexOf(gap) >= 0 && ctx.marks[ctx.indexOf(gap)] === "error" ? "1" : "0")).join("");
  useEffect(() => {
    const el = inner.current;
    if (!el || !errorSig.includes("1")) return;
    const target = el.querySelector<HTMLElement>(".fl-slot.is-error, .fl-env-slot.is-error");
    if (!target) return;
    selfActive.current = false;
    showInDiagram(el, target, true);
    revealVertically(target, true);
  }, [errorSig]); // eslint-disable-line react-hooks/exhaustive-deps
  // Gelöst: das Diagramm bleibt, wo es ist (die gelöste Stelle kann rechts liegen; nach links zu springen verliert sie)
  // „Weiter eintragen“ / Lücke angewählt: die Lücke in Sicht holen
  const activeGap = ctx?.active ?? null;
  useEffect(() => {
    const el = inner.current;
    if (!el || activeGap === null || activeGap < 0 || selfActive.current) return;
    const target = el.querySelector<HTMLElement>(`[data-gap="${activeGap}"]`);
    if (target) { showInDiagram(el, target, true); revealVertically(target, true); }
  }, [activeGap]);

  // Aufbau
  let arrowNo = 0, boxNo = 0;
  const fanOut = node.chain.length ? flowArrowsAt(node.chain[node.chain.length - 1]) : [];
  const hasPicture = node.chain.some((link) => isFlowBox(link) && (link.picture !== undefined ? !!link.picture : typeof link.name === "string" ? !!deviceIdOfName(link.name) : true));
  // Umgebungs-Kasten: Platz für alle Wörter, die richtig wären oder schon darin stehen (er wächst nach unten, ohne etwas zu überdecken)
  const envRows = Math.max(0, ...gaps.filter(isEnvGap).map((gap) => {
    const input = ctx?.inputs[ctx.indexOf(gap)];
    const have = input?.kind === "choice" ? input.indices.filter((i) => gap.options[i] !== NO_ENERGY).length : 0;
    return Math.max(have, gap.answer.filter((i) => gap.options[i] !== NO_ENERGY).length);
  }));
  const maxEnv = Math.max(1, envRows, ...node.chain.map((link) => (isFlowBox(link) ? (Array.isArray(link.env) ? link.env.length : link.env ? 1 : 0) : 0)));
  const anyEnv = node.chain.some((link) => isFlowBox(link) && link.env !== undefined && (!Array.isArray(link.env) || link.env.length > 0));
  const boxHeight = Math.max(hasPicture ? 7.6 : 3.6, fanOut.length > 1 ? fanOut.length * 4 : 0);

  const cells: ReactNode[] = [];
  const boxGaps = new Set<object>();
  node.chain.forEach((link, pos) => {
    if (isFlowBox(link)) {
      boxNo++;
      if (typeof link.name !== "string") boxGaps.add(link.name);
      cells.push(<BoxCell key={pos} box={link} pos={pos} boxNo={boxNo} on={on} picking={picking} gapIndexOf={gapIndexOf} />);
      return;
    }
    if (Array.isArray(link)) {
      cells.push(
        <div key={pos} className="fl-fan" style={{ "--cnt": link.length } as CSSProperties}>
          {link.map((arrow, k) => {
            arrowNo++;
            return <ArrowCell key={k} arrow={arrow} id={`${pos}.${k}`} label={`Pfeil ${arrowNo}`} on={on} picking={picking} gapIndex={typeof arrow === "string" ? -1 : gapIndexOf(arrow)} fan />;
          })}
        </div>,
      );
      return;
    }
    arrowNo++;
    cells.push(<ArrowCell key={pos} arrow={link} id={String(pos)} label={`Pfeil ${arrowNo}`} on={on} picking={picking} gapIndex={typeof link === "string" ? -1 : gapIndexOf(link)} />);
  });

  // Vorlesetext: aktueller Stand, Lücken als „Lücke“ bzw. gewählter Wert
  const spokenFormat: FlowTextFormat = {
    select: (gap) => { const input = ctx?.inputs[ctx.indexOf(gap)]; return input?.kind === "select" && input.index !== null ? gap.options[input.index] : "Lücke"; },
    multi: (gap) => { const input = ctx?.inputs[ctx.indexOf(gap)]; return input?.kind === "choice" && input.indices.length ? input.indices.map((i) => gap.options[i]).join(" und ") : "Lücke"; },
    wrong: () => "",
  };
  const spoken = "Energieflussdiagramm: " + flowText({ ...node, wrong: undefined }, gaps.length ? spokenFormat : FLOW_PLAIN).replace(/\[|\]/g, "");

  const style = { "--fl-scale": scale, "--fl-box-h": boxHeight + "em", "--fl-env-rows": anyEnv || picking?.on ? maxEnv : 0, "--fl-fan": fanOut.length } as CSSProperties;
  const boxGapsHas = (name: string) => deviceWordsOf(boxGaps).has(name);
  const hint = wrong && wrongView.editable ? <p className="ct-note">{picking && picking.chosen.size === 0 ? "Tippe zuerst etwas an: alle Pfeile und Kästchen, die nicht stimmen." : "Tippe auf alle Pfeile und Kästchen, die nicht stimmen."}</p> : null;

  // Wortspeicher: jedes Wort einmal, auch wenn mehrere Lücken es brauchen (Energiearten, dann Geräte)
  // Geräte, die schon in einem Kästchen liegen: im Wortspeicher gedimmt (bleiben antippbar, ein Gerät kann in mehreren Kästchen vorkommen)
  const usedDevices = new Set<string>();
  for (const gap of boxGaps) {
    const input = ctx?.inputs[ctx.indexOf(gap)];
    if (input?.kind === "select" && input.index !== null) { const name = (gap as SelectGap).options[input.index]; if (name) usedDevices.add(name); }
  }
  const energyWords: string[] = [], deviceWords: string[] = [];
  if (storeOn) {
    for (const gap of gaps) {
      if (gap === wrong || ctx!.indexOf(gap) < 0) continue;
      const list = boxGaps.has(gap) ? deviceWords : energyWords;
      for (const option of (gap as FlowSlotGap).options) if (!list.includes(option)) list.push(option);
    }
  }

  return (
    <FlowDnd.Provider value={dnd}>
      <div className={"ct-flow" + (on ? " is-live" : "") + (drag ? " is-dragging" : "")} ref={wrap} onPointerDownCapture={tapDown} onPointerUpCapture={tapUp} onWheelCapture={() => { touched.current = true; }}>
        {hint}
        <ScrollX>
          <div ref={inner} data-small={scale < 0.72 ? "" : undefined} className={"fl-diagram" + (picking ? " picking" : "") + (gaps.some(isEnvGap) ? " has-env-slot" : "")} style={style} role="group" aria-label={spoken}>
            {cells}
          </div>
        </ScrollX>
        {overflow && <span className="fl-swipe" aria-hidden="true">← wischen →</span>}
        {dnd && <p className={"fl-notice" + (notice ? " on" : "")} role="status" aria-live="polite">{notice ?? ""}</p>}
        {dnd && (energyWords.length > 0 || deviceWords.length > 0) && <WordStore energy={energyWords} devices={deviceWords} dnd={dnd} used={usedDevices} multi={gaps.some(isEnvGap)} />}
        {bubble && createPortal(
          <div className={"fl-bubble" + (bubble.below ? " below" : "")} style={{ left: bubble.x, top: bubble.y }} aria-hidden="true">Das passt hier nicht.</div>,
          document.body,
        )}
        {drag && createPortal(
          <div className="ct-flow fl-ghost" ref={ghost} style={{ transform: `translate(${ghostPos.current.x}px, ${ghostPos.current.y}px)` }} aria-hidden="true">
            <span className={"fl-opt ghost" + (boxGapsHas(drag.name) ? " box" : "")}>
              {boxGapsHas(drag.name) && <Picture id={deviceIdOfName(drag.name)} />}
              {!boxGapsHas(drag.name) && energyOfName(drag.name) && <EnergyIcon form={energyOfName(drag.name)!} />}
              <span>{drag.name}</span>
            </span>
          </div>,
          document.body,
        )}
      </div>
    </FlowDnd.Provider>
  );
}
