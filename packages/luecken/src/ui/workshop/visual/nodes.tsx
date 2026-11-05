// Inhaltsknoten („content“): Text, Formel, Tabelle, Ankreuzen, Sortieren, Zuordnen, Bild, Zahlenstrahl, Säulen –
// und für alle anderen Darstellungen ein allgemeiner Eigenschaften-Editor.
import { BrokenNode, ErrorBoundary, objectKey } from "@schule/kern/src/ui/ErrorBoundary";
import { memo, useId, useMemo, useRef, type ReactNode } from "react";
import { Select } from "@schule/kern/src/ui/Select";
import { Btn, DeleteBtn, ExprField, Row, TextField, Toggle } from "./fields";
import { FormulaField, FormulaPreview, dropSlot, notationName, slotHealth, slotIndexes, slotToken, withNewSlot } from "./formula";
import { GenericProps, GenericSummary } from "./generic";
import { MistakesEditor, ShuffleToggle, freshLike, newPart } from "./gaps";
import { InlineEditor, InsertMenu, PartChip } from "./inline";
import { PickImage } from "./imagepick";
import { ArrayEditor, CondBar, isEach, type AddSpec } from "./list";
import { PlaceholderText } from "./PlaceholderText";
import { MORE_SAMPLES, NODE_NAMES } from "./samples";
import { FourfoldNode, TreeNode, validFourfold, validTree } from "./tables";
import { canStructure, isExpert, isObj, isStr, type IndexMap, type Obj, useEd, withKey } from "./util";

/** Darstellungen im Hauptmenü; Ankreuzen, Sortieren und Zuordnen mischen standardmäßig ihre Reihenfolge */
function mainSpecs(noGaps: boolean, notation: "tex" | "typst" | undefined): AddSpec<Obj>[] {
  const own: AddSpec<Obj>[] = [
    { key: "text", label: "Text mit Feldern", hint: "Satz mit Antwortfeld", make: () => ({ t: "text", parts: noGaps ? [""] : [{ gap: "number", answer: "" }] }) },
    { key: "math", label: "Formel", hint: "mit Feldern in der Formel", make: () => ({ t: "math", tex: "", ...(noGaps ? {} : { slots: [] }) }) },
    { key: "table", label: "Tabelle", hint: "Zellen mit Text und Feldern", make: () => ({ t: "table", head: [["A"], ["B"]], rows: [[["1"], [noGaps ? "2" : newPart("number")]]] }) },
    { key: "choice", label: "Ankreuzen", hint: "eine oder mehrere richtige", make: () => ({ t: "choice", options: ["richtig", "falsch"], answer: [0], multiple: false, $shuffle: true }) },
    { key: "sort", label: "Sortieren", hint: "Kärtchen in Reihenfolge", make: () => ({ t: "sort", items: ["3", "1", "2"], answer: [1, 2, 0], direction: "aufsteigend", $shuffle: true }) },
    { key: "match", label: "Zuordnen", hint: "links ↔ rechts", make: () => ({ t: "match", left: ["A", "B"], right: ["1", "2"], answer: [0, 1], $shuffle: true }) },
    { key: "image", label: "Bild", hint: "aus der Bildablage", make: () => ({ t: "image", src: "", alt: "" }) },
  ];
  const samples = MORE_SAMPLES.filter((s) => s.main && (!noGaps || s.gapless)).map((s): AddSpec<Obj> => ({ key: s.key, label: s.label, hint: s.hint, make: () => s.make(noGaps, notation) }));
  const specs = [...own, ...samples];
  return noGaps ? specs.filter((a) => !["choice", "sort", "match"].includes(a.key)) : specs;
}

/** „Weitere Darstellungen“: Mustervorlagen mit gültigen Startwerten */
function moreSpecs(noGaps: boolean, notation: "tex" | "typst" | undefined): AddSpec<Obj>[] {
  return MORE_SAMPLES.filter((s) => !s.main && (!noGaps || s.gapless)).map((s) => ({ key: s.key, label: s.label, hint: s.hint, make: () => s.make(noGaps, notation) }));
}

export function ContentList({ items, onChange, label, minItems = 0, noGaps, empty }: { items: Obj[]; onChange: (next: Obj[]) => void; label: string; minItems?: number; noGaps?: boolean; empty?: ReactNode }) {
  const ed = useEd();
  const gapless = !!noGaps || !!ed.noGaps;
  const add = useMemo(() => mainSpecs(gapless, ed.notation), [gapless, ed.notation]);
  const more = useMemo(() => ({ label: "Weitere Darstellungen", items: moreSpecs(gapless, ed.notation) }), [gapless, ed.notation]);
  return (
    <ArrayEditor<Obj>
      items={items}
      minItems={minItems}
      empty={empty}
      add={add}
      addMore={more}
      addLabel="Darstellung hinzufügen"
      makeEach={() => ({ $each: "range(1, 3)", as: "k", do: { t: "text", parts: ["Zeile {{k}}: ", newPart("number")] } })}
      onChange={onChange}
      renderItem={(node, _i, set) => (isObj(node) ? <NodeCard node={node} onChange={set} label={label} /> : null)}
    />
  );
}

