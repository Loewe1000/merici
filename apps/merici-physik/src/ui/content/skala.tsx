// Messgeräte zum Ablesen (t: "skala"): Zeigerinstrument mit wählbarem Messbereich, Thermometer, Messzylinder, Kraftmesser, Lineal,
// Messschieber (Nonius) und Oszilloskop. Nur Darstellung als SVG; die Eingabe steht daneben (groesse oder Zahlenlücke).
// Alles ist groß gezeichnet (Zahlen 20 bis 22 Einheiten bei 480 bis 560 Breite), damit es auf iPad und Beamer lesbar ist.
// Der Messwert steht nirgends als Text; er steckt nur in Zeigerstellung, Füllhöhe und Kurve.
import type { SkalaContent, SkalaGeraet } from "../../content";
import { deZahl, oszillogramm, striche } from "../../content/physik/skalaGeo";
import "./physik.css";
import { SvgUnitText } from "@schule/luecken/src/ui/content/svgUnit";

type G<A extends SkalaGeraet["art"]> = Extract<SkalaGeraet, { art: A }>;
const f1 = (v: number) => v.toFixed(1);
/** Punkt auf dem Kreis um (cx, cy): Winkel in Grad von senkrecht nach oben, positiv nach rechts */
const polar = (cx: number, cy: number, r: number, deg: number): [number, number] => [cx + r * Math.sin((deg * Math.PI) / 180), cy - r * Math.cos((deg * Math.PI) / 180)];

// ---------------------------------------------------------------------------
// Zeigerinstrument

