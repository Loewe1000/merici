// Zeichnet den Inhaltsbaum einer Aufgabe (Format v2) – mit eingebetteten Lücken.
import { BrokenNode, ErrorBoundary, objectKey } from "@schule/kern/src/ui/ErrorBoundary";
import { ScrollX } from "./ScrollX";
import { drawProblem } from "./drawGuard";
import { Fragment, createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { GapContext } from "./gapContext";
import { Check, ClipboardCopy, Info, Undo2, X } from "lucide-react";
import { tableToGeoGebra } from "../../content/paste";
import { narrowEquationTex } from "../../content/math";
import { type Content, type FracInline, type GapInput, type Inline, type NumberGap, type PowInline } from "../../content/types";
import { formatNumber } from "../../content/check";
import { ErrorFlag, NumberField, SelectField, TermField, useGap, type FieldVariant } from "./gaps";
import { BarsView, MapView, NumberLineView, TallyView } from "./charts";
import { FigureView, GridView } from "./drawings";
import { CoordView } from "./coord";
import { Coord3View } from "./coord3";
import { SketchView } from "./sketch";
import { Solid3View } from "./solid3";
import { MatchView as MatchBoard } from "./match";
import { NestedMatchView } from "./venn";
import { BalanceView, ClockView, PieView, StripView, WheelView } from "./diagrams";
import { ShareView } from "./share";
import { ColumnView, CrossNumberView } from "./column";
import { LatticeView } from "./lattice";
import { RichText } from "./richText";
import { useDragDrop } from "./dragDrop";
import { fachAnsicht } from "./fachAnsicht";
import { GAP_MARK, splitLabelColon } from "../../content/labelcolon";
import { MathView } from "./MathView";
import { FourfoldView, SolsetView, TreeView } from "./formatViews";
import { EqChainView } from "./eqchain";
import { OpChainView } from "./opchain";
import { UnitCircleView } from "./params";
import { ConstrView } from "./constr";
import { BoxplotView, HistView } from "./stats";
import { ChanceView } from "./chance";
import { DistView } from "./dist";
import { ArrowDiagView } from "./arrowdiag";
import { SketchZoom } from "./zoom";
import { FigCell, FigRowView, ObjectView } from "./figrow";
import "./formats.css";
import "./content.css";

/** neue Zeile (Stimmt, aber …): nur die Zeile mit den offenen Feldern, am „=“ der Zeile darüber ausgerichtet */
export interface LineSwap { node: Content; align: LineAlign }
export interface LineAlign {
  /** Gleichungskette: „=“ der letzten Zeile darüber; sonst das index-te „=“ der Zeile darüber */
  aligned: boolean;
  index: number;
}

/** kleines Bild neben dem Text (image mit side) */
const isSide = (node: Content | undefined): node is Extract<Content, { t: "image" }> => node?.t === "image" && !!node.side;

/** Seite einer Sprechblase im Klassenchat: aufeinanderfolgende Blasen wechseln links und rechts */
const BubbleSide = createContext<"left" | "right">("left");
/** kleine Bilder der Zuordnungszeilen (siehe fachAnsicht.zuordnungsBild) */
const ZuordnungsBild = createContext<((zeile: number) => ReactNode) | null>(null);
const isBubble = (node: Content | undefined) => node?.t === "text" && !!node.bubble;
function bubbleSideAt(content: readonly Content[], index: number): "left" | "right" {
  let run = 0;
  while (index - run - 1 >= 0 && isBubble(content[index - run - 1])) run++;
  return run % 2 ? "right" : "left";
}

/** Initialen aus dem Namen („Mia:“ → „M“, „Anna Lena“ → „AL“) */
function initialsOf(name: string): string {
  const words = name.replace(/[:：]\s*$/, "").trim().split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words.slice(0, 2).map((w) => w[0]).join("") : (words[0] ?? "").slice(0, 1)).toLocaleUpperCase("de");
}

/** Sprechblase (text mit bubble): fetter erster Teil = Name als Initialen-Kreis, danach die Aussage in der Blase */
function BubbleView({ node }: { node: Extract<Content, { t: "text" }> }) {
  const side = useContext(BubbleSide);
  const [first, ...rest] = node.parts;
  const name = first && typeof first === "object" && "bold" in first ? first.bold.replace(/[:：]\s*$/, "").trim() : "";
  const say = name ? (typeof rest[0] === "string" ? [rest[0].replace(/^\s+/, ""), ...rest.slice(1)] : rest) : node.parts;
  return (
    <div className={"ct-bubble " + side}>
      {name && <span className="bb-ava" aria-hidden="true">{initialsOf(name)}</span>}
      <p className="bb-body">
        {name && <span className="bb-name">{name}</span>}
        <span className="bb-say"><Inlines parts={say} /></span>
      </p>
    </div>
  );
}

// Escape bei offenem Auswahlmenü schließt nur das Menü. Hat der Knopf den Fokus nicht (Antippen fokussiert ihn nicht überall), käme Escape sonst
// beim Aufgaben-Player an und öffnete „Aufhören?“. Das Ereignis wird dann hier abgefangen und das Menü über den Knopf geschlossen.
if (typeof window !== "undefined") {
  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const open = document.querySelector<HTMLButtonElement>('.mm-select-button[aria-expanded="true"]');
    if (!open || event.target === open) return; // mit Fokus am Knopf erledigt das Auswahlfeld es selbst
    event.preventDefault();
    event.stopPropagation();
    open.click();
  }, true);
}

export function ContentView({ content, before, swap }: { content: readonly Content[]; before?: Readonly<Record<number, ReactNode>>; swap?: Readonly<Record<number, LineSwap>> }) {
  const renderAt = (index: number) => (
    <Fragment key={index}>
      {before?.[index]}
      {swap?.[index] ? <LineUp align={swap[index].align}><Node node={swap[index].node} /></LineUp>
        : isBubble(content[index]) ? <BubbleSide.Provider value={bubbleSideAt(content, index)}><Node node={content[index]} /></BubbleSide.Provider>
        : content[index].t === "match" ? <ZuordnungsBild.Provider value={fachAnsicht().zuordnungsBild?.(content, index) ?? null}><Node node={content[index]} /></ZuordnungsBild.Provider>
        : <Node node={content[index]} />}
    </Fragment>
  );
  // Seitenbilder (side) gehören zum nächsten Inhalt, sonst zum vorigen: beide stehen in einer Reihe, Bild rechts
  const groups: { main: number[]; side?: number; pair?: boolean }[] = [];
  for (let index = 0; index < content.length; index++) {
    // zusammengehörende Inhalte des Fachs (z. B. Szene und Säulen): nebeneinander, auf schmalem Bildschirm untereinander
    const next = content[index + 1];
    if (next && !swap?.[index] && !swap?.[index + 1] && fachAnsicht().paar?.(content[index], next)) { groups.push({ main: [index, index + 1], pair: true }); index++; continue; }
    if (isSide(content[index])) {
      if (next && !isSide(next)) { groups.push({ main: [index + 1], side: index }); index++; continue; }
      const last = groups[groups.length - 1];
      if (last && last.side === undefined) { last.side = index; continue; }
    }
    groups.push({ main: [index] });
  }
  return (
    <div className="ct">
      {groups.map((group) => group.pair
        ? <div key={group.main[0]} className="ct-pair">{group.main.map(renderAt)}</div>
        : group.side === undefined
        ? renderAt(group.main[0])
        : (
          <div key={group.main[0]} className="ct-side">
            <div className="ct-side-main">{group.main.map(renderAt)}</div>
            <div className="ct-side-pic"><Node node={content[group.side]} /></div>
          </div>
        ))}
    </div>
  );
}

