// Allgemeiner Eigenschaften-Editor: baut aus der JSON-Struktur ein Formular (Text, Zahl, Wahrheitswert, Listen,
// verschachtelte Objekte). Für Darstellungen und Felder, für die es keinen eigenen Editor gibt – statt eines Absturzes.
import { useEffect, useState, type ReactNode } from "react";
import { Select } from "@schule/kern/src/ui/Select";
import { Btn, DeleteBtn, ExprField, Row, Toggle } from "./fields";
import { PlaceholderText } from "./PlaceholderText";
import { NODE_NAMES } from "./samples";
import { GapForm, gapLabel } from "./gaps";
import { isObj, isStr, parseValue, useEd, type Obj } from "./util";

const NAMES: Record<string, string> = {
  title: "Titel", label: "Beschriftung", labels: "Beschriftungen", unit: "Einheit", caption: "Bildunterschrift", alt: "Beschreibung", orientation: "Ausrichtung",
  values: "Werte", max: "Obergrenze", axisStep: "Achsenschritt", start: "Start", end: "Ende", step: "Schritt", labelEvery: "Beschriftung alle", text: "Text",
  width: "Breite", height: "Höhe", rows: "Zeilen", cols: "Spalten", columns: "Spalten", items: "Einträge", options: "Optionen", answer: "Antwort", direction: "Richtung",
  left: "Links", right: "Rechts", multiple: "Mehrfachauswahl", marks: "Marken", dashed: "gestrichelt", arrows: "Pfeile", point: "Punkt", line: "Linie", points: "Punkte",
  grid: "Gitter", align: "Ausrichtung", slots: "Felder", groups: "Gruppen", tex: "Formel (TeX)", message: "Rückmeldung", from: "von", to: "bis", value: "Wert", at: "Lage",
  xMax: "x bis", yMax: "y bis", xMin: "x ab", yMin: "y ab", xLabel: "x-Achse", yLabel: "y-Achse", fn: "Funktion", count: "Anzahl", scaleLabel: "Maßstab", lengthCm: "Länge in cm",
  explanation: "Erklärung", description: "Beschreibung", copy: "Kopierknopf", rowHeads: "Erste Spalte als Kopf", tolerance: "Erlaubte Abweichung", snap: "Rastung",
  decimal: "Komma erlaubt", signed: "Minus erlaubt", money: "Geldbetrag", round: "Runden auf Stellen", hint: "Tipp", cards: "Karten", sectors: "Sektoren", color: "Farbe",
  input: "Eingabeart", form: "Form", tool: "Hilfsmittel", tilt: "Neigung", connect: "Verbinden", layout: "Darstellung", elements: "Elemente",
  rules: "Striche unter Zeile", h: "Stunden", m: "Minuten", pointer: "Zeiger oben", cells: "Zellen", colHeads: "Spaltenköpfe",
  sumLabel: "Beschriftung der Summen", corner: "Eckfeld", total: "Gesamtzahl", children: "Äste", root: "Start", endHead: "Kopf der Pfadenden", ops: "Rechnungen",
  back: "Rückwärts-Rechnungen", fields: "Felder", v: "Variable", mistakes: "Typische Fehler", commaAfter: "Komma nach Spalte", showValues: "Werte anzeigen",
  scale: "Skala", colors: "Farben", guides: "Hilfslinien", place: "Punkte setzen", draw: "Zeichnen", polygons: "Vielecke", circles: "Kreise", graphs: "Graphen",
  filled: "Gefärbte Kästchen", shade: "Kästchen färben", lead: "Beschriftung davor", pairs: "Zahlenpaare", lineForm: "Geradengleichung", allLabel: "Knopf „alle Zahlen“",
  noEmpty: "ohne Knopf „leere Menge“", accept: "Weitere richtige Antworten", roundLabel: "Rundungshinweis",
};

