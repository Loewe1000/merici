// Zufallswerte: Variablen (mit einfachen Bausteinen), Bedingungen und Stufen einer Vorlage.
import { useMemo, useState, type ReactNode } from "react";
import { Select } from "@schule/kern/src/ui/Select";
import { FUNCTION_HELP, evaluate, type Env, type Value } from "../../../content/workshop/expr";
import type { VarDefs, WorkshopTemplate, TemplateLevel } from "../../../content/workshop/template";
import { Btn, DeleteBtn, DownBtn, ExprField, MenuButton, TextField, UpBtn } from "./fields";
import { ArrayEditor } from "./list";
import { EdContext, isExpert, loopNames, moveInRecord, renameVariable, showValue, useEd, useStableEnv, varNameProblem, type Ed, type Tier } from "./util";

interface VarsEditorProps {
  template: WorkshopTemplate;
  onChange: (template: WorkshopTemplate) => void;
  tier: Tier;
  sampleEnv: Map<string, unknown> | null;
}

// ---------------------------------------------------------------------------
// Bausteine: Ausdruck ⇄ einfache Beschreibung

function splitArgs(src: string): string[] {
  const out: string[] = []; let depth = 0; let quote = ""; let cur = "";
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quote) { cur += ch; if (ch === "\\") { cur += src[++i] ?? ""; } else if (ch === quote) quote = ""; continue; }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if ("([".includes(ch)) depth++;
    if (")]".includes(ch)) depth--;
    if (ch === "," && depth === 0) { out.push(cur.trim()); cur = ""; continue; }
    cur += ch;
  }
  if (cur.trim() || out.length) out.push(cur.trim());
  return out;
}

/** Argumente von name( … ), wenn der ganze Ausdruck genau dieser Aufruf ist */
function callArgs(src: string, name: string): string[] | null {
  // Variablen dürfen feste Zahlen sein ("a": 5) – nicht nur Text
  const t = String(src).trim();
  if (!t.startsWith(name + "(") || !t.endsWith(")")) return null;
  const inner = t.slice(name.length + 1, -1);
  let depth = 0; let quote = "";
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (quote) { if (ch === "\\") i++; else if (ch === quote) quote = ""; continue; }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(") depth++;
    else if (ch === ")") { depth--; if (depth < 0) return null; }
  }
  return depth === 0 ? splitArgs(inner) : null;
}

type Block = { kind: "int"; a: string; b: string; s: string } | { kind: "pick"; items: string[] } | { kind: "text"; items: string[] } | { kind: "expr"; src: string };
const unquote = (s: string) => s.slice(1, -1).replace(/\\(.)/g, "$1");
const quoted = (s: string) => /^"(?:[^"\\]|\\.)*"$|^'(?:[^'\\]|\\.)*'$/.test(s);

function parseBlock(raw: string): Block {
  const src = String(raw);
  const r = callArgs(src, "randint");
  if (r && (r.length === 2 || r.length === 3)) return { kind: "int", a: r[0], b: r[1], s: r[2] ?? "" };
  const p = callArgs(src, "pick");
  if (p && p.length) return p.every(quoted) ? { kind: "text", items: p.map(unquote) } : { kind: "pick", items: p };
  return { kind: "expr", src };
}
const q = (s: string) => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
function blockSource(b: Block): string {
  switch (b.kind) {
    case "int": return `randint(${b.a}, ${b.b}${b.s.trim() ? `, ${b.s}` : ""})`;
    case "pick": return `pick(${b.items.join(", ")})`;
    case "text": return `pick(${b.items.map(q).join(", ")})`;
    case "expr": return b.src;
  }
}

const KIND_OPTIONS = [
  { value: "int", label: "ganze Zahl von … bis …" },
  { value: "pick", label: "eine von: …" },
  { value: "text", label: "Text aus Liste" },
  { value: "expr", label: "berechnet (Rechnung)" },
];

