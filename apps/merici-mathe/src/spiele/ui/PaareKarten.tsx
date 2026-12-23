// Inhalte der Memory-Karten (Paare.tsx): Text mit Formeln, kleine Tabelle, Graph, Bruchbild und Waage als SVG.
// Farben nur über Klassen aus paare.css (Variablen der App, hell und dunkel).
import { RichText } from "../../ui/content/richText";
import { fmt, type GraphKurve, type Inhalt, type WaageStueck } from "../paare";

export function KartenInhalt({ inhalt }: { inhalt: Inhalt }) {
  switch (inhalt.art) {
    case "text": return <TextBild text={inhalt.text} />;
    case "tabelle": return <TabelleBild kopf={inhalt.kopf} zeilen={inhalt.zeilen} />;
    case "graph": return <GraphBild kurve={inhalt.kurve} xmax={inhalt.xmax} ymax={inhalt.ymax} xschritt={inhalt.xschritt} yschritt={inhalt.yschritt} />;
    case "bruchbild": return <BruchBild form={inhalt.form} z={inhalt.z} n={inhalt.n} />;
    case "waage": return <WaageBild links={inhalt.links} rechts={inhalt.rechts} />;
  }
}

/** Brüche auf Karten und in der Bonusfrage in voller Größe */
export const grosseBrueche = (text: string): string => text.replace(/\\frac/g, "\\dfrac");