/** Gleichheitszeichen eines Blocks in Lesereihenfolge (MathML <mo>= und „=“ im Fließtext; nicht in Eingabefeldern) */
function equalsRects(root: Element, lastRow: boolean): DOMRect[] {
  let scope: Element = root;
  if (lastRow) { const rows = root.querySelectorAll("mtr"); if (rows.length) scope = rows[rows.length - 1]; }
  const out: DOMRect[] = [];
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === 1) {
      const element = node as Element;
      if (element.localName === "mo" && element.textContent?.trim() === "=" && !element.closest(".mm-slot")) out.push(element.getBoundingClientRect());
      continue;
    }
    const text = node as Text;
    const parent = text.parentElement;
    if (!parent || parent.closest("math, .mm-slot, input, [class*='gap-']")) continue;
    for (let at = text.data.indexOf("="); at >= 0; at = text.data.indexOf("=", at + 1)) {
      const range = document.createRange();
      range.setStart(text, at);
      range.setEnd(text, at + 1);
      out.push(range.getBoundingClientRect());
    }
  }
  return out;
}

/** eine Zeile in einer Reihe untereinander stehender Zeilen: schiebt sich so, dass ihr „=“ unter dem „=“ der Zeile davor steht */
export function LineUp({ children, align }: { children: ReactNode; align?: LineAlign }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !align) return;
    const place = () => {
      let prev = el.previousElementSibling;
      if (prev?.classList.contains("ct-lines")) prev = prev.lastElementChild;
      el.style.transform = "";
      if (!prev) return;
      const above = equalsRects(prev, align.aligned)[align.aligned ? 0 : align.index];
      const own = equalsRects(el, false)[0];
      if (!above || !own) return;
      const box = (el.querySelector(".mm-formula") ?? el).getBoundingClientRect();
      const parent = el.parentElement?.getBoundingClientRect();
      let dx = above.left - own.left;
      if (parent) dx = Math.max(parent.left - box.left, Math.min(dx, parent.right - box.right));
      if (Math.abs(dx) > 0.5) el.style.transform = `translateX(${Math.round(dx)}px)`;
    };
    place();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(place);
    observer.observe(el);
    const prev = el.previousElementSibling;
    if (prev) observer.observe(prev.classList.contains("ct-lines") && prev.lastElementChild ? prev.lastElementChild : prev);
    window.addEventListener("resize", place);
    return () => { observer.disconnect(); window.removeEventListener("resize", place); };
  });
  return <div ref={ref} className="ct-line">{children}</div>;
}

/** ein einzelner Inhalt (z. B. eine frühere Zeile mit eigenem Lücken-Zustand) */
export function ContentNode({ node }: { node: Content }) {
  return <Node node={node} />;
}

/** führendes \text{Wörter} einer Formel mit Lücken → normaler Text davor (Zeilennamen wie „I“ und Einheiten bleiben in der Formel) */
function splitLeadText(tex: string): { text: string; rest: string } | null {
  const match = /^\\text\{([^{}$\\]*)\}/.exec(tex);
  if (!match) return null;
  const text = match[1].trim();
  if (!/[A-Za-zÄÖÜäöüß]{4,}/.test(text) && !/[A-Za-zÄÖÜäöüß]+\s+[A-Za-zÄÖÜäöüß]+/.test(text)) return null;
  const rest = tex.slice(match[0].length).replace(/^(?:\\[ ,;:]|\s)+/, "");
  if (!rest) return null;
  return { text, rest };
}

/**
 * Abbildung: eigene Bilder (/api/workshop/images/…), Bilder der App (fachAnsicht.bildPfade) oder ein Bild aus dem Vorrat des Fachs
 * (fachAnsicht.bild, z. B. "geraet:ventilator"). Sonst nur die Beschreibung.
 */
function ImageView({ node }: { node: Extract<Content, { t: "image" }> }) {
  const device = fachAnsicht().bild?.(node.src) ?? null;
  const src = device?.src ?? node.src;
  const safe = !!device || /^\/api\/workshop\/images\/[A-Za-z0-9_-]+$/.test(node.src) || !!fachAnsicht().bildPfade?.test(node.src);
  // Bild fehlt (gelöscht, nicht erreichbar): statt stiller Lücke der Alternativtext im Rahmen
  const [failed, setFailed] = useState(false);
  return (
    <figure className={"ct-image" + (node.align === "center" || node.align === "right" ? ` align-${node.align}` : "") + (node.frame === false ? " no-frame" : "") + (node.side ? " side" : "")} style={node.side ? { width: Math.min(140, Math.max(96, Number(node.width) > 0 ? Number(node.width) : 120)) } : { maxWidth: Math.min(Number(node.width) > 0 ? Number(node.width) : 360, 640) }}>
      {device && !device.src
        ? <svg className="ct-image-device" viewBox={device.viewBox} role="img" aria-label={node.alt} focusable="false" dangerouslySetInnerHTML={{ __html: device.markup }} />
        : safe && !failed ? <img src={src} alt={node.alt} loading="lazy" onError={() => setFailed(true)} /> : <div className="ct-image-missing">{node.alt || "Bild fehlt"}</div>}
      {node.caption && <figcaption>{node.caption}</figcaption>}
    </figure>
  );
}

function Node({ node }: { node: Content }) {
  // Maße, die den Tab hängen würden (Schrittweite 0, Millionen Markierungen): gar nicht erst zeichnen
  const tooBig = drawProblem(node as never);
  if (tooBig) return <BrokenNode reason={tooBig} />;
  // je Darstellung abgesichert: ein kaputter Knoten (Tippfehler im Typ, fehlende Felder) legt nicht die ganze Seite lahm
  return <ErrorBoundary where="inhalt" resetKey={objectKey(node)} fallback={() => <BrokenNode />}><SketchZoom node={node}><NodeView node={node} /></SketchZoom></ErrorBoundary>;
}

/** Info-Kasten der Erarbeitung */
function InfoBox({ node }: { node: Extract<Content, { t: "info" }> }) {
  return (
    <section className="ct-info" aria-label={`Info: ${node.title}`}>
      <p className="ct-info-title"><Info size={20} aria-hidden="true" /> <RichText text={node.title} /></p>
      {node.text.map((text, index) => <p key={index}><RichText text={text} formulas /></p>)}
      {node.show && node.show.length > 0 && <ContentView content={node.show} />}
    </section>
  );
}

/** Regel oder Verfahren als nummerierte Schritte */
function RuleBox({ node }: { node: Extract<Content, { t: "rule" }> }) {
  return (
    <section className="ct-rule" aria-label={node.title}>
      <p className="ct-rule-title"><RichText text={node.title} /></p>
      {node.steps.length === 1
        ? <p><RichText text={node.steps[0]} formulas /></p>
        : <ol>{node.steps.map((text, index) => <li key={index}><RichText text={text} formulas /></li>)}</ol>}
    </section>
  );
}

