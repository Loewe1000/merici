// Eigene Editoren für Vierfeldertafel (echtes Raster mit Köpfen und Summen) und Baumdiagramm (eingerückte Äste, nur der
// bearbeitete Ast ist aufgeklappt). Gleiche Daten wie im allgemeinen Editor – nur übersichtlicher.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronsRight } from "lucide-react";
import { Btn, DeleteBtn } from "./fields";
import { InlineEditor } from "./inline";
import { PlaceholderText } from "./PlaceholderText";
import { EachBox } from "./list";
import { canStructure, isExpert, isObj, isStr, useEd, withKey, type Obj } from "./util";

const parts = (cell: unknown): unknown[] => (Array.isArray(cell) ? cell : isStr(cell) ? [cell] : [""]);

/** Kurztext eines Inline-Stücks (für die Zusammenfassung eines zugeklappten Asts) */
const brief = (list: unknown): string => {
  const text = parts(list).map((p) => (isStr(p) ? p : isObj(p) && isStr(p.bold) ? p.bold : isObj(p) && "gap" in p ? "Antwortfeld" : isObj(p) && "frac" in p ? "Bruch" : "…")).join("").trim();
  return text.length > 28 ? text.slice(0, 27) + "…" : text;
};

/**
 * Stabile Schlüssel je Listenposition (die Einträge selbst haben keine Kennung und ändern bei jeder Eingabe ihr Objekt):
 * Löschen entfernt den Schlüssel der Position, Neues bekommt einen frischen – so behalten aufgeklappte Äste/Zellen beim
 * Löschen eines Nachbarn ihren Zustand.
 */
function useKeys(count: number) {
  const ref = useRef<{ ids: number[]; next: number }>({ ids: [], next: 1 });
  const state = ref.current;
  while (state.ids.length < count) state.ids.push(state.next++);
  state.ids.length = count;
  return { ids: state.ids.slice(), drop: (i: number) => { state.ids.splice(i, 1); } };
}

/** Seitlich scrollender Rahmen mit sichtbarem Hinweis, solange etwas verdeckt ist (die Wischkante allein fällt kaum auf) */
function ScrollFrame({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const check = () => setMore(el.scrollWidth - el.clientWidth - el.scrollLeft > 4);
    check();
    el.addEventListener("scroll", check, { passive: true });
    const ro = new ResizeObserver(check);
    ro.observe(el); if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => { el.removeEventListener("scroll", check); ro.disconnect(); };
  }, []);
  return (
    <>
      <div className="wv-ff-scroll" ref={box}>{children}</div>
      {more && <p className="wv-ff-more"><ChevronsRight size={15} aria-hidden="true" /> Seitlich scrollen: rechts geht die Tafel weiter.</p>}
    </>
  );
}

export function validFourfold(node: Obj): boolean {
  const rows = node.rowHeads, cols = node.colHeads, cells = node.cells;
  return Array.isArray(rows) && Array.isArray(cols) && Array.isArray(cells) && cells.length === rows.length + 1 && cells.every((r) => Array.isArray(r) && r.length === cols.length + 1);
}

