// Listen im Editor: Einträge hinzufügen, löschen, duplizieren, verschieben (Pfeil-Knöpfe) – und Wiederholungen ($each).
import { useMemo, useRef, type ReactNode } from "react";
import { Repeat } from "lucide-react";
import { Btn, CopyBtn, DeleteBtn, DownBtn, ExprField, MenuButton, Row, TextField, UpBtn } from "./fields";
import { canStructure, eachScope, EdContext, isExpert, isObj, mapDuplicate, mapMove, mapRemove, useEd, withKey, type IndexMap, type Obj } from "./util";

export interface AddSpec<T> { key: string; label: string; hint?: string; make: () => T }

export function isEach(value: unknown): value is Obj & { $each: string; as?: string; do: unknown } {
  return isObj(value) && "$each" in value;
}

interface ArrayEditorProps<T> {
  items: T[];
  onChange: (items: T[], map?: IndexMap) => void;
  renderItem: (item: T, index: number, set: (next: T) => void) => ReactNode;
  /** Neue Einträge (ein Eintrag = ein Knopf, mehrere = Menü) */
  add?: AddSpec<T>[];
  addLabel?: string;
  /** Weitere Möglichkeiten zum Hinzufügen: eigenes Menü neben dem Knopf (z. B. „Weitere Darstellungen“) */
  addMore?: { label: string; items: AddSpec<T>[] };
  /** Vorlage für eine Wiederholung ($each, nur Experte): do = Inhalt */
  makeEach?: () => T;
  minItems?: number;
  /** Strukturänderungen erlaubt (sonst nur die Einträge selbst bearbeiten) */
  structure?: boolean;
  /** Kopf über dem Eintrag ("Schritt 2") */
  title?: (index: number) => ReactNode;
  className?: string;
  empty?: ReactNode;
  /** Liste ohne Rahmen je Eintrag */
  plain?: boolean;
  /** Name eines Eintrags für die Beschriftung der Knöpfe („Option 2 löschen“) */
  itemName?: string;
}

export function ArrayEditor<T>({ items, onChange, renderItem, add, addMore, addLabel, makeEach, minItems = 0, structure, title, className = "", empty, plain, itemName = "Eintrag" }: ArrayEditorProps<T>) {
  const ed = useEd();
  const can = structure ?? canStructure(ed.tier);
  // Stabile Setzer je Position: unveränderte Einträge bekommen dieselben Eigenschaften und können sich das Neuzeichnen sparen
  const latest = useRef({ items, onChange });
  latest.current = { items, onChange };
  const setters = useRef(new Map<number, (next: T) => void>());
  const setAt = (i: number, next: T) => latest.current.onChange(latest.current.items.map((item, k) => (k === i ? next : item)));
  const setter = (i: number) => {
    let fn = setters.current.get(i);
    if (!fn) { fn = (next: T) => setAt(i, next); setters.current.set(i, fn); }
    return fn;
  };
  const move = (i: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const next = items.slice(); const [item] = next.splice(i, 1); next.splice(to, 0, item);
    onChange(next, mapMove(i, to));
  };
  return (
    <div className={"wv-list " + className}>
      {items.length === 0 && empty && <p className="wv-empty">{empty}</p>}
      {items.map((item, i) => {
        const each = isEach(item) ? item : null;
        const body = each
          ? <EachBox spec={each} editable={isExpert(ed.tier)} onChange={(next) => setAt(i, next as T)} render={(inner, set) => renderItem(inner as T, i, set as (n: T) => void)} />
          : renderItem(item, i, setter(i));
        return (
          <div key={i} className={"wv-item" + (plain ? " plain" : "")}>
            <div className="wv-item-main">
              {title && <div className="wv-item-title">{title(i)}</div>}
              {body}
            </div>
            {can && (
              <div className="wv-item-tools">
                <UpBtn label={`${itemName} ${i + 1} nach oben`} onClick={() => move(i, i - 1)} disabled={i === 0} />
                <DownBtn label={`${itemName} ${i + 1} nach unten`} onClick={() => move(i, i + 1)} disabled={i === items.length - 1} />
                <CopyBtn label={`${itemName} ${i + 1} duplizieren`} onClick={() => { const next = items.slice(); next.splice(i + 1, 0, JSON.parse(JSON.stringify(item))); onChange(next, mapDuplicate(i)); }} />
                <DeleteBtn label={`${itemName} ${i + 1} löschen`} onDelete={() => onChange(items.filter((_, k) => k !== i), mapRemove(i))} disabled={items.length <= minItems} />
              </div>
            )}
          </div>
        );
      })}
      {can && (add?.length || addMore || makeEach) && (
        <div className="wv-add">
          {add && add.length === 1 && <Btn icon onClick={() => onChange([...items, add[0].make()])}>{addLabel ?? add[0].label}</Btn>}
          {add && add.length > 1 && <MenuButton label={addLabel ?? "Hinzufügen"} items={add.map((a) => ({ key: a.key, label: a.label, hint: a.hint, onPick: () => onChange([...items, a.make()]) }))} />}
          {addMore && <MenuButton label={addMore.label} icon={false} items={addMore.items.map((a) => ({ key: a.key, label: a.label, hint: a.hint, onPick: () => onChange([...items, a.make()]) }))} />}
          {makeEach && isExpert(ed.tier) && <Btn onClick={() => onChange([...items, makeEach()])}><Repeat size={15} aria-hidden="true" /> Wiederholung</Btn>}
        </div>
      )}
    </div>
  );
}