const NodeCard = memo(function NodeCard({ node, onChange, label }: { node: Obj; onChange: (next: Obj) => void; label: string }) {
  const ed = useEd();
  const type = String(node.t);
  return (
    <section className={"wv-node t-" + type} aria-label={`${label}: ${NODE_NAMES[type] ?? type}`}>
      <header className="wv-node-head"><span>{NODE_NAMES[type] ?? `Darstellung (${type})`}</span></header>
      <div className="wv-node-body">
        <ErrorBoundary where="werkstatt-knoten" resetKey={objectKey(node)} fallback={() => <BrokenNode author />}><NodeBody node={node} onChange={onChange} /></ErrorBoundary>
        {isExpert(ed.tier) && <CondBar value={node} onChange={onChange} what="Diese Darstellung" />}
      </div>
    </section>
  );
});

function NodeBody({ node, onChange }: { node: Obj; onChange: (next: Obj) => void }) {
  const ed = useEd();
  switch (node.t) {
    case "text": return Array.isArray(node.parts) ? <InlineEditor parts={node.parts} label="Text" onChange={(parts) => onChange({ ...node, parts })} /> : <GenericFallback node={node} onChange={onChange} />;
    case "math": return <MathNode node={node} onChange={onChange} />;
    case "table": return <TableNode node={node} onChange={onChange} />;
    case "choice": return <ChoiceNode node={node} onChange={onChange} />;
    case "sort": return <SortNode node={node} onChange={onChange} />;
    case "match": return <MatchNode node={node} onChange={onChange} />;
    case "image": return <ImageNode node={node} onChange={onChange} />;
    case "numberline": return <NumberlineNode node={node} onChange={onChange} />;
    case "bars": return <BarsNode node={node} onChange={onChange} />;
    case "fourfold": if (ed.tier !== "simple" && validFourfold(node)) return <><FourfoldNode node={node} onChange={onChange} /><Rest node={node} known={["cells", "colHeads", "rowHeads", "corner", "sumLabel"]} onChange={onChange} /></>; break;
    case "tree": if (ed.tier !== "simple" && validTree(node)) return <><TreeNode node={node} onChange={onChange} /><Rest node={node} known={["children", "root", "endHead"]} onChange={onChange} /></>; break;
  }
  return ed.tier === "simple" ? <GenericSummary node={node} /> : <GenericFallback node={node} onChange={onChange} />;
}

function GenericFallback({ node, onChange }: { node: Obj; onChange: (next: Obj) => void }) {
  const ed = useEd();
  if (ed.tier === "simple") return <GenericSummary node={node} />;
  return <GenericProps value={node} exclude={["t"]} onChange={onChange} />;
}

/** Zusätzliche Eigenschaften (Experte) unter einem eigenen Editor */
function Rest({ node, known, onChange }: { node: Obj; known: string[]; onChange: (next: Obj) => void }) {
  const ed = useEd();
  if (!isExpert(ed.tier)) return null;
  return <GenericProps value={node} exclude={["t", ...known]} onChange={onChange} title="Weitere Eigenschaften" />;
}

/** Positionen einer Liste nach einer Index-Abbildung umordnen (Antworten, die je Listenplatz gelten) */
function remapPositions(list: unknown, map: IndexMap | undefined): unknown {
  if (!map || !Array.isArray(list)) return list;
  const out: unknown[] = [];
  list.forEach((v, k) => { const n = map(k); if (n !== null) out[n] = v; });
  for (let n = 0; n < out.length; n++) if (!(n in out)) out[n] = list[Math.max(0, n - 1)] ?? 0;
  return out;
}
/** Werte (Indizes) einer Liste nach einer Index-Abbildung ändern */
function remapValues(list: unknown, map: IndexMap | undefined): unknown {
  if (!map || !Array.isArray(list)) return list;
  return list.flatMap((v) => (typeof v === "number" ? (map(v) === null ? [] : [map(v) as number]) : [v]));
}

