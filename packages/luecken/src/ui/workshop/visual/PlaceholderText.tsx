// Text mit Platzhaltern {{…}}.
//  - Stufe „Einfach“ (locked): Der Text besteht aus Textstücken und Wert-Chips. Ein Chip zeigt den Beispielwert (z. B. „8“) mit
//    einem kleinen Kennzeichen (Zufallswert oder Rechnung); die Rechnung dahinter erscheint bei Fokus oder Hover. Chips lassen
//    sich weder ändern noch löschen noch verschieben, nur der Text darum.
//  - Mittel/Experte: ein gewöhnliches Textfeld (Cursor, Umlaute, Einfügen als reiner Text bleiben echt), hinter dem eine gleich
//    gesetzte Spiegelschicht die Platzhalter farbig hinterlegt. Dazu der Knopf „Wert einfügen“ und Vorschläge beim Tippen von „{{“.
import { forwardRef, memo, useEffect, useImperativeHandle, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { Calculator, Dices } from "lucide-react";
import { MenuButton } from "./fields";
import { NAME_RE, exprProblem, nameLabel, placeholders, placeholderSignature, sampleOf, showValue, useEd, type Placeholder } from "./util";

interface PlaceholderTextProps {
  value: string;
  onChange: (value: string) => void;
  /** Platzhalter nicht änderbar (nur der Text drumherum) */
  locked?: boolean;
  /** schmal im Fließtext (wächst mit dem Inhalt) statt volle Breite */
  inline?: boolean;
  /** Zeilenumbrüche erlaubt (sonst wird Enter ignoriert) */
  multiline?: boolean;
  placeholder?: string;
  mono?: boolean;
  bold?: boolean;
  disabled?: boolean;
  "aria-label"?: string;
  className?: string;
  /** Cursorposition (Zeichen) – für „Feld an der Cursorposition einfügen“ */
  onCaret?: (position: number) => void;
}

export const PlaceholderText = memo(forwardRef<HTMLTextAreaElement, PlaceholderTextProps>(function PlaceholderText(props, ref) {
  return props.locked ? <LockedText {...props} /> : <FreeText {...props} ref={ref} />;
}));

const NOTICE = "Die farbigen Werte lassen sich ab der Stufe „Mittel“ ändern, hier nur der Text darum.";

/** Textfeld, das beim Tippen mitwächst (Spiegelschicht gibt die Größe vor). `onText` bekommt die Auswahl VOR der Änderung mit. */
const Piece = forwardRef<HTMLTextAreaElement, {
  value: string; onText: (value: string, target: HTMLTextAreaElement, before: { a: number; b: number }) => void; multiline?: boolean; placeholder?: string;
  disabled?: boolean; spell?: boolean; label?: string; last?: boolean;
}>(function Piece({ value, onText, multiline, placeholder, disabled, spell, label, last }, ref) {
  const area = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => area.current!);
  const before = useRef({ a: 0, b: 0 });
  useEffect(() => {
    const el = area.current; if (!el) return;
    const remember = () => { before.current = { a: el.selectionStart ?? 0, b: el.selectionEnd ?? 0 }; };
    el.addEventListener("beforeinput", remember);
    return () => el.removeEventListener("beforeinput", remember);
  }, []);
  return (
    <span className={"wv-pt-piece" + (last ? " last" : "")}>
      <span className="wv-pt-mirror" aria-hidden="true">{value}{"​"}</span>
      <textarea
        ref={area}
        rows={1}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        spellCheck={spell}
        aria-label={label}
        onChange={(e: ChangeEvent<HTMLTextAreaElement>) => onText(multiline ? e.target.value : e.target.value.replace(/\s*\n\s*/g, " "), e.target, before.current)}
        onKeyDown={(e) => { if (e.key === "Enter" && !multiline) e.preventDefault(); }}
      />
    </span>
  );
});

// ---------------------------------------------------------------------------
// Stufe „Einfach“: Textstücke und Wert-Chips

