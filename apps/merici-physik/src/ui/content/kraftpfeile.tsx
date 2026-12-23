// Kraftpfeile (t: "kraftpfeile"): Szene mit Körpern, schiefer Ebene und gezeigten Kräften im Raster (Maßstab 1 Kästchen entspricht …).
// Zeichnen: Pfeil wählen, Angriffspunkt antippen, Spitze ziehen (Zeichenbrett pfeilBrett.tsx). Wählen: zwei Pfeile antippen
// (Wechselwirkungspaar, Kräftegleichgewicht). Geprüft wird nie hier, sondern mit „Prüfen“ (content/physik/kraft.ts).
// Die Lösung erscheint erst in der Lösungsansicht (gestrichelt, grün).
import type { GapInput, KraftGap, KraftpfeileContent } from "../../content";
import { ebenePunkte, koerperPunkte, kraftLeer, kraftSolution } from "../../content/physik/kraft";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import { UnitMath } from "@schule/luecken/src/ui/content/unitMath";
import { deZahl } from "../../content/physik/skalaGeo";
import { PfeilBrett, VektorMath, type Tr } from "./pfeilBrett";
import "./zeichnen.css";
import "./ladung.css";

type KraftInput = Extract<GapInput, { kind: "kraftpfeile" }>;
const NO_GAP: KraftGap = { gap: "kraftpfeile", modus: "zeichnen", ziele: [] };

/** Maßstab als Zeile: „Maßstab: 1 Kästchen entspricht 2 N“ */
export function MasstabZeile({ je, einheit }: { je: number; einheit: string }) {
  return <p className="pb-masstab">Maßstab: 1 Kästchen entspricht {deZahl(je)}{"\u00A0"}{/^\p{L}+$/u.test(einheit) ? einheit : <UnitMath unit={einheit} />}</p>;
}