export function FourfoldNode({ node, onChange }: { node: Obj; onChange: (next: Obj) => void }) {
  const ed = useEd();
  const structure = canStructure(ed.tier);
  const rowHeads = node.rowHeads as unknown[];
  const colHeads = node.colHeads as unknown[];
  const cells = node.cells as unknown[][];
  const sum = isStr(node.sumLabel) && node.sumLabel ? node.sumLabel : "Summe";
  const rowKeys = useKeys(rowHeads.length), colKeys = useKeys(colHeads.length);
  const setHead = (key: "rowHeads" | "colHeads", i: number, v: string) => onChange({ ...node, [key]: (node[key] as unknown[]).map((h, k) => (k === i ? v : h)) });
  const setCell = (r: number, c: number, p: unknown[]) => onChange({ ...node, cells: cells.map((row, i) => (i === r ? row.map((x, k) => (k === c ? p : x)) : row)) });
  const addRow = () => onChange({ ...node, rowHeads: [...rowHeads, ""], cells: [...cells.slice(0, -1), cells[0].map(() => [""]), cells[cells.length - 1]] });
  const addCol = () => onChange({ ...node, colHeads: [...colHeads, ""], cells: cells.map((row) => [...row.slice(0, -1), [""], row[row.length - 1]]) });
  const dropRow = (i: number) => { rowKeys.drop(i); onChange({ ...node, rowHeads: rowHeads.filter((_, k) => k !== i), cells: cells.filter((_, k) => k !== i) }); };
  const dropCol = (i: number) => { colKeys.drop(i); onChange({ ...node, colHeads: colHeads.filter((_, k) => k !== i), cells: cells.map((row) => row.filter((_, k) => k !== i)) }); };
  const head = (value: unknown, label: string, onSet: (v: string) => void) => (
    <PlaceholderText inline aria-label={label} value={isStr(value) ? value : ""} onChange={onSet} />
  );
  return (
    <div className="wv-form">
      <ScrollFrame>
        <table className="wv-ff">
          <thead>
            <tr>
              <th className="wv-ff-corner">{head(node.corner, "Eckfeld oben links", (v) => onChange(withKey(node, "corner", v)))}</th>
              {colHeads.map((h, c) => (
                <th key={colKeys.ids[c]}>
                  <div className="wv-ff-head">
                    {head(h, `Spalte ${c + 1}: Beschriftung`, (v) => setHead("colHeads", c, v))}
                    {structure && colHeads.length > 1 && <DeleteBtn label={`Spalte ${c + 1} löschen`} onDelete={() => dropCol(c)} />}
                  </div>
                </th>
              ))}
              <th className="wv-ff-sum">{head(sum, "Beschriftung der Summen", (v) => onChange(withKey(node, "sumLabel", v)))}</th>
            </tr>
          </thead>
          <tbody>
            {cells.map((row, r) => {
              const last = r === cells.length - 1;
              return (
                <tr key={last ? "sum" : rowKeys.ids[r]} className={last ? "wv-ff-sumrow" : ""}>
                  <th scope="row" className={last ? "wv-ff-sum" : ""}>
                    <div className="wv-ff-head">
                      {last ? <span className="wv-ff-sumname">{sum}</span> : head(rowHeads[r], `Zeile ${r + 1}: Beschriftung`, (v) => setHead("rowHeads", r, v))}
                      {structure && !last && rowHeads.length > 1 && <DeleteBtn label={`Zeile ${r + 1} löschen`} onDelete={() => dropRow(r)} />}
                    </div>
                  </th>
                  {row.map((cell, c) => (
                    <td key={c === row.length - 1 ? "sum" : colKeys.ids[c]} className={last || c === row.length - 1 ? "wv-ff-sum" : ""}>
                      <InlineEditor compact label={`${last ? sum : `Zeile ${r + 1}`}, ${c === row.length - 1 ? sum : `Spalte ${c + 1}`}`} parts={parts(cell)} onChange={(p) => setCell(r, c, p)} />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </ScrollFrame>
      <p className="wv-help">Die Zeile und die Spalte „{sum}“ sind die Summen; in jede Zelle kommt eine Zahl oder ein Antwortfeld.</p>
      {structure && <div className="wv-add"><Btn icon onClick={addRow}>Zeile hinzufügen</Btn><Btn icon onClick={addCol}>Spalte hinzufügen</Btn></div>}
    </div>
  );
}

export function validTree(node: Obj): boolean {
  // Äste dürfen eine Wiederholung ($each mit „do“ = ein Ast) sein; $if an Ästen bleibt dem allgemeinen Editor
  const one = (b: unknown): boolean => isObj(b) && !("$if" in b) && (b.children === undefined || ok(b.children));
  const ok = (list: unknown): boolean => Array.isArray(list) && list.every((b) => (isObj(b) && "$each" in b ? typeof b.$each === "string" && !("$if" in b) && one(b.do) : one(b)));
  return ok(node.children);
}

export function TreeNode({ node, onChange }: { node: Obj; onChange: (next: Obj) => void }) {
  const ed = useEd();
  const structure = canStructure(ed.tier);
  const children = node.children as Obj[];
  const setChildren = (next: Obj[]) => onChange({ ...node, children: next });
  return (
    <div className="wv-form wv-tree">
      <label className="wv-mini"><span>Start des Baums</span><PlaceholderText inline aria-label="Start des Baums" value={isStr(node.root) ? node.root : ""} onChange={(v) => onChange(withKey(node, "root", v))} /></label>
      <Branches list={children} onChange={setChildren} depth={0} structure={structure} />
      <label className="wv-mini"><span>Kopf über den Pfadenden</span><PlaceholderText inline aria-label="Kopf über den Pfadenden" value={isStr(node.endHead) ? node.endHead : ""} onChange={(v) => onChange(withKey(node, "endHead", v))} /></label>
    </div>
  );
}

function Branches({ list, onChange, depth, structure }: { list: Obj[]; onChange: (next: Obj[]) => void; depth: number; structure: boolean }) {
  const ed = useEd();
  const keys = useKeys(list.length);
  const set = (i: number, b: Obj) => onChange(list.map((x, k) => (k === i ? b : x)));
  const first = list[0];
  const sample = first && isObj(first) && isObj(first.do) ? (first.do as Obj) : first;
  const fresh = (): Obj => {
    const b: Obj = { label: [""] };
    if (sample && sample.p !== undefined) b.p = [""];
    if (sample && !sample.children && sample.end !== undefined) b.end = [""];
    return b;
  };
  return (
    <div className={"wv-branches d" + Math.min(depth, 3)}>
      {list.map((b, i) => {
        const drop = list.length > 1 ? () => { keys.drop(i); onChange(list.filter((_, k) => k !== i)); } : undefined;
        // Wiederholung: Variablen („as“) gelten im Ast darunter wie in den Tabellen
        if (typeof b.$each === "string" && isObj(b.do)) {
          return <EachBox key={keys.ids[i]} spec={b as Obj & { $each: string; do: unknown }} editable={isExpert(ed.tier)} onChange={(nb) => set(i, nb)} render={(inner, setInner) => <Branch branch={inner as Obj} index={i} depth={depth} structure={structure} onChange={(nb) => setInner(nb)} onDelete={drop} />} />;
        }
        return <Branch key={keys.ids[i]} branch={b} index={i} depth={depth} structure={structure} onChange={(nb) => set(i, nb)} onDelete={drop} />;
      })}
      {structure && <div className="wv-add"><Btn icon onClick={() => onChange([...list, fresh()])}>{depth === 0 ? "Ast hinzufügen" : "Unterast hinzufügen"}</Btn></div>}
    </div>
  );
}

function Branch({ branch, index, depth, structure, onChange, onDelete }: { branch: Obj; index: number; depth: number; structure: boolean; onChange: (next: Obj) => void; onDelete?: () => void }) {
  const [open, setOpen] = useState(false);
  const kids = Array.isArray(branch.children) ? (branch.children as Obj[]) : null;
  const summary = [brief(branch.label) || `Ast ${index + 1}`, branch.p ? `Wert: ${brief(branch.p)}` : "", branch.end ? `Ende: ${brief(branch.end)}` : ""].filter(Boolean).join(" · ");
  return (
    <div className="wv-branch">
      <div className="wv-branch-head">
        <button type="button" className="wv-disclosure" aria-expanded={open} onClick={() => setOpen(!open)}>Ast {index + 1}: {summary}</button>
        {structure && onDelete && <DeleteBtn label={`Ast ${index + 1} löschen`} onDelete={onDelete} />}
      </div>
      {open && (
        <div className="wv-branch-body">
          <label className="wv-mini"><span>Beschriftung des Knotens</span><InlineEditor compact label={`Ast ${index + 1}: Beschriftung`} parts={parts(branch.label)} onChange={(p) => onChange({ ...branch, label: p })} /></label>
          {(branch.p !== undefined || structure) && (
            <label className="wv-mini"><span>Wert am Ast (Wahrscheinlichkeit oder Anzahl)</span><InlineEditor compact label={`Ast ${index + 1}: Wert am Ast`} parts={parts(branch.p)} onChange={(p) => onChange({ ...branch, p: p })} /></label>
          )}
          {!kids && (
            <label className="wv-mini"><span>Ende des Pfads (Text oder Feld)</span><InlineEditor compact label={`Ast ${index + 1}: Ende des Pfads`} parts={parts(branch.end)} onChange={(p) => onChange({ ...branch, end: p })} /></label>
          )}
          {kids && <Branches list={kids} onChange={(next) => onChange({ ...branch, children: next })} depth={depth + 1} structure={structure} />}
          {structure && !kids && depth < 2 && <div className="wv-add"><Btn icon onClick={() => { const { end: _e, ...rest } = branch; onChange({ ...rest, children: [{ label: [""], p: [""], end: [""] }] }); }}>Unterast hinzufügen</Btn></div>}
        </div>
      )}
    </div>
  );
}