function chipInfo(src: string, sample: ReturnType<typeof sampleOf>) {
  const plain = NAME_RE.test(src.trim());
  const shown = sample.ok ? showValue(sample.value) : "?";
  const short = shown.length > 22 ? shown.slice(0, 21) + "…" : shown;
  return { plain, shown, short };
}

function LockedText({ value, onChange, inline, multiline, placeholder, mono, bold, disabled, className = "", ...rest }: PlaceholderTextProps) {
  const ed = useEd();
  const [tip, setTip] = useState<number | null>(null);
  const [notice, setNotice] = useState(false);
  const pieces = useRef<(HTMLTextAreaElement | null)[]>([]);
  const parts = useMemo(() => {
    const holders = placeholders(value);
    const texts: string[] = []; let last = 0;
    for (const p of holders) { texts.push(value.slice(last, p.start)); last = p.end; }
    texts.push(value.slice(last));
    return { holders, texts, signature: placeholderSignature(value) };
  }, [value]);
  const samples = useMemo(() => parts.holders.map((p) => sampleOf(p.src, ed.env)), [parts.holders, ed.env]);

  useEffect(() => { if (!notice) return; const id = window.setTimeout(() => setNotice(false), 3500); return () => window.clearTimeout(id); }, [notice]);

  const setText = (k: number, text: string, target: HTMLTextAreaElement, before: { a: number; b: number }) => {
    const nextTexts = parts.texts.slice(); nextTexts[k] = text;
    let next = nextTexts[0]; parts.holders.forEach((p, n) => { next += value.slice(p.start, p.end) + nextTexts[n + 1]; });
    if (placeholderSignature(next) !== parts.signature) {
      // die farbigen Werte dürfen hier nicht verändert werden: Eingabe verwerfen, Cursor an die alte Stelle
      setNotice(true);
      requestAnimationFrame(() => { try { target.setSelectionRange(before.a, before.b); } catch { /* egal */ } });
      return;
    }
    onChange(next);
  };

  const flow: ReactNode[] = [];
  parts.texts.forEach((text, k) => {
    flow.push(
      <Piece key={"t" + k} ref={(el) => { pieces.current[k] = el; }} value={text} multiline={multiline} disabled={disabled} spell={!mono} last={k === parts.texts.length - 1}
        label={rest["aria-label"] ? (k === 0 ? rest["aria-label"] : `${rest["aria-label"]}, Teil ${k + 1}`) : undefined} placeholder={parts.holders.length === 0 ? placeholder : undefined}
        onText={(v, target, before) => setText(k, v, target, before)} />,
    );
    const holder = parts.holders[k];
    if (holder) flow.push(<ValueChip key={"c" + k} holder={holder} sample={samples[k]} onTip={(on) => setTip((t) => (on ? k : t === k ? null : t))} />);
  });

  const shown = tip !== null ? parts.holders[tip] : null;
  const sample = tip !== null ? samples[tip] : null;
  const info = shown && sample ? chipInfo(shown.src, sample) : null;
  return (
    <span className={"wv-pt locked" + (inline ? " inline" : "") + (mono ? " mono" : "") + (bold ? " bold" : "") + (disabled ? " disabled" : "") + " " + className}>
      <span className="wv-pt-box seg" role="group" aria-label={rest["aria-label"]} onClick={(e) => { if (e.target === e.currentTarget) pieces.current[parts.texts.length - 1]?.focus(); }}>{flow}</span>
      {shown && sample && info && (
        <span className={"wv-pt-tip" + (sample.ok ? "" : " bad")} role="status">
          {sample.ok
            ? (info.plain
              ? <>Zufallswert <code>{shown.src}</code>: im Beispiel <strong>{info.shown}</strong>. Er ändert sich bei jeder Aufgabe. Ändern ab Stufe „Mittel“.</>
              : <>Rechnung <code>{shown.src}</code>: im Beispiel <strong>{info.shown}</strong>. Sie wird für jede Aufgabe neu berechnet. Ändern ab Stufe „Mittel“.</>)
            : <><code>{shown.src}</code>: {sample.error}</>}
        </span>
      )}
      {notice && <span className="wv-pt-tip bad" role="status">{NOTICE}</span>}
    </span>
  );
}