const opts = (...pairs: [string, string][]) => pairs.map(([value, label]) => ({ value, label }));
export const TERM_FORMS = opts(["", "beliebig gleichwertig"], ["expanded", "ausmultipliziert"], ["combined", "zusammengefasst"], ["factored", "ausgeklammert"], ["binomial", "binomische Form"], ["binomial-square", "Binomische Formel (Quadrat)"], ["vertex", "Scheitelpunktform"], ["linear-factors", "Linearfaktoren"], ["no-division", "gekürzt"]);
export const EQUATION_FORMS = opts(["", "jede gleichwertige Gleichung"], ["solved", "gelöst (x = 3)"], ["model", "Gleichung aufstellen"], ["normal", "Normalform"]);
/** Bekannte Aufzählungen: „Art.Feld“ → Auswahl statt Freitext (leerer Wert = Feld weglassen) */
const ENUMS: Record<string, { value: string | number; label: string }[]> = {
  "eqchain.input": opts(["choose", "Knöpfe wählen (leicht)"], ["op", "Befehl tippen (mittel)"], ["line", "Befehl und neue Zeile tippen (schwer)"]),
  "term.form": TERM_FORMS,
  "equation.form": EQUATION_FORMS,
  "interval.form": opts(["", "keine Vorgabe"], ["interval", "als Intervall verlangt"], ["without", "mit ℝ ∖ { } verlangt"]),
  "figure.tool": opts(["", "keines"], ["geodreieck", "Geodreieck"]),
  "balance.tilt": opts(["level", "waagerecht"], ["left", "links schwerer"], ["right", "rechts schwerer"]),
  "grid.connect": opts(["", "nicht verbinden"], ["open", "Linienzug"], ["closed", "Vieleck"]),
  "coord.connect": opts(["", "nicht verbinden"], ["open", "Linienzug"], ["closed", "Vieleck"]),
  "grid.snap": [{ value: 1, label: "Gitterpunkte" }, { value: 0.5, label: "auch Kästchenmitten" }],
  "math.align": opts(["center", "mittig"], ["left", "links"]),
  "bars.orientation": opts(["vertical", "senkrecht"], ["horizontal", "waagerecht"]),
  "match.layout": opts(["", "Zeilen"], ["nested", "Mengendiagramm (ineinander)"]),
  "solset.elements": opts(["", "Zahlen"], ["root", "Wurzeln a√b"], ["frac", "Brüche a/b"]),
};
const nameOf = (key: string) => NAMES[key] ?? key;

const isPrimitive = (v: unknown) => typeof v === "string" || typeof v === "number";
/**
 * Eigenschaften, die immer Zahlen sind (Achsen, Maße, Schrittweiten …): bleiben ein Zahlenfeld, auch wenn der Wert beim Tippen
 * kurz leer war – sonst wurde das Feld zum Textfeld und „80“ als Text gespeichert („xMax steht als Text“)
 */
const NUMERIC_KEYS = new Set(["xMin", "xMax", "yMin", "yMax", "xStep", "yStep", "min", "max", "step", "start", "end", "width", "height", "count", "lengthCm", "size", "cols", "rows", "r", "radius", "cx", "cy", "x", "y", "total", "tolerance", "round", "from", "to", "labelEvery", "yLabelStep", "xLabelStep", "decimals"]);

