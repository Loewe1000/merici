// Ausführlicher Lösungsweg (Step.worked).
// • Mit Titeln (title) als Tabelle „Was ich mache | Rechnung / Bild“: links Nummer + Titel + Erklärsatz, rechts die
//   Rechnungen (calc) untereinander und/oder eine Darstellung ohne Lücken (show); unten die Zeile „Ergebnis“.
//   Nach dem 2. Fehlversuch sind die Zeilen, auf die ein getroffener Fehler zeigt (row), koralle markiert und zeigen
//   `short` („Deine 400: …“). Auf schmalen Breiten stapelt sich die Tabelle.
// • Ohne Titel (ältere Kapitel): nummerierte Liste wie bisher; ohne worked die Kurzfassung (explanation).
import { Fragment, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { Check, Route } from "lucide-react";
import { collectGaps, formatMoney, formatNumber, shownAnswer, type AnyGap } from "../content/check";
import { formatTerm, termInputText } from "../content/term";
import { formatInterval, intervalInputText } from "../content/interval";
import { mistakeCode } from "@app/src/content";
import { type Content, type GapInput, type GapVerdict, type Inline, type NumberGap, type Step } from "../content/types";
import { formatRaw } from "./NumberPad";
import { roundedText } from "../content/formats";
import { chainPlain } from "../content/eqchain";
import { ContentView } from "./content/ContentView";
import { RichText } from "./content/richText";
import { FormulaBlock } from "./content/formulaText";
import { MathView } from "./content/MathView";
import { TermText } from "./content/gaps";
import { TermMath } from "./content/mathLive";
import { lueckenNodes } from "../registry";

/** ein getroffener Fehler, wie er im Lösungsweg erscheint */
export interface WorkedHit {
  /** Zeile im Lösungsweg (Index in worked) */
  row?: number;
  /** „Deine 400: …“ (oder ohne Präfix – dann ergänzt die Anzeige „Deine <Eingabe>:“) */
  short?: string;
  /** Meldung am Feld (Rückfall ohne short) */
  message?: string;
  /** Erklärung (nur Rückfall für ältere Blöcke ohne short) */
  why?: string;
  /** eigene Eingabe als Text (falls darstellbar) */
  own?: string;
  /** Präfix vor short, passend zur Lückenart: „Deine 400“, „Deine Wahl „Vogel““, „Deine Reihenfolge“ … */
  prefix?: string;
  /** Fehlerart (mistakeCode) – gleiche Fehler einer Zeile stehen nur einmal da */
  code?: string;
  /** benannte Stelle in einer Formel (\mk{id}), die jetzt Koralle markiert wird */
  mark?: string;
}

/** „Deine …“ passend zur Lückenart (Zahl/Term: die Eingabe selbst; Auswahl: „Deine Wahl „…““; sonst ein Wort) */
export function hitPrefix(gap: AnyGap, input: GapInput | undefined): string | undefined {
  if ("gap" in gap) {
    switch (gap.gap) {
      case "number": case "term": case "equation": case "interval": { const own = ownText(gap, input); return own ? `Deine ${own}` : undefined; }
      case "select": { const own = ownText(gap, input); return own ? `Deine Wahl „${own}“` : "Deine Wahl"; }
      case "bar": return "Deine Säule";
      case "point": case "gridpoint": return "Dein Punkt";
      case "shade": return "Deine Färbung";
      case "angle": return "Dein Winkel";
      case "circle": return "Dein Kreis";
      case "curve": case "slider": return "Dein Graph";
      case "unitpoint": return "Dein Punkt";
      case "hist": return "Deine Säulen";
      case "boxplot": return "Dein Boxplot";
      case "pie": case "strip": return "Deine Einteilung";
      // Lückenarten nur eines Fachs (Physik: Energiekonten, Kästchen): das Fach meldet das Wort an (registerLuecken nodes.hitPrefix)
      default: return lueckenNodes().hitPrefix?.(gap, input);
    }
  }
  if (gap.t === "choice") {
    const chosen = input?.kind === "choice" ? input.indices.map((index) => gap.options[index]).filter(Boolean) : [];
    return chosen.length === 1 ? `Deine Wahl „${chosen[0]}“` : "Deine Wahl";
  }
  if (gap.t === "sort") return "Deine Reihenfolge";
  if (gap.t === "match") return "Deine Zuordnung";
  // Knoten nur eines Fachs (Physik: Freitext): das Fach meldet das Wort an (registerLuecken nodes.hitPrefix)
  return lueckenNodes().hitPrefix?.(gap, input);
}

/** eigene Eingabe als kurzer Text (Zahl, Auswahl, Term) – sonst undefined */
export function ownText(gap: AnyGap, input: GapInput | undefined): string | undefined {
  if (!input) return undefined;
  if (!("gap" in gap)) {
    if (gap.t === "choice" && input.kind === "choice" && input.indices.length) return input.indices.map((index) => gap.options[index]).join(", ");
    if (gap.t === "eqchain" && input.kind === "eqchain" && input.steps.length) return chainPlain(gap, input.steps).pop()?.replace(/\s+\|.*$/, "");
    return undefined;
  }
  if (input.kind === "bar" && input.value !== null) return formatNumber(input.value);
  if (input.kind === "number" && input.text.trim()) return formatRaw(input.text);
  if (input.kind === "select" && gap.gap === "select" && input.index !== null) return gap.options[input.index];
  if ((input.kind === "term" || input.kind === "equation") && input.text.trim()) return formatTerm(input.text);
  if (input.kind === "interval" && input.text.trim()) return formatInterval(input.text);
  return undefined;
}

/**
 * Gleiche Fehler nur einmal (C5): nach Fehlerart (code) bzw. gleichem Satz zusammengefasst. Fehler ohne gezielte
 * Meldung („Deine 1 stimmt nicht“, „Diese Eingaben stimmen nicht (6 Felder)“) erscheinen nicht.
 */
export function groupHits(hits: readonly WorkedHit[], context: (string | undefined)[] = []): string[] {
  const groups: { key: string; texts: string[] }[] = [];
  for (const hit of hits) {
    // ohne gezielte Meldung sagt die Zeile nur „stimmt nicht“ – das zeigen die Felder schon (Lehrer 6.10.: im Lösungsweg weglassen)
    const own = hit.short ?? hit.message;
    if (!own || repeats(own, ...context)) continue;
    const text = hitLine(hit, context);
    const key = hit.code ?? (hit.short || hit.message ? text : "·ohne Meldung");
    const found = groups.find((group) => group.key === key);
    if (found) found.texts.push(text);
    else groups.push({ key, texts: [text] });
  }
  return groups.map(({ texts }) => {
    if (texts.length === 1) return texts[0];
    const same = texts.every((text) => text === texts[0]);
    const base = same || !/stimmt nicht\.$/.test(texts[0]) ? texts[0] : "Diese Eingaben stimmen nicht.";
    return `${base.replace(/\.$/, "")} (${texts.length} Felder)`;
  });
}

/** getroffene Fehler eines Prüfversuchs (Reihenfolge der Lücken) */
export function hitsOf(gaps: readonly AnyGap[], inputs: readonly GapInput[], verdicts: readonly GapVerdict[]): WorkedHit[] {
  const hits: WorkedHit[] = [];
  verdicts.forEach((verdict, index) => {
    if (verdict.status !== "error") return;
    const own = ownText(gaps[index], inputs[index]);
    const input = inputs[index];
    const empty = !own && !!input && (input.kind === "number" || input.kind === "term" || input.kind === "equation" || input.kind === "interval") && !input.text.trim();
    hits.push({ row: verdict.row, short: verdict.short, message: verdict.message ?? (empty ? "Dieses Feld war leer." : undefined), why: verdict.why, own, prefix: hitPrefix(gaps[index], inputs[index]), code: mistakeCode(verdict) ?? undefined, ...(verdict.mark ? { mark: verdict.mark } : {}) });
  });
  return hits;
}

/** Text vergleichbar machen (für „steht schon da“): klein, ohne Satzzeichen, Formatierung und doppelte Leerzeichen */
export const plainText = (text: string | undefined) => (text ?? "").toLowerCase().replace(/\*\*/g, "").replace(/[\u202f\u00a0\u2009]/g, " ").replace(/[.,;:!?\u2013\u2014„“"'()]/g, " ").replace(/\s+/g, " ").trim();
/** steht `part` (fast wörtlich) schon in einem der Texte? */
export const repeats = (part: string | undefined, ...texts: (string | undefined)[]) => {
  const p = plainText(part);
  return p.length > 0 && texts.some((text) => { const t = plainText(text); return t.length > 0 && (t === p || t.includes(p)); });
};

/**
 * „Deine 400: …“ – die App setzt das Präfix (falls short es doch schon enthält, nicht doppelt). Wiederholt short nur den
 * Zeilentext (`context`) oder fehlt jede Meldung (unbekannter Fehler), steht knapp „Deine 400 stimmt nicht.“
 */
function hitLine(hit: WorkedHit, context: (string | undefined)[] = []): string {
  const prefix = hit.prefix ?? (hit.own ? `Deine ${hit.own}` : undefined);
  const plain = prefix ? `${prefix} stimmt nicht.` : "Diese Eingabe stimmt nicht.";
  const text = hit.short ?? hit.message;
  if (!text || repeats(text, ...context)) return plain;
  if (/^(deine?|dein)\b/i.test(text.trim()) || !prefix) return text;
  return `${prefix}: ${text}`;
}

// ---------------------------------------------------------------------------
// Ergebnis-Zeile aus der Musterlösung: nur für Lückentexte (Zahl, Auswahl, Term, Bruch, Potenz)

// wie „Lösung zeigen“: mit Rundungsvorgabe auf die geforderte Stelle, mit Toleranz sinnvoll gerundet
const numberText = (gap: NumberGap) => (gap.money ? formatRaw(formatMoney(gap.answer)) : gap.round !== undefined ? roundedText(gap.answer, gap.round) : formatNumber(shownAnswer(gap)));

function inlineResult(part: Inline, key: number): ReactNode | null {
  // Klartext wie in der Aufgabenzeile (Inlines): „x = −1“, „m = 5,1“ als Formel mit kursiven Größen
  if (typeof part === "string") return <RichText key={key} text={part} formulas />;
  if ("bold" in part) return <strong key={key}>{part.bold}</strong>;
  const value = (item: number | NumberGap) => (typeof item === "number" ? formatNumber(item) : <b className="ww-ans">{numberText(item)}</b>);
  if ("frac" in part) {
    // gestapelt wie in Aufgabe und Lösungsweg (nicht „2 1/8“ mit Schrägstrich)
    const { whole, num, den } = part.frac;
    const tex = (item: number | NumberGap) => (typeof item === "number" ? formatNumber(item) : numberText(item)).replace(",", "{,}");
    const skipWhole = whole === undefined || (typeof whole === "object" && whole.optional && whole.answer === 0);
    const answer = [whole, num, den].some((item) => typeof item === "object");
    return <b key={key} className={answer ? "ww-ans" : undefined}><MathView tex={`${whole === undefined || skipWhole ? "" : tex(whole)}\\frac{${tex(num)}}{${tex(den)}}`} inline big className="rt-frac" /></b>;
  }
  if ("pow" in part) return <Fragment key={key}>{value(part.pow.base)}<sup>{value(part.pow.exp)}</sup></Fragment>;
  switch (part.gap) {
    case "number": return part.blank || part.free ? null : <Fragment key={key}><b className="ww-ans">{numberText(part)}</b>{part.unit ? `\u00a0${part.unit}` : ""}</Fragment>;
    case "select": return <b key={key} className="ww-ans"><RichText text={part.options[part.answer]} /></b>;
    case "term":
    case "equation": { const text = termInputText(part.answer); return <b key={key} className="ww-ans"><TermMath text={text} fallback={part.exp || part.ln ? <TermText text={text} exp={!!part.exp} /> : formatTerm(text)} /></b>; }
    case "interval": return <b key={key} className="ww-ans">{formatInterval(intervalInputText(part.answer))}</b>;
    default: return null;
  }
}

const hasGap = (part: Inline) => typeof part === "object" && ("gap" in part || ("frac" in part && [part.frac.whole, part.frac.num, part.frac.den].some((item) => typeof item === "object")) || ("pow" in part && [part.pow.base, part.pow.exp].some((item) => typeof item === "object")));

/**
 * Ergebnis des Schritts aus der Musterlösung – nur, wo es sich sauber hinschreiben lässt (sonst null, keine Zeile):
 * Lückentext-Zeilen (bis 4, mit Einheit), eine Einfachauswahl, Zahlenstrahl mit beschrifteten Lücken („A = 41 250“).
 */
export function stepResult(content: readonly Content[]): ReactNode | null {
  const withGaps = content.filter((node) => (node.t === "text" ? node.parts.some(hasGap) : gapsIn(node)));
  if (!withGaps.length) return null;
  // Zahlenstrahl: beschriftete Lücken
  if (withGaps.length === 1 && withGaps[0].t === "numberline") {
    const line = withGaps[0];
    if (line.point || !line.labelGaps?.length || line.labelGaps.some((item) => !item.label)) return null;
    return line.labelGaps.map((item, index) => (
      <span key={index} className="ww-res-line">{item.label} = <b className="ww-ans">{numberText(item.gap)}</b>{line.unit ? `\u00a0${line.unit}` : ""}</span>
    ));
  }
  // Einfachauswahl
  if (withGaps.length === 1 && withGaps[0].t === "choice") {
    const choice = withGaps[0];
    if (choice.multiple || choice.answer.length !== 1) return null;
    const text = choice.options[choice.answer[0]];
    return text.length <= 60 ? <span className="ww-res-line"><b className="ww-ans"><RichText text={text} /></b></span> : null;
  }
  if (withGaps.some((node) => node.t !== "text")) return null;
  const lines = withGaps as Extract<Content, { t: "text" }>[];
  if (lines.length > 4) return null;
  const length = lines.reduce((sum, line) => sum + line.parts.reduce((n, part) => n + (typeof part === "string" ? part.length : 4), 0), 0);
  if (length > 40 * lines.length + 40) return null;
  return lines.map((line, index) => (
    <span key={index} className="ww-res-line">{line.parts.map((part, key) => inlineResult(part, key))}</span>
  ));
}

/** hat eine Darstellung (außer Text) Eingaben? */
function gapsIn(node: Content): boolean {
  const seen = JSON.stringify(node);
  return /"gap":"/.test(seen) || node.t === "choice" || node.t === "sort" || node.t === "match";
}

// ---------------------------------------------------------------------------

type WorkedWayProps = {
  step: Pick<Step, "worked" | "explanation"> & Partial<Pick<Step, "content">>;
  wayRef?: Ref<HTMLDivElement>;
  className?: string;
  /** getroffene Fehler (nach dem 2. Fehlversuch) – markieren Zeilen */
  hits?: readonly WorkedHit[];
  /** ganzer Lösungsweg, wenn nur ein Teil gezeigt wird (Beispiel Schritt für Schritt): Formelsatz entscheidet sich am
      Ganzen, damit schon sichtbare Zeilen beim Aufdecken nicht umspringen */
  whole?: Pick<Step, "worked" | "explanation">;
};

/** Der ganze Lösungsweg ist ein Block: steht irgendwo eine Formel, werden alle Rechnungen darin als Formel gesetzt */
export function WorkedWay(props: WorkedWayProps): ReactNode {
  const { step, hits = [], whole = step } = props;
  const texts = [
    whole.explanation,
    ...(whole.worked ?? []).flatMap((line) => [line.title, line.text, ...(line.calc ?? []).map((text) => ({ text, mode: "calc" as const }))]),
    ...hits.flatMap((hit) => [hit.own, hit.message, hit.why, hit.short]),
  ];
  return <FormulaBlock texts={texts}><WorkedWayBody {...props} /></FormulaBlock>;
}

function WorkedWayBody({ step, wayRef, className = "", hits = [] }: WorkedWayProps): ReactNode {
  const lines = step.worked ?? [];
  const [openAll, setOpenAll] = useState(false);
  const box = useRef<HTMLDivElement | null>(null);
  const setRef = (element: HTMLDivElement | null) => {
    box.current = element;
    if (typeof wayRef === "function") wayRef(element);
    else if (wayRef) (wayRef as { current: HTMLDivElement | null }).current = element;
  };
  // breite Darstellungen (z. B. Stellenwerttafel mit 9 Spalten) einpassen statt abschneiden oder scrollen
  useLayoutEffect(() => {
    const root = box.current;
    if (!root) return;
    const fit = () => root.querySelectorAll<HTMLElement>(".ww-show, .worked-show").forEach((holder) => {
      const inner = holder.firstElementChild as HTMLElement | null;
      if (!inner) return;
      inner.style.zoom = "1";
      const width = holder.clientWidth;
      let need = Math.max(holder.scrollWidth, inner.scrollWidth);
      inner.querySelectorAll<HTMLElement>("*").forEach((element) => {
        // nur für Vorleseprogramme (1 px, abgeschnitten): zählt nicht als zu breit (sonst schrumpft z. B. das Gitter auf 50 %)
        if (element.closest(".visually-hidden")) return;
        // abgeschnittene Zeichnung (clip-path, z. B. Stadtplan der Karte): was übersteht, ist unsichtbar und zählt nicht
        if (element.closest("[clip-path]")) return;
        const overflow = element.scrollWidth - element.clientWidth;
        if (overflow > 1 && element.clientWidth > 0) need = Math.max(need, width + overflow);
        const right = element.getBoundingClientRect().right - holder.getBoundingClientRect().right;
        if (right > 1) need = Math.max(need, width + right);
      });
      if (need > width + 1 && width > 0) inner.style.zoom = String(Math.max(0.5, width / need));
    });
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(root);
    return () => observer.disconnect();
  });
  const loose = hits.filter((hit) => hit.row === undefined || hit.row < 0 || hit.row >= lines.length || !lines.length);
  const looseTexts = groupHits(loose);
  const looseList = looseTexts.length > 0 && (
    <ul className="ww-loose" aria-label="Deine Fehler">
      {looseTexts.map((text, index) => (
        <li key={index}>
          <span className="ww-you"><RichText text={text} formulas /></span>
        </li>
      ))}
    </ul>
  );

  if (!lines.length) {
    if (!step.explanation && !looseTexts.length) return null;
    return (
      <div ref={setRef} className={"way-wrap " + className}>
        {step.explanation && (
          <div className="note-line way" aria-label="Rechenweg">
            <Route size={20} aria-hidden="true" /> <span><RichText text={step.explanation} formulas /></span>
          </div>
        )}
        {looseList}
      </div>
    );
  }

  if (!lines.some((line) => line.title)) {
    return (
      <div ref={setRef} className={"worked " + className} aria-label="Lösungsweg">
        <p className="worked-head"><Route size={20} aria-hidden="true" /> So geht’s</p>
        <ol className="worked-lines">
          {lines.map((line, index) => (
            <li key={index} className={hits.some((hit) => hit.row === index) ? "is-hit" : undefined}>
              <span className="worked-text"><RichText text={line.text} formulas /></span>
              {line.calc && line.calc.length > 0 && <span className="worked-calc">{line.calc.map((item, n) => <span key={n}><RichText text={item} formulas="calc" /></span>)}</span>}
              {line.math && <span className="worked-calc"><MathView tex={line.math} align="left" /></span>}
              {line.show && line.show.length > 0 && <div className="worked-show"><ContentView content={line.show} /></div>}
              {groupHits(hits.filter((hit) => hit.row === index), [line.text]).map((text, n) => <span key={n} className="ww-you"><RichText text={text} formulas /></span>)}
            </li>
          ))}
        </ol>
        {looseList}
      </div>
    );
  }

  const result = step.content ? stepResult(step.content) : null;
  // nach dem 2. Fehlversuch bei langen Wegen: nur die markierten Zeilen offen, die übrigen auf den Titel eingeklappt
  const marked = new Set(hits.flatMap((hit) => (hit.row !== undefined && hit.row >= 0 && hit.row < lines.length ? [hit.row] : [])));
  const gapCount = step.content ? collectGaps({ content: step.content }).length : 1;
  const collapsible = gapCount > 1 && marked.size > 0 && lines.length >= 4 && lines.length - marked.size >= 2;
  const collapsed = (index: number) => collapsible && !openAll && !marked.has(index);
  return (
    <div ref={setRef} role="region" className={"ww " + className} aria-label="Lösungsweg">
      <div className="ww-h">
        <Route size={22} aria-hidden="true" /><span>Lösungsweg</span>
        {collapsible && (
          <button type="button" className="ww-all" aria-expanded={openAll} onClick={() => setOpenAll((value) => !value)} data-keep-enter>
            {openAll ? "Nur deine Stellen" : "Alle Zeilen zeigen"}
          </button>
        )}
      </div>
      {lines.map((line, index) => {
        const own = hits.filter((hit) => hit.row === index);
        const right = (line.calc?.length ?? 0) > 0 || (line.show?.length ?? 0) > 0 || !!line.math;
        if (collapsed(index)) {
          return (
            <button key={index} type="button" className="ww-row ww-mini" onClick={() => setOpenAll(true)} data-keep-enter aria-label={`Zeile ${index + 1}: ${line.title ?? ""}, aufklappen`}>
              <span className="ww-num" aria-hidden="true">{index + 1}</span><span><RichText text={line.title ?? ""} formulas /></span>
            </button>
          );
        }
        return (
          <div key={index} className={"ww-row" + (own.length ? " err" : "") + (right ? "" : " no-pic")}>
            <div className="ww-rt">
              <div className="ww-tl"><span className="ww-num" aria-hidden="true">{index + 1}</span><span><RichText text={line.title ?? ""} formulas /></span></div>
              <p><RichText text={line.text} formulas /></p>
              {groupHits(own, [line.text, line.title, ...(line.calc ?? [])]).map((text, n) => (
                <p key={n} className="ww-you"><RichText text={text} formulas /></p>
              ))}
            </div>
            {right && (
              <div className="ww-rp">
                {line.calc && line.calc.length > 0 && <div className="ww-calc">{line.calc.map((item, n) => <div key={n}><RichText text={item} formulas="calc" /></div>)}</div>}
                {line.math && <div className="ww-calc ww-math"><MathView tex={line.math} align="left" /></div>}
                {line.show && line.show.length > 0 && <div className="ww-show"><ContentView content={line.show} /></div>}
              </div>
            )}
          </div>
        );
      })}
      {result && (
        <div className="ww-res">
          <div className="ww-res-l"><Check size={20} strokeWidth={2.6} aria-hidden="true" />Ergebnis</div>
          <div className="ww-res-v">{result}</div>
        </div>
      )}
      {looseList}
    </div>
  );
}

/**
 * „Deine Antwort“ mit Bezug: die ganze Zeile (Lückentext oder Tabellenzeile) mit den eigenen Eingaben, das gemeinte
 * Feld hervorgehoben – z. B. „8 546 824 [<] 8 446 824“. null, wenn sich die Zeile nicht sauber zeigen lässt.
 */
export function ownLine(content: readonly Content[], gaps: readonly AnyGap[], inputs: readonly GapInput[], target: number): ReactNode | null {
  const gap = gaps[target];
  if (!gap || !("gap" in gap)) return null;
  let parts: Inline[] | null = null;
  for (const node of content) {
    if (node.t === "text" && node.parts.includes(gap as Inline)) { parts = node.parts; break; }
    if (node.t === "table") {
      const row = node.rows.find((cells) => cells.some((cell) => cell.includes(gap as Inline)));
      if (row) { parts = row.flatMap((cell, index) => (index ? [" · ", ...cell] : cell)); break; }
    }
  }
  if (!parts || parts.some((part) => typeof part === "object" && ("frac" in part || "pow" in part))) return null;
  const gapCount = parts.filter((part) => typeof part === "object" && "gap" in part).length;
  const textLength = parts.reduce((n, part) => n + (typeof part === "string" ? part.length : "bold" in part ? part.bold.length : 6), 0);
  if (gapCount > 3 || textLength > 70) return null;
  return parts.map((part, key) => {
    if (typeof part === "string") return <RichText key={key} text={part} />;
    if ("bold" in part) return <strong key={key}>{part.bold}</strong>;
    if (!("gap" in part)) return null;
    const index = gaps.indexOf(part as AnyGap);
    const own = index >= 0 ? ownText(part as AnyGap, inputs[index]) : undefined;
    return <span key={key} className={"fb-ybox" + (index === target ? "" : " other")}>{own ?? "…"}</span>;
  });
}
