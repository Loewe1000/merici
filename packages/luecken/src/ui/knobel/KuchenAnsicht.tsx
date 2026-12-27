// Ansicht der Brettart „kuchen“: Blechkuchen von oben. Die Griffe unten und rechts verschieben die Schnitte, sie rasten an den Marken ein. Laufend stehen
// nur die Randlängen da; erst nach „Prüfen“ fliegt jedes Schild, das passt, auf sein Stück. Passt alles, rücken die Stücke auseinander, sonst steht auf
// jedem übrigen Stück, wie groß es geworden ist.
import { bruch, bruchText, type Punkt } from "../../content/knobel";
import { abschnitte, kuchenMarken, kuchenStuecke, kuchenZuordnung, type KuchenBrett } from "../../content/knobel/art-kuchen";
import { Ebene } from "./Ebene";
import { gesprochen, SvgTerm } from "./Gesetzt";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import "./kuchen.css";

/** Platz um den Kuchen in Marken: links die Anteile, unten und rechts die Griffe, oben Anteile und Schilder */
const LINKS = 1.7, RECHTS = 1.7, UNTEN = 1.7, OBEN = 4.3;
export const kuchenMasse = (brett: KuchenBrett) => ({ xMin: -LINKS, xMax: brett.breite + RECHTS, yMin: -UNTEN, yMax: brett.hoehe + OBEN, rand: 0.1 });
/** Streusel: feste Stellen von 0 bis 1, die nichts über die Marken verraten */
const STREUSEL = Array.from({ length: 34 }, (_, i): [number, number, number] => [(0.03 + i * 0.6180339) % 0.96, (0.05 + i * 0.7548776) % 0.94, (i * 47) % 180]);

/** So groß ist ein Stück geworden, das niemand bestellt hat; die Fläche dahinter hält die Zahl von Streuseln frei */
const Eigen = ({ text, x, y, g, sicht }: { text: string; x: number; y: number; g: number; sicht: number }) => <g className="eigen" opacity={sicht}><rect x={x - 0.95 * g} y={y - 1.35 * g} width={1.9 * g} height={2.7 * g} rx={0.3 * g} /><SvgTerm text={text} x={x} y={y} g={g} /></g>;