function NodeView({ node }: { node: Content }) {
  switch (node.t) {
    // ohne Eingabefelder: normaler Zeilenabstand (der große ist nur für Zeilen mit Feldern gedacht)
    // Hinweis „Skizze, nicht maßstäblich“ unter einer Zeichnung: klein und grau wie eine Bildunterschrift
    case "text": if (node.bubble) return <BubbleView node={node} />;
      return <p className={"ct-text" + (node.parts.some(hasField) ? "" : " ct-plain") + (isScaleNote(node.parts) ? " ct-scale-note" : "")}><Inlines parts={node.parts} /></p>;
    // Koordinatengleichung ☐x₁ + ☐x₂ + ☐x₃ = ☐: auf schmalen Bildschirmen zweizeilig statt stark verkleinert
    case "math": {
      // Wörter vor der Formel („Anzahl = ☐“, „Möglichkeiten: ☐“) stehen als normaler Text, nicht in Mathe-Schrift
      const lead = node.slots?.length ? splitLeadText(node.tex) : null;
      const view = (tex: string) => <MathView tex={tex} narrowTex={node.groups?.some((g) => g.kind === "coordEq") ? narrowEquationTex(tex) : null} slots={node.slots} align={node.align} label={node.label} arcs={node.arcs} />;
      return lead
        ? <div className="ct-math ct-lead"><span className="ct-lead-text">{lead.text}</span>{view(lead.rest)}</div>
        : <div className="ct-math">{view(node.tex)}</div>;
    }
    case "info": return <InfoBox node={node} />;
    case "rule": return <RuleBox node={node} />;
    case "table": return <TableView node={node} />;
    case "placevalue": return <PlaceValueView node={node} />;
    case "tally": return <TallyView node={node} />;
    case "bars": return <BarsView node={node} />;
    case "numberline": return <NumberLineView node={node} />;
    case "map": return <MapView node={node} />;
    case "figure": return <FigureView node={node} />;
    case "grid": return <GridView node={node} />;
    case "coord": return <CoordView node={node} />;
    case "coord3": return <Coord3View node={node} />;
    case "sketch": return <SketchView node={node} />;
    case "solid3d": return <Solid3View node={node} />;
    case "column": return <ColumnView node={node} />;
    case "lattice": return <LatticeView node={node} />;
    case "choice": return <ChoiceView node={node} />;
    case "sort": return <SortView node={node} />;
    case "match": return <MatchView node={node} />;
    case "crossnumber": return <CrossNumberView node={node} />;
    case "pie": return <PieView node={node} />;
    case "strip": return <StripView node={node} />;
    case "clock": return <ClockView node={node} />;
    case "wheel": return <WheelView node={node} />;
    case "share": return <ShareView node={node} />;
    case "image": return <ImageView node={node} />;
    case "balance": return <BalanceView node={node} />;
    case "solset": return <SolsetView node={node} />;
    case "eqchain": return <EqChainView node={node} />;
    case "opchain": return <OpChainView node={node} />;
    case "unitcircle": return <UnitCircleView node={node} />;
    case "figrow": return <FigRowView node={node} render={(item) => <ContentView content={[item]} />} />;
    case "object": return <ObjectView node={node} />;
    case "constr": return <ConstrView node={node} />;
    case "hist": return <HistView node={node} />;
    case "boxplot": return <BoxplotView node={node} />;
    case "chance": return <ChanceView node={node} />;
    case "dist": return <DistView node={node} />;
    case "arrowdiag": return <ArrowDiagView node={node} />;
    case "tree": return <TreeView node={node} renderInline={(parts) => <Inlines parts={parts} />} />;
    case "fourfold": return <FourfoldView node={node} renderInline={(parts) => <Inlines parts={parts} />} />;
    // unbekannte Darstellung (z. B. Tippfehler im Werkstatt-JSON): sichtbarer Hinweis statt einer stillen Lücke
    default: {
      // Knoten, die nur ein Fach kennt (Physik: flow, konten, kaestchen, bewegung): siehe fachAnsicht.ts
      const Own = fachAnsicht().knoten?.get(String((node as { t?: unknown }).t));
      if (Own) return <Own node={node as never} />;
      return <BrokenNode reason={`unbekannte Darstellung „${String((node as { t?: unknown }).t).slice(0, 40)}“`} />;
    }
  }
}

/** Rechenzeichen bzw. letztes Wort direkt vor einem Feld („=“, „x =“ → „=“): bricht mit dem Feld um, nie allein am Zeilenende */
/** kurzes Wort direkt hinter einem Bruch (mit höchstens einem Leerzeichen davor): „ m“, „ Pizzen.“, „.“ */
const FRAC_TAIL = /^ ?[^\s$*_\\/]{1,10}(?=\s|$)/;
const GLUE = /(?<!\S)(\S{1,3}\s*)$/;
/** Satzzeichen am Anfang des Textes hinter einem Feld (bleibt beim Feld) – auch ein angehängtes Wortende wie „☐-mal“, „☐-fache“ */
const PUNCT_TAIL = /^(?:[.,;:!?)]+|-\p{L}{1,8}[.,;:!?)]*)(?=\s|$)/u;
/** Hinweis in Klammern hinter dem letzten Feld („(Abweichung bis 0,02 ist erlaubt)“, „(gerundet)“): eigene, leise Zeile */
const ASIDE = /^\s*\(((?:Abweichung|Toleranz|gerundet|auf [^()]{1,20} genau|runde|Rundung)[^()]*)\)\s*$/i; // nur ein ganzes kurzes Wort („=“, „x =“), nie das Ende eines längeren („Lila:“ → „la:“)

/** Darf das letzte kurze Stück mit dem Feld umbrechen? Nicht bei Auszeichnung; ganze Formeln ($…$, z. B. „$x$ =“) davor stören nicht */
const canGlue = (part: string) => !/[$*_\\]/.test(part.replace(/\$[^$\n]+\$/g, ""));
/** Eingabefeld (keine Auszeichnung, kein Bruch, keine Potenz) */
const isFieldPart = (part: Inline | undefined) => part !== undefined && typeof part !== "string" && !("bold" in part) && !("frac" in part) && !("pow" in part);
/** Stück, das mit dem Feld umbricht: „=“, „x =“ – auch ein kurzer Name in Matheschrift davor („$x$ =“) */
const glueOf = (part: string): string | null => {
  if (!canGlue(part)) return null;
  const named = /(?<!\S)(\$[^$\n]{1,16}\$\s*[=<>≤≥≠+−\-·:|]{1,2}\s*)$/.exec(part);
  if (named) return named[1];
  const glue = GLUE.exec(part);
  // nur wenn das Stück auf ein Rechenzeichen endet („=“, „x =“, „ :“) – „0:“ ist ein Doppelpunkt hinter einer Aussage („f′(0) < 0:“)
  return glue && !glue[1].includes("$") && /(?:[=<>≤≥≠+−\-·|]|(?:^|\s):)\s*$/.test(glue[1]) ? glue[1] : null;
};
/** Wort direkt hinter einem Bruch, das mit dem Bruch zusammen umbricht – aber nicht das Rechenzeichen, das schon mit dem
 * folgenden Feld zusammensteht („1/6 = ☐“: das „=“ gehört zum Feld, sonst würde das Feld gar nicht gezeichnet) */
const fracTail = (text: string, after: Inline | undefined) => (isFieldPart(after) && glueOf(text) ? null : FRAC_TAIL.exec(text));

/** Eingabefeld im Text (Lücke, auch im Bruch oder in der Potenz) */
const isGapItem = (item: unknown) => typeof item === "object" && item !== null;
const hasField = (part: Inline) => typeof part === "object" && !("bold" in part) && ("frac" in part ? [part.frac.whole, part.frac.num, part.frac.den].some(isGapItem) : "pow" in part ? [part.pow.base, part.pow.exp].some(isGapItem) : true);

/** Zeilenumbruch hinter einer Beschriftung („y = 3:“ ⏎ „4 · ☐ + 2 = ☐“), siehe content/labelcolon.ts */
const LABEL_BREAK = "\u2028";

/** Text eines Teils für die Erkennung: Eingabefelder als Platzhalter */
const flatPart = (part: Inline): string => {
  if (typeof part === "string") return part;
  if ("bold" in part) return part.bold;
  const item = (value: unknown) => (typeof value === "string" || typeof value === "number" ? String(value) : GAP_MARK);
  if ("frac" in part) return `${part.frac.whole === undefined ? "" : item(part.frac.whole) + " "}${item(part.frac.num)}/${item(part.frac.den)}`;
  if ("pow" in part) return `${item(part.pow.base)}^${item(part.pow.exp)}`;
  return GAP_MARK;
};