function ValueChip({ holder, sample, onTip }: { holder: Placeholder; sample: ReturnType<typeof sampleOf>; onTip: (on: boolean) => void }) {
  const { plain, shown, short } = chipInfo(holder.src, sample);
  const kind = plain ? "Zufallswert" : "Rechnung";
  return (
    <button
      type="button"
      className={"wv-vchip" + (sample.ok ? "" : " bad") + (plain ? "" : " calc")}
      aria-label={sample.ok ? `${kind} ${holder.src}, im Beispiel ${shown}` : `${kind} ${holder.src}: ${sample.error}`}
      onFocus={() => onTip(true)} onBlur={() => onTip(false)} onMouseEnter={() => onTip(true)} onMouseLeave={() => onTip(false)}
    >
      {plain ? <Dices size={12} aria-hidden="true" /> : <Calculator size={12} aria-hidden="true" />}
      <span>{short}</span>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Mittel/Experte: Textfeld mit farbiger Spiegelschicht

interface Brace { from: number; prefix: string }

const FreeText = forwardRef<HTMLTextAreaElement, PlaceholderTextProps>(function FreeText(
  { value, onChange, inline, multiline, placeholder, mono, bold, disabled, className = "", onCaret, locked: _locked, ...rest }, ref,
) {
  const ed = useEd();
  const mirror = useRef<HTMLSpanElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => area.current!);
  const [tip, setTip] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const [brace, setBrace] = useState<Brace | null>(null);
  const [active, setActive] = useState(0);
  const holders = useMemo(() => placeholders(value), [value]);
  const problems = useMemo(() => holders.map((p) => exprProblem(p.src, ed.env, ed.names)), [holders, ed.env, ed.names]);

  // Spiegelschicht: Text und farbig hinterlegte Platzhalter
  const pieces = useMemo(() => {
    const out: ReactNode[] = []; let last = 0;
    holders.forEach((p, n) => {
      if (p.start > last) out.push(value.slice(last, p.start));
      out.push(<mark key={n} className={"wv-chip" + (problems[n] ? " bad" : "")} title={problems[n] ?? undefined}>{value.slice(p.start, p.end)}</mark>);
      last = p.end;
    });
    out.push(value.slice(last));
    return out;
  }, [holders, problems, value]);

  const names = useMemo(() => ed.names.map((name) => ({ name, sample: ed.env?.has(name) ? showValue(ed.env.get(name)!) : null })), [ed.names, ed.env]);
  const suggestions = brace ? names.filter((n) => n.name.toLowerCase().startsWith(brace.prefix.toLowerCase())) : [];

  const tipAt = (pos: number) => {
    const at = holders.findIndex((p) => pos > p.start && pos < p.end);
    setTip(at < 0 ? null : at);
  };
  const handle = (event: ChangeEvent<HTMLTextAreaElement>) => {
    let next = event.target.value;
    if (!multiline) next = next.replace(/\s*\n\s*/g, " ");
    // „{{“ getippt: Vorschläge für Werte
    const caret = event.target.selectionStart ?? next.length;
    const open = /\{\{([\p{L}\p{N}_]*)$/u.exec(next.slice(0, caret));
    if (open && next[open.index - 1] !== "{" && names.length) { setBrace({ from: open.index, prefix: open[1] }); setActive(0); } else setBrace(null);
    onChange(next);
  };

  /** Text an der Auswahl ersetzen und den Cursor dahinter setzen */
  const put = (from: number, to: number, token: string) => {
    const el = area.current;
    onChange(value.slice(0, from) + token + value.slice(to));
    const at = from + token.length;
    requestAnimationFrame(() => { el?.focus(); try { el?.setSelectionRange(at, at); } catch { /* egal */ } onCaret?.(at); });
  };
  const insertValue = (name: string) => {
    const el = area.current;
    const a = el?.selectionStart ?? value.length, b = el?.selectionEnd ?? a;
    put(a, b, `{{${name}}}`);
  };
  const accept = (name: string) => {
    if (!brace) return;
    const el = area.current;
    const caret = el?.selectionStart ?? brace.from + 2 + brace.prefix.length;
    put(brace.from, caret + (value.slice(caret).startsWith("}}") ? 2 : 0), `{{${name}}}`);
    setBrace(null);
  };

  const keys = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (brace && suggestions.length) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setActive((a) => (a + (event.key === "ArrowDown" ? 1 : -1) + suggestions.length) % suggestions.length); return; }
      if (event.key === "Enter" || event.key === "Tab") { event.preventDefault(); accept(suggestions[Math.min(active, suggestions.length - 1)].name); return; }
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setBrace(null); return; }
    }
    if (event.key === "Enter" && !multiline) event.preventDefault();
    if (event.key === "Escape" && tip !== null) { event.stopPropagation(); setTip(null); }
  };
  const rememberCaret = (event: { currentTarget: HTMLTextAreaElement }) => {
    const pos = event.currentTarget.selectionStart ?? 0;
    onCaret?.(pos);
    tipAt(pos);
  };
  const click = (event: MouseEvent<HTMLTextAreaElement>) => {
    rememberCaret(event);
    const marks = mirror.current?.querySelectorAll("mark") ?? [];
    let hit: number | null = null;
    marks.forEach((mark, n) => {
      for (const r of Array.from(mark.getClientRects())) if (event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom) hit = n;
    });
    if (hit !== null) setTip(hit);
  };

  const shown = tip !== null ? holders[tip] : null;
  const sample = shown ? sampleOf(shown.src, ed.env) : null;
  const canInsert = !disabled && names.length > 0;
  const showTools = focused && canInsert;

  return (
    <span
      className={"wv-pt" + (inline ? " inline" : "") + (mono ? " mono" : "") + (bold ? " bold" : "") + (disabled ? " disabled" : "") + " " + className}
      onFocus={() => setFocused(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) { setFocused(false); setBrace(null); setTip(null); } }}
    >
      <span className="wv-pt-box">
        <span className="wv-pt-mirror" ref={mirror} aria-hidden="true">{pieces}{"​"}</span>
        <textarea
          ref={area}
          rows={1}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          spellCheck={!mono}
          onChange={handle}
          onClick={click}
          onKeyUp={rememberCaret}
          onSelect={rememberCaret}
          onKeyDown={keys}
          {...rest}
        />
      </span>
      {shown && sample && (
        <span className={"wv-pt-tip" + (sample.ok ? "" : " bad")} role="status">
          <code>{`{{${shown.src}}}`}</code> {sample.ok ? <>= <strong>{showValue(sample.value)}</strong> <em>(Beispiel)</em></> : sample.error}
        </span>
      )}
      {showTools && (
        <span className={"wv-pt-tools" + (brace && suggestions.length > 0 ? "" : " tag")}>
          {brace && suggestions.length > 0 ? (
            <span className="wv-pt-sugg" aria-hidden="true">
              {suggestions.map((n, k) => (
                <span key={n.name} className={k === Math.min(active, suggestions.length - 1) ? "on" : ""}
                  onMouseDown={(e) => { e.preventDefault(); accept(n.name); }}>
                  <code>{n.name}</code>{n.sample !== null && <small>Beispiel {n.sample}</small>}
                </span>
              ))}
            </span>
          ) : (
            <MenuButton
              label="Wert einfügen"
              icon={false}
              items={names.map((n) => ({ key: n.name, label: nameLabel(n.name), hint: n.sample !== null ? `Beispiel: ${n.sample}` : undefined, onPick: () => insertValue(n.name) }))}
            />
          )}
        </span>
      )}
    </span>
  );
});
