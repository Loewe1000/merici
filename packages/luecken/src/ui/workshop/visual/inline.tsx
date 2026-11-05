// Text mit Feldern („parts“): Textstücke direkt bearbeiten, Felder als Kästchen mit Eigenschaften-Fenster.
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DeleteBtn, IconBtn, MenuButton, Popover } from "./fields";
import { gapLabel, NEW_KINDS, newPart, PartForm } from "./gaps";
import { ArrayEditor, isEach } from "./list";
import { PlaceholderText } from "./PlaceholderText";
import { canStructure, filledText, isObj, isStr, useEd, type Obj } from "./util";

/** Ein Feld (oder Bruch/Potenz) als Kästchen im Text; Klick öffnet die Eigenschaften */
export function PartChip({ part, onChange, onRemove, onMove, prefix }: { part: Obj; onChange: (next: Obj) => void; onRemove?: () => void; onMove?: (by: -1 | 1) => void; /** z. B. „Feld 0: “, bei Formeln die Nummer der Lücke */ prefix?: string }) {
  const ed = useEd();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const raw = (prefix ?? "") + gapLabel(part);
  // Platzhalter in der Beschriftung („Antwort {{x}}“) zeigen den Beispielwert, die Rechnung steht im Tooltip
  const filled = raw.includes("{{") ? filledText(raw, ed.env) : null;
  // „Antwort: 27 (Beispiel)“ – ohne Doppelpunkt las sich der Beispielwert wie eine laufende Nummer („Antwort 27“)
  const label = filled !== null ? `${filled} (Beispiel)` : raw;
  if (ed.tier === "simple") {
    return <span className="wv-gap static" title="Das Feld lässt sich ab der Stufe „Mittel“ ändern">☐ <span>{filled !== null ? label : `(${label})`}</span></span>;
  }
  const title = isObj(part.frac) ? "Bruch" : isObj(part.pow) ? "Potenz" : "Feld";
  return (
    <span className="wv-gap-wrap">
      <button type="button" ref={button} className={"wv-gap" + (open ? " open" : "")} aria-haspopup="dialog" aria-expanded={open} title={filled !== null ? `${raw} (Beispiel: ${filled})` : undefined} onClick={() => setOpen(!open)}>☐ <span>{label}</span></button>
      {open && (
        <Popover title={`${title}, Eigenschaften`} onClose={() => setOpen(false)} opener={button}>
          <PartForm part={part} onChange={onChange} />
          <div className="wv-pop-foot">
            {onMove && <IconBtn icon={<ChevronLeft size={16} aria-hidden="true" />} label="Im Text nach links" onClick={() => onMove(-1)} />}
            {onMove && <IconBtn icon={<ChevronRight size={16} aria-hidden="true" />} label="Im Text nach rechts" onClick={() => onMove(1)} />}
            {onRemove && <DeleteBtn text="Feld entfernen" onDelete={() => { setOpen(false); onRemove(); }} />}
            <button type="button" className="wv-btn primary" onClick={() => setOpen(false)}>Fertig</button>
          </div>
        </Popover>
      )}
    </span>
  );
}

/** Menü „Feld einfügen“ */
export function InsertMenu({ onInsert, short }: { onInsert: (part: Obj) => void; short?: boolean }) {
  return <MenuButton label={short ? "Feld" : "Feld einfügen"} items={NEW_KINDS.map((k) => ({ key: k.key, label: k.label, hint: k.hint, onPick: () => onInsert(newPart(k.key)) }))} />;
}

type Slot = { kind: "str"; index: number; virtual: boolean } | { kind: "part"; index: number };