/** Doppelpunkt hinter einer Beschriftung vor einer Rechnung: Zeilenumbruch danach (nur Anzeige) */
function breakLabelColons(parts: readonly Inline[]): readonly Inline[] {
  let out: Inline[] | null = null;
  parts.forEach((part, index) => {
    const found = typeof part === "string" && part.includes(":") ? splitLabelColon(part, parts.slice(index + 1).map(flatPart).join("")) : null;
    if (!found) { out?.push(part); return; }
    out ??= parts.slice(0, index);
    out.push(found.label, LABEL_BREAK);
    if (found.rest) out.push(found.rest);
  });
  return out ?? parts;
}

export function Inlines({ parts: rawParts }: { parts: readonly Inline[] }) {
  const parts = fachAnsicht().beschriftungUmbrechen ? breakLabelColons(rawParts) : rawParts;
  const field = (part: Inline, index: number) => {
    if (typeof part === "string" || "bold" in part || "frac" in part || "pow" in part) return null;
    if (part.gap === "number") return <NumberField key={index} gap={part} />;
    if (part.gap === "term" || part.gap === "equation" || part.gap === "interval") return <TermField key={index} gap={part} />;
    return <SelectField key={index} gap={part} />;
  };
  return (
    <>
      {parts.map((part, index) => {
        const next = parts[index + 1];
        const nextIsField = next !== undefined && typeof next !== "string" && !("bold" in next) && !("frac" in next) && !("pow" in next);
        if (part === LABEL_BREAK) return <br key={index} className="label-break" />;
        if (typeof part === "string") {
          // Satzzeichen steht schon beim Feld davor
          const before = parts[index - 1];
          if (before !== undefined && typeof before === "object" && !("bold" in before) && !("frac" in before) && !("pow" in before)) {
            const punct = PUNCT_TAIL.exec(part);
            if (punct) { part = part.slice(punct[0].length); if (!part) return null; }
          }
          const aside = index === parts.length - 1 && index > 0 && hasField(parts[index - 1]) ? ASIDE.exec(part) : null;
          if (aside) return <span key={index} className="ct-aside"><RichText text={aside[1]} /></span>;
          // erstes Wort steht schon beim Bruch davor („… Pizzen.“)
          const prev = parts[index - 1];
          const lead = prev !== undefined && typeof prev === "object" && "frac" in prev ? fracTail(part, next) : null;
          if (lead) { part = part.slice(lead[0].length); if (!part) return null; }
          // „lhs = rhs“: das „=“ wandert mit dem rechten Feld in die nächste Zeile (kurze Zeichen ohne Formel/Auszeichnung)
          const glue = nextIsField ? glueOf(part) : null;
          if (glue) {
            const head = part.slice(0, part.length - glue.length);
            const behind = parts[index + 2], after = typeof behind === "string" ? PUNCT_TAIL.exec(behind) : null;
            return (
              <Fragment key={index}>
                {head && <span><RichText text={head} formulas /></span>}
                <span className="gap-glue"><span><RichText text={glue} formulas /></span>{field(next, index + 1)}{after && <span><RichText text={after[0]} /></span>}</span>
              </Fragment>
            );
          }
          return <span key={index}><RichText text={part} formulas /></span>;
        }
        // schon mit dem Rechenzeichen davor gezeichnet
        const previous = parts[index - 1];
        if (typeof previous === "string" && field(part, index) && glueOf(previous)) return null;
        if ("bold" in part) return <strong key={index}>{part.bold}</strong>;
        if ("frac" in part) {
          // Einheit/Wort direkt hinter dem Bruch nicht allein in die nächste Zeile umbrechen
          const tail = typeof next === "string" ? fracTail(next, parts[index + 2]) : null;
          return tail ? <span key={index} className="gap-glue"><FracView frac={part.frac} /><span><RichText text={tail[0]} /></span></span> : <FracView key={index} frac={part.frac} />;
        }
        if ("pow" in part) return <PowView key={index} pow={part.pow} />;
        // Satzzeichen direkt hinter dem Feld („… wenn ☐.“) nicht allein in die nächste Zeile umbrechen
        const punct = typeof next === "string" ? PUNCT_TAIL.exec(next) : null;
        return punct ? <span key={index} className="punct-glue">{field(part, index)}<span><RichText text={punct[0]} /></span></span> : field(part, index);
      })}
    </>
  );
}

// ---------------------------------------------------------------------------
// Bruch und Potenz im Fließtext

type Piece = number | NumberGap;

function PieceView({ piece, variant, label }: { piece: Piece; variant: FieldVariant; label: string }) {
  return typeof piece === "number" ? <>{formatNumber(piece)}</> : <NumberField gap={piece} variant={variant} label={label} />;
}

const pieceText = (piece: Piece | undefined) => (piece === undefined ? "" : typeof piece === "number" ? formatNumber(piece) : "Lücke");

function FracView({ frac }: { frac: FracInline["frac"] }) {
  const spoken = `${frac.whole !== undefined ? pieceText(frac.whole) + " ganze und " : ""}${pieceText(frac.num)} durch ${pieceText(frac.den)}`;
  const body = (
    <span className="frac" role="group" aria-label={"Bruch " + spoken}>
      <span className="frac-num"><PieceView piece={frac.num} variant="frac" label="Zähler" /></span>
      <span className="frac-bar" aria-hidden="true" />
      <span className="frac-den"><PieceView piece={frac.den} variant="frac" label="Nenner" /></span>
    </span>
  );
  if (frac.whole === undefined) return body;
  return (
    <span className="mixed">
      <span className="mixed-whole"><PieceView piece={frac.whole} variant="frac" label="Ganze" /></span>
      {body}
    </span>
  );
}

function PowView({ pow }: { pow: PowInline["pow"] }) {
  return (
    <span className="pow" role="group" aria-label={`Potenz ${pieceText(pow.base)} hoch ${pieceText(pow.exp)}`}>
      <span className="pow-base"><PieceView piece={pow.base} variant="frac" label="Basis" /></span>
      <span className="pow-exp"><PieceView piece={pow.exp} variant="exp" label="Exponent" /></span>
    </span>
  );
}

// ---------------------------------------------------------------------------
// Tabelle

/** Zelle nur mit einer Zahl (auch mit kurzer Einheit) oder einer Lücke: zentriert (Wertetabellen) */
const NUM_CELL = /^[−+-]?[\d\s\u202F.,]+\s?(%|€|°C?|cm|mm|m|km|g|kg|l|ml|h|min|s)?$/;
function numericCell(cell: readonly Inline[]): boolean {
  const parts = cell.filter((p) => !(typeof p === "string" && !p.trim()));
  if (parts.length !== 1) return false;
  const only = parts[0];
  return typeof only === "string" ? NUM_CELL.test(only.trim()) : typeof only === "object" && only !== null && "gap" in only;
}

/** Rechenmauer: Stein in Spalte c belegt die Rasterspalten c+1 und c+2 – so sitzt er mittig über seinen zwei Trägern */
function WallView({ node }: { node: Extract<Content, { t: "table" }> }) {
  const cols = Math.max(...node.rows.map((row) => row.length)) + 1;
  const empty = (cell: readonly Inline[]) => cell.every((part) => typeof part === "string" && !part.trim());
  return (
    <ScrollX>
      <div className="ct-wall" role="group" aria-label="Rechenmauer" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {node.rows.flatMap((row, r) => row.map((cell, c) => (empty(cell) ? null : (
          <div key={`${r}-${c}`} className={"ct-wall-brick" + (numericCell(cell) ? " num" : "")} style={{ gridRow: r + 1, gridColumn: `${c + 1} / span 2` }}>
            <Inlines parts={cell} />
          </div>
        ))))}
      </div>
    </ScrollX>
  );
}