/** Schriftgröße nach Art und Länge: reine Brüche und Zahlen groß, lange Gleichungen in zwei Zeilen, Sätze als Fließtext */
function TextBild({ text }: { text: string }) {
  const t = grosseBrueche(text);
  if (!text.startsWith("$") && !text.endsWith("%")) return <span className="pa-text satz"><RichText text={t} /></span>;
  if (/^\$\\frac\{\d+\}\{\d+\}\$$/.test(text)) return <span className="pa-text bruch"><RichText text={t} /></span>;
  // sichtbare Länge ohne TeX-Befehle
  const n = text.replace(/\\[a-z]+|[{}$ \\]/g, "").length;
  const gleich = t.indexOf("=");
  if (n >= 7 && text.startsWith("$") && gleich > 0 && !text.startsWith("$L")) {
    return (
      <span className={"pa-text zwei" + (n > 14 ? " lang" : "")}>
        <RichText text={t.slice(0, gleich).trim() + "$"} />
        <RichText text={"$" + t.slice(gleich).trim()} />
      </span>
    );
  }
  return <span className={"pa-text" + (n <= 6 ? " kurz" : " mittel")}><RichText text={t} /></span>;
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

// ---- Zeichen auf der Kartenrückseite (je Art der Darstellung) ----
export function ArtZeichen({ sorte }: { sorte: string }) {
  const z = () => {
    switch (sorte) {
      case "bild": return <><circle cx="20" cy="20" r="14" /><path className="voll" d="M20 20V6A14 14 0 0 1 34 20Z" /></>;
      case "bruch": return <><path d="M9 20H31" /><text x="20" y="15">a</text><text x="20" y="35">b</text></>;
      case "dezimal": return <text x="20" y="27">0,5</text>;
      case "prozent": return <text x="20" y="29" className="gross">%</text>;
      case "text": case "aufgabe": return <><path d="M6 8H34V30H18L10 36V30H6Z" /><path d="M12 16H28M12 22H23" /></>;
      case "tabelle": return <path d="M6 8H34V32H6ZM6 16H34M6 24H34M20 8V32" />;
      case "graph": return <><path d="M7 5V33H35" /><path d="M9 31C18 29 22 14 33 8" /></>;
      case "term": return <text x="20" y="27">f(x)</text>;
      case "waage": return <path d="M20 8V33M12 34H28M7 12H33M7 12L2 23H12ZM33 12L28 23H38Z" />;
      case "gleichung": return <path d="M9 15H31M9 25H31" />;
      case "schritt": return <path d="M7 14H30L24 8M33 26H10L16 32" />;
      default: return <><circle cx="13" cy="20" r="7" /><path d="M20 20H36M30 20V27M36 20V25" /></>;
    }
  };
  return <svg className="pa-zeichen" viewBox="0 0 40 40">{z()}</svg>;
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
// Fast quadratisch wie die Karte: kurzer Balken oben, hohe Seile, zwei Schalen, jede nur so breit wie nötig. Ein Klammer-Bündel
// ist ein Rahmen mit Sack, Pluszeichen und Gewicht, damit es als „x plus 2“ gelesen wird und nicht als „x mal 2“.
interface Platz { x: number; y: number; w: number; s: WaageStueck }
const IH = 34, GAP = 5, REIHE = 10, INNEN = 27, PLUS = 15;

const einzeln = (s: WaageStueck): number => (s.t === "g" && String(s.wert).length > 1 ? 38 : 30);
const breite = (s: WaageStueck): number => s.t === "b" ? s.inhalt.length * (INNEN + PLUS) - PLUS + 8 : einzeln(s);
/** Breite der Schale: zwei Bündel oder drei bis vier Stücke nebeneinander */
const platte = (st: WaageStueck[]): number => {
  if (st.some((s) => s.t === "b")) return st.length > 1 ? 2 * breite(st[0]) + GAP + 4 : breite(st[0]) + 8;
  const alle = st.reduce((a, s) => a + breite(s) + GAP, -GAP);
  return Math.max(56, Math.min(104, alle + 4));
};

/** Stücke in Reihen legen (von unten nach oben), x relativ zur Mitte der Waagschale; jede Klammer ist ein Bündel für sich */
function lege(stuecke: WaageStueck[], PLATTE: number): Platz[] {
  const reihen: WaageStueck[][] = [[]];
  let rest = PLATTE + GAP;
  for (const s of stuecke) {
    const w = breite(s) + GAP;
    if (w > rest && reihen[reihen.length - 1].length > 0) { reihen.push([]); rest = PLATTE + GAP; }
    reihen[reihen.length - 1].push(s);
    rest -= w;
  }
  const aus: Platz[] = [];
  reihen.forEach((reihe, r) => {
    const gesamt = reihe.reduce((a, s) => a + breite(s) + GAP, -GAP);
    let x = -gesamt / 2;
    for (const s of reihe) { aus.push({ x, y: -(r + 1) * (IH + REIHE) + 5, w: breite(s), s }); x += breite(s) + GAP; }
  });
  return aus;
}

function Stueck({ p }: { p: Platz }) {
  const { s, x, y, w } = p;
  const m = x + w / 2;
  if (s.t === "x") return (
    <g>
      {/* Sack: zugebundener Hals, runder Bauch */}
      <path className="pw-sack" d={`M${m - 6} ${y + 7}L${m - 10} ${y}Q${m} ${y + 4} ${m + 10} ${y}L${m + 6} ${y + 7}C${x + w + 3} ${y + 13} ${x + w + 2} ${y + IH} ${m + 8} ${y + IH}H${m - 8}C${x - 2} ${y + IH} ${x - 3} ${y + 13} ${m - 6} ${y + 7}Z`} />
      <text className="pw-x" x={m} y={y + 28} textAnchor="middle">x</text>
    </g>
  );
  if (s.t === "g") return <g><rect className="pw-gew" x={x} y={y + 2} width={w} height={IH - 2} rx={3} /><text className="pw-zahl" x={m} y={y + 27} textAnchor="middle">{fmt(s.wert)}</text></g>;
  return (
    <g>
      <rect className="pw-buendel" x={x} y={y - 4} width={w} height={IH + 7} rx={9} />
      {s.inhalt.map((t, i) => (
        <g key={i}>
          <Stueck p={{ x: x + 4 + i * (INNEN + PLUS), y, w: INNEN, s: t }} />
          {i > 0 && <text className="pw-plus" x={x + 4 + i * (INNEN + PLUS) - PLUS / 2} y={y + 26} textAnchor="middle">+</text>}
        </g>
      ))}
    </g>
  );
}

function WaageBild({ links, rechts }: { links: WaageStueck[]; rechts: WaageStueck[] }) {
  const PL = platte(links), PR = platte(rechts);
  const L = PL / 2 + 2, R = L + PL / 2 + PR / 2 + 10, M = (L + R) / 2, BALKEN = 14, W = R + PR / 2 + 2;
  const reihen = (st: WaageStueck[], p: number) => new Set(lege(st, p).map((x) => x.y)).size;
  // Höhe nach dem höheren Stapel: flache Waagen werden nicht unnötig klein
  const Y = Math.max(W * 0.62, BALKEN + 22 + Math.max(reihen(links, PL), reihen(rechts, PR)) * (IH + REIHE));
  return (
    <svg className="pa-svg pa-waage" viewBox={`0 0 ${W} ${Y + 22}`} role="img" aria-label="Waage im Gleichgewicht">
      <line className="pw-balken" x1={L} y1={BALKEN} x2={R} y2={BALKEN} />
      <line className="pw-saeule" x1={M} y1={BALKEN} x2={M} y2={Y + 14} />
      <rect className="pw-fuss" x={M - 30} y={Y + 12} width={60} height={9} rx={3} />
      <circle className="pw-gelenk" cx={M} cy={BALKEN} r={7} />
      {([[L, PL], [R, PR]] as const).map(([c, p]) => (
        <g key={c}>
          <line className="pw-seil" x1={c} y1={BALKEN} x2={c - p / 2} y2={Y} />
          <line className="pw-seil" x1={c} y1={BALKEN} x2={c + p / 2} y2={Y} />
          <line className="pw-platte" x1={c - p / 2} y1={Y} x2={c + p / 2} y2={Y} />
        </g>
      ))}
      {([[L, links, PL], [R, rechts, PR]] as const).map(([c, st, p]) => (
        <g key={c} transform={`translate(${c} ${Y})`}>
          {lege(st, p).map((q, i) => <Stueck key={i} p={q} />)}
        </g>
      ))}
    </svg>
  );
}
