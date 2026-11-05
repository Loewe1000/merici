// Eigenschaften der Felder (Lücken): Zahl, Auswahl, Term, Gleichung, Intervall, Bruch, Potenz – und die typischen Fehler dazu.
import { memo, useId, useState } from "react";
import { Select } from "@schule/kern/src/ui/Select";
import { Btn, ExprField, Row, TextField, Toggle } from "./fields";
import { ArrayEditor, CondBar } from "./list";
import { PlaceholderText } from "./PlaceholderText";
import { GenericProps, TERM_FORMS, EQUATION_FORMS } from "./generic";
import { canStructure, isExpert, isObj, isStr, useEd, withKey, type Obj } from "./util";

type NewKind = "number" | "select" | "term" | "equation" | "interval" | "frac" | "pow";
export const NEW_KINDS: { key: NewKind; label: string; hint: string }[] = [
  { key: "number", label: "Zahl", hint: "Ziffernfeld" },
  { key: "select", label: "Auswahl", hint: "z. B. <, =, >" },
  { key: "term", label: "Term", hint: "z. B. 3x + 2" },
  { key: "equation", label: "Gleichung", hint: "z. B. x = 4" },
  { key: "interval", label: "Intervall", hint: "z. B. [1; 4]" },
  { key: "frac", label: "Bruch", hint: "Zähler und Nenner" },
  { key: "pow", label: "Potenz", hint: "Basis und Hochzahl, z. B. 2³" },
];
export function newPart(kind: NewKind): Obj {
  switch (kind) {
    case "number": return { gap: "number", answer: "" };
    case "select": return { gap: "select", options: ["<", "=", ">"], answer: 0 };
    case "term": return { gap: "term", answer: "" };
    case "equation": return { gap: "equation", answer: "" };
    case "interval": return { gap: "interval", answer: "" };
    case "frac": return { frac: { num: { gap: "number", answer: "" }, den: { gap: "number", answer: "" } } };
    case "pow": return { pow: { base: 2, exp: { gap: "number", answer: "" } } };
  }
}
/** Frisches Feld derselben Art (ohne Antworten und Platzhalter) – für neue Zeilen u. Ä. */
export function freshLike(part: unknown): Obj {
  if (isObj(part) && isObj(part.frac)) return newPart("frac");
  if (isObj(part) && isObj(part.pow)) return newPart("pow");
  const kind = isObj(part) ? part.gap : undefined;
  return newPart(kind === "select" || kind === "term" || kind === "equation" || kind === "interval" ? kind : "number");
}

const answerText = (v: unknown) => (v === undefined || v === "" ? "?" : String(v));
const partText = (v: unknown): string => (isObj(v) && v.gap === "number" ? answerText(v.answer) : typeof v === "number" || isStr(v) ? String(v) : "?");

/** Kurzbeschreibung eines Feldes für den Kasten im Text */
export function gapLabel(part: unknown): string {
  if (!isObj(part)) return "Feld";
  if (isObj(part.frac)) {
    const f = part.frac;
    return `Bruch ${f.whole !== undefined ? partText(f.whole) + " " : ""}${partText(f.num)}/${partText(f.den)}`;
  }
  if (isObj(part.pow)) return `Potenz ${partText(part.pow.base)}^${partText(part.pow.exp)}`;
  switch (part.gap) {
    case "number": return `Antwort: ${answerText(part.answer)}${isStr(part.unit) && part.unit ? " " + part.unit : ""}`;
    case "select": return Array.isArray(part.options) ? `Auswahl: ${part.options.map(String).join(" | ")}` : "Auswahl";
    case "term": return `Term: ${answerText(part.answer)}`;
    case "equation": return `Gleichung: ${answerText(part.answer)}`;
    case "interval": return `Intervall: ${answerText(part.answer)}`;
    case "bar": return `Säule: ${answerText(part.answer)}`;
    case "point": return `Punkt: ${answerText(part.answer)}`;
    default: return `Feld (${String(part.gap ?? "?")})`;
  }
}