function VarBuilder({ src, onChange, label }: { src: string; onChange: (src: string) => void; label: string }) {
  const ed = useEd();
  // „berechnet“ ist eine bewusst gewählte Art: sie bleibt, auch wenn der Text wie randint(…)/pick(…) aussieht
  const [forceExpr, setForceExpr] = useState(false);
  const parsed = parseBlock(src);
  const block: Block = forceExpr ? { kind: "expr", src } : parsed;
  const set = (b: Block) => onChange(blockSource(b));
  const switchKind = (kind: string) => {
    if (kind === block.kind) return;
    setForceExpr(kind === "expr");
    if (kind === "int") set({ kind: "int", a: "1", b: "10", s: "" });
    else if (kind === "pick") set({ kind: "pick", items: ["1", "2", "3"] });
    else if (kind === "text") set({ kind: "text", items: ["A", "B"] });
    else onChange(src || "1");
  };
  if (isExpert(ed.tier)) return <RawExpr src={src} onChange={onChange} label={label} />;
  return (
    <div className="wv-builder">
      <Select size="sm" aria-label={`${label}: Art`} value={block.kind} onChange={switchKind} options={KIND_OPTIONS} />
      {block.kind === "int" && (
        <div className="wv-inline-fields">
          <label className="wv-mini"><span>von</span><ExprField mode="raw" noPreview reserve label="von" value={block.a} onChange={(v) => set({ ...block, a: String(v) })} /></label>
          <label className="wv-mini"><span>bis</span><ExprField mode="raw" noPreview reserve label="bis" value={block.b} onChange={(v) => set({ ...block, b: String(v) })} /></label>
          <label className="wv-mini"><span>Schritt (optional)</span><ExprField mode="raw" noPreview reserve label="Schritt" value={block.s} placeholder="1" onChange={(v) => set({ ...block, s: String(v) })} /></label>
        </div>
      )}
      {(block.kind === "pick" || block.kind === "text") && (
        <ArrayEditor<string> items={block.items} plain structure minItems={1} add={[{ key: "i", label: block.kind === "text" ? "Text hinzufügen" : "Wert hinzufügen", make: () => (block.kind === "text" ? "neu" : "0") }]}
          onChange={(items) => set({ ...block, items })}
          renderItem={(item, i, setItem) => block.kind === "text"
            ? <TextField label={`Text ${i + 1}`} value={item} onChange={setItem} />
            : <ExprField mode="raw" noPreview label={`Wert ${i + 1}`} value={item} onChange={(v) => setItem(String(v))} />} />
      )}
      {block.kind === "expr" && <RawExpr src={src} onChange={onChange} label={label} />}
    </div>
  );
}

function RawExpr({ src, onChange, label }: { src: string; onChange: (src: string) => void; label: string }) {
  return <ExprField mode="raw" mono area noPreview label={label} value={src} placeholder="z. B. G * p / 100 (Rechnung)" onChange={(v) => onChange(String(v))} />;
}


// ---------------------------------------------------------------------------

/** Eine Variable sieht nur die Variablen davor: Vorschläge, Prüfung und Beispielwerte beschränken sich darauf */
function VarScope({ visible, children }: { visible: string[]; children: ReactNode }) {
  const outer = useEd();
  const key = visible.join("\u0001");
  const ed = useMemo<Ed>(() => {
    const allowed = new Set(["level", "i", ...visible]);
    const env = outer.env ? (new Map([...outer.env].filter(([k]) => allowed.has(k))) as Env) : null;
    return { ...outer, env, names: ["level", ...visible] };
  }, [outer, key]);
  return <EdContext.Provider value={ed}>{children}</EdContext.Provider>;
}

const sampleText = (env: Map<string, unknown> | null, name: string) => (env && env.has(name) ? showValue(env.get(name) as Value) : null);
const mutate = (template: WorkshopTemplate, fn: (t: WorkshopTemplate) => void): WorkshopTemplate => { const next = JSON.parse(JSON.stringify(template)) as WorkshopTemplate; fn(next); return next; };