/** Fehlerhinweise nach einer Index-Abbildung nachziehen (zeigt einer auf einen gelöschten Eintrag, entfällt er) */
function remapMistakes(list: unknown, keys: string[], map: IndexMap | undefined): unknown {
  if (!map || !Array.isArray(list)) return list;
  return list.flatMap((m) => {
    if (!isObj(m)) return [m];
    const out: Obj = { ...m };
    for (const key of keys) {
      const v = out[key];
      if (typeof v === "number") { const n = map(v); if (n === null) return []; out[key] = n; }
      else if (Array.isArray(v)) { const arr = v.map((x) => (typeof x === "number" ? map(x) : x)); if (arr.includes(null)) return []; out[key] = arr; }
    }
    return [out];
  });
}
/** Schlüssel setzen, bei leerer Liste entfernen */
const withList = (node: Obj, key: string, list: unknown) => withKey(node, key, Array.isArray(list) && !list.length ? undefined : list);

// ---------------------------------------------------------------------------
// Formel

function MathNode({ node, onChange }: { node: Obj; onChange: (next: Obj) => void }) {
  const ed = useEd();
  const caret = useRef<number | null>(null);
  const tex = isStr(node.tex) ? node.tex : "";
  const slots = Array.isArray(node.slots) ? (node.slots as Obj[]) : [];
  const structure = canStructure(ed.tier);
  const health = slotHealth(tex, slots.length);
  // Neue Lücke an der Cursorposition der Formel; steht die Marke schon getippt da, bekommt sie nur ihre Einstellungen
  const insertSlot = (part: Obj) => {
    const nextTex = withNewSlot(tex, ed.notation, slots.length, caret.current);
    if (nextTex !== tex) caret.current = (caret.current ?? tex.length) + slotToken(ed.notation, slots.length).length;
    onChange({ ...node, tex: nextTex, slots: [...slots, part] });
  };
  const create = (upTo: number) => onChange({ ...node, slots: [...slots, ...Array.from({ length: upTo + 1 - slots.length }, () => newPart("number"))] });
  if (!structure) {
    return <div className="wv-formula-field"><FormulaPreview source={tex} /><p className="wv-muted">Die Formel lässt sich ab der Stufe „Mittel“ ändern.</p></div>;
  }
  return (
    <div className="wv-form">
      <Row label={`Formel (${notationName(ed.notation)})`} hint={ed.noGaps ? undefined : `Lücke: ${slotToken(ed.notation, 0)}`} stack>
        <FormulaField value={tex} onChange={(v) => {
          // Tippt man die nächste Marke (slot(n)) selbst, wird das Feld gleich mit leerer Antwort angelegt
          const top = Math.max(-1, ...slotIndexes(v));
          onChange({ ...node, tex: v, ...(!ed.noGaps && top === slots.length ? { slots: [...slots, newPart("number")] } : {}) });
        }} onCaret={(p) => { caret.current = p; }} />
      </Row>
      {!ed.noGaps && (
        <Row label="Felder" hint={`Die Nummer ist die in der Formel (${slotToken(ed.notation, 0)}, ${slotToken(ed.notation, 1)} …)`} stack>
          <div className="wv-slots">
            {slots.map((slot, k) => (
              <span key={k} className="wv-slot">
                <PartChip prefix={`Feld ${k}: `} part={slot} onChange={(next) => onChange({ ...node, slots: slots.map((s, n) => (n === k ? next : s)) })}
                  onRemove={() => onChange({ ...node, tex: dropSlot(tex, k), slots: slots.filter((_, n) => n !== k) })} />
              </span>
            ))}
            <InsertMenu onInsert={insertSlot} />
          </div>
          {health.missing.map((n) => (
            <p key={n} className="wv-warn" role="status">In der Formel steht Feld {n}, aber es ist noch nicht angelegt. <button type="button" className="wv-link" onClick={() => create(n)}>Feld {n} anlegen</button></p>
          ))}
          {health.unused.map((k) => <p key={k} className="wv-warn" role="status">Feld {k} kommt in der Formel nicht vor. Setze {slotToken(ed.notation, k)} an die richtige Stelle oder entferne das Feld.</p>)}
        </Row>
      )}
      <Row label="Ausrichtung">
        <Select size="sm" aria-label="Ausrichtung" value={node.align === "left" ? "left" : "center"} onChange={(v) => onChange(withKey(node, "align", v === "left" ? "left" : undefined))} options={[{ value: "center", label: "mittig" }, { value: "left", label: "links" }]} />
      </Row>
      <Rest node={node} known={["tex", "slots", "align"]} onChange={onChange} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tabelle

const cellParts = (cell: unknown): unknown[] => (Array.isArray(cell) ? cell : isStr(cell) ? [cell] : [""]);

function TableNode({ node, onChange }: { node: Obj; onChange: (next: Obj) => void }) {
  const ed = useEd();
  const structure = canStructure(ed.tier);
  const head = Array.isArray(node.head) ? (node.head as unknown[]) : null;
  const rows = Array.isArray(node.rows) ? (node.rows as unknown[]) : [];
  const firstRow = rows.map((r) => (isEach(r) ? r.do : r)).find(Array.isArray) as unknown[] | undefined;
  const cols = Math.max(head?.length ?? 0, firstRow?.length ?? 0, 1);
  const grid = { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` };
  const mapRow = (row: unknown, fn: (cells: unknown[]) => unknown[]): unknown => (isEach(row) ? { ...row, do: Array.isArray(row.do) ? fn(row.do) : row.do } : Array.isArray(row) ? fn(row) : row);
  const addCol = () => onChange({ ...node, ...(head ? { head: [...head, [""]] } : {}), rows: rows.map((r) => mapRow(r, (c) => [...c, [""]])) });
  const dropCol = (c: number) => onChange({ ...node, ...(head ? { head: head.filter((_, k) => k !== c) } : {}), rows: rows.map((r) => mapRow(r, (cells) => cells.filter((_, k) => k !== c))) });
  // Eine neue feste Zeile darf keine Platzhalter der Wiederholung ({{k}} …) enthalten: stammt die Vorlage aus einer Wiederholung
  // oder enthält Platzhalter, entstehen leere Zellen mit frischen Feldern gleicher Art
  const eachRows = rows.some(isEach);
  const newRow = () => {
    if (!firstRow) return Array.from({ length: cols }, () => [""]);
    const clean = !JSON.stringify(firstRow).includes("{{");
    return firstRow.map((c) => cellParts(c).map((p) => (typeof p === "string" ? "" : isObj(p) ? (clean ? JSON.parse(JSON.stringify(p)) : freshLike(p)) : p)));
  };
  return (
    <div className="wv-form">
      {structure && (
        <div className="wv-table-tools" style={grid}>
          {Array.from({ length: cols }, (_, c) => <span key={c}><DeleteBtn label={`Spalte ${c + 1} löschen`} onDelete={() => dropCol(c)} disabled={cols <= 1} /></span>)}
        </div>
      )}
      {head && (
        <div className="wv-table-row head" style={grid}>
          {head.map((cell, c) => (
            <div key={c} className="wv-cell"><InlineEditor compact label={`Kopf ${c + 1}`} parts={cellParts(cell)} onChange={(p) => onChange({ ...node, head: head.map((h, k) => (k === c ? p : h)) })} /></div>
          ))}
        </div>
      )}
      <ArrayEditor<unknown>
        items={rows}
        minItems={1}
        add={[{ key: "row", label: "Zeile hinzufügen", make: newRow }]}
        makeEach={() => ({ $each: "range(1, 3)", as: "k", do: newRow() })}
        onChange={(next) => onChange({ ...node, rows: next })}
        renderItem={(row, r, set) => (
          Array.isArray(row)
            ? <div className="wv-table-row" style={grid}>{row.map((cell, c) => (
              <div key={c} className="wv-cell"><InlineEditor compact label={`Zeile ${r + 1}, Spalte ${c + 1}`} parts={cellParts(cell)} onChange={(p) => set(row.map((x, k) => (k === c ? p : x)))} /></div>
            ))}</div>
            : <p className="wv-muted">(Zeile nicht darstellbar)</p>
        )}
      />
      {eachRows && isExpert(ed.tier) && <p className="wv-help">Eine Zeile mit Wiederholung ist eine Vorlage für mehrere Zeilen. „Zeile hinzufügen“ fügt eine feste Zeile ohne Platzhalter an.</p>}
      {structure && (
        <div className="wv-add">
          <Btn icon onClick={addCol}>Spalte hinzufügen</Btn>
          <Toggle label="Erste Spalte als Kopf" checked={!!node.rowHeads} onChange={(v) => onChange(withKey(node, "rowHeads", v))} />
          {!head && <Btn onClick={() => onChange({ ...node, head: Array.from({ length: cols }, () => [""]) })}>Kopfzeile ergänzen</Btn>}
          {head && <DeleteBtn text="Kopfzeile entfernen" onDelete={() => { const next = { ...node }; delete next.head; onChange(next); }} />}
        </div>
      )}
      <Rest node={node} known={["head", "rows", "rowHeads"]} onChange={onChange} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Ankreuzen, Sortieren, Zuordnen

function ChoiceNode({ node, onChange }: { node: Obj; onChange: (next: Obj) => void }) {
  const ed = useEd();
  const options = Array.isArray(node.options) ? (node.options as unknown[]) : null;
  const answer = Array.isArray(node.answer) ? (node.answer as number[]) : null;
  const multiple = !!node.multiple;
  const group = useId();
  if (!options) {
    return (
      <div className="wv-form">
        <Row label="Optionen" hint="Liste, z. B. {{liste}}"><ExprField label="Optionen" value={node.options} onChange={(v) => onChange({ ...node, options: v })} /></Row>
        <Row label="Richtige" hint="Liste der Nummern ab 0"><ExprField label="Richtige Optionen" value={Array.isArray(node.answer) ? JSON.stringify(node.answer) : node.answer} onChange={(v) => onChange({ ...node, answer: v })} /></Row>
      </div>
    );
  }
  const toggle = (i: number) => {
    const current = answer ?? [];
    const next = multiple ? (current.includes(i) ? current.filter((k) => k !== i) : [...current, i].sort((a, b) => a - b)) : [i];
    onChange({ ...node, answer: next });
  };
  return (
    <div className="wv-form">
      <Row label="Optionen" hint={multiple ? "Haken = richtig" : "Punkt = richtig"} stack>
        <ArrayEditor<unknown>
          items={options}
          plain
          minItems={2}
          add={[{ key: "o", label: "Option hinzufügen", make: () => `Option ${options.length + 1}` }]}
          onChange={(items, map) => onChange(withList({ ...node, options: items, answer: remapValues(answer ?? node.answer, map) }, "mistakes", remapMistakes(node.mistakes, ["option"], map)))}
          renderItem={(option, i, set) => (
            <div className="wv-option">
              {isEach(options[i]) || !answer
                ? <span className="wv-dot" />
                : <input type={multiple ? "checkbox" : "radio"} name={group} checked={answer.includes(i)} disabled={ed.tier === "simple"} aria-label={`Option ${i + 1} ist richtig`} onChange={() => toggle(i)} />}
              <PlaceholderText inline aria-label={`Option ${i + 1}`} value={isStr(option) ? option : String(option ?? "")} locked={ed.tier === "simple"} onChange={set} />
            </div>
          )}
        />
        {!answer && <ExprField label="Richtige Optionen" value={node.answer} onChange={(v) => onChange({ ...node, answer: v })} />}
      </Row>
      {canStructure(ed.tier) && <Row label="Auswahl"><Toggle label="mehrere Antworten möglich" checked={multiple} onChange={(v) => onChange({ ...node, multiple: v || undefined, answer: v ? node.answer : answer ? answer.slice(0, 1) : node.answer })} /></Row>}
      {canStructure(ed.tier) && <ShuffleToggle node={node} onChange={onChange} />}
      {canStructure(ed.tier) && <MistakesEditor owner={node} onChange={onChange} />}
      <Rest node={node} known={["options", "answer", "multiple", "$shuffle", "mistakes"]} onChange={onChange} />
    </div>
  );
}

function SortNode({ node, onChange }: { node: Obj; onChange: (next: Obj) => void }) {
  const ed = useEd();
  const items = Array.isArray(node.items) ? (node.items as unknown[]) : null;
  const answer = Array.isArray(node.answer) ? (node.answer as number[]) : null;
  if (!items) return <GenericFallback node={node} onChange={onChange} />;
  const rank = (i: number) => (answer ? answer.indexOf(i) + 1 : 0);
  const setRank = (i: number, r: number) => {
    if (!answer) return;
    const rest = answer.filter((k) => k !== i);
    rest.splice(r - 1, 0, i);
    onChange({ ...node, answer: rest });
  };
  return (
    <div className="wv-form">
      <Row label="Kärtchen" hint="Platz = richtige Reihenfolge" stack>
        <ArrayEditor<unknown>
          items={items}
          plain
          minItems={2}
          add={[{ key: "i", label: "Kärtchen hinzufügen", make: () => "neu" }]}
          onChange={(next, map) => {
            const added = next.length > items.length && !map;
            onChange(withList({ ...node, items: next, answer: added && answer ? [...answer, next.length - 1] : remapValues(answer ?? node.answer, map) }, "mistakes", remapMistakes(node.mistakes, ["order"], map)));
          }}
          renderItem={(item, i, set) => (
            <div className="wv-option">
              <PlaceholderText inline aria-label={`Kärtchen ${i + 1}`} value={isStr(item) ? item : String(item ?? "")} locked={ed.tier === "simple"} onChange={set} />
              {answer && !isEach(items[i]) && (
                <Select size="sm" aria-label={`Platz von Kärtchen ${i + 1}`} disabled={ed.tier === "simple"} value={rank(i)} onChange={(r) => setRank(i, r)}
                  options={items.map((_, k) => ({ value: k + 1, label: `Platz ${k + 1}` }))} />
              )}
            </div>
          )}
        />
        {!answer && <ExprField label="Reihenfolge (Liste)" value={node.answer} onChange={(v) => onChange({ ...node, answer: v })} />}
      </Row>
      <Row label="Richtung" hint="Hinweis für die Schüler:innen"><PlaceholderText inline aria-label="Richtung" value={isStr(node.direction) ? node.direction : ""} locked={ed.tier === "simple"} onChange={(v) => onChange({ ...node, direction: v })} placeholder="aufsteigend" /></Row>
      {canStructure(ed.tier) && <ShuffleToggle node={node} onChange={onChange} />}
      {canStructure(ed.tier) && <MistakesEditor owner={node} onChange={onChange} />}
      <Rest node={node} known={["items", "answer", "direction", "$shuffle", "mistakes"]} onChange={onChange} />
    </div>
  );
}

function MatchNode({ node, onChange }: { node: Obj; onChange: (next: Obj) => void }) {
  const ed = useEd();
  const left = Array.isArray(node.left) ? (node.left as unknown[]) : null;
  const right = Array.isArray(node.right) ? (node.right as unknown[]) : null;
  const answer = Array.isArray(node.answer) ? (node.answer as number[]) : null;
  if (!left || !right) return <GenericFallback node={node} onChange={onChange} />;
  const text = (v: unknown) => (isStr(v) ? v : String(v ?? ""));
  return (
    <div className="wv-form">
      <Row label="Rechte Seite" stack>
        <ArrayEditor<unknown>
          items={right}
          plain
          minItems={1}
          add={[{ key: "r", label: "Rechts hinzufügen", make: () => "neu" }]}
          onChange={(next, map) => onChange(withList({ ...node, right: next, answer: remapValues(answer ?? node.answer, map) }, "mistakes", remapMistakes(node.mistakes, ["right"], map)))}
          renderItem={(item, i, set) => <PlaceholderText inline aria-label={`Rechts ${i + 1}`} value={text(item)} locked={ed.tier === "simple"} onChange={set} />}
        />
      </Row>
      <Row label="Linke Seite" hint="gehört zu …" stack>
        <ArrayEditor<unknown>
          items={left}
          plain
          minItems={1}
          add={[{ key: "l", label: "Links hinzufügen", make: () => "neu" }]}
          onChange={(next, map) => {
            const added = next.length > left.length && !map;
            onChange(withList({ ...node, left: next, answer: added && answer ? [...answer, 0] : remapPositions(answer ?? node.answer, map) }, "mistakes", remapMistakes(node.mistakes, ["left"], map)));
          }}
          renderItem={(item, i, set) => (
            <div className="wv-option">
              <PlaceholderText inline aria-label={`Links ${i + 1}`} value={text(item)} locked={ed.tier === "simple"} onChange={set} />
              <span className="wv-arrow" aria-hidden="true">→</span>
              {answer && <Select size="sm" aria-label={`Zu Links ${i + 1} gehört`} disabled={ed.tier === "simple"} value={typeof answer[i] === "number" ? answer[i] : 0}
                onChange={(v) => onChange({ ...node, answer: answer.map((a, k) => (k === i ? v : a)) })}
                options={right.map((r, k) => ({ value: k, label: text(r) || `Rechts ${k + 1}` }))} />}
            </div>
          )}
        />
        {!answer && <ExprField label="Zuordnung (Liste)" value={node.answer} onChange={(v) => onChange({ ...node, answer: v })} />}
      </Row>
      {canStructure(ed.tier) && <ShuffleToggle node={node} onChange={onChange} />}
      {canStructure(ed.tier) && <MistakesEditor owner={node} onChange={onChange} />}
      <Rest node={node} known={["left", "right", "answer", "$shuffle", "mistakes"]} onChange={onChange} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Bild

function ImageNode({ node, onChange }: { node: Obj; onChange: (next: Obj) => void }) {
  const ed = useEd();
  const src = isStr(node.src) ? node.src : "";
  const structure = canStructure(ed.tier);
  return (
    <div className="wv-form">
      {src.startsWith("/api/") ? <img className="wv-thumb" src={src} alt={isStr(node.alt) ? node.alt : ""} /> : <p className="wv-muted">{src ? src : "Noch kein Bild gewählt."}</p>}
      {structure && <PickImage onPick={(s, a) => onChange({ ...node, src: s, alt: isStr(node.alt) && node.alt ? node.alt : a })} />}
      <Row label="Beschreibung" hint="für Vorlesen und wenn das Bild fehlt"><PlaceholderText multiline aria-label="Bildbeschreibung" value={isStr(node.alt) ? node.alt : ""} onChange={(v) => onChange({ ...node, alt: v })} /></Row>
      <Row label="Unterschrift"><PlaceholderText aria-label="Bildunterschrift" value={isStr(node.caption) ? node.caption : ""} onChange={(v) => onChange(withKey(node, "caption", v))} /></Row>
      {structure && <Row label="Breite" hint="in Pixeln"><ExprField number noSuggest noPreview label="Breite" value={node.width} onChange={(v) => onChange(withKey(node, "width", v))} placeholder="360" /></Row>}
      {structure && <Row label="Ausrichtung">
        <div className="seg" role="group" aria-label="Ausrichtung des Bildes">
          {([["left", "Links"], ["center", "Mitte"], ["right", "Rechts"]] as const).map(([value, label]) => {
            const on = (isStr(node.align) ? node.align : "left") === value;
            return <button key={value} type="button" className={on ? "on" : ""} aria-pressed={on} onClick={() => onChange(withKey(node, "align", value === "left" ? undefined : value))}>{label}</button>;
          })}
        </div>
      </Row>}
      {structure && <Toggle checked={node.frame !== false} onChange={(v) => { const { frame: _frame, ...rest } = node; onChange(v ? rest : { ...rest, frame: false }); }} label="Rahmen und weißer Grund" hint="aus bei freigestellten Bildern mit transparentem Hintergrund" />}
      <Rest node={node} known={["src", "alt", "caption", "width", "align", "frame"]} onChange={onChange} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Zahlenstrahl

function NumberlineNode({ node, onChange }: { node: Obj; onChange: (next: Obj) => void }) {
  const ed = useEd();
  const line = isObj(node.line) ? node.line : {};
  const setLine = (k: string, v: unknown) => onChange({ ...node, line: { ...line, [k]: v } });
  const marks = Array.isArray(node.marks) ? (node.marks as Obj[]) : [];
  const dashed = Array.isArray(node.dashed) ? (node.dashed as unknown[]) : [];
  const labelGaps = Array.isArray(node.labelGaps) ? (node.labelGaps as Obj[]) : [];
  const structure = canStructure(ed.tier);
  if (!structure) return <GenericSummary node={node} />;
  return (
    <div className="wv-form">
      <div className="wv-fourcols">
        {([["start", "Anfang"], ["end", "Ende"], ["step", "Strichabstand"], ["labelEvery", "Zahl alle"]] as const).map(([k, name]) => (
          <label key={k} className="wv-mini"><span>{name}</span><ExprField number noSuggest label={name} value={line[k]} onChange={(v) => setLine(k, v)} /></label>
        ))}
      </div>
      <Row label="Einheit"><TextField label="Einheit" width={120} value={isStr(node.unit) ? node.unit : ""} onChange={(v) => onChange(withKey(node, "unit", v))} placeholder="z. B. kg" /></Row>
      <Row label="Marken" hint="Buchstabe über dem Strahl" stack>
        <ArrayEditor<Obj> items={marks} plain structure empty="Keine Marken." add={[{ key: "m", label: "Marke", make: () => ({ value: 0, label: "A" }) }]}
          onChange={(next) => onChange(withKey(node, "marks", next.length ? next : undefined))}
          renderItem={(m, _i, set) => (
            <div className="wv-inline-fields"><label className="wv-mini"><span>bei</span><ExprField number noSuggest label="Marke bei" value={m.value} onChange={(v) => set({ ...m, value: v })} /></label>
              <label className="wv-mini"><span>Name</span><PlaceholderText inline aria-label="Name der Marke" value={isStr(m.label) ? m.label : ""} onChange={(v) => set({ ...m, label: v })} /></label></div>
          )} />
      </Row>
      <Row label="Hilfslinien" hint="gestrichelt bei …" stack>
        <ArrayEditor<unknown> items={dashed} plain structure empty="Keine Hilfslinien." add={[{ key: "d", label: "Hilfslinie", make: () => 0 }]}
          onChange={(next) => onChange(withKey(node, "dashed", next.length ? next : undefined))}
          renderItem={(v, _i, set) => <ExprField number noSuggest label="Hilfslinie bei" value={v} onChange={set} />} />
      </Row>
      <Row label="Zahl eintragen" hint="Felder unter Marken" stack>
        <ArrayEditor<Obj> items={labelGaps} plain structure empty="Keine Felder." add={[{ key: "g", label: "Feld unter einer Marke", make: () => ({ value: 5, label: "A", gap: newPart("number") }) }]}
          onChange={(next) => onChange(withKey(node, "labelGaps", next.length ? next : undefined))}
          renderItem={(g, _i, set) => (
            <div className="wv-inline-fields"><label className="wv-mini"><span>bei</span><ExprField number noSuggest label="Feld bei" value={g.value} onChange={(v) => set({ ...g, value: v })} /></label>
              <label className="wv-mini"><span>Name</span><PlaceholderText inline aria-label="Name" value={isStr(g.label) ? g.label : ""} onChange={(v) => set({ ...g, label: v })} /></label>
              {isObj(g.gap) && <PartChip part={g.gap} onChange={(next) => set({ ...g, gap: next })} />}</div>
          )} />
      </Row>
      <Row label="Punkt setzen" hint="Schüler:in tippt auf den Strahl">
        {isObj(node.point)
          ? <div className="wv-inline-fields"><PartChip part={node.point} onChange={(next) => onChange({ ...node, point: next })} /><DeleteBtn text="Entfernen" onDelete={() => { const next = { ...node }; delete next.point; onChange(next); }} /></div>
          : <Btn icon onClick={() => onChange({ ...node, point: { gap: "point", answer: 0, tolerance: 0 } })}>Punkt setzen lassen</Btn>}
      </Row>
      <Rest node={node} known={["line", "unit", "marks", "dashed", "labelGaps", "point"]} onChange={onChange} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Säulendiagramm

function BarsNode({ node, onChange }: { node: Obj; onChange: (next: Obj) => void }) {
  const ed = useEd();
  const labels = Array.isArray(node.labels) ? (node.labels as unknown[]) : null;
  const values = Array.isArray(node.values) ? (node.values as unknown[]) : null;
  if (!labels || !values) return <GenericFallback node={node} onChange={onChange} />;
  const structure = canStructure(ed.tier);
  return (
    <div className="wv-form">
      <Row label="Titel"><PlaceholderText aria-label="Titel" value={isStr(node.title) ? node.title : ""} onChange={(v) => onChange(withKey(node, "title", v))} /></Row>
      <Row label="Säulen" hint="Name und Höhe" stack>
        <ArrayEditor<unknown>
          items={labels}
          plain
          minItems={1}
          add={[{ key: "b", label: "Säule hinzufügen", make: () => "neu" }]}
          onChange={(next, map) => {
            const added = next.length > labels.length && !map;
            onChange({ ...node, labels: next, values: added ? [...values, 1] : remapPositions(values, map) });
          }}
          renderItem={(label, i, set) => {
            const value = values[i];
            const pull = isObj(value) && value.gap === "bar";
            return (
              <div className="wv-inline-fields">
                <PlaceholderText inline aria-label={`Name der Säule ${i + 1}`} value={isStr(label) ? label : String(label ?? "")} onChange={set} />
                {pull
                  ? <PartChip part={value as Obj} onChange={(next) => onChange({ ...node, values: values.map((x, k) => (k === i ? next : x)) })} />
                  : <ExprField number noSuggest label={`Höhe der Säule ${i + 1}`} value={value} onChange={(v) => onChange({ ...node, values: values.map((x, k) => (k === i ? v : x)) })} />}
                {structure && <Toggle label="Schüler:in zieht" checked={pull} onChange={(on) => onChange({ ...node, values: values.map((x, k) => (k === i ? (on ? { gap: "bar", answer: isObj(x) ? x.answer : x } : isObj(x) ? x.answer : x) : x)) })} />}
              </div>
            );
          }}
        />
      </Row>
      {structure && (
        <>
          <Row label="Ausrichtung"><Select size="sm" aria-label="Ausrichtung" value={node.orientation === "horizontal" ? "horizontal" : "vertical"} onChange={(v) => onChange({ ...node, orientation: v })} options={[{ value: "vertical", label: "senkrecht" }, { value: "horizontal", label: "waagerecht" }]} /></Row>
          <div className="wv-fourcols">
            <label className="wv-mini"><span>Achsenschritt</span><ExprField number noSuggest label="Achsenschritt" value={node.axisStep} onChange={(v) => onChange({ ...node, axisStep: v })} /></label>
            <label className="wv-mini"><span>Obergrenze</span><ExprField number noSuggest label="Obergrenze" value={node.max} onChange={(v) => onChange({ ...node, max: v })} /></label>
            <label className="wv-mini"><span>Einheit</span><TextField label="Einheit" value={isStr(node.unit) ? node.unit : ""} onChange={(v) => onChange(withKey(node, "unit", v))} /></label>
          </div>
        </>
      )}
      <Rest node={node} known={["title", "labels", "values", "orientation", "axisStep", "max", "unit"]} onChange={onChange} />
    </div>
  );
}