export function KraftpfeileView({ node }: { node: KraftpfeileContent }) {
  const szene = node.szene;
  const gap = node.draw ?? NO_GAP;
  const view = useGap(gap, kraftLeer(gap) as KraftInput);
  const waehlen = gap.modus === "waehlen" && !!node.draw;
  const loesung = !!node.draw && view.mode === "solution" && !view.ownCorrect;
  const eingabe = view.input;
  // Kugeln mit Ladungszeichen (Kapitel Ladung): größere Zeichen und Pfeilnamen über der Pfeilmitte, damit sie auch in kleinen Karten lesbar bleiben
  const ladungsbild = !!szene.koerper?.some((k) => k.art === "kugel" && !!k.name);
  const sol = loesung ? kraftSolution(gap) : null;
  const pfeile = (loesung ? [] : eingabe.pfeile.length === (gap.ziele?.length ?? 0) ? eingabe.pfeile : (gap.ziele ?? []).map(() => null));
  const fehler = !!node.draw && view.mark === "error" && view.mode === "edit";

  const hinten = (t: Tr) => (
    <g aria-hidden="true">
      {szene.ebene && (() => {
        const e = szene.ebene!;
        const pts = ebenePunkte(e);
        const a = (e.winkel * Math.PI) / 180;
        const r = 1.6;
        const bogen = `M ${t.X(e.x + r)} ${t.Y(e.y)} A ${r * t.C} ${r * t.C} 0 0 0 ${t.X(e.x + r * Math.cos(a))} ${t.Y(e.y + r * Math.sin(a))}`;
        return (
          <>
            <polygon className="pb-ebene" points={pts.map((p) => `${t.X(p[0])},${t.Y(p[1])}`).join(" ")} />
            <path className="pb-hilfe" d={bogen} />
            <text className="pb-koerpertext" x={t.X(e.x + r + 0.35)} y={t.Y(e.y + 0.35)}>{`${deZahl(e.winkel)}°`}</text>
          </>
        );
      })()}
      {szene.koerper?.map((k, i) => {
        if (k.art === "kugel") return <g key={i}><circle className="pb-koerper" cx={t.X(k.x)} cy={t.Y(k.y)} r={((k.b ?? 1.6) / 2) * t.C} />{k.name && <text className="pb-koerpertext" x={t.X(k.x)} y={t.Y(k.y)} textAnchor="middle" dominantBaseline="central">{k.name}</text>}</g>;
        const pts = koerperPunkte(k);
        const klasse = k.art === "platte" ? "pb-boden" : "pb-koerper";
        return (
          <g key={i}>
            <polygon className={klasse} points={pts.map((p) => `${t.X(p[0])},${t.Y(p[1])}`).join(" ")} />
            {k.name && (k.art !== "kasten" || !szene.ebene) ? <text className="pb-koerpertext" x={t.X(k.x + (k.art === "platte" ? ((k.b ?? 2) / 2) - 1 : 0))} y={t.Y(k.art === "platte" ? k.y : k.y + (k.h ?? 1.4) / 2 - 0.4)} textAnchor="middle" dominantBaseline="central">{k.name}</text> : null}
          </g>
        );
      })}
      {szene.hilfslinien === "parallelogramm" && szene.pfeile && szene.pfeile.length >= 2 && (() => {
        const [a, b] = szene.pfeile!;
        const ta: [number, number] = [a!.von[0] + a!.dx, a!.von[1] + a!.dy], tb: [number, number] = [b!.von[0] + b!.dx, b!.von[1] + b!.dy];
        const summeSpitze: [number, number] = [a!.von[0] + a!.dx + b!.dx, a!.von[1] + a!.dy + b!.dy];
        return (
          <>
            <line className="pb-hilfe" x1={t.X(ta[0])} y1={t.Y(ta[1])} x2={t.X(summeSpitze[0])} y2={t.Y(summeSpitze[1])} />
            <line className="pb-hilfe" x1={t.X(tb[0])} y1={t.Y(tb[1])} x2={t.X(summeSpitze[0])} y2={t.Y(summeSpitze[1])} />
          </>
        );
      })()}
    </g>
  );

  const toggle = (i: number) => {
    if (!view.editable) return;
    const alt = eingabe.wahl;
    const next = alt.includes(i) ? alt.filter((j) => j !== i) : [...alt, i].slice(-2);
    view.set({ kind: "kraftpfeile", pfeile: [], wahl: next });
  };
  const beschreibung = waehlen ? (gap.waehlen?.art === "wechselwirkung" ? "Wechselwirkungspaar kennzeichnen: zwei Pfeile antippen" : "Kräftegleichgewicht kennzeichnen: zwei Pfeile antippen") : "Kraftpfeile zeichnen";
  return (
    <div className={"ct-kraft" + (ladungsbild ? " kr-ladung" : "") + (node.draw ? markClass(view) : "")} data-gap={node.draw && view.index >= 0 ? view.index : undefined}>
      <PfeilBrett
        box={{ xMin: 0, yMin: 0, xMax: szene.breite, yMax: szene.hoehe }}
        snap={szene.snap ?? 0.5}
        ziele={gap.ziele ?? []}
        pfeile={pfeile}
        onChange={!waehlen && node.draw && view.editable ? (p) => view.set({ kind: "kraftpfeile", pfeile: p, wahl: [] }) : undefined}
        loesung={sol ? sol.pfeile.filter((p): p is NonNullable<typeof p> => !!p) : undefined}
        anzeige={szene.pfeile}
        anker={szene.punkte}
        hinten={hinten}
        beschreibung={beschreibung}
        beschriftungMitte={ladungsbild}
        gross={ladungsbild}
        markFehler={fehler}
        onAktiv={view.activate}
        waehlbar={waehlen && node.draw ? { gewaehlt: eingabe.wahl, onToggle: toggle, loesung: loesung ? gap.waehlen?.richtig : undefined } : undefined}
      />
      {szene.masstab.je > 0 && <MasstabZeile je={szene.masstab.je} einheit={szene.masstab.einheit} />}
      {node.draw && <ErrorFlag show={fehler} ok={okFlag(view)} className="corner" />}
      {node.caption && <p className="pb-caption">{node.caption}</p>}
      {waehlen && (
        <p className="ze-hinweis" aria-live="polite">
          {eingabe.wahl.length
            ? <>Gewählt: {eingabe.wahl.map((i, k) => <span key={i}>{k ? " und " : ""}<VektorMath name={gap.waehlen?.pfeile[i]?.name ?? ""} /></span>)}</>
            : "Tippe zwei Pfeile an."}
        </p>
      )}
    </div>
  );
}