/** Wiederholung: „Für jedes k in range(1, n): …“ */
export function EachBox({ spec, editable, onChange, render }: { spec: Obj & { $each: string; as?: string; do: unknown }; editable: boolean; onChange: (next: Obj) => void; render: (inner: unknown, set: (next: unknown) => void) => ReactNode }) {
  const ed = useEd();
  const scoped = useMemo(() => eachScope(ed, spec.$each, spec.as ?? "it"), [ed, spec.$each, spec.as]);
  return (
    <div className="wv-each">
      <div className="wv-each-head">
        <Repeat size={15} aria-hidden="true" />
        <span>Wiederholen für jedes</span>
        {editable ? <TextField label="Name des Elements" value={spec.as ?? ""} placeholder="k" onChange={(v) => onChange(withKey(spec, "as", v))} mono width={72} /> : <code>{spec.as ?? "it"}</code>}
        <span>aus der Liste</span>
        {editable
          ? <ExprField mode="raw" label="Liste, z. B. range(1, n)" value={spec.$each} onChange={(v) => onChange({ ...spec, $each: String(v) })} placeholder="range(1, n)" />
          : <code>{spec.$each}</code>}
      </div>
      {editable && <p className="wv-help">Im Inhalt stehen <code>{`{{${spec.as ?? "it"}}}`}</code> (das Element) und <code>{"{{i}}"}</code> (die Nummer, ab 0).</p>}
      <EdContext.Provider value={scoped}>{render(spec.do, (next) => onChange({ ...spec, do: next }))}</EdContext.Provider>
    </div>
  );
}

/** Bedingung „nur wenn …“ ($if) an einem Objekt (Experte) */
export function CondBar({ value, onChange, what = "Dieser Teil" }: { value: Obj; onChange: (next: Obj) => void; what?: string }) {
  const ed = useEd();
  if (!isExpert(ed.tier)) {
    return typeof value.$if === "string" ? <p className="wv-cond-ro">Nur wenn <code>{value.$if}</code></p> : null;
  }
  if (typeof value.$if !== "string") {
    return <button type="button" className="wv-link" onClick={() => onChange({ ...value, $if: "" })}>+ nur wenn …</button>;
  }
  return (
    <Row label="Nur wenn" hint={`${what} entfällt, wenn falsch`}>
      <div className="wv-inline-fields">
        <ExprField mode="raw" label="Bedingung" value={value.$if} placeholder="z. B. p != 50" onChange={(v) => onChange({ ...value, $if: String(v) })} />
        <DeleteBtn label="Bedingung entfernen" onDelete={() => { const next = { ...value }; delete next.$if; onChange(next); }} />
      </div>
    </Row>
  );
}