function TableView({ node }: { node: Extract<Content, { t: "table" }> }) {
  if (node.wall) return <WallView node={node} />;
  if (node.arrows && (node.arrows.left || node.arrows.right)) return <ArrowTableView node={node} />;
  return <GridTableView node={node} />;
}

// ---------------------------------------------------------------------------
// Dreisatz-Tabelle mit gebogenen Rechenpfeilen außen (table.arrows)

const filledCell = (cell: readonly Inline[] | undefined): boolean => !!cell?.some((part) => (typeof part === "string" ? part.replace(/↓/g, "").trim() !== "" : true));
const hasGap = (cell: readonly Inline[]): boolean => cell.some((part) => typeof part === "object" && part !== null && "gap" in part);
/** Beschriftung ohne den Text-Pfeil „↓ “ (der Pfeil wird gezeichnet) */
function arrowLabel(cell: readonly Inline[]): Inline[] {
  const parts = [...cell];
  if (typeof parts[0] === "string") parts[0] = parts[0].replace(/^\s*↓\s*/, "");
  if (parts[0] === "") parts.shift();
  return parts;
}

/** Pfeil-Beschriftung: Rechenzeichen groß, Wörter („gleiche Zahl“) klein, Lücken wie sonst */
function LabelParts({ parts }: { parts: readonly Inline[] }) {
  return (
    <>
      {parts.map((part, index) => {
        if (typeof part !== "string") return <Inlines key={index} parts={[part]} />;
        const text = part.trim();
        if (!text) return null;
        const op = /^([:·])\s*(.*)$/.exec(text);
        const rest = op ? op[2] : text;
        return (
          <Fragment key={index}>
            {op && <span className="at-op">{op[1]}</span>}
            {rest && (/\p{L}/u.test(rest) ? <span className="at-note">{rest}</span> : <span className="at-num">{rest}</span>)}
          </Fragment>
        );
      })}
    </>
  );
}

/**
 * Halber Bogen in einer Zeile: unten = Start (aus der Zeilenmitte nach außen), oben = Ende (von außen zur Zeilenmitte, mit Spitze),
 * through = senkrecht durch eine leer gelassene Zwischenzeile (Pfeil über zwei Zeilen, table.chain.free)
 */