export function VarsEditor({ template, onChange, tier, sampleEnv }: VarsEditorProps) {
  const levelKeys = Object.keys(template.levels ?? {}).sort() as ("1" | "2" | "3")[];
  // Schlüssel mit „//“ sind Kommentare, keine Variablen
  const isComment = (key: string) => key.startsWith("//");
  const allKeys = [...new Set([...Object.keys(template.vars ?? {}), ...levelKeys.flatMap((k) => Object.keys(template.levels[k]?.vars ?? {}).filter((n) => !isComment(n)))])];
  const names = allKeys.filter((k) => !isComment(k));
  /**
   * Reihenfolge, in der eine Stufe ihre Variablen zieht (wie drawVars): gemeinsame Variablen, eigene Werte der Stufe an deren
   * Stelle, danach die Variablen nur dieser Stufe. Eine Variable sieht nur die davor – je Stufe, nicht in der gemeinsamen Liste
   * (sonst galt „u“ in Stufe 2 als unbekannt, nur weil „y6“ zuerst in Stufe 1 vorkommt).
   */
  const sharedNames = Object.keys(template.vars ?? {}).filter((k) => !isComment(k));
  const levelOrder = (k: "1" | "2" | "3") => [...sharedNames, ...Object.keys(template.levels[k]?.vars ?? {}).filter((n) => !isComment(n) && !sharedNames.includes(n))];
  const before = (list: string[], name: string) => (list.includes(name) ? list.slice(0, list.indexOf(name)) : list);
  const env = useStableEnv(sampleEnv as Env | null);
  const namesKey = names.join("\u0001");
  const ed: Ed = useMemo(() => ({ tier, level: 1, env, names: ["level", ...(namesKey ? namesKey.split("\u0001") : [])] }), [tier, env, namesKey]);
  const expert = isExpert(tier);
  const editable = tier !== "simple";
  const [help, setHelp] = useState(false);

  const setShared = (name: string, src: string) => onChange(mutate(template, (t) => { t.vars = { ...(t.vars ?? {}), [name]: src }; }));
  const setLevelVar = (k: "1" | "2" | "3", name: string, src: string | null) => onChange(mutate(template, (t) => {
    const spec: TemplateLevel = t.levels[k] ?? {};
    const vars = { ...(spec.vars ?? {}) };
    if (src === null) delete vars[name]; else vars[name] = src;
    if (Object.keys(vars).length) spec.vars = vars; else delete spec.vars;
    t.levels[k] = spec;
  }));
  // Umbenennen zieht alle Verweise nach ({{…}}, Rechnungen, Bedingungen, Wiederholungen, Stufen)
  const rename = (from: string, to: string) => onChange(renameVariable(template, from, to));
  const taken = (name: string) => [...names.filter((n) => n !== name), ...loopNames(template)];
  const remove = (name: string) => onChange(mutate(template, (t) => {
    if (t.vars) { delete t.vars[name]; if (!Object.keys(t.vars).length) delete t.vars; }
    for (const k of levelKeys) { const v = t.levels[k]?.vars; if (v) { delete v[name]; if (!Object.keys(v).length) delete t.levels[k]!.vars; } }
  }));
  const move = (name: string, by: -1 | 1) => onChange(mutate(template, (t) => { t.vars = moveInRecord((t.vars ?? {}) as VarDefs, name, by); }));
  /** neue Variable: für alle Stufen (gemeinsam) oder nur für eine Stufe (levels.N.vars) */
  const add = (level?: "1" | "2" | "3") => {
    let n = 1; while (names.includes(`v${n}`)) n++;
    if (level) setLevelVar(level, `v${n}`, "randint(1, 10)");
    else setShared(`v${n}`, "randint(1, 10)");
  };

  return (
    <EdContext.Provider value={ed}>
      <div className="wv-root wv-vars" data-tier={tier}>
        <section aria-label="Variablen">
          <h3 className="wv-h">Zufallswerte (Variablen)</h3>
          <p className="wv-help">Jede Variable bekommt bei jeder Aufgabe einen neuen Wert. Spätere dürfen frühere benutzen. Beim Umbenennen werden alle Stellen angepasst, an denen sie vorkommt. In Texten steht sie als <code>{"{{Name}}"}</code>. Die Zahl der Stufe steht in <code>level</code>.</p>
          {names.length === 0 && <p className="wv-empty">Noch keine Variablen.</p>}
          {allKeys.map((name, index) => {
            if (isComment(name)) {
              return (
                <div key={index} className="wv-var comment">
                  <div className="wv-var-head">
                    <span className="wv-var-lv">Kommentar</span>
                    <TextField label="Kommentar" value={String(template.vars?.[name] ?? "")} disabled={!editable} onChange={(v) => setShared(name, v)} />
                    {editable && <DeleteBtn label="Kommentar löschen" onDelete={() => remove(name)} />}
                  </div>
                </div>
              );
            }
            const shared = template.vars?.[name];
            const inShared = shared !== undefined;
            const overridden = levelKeys.filter((k) => template.levels[k]?.vars?.[name] !== undefined);
            const rest = levelKeys.filter((k) => !overridden.includes(k));
            return (
              <div key={index} className="wv-var">
                <VarScope visible={names.slice(0, names.indexOf(name))}>
                <div className="wv-var-head">
                  <NameField name={name} disabled={!editable} problemOf={(v) => varNameProblem(v, taken(name))} onRename={(to) => rename(name, to)} />
                  {sampleText(sampleEnv, name) !== null && <span className="wv-preview">Beispiel: <strong>{sampleText(sampleEnv, name)}</strong></span>}
                  {editable && inShared && (
                    <span className="wv-var-tools">
                      <UpBtn onClick={() => move(name, -1)} /><DownBtn onClick={() => move(name, 1)} />
                      <DeleteBtn label={`Variable ${name} löschen`} onDelete={() => remove(name)} />
                    </span>
                  )}
                  {editable && !inShared && <DeleteBtn label={`Variable ${name} löschen`} onDelete={() => remove(name)} />}
                </div>
                {editable ? (
                  <>
                    {inShared && <div className="wv-var-row"><span className="wv-var-lv">{!levelKeys.length || levelKeys.length === 1 ? "Wert" : overridden.length === 0 ? "alle Stufen" : rest.length ? `Stufe ${rest.join(", ")}` : "Grundwert"}</span><VarScope visible={before(sharedNames, name)}><VarBuilder label={`${name}: alle Stufen`} src={shared} onChange={(src) => setShared(name, src)} /></VarScope></div>}
                    {levelKeys.map((k) => {
                      const v = template.levels[k]?.vars?.[name];
                      return v !== undefined
                        ? <div key={k} className="wv-var-row override"><span className="wv-var-lv">Stufe {k}</span><VarScope visible={before(levelOrder(k), name)}><VarBuilder label={`${name}: Stufe ${k}`} src={v} onChange={(src) => setLevelVar(k, name, src)} /></VarScope><DeleteBtn label={`Eigenen Wert der Stufe ${k} entfernen`} onDelete={() => setLevelVar(k, name, null)} /></div>
                        : null;
                    })}
                    {/* nur wenn mehrere Stufen den gemeinsamen Wert teilen – bei einer einzigen ist er ihr Grundwert */}
                    {inShared && rest.length > 1 && (
                      <div className="wv-var-links">
                        {rest.map((k) => <button key={k} type="button" className="wv-link" onClick={() => setLevelVar(k, name, shared)}>Stufe {k}: anders festlegen</button>)}
                      </div>
                    )}
                  </>
                ) : <code className="wv-code">{shared ?? ""}</code>}
                </VarScope>
              </div>
            );
          })}
          {editable && <div className="wv-add">{levelKeys.length > 1
            ? <MenuButton label="Variable hinzufügen" items={[{ key: "all", label: "Für alle Stufen", onPick: () => add() }, ...levelKeys.map((k) => ({ key: k, label: `Nur für Stufe ${k}`, hint: "z. B. wenn diese Stufe eine eigene Aufgabe hat", onPick: () => add(k) }))]} />
            : <Btn icon onClick={() => add()}>Variable hinzufügen</Btn>}{expert && <Btn onClick={() => setHelp(!help)}>{help ? "Funktionen ausblenden" : "Funktionen anzeigen"}</Btn>}</div>}
          {expert && help && <dl className="wv-funcs">{Object.entries(FUNCTION_HELP).map(([k, v]) => <div key={k}><dt><code>{k}</code></dt><dd>{v}</dd></div>)}</dl>}
        </section>

        <section aria-label="Bedingungen">
          <h3 className="wv-h">Bedingungen</h3>
          <p className="wv-help">Gilt eine Bedingung nicht, werden die Zufallswerte neu gezogen, z. B. <code>a ≠ b</code> oder <code>isint(W * 100)</code>.</p>
          <Conditions items={template.where ?? []} editable={editable} onChange={(items) => onChange(mutate(template, (t) => { if (items.length) t.where = items; else delete t.where; }))} label="Bedingung" />
          {levelKeys.map((k) => {
            const items = template.levels[k]?.where ?? [];
            if (!items.length && !(expert || editable)) return null;
            return (
              <div key={k} className="wv-cond-level">
                <strong>Nur Stufe {k}</strong>
                <Conditions items={items} editable={editable} label={`Bedingung Stufe ${k}`} onChange={(next) => onChange(mutate(template, (t) => { const spec = t.levels[k] ?? {}; if (next.length) spec.where = next; else delete spec.where; t.levels[k] = spec; }))} />
              </div>
            );
          })}
        </section>
      </div>
    </EdContext.Provider>
  );
}

