// Anzeige der neuen Formate Klasse 8–10: Lösungsmengen-Feld, Baumdiagramm, Vierfeldertafel.
// Die Felder darin sind die bekannten Zahlen-/Bruchfelder (Ziffernblock, Prüfung, Fehlerkarten bleiben gleich).
import { Fragment, useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import type { AnyGap } from "../../content/check";
import type { Content, FourfoldContent, GapInput, Inline, SolutionSet, TreeBranch, TreeContent } from "../../content/types";
import { solsetParts, treeLeaves, treePick } from "../../content/formats";
import { CompactSelectContext, ErrorFlag, NumberField, useGap } from "./gaps";
import { useWidth } from "./geometry";
import { RichText } from "./richText";
import "./formats.css";

type RenderInline = (parts: readonly Inline[]) => ReactNode;

/** Platzhalter, wenn ein Baum keine Pfad-Auswahl hat (useGap braucht immer eine Lücke) */
const NO_PICK: Extract<Content, { t: "choice" }> = { t: "choice", options: [], answer: [] };

// ---------------------------------------------------------------------------
// Lösungsmenge „L = { ☐ ; ☐ }“ mit Knöpfen „L = { }“ / „alle Zahlen“

export function SolsetView({ node }: { node: SolutionSet }) {
  const { fields, mode, line } = solsetParts(node);
  const view = useGap(mode, { kind: "select", index: 0 } as Extract<GapInput, { kind: "select" }>);
  const chosen = view.input.index ?? 0;
  const size = node.pairs || node.elements ? 2 : 1;
  const elements = Array.from({ length: fields.length / size }, (_, i) => fields.slice(i * size, i * size + size));
  const showSolution = view.mode === "solution" && !view.ownCorrect;
  const shownMode = showSolution ? mode.answer : chosen;
  return (
    <div className="ct-solset">
      {!(line.length === 2 && shownMode === mode.options.length - 1) && (
      <div className={"ss-line" + (shownMode !== 0 ? " is-off" : "")} role="group" aria-label="Lösungsmenge">
        <span className="ss-lead">{node.lead ?? "L ="}</span>
        <span className="ss-brace" aria-hidden="true">{"{"}</span>
        {elements.map((element, index) => (
          <Fragment key={index}>
            {index > 0 && <span className="ss-sep" aria-hidden="true">;</span>}
            {node.elements === "root"
              ? (
                <span className="ss-root">
                  <NumberField gap={element[0]} label={`Lösung ${index + 1}, Faktor vor der Wurzel`} />
                  <span className="ss-radical" aria-hidden="true">√</span>
                  <span className="ss-radicand"><NumberField gap={element[1]} label={`Lösung ${index + 1}, unter der Wurzel`} /></span>
                </span>
              )
              : node.elements === "frac"
              ? (
                <span className="frac ss-frac" role="group" aria-label={`Lösung ${index + 1} als Bruch`}>
                  <span className="frac-num"><NumberField gap={element[0]} variant="frac" label={`Lösung ${index + 1}, Zähler`} /></span>
                  <span className="frac-bar" aria-hidden="true" />
                  <span className="frac-den"><NumberField gap={element[1]} variant="frac" label={`Lösung ${index + 1}, Nenner`} /></span>
                </span>
              )
              : size === 2
              ? (
                <span className="ss-pair">
                  <span aria-hidden="true">(</span>
                  <NumberField gap={element[0]} label={`Lösung ${index + 1}, x-Wert`} />
                  <span className="ss-bar" aria-hidden="true">|</span>
                  <NumberField gap={element[1]} label={`Lösung ${index + 1}, y-Wert`} />
                  <span aria-hidden="true">)</span>
                </span>
              )
              : <NumberField gap={element[0]} label={`Lösung ${index + 1}`} />}
          </Fragment>
        ))}
        <span className="ss-brace" aria-hidden="true">{"}"}</span>
      </div>
      )}
      {line.length === 2 && shownMode === mode.options.length - 1 && (
        <div className="ss-line line-form" role="group" aria-label="Lösungsmenge als Gerade">
          <span className="ss-lead">{node.lead ?? "L ="}</span>
          <span className="ss-brace" aria-hidden="true">{"{"}</span>
          <span className="ss-set">(<i>x</i> | <i>y</i>) | <i>y</i> =</span>
          <NumberField gap={line[0]} label="Steigung" />
          <span className="ss-set"><i>x</i> +</span>
          <NumberField gap={line[1]} label="y-Achsenabschnitt" />
          <span className="ss-brace" aria-hidden="true">{"}"}</span>
        </div>
      )}
      {mode.options.length > 1 && (
        <div className="ss-modes" data-gap={view.index >= 0 ? view.index : undefined}>
          {mode.options.slice(1).map((option, k) => {
            const index = k + 1;
            const pressed = shownMode === index;
            const cls = "ss-mode" + (view.mark === "error" && chosen === index ? " is-error" : "") + ((view.mode === "done" || showSolution) && pressed ? " is-ok" : "");
            return (
              <button key={option} type="button" className={cls} aria-pressed={pressed} disabled={!view.editable}
                onClick={() => view.set({ kind: "select", index: chosen === index ? 0 : index })}>
                <ErrorFlag show={view.mark === "error" && chosen === index && view.mode === "edit"} />
                {option}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Baumdiagramm (waagerecht): Linien im SVG, Beschriftungen und Felder als HTML darüber

interface Placed { branch: TreeBranch; x: number; y: number; px: number; py: number; depth: number }

const hasFrac = (parts: readonly Inline[] | undefined) => (parts ?? []).some((part) => typeof part === "object" && "frac" in part);
/** Bruch mit Lücken (zwei Felder übereinander – braucht die meiste Höhe) */
const hasFracGap = (parts: readonly Inline[] | undefined) => (parts ?? []).some((part) => typeof part === "object" && "frac" in part && [part.frac.num, part.frac.den].some((piece) => typeof piece === "object"));
/** Text + Feld in einem Knoten (z. B. „krank: ☐“) – am Handy untereinander gesetzt */
const textWithGap = (parts: readonly Inline[] | undefined) => (parts ?? []).some((part) => typeof part === "string" && part.trim())
  && (parts ?? []).some((part) => typeof part === "object" && !("bold" in part) && !("frac" in part) && !("pow" in part));
/** kleinster Verkleinerungsfaktor, bis zu dem ein breiter Baum in die Karte geschrumpft wird (darunter: seitlich wischen) */
const TREE_MIN_SCALE = 0.6;

export function TreeView({ node, renderInline }: { node: TreeContent; renderInline: RenderInline }) {
  const pickGap = treePick(node);
  const [wrapRef, avail] = useWidth<HTMLDivElement>();
  const pick = useGap((pickGap ?? NO_PICK) as AnyGap, { kind: "choice", indices: [] } as Extract<GapInput, { kind: "choice" }>);
  // Maße: Zeilenhöhe nach Inhalt (Brüche brauchen mehr Platz), Spaltenbreite je Stufe
  const all: TreeBranch[] = [];
  const collect = (branches: readonly TreeBranch[]) => { for (const b of branches) { all.push(b); if (b.children) collect(b.children); } };
  collect(node.children);
  const fracs = all.some((b) => hasFrac(b.p) || hasFrac(b.label) || hasFrac(b.end));
  const fracGaps = all.some((b) => hasFracGap(b.p) || hasFracGap(b.label) || hasFracGap(b.end));
  // Auswahl-Lücke in einer Beschriftung: Aufklappfeld ist höher als ein Knoten
  const selects = all.some((b) => [b.label, b.p, b.end].some((parts) => parts?.some((q) => typeof q === "object" && "options" in q)));
  // Handy (schmaler Rahmen): enger zeichnen; Knoten „Text: ☐“ untereinander (Text über dem Feld) statt nebeneinander
  const compact = avail > 0 && avail < 460;
  const stack = compact && all.some((b) => textWithGap(b.label));
  const H = Math.max(fracGaps ? 124 : fracs ? 88 : selects ? 72 : 58, stack ? 92 : 0);
  // Spaltenbreite aus der verfügbaren Breite (Handy: schmaler, mindestens 110 px)
  const depthOf = (branches: readonly TreeBranch[]): number => Math.max(0, ...branches.map((b) => 1 + (b.children?.length && !b.more ? depthOf(b.children) : 0)));
  const levels = Math.max(1, depthOf(node.children));
  const hasEndCol = all.some((b) => b.end?.length);
  // Breite der Pfadend-Texte nach Zeichenzahl (Brüche etwa 4 Zeichen): die Pfad-Blase rückt dahinter, statt den Text zu überdecken
  const charsOf = (parts: readonly Inline[] | undefined) => (parts ?? []).reduce((sum, part) => sum + (typeof part === "string" ? part.length : "options" in part ? Math.max(...part.options.map((o) => o.length)) + 6 : 4), 0);
  const endChars = Math.max(0, ...all.map((b) => charsOf(b.end)));
  const endWidth = hasEndCol ? Math.max(compact ? (fracs ? 52 : 80) : fracs ? 80 : 110, Math.ceil(endChars * 9.6) + 24) : 0;
  // Die Wurzel sitzt mittig auf rootX: Platz für die halbe Textbreite, damit „Klasse“ links nicht angeschnitten wird
  // (die Wurzel steht in einem Rahmen wie die anderen Knoten – der deckt die Linien ab, die in ihrer Mitte beginnen)
  const rootX = node.root ? Math.max(20, Math.ceil(node.root.length * 4.8) + 22) : 20;
  // Pfad-Knopf: am Handy nur ein runder Ankreuzknopf (44 px) statt „✓ Pfad“
  const pickW = compact ? 50 : 100;
  const reserved = rootX + 36 + endWidth + (pickGap ? pickW + 10 : 0) + 10;
  // Mindestens so breit, dass Knoten, Zahl am Ast und Folgeknoten nebeneinander passen (lieber seitlich wischen als überlappen)
  const labelChars = (parts: readonly Inline[]) => (stack && textWithGap(parts)
    ? Math.max(...parts.map((part) => charsOf([part])))
    : charsOf(parts));
  const nodeW = Math.max(40, ...all.map((b) => labelChars(b.label) * 9.6 + 28));
  const chipW = Math.max(0, ...all.map((b) => (b.p?.length ? Math.max(charsOf(b.p) * 10 + 16, (b.p ?? []).some((q) => typeof q === "object") ? 84 : 0) : 0)));
  const COL = Math.max(compact ? 78 : 100, Math.min(fracs ? 200 : 170, Math.floor((avail - (compact ? 6 : 0) - reserved) / levels)), Math.ceil(compact ? nodeW + chipW * (stack ? 0.9 : 0.45) : nodeW + chipW + 8));
  const head = node.endHead ? 28 : 8;
  const placed: Placed[] = [];
  let row = 0;
  let depthMax = 1;
  // Zahlen an den Ästen sitzen neben der Linie (oberer Ast darüber, unterer darunter): zwischen den Astgruppen verschiedener Eltern
  // zusätzlicher Abstand nach Höhe der Felder, sonst überlappt die untere Zahl der einen mit der oberen der nächsten Gruppe
  const chipHeight = Math.max(0, ...all.map((b) => (!b.p?.length ? 0 : hasFracGap(b.p) ? 70 : hasFrac(b.p) ? 50 : b.p.some((q) => typeof q === "object") ? 46 : 32)));
  const groupGap = all.some((b) => b.children?.length) && chipHeight > 0 ? Math.max(0, chipHeight + 14 - H * 0.5) : 0;
  const layout = (branches: readonly TreeBranch[], depth: number, px: number): number[] => {
    const ys: number[] = [];
    let first = true;
    for (const branch of branches) {
      depthMax = Math.max(depthMax, depth);
      const x = rootX + depth * COL;
      let y: number;
      const entry: Placed = { branch, x, y: 0, px, py: 0, depth };
      placed.push(entry);
      if (branch.children?.length && !branch.more) {
        const childYs = layout(branch.children, depth + 1, x);
        y = (childYs[0] + childYs[childYs.length - 1]) / 2;
      } else {
        if (first && depth > 1 && row > 0) row += groupGap / H;
        y = head + (row + 0.5) * H;
        row++;
      }
      first = false;
      entry.y = y;
      ys.push(y);
    }
    return ys;
  };
  const topYs = layout(node.children, 1, rootX);
  const rootY = (topYs[0] + topYs[topYs.length - 1]) / 2;
  // Eltern-y für alle Ebenen: Kind → Elternteil über die Liste der Kinder
  for (const entry of placed) {
    if (entry.depth === 1) { entry.py = rootY; continue; }
    const parent = placed.find((p) => p.branch.children?.includes(entry.branch));
    if (parent) entry.py = parent.y;
  }
  const leaves = treeLeaves(node);
  const endX = rootX + depthMax * COL + Math.ceil(nodeW / 2) + 12;
  const hasEnds = leaves.some((leaf) => leaf.branch.end?.length);
  const pickX = endX + (hasEnds ? endWidth : 0);
  const width = (pickGap ? pickX + pickW : hasEnds ? endX + endWidth : endX) + (compact ? 2 : 10);
  const height = head + row * H + 6;
  // Breiter als die Karte: ganzen Baum verkleinern (bis TREE_MIN_SCALE), erst danach seitlich wischen
  const fit = width > avail && avail > 0 ? Math.max(TREE_MIN_SCALE, (avail - 4) / width) : 1;
  const chosen = pick.input.indices;
  const reveal = pick.mode !== "edit";
  const toggle = (index: number) => {
    if (!pick.editable) return;
    pick.set({ kind: "choice", indices: chosen.includes(index) ? chosen.filter((item) => item !== index) : [...chosen, index] });
  };
  return (
    <CompactSelectContext.Provider value={true}>
    <div ref={wrapRef} className={"ct-tree-wrap" + (pick.mark === "error" ? " is-error" : "")}>
      {pickGap && pick.editable && <p className="ct-note">Tippe die passenden Pfade an.</p>}
      {width * fit > avail + 4 && <p className="ct-note scroll-hint">Seitlich wischen, um den ganzen Baum zu sehen.</p>}
      <div className={"ct-tree-scroll" + (compact ? " is-compact" : "")}>
        <div className="ct-tree-fit" style={{ width: Math.ceil(width * fit), height: Math.ceil(height * fit) }}>
        <div className="ct-tree" style={{ width, height, transform: fit < 1 ? `scale(${fit})` : undefined }} role="group" aria-label="Baumdiagramm">
          <svg width={width} height={height} aria-hidden="true">
            {placed.map((entry, index) => (
              <line key={index} className={"tree-edge" + (entry.branch.more ? " more" : "")} x1={entry.px} y1={entry.py} x2={entry.x} y2={entry.y} />
            ))}
          </svg>
          {node.root ? <span className="tree-node tree-root text" style={{ left: rootX, top: rootY }}>{node.root}</span> : <span className="tree-root" style={{ left: rootX, top: rootY }} />}
          {placed.map((entry, index) => {
            // Beschriftung etwas näher am Kind (dort liegen Geschwister-Äste weiter auseinander) und NEBEN der Linie, auf der
            // Außenseite des Asts (obere Äste darüber, untere darunter), damit die Linie die Zahl nicht durchstreicht
            const dx = entry.x - entry.px, dy = entry.y - entry.py;
            const half = (parts: readonly Inline[] | undefined) => Math.ceil((parts ? labelChars(parts) : 0) * 4.8) + 14;
            const parentBranch = entry.depth === 1 ? null : placed.find((q) => q.branch.children?.includes(entry.branch))?.branch;
            const fromHalf = entry.depth === 1 ? (node.root ? Math.ceil(node.root.length * 4.8) + 14 : 6) : half(parentBranch?.label);
            const chipHalf = (charsOf(entry.branch.p) * 10 + 16) / 2;
            // zwischen den Knoten (nicht über sie): Mitte der freien Strecke, sonst wie bisher bei 60 %
            const free = [(fromHalf + chipHalf + 2) / (dx || 1), (dx - half(entry.branch.label) - chipHalf - 2) / (dx || 1)];
            const t = free[1] > free[0] ? (free[0] + free[1]) / 2 : 0.6;
            const len = Math.hypot(dx, dy) || 1;
            const side = dy > 1 ? -1 : 1;
            const nx = (side * dy) / len, ny = (-side * dx) / len;
            const chipW = charsOf(entry.branch.p) * 10 + 16;
            const chipH = hasFracGap(entry.branch.p) ? 70 : hasFrac(entry.branch.p) ? 50 : (entry.branch.p ?? []).some((q) => typeof q === "object") ? 46 : 32;
            const off = 4 + (Math.abs(nx) * chipW) / 2 + (Math.abs(ny) * chipH) / 2;
            const mx = entry.px + dx * t + nx * off;
            const my = entry.py + dy * t + ny * off;
            if (entry.branch.more) return <span key={index} className="tree-more" style={{ left: entry.x, top: entry.y }}>…</span>;
            return (
              <Fragment key={index}>
                {entry.branch.p?.length ? <span className="tree-p" style={{ left: mx, top: my }}>{renderInline(entry.branch.p)}</span> : null}
                <span className={"tree-node" + (stack && textWithGap(entry.branch.label) ? " is-stacked" : "")} style={{ left: entry.x, top: entry.y }}>{renderInline(entry.branch.label)}</span>
              </Fragment>
            );
          })}
          {node.endHead && <span className="tree-head" style={{ left: endX, top: 12 }}>{node.endHead}</span>}
          {leaves.map((leaf, index) => {
            const entry = placed.find((p) => p.branch === leaf.branch);
            if (!entry) return null;
            const selected = chosen.includes(index);
            const correct = pickGap?.answer.includes(index) ?? false;
            const cls = "tree-leaf-pick" + (reveal && correct ? " correct" : reveal && selected ? " wrong" : "");
            return (
              <Fragment key={index}>
                {leaf.branch.end?.length ? <span className="tree-end" style={{ left: endX, top: entry.y }}>{renderInline(leaf.branch.end)}</span> : null}
                {pickGap && (
                  <button type="button" role="checkbox" aria-checked={selected} className={cls} style={{ left: pickX, top: entry.y }} disabled={!pick.editable}
                    aria-label={`Pfad ${pickGap.options[index]}`} onClick={() => toggle(index)} data-gap={index === 0 && pick.index >= 0 ? pick.index : undefined}>
                    {(selected || (reveal && correct)) && <Check size={16} strokeWidth={3} aria-hidden="true" />}
                    {!compact && "Pfad"}
                  </button>
                )}
              </Fragment>
            );
          })}
        </div>
        </div>
      </div>
    </div>
    </CompactSelectContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// Vierfeldertafel: Köpfe antippen hebt Zeile bzw. Spalte hervor (Bezugsgruppe)

export function FourfoldView({ node, renderInline }: { node: FourfoldContent; renderInline: RenderInline }) {
  const [hl, setHl] = useState<{ row: number | null; col: number | null }>({ row: null, col: null });
  const sum = node.sumLabel ?? "Summe";
  const rowNames = [...node.rowHeads, sum];
  const colNames = [...node.colHeads, sum];
  const lastRow = rowNames.length - 1, lastCol = colNames.length - 1;
  const cellClass = (r: number, c: number) => [
    r === lastRow || c === lastCol ? "ff-sum" : "",
    c === lastCol ? "ff-sumcol" : "",
    hl.row === r || hl.col === c ? "ff-hl" : "",
  ].filter(Boolean).join(" ");
  const headButton = (label: string, active: boolean, onClick: () => void, what: string) => (
    <button type="button" aria-pressed={active} onClick={onClick} title={`${what} hervorheben`}><RichText text={label} /></button>
  );
  return (
    <div className="ct-fourfold-wrap">
    <div className="ff-scroll">
      <table className="ct-fourfold" aria-label="Vierfeldertafel">
        <thead>
          <tr>
            <th scope="col"><RichText text={node.corner ?? ""} /></th>
            {colNames.map((name, c) => (
              <th key={c} scope="col" className={"ff-head" + (c === lastCol ? " ff-sumcol" : "") + (hl.col === c ? " ff-hl" : "")}>
                {headButton(name, hl.col === c, () => setHl((old) => ({ row: null, col: old.col === c ? null : c })), "Spalte")}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {node.cells.map((cells, r) => (
            <tr key={r} className={r === lastRow ? "ff-sumrow" : ""}>
              <th scope="row" className={"ff-head" + (r === lastRow ? " ff-sum" : "") + (hl.row === r ? " ff-hl" : "")}>
                {headButton(rowNames[r] ?? "", hl.row === r, () => setHl((old) => ({ col: null, row: old.row === r ? null : r })), "Zeile")}
              </th>
              {cells.map((cell, c) => <td key={c} className={cellClass(r, c)}>{renderInline(cell)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <p className="ct-note ff-note">Tippe auf eine Zeile oder Spalte, um sie hervorzuheben.</p>
    </div>
  );
}