/** Formular zu einem Teil (Feld, Bruch, Potenz) */
export function PartForm({ part, onChange }: { part: Obj; onChange: (next: Obj) => void }) {
  if (isObj(part.frac)) return <FracForm part={part} onChange={onChange} />;
  if (isObj(part.pow)) return <PowForm part={part} onChange={onChange} />;
  return <GapForm gap={part} onChange={onChange} />;
}

const splitVars = (v: string) => v.split(/[\s,;]+/).filter(Boolean);

/** compact: Zähler/Nenner/Basis/Hochzahl – Einheit, Geldbetrag, Runden und Abweichung gehören dort nicht hin */
export function GapForm({ gap, onChange, compact }: { gap: Obj; onChange: (next: Obj) => void; compact?: boolean }) {
  const ed = useEd();
  const expert = isExpert(ed.tier);
  const set = (key: string, value: unknown) => onChange(withKey(gap, key, value));
  const known: string[] = ["gap", "mistakes", "$if"];
  let body: React.ReactNode;
  switch (gap.gap) {
    case "number":
      known.push("answer", "unit", "decimal", "signed", "money", "round", "tolerance");
      body = (
        <>
          <Row label="Antwort" hint="Zahl oder Rechnung, z. B. {{W}}"><ExprField number required="Antwort fehlt" label="Antwort" value={gap.answer} onChange={(v) => set("answer", v)} placeholder="{{W}}" /></Row>
          {!compact && <Row label="Einheit" hint="steht hinter dem Feld"><TextField label="Einheit" value={isStr(gap.unit) ? gap.unit : ""} onChange={(v) => set("unit", v)} placeholder="z. B. €, cm" width={140} /></Row>}
          <Row label="Eingabe">
            <div className="wv-checks">
              <Toggle label="Komma erlaubt" checked={!!gap.decimal} onChange={(v) => set("decimal", v)} />
              <Toggle label="Minus erlaubt" checked={!!gap.signed} onChange={(v) => set("signed", v)} />
              {!compact && <Toggle label="Geldbetrag" checked={!!gap.money} onChange={(v) => set("money", v)} />}
            </div>
          </Row>
          {!compact && <Row label="Runden auf" hint="Stellen nach dem Komma: 0 = ganze Zahl, 1 = Zehntel, 2 = Hundertstel. Die Antwort oben bleibt ungerundet."><ExprField number noSuggest noPreview label="Runden auf Nachkommastellen" value={gap.round} onChange={(v) => set("round", v)} placeholder="leer = nicht runden" /></Row>}
          {!compact && <Row label="Erlaubte Abweichung" hint="so weit darf die Eingabe danebenliegen"><ExprField number noSuggest noPreview label="Erlaubte Abweichung" value={gap.tolerance} onChange={(v) => set("tolerance", v)} placeholder="leer = genau" /></Row>}
        </>
      );
      break;
    case "select":
      known.push("options", "answer", "$shuffle");
      body = <SelectOptions gap={gap} onChange={onChange} />;
      break;
    case "term":
      known.push("answer", "vars", "form");
      body = (
        <>
          <Row label="Antwort" hint="so getippt, z. B. 3x + 2"><ExprField required="Antwort fehlt" label="Antwort (Term)" value={gap.answer} onChange={(v) => set("answer", String(v))} mono /></Row>
          <Row label="Variablen" hint="Tasten, durch Komma getrennt"><TextField label="Variablen" mono width={140} value={Array.isArray(gap.vars) ? gap.vars.join(", ") : ""} placeholder="x" onChange={(v) => set("vars", splitVars(v).length ? splitVars(v) : undefined)} /></Row>
          <Row label="Form"><Select size="sm" aria-label="Form des Terms" value={isStr(gap.form) ? gap.form : ""} onChange={(v) => set("form", v)} options={TERM_FORMS} /></Row>
        </>
      );
      break;
    case "equation":
      known.push("answer", "vars", "form");
      body = (
        <>
          <Row label="Antwort" hint="z. B. 2x + 3 = 11"><ExprField required="Antwort fehlt" label="Antwort (Gleichung)" value={gap.answer} onChange={(v) => set("answer", String(v))} mono /></Row>
          <Row label="Variablen" hint="durch Komma getrennt"><TextField label="Variablen" mono width={140} value={Array.isArray(gap.vars) ? gap.vars.join(", ") : ""} placeholder="x" onChange={(v) => set("vars", splitVars(v).length ? splitVars(v) : undefined)} /></Row>
          <Row label="Form"><Select size="sm" aria-label="Form der Gleichung" value={isStr(gap.form) ? gap.form : ""} onChange={(v) => set("form", v)} options={EQUATION_FORMS} /></Row>
        </>
      );
      break;
    case "interval":
      known.push("answer");
      body = <Row label="Antwort" hint="z. B. [-2; 5["><ExprField required="Antwort fehlt" label="Antwort (Intervall)" value={gap.answer} onChange={(v) => set("answer", String(v))} mono /></Row>;
      break;
    default:
      known.push("answer", "tolerance", "snap");
      body = gap.answer !== undefined ? (
        <>
          <Row label="Antwort"><ExprField number required="Antwort fehlt" label="Antwort" value={gap.answer} onChange={(v) => set("answer", v)} /></Row>
          {gap.gap === "point" && <Row label="Erlaubte Abweichung" hint="so weit darf der Punkt danebenliegen"><ExprField number noSuggest noPreview label="Erlaubte Abweichung" value={gap.tolerance} onChange={(v) => set("tolerance", v)} /></Row>}
          {(gap.gap === "point" || gap.gap === "bar") && <Row label="Rastung" hint="Schrittweite beim Setzen/Ziehen"><ExprField number noSuggest noPreview label="Rastung" value={gap.snap} onChange={(v) => set("snap", v)} placeholder="leer = Standard" /></Row>}
        </>
      ) : null;
  }
  return (
    <div className="wv-form">
      {body}
      {canStructure(ed.tier) && <MistakesEditor owner={gap} onChange={onChange} />}
      {expert && <CondBar value={gap} onChange={onChange} what="Dieses Feld" />}
      {expert && <GenericProps value={gap} exclude={known} onChange={(next) => onChange(next)} title="Weitere Eigenschaften" />}
    </div>
  );
}