export function InlineEditor({ parts, onChange, label, compact }: { parts: unknown[]; onChange: (next: unknown[]) => void; label: string; compact?: boolean }) {
  const ed = useEd();
  const structure = canStructure(ed.tier);
  const caret = useRef<{ slot: number; pos: number } | null>(null);
  const slots: Slot[] = [];
  parts.forEach((part, index) => {
    const isText = isStr(part) || (isObj(part) && "bold" in part);
    if (!isText && structure && (slots.length === 0 || slots[slots.length - 1].kind === "part")) slots.push({ kind: "str", index, virtual: true });
    slots.push(isText ? { kind: "str", index, virtual: false } : { kind: "part", index });
  });
  if (structure && parts.length && slots[slots.length - 1].kind === "part") slots.push({ kind: "str", index: parts.length, virtual: true });
  if (!parts.length) slots.push({ kind: "str", index: 0, virtual: true });

  const setPart = (i: number, next: unknown) => onChange(parts.map((p, k) => (k === i ? next : p)));
  const insert = (part: Obj) => {
    const at = caret.current;
    const slot = at ? slots[at.slot] : undefined;
    const real = slot && slot.kind === "str" && !slot.virtual ? parts[slot.index] : undefined;
    if (slot && isStr(real)) {
      const pos = Math.min(at!.pos, real.length);
      const next = parts.slice();
      next.splice(slot.index, 1, real.slice(0, pos), part, real.slice(pos));
      onChange(next);
    } else if (slot && slot.kind === "str" && slot.virtual) {
      const next = parts.slice(); next.splice(slot.index, 0, part); onChange(next);
    } else onChange([...parts, part]);
    caret.current = null;
  };
  const moveChip = (i: number, by: -1 | 1) => {
    // über benachbarte Textstücke hinweg: mit dem Nachbarn tauschen
    const to = i + by;
    if (to < 0 || to >= parts.length) return;
    const next = parts.slice(); [next[i], next[to]] = [next[to], next[i]]; onChange(next);
  };

  return (
    <div className={"wv-inline" + (compact ? " compact" : "")} role="group" aria-label={label}>
      <div className="wv-inline-flow">
        {slots.map((slot, k) => {
          if (slot.kind === "part") {
            const part = parts[slot.index];
            if (isEach(part)) return <EachPartBox key={k} part={part} index={slot.index} setPart={setPart} />;
            if (!isObj(part)) return <span key={k} className="wv-gap static">?</span>;
            return <PartChip key={k} part={part} onChange={(next) => setPart(slot.index, next)} onRemove={() => onChange(parts.filter((_, n) => n !== slot.index))} onMove={(by) => moveChip(slot.index, by)} />;
          }
          // kompakt (Tabellenzelle): leere Textfelder vor/nach einem Feld weglassen – sonst sitzen leere Kästchen über und unter dem Chip
          if (compact && slot.virtual && parts.length > 0) return null;
          const part = slot.virtual ? "" : parts[slot.index];
          const text = isStr(part) ? part : isObj(part) && isStr(part.bold) ? part.bold : "";
          const bold = isObj(part);
          return (
            <PlaceholderText
              key={k}
              inline
              bold={bold}
              locked={ed.tier === "simple"}
              aria-label={label}
              value={text}
              placeholder={slot.virtual && parts.length === 0 ? "Text eingeben …" : undefined}
              onCaret={(pos) => { caret.current = { slot: k, pos }; }}
              onChange={(value) => {
                if (slot.virtual) { const next = parts.slice(); next.splice(slot.index, 0, value); onChange(next); }
                else setPart(slot.index, bold ? { ...(part as Obj), bold: value } : value);
              }}
            />
          );
        })}
      </div>
      {structure && !ed.noGaps && (
        <div className="wv-inline-tools"><InsertMenu onInsert={insert} short={compact} /></div>
      )}
    </div>
  );
}

/** Wiederholter Teil in einer Zeile: $each mit do = Textstück oder Feld */
function EachPartBox({ part, index, setPart }: { part: Obj & { $each: string; do: unknown }; index: number; setPart: (i: number, v: unknown) => void }) {
  return (
    <span className="wv-each-part">
      <ArrayEditor<unknown>
        items={[part]}
        structure={false}
        plain
        onChange={(items) => setPart(index, items[0])}
        renderItem={(item, _i, set) => isObj(item)
          ? <PartChip part={item} onChange={set} />
          : <PlaceholderText inline value={isStr(item) ? item : ""} onChange={set} />}
      />
    </span>
  );
}