/** Namensfeld mit Zwischenzustand: ungültige Namen (auch leer) werden gemeldet und erst bei gültigem Namen übernommen */
function NameField({ name, disabled, problemOf, onRename }: { name: string; disabled: boolean; problemOf: (v: string) => string | null; onRename: (to: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? name;
  const problem = draft !== null && draft !== name ? problemOf(draft) : null;
  return (
    <>
      <input className={"wv-input mono" + (problem ? " bad" : "")} style={{ width: 110 }} aria-label="Name der Variable" aria-invalid={!!problem} disabled={disabled} value={shown}
        onChange={(e) => { const v = e.target.value.trim(); setDraft(v); if (v !== name && !problemOf(v)) { onRename(v); setDraft(null); } }}
        onBlur={() => setDraft(null)} />
      {problem && <span className="wv-err" role="alert">{problem}</span>}
    </>
  );
}

function Conditions({ items, onChange, editable, label }: { items: string[]; onChange: (next: string[]) => void; editable: boolean; label: string }) {
  const ed = useEd();
  return (
    <ArrayEditor<string>
      items={items} plain structure={editable}
      empty="Keine Bedingung."
      add={[{ key: "c", label: "Bedingung hinzufügen", make: () => "" }]}
      onChange={onChange}
      renderItem={(src, i, set) => {
        let state: string | null = null;
        if (ed.env && String(src).trim()) { try { state = evaluate(src, ed.env, () => 0.5) ? "Beispiel erfüllt sie" : "Beispiel erfüllt sie nicht"; } catch { state = null; } }
        return (
          <div className="wv-cond">
            <ExprField mode="raw" label={`${label} ${i + 1}`} value={src} placeholder="z. B. a != b" onChange={(v) => set(String(v))} noPreview />
            {state && <span className="wv-preview">{state}</span>}
          </div>
        );
      }}
    />
  );
}