/** Schalter „Reihenfolge bei jeder Aufgabe mischen“ ($shuffle) */
export function ShuffleToggle({ node, onChange }: { node: Obj; onChange: (next: Obj) => void }) {
  return (
    <Row label="Reihenfolge">
      <Toggle label="bei jeder Aufgabe mischen" checked={node.$shuffle === true} onChange={(v) => onChange(withKey(node, "$shuffle", v))}
        hint="Sonst steht die richtige Antwort immer an derselben Stelle. Die Zuordnung der Antworten wird mitgeführt." />
    </Row>
  );
}

function SelectOptions({ gap, onChange }: { gap: Obj; onChange: (next: Obj) => void }) {
  const options = Array.isArray(gap.options) ? (gap.options as unknown[]).map((o) => (isStr(o) ? o : String(o))) : null;
  const ed = useEd();
  const numeric = typeof gap.answer === "number";
  const group = useId();
  const shuffle = canStructure(ed.tier) ? <ShuffleToggle node={gap} onChange={onChange} /> : null;
  if (!options) {
    return (
      <>
        <Row label="Optionen" hint="Liste, z. B. {{liste}}"><ExprField label="Optionen" value={gap.options} onChange={(v) => onChange(withKey(gap, "options", v))} /></Row>
        <Row label="Richtige Option" hint="Nummer ab 0"><ExprField number label="Richtige Option" value={gap.answer} onChange={(v) => onChange(withKey(gap, "answer", v))} /></Row>
        {shuffle}
      </>
    );
  }
  return (
    <>
      <Row label="Optionen" hint="Punkt = richtige Antwort" stack>
        <ArrayEditor
          items={options}
          structure={ed.tier !== "simple"}
          plain
          itemName="Option"
          minItems={2}
          add={[{ key: "o", label: "Option", make: () => `Option ${options.length + 1}` }]}
          onChange={(items, map) => {
            let answer = gap.answer;
            if (numeric && map) answer = map(answer as number) ?? 0;
            onChange({ ...gap, options: items, answer });
          }}
          renderItem={(option, i, set) => (
            <div className="wv-option">
              {numeric
                ? <input type="radio" name={group} checked={gap.answer === i} aria-label={`Option ${i + 1} ist richtig`} disabled={ed.tier === "simple"} onChange={() => onChange({ ...gap, answer: i })} />
                : <span className="wv-dot" />}
              <PlaceholderText inline aria-label={`Option ${i + 1}`} value={option} locked={ed.tier === "simple"} onChange={set} />
            </div>
          )}
        />
        {!numeric && <ExprField number label="Richtige Option (Nummer ab 0)" value={gap.answer} onChange={(v) => onChange(withKey(gap, "answer", v))} placeholder="Nummer ab 0" />}
      </Row>
      {shuffle}
    </>
  );
}

