// Inhalte der Memory-Karten (Paare.tsx): Text mit Formeln, kleine Tabelle, Graph, Bruchbild und Waage als SVG.
// Farben nur über Klassen aus paare.css (Variablen der App, hell und dunkel).
import { RichText } from "../../ui/content/richText";
import { fmt, type GraphKurve, type Inhalt, type WaageStueck } from "../paare";

export function KartenInhalt({ inhalt }: { inhalt: Inhalt }) {
  switch (inhalt.art) {
    case "text": return <span className={"pa-text" + (inhalt.text.length <= 26 ? " kurz" : "")}><RichText text={inhalt.text} /></span>;
    case "tabelle": return <TabelleBild kopf={inhalt.kopf} zeilen={inhalt.zeilen} />;
    case "graph": return <GraphBild kurve={inhalt.kurve} xmax={inhalt.xmax} ymax={inhalt.ymax} xschritt={inhalt.xschritt} yschritt={inhalt.yschritt} />;
    case "bruchbild": return <BruchBild form={inhalt.form} z={inhalt.z} n={inhalt.n} />;
    case "waage": return <WaageBild links={inhalt.links} rechts={inhalt.rechts} />;
  }
}

function TabelleBild({ kopf, zeilen }: { kopf: [string, string]; zeilen: [string, string][] }) {
  return (
    <div className="pa-tabfeld">
      <table className="pa-tab">
        <thead><tr><th scope="col">{kopf[0]}</th><th scope="col">{kopf[1]}</th></tr></thead>
        <tbody>{zeilen.map((z, i) => <tr key={i}><td>{z[0]}</td><td>{z[1]}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

// ---- Graph ----
const GW = 200, GH = 165, OX = 30, OY = 140, PW = 160, PH = 116;

function GraphBild({ kurve, xmax, ymax, xschritt, yschritt }: { kurve: GraphKurve; xmax: number; ymax: number; xschritt: number; yschritt: number }) {
  const sx = PW / xmax, sy = PH / ymax;
  const px = (x: number) => OX + x * sx, py = (y: number) => OY - y * sy;
  const f = (x: number) => (kurve.typ === "prop" ? kurve.k * x : kurve.typ === "anti" ? kurve.k / x : kurve.k * x + (kurve.b ?? 0));
  // Kurve zwischen den Achsen und unter dem oberen Rand zeichnen
  let von = 0, bis = xmax;
  if (kurve.typ === "anti") von = Math.max(0.4, kurve.k / ymax);
  else if (kurve.k > 0) bis = Math.min(xmax, (ymax - (kurve.b ?? 0)) / kurve.k);
  const punkte: string[] = [];
  const schritte = kurve.typ === "anti" ? 80 : 2;
  for (let i = 0; i <= schritte; i++) { const x = von + ((bis - von) * i) / schritte; punkte.push(`${i === 0 ? "M" : "L"}${px(x).toFixed(1)} ${py(f(x)).toFixed(1)}`); }
  const marken: number[] = [];
  for (let x = 2; x <= xmax; x += 2) { const y = f(x); if (y >= 0 && y <= ymax + 1e-9) marken.push(x); }
  const xt = Array.from({ length: Math.floor(xmax / xschritt) }, (_, i) => (i + 1) * xschritt);
  const yt = Array.from({ length: Math.floor(ymax / yschritt) }, (_, i) => (i + 1) * yschritt);
  return (
    <svg className="pa-svg" viewBox={`0 0 ${GW} ${GH}`} role="img" aria-label="Graph einer Zuordnung">
      {xt.map((t) => <line key={"gx" + t} className="pa-raster" x1={px(t)} y1={OY} x2={px(t)} y2={py(ymax)} />)}
      {yt.map((t) => <line key={"gy" + t} className="pa-raster" x1={OX} y1={py(t)} x2={px(xmax)} y2={py(t)} />)}
      <line className="pa-achse" x1={OX} y1={OY} x2={px(xmax) + 4} y2={OY} />
      <line className="pa-achse" x1={OX} y1={OY} x2={OX} y2={py(ymax) - 4} />
      {xt.map((t) => <text key={"tx" + t} className="pa-tick" x={px(t)} y={OY + 15} textAnchor="middle">{t}</text>)}
      {yt.map((t) => <text key={"ty" + t} className="pa-tick" x={OX - 5} y={py(t) + 5} textAnchor="end">{t}</text>)}
      <text className="pa-tick" x={OX - 5} y={OY + 13} textAnchor="end">0</text>
      <text className="pa-achsname" x={px(xmax) + 3} y={OY - 5} textAnchor="end">x</text>
      <text className="pa-achsname" x={OX + 6} y={py(ymax) - 5}>y</text>
      <path className="pa-kurve" d={punkte.join(" ")} fill="none" />
      {marken.map((x) => <circle key={x} className="pa-punkt" cx={px(x)} cy={py(f(x))} r={3.4} />)}
    </svg>
  );
}

// ---- Bruchbild ----
const RASTER: Record<number, [number, number]> = { 4: [2, 2], 8: [2, 4], 10: [2, 5], 20: [4, 5], 25: [5, 5] };

function BruchBild({ form, z, n }: { form: "kreis" | "streifen" | "raster"; z: number; n: number }) {
  if (form === "kreis") {
    const R = 44, C = 50;
    const winkel = (i: number) => (-90 + (360 * i) / n) * (Math.PI / 180);
    return (
      <svg className="pa-svg" viewBox="0 0 100 100" role="img" aria-label="Kreis in gleiche Teile geteilt, einige gefärbt">
        {Array.from({ length: n }, (_, i) => {
          const a = winkel(i), b = winkel(i + 1);
          const d = `M${C} ${C} L${(C + R * Math.cos(a)).toFixed(2)} ${(C + R * Math.sin(a)).toFixed(2)} A${R} ${R} 0 0 1 ${(C + R * Math.cos(b)).toFixed(2)} ${(C + R * Math.sin(b)).toFixed(2)} Z`;
          return <path key={i} d={d} className={"pa-teil" + (i < z ? " voll" : "")} />;
        })}
      </svg>
    );
  }
  if (form === "streifen") {
    const W = 110, h = 34, w = W / n;
    return (
      <svg className="pa-svg" viewBox="0 0 120 70" role="img" aria-label="Streifen in gleiche Teile geteilt, einige gefärbt">
        {Array.from({ length: n }, (_, i) => <rect key={i} x={5 + i * w} y={18} width={w} height={h} className={"pa-teil" + (i < z ? " voll" : "")} />)}
      </svg>
    );
  }
  const [zeilen, spalten] = RASTER[n] ?? [1, n];
  const k = 100 / Math.max(zeilen, spalten);
  // mittig im Feld; der Rand hält die Ecke mit der Kartennummer frei
  const x0 = (110 - spalten * k) / 2, y0 = (110 - zeilen * k) / 2;
  return (
    <svg className="pa-svg" viewBox="-4 -4 118 118" role="img" aria-label="Kästchen, einige gefärbt">
      {Array.from({ length: n }, (_, i) => <rect key={i} x={x0 + (i % spalten) * k} y={y0 + Math.floor(i / spalten) * k} width={k} height={k} className={"pa-teil" + (i < z ? " voll" : "")} />)}
    </svg>
  );
}

// ---- Waage ----
interface Platz { x: number; y: number; w: number; s: WaageStueck }
// PLATTE: zwei Klammer-Bündel passen nebeneinander, sonst stapeln sie sich bis über den Balken
const IH = 30, GAP = 4, PLATTE = 156;

const breite = (s: WaageStueck): number => s.t === "x" ? 30 : s.t === "g" ? (String(s.wert).length > 1 ? 40 : 30) : s.inhalt.reduce((a, t) => a + breite(t) + GAP, 0) + 8;

/** Stücke in Reihen legen (von unten nach oben), x relativ zur Mitte der Waagschale */
function lege(stuecke: WaageStueck[]): Platz[] {
  const reihen: WaageStueck[][] = [[]];
  let rest = PLATTE + 8;
  for (const s of stuecke) {
    const w = breite(s) + GAP;
    if (w > rest && reihen[reihen.length - 1].length > 0) { reihen.push([]); rest = PLATTE + 8; }
    reihen[reihen.length - 1].push(s);
    rest -= w;
  }
  const aus: Platz[] = [];
  reihen.forEach((reihe, r) => {
    const gesamt = reihe.reduce((a, s) => a + breite(s) + GAP, -GAP);
    let x = -gesamt / 2;
    for (const s of reihe) { aus.push({ x, y: -(r + 1) * (IH + GAP) + GAP, w: breite(s), s }); x += breite(s) + GAP; }
  });
  return aus;
}

function Stueck({ p }: { p: Platz }) {
  const { s, x, y, w } = p;
  if (s.t === "x") return <g><rect className="pw-sack" x={x} y={y} width={w} height={IH} rx={9} /><text className="pw-x" x={x + w / 2} y={y + 22} textAnchor="middle">x</text></g>;
  if (s.t === "g") return <g><rect className="pw-gew" x={x} y={y} width={w} height={IH} rx={4} /><text className="pw-zahl" x={x + w / 2} y={y + 21} textAnchor="middle">{fmt(s.wert)}</text></g>;
  let ix = x + 4;
  return (
    <g>
      <rect className="pw-buendel" x={x} y={y - 3} width={w} height={IH + 6} rx={11} />
      {s.inhalt.map((t, i) => { const w2 = breite(t); const g = <Stueck key={i} p={{ x: ix, y, w: w2, s: t }} />; ix += w2 + GAP; return g; })}
    </g>
  );
}

function WaageBild({ links, rechts }: { links: WaageStueck[]; rechts: WaageStueck[] }) {
  const Y = 150, M = 160, L = 80, R = 240;
  return (
    <svg className="pa-svg" viewBox="0 25 320 165" role="img" aria-label="Waage im Gleichgewicht">
      <line className="pw-balken" x1={L} y1={50} x2={R} y2={50} />
      <line className="pw-saeule" x1={M} y1={50} x2={M} y2={172} />
      <rect className="pw-fuss" x={M - 36} y={172} width={72} height={8} rx={3} />
      <circle className="pw-gelenk" cx={M} cy={50} r={6} />
      {[L, R].map((c) => (
        <g key={c}>
          <line className="pw-seil" x1={c} y1={50} x2={c - PLATTE / 2} y2={Y} />
          <line className="pw-seil" x1={c} y1={50} x2={c + PLATTE / 2} y2={Y} />
          <line className="pw-platte" x1={c - PLATTE / 2} y1={Y} x2={c + PLATTE / 2} y2={Y} />
        </g>
      ))}
      {[[L, links], [R, rechts]].map(([c, st]) => (
        <g key={c as number} transform={`translate(${c as number} ${Y})`}>
          {lege(st as WaageStueck[]).map((p, i) => <Stueck key={i} p={p} />)}
        </g>
      ))}
    </svg>
  );
}