function Zeiger({ g }: { g: G<"zeiger"> }) {
  const cx = 240, cy = 282, span = 52;
  const zwei = g.bereiche.length > 1;
  // Zwei Bereiche: äußere Skala mit Strichen und Zahlen nach außen, innere nach innen, damit beide Zahlenreihen Platz haben
  const radii = zwei ? [170, 146] : [184];
  const R = zwei ? 232 : 254;   // einzelne Skala: Zifferblatt etwas größer, die Zahlen stehen außen
  const [lx, ly] = polar(cx, cy, R, -62), [rx, ry] = polar(cx, cy, R, 62);
  const aktiv = g.bereiche[g.bereich];
  const winkel = -span + (2 * span * g.wert) / aktiv.max;
  const [px, py] = polar(cx, cy, zwei ? 198 : 206, winkel);
  return (
    <>
      <rect className="sk-body" x={8} y={8} width={464} height={zwei ? 344 : 312} rx={26} />
      <path className="sk-face" d={`M ${cx} ${cy} L ${f1(lx)} ${f1(ly)} A ${R} ${R} 0 0 1 ${f1(rx)} ${f1(ry)} Z`} />
      {/* Zeiger unter den Zahlen: die Zahlen haben einen weißen Rand und bleiben lesbar, auch wenn der Zeiger darüber läuft */}
      <line className="sk-zeiger" x1={cx} y1={cy} x2={f1(px)} y2={f1(py)} />
      {g.bereiche.map((b, k) => {
        const r = radii[k];
        const [ax, ay] = polar(cx, cy, r, -span), [bx, by] = polar(cx, cy, r, span);
        const farbe = k === 1 ? " zweite" : "";
        return (
          <g key={k} className={"sk-skala" + farbe}>
            <path className="sk-bogen" d={`M ${f1(ax)} ${f1(ay)} A ${r} ${r} 0 0 1 ${f1(bx)} ${f1(by)}`} />
            {striche(0, b.max, b.max / b.teile, b.zahlenJe).map((s) => {
              const deg = -span + (2 * span * s.wert) / b.max;
              const len = s.art === "gross" ? 26 : s.art === "mittel" ? 19 : 12;
              const aussen = k === 0;   // äußere Skala: Zahlen außen, dort ist der Abstand zwischen zwei Zahlen größer und die Nadel berührt sie nicht
              const [x1, y1] = polar(cx, cy, r, deg), [x2, y2] = polar(cx, cy, aussen ? r + len : r - len, deg);
              const [tx, ty] = polar(cx, cy, aussen ? r + (zwei ? 36 : 40) : r - 42, deg);
              return (
                <g key={s.i}>
                  <line className={"sk-strich " + s.art} x1={f1(x1)} y1={f1(y1)} x2={f1(x2)} y2={f1(y2)} />
                  {s.art === "gross" && <text className="sk-zahl" style={{ paintOrder: "stroke", stroke: "var(--surface)", strokeWidth: 11, strokeLinejoin: "round" }} x={f1(tx)} y={f1(ty + 7)} textAnchor="middle">{deZahl(s.wert)}</text>}
                </g>
              );
            })}
          </g>
        );
      })}
      {/* Einheit rechts neben der Nabe: Dort kommt der Zeiger (nur nach oben, ±52°) nie hin */}
      <SvgUnitText className="sk-einheit" x={cx + 28} y={cy + 9} text={g.einheit} />
      <circle className="sk-nabe" cx={cx} cy={cy} r={15} />
      {zwei && g.bereiche.map((b, k) => (
        <g key={k} className={"sk-legende" + (k === 1 ? " zweite" : "")}>
          <line x1={k === 0 ? 70 : 290} y1={330} x2={k === 0 ? 110 : 330} y2={330} />
          <text x={k === 0 ? 120 : 340} y={337}>{`0 bis ${deZahl(b.max)} ${g.einheit}`}</text>
        </g>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// Senkrechte Geräte: Thermometer, Messzylinder, Kraftmesser

const TICK_LEN = { klein: 14, mittel: 22, gross: 32 } as const;

function Leiste({ xs, strichList, y }: { xs: number; strichList: ReturnType<typeof striche>; y: (v: number) => number }) {
  return (
    <>
      {strichList.map((s) => (
        <g key={s.i}>
          <line className={"sk-strich " + s.art} x1={xs} y1={f1(y(s.wert))} x2={xs - TICK_LEN[s.art]} y2={f1(y(s.wert))} />
          {s.art === "gross" && <text className="sk-zahl" x={xs - TICK_LEN.gross - 8} y={f1(y(s.wert) + 7)} textAnchor="end">{deZahl(s.wert)}</text>}
        </g>
      ))}
    </>
  );
}

function Thermometer({ g }: { g: G<"thermometer"> }) {
  const top = 54, bottom = 372;
  const y = (v: number) => top + ((g.max - v) / (g.max - g.min)) * (bottom - top);
  const level = y(g.wert);
  return (
    <>
      <rect className="sk-glas" x={157} y={30} width={26} height={372} rx={13} />
      <circle className="sk-glas" cx={170} cy={410} r={32} />
      <rect className="sk-flut rot" x={164} y={f1(level)} width={12} height={f1(410 - level)} />
      <circle className="sk-flut rot" cx={170} cy={410} r={23} />
      <Leiste xs={150} strichList={striche(g.min, g.max, g.teil, g.zahlenJe)} y={y} />
      <SvgUnitText className="sk-einheit" x={206} y={58} text={g.einheit} />
    </>
  );
}

function Messzylinder({ g }: { g: G<"messzylinder"> }) {
  const bottom = 410, top0 = 60;
  const y = (v: number) => bottom - (v / g.max) * (bottom - top0);
  const level = y(g.wert);
  return (
    <>
      <ellipse className="sk-fuss" cx={160} cy={446} rx={62} ry={12} />
      <rect className="sk-fuss" x={150} y={410} width={20} height={34} />
      <rect className="sk-glas" x={128} y={30} width={64} height={382} rx={4} />
      <path className="sk-flut wasser" d={`M 131 ${f1(level - 6)} Q 160 ${f1(level + 6)} 189 ${f1(level - 6)} L 189 ${bottom} L 131 ${bottom} Z`} />
      <Leiste xs={128} strichList={striche(0, g.max, g.teil, g.zahlenJe)} y={y} />
      <SvgUnitText className="sk-einheit" x={206} y={52} text={g.einheit} />
    </>
  );
}

function Kraftmesser({ g }: { g: G<"kraftmesser"> }) {
  const top = 62, bottom = 318;
  const y = (v: number) => top + (v / g.max) * (bottom - top);
  const at = y(g.wert);
  return (
    <>
      <circle className="sk-ring" cx={160} cy={20} r={12} />
      <rect className="sk-body" x={128} y={30} width={64} height={310} rx={14} />
      <rect className="sk-face" x={138} y={44} width={44} height={282} rx={6} />
      <Leiste xs={128} strichList={striche(0, g.max, g.teil, g.zahlenJe)} y={y} />
      <rect className="sk-marke" x={138} y={f1(at - 3)} width={44} height={6} />
      <path className="sk-marke" d={`M 134 ${f1(at)} l -16 -9 v 18 z`} />
      <line className="sk-stab" x1={160} y1={340} x2={160} y2={400} />
      <path className="sk-haken" d={`M 160 400 v 14 a 10 10 0 1 1 -10 10`} />
      <rect className="sk-gewicht" x={134} y={430} width={52} height={40} rx={6} />
      <SvgUnitText className="sk-einheit" x={206} y={58} text={g.einheit} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Lineal

function Lineal({ g }: { g: G<"lineal"> }) {
  const x0 = 40, ppc = 40;
  const x = (cm: number) => x0 + cm * ppc;
  const top = 128;
  return (
    <>
      <rect className="sk-gegenstand" x={f1(x(g.von))} y={52} width={f1((g.bis - g.von) * ppc)} height={top - 52} rx={4} />
      <rect className="sk-body" x={24} y={top} width={x0 + g.max * ppc + 60 - 24} height={86} rx={6} />
      {striche(0, g.max, 0.1, 10).map((s) => {
        const len = s.art === "gross" ? 36 : s.art === "mittel" ? 26 : 16;
        return (
          <g key={s.i}>
            <line className={"sk-strich " + s.art} x1={f1(x(s.wert))} y1={top} x2={f1(x(s.wert))} y2={top + len} />
            {s.art === "gross" && <text className="sk-zahl" x={f1(x(s.wert))} y={top + 66} textAnchor="middle">{deZahl(s.wert)}</text>}
          </g>
        );
      })}
      <text className="sk-einheit klein" x={x0 + g.max * ppc + 32} y={top + 66} textAnchor="start">cm</text>
    </>
  );
}

// ---------------------------------------------------------------------------
// Messschieber

function Messschieber({ g }: { g: G<"messschieber"> }) {
  const x0 = 44, ppm = 12;
  const x = (mm: number) => x0 + mm * ppm;
  const xv = x(g.wert);
  const beamTop = 66, beamBottom = 130;
  return (
    <>
      <rect className="sk-gegenstand" x={f1(x0)} y={150} width={f1(xv - x0)} height={50} />
      <rect className="sk-body" x={22} y={beamTop} width={x(g.max) + 66 - 22} height={beamBottom - beamTop} rx={6} />
      <rect className="sk-backe" x={x0 - 20} y={beamTop} width={20} height={136} rx={3} />
      {striche(0, g.max, 1, 10).map((s) => {
        const len = s.art === "gross" ? 30 : s.art === "mittel" ? 22 : 14;
        return (
          <g key={s.i}>
            <line className={"sk-strich " + s.art} x1={f1(x(s.wert))} y1={beamBottom} x2={f1(x(s.wert))} y2={beamBottom - len} />
            {s.art === "gross" && <text className="sk-zahl" x={f1(x(s.wert))} y={beamBottom - 38} textAnchor="middle">{deZahl(s.wert / 10)}</text>}
          </g>
        );
      })}
      <text className="sk-einheit klein" x={x(g.max) + 30} y={beamTop + 46} textAnchor="start">cm</text>
      <rect className="sk-schieber" x={f1(xv - 6)} y={beamBottom} width={196} height={54} rx={5} />
      <rect className="sk-backe" x={f1(xv)} y={beamBottom} width={20} height={72} rx={3} />
      {Array.from({ length: 11 }, (_, i) => {
        const nx = xv + i * 0.9 * ppm;
        return (
          <g key={i}>
            <line className={"sk-strich " + (i % 5 === 0 ? "gross" : "klein")} x1={f1(nx)} y1={beamBottom} x2={f1(nx)} y2={beamBottom + (i % 5 === 0 ? 26 : 16)} />
            {i % 5 === 0 && <text className="sk-zahl klein" x={f1(nx)} y={beamBottom + 48} textAnchor="middle">{i}</text>}
          </g>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------------------
// Oszilloskop

function Oszilloskop({ g }: { g: G<"oszilloskop"> }) {
  const D = 48, X0 = 20, Y0 = 14, W = 10 * D, H = 8 * D;
  const cy = Y0 + H / 2;
  const pts: string[] = [];
  const steps = g.kurve.form === "sinus" ? 400 : 1200;
  for (let i = 0; i <= steps; i++) {
    const xd = (10 * i) / steps;
    pts.push(`${f1(X0 + xd * D)} ${f1(cy - oszillogramm(g.kurve, xd) * D)}`);
  }
  // Rechteck und Dreieck: Sprünge als senkrechte Linien sind gewollt (so zeigt es das Gerät)
  return (
    <>
      <rect className="sk-schirm" x={X0 - 8} y={Y0 - 8} width={W + 16} height={H + 16} rx={14} />
      {Array.from({ length: 11 }, (_, i) => <line key={"v" + i} className={"sk-raster" + (i === 5 ? " mitte" : "")} x1={X0 + i * D} y1={Y0} x2={X0 + i * D} y2={Y0 + H} />)}
      {Array.from({ length: 9 }, (_, i) => <line key={"h" + i} className={"sk-raster" + (i === 4 ? " mitte" : "")} x1={X0} y1={Y0 + i * D} x2={X0 + W} y2={Y0 + i * D} />)}
      {Array.from({ length: 51 }, (_, i) => i % 5 === 0 ? null : <line key={"tx" + i} className="sk-raster fein" x1={X0 + i * (D / 5)} y1={cy - 6} x2={X0 + i * (D / 5)} y2={cy + 6} />)}
      {Array.from({ length: 41 }, (_, i) => i % 5 === 0 ? null : <line key={"ty" + i} className="sk-raster fein" x1={X0 + W / 2 - 6} y1={Y0 + i * (D / 5)} x2={X0 + W / 2 + 6} y2={Y0 + i * (D / 5)} />)}
      <clipPath id="sk-osz-clip"><rect x={X0} y={Y0} width={W} height={H} /></clipPath>
      <path className="sk-spur" d={"M " + pts.join(" L ")} clipPath="url(#sk-osz-clip)" />
      <text className="sk-zahl links" x={X0 - 8} y={Y0 + H + 40}>{`Zeit: ${g.zeitText} je Kästchen`}</text>
      <text className="sk-zahl links" x={X0 - 8} y={Y0 + H + 70}>{`Spannung: ${g.spannungText} je Kästchen`}</text>
    </>
  );
}

// ---------------------------------------------------------------------------

/** Größe der Zeichenfläche (viewBox) und größte Breite in der Seite je Gerät */
const MASSE: Record<SkalaGeraet["art"], { w: number; h: number; max: number }> = {
  zeiger: { w: 480, h: 360, max: 560 },
  thermometer: { w: 300, h: 450, max: 330 },
  messzylinder: { w: 300, h: 470, max: 330 },
  kraftmesser: { w: 300, h: 480, max: 330 },
  lineal: { w: 600, h: 230, max: 700 },
  messschieber: { w: 620, h: 230, max: 720 },
  oszilloskop: { w: 520, h: 490, max: 600 },
};

const BESCHREIBUNG: Record<SkalaGeraet["art"], (g: never) => string> = {
  zeiger: ((g: G<"zeiger">) => `Zeigerinstrument mit ${g.bereiche.length === 1 ? "einer Skala" : "zwei Skalen"}, Messbereiche ${g.bereiche.map((b) => `0 bis ${deZahl(b.max)} ${g.einheit}`).join(" und ")}`) as never,
  thermometer: ((g: G<"thermometer">) => `Thermometer mit Skala von ${deZahl(g.min)} bis ${deZahl(g.max)} ${g.einheit}`) as never,
  messzylinder: ((g: G<"messzylinder">) => `Messzylinder mit Skala bis ${deZahl(g.max)} ${g.einheit}`) as never,
  kraftmesser: ((g: G<"kraftmesser">) => `Kraftmesser mit Skala bis ${deZahl(g.max)} ${g.einheit}`) as never,
  lineal: ((g: G<"lineal">) => `Lineal bis ${deZahl(g.max)} Zentimeter mit einem Gegenstand`) as never,
  messschieber: (() => "Messschieber mit Nonius, Hauptskala in Millimetern") as never,
  oszilloskop: ((g: G<"oszilloskop">) => `Oszilloskop, Zeit ${g.zeitText} je Kästchen, Spannung ${g.spannungText} je Kästchen`) as never,
};

export function SkalaView({ node }: { node: SkalaContent }) {
  const g = node.geraet;
  const m = MASSE[g.art];
  return (
    <figure className="ct-skala">
      <svg className={"ct-svg skala " + g.art} viewBox={`0 0 ${m.w} ${m.h}`} role="img" aria-label={BESCHREIBUNG[g.art](g as never)} style={{ maxWidth: m.max }}>
        {g.art === "zeiger" && <Zeiger g={g} />}
        {g.art === "thermometer" && <Thermometer g={g} />}
        {g.art === "messzylinder" && <Messzylinder g={g} />}
        {g.art === "kraftmesser" && <Kraftmesser g={g} />}
        {g.art === "lineal" && <Lineal g={g} />}
        {g.art === "messschieber" && <Messschieber g={g} />}
        {g.art === "oszilloskop" && <Oszilloskop g={g} />}
      </svg>
      {node.caption && <figcaption className="sk-caption">{node.caption}</figcaption>}
    </figure>
  );
}