// ---------------------------------------------------------------------------
// Typische Fehler: Auswahl (choice), Reihenfolge (sort), Paare (match) und alle Feldarten mit Wert

type MistakeKind = "value" | "option" | "term" | "equation" | "interval" | "order" | "pair";
const MISTAKE_KIND: Record<string, { kind: MistakeKind; label: string }> = {
  number: { kind: "value", label: "Falscher Wert" },
  bar: { kind: "value", label: "Falscher Wert" },
  point: { kind: "value", label: "Falscher Wert" },
  select: { kind: "option", label: "Falsche Option" },
  choice: { kind: "option", label: "Falsch angekreuzt" },
  term: { kind: "term", label: "Falscher Term" },
  equation: { kind: "equation", label: "Falsche Gleichung" },
  interval: { kind: "interval", label: "Falsche Menge" },
  sort: { kind: "order", label: "Falsche Reihenfolge" },
  match: { kind: "pair", label: "Falsche Paarung" },
};

/** Was bei „Typische Fehler“ als falsch erfasst wird – statt einer nackten Zahl */
const MISTAKE_WHAT: Record<MistakeKind, string> = {
  value: "falscher Wert eingetippt", option: "falsche Option gewählt", term: "falscher Term", equation: "falsche Gleichung", interval: "falsche Menge", order: "falsche Reihenfolge", pair: "falsche Zuordnung",
};

const strings = (list: unknown): string[] => (Array.isArray(list) ? list.map((x) => (isStr(x) ? x : String(x ?? ""))) : []);

/** Eine falsche Reihenfolge: je Platz das Kärtchen wählen */
function OrderPicker({ items, value, onChange }: { items: string[]; value: unknown; onChange: (next: number[]) => void }) {
  const order = Array.isArray(value) ? (value as number[]) : [];
  const places = items.map((_, k) => (typeof order[k] === "number" ? order[k] : k));
  const valid = new Set(places).size === items.length;
  return (
    <div className="wv-order">
      {places.map((card, k) => (
        <label key={k} className="wv-mini"><span>Platz {k + 1}</span>
          <Select size="sm" aria-label={`Platz ${k + 1}`} value={card} onChange={(v) => onChange(places.map((c, n) => (n === k ? v : c)))} options={items.map((t, n) => ({ value: n, label: t || `Kärtchen ${n + 1}` }))} />
        </label>
      ))}
      {!valid && <span className="wv-err" role="alert">Jedes Kärtchen muss genau einmal vorkommen.</span>}
    </div>
  );
}