export default function KuchenAnsicht({ brett, stand, onStand }: BrettProps<KuchenBrett>) {
  const B = brett.breite, H = brett.hoehe, flaeche = kuchenMasse(brett), t = useAblauf(), { ablauf } = useLage();
  const da = t === null ? null : kuchenZuordnung(brett, stand), stuecke = kuchenStuecke(brett, stand), fertig = ablauf?.status === "ok", auf = fertig && t !== null ? 0.55 * teil(t, 0.72, 1) : 0;
  const spalten = stand.laengs.length + 1, nx = (i: number) => i % spalten - (spalten - 1) / 2, ny = (i: number) => Math.floor(i / spalten) - stand.quer.length / 2;
  const griffe = [
    ...stand.laengs.map((x, i) => ({ id: `l${i}`, bei: [x, -0.85] as Punkt, name: `Senkrechter Schnitt ${i + 1}, links davon ${gesprochen(bruchText(bruch(x, B)))} der Breite`, erlaubt: kuchenMarken(stand.laengs, i, B).map((m): Punkt => [m, -0.85]) })),
    ...stand.quer.map((y, i) => ({ id: `q${i}`, bei: [B + 0.85, y] as Punkt, name: `Waagerechter Schnitt ${i + 1}, darunter ${gesprochen(bruchText(bruch(y, H)))} der Höhe`, erlaubt: kuchenMarken(stand.quer, i, H).map((m): Punkt => [B + 0.85, m]) })),
  ];
  const n = brett.bestellt.length, platz = (B + LINKS + RECHTS - 0.4) / Math.max(n, 5), schild = (i: number): Punkt => [B / 2 + (RECHTS - LINKS) / 2 + (i - (n - 1) / 2) * platz, H + 3.05];
  const rand = (schnitte: number[], laenge: number) => abschnitte(schnitte, laenge).map((a, i) => ({ mitte: (schnitte[i - 1] ?? 0) + a / 2, text: bruchText(bruch(a, laenge)) }));
  return (
    <Ebene
      klasse="knb-kuchen" flaeche={flaeche} erlaubt={[]} griffe={griffe} zeigeGriffe={false} spielt={!!onStand}
      name={`Kuchen. Breite geteilt in ${rand(stand.laengs, B).map((r) => gesprochen(r.text)).join(", ")}, Höhe von unten geteilt in ${rand(stand.quer, H).map((r) => gesprochen(r.text)).join(", ")}. Bestellt: ${brett.bestellt.map((b, i) => gesprochen(b) + (da ? (da[i] === null ? " (kein Stück)" : " (gefunden)") : "")).join(", ")}.`}
      onGriff={(id, nach, mit) => { const i = Number(id.slice(1)), laengs = id[0] === "l", neu = Math.round(laengs ? nach[0] : nach[1]); onStand?.({ ...stand, [laengs ? "laengs" : "quer"]: (laengs ? stand.laengs : stand.quer).map((x, k) => (k === i ? neu : x)) }, mit); }}
    >
      {({ px, gewaehlt, zieht }) => (
        <>
          <rect className="blech" x={-0.32} y={-H - 0.32} width={B + 0.64} height={H + 0.64} rx={0.45} strokeWidth={1.5 / px} />
          {Array.from({ length: B - 1 }, (_, i) => <line key={`u${i}`} className="marke" x1={i + 1} x2={i + 1} y1={0.1} y2={0.3} strokeWidth={1.5 / px} />)}
          {Array.from({ length: H - 1 }, (_, i) => <line key={`r${i}`} className="marke" y1={-i - 1} y2={-i - 1} x1={B + 0.1} x2={B + 0.3} strokeWidth={1.5 / px} />)}
          {stuecke.map((s, i) => (
            <svg key={i} className="stueck" x={s.x + auf * nx(i)} y={-s.y - s.h - auf * ny(i)} width={s.b} height={s.h} viewBox={`${s.x} ${-s.y - s.h} ${s.b} ${s.h}`}>
              <rect className="teig" x={0} y={-H} width={B} height={H} rx={0.25} />
              <rect className="guss" x={0.28} y={-H + 0.28} width={B - 0.56} height={H - 0.56} rx={0.3} />
              {STREUSEL.map(([x, y, w], k) => <rect key={k} className={`streusel s${k % 3}`} x={-0.16} y={-0.05} width={0.32} height={0.1} rx={0.05} transform={`translate(${0.6 + x * (B - 1.2)} ${-0.6 - y * (H - 1.2)}) rotate(${w})`} />)}
            </svg>
          ))}
          {!auf && griffe.map((g) => { const laengs = g.id[0] === "l", an = gewaehlt === g.id || zieht === g.id, [x, y] = g.bei; return <line key={g.id} className={"schnitt" + (an ? " an" : "")} x1={laengs ? x : 0} x2={laengs ? x : B} y1={laengs ? 0 : -y} y2={laengs ? -H : -y} strokeWidth={(an ? 4.5 : 3) / px} />; })}
          {rand(stand.laengs, B).map((r, i) => <SvgTerm key={`b${i}`} text={r.text} x={r.mitte} y={-H - 1.15 - 0.8 * auf} g={0.62} klasse="anteil" />)}
          {rand(stand.quer, H).map((r, i) => <SvgTerm key={`h${i}`} text={r.text} x={-1.05 - 0.3 * auf} y={-r.mitte} g={0.62} klasse="anteil" />)}
          {onStand && griffe.map((g) => { const laengs = g.id[0] === "l", an = gewaehlt === g.id || zieht === g.id, [x, y] = g.bei; return (
            <g key={g.id} className={"messer" + (an ? " an" : "")} transform={`translate(${x} ${-y})${laengs ? "" : " rotate(90)"}`}>
              <path className="stiel" d={`M0 0V${-0.85}`} strokeWidth={3 / px} />
              <circle r={Math.max(0.62, 15 / px)} strokeWidth={2 / px} /><path d="M-.12 -.24L-.36 0L-.12 .24M.12 -.24L.36 0L.12 .24" strokeWidth={2.2 / px} />
            </g>
          ); })}
          {!fertig && t !== null && stuecke.map((s, i) => !da!.includes(i) && <Eigen key={`a${i}`} text={bruchText(s.anteil)} x={s.x + s.b / 2} y={-s.y - s.h / 2} g={Math.min(0.72, s.b * 0.36, s.h * 0.3)} sicht={teil(t, 0.7, 1)} />)}
          {brett.bestellt.map((b, i) => {
            const ziel = da?.[i] ?? null, s = ziel === null ? null : stuecke[ziel], von = schild(i), ab = (0.35 * i) / n;
            const weg = t !== null && s ? teil(t, ab, ab + 0.36) : 0, x = von[0] + (s ? (s.x + s.b / 2 + auf * nx(ziel!) - von[0]) * weg : 0), y = -von[1] + (s ? (-s.y - s.h / 2 - auf * ny(ziel!) + von[1]) * weg : 0), passt = s ? Math.min(1, s.b / 1.75, s.h / 2.1) : 1;
            const wackelt = t !== null && !s ? Math.sin(t * 34) * 7 * (1 - teil(t, 0.35, 0.8)) : 0;
            return (
              <g key={i} className={"schild" + (t !== null && t >= 1 ? (s ? " da" : " offen") : "")} transform={`translate(${x} ${y}) scale(${1 + (passt - 1) * weg}) rotate(${wackelt} 0 -1)`}>
                <path className="faden" d="M0 -1V-1.35" strokeWidth={1.5 / px} style={{ opacity: 1 - weg }} />
                <rect x={-0.85} y={-1} width={1.7} height={2} rx={0.2} strokeWidth={(t === 1 ? 2.4 : 1.5) / px} /><SvgTerm text={b} x={0} y={0} g={0.7} />
              </g>
            );
          })}
          <line className="leine" x1={-LINKS} x2={B + RECHTS} y1={-H - 4.3} y2={-H - 4.3} strokeWidth={2 / px} />
        </>
      )}
    </Ebene>
  );
}
