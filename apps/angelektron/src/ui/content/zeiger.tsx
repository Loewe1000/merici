// Zeigerdarstellung (t: "zeiger"): Zeigerkreis mit Winkelskala. Zeiger drehen (Spitze rastet auf dem Kreis, Phase in Rastung),
// Zeigerkette (Anfang fest, Spitze setzen) und resultierender Zeiger vom Ursprung. Ohne Lücke nur Anzeige (Länge² als Intensität deuten).
// Die Phase zählt gegen den Uhrzeigersinn von der waagerechten Achse nach rechts. Geprüft wird nie hier (content/physik/zeigercheck.ts).
import type { GapInput, ZeigerContent, ZeigerGap } from "../../content";
import { zeigerLeer, zeigerSolution } from "../../content/physik/zeigercheck";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import { PfeilBrett, type Tr } from "./pfeilBrett";
import "./zeichnen.css";

type ZeigerInput = Extract<GapInput, { kind: "zeiger" }>;
const NO_GAP: ZeigerGap = { gap: "zeiger", ziele: [] };

export function ZeigerView({ node }: { node: ZeigerContent }) {
  const szene = node.szene;
  const gap = node.draw ?? NO_GAP;
  const view = useGap(gap, zeigerLeer(gap) as ZeigerInput);
  const loesung = !!node.draw && view.mode === "solution" && !view.ownCorrect;
  const sol = loesung ? zeigerSolution(gap) : null;
  const pfeile = loesung ? [] : view.input.pfeile.length === gap.ziele.length ? view.input.pfeile : gap.ziele.map(() => null);
  const fehler = !!node.draw && view.mark === "error" && view.mode === "edit";
  const R = Math.ceil(szene.radius) + 1;
  const skala = szene.skala ?? 30;

  const hinten = (t: Tr) => (
    <g aria-hidden="true">
      <circle className="pb-kreis" cx={t.X(0)} cy={t.Y(0)} r={szene.radius * t.C} />
      {skala > 0 && Array.from({ length: Math.floor(360 / skala) }, (_, k) => {
        const w = k * skala, a = (w * Math.PI) / 180;
        const r1 = szene.radius * t.C, r2 = r1 + 8, r3 = r1 + 36;
        return (
          <g key={k}>
            <line className="pb-skala" x1={t.X(0) + r1 * Math.cos(a)} y1={t.Y(0) - r1 * Math.sin(a)} x2={t.X(0) + r2 * Math.cos(a)} y2={t.Y(0) - r2 * Math.sin(a)} />
            <text className="pb-skala-text" x={t.X(0) + r3 * Math.cos(a)} y={t.Y(0) - r3 * Math.sin(a)} textAnchor="middle" dominantBaseline="central">{`${w}°`}</text>
          </g>
        );
      })}
      <circle cx={t.X(0)} cy={t.Y(0)} r={4} fill="var(--ink)" />
    </g>
  );

  return (
    <div className={"ct-zeiger" + (node.draw ? markClass(view) : "")} data-gap={node.draw && view.index >= 0 ? view.index : undefined}>
      <PfeilBrett
        box={{ xMin: -R, yMin: -R, xMax: R, yMax: R }}
        achsen
        beschriftungMitte
        snap={szene.snap ?? 0.5}
        snapWinkel={szene.snapWinkel ?? 15}
        ziele={gap.ziele}
        pfeile={pfeile}
        onChange={node.draw && view.editable ? (p) => view.set({ kind: "zeiger", pfeile: p }) : undefined}
        loesung={sol ? sol.pfeile.filter((p): p is NonNullable<typeof p> => !!p) : undefined}
        anzeige={szene.pfeile}
        hinten={hinten}
        beschreibung="Zeigerdarstellung"
        markFehler={fehler}
        onAktiv={view.activate}
      />
      {node.draw && <ErrorFlag show={fehler} ok={okFlag(view)} className="corner" />}
      {node.caption && <p className="pb-caption">{node.caption}</p>}
    </div>
  );
}