export function MistakesEditor({ owner, onChange }: { owner: Obj; onChange: (next: Obj) => void }) {
  const spec = MISTAKE_KIND[String(owner.gap ?? owner.t)];
  const ed = useEd();
  // ab „Mittel“: Fehlerwert und Rückmeldung; die Erklärung dahinter, „nah dran“, Anmerkung und Bedingung ab „Experte“
  const expert = isExpert(ed.tier);
  const [open, setOpen] = useState(false);
  if (!spec) return null;
  const { kind } = spec;
  const list = Array.isArray(owner.mistakes) ? (owner.mistakes as Obj[]) : [];
  const options = strings(owner.options);
  const items = strings(owner.items);
  const left = strings(owner.left);
  const right = strings(owner.right);
  const isGap = typeof owner.gap === "string";
  const blank = (): Obj => {
    switch (kind) {
      case "value": return { value: "", message: "" };
      case "option": {
        // nicht mit der richtigen Option vorbelegen: die erste falsche
        const right = typeof owner.answer === "number" ? [owner.answer] : Array.isArray(owner.answer) ? owner.answer : [];
        const wrong = options.findIndex((_, k) => !right.includes(k));
        return { option: Math.max(0, wrong), message: "" };
      }
      case "order": return { order: items.map((_, k) => k), message: "" };
      case "pair": return { left: 0, right: 0, message: "" };
      default: return { [kind]: "", message: "" };
    }
  };
  const pick = (labels: string[], what: string, current: unknown, set: (v: number) => void) =>
    <Select size="sm" aria-label={what} value={typeof current === "number" ? current : 0} onChange={set} options={labels.map((o, k) => ({ value: k, label: o || `${what} ${k + 1}` }))} />;
  return (
    <div className="wv-mistakes">
      <button type="button" className="wv-disclosure" aria-expanded={open || list.length > 0} onClick={() => setOpen(!open)}>
        Typische Fehler ({MISTAKE_WHAT[kind]}){list.length > 0 && <> · {list.length} eingetragen</>} <small>– gezielte Rückmeldung für eine bestimmte falsche Antwort, verrät die Lösung nicht</small>
      </button>
      {(open || list.length > 0) && (
        <ArrayEditor<Obj>
          items={list}
          structure
          itemName="Typischer Fehler"
          empty="Noch kein typischer Fehler."
          add={[{ key: "m", label: "Typischen Fehler hinzufügen", make: blank }]}
          onChange={(next) => onChange(withKey(owner, "mistakes", next.length ? next : undefined))}
          renderItem={(m, _i, set) => (
            <div className="wv-mistake">
              {kind === "pair" ? (
                <>
                  <Row label="Links">{pick(left, "Links", m.left, (v) => set({ ...m, left: v }))}</Row>
                  <Row label="wird zugeordnet zu">{pick(right, "Rechts", m.right, (v) => set({ ...m, right: v }))}</Row>
                </>
              ) : (
                <Row label={spec.label} stack={kind === "order"}>
                  {kind === "option" ? pick(options, spec.label, m.option, (v) => set({ ...m, option: v }))
                    : kind === "order" ? <OrderPicker items={items} value={m.order} onChange={(order) => set({ ...m, order })} />
                    : <ExprField number={kind === "value"} required="Wert fehlt" label={spec.label} value={m[kind]} onChange={(v) => set({ ...m, [kind]: v })} mono={kind !== "value"} />}
                </Row>
              )}
              <Row label="Rückmeldung" hint="ein Satz am Feld"><PlaceholderText multiline aria-label="Rückmeldung zum typischen Fehler" value={isStr(m.message) ? m.message : ""} onChange={(v) => set({ ...m, message: v })} /></Row>
              {expert && isGap && <div className="wv-checks"><Toggle label="nur Anmerkung (kostet keinen Versuch)" checked={!!m.remark} onChange={(v) => set(withKey(m, "remark", v))} /></div>}
              {expert && (["why", "rule", "next", "tag"] as const).map((k) => (
                <Row key={k} label={{ why: "Was ist passiert", rule: "Regel", next: "So kommst du weiter", tag: "Stichwort" }[k]} hint={{ why: "mit den Zahlen der Aufgabe", rule: "ein Satz", next: "ohne Ergebnis", tag: "1–3 Wörter" }[k]}>
                  <PlaceholderText multiline={k !== "tag"} value={isStr(m[k]) ? (m[k] as string) : ""} onChange={(v) => set(withKey(m, k, v))} />
                </Row>
              ))}
              {expert && kind === "value" && <Row label="Auch nah dran" hint="Abstand zum Fehlerwert"><ExprField number noSuggest noPreview label="Abstand" value={m.near} onChange={(v) => set(withKey(m, "near", v))} placeholder="leer = nur genau" /></Row>}
              {expert && <CondBar value={m} onChange={set} what="Dieser Fehlerhinweis" />}
            </div>
          )}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Bruch und Potenz: Zähler/Nenner/… sind feste Zahlen oder Felder

const NumOrGap = memo(function NumOrGap({ label, value, onChange, optional }: { label: string; value: unknown; onChange: (next: unknown) => void; optional?: boolean }) {
  const isGap = isObj(value) && value.gap === "number";
  const toFixed = () => {
    if (!isGap) return;
    const answer = (value as Obj).answer;
    onChange(typeof answer === "number" || isStr(answer) ? answer : optional ? undefined : 1);
  };
  const toGap = () => { if (!isGap) onChange({ gap: "number", answer: typeof value === "number" || isStr(value) ? value : "" }); };
  return (
    <div className="wv-numorgap">
      <div className="wv-numorgap-head">
        <strong>{label}</strong>
        <div className="wv-seg" role="group" aria-label={`${label}: Art`}>
          <button type="button" className={!isGap ? "on" : ""} aria-pressed={!isGap} onClick={toFixed}>feste Zahl</button>
          <button type="button" className={isGap ? "on" : ""} aria-pressed={isGap} onClick={toGap}>Feld zum Ausfüllen</button>
        </div>
      </div>
      {isGap
        ? <GapForm compact gap={value as Obj} onChange={onChange} />
        : <ExprField number label={label} value={value} onChange={onChange} />}
    </div>
  );
});

function FracForm({ part, onChange }: { part: Obj; onChange: (next: Obj) => void }) {
  const frac = part.frac as Obj;
  const set = (key: string, value: unknown) => onChange({ ...part, frac: withKey(frac, key, value) });
  const reduce = isStr(frac.reduce) ? frac.reduce : "";
  return (
    <div className="wv-form">
      <NumOrGap label="Zähler" value={frac.num} onChange={(v) => set("num", v)} />
      <NumOrGap label="Nenner" value={frac.den} onChange={(v) => set("den", v)} />
      {(frac.whole !== undefined)
        ? <><NumOrGap label="Ganze (gemischte Zahl)" value={frac.whole} onChange={(v) => set("whole", v)} optional /><Btn onClick={() => set("whole", undefined)}>Ganze entfernen</Btn></>
        : <Btn icon onClick={() => set("whole", { gap: "number", answer: "" })}>Ganze (gemischte Zahl)</Btn>}
      <Row label="Kürzen" hint="wenn Zähler und Nenner Felder sind">
        <Select size="sm" aria-label="Kürzen verlangen" value={reduce} onChange={(v) => set("reduce", v)} options={[{ value: "", label: "nicht verlangt" }, { value: "remark", label: "Hinweis, wenn nicht gekürzt" }, { value: "error", label: "Fehler, wenn nicht gekürzt" }]} />
      </Row>
    </div>
  );
}

function PowForm({ part, onChange }: { part: Obj; onChange: (next: Obj) => void }) {
  const pow = part.pow as Obj;
  const set = (key: string, value: unknown) => onChange({ ...part, pow: { ...pow, [key]: value } });
  return (
    <div className="wv-form">
      <NumOrGap label="Basis" value={pow.base} onChange={(v) => set("base", v)} />
      <NumOrGap label="Exponent (Hochzahl)" value={pow.exp} onChange={(v) => set("exp", v)} />
    </div>
  );
}
