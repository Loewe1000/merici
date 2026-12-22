// Rechenkette (t: "opchain"): oben die Vorwärts-Kette (Start → Pfeil „· 7“ → Kasten → Pfeil „+ 16“ → Endwert), darunter von rechts
// nach links die Rückwärts-Kette mit der Umkehrung am Pfeil (EIN Feld: vorgegeben, aus Kärtchen gewählt/gezogen oder getippt) und den
// Werten. Gestrichelte Linien verbinden zusammengehörige Kästen. Breit: waagerecht; schmal (Handy): senkrecht – vorwärts links von
// oben nach unten, rückwärts rechts von unten nach oben. Die Felder sind gewöhnliche Lücken (NumberField, SelectField, TermField);
// im DOM stehen sie von rechts nach links (Tab-Reihenfolge), die Lage kommt aus dem Gitter.
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { OpChain, SelectGap } from "../../content/types";
import { CHAIN_INV, chainNumTex, chainOpTex, chainOpText } from "../../content/opchain";
import { NumberField, SelectField, TermField, useGap } from "./gaps";
import { MathView } from "./MathView";
import "./opchain.css";

const cell = (h: [number, number], v: [number, number]): CSSProperties => ({ "--hc": h[0], "--hr": h[1], "--vc": v[0], "--vr": v[1] }) as CSSProperties;

/** Beschriftung bzw. Wert in Formelschrift (MathML) */
const Tex = ({ tex }: { tex: string }) => <MathView inline tex={tex} />;

/** Kärtchen-Reihe zu einem Pfeil (nur solange das Kind noch wählen darf) */
function TrayRow({ gap, label, tex }: { gap: SelectGap; label: string; tex: string }) {
  const view = useGap(gap, { kind: "select", index: null });
  if (!view.editable) return null;
  return (
    <div className="oc-tray">
      <span className="oc-tray-label">Umkehrung von <Tex tex={tex} /></span>
      <SelectField gap={gap} label={label} display="tray" />
    </div>
  );
}

export function OpChainView({ node }: { node: OpChain }) {
  const n = node.ops.length;
  const root = useRef<HTMLDivElement>(null);
  const hasTerm = node.back.some((gap) => gap?.gap === "term");
  const [vertical, setVertical] = useState(() => typeof window !== "undefined" && window.innerWidth < 560);
  // waagerecht, solange alle Kästen und Pfeile mit Feld Platz haben; sonst (Handy < ~520 px) senkrecht – ohne Verkleinern
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const need = (n + 1) * 66 + n * (hasTerm ? 104 : 88);
    const measure = () => setVertical(el.clientWidth < 520 || el.clientWidth < need);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [n, hasTerm]);

  const forwardLabel = (j: number) => chainOpText(node.ops[j].op, node.ops[j].n);
  const end = node.values[n];
  const given = (cls: string, style: CSSProperties, key: string, children: ReactNode) => <div key={key} className={"oc-cell oc-node " + cls} style={style}>{children}</div>;

  const out: ReactNode[] = [];
  // Vorwärts-Kette (nur Anzeige): Start, Kästen, Endwert; Pfeile mit Beschriftung
  for (let j = 0; j <= n; j++) {
    out.push(given("fwd", cell([2 * j + 1, 1], [2, 2 * j + 1]), "fn" + j, j === 0 ? <Tex tex={node.v} /> : j === n ? <Tex tex={chainNumTex(end)} /> : <span className="oc-blank" aria-hidden="true" />));
    if (j < n) {
      out.push(<div key={"fl" + j} className="oc-cell oc-line fwd" style={cell([2 * j + 2, 1], [2, 2 * j + 2])} aria-hidden="true"><span className="oc-shaft" /></div>);
      out.push(<div key={"ft" + j} className="oc-cell oc-label fwd" style={cell([2 * j + 2, 1], [1, 2 * j + 2])}><span className="oc-sr">Vorwärts: </span><Tex tex={chainOpTex(node.ops[j].op, node.ops[j].n)} /></div>);
    }
    out.push(<div key={"fc" + j} className="oc-cell oc-conn" style={cell([2 * j + 1, 2], [3, 2 * j + 1])} aria-hidden="true" />);
  }
  // Rückwärts-Kette von rechts nach links: Endwert, dann je Pfeil Umkehrung und Wert (DOM-Reihenfolge = Tab-Reihenfolge)
  out.push(given("back", cell([2 * n + 1, 3], [4, 2 * n + 1]), "bn" + n, <Tex tex={chainNumTex(end)} />));
  for (let j = n - 1; j >= 0; j--) {
    const gap = node.back[j];
    const arrowLabel = `Umkehrung von ${forwardLabel(j)}`;
    let field: ReactNode;
    if (!gap) field = <span><span className="oc-sr">Umkehrung: </span><Tex tex={chainOpTex(CHAIN_INV[node.ops[j].op], node.ops[j].n)} /></span>;
    else if (gap.gap === "select") field = <span className="mm-slot"><SelectField gap={gap} label={arrowLabel} display="box" /></span>;
    else field = <span className="mm-slot"><TermField gap={gap} label={arrowLabel} /></span>;
    out.push(<div key={"bl" + j} className="oc-cell oc-line back" style={cell([2 * j + 2, 3], [4, 2 * j + 2])} aria-hidden="true"><span className="oc-shaft" /></div>);
    out.push(<div key={"bt" + j} className={"oc-cell oc-label back" + (gap ? " is-field" : "")} style={cell([2 * j + 2, 3], [5, 2 * j + 2])}>{field}</div>);
    out.push(<div key={"bn" + j} className="oc-cell oc-node back is-field" style={cell([2 * j + 1, 3], [4, 2 * j + 1])}><span className="mm-slot"><NumberField gap={node.fields[j]} label={`Wert nach der ${arrowLabel}`} /></span></div>);
  }

  const description = `Rechenkette: ${node.v} ${node.ops.map((o) => chainOpText(o.op, o.n)).join(" ")} ergibt ${end}. Rückwärts von rechts nach links.`;
  return (
    <div className="ct-opchain" ref={root}>
      <div className={"oc-grid " + (vertical ? "oc-v" : "oc-h")} style={{ "--oc-n": n } as CSSProperties} role="group" aria-label={description}>{out}</div>
      {node.back.some((gap) => gap?.gap === "select") && (
        <div className="oc-trays" role="group" aria-label="Umkehrungen zum Wählen oder Ziehen">
          {node.back.map((gap, j) => ({ gap, j })).reverse().map(({ gap, j }) => gap?.gap === "select"
            ? <TrayRow key={j} gap={gap} label={`Umkehrung von ${forwardLabel(j)}`} tex={chainOpTex(node.ops[j].op, node.ops[j].n)} />
            : null)}
        </div>
      )}
    </div>
  );
}