/** Formular für alle Eigenschaften eines Objekts außer `exclude`. */
export function GenericProps({ value, onChange, exclude = [], title, depth = 0 }: { value: Obj; onChange: (next: Obj) => void; exclude?: string[]; title?: string; depth?: number }) {
  const keys = Object.keys(value).filter((k) => !exclude.includes(k) && !k.startsWith("//") && k !== "$if");
  const [open, setOpen] = useState(!title);
  // schon gespeicherte Zahlen als Text („80“) bei Zahlen-Eigenschaften gemeinsam in Zahlen umwandeln (einzeln würden sich die
  // Änderungen mehrerer Felder überschreiben)
  const textNumbers = keys.filter((k) => NUMERIC_KEYS.has(k) && typeof value[k] === "string" && /^\s*-?\d+([.,]\d+)?\s*$/.test(value[k] as string));
  useEffect(() => {
    if (textNumbers.length) onChange({ ...value, ...Object.fromEntries(textNumbers.map((k) => [k, parseValue(value[k] as string)])) });
  }, [textNumbers.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!keys.length) return null;
  const kind = isStr(value.t) ? value.t : isStr(value.gap) ? value.gap : "";
  const set = (key: string, next: unknown) => {
    if (next === undefined) { const rest = { ...value }; delete rest[key]; onChange(rest); } else onChange({ ...value, [key]: next });
  };
  const rows = keys.map((key) => <GenericValue key={key} name={key} kind={kind} value={value[key]} onChange={(next) => set(key, next)} depth={depth} />);
  if (!title) return <div className="wv-generic">{rows}</div>;
  return (
    <div className="wv-generic-wrap">
      <button type="button" className="wv-disclosure" aria-expanded={open} onClick={() => setOpen(!open)}>{title} <small>({keys.length})</small></button>
      {open && <div className="wv-generic">{rows}</div>}
    </div>
  );
}

function GenericValue({ name, kind, value, onChange, depth }: { name: string; kind?: string; value: unknown; onChange: (next: unknown) => void; depth: number }): ReactNode {
  const label = nameOf(name);
  const choices = kind ? ENUMS[`${kind}.${name}`] : undefined;
  if (choices && (typeof value === "string" || typeof value === "number")) {
    return <Row label={label}><Select size="sm" aria-label={label} value={value} onChange={(v) => onChange(v === "" ? undefined : v)} options={choices} /></Row>;
  }
  if (typeof value === "boolean") return <Row label={label}><Toggle label={value ? "ja" : "nein"} checked={value} onChange={onChange} /></Row>;
  if (typeof value === "number" || (typeof value === "string" && NUMERIC_KEYS.has(name) && (value.trim() === "" || /^\s*-?\d+([.,]\d+)?\s*$|\{\{/.test(value)))) return <Row label={label}><ExprField number label={label} value={value} onChange={onChange} noSuggest /></Row>;
  if (typeof value === "string") {
    return <Row label={label} stack={value.length > 40}><PlaceholderText multiline={value.length > 40} aria-label={label} value={value} onChange={onChange} /></Row>;
  }
  if (value === null || value === undefined) return <Row label={label}><span className="wv-muted">·</span></Row>;
  if (Array.isArray(value)) return <GenericList label={label} items={value} onChange={onChange} depth={depth} />;
  if (isObj(value)) {
    if (typeof value.gap === "string") return <Row label={label}><InlineGapButton gap={value} onChange={onChange} /></Row>;
    return (
      <div className="wv-sub">
        <strong className="wv-sub-title">{label}</strong>
        <GenericProps value={value} onChange={onChange as (n: Obj) => void} depth={depth + 1} />
      </div>
    );
  }
  return null;
}

function GenericList({ label, items, onChange, depth }: { label: string; items: unknown[]; onChange: (next: unknown) => void; depth: number }) {
  const ed = useEd();
  const flat = items.every(isPrimitive);
  const set = (i: number, v: unknown) => onChange(items.map((x, k) => (k === i ? v : x)));
  const remove = (i: number) => onChange(items.filter((_, k) => k !== i));
  const sample = items[0];
  const addItem = () => onChange([...items, typeof sample === "number" ? 0 : typeof sample === "string" ? "" : Array.isArray(sample) ? [] : isObj(sample) ? JSON.parse(JSON.stringify(sample)) : ""]);
  return (
    <div className="wv-sub">
      <strong className="wv-sub-title">{label} <small>({items.length})</small></strong>
      {items.map((item, i) => (
        <div key={i} className="wv-gitem">
          <div className="wv-gitem-body">
            {flat
              ? (typeof item === "number"
                ? <ExprField number noSuggest label={`${label} ${i + 1}`} value={item} onChange={(v) => set(i, v)} />
                : <PlaceholderText inline aria-label={`${label} ${i + 1}`} value={String(item)} onChange={(v) => set(i, v)} />)
              : <GenericValue name={`${label} ${i + 1}`} value={item} onChange={(v) => set(i, v)} depth={depth + 1} />}
          </div>
          {ed.tier !== "simple" && <DeleteBtn label={`${label} ${i + 1} löschen`} onDelete={() => remove(i)} />}
        </div>
      ))}
      {ed.tier !== "simple" && <Btn icon onClick={addItem}>Eintrag</Btn>}
    </div>
  );
}

/** kleiner Knopf, der das Formular eines Feldes aufklappt (innerhalb des allgemeinen Editors) */
function InlineGapButton({ gap, onChange }: { gap: Obj; onChange: (next: unknown) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="wv-gap-inline">
      <button type="button" className="wv-gap" aria-expanded={open} onClick={() => setOpen(!open)}>☐ {gapLabel(gap)}</button>
      {open && <div className="wv-gap-panel"><GapForm gap={gap} onChange={onChange} /></div>}
    </div>
  );
}

/** Zusammenfassung für Stufe „Einfach“: nur ansehen */
export function GenericSummary({ node }: { node: Obj }) {
  return <p className="wv-muted">{NODE_NAMES[String(node.t)] ?? "Diese Darstellung"}. Ihr Aufbau lässt sich ab der Stufe „Mittel“ ändern.</p>;
}