function ArcHalf({ half, tone }: { half: "top" | "bottom" | "through"; tone: number }) {
  const d = half === "bottom" ? "M 14 0.5 C 6 0.5, 3 18, 3 50" : half === "top" ? "M 3 0 C 3 32, 6 49.5, 12 49.5" : "M 3 0 L 3 50";
  return (
    <svg className={`at-arc-half ${half} tone-${tone}`} viewBox="0 0 20 50" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={d} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Lücken einer Tabellenzeile (für die freie Zwischenzeile) */
const rowGaps = (row: readonly (readonly Inline[])[] | undefined): object[] => (row ?? []).flatMap((cell) => cell.filter((part): part is NumberGap => typeof part === "object" && part !== null && "gap" in part));
const inputBlank = (input: GapInput | undefined) => !input || (input.kind === "number" && !input.text.trim()) || (input.kind === "select" && input.index === null);

function ArrowTableView({ node }: { node: Extract<Content, { t: "table" }> }) {
  const opts = node.arrows!;
  const gapState = useContext(GapContext);
  // freie Zwischenzeile (table.chain.free): gestrichelt; ganz leer und der Schritt darunter begonnen → ein Pfeil über beide Zeilen
  const free = new Set(node.chain?.free ?? []);
  const blank = (gap: object) => { const i = gapState ? gapState.indexOf(gap) : -1; return i < 0 || inputBlank(gapState!.inputs[i]); };
  const skipped = (r: number) => free.has(r) && !!gapState && (gapState.mode !== "solution" || !!gapState.review) && rowGaps(node.rows[r]).every(blank)
    && [node.rows[r + 1]?.[0], node.rows[r + 1]?.[node.rows[r + 1].length - 1]].some((cell) => cell && rowGaps([cell]).some((gap) => !blank(gap)));
  const cols = Math.max(node.head?.length ?? 0, ...node.rows.map((row) => row.length));
  const leftOp = opts.left ? 0 : -1;
  const rightOp = opts.right ? cols - 1 : -1;
  const data = Array.from({ length: cols }, (_, c) => c).filter((c) => c !== leftOp && c !== rightOp);
  // Operator je Seite: eigene Spalte oder (mirror) die Spalte der anderen Seite – dort nur Pfeil, Beschriftung nur ohne Lücken
  const sideOf = (side: "l" | "r") => {
    const own = side === "l" ? leftOp : rightOp;
    const other = side === "l" ? rightOp : leftOp;
    if (own >= 0) return { col: own, mirrored: false };
    if (opts.mirror && other >= 0) return { col: other, mirrored: true };
    return null;
  };
  const sides = { l: sideOf("l"), r: sideOf("r") };
  const head = node.head ? 1 : 0;
  const n = data.length;
  // Rasterspalten: [Beschriftung][Bogen] Daten … [Bogen][Beschriftung]
  const firstData = sides.l ? 3 : 1;
  const template = [...(sides.l ? ["auto", "var(--at-lane)"] : []), ...data.map(() => "auto"), ...(sides.r ? ["var(--at-lane)", "auto"] : [])].join(" ");
  const gridRow = (r: number) => r + head + 1;
  const step = (r: number, side: "l" | "r") => {
    const s = sides[side];
    if (!s || r < 1) return null;
    const cell = node.rows[r]?.[s.col];
    return filledCell(cell) ? { cell: cell!, mirrored: s.mirrored } : null;
  };
  const tone = (r: number) => ((r - 1) % 2) + 1;
  const lane = (side: "l" | "r", r: number) => {
    const here = step(r, side);
    const next = step(r + 1, side);
    const arcCol = side === "l" ? 2 : firstData + n;
    const lblCol = side === "l" ? 1 : firstData + n + 1;
    const label = here && !(here.mirrored && hasGap(here.cell)) ? arrowLabel(here.cell) : null;
    // leere Zwischenzeile: hier läuft der Pfeil der nächsten Zeile senkrecht durch (in der Farbe des direkten Schritts)
    const through = skipped(r) && here && next;
    const nextTone = skipped(r + 1) ? tone(r + 2) : tone(r + 1);
    return (
      <Fragment key={side}>
        <div className={`at-arc ${side}`} style={{ gridRow: gridRow(r), gridColumn: arcCol }} aria-hidden="true">
          {through ? <ArcHalf half="through" tone={tone(r + 1)} /> : (
            <>
              {here && <ArcHalf half="top" tone={tone(r)} />}
              {here && <svg className={`at-head tone-${tone(r)}`} viewBox="0 0 10 10" aria-hidden="true" focusable="false"><path d="M 2 1.5 L 9 5 L 2 8.5 Z" /></svg>}
              {next && <ArcHalf half="bottom" tone={nextTone} />}
            </>
          )}
        </div>
        <div role={label ? "cell" : undefined} aria-hidden={label ? undefined : true} className={`at-lbl ${side} tone-${tone(r)}${skipped(r) ? " skip" : ""}`} style={{ gridRow: gridRow(r), gridColumn: lblCol }}>
          {label && <span className="at-lbl-in"><LabelParts parts={label} /></span>}
        </div>
      </Fragment>
    );
  };
  const lastRow = node.rows.length - 1;
  return (
    <div className="ct-table-wrap">
      <ScrollX>
        <div className={"at-grid" + (node.chain ? " chain" : "") + (free.size && (gapState?.mode === "done" || gapState?.review) ? " done" : "")} role="table" style={{ gridTemplateColumns: template }}>
          {/* Rahmen und Hintergründe hinter den Zellen */}
          <div className="at-frame" style={{ gridRow: `1 / ${node.rows.length + head + 1}`, gridColumn: `${firstData} / ${firstData + n}` }} aria-hidden="true" />
          {head > 0 && <div className="at-headbg" style={{ gridRow: 1, gridColumn: `${firstData} / ${firstData + n}` }} aria-hidden="true" />}
          {opts.unit !== undefined && opts.unit >= 0 && opts.unit <= lastRow && (
            <div className={"at-unitbg" + (opts.unit === lastRow ? " last" : "") + (free.has(opts.unit) ? " free" : "")} style={{ gridRow: gridRow(opts.unit), gridColumn: `${firstData} / ${firstData + n}` }} aria-hidden="true" />
          )}
          {node.head && (
            <div role="row" className="at-row">
              {data.map((c, j) => (
                <div key={c} role="columnheader" className={"at-cell at-th" + (j ? " sep" : "") + (numericCell(node.head![c] ?? []) ? " num" : "")} style={{ gridRow: 1, gridColumn: firstData + j }}>
                  <Inlines parts={node.head![c] ?? []} />
                </div>
              ))}
            </div>
          )}
          {node.rows.map((row, r) => (
            <div key={r} role="row" className="at-row">
              {sides.l && lane("l", r)}
              {data.map((c, j) => {
                const cell = row[c] ?? [];
                const cls = "at-cell" + (j ? " sep" : "") + (r < lastRow ? " line" : "") + (r === 0 && head ? " line-top" : "") + (opts.result === r ? " result" : "") + (numericCell(cell) ? " num" : "") + (skipped(r) ? " skip" : "");
                return <div key={c} role="cell" className={cls} style={{ gridRow: gridRow(r), gridColumn: firstData + j }}><Inlines parts={cell} /></div>;
              })}
              {sides.r && lane("r", r)}
            </div>
          ))}
        </div>
      </ScrollX>
    </div>
  );
}

function GridTableView({ node }: { node: Extract<Content, { t: "table" }> }) {
  const [copied, setCopied] = useState<"" | "ok" | "no">("");
  const list = node.copy ? tableToGeoGebra(node.head, node.rows) : null;
  // Bildspalte (table.figs): nur, wenn mindestens eine Zeile ein Bild hat
  const figs = node.figs?.some(Boolean) ? node.figs : null;
  const copy = () => {
    if (!list || !navigator.clipboard?.writeText) { setCopied("no"); return; }
    navigator.clipboard.writeText(list).then(() => setCopied("ok"), () => setCopied("no"));
  };
  return (
    <div className="ct-table-wrap">
    {list && (
      <div className="ct-copy-row">
        <button type="button" className="button ghost small ct-copy" onClick={copy} title="Werte als Liste für GeoGebra kopieren">
          <ClipboardCopy size={18} aria-hidden="true" /> Daten kopieren
        </button>
        {copied && <span className="ct-note" role="status">{copied === "ok" ? "Kopiert. In GeoGebra einfügen." : "Kopieren nicht erlaubt."}</span>}
      </div>
    )}
    <ScrollX>
      <table className={node.even ? "ct-table even" : "ct-table"}>
        {node.head && (
          <thead>
            <tr>{figs && <th scope="col" className="ct-fig-head">{node.figHead ?? ""}</th>}{node.head.map((cell, index) => <th key={index} scope="col" className={numericCell(cell) ? "num" : undefined}><Inlines parts={cell} /></th>)}</tr>
          </thead>
        )}
        <tbody>
          {node.rows.map((row, r) => (
            <tr key={r}>
              {figs && <td className="ct-fig-cell" aria-hidden={figs[r] ? undefined : true}><FigCell content={figs[r]} render={(item) => <ContentView content={[item]} />} /></td>}
              {row.map((cell, c) => {
                const marked = node.mark?.some(([mr, mc]) => mr === r && mc === c) ? " ct-mark" : "";
                return node.rowHeads && c === 0
                  ? <th key={c} scope="row" className={marked.trim() || undefined}><Inlines parts={cell} /></th>
                  : <td key={c} className={(numericCell(cell) ? "num" : "") + marked || undefined}><Inlines parts={cell} /></td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollX>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Stellenwerttafel / Einheitentafel

const PLACES = ["E", "Z", "H", "T", "ZT", "HT", "Mio", "ZMio", "HMio", "Mrd", "ZMrd", "HMrd"];
/** Nachkommastellen (Kleinbuchstaben): Zehntel, Hundertstel, Tausendstel, … */
const DECIMALS = ["z", "h", "t", "zt", "ht", "m"];

function PlaceValueView({ node }: { node: Extract<Content, { t: "placevalue" }> }) {
  // Stellenwerttafel: nur Stellen (Großbuchstaben vor dem Komma, Kleinbuchstaben danach) – sonst Einheitentafel
  const isPlaceTable = node.columns.every((column) => PLACES.includes(column) || DECIMALS.includes(column));
  const hasDecimals = isPlaceTable && node.columns.some((column) => DECIMALS.includes(column));
  const lastWhole = node.columns.reduce((found, column, index) => (PLACES.includes(column) ? index : found), -1);
  const commaAfter = node.commaAfter ?? (hasDecimals && lastWhole >= 0 ? lastWhole : undefined);
  // Einheitentafel („t | H Z kg | H Z g“): eine Gruppe endet mit der Spalte, die eine Einheit trägt
  const unitGroups = node.columns.map((_, index) => node.columns.slice(0, index).filter((column) => column !== "H" && column !== "Z").length);
  const groupOf = (column: string, index: number) => {
    if (!isPlaceTable) return unitGroups[index];
    const decimal = DECIMALS.indexOf(column);
    if (decimal >= 0) return -1 - Math.floor(decimal / 3);
    return Math.floor(PLACES.indexOf(column) / 3);
  };
  const cellClass = (index: number) => {
    const group = groupOf(node.columns[index], index);
    const edge = index > 0 && groupOf(node.columns[index - 1], index - 1) !== group && commaAfter !== index - 1;
    return `pv-g${((group % 2) + 2) % 2}` + (edge ? " pv-edge" : "") + (commaAfter === index ? " pv-comma" : "");
  };
  return (
    <ScrollX>
      <table className={"ct-pv" + (isPlaceTable ? "" : " units")} aria-label={isPlaceTable ? (hasDecimals ? "Stellenwerttafel mit Nachkommastellen" : "Stellenwerttafel") : "Einheitentafel"}>
        <thead>
          <tr>{node.columns.map((column, index) => <th key={index} scope="col" className={cellClass(index)}>{column}</th>)}</tr>
        </thead>
        <tbody>
          {node.rows.map((row, r) => (
            <tr key={r}>
              {row.map((cell, c) => (
                <td key={c} className={cellClass(c)}>
                  {cell === null ? "" : typeof cell === "string" ? cell : <NumberField gap={cell as NumberGap} compact />}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollX>
  );
}

// ---------------------------------------------------------------------------
// Auswahl

type ChoiceInput = Extract<GapInput, { kind: "choice" }>;

const kartenText = (text: string) => fachAnsicht().kartenText?.(text) ?? text;

function ChoiceView({ node }: { node: Extract<Content, { t: "choice" }> }) {
  const view = useGap(node, { kind: "choice", indices: [] } as ChoiceInput);
  const chosen = view.input.indices;
  const long = node.options.some((option) => option.length > 24);
  const cards = node.cards?.length === node.options.length ? node.cards : null;
  const reveal = view.mode !== "edit";
  const toggle = (index: number) => {
    if (!view.editable) return;
    if (node.multiple) view.set({ kind: "choice", indices: chosen.includes(index) ? chosen.filter((item) => item !== index) : [...chosen, index] });
    else view.set({ kind: "choice", indices: [index] });
  };
  const [openAll, setOpenAll] = useState(false);
  // Auswahl ohne Wertung: kein Haken, kein Rot; Wegtippen (Karten) ist reine Ansicht und zählt nicht
  const free = !!node.free && !node.multiple;
  const canStrike = free && !!cards && view.editable;
  const [struck, setStruck] = useState<readonly number[]>([]);
  const toggleStrike = (index: number) => setStruck((old) => (old.includes(index) ? old.filter((item) => item !== index) : [...old, index]));
  const press = useRef<{ timer: number; fired: boolean }>({ timer: 0, fired: false });
  // abgeschlossener Schritt (Player): Frage bleibt, von der Auswahl nur die richtige(n) Antwort(en) als Chip; Rest auf Wunsch
  if (view.compact && view.mode !== "edit" && view.index >= 0 && !openAll) {
    const wrongOwn = view.mode === "solution" && !view.ownCorrect ? chosen.filter((index) => !node.answer.includes(index)) : [];
    if (free) {
      return (
        <div className="ct-choice-wrap ct-choice-done">
          <div className="ct-choice-chips" role="group" aria-label="Deine Wahl">
            {chosen.map((index) => <span key={index} className="choice-chip noted"><span className="choice-chip-text"><RichText text={node.options[index]} fractions /></span></span>)}
            <button type="button" className="link-button muted small choice-more" onClick={() => setOpenAll(true)} data-keep-enter>alle Optionen zeigen</button>
          </div>
        </div>
      );
    }
    return (
      <div className="ct-choice-wrap ct-choice-done">
        <div className="ct-choice-chips" role="group" aria-label="Richtige Antwort">
          {wrongOwn.map((index) => <span key={"w" + index} className="choice-chip wrong"><s><RichText text={node.options[index]} fractions /></s></span>)}
          {node.answer.map((index) => (
            <span key={index} className="choice-chip correct"><Check size={18} strokeWidth={3} aria-hidden="true" /><span className="choice-chip-text"><RichText text={node.options[index]} fractions /></span></span>
          ))}
          <button type="button" className="link-button muted small choice-more" onClick={() => setOpenAll(true)} data-keep-enter>alle Optionen zeigen</button>
        </div>
      </div>
    );
  }
  return (
    <div className="ct-choice-wrap">
      {openAll && view.compact && <button type="button" className="link-button muted small choice-more" onClick={() => setOpenAll(false)} data-keep-enter>Optionen ausblenden</button>}
      {node.multiple && view.editable && <p className="ct-note">Wähle alle richtigen Antworten aus.</p>}
      <div className={"ct-choice" + (cards ? " cards" : long ? " long" : "") + (node.multiple ? " multi" : "") + (view.mark === "error" ? " is-error" : "")} role={node.multiple ? "group" : "radiogroup"} aria-label={node.multiple ? "Mehrere Antworten möglich" : "Antwortmöglichkeiten"}>
        {node.options.map((option, index) => {
          const selected = chosen.includes(index);
          const correct = node.answer.includes(index);
          const cls = ["choice-button"];
          if (selected) cls.push("selected");
          if (!free && reveal && correct) cls.push("correct");
          else if (!free && reveal && selected) cls.push("wrong");
          const isStruck = canStrike && struck.includes(index);
          if (isStruck) cls.push("struck");
          return (
            <button
              key={index}
              type="button"
              role={node.multiple ? "checkbox" : "radio"}
              aria-checked={selected}
              {...(cards && node.cardNames === false ? { "aria-label": option } : {})}
              className={cls.join(" ")}
              disabled={!view.editable}
              onClick={() => { if (press.current.fired) { press.current.fired = false; return; } toggle(index); }}
              {...(canStrike ? {
                // langer Druck oder Entf: Karte wegtippen (nur Ansicht)
                onPointerDown: () => { press.current.fired = false; window.clearTimeout(press.current.timer); press.current.timer = window.setTimeout(() => { press.current.fired = true; toggleStrike(index); }, 520); },
                onPointerUp: () => window.clearTimeout(press.current.timer),
                onPointerLeave: () => window.clearTimeout(press.current.timer),
                onPointerCancel: () => window.clearTimeout(press.current.timer),
                onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
                onKeyDown: (event: { key: string }) => { if (event.key === "Delete" || event.key === "Backspace") toggleStrike(index); },
                "aria-description": isStruck ? "Weggetippt. Entf bringt die Karte zurück." : "Entf tippt die Karte weg.",
              } : {})}
            >
              {/* Grafik-Kärtchen: keine Nummer-Plakette – der Name steht unter der Grafik */}
              {(!cards || node.multiple) && <span className={"choice-key" + (node.multiple ? " square" : "")} aria-hidden="true">{node.multiple ? (selected ? <Check size={20} strokeWidth={3} /> : "") : index + 1}</span>}
              {cards
                ? <span className="choice-card-wrap"><span className="choice-card" aria-hidden="true"><ContentView content={[cards[index]]} /></span>{(node.cardNames !== false || reveal) && <span className="choice-text small"><RichText text={kartenText(option)} fractions /></span>}</span>
                : <ChoiceText text={option} />}
              {!free && reveal && correct && <Check className="choice-check" size={24} aria-hidden="true" />}
              {canStrike && (
                <span className="choice-strike" aria-hidden="true" title={isStruck ? "Karte zurückholen" : "Karte wegtippen"}
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={(event) => { event.stopPropagation(); toggleStrike(index); }}>{isStruck ? <Undo2 size={16} strokeWidth={3} /> : <X size={16} strokeWidth={3} />}</span>
              )}
              {/* ✗ nur an angekreuzten Optionen, die nicht zur Antwort gehören (richtig angekreuzte bleiben bei Mehrfachauswahl ohne ✗) */}
              {!free && !reveal && selected && !correct && view.mark === "error" && <X className="choice-wrong" size={24} strokeWidth={3} aria-label="falsch" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sortieren

type SortInput = Extract<GapInput, { kind: "sort" }>;

function SortView({ node }: { node: Extract<Content, { t: "sort" }> }) {
  const view = useGap(node, { kind: "sort", order: [] } as SortInput);
  const picked = view.input.order;
  // Grafik-Kärtchen (z. B. Konstruktionsschritte): Bild mit dem kurzen Namen darunter
  const cards = node.cards?.length === node.items.length ? node.cards : null;
  const face = (item: number): ReactNode => cards
    ? <span className="choice-card-wrap"><span className="choice-card" aria-hidden="true"><ContentView content={[cards[item]]} /></span><span className="choice-text small"><RichText text={kartenText(node.items[item])} fractions /></span></span>
    : <RichText text={node.items[item]} fractions />;
  // lange Texte: feste Zeilen untereinander (belegte Plätze verändern das Bild nicht), der Stapel rückt nach
  const long = !cards && node.items.some((text) => text.length > 16);
  const direction = node.direction.trim().replace(/[.:]+$/, "");
  const showSolution = view.mode === "solution" && !view.ownCorrect;
  const status = view.mode === "done" || (view.mode === "solution" && view.ownCorrect) ? " is-ok" : showSolution ? " is-error" : view.mark === "error" ? " is-error" : "";
  const clearAll = () => view.set({ kind: "sort", order: [] });
  // Ziehen (zusätzlich zum Antippen): Karte aus dem Stapel auf einen Platz (belegter Platz: ersetzt), in der Reihe auf einen anderen Platz (belegt: Tausch,
  // leer: ans Ende der Reihe), aus der Reihe zurück in den Stapel. Ziel ist der Platz unter dem Finger oder, sonst, der vom gezogenen Kärtchen am meisten überdeckte.
  const dnd = useDragDrop<{ item: number; from: number | null }>({
    enabled: view.editable,
    accepts: (payload, target) => target.startsWith("s:") || (target === "pool" && payload.from !== null),
    onDrop: (payload, target) => {
      const next = [...picked];
      if (target?.startsWith("s:")) {
        const at = Number(target.slice(2));
        if (payload.from === null) { if (at < next.length) next[at] = payload.item; else next.push(payload.item); }
        else if (at === payload.from) return;
        else if (at < next.length) { [next[at], next[payload.from]] = [next[payload.from], next[at]]; }
        else { next.splice(payload.from, 1); next.push(payload.item); }
      } else if (payload.from !== null) next.splice(payload.from, 1);
      else return;
      view.set({ kind: "sort", order: next });
    },
    ghost: (payload) => <span className={"ct-card ghost-card" + (cards ? " with-card" : "")}>{face(payload.item)}</span>,
    ghostClass: "sort-ghost",
  });
  const row = (order: readonly number[], cls: string, label: string, clickable: boolean) => (
    <div className="ct-sort-wrap">
    <ErrorFlag show={cls.includes("is-error")} className="corner" onClear={clickable && picked.length > 0 ? clearAll : undefined} />
    <ol className={"ct-sort-target" + (cards ? " cards" : "") + (long ? " long" : "") + cls} aria-label={label + (cls.includes("is-error") ? ", falsch" : "")}>
      {node.items.map((_, position) => {
        const item = order[position];
        return (
          <li key={position} className={"ct-sort-slot" + (clickable && dnd.over === "s:" + position ? " drop-over" : "")} data-drop={clickable ? "s:" + position : undefined}>
            <span className="ct-sort-number" aria-hidden="true">{position + 1}.</span>
            {item === undefined
              ? <span className={"ct-sort-empty" + (cards ? " with-card" : "")} aria-label="leer" />
              : (
                <button
                  type="button"
                  className={"ct-card placed" + (cards ? " with-card" : "") + (clickable ? " draggable" : "") + (dnd.payload?.from === position ? " is-dragged" : "")}
                  disabled={!clickable}
                  onPointerDown={clickable ? (event) => dnd.down(event, { item, from: position }) : undefined}
                  onClick={() => { if (!dnd.consumed()) view.set({ kind: "sort", order: picked.filter((entry) => entry !== item) }); }}
                  aria-label={`${node.items[item]}${clickable ? ", antippen zum Zurücklegen" : ""}`}
                >
                  {/* ein Kind im Kärtchen: in der Flex-Zeile (lange Texte) gingen sonst die Leerzeichen um $…$ verloren */}
                  {cards ? face(item) : <span className="ct-card-text">{face(item)}</span>}
                </button>
              )}
          </li>
        );
      })}
    </ol>
    </div>
  );
  return (
    <div className="ct-sort">
      {view.editable && <p className="ct-note">Tippe die Kärtchen der Reihe nach an.{direction && <> <strong>{direction.charAt(0).toUpperCase() + direction.slice(1)}.</strong></>}</p>}
      {showSolution && <p className="ct-note">Deine Reihenfolge:</p>}
      {row(picked, status, "Deine Reihenfolge", view.editable)}
      {/* fester Platz (auch ohne Karten), damit beim ersten Legen nichts springt */}
      {view.editable && <button type="button" className="button secondary small ct-sort-clear" disabled={picked.length === 0} onClick={clearAll} data-keep-enter>Alle zurücklegen</button>}
      {showSolution && (
        <>
          <p className="ct-note">Richtig ist:</p>
          {row(node.answer, " is-ok", "Richtige Reihenfolge", false)}
        </>
      )}
      {/* nur ansehen (Vorschau, Protokoll): die noch nicht gelegten Kärtchen trotzdem zeigen, sonst sieht man nur leere Plätze */}
      {!view.editable && view.mode === "edit" && picked.length < node.items.length && (
        <div className="ct-card-pool" aria-label="Kärtchen">
          {node.items.map((_, index) => picked.includes(index) ? null : <span key={index} className={"ct-card" + (cards ? " with-card" : "")}>{face(index)}</span>)}
        </div>
      )}
      {view.editable && (
        <div className={"ct-card-pool" + (long ? " long" : "") + (dnd.over === "pool" ? " drop-over" : "")} aria-label="Kärtchen" data-drop="pool">
          {node.items.map((item, index) => picked.includes(index)
            ? long ? null : <span key={index} className={"ct-card ghost" + (cards ? " with-card" : "")} aria-hidden="true">{face(index)}</span>
            : <button key={index} type="button" className={"ct-card draggable" + (cards ? " with-card" : "") + (dnd.payload?.from === null && dnd.payload.item === index ? " is-dragged" : "")} onPointerDown={(event) => dnd.down(event, { item: index, from: null })} onClick={() => { if (!dnd.consumed()) view.set({ kind: "sort", order: [...picked, index] }); }} aria-label={cards ? item : undefined}>{face(index)}</button>)}
        </div>
      )}
      {dnd.ghostNode}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Zuordnen: Kärtchen auf Felder ziehen oder antippen (match.tsx)

function MatchView({ node }: { node: Extract<Content, { t: "match" }> }) {
  const mini = useContext(ZuordnungsBild);
  if (node.layout === "nested" || node.layout === "bins") return <NestedMatchView node={node} />;
  // Braucht ein Kärtchen mehrere Felder (z. B. zweimal „Schalter“, viermal „linear“), geht das beim Zuordnen nicht (jedes Kärtchen
  // liegt nur einmal): dann als Sortierkörbe. Eingabe und Prüfung bleiben gleich, der Fingerabdruck auch (layout zählt nicht).
  if (new Set(node.answer).size < node.answer.length) return <NestedMatchView node={node} asBins />;
  // Zuordnen von Bildern: jede Zeile zeigt ihr Bild als Miniatur (Bild und Feld zugleich sichtbar)
  if (mini) {
    return (
      <div className="ct-match-bilder">
        <MatchBoard node={node} renderCard={(card) => <ContentView content={[card]} />} renderLeft={(i) => (
          <span className="match-bild"><span className="match-bild-tag">{`Bild ${node.left[i]}`}</span>{mini(i)}</span>
        )} />
      </div>
    );
  }
  const left = node.leftCards?.length === node.left.length ? node.leftCards : null;
  return <MatchBoard node={node} renderCard={(card) => <ContentView content={[card]} />} renderLeft={left ? (i) => <span className="match-links" role="img" aria-label={node.left[i]}><ContentView content={[left[i]]} /></span> : undefined} />;
}

/** reiner Hinweistext „Skizze, nicht maßstäblich“ (auch in Klammern, „Planfigur (…)“ oder mit kurzem Zusatz) */
function isScaleNote(parts: Inline[]): boolean {
  return parts.length === 1 && typeof parts[0] === "string" && parts[0].length < 90 && /^(\(|Planfigur \()?Skizzen?,? nicht maßstäblich/.test(parts[0]);
}

/** Text einer Auswahl-Option; eine zu breite Formel (Handy) wird bis 60 % verkleinert statt abgeschnitten, sonst waagerecht gescrollt */
function ChoiceText({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const formula = text.includes("$");
  useLayoutEffect(() => {
    const el = ref.current;
    if (!formula || !el) return;
    const fit = () => {
      el.style.zoom = "";
      const need = el.scrollWidth, width = el.clientWidth;
      if (width > 0 && need > width + 1) el.style.zoom = String(Math.max(0.6, (width - 2) / need));
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(fit);
    observer.observe(el.parentElement ?? el);
    return () => observer.disconnect();
  }, [text, formula]);
  return <span ref={ref} className="choice-text"><RichText text={text} fractions /></span>;
}
