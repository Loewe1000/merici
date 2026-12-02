// Magnet-Szenen (t: "magnetszene", Klasse 5, ohne Lücke): Abstandsversuch mit Regler (Büroklammern bleiben hängen), Kompassrose, Karte, Kompass
// neben einem Gegenstand und Nagel streichen. Bedienung (iPad, Finger oder Maus): beim Abstandsversuch Regler, Knöpfe „näher“ und „weiter“ oder den
// Magneten ziehen; alles andere ist ein Bild. Nichts wird gespeichert oder geprüft (die Frage danach prüft das Standardformat).
import { useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import type { MagnetszeneContent, MagnetszeneSzene } from "../../content";
import { ABSTAND_MAX, KLAMMERN_ZAHL, KOMPASS_BAUTEILE, MAGNET_DINGE, MAGNET_PLATTEN, dingAkkusativ, klammernBei } from "../../content/physik/magnetszene";
import "./magnetszene.css";

type Abstand = Extract<MagnetszeneSzene, { art: "abstand" }>;
type Rose = Extract<MagnetszeneSzene, { art: "rose" }>;
type Karte = Extract<MagnetszeneSzene, { art: "karte" }>;
type Kompass = Extract<MagnetszeneSzene, { art: "kompass" }>;
type Streichen = Extract<MagnetszeneSzene, { art: "streichen" }>;
type Probe = Extract<MagnetszeneSzene, { art: "probe" }>;
type Durch = Extract<MagnetszeneSzene, { art: "durch" }>;
type Aufbau = Extract<MagnetszeneSzene, { art: "aufbau" }>;

export function MagnetszeneView({ node }: { node: MagnetszeneContent }) {
  const s = node.szene;
  return (
    <div className="ct-magnetszene">
      {s.art === "abstand" ? <AbstandBild szene={s} />
        : s.art === "rose" ? <RoseBild szene={s} />
          : s.art === "karte" ? <KartenBild szene={s} />
            : s.art === "kompass" ? <KompassBild szene={s} />
              : s.art === "probe" ? <ProbeBild szene={s} />
                : s.art === "durch" ? <DurchBild szene={s} />
                  : s.art === "aufbau" ? <AufbauBild szene={s} />
                    : <StreichenBild szene={s} />}
      {node.caption && <p className="pb-caption">{node.caption}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Abstandsversuch

const PW = 300, PH = 276;            // ein Magnet mit seinem Tisch (niedrig, damit die Antworten darunter ohne Scrollen sichtbar bleiben)
const TISCH = 254, HAUFEN = 244;     // Oberkante Tisch, Oberkante des Haufens
const SC = 22;                       // Pixel je Zentimeter
const SPITZE0 = 200;                 // Lage der Polenden bei Abstand 0: darunter ist Platz für drei Reihen hängender Klammern, die den Tisch nicht berühren

/** Eine Büroklammer um (0|0), nur die Umrisse */
function Klammer({ x, y, dreh = 0, haengt = false }: { x: number; y: number; dreh?: number; haengt?: boolean }) {
  return (
    <g className={"ms-klammer" + (haengt ? " haengt" : "")} transform={`translate(${x} ${y}) rotate(${dreh})`} aria-hidden="true">
      <rect x={-10} y={-4.6} width={20} height={9.2} rx={4.6} />
      <rect x={-5.5} y={-1.8} width={13} height={3.6} rx={1.8} />
    </g>
  );
}

/** Reihenfolge, in der die Klammern vom Haufen zum Magneten springen: von der Mitte nach außen */
const SPRUNG = Array.from({ length: KLAMMERN_ZAHL }, (_, j) => j).sort((a, b) => Math.abs(a - 5.5) - Math.abs(b - 5.5) || a - b);
const LIEGE_DREH = [-14, 80, 22, -64, 8, 70, -30, 94, 14, -80, 30, 60];
const liegePlatz = (cx: number, j: number): [number, number, number] => [cx - 101 + j * 18.4, HAUFEN - 4 - (j % 3) * 2.5, LIEGE_DREH[j % LIEGE_DREH.length]!];

/** Hängende Klammern: Reihen zu vier, in jeder Reihe von den Polen nach außen gefüllt, leicht gedreht, damit sich die Umrisse nicht überdecken und zählbar bleiben */
const HANG_X = [-11, 11, -33, 33];
function haengePlatz(cx: number, i: number, tipY: number): [number, number, number] {
  const reihe = Math.floor(i / 4);
  const spalte = i - reihe * 4;
  return [cx + HANG_X[spalte]!, tipY + 10 + reihe * 13, [-8, 6, -4, 9][(i + reihe) % 4]!];
}

function MagnetBild({ cx, tipY, n, name, aktiv, onDown }: { cx: number; tipY: number; n: number; name: string; aktiv: boolean; onDown?: (event: ReactPointerEvent<SVGGElement>) => void }) {
  const geblieben = SPRUNG.slice(n);
  return (
    <g>
      <text className="ms-name" x={cx} y={TISCH + 18}>{name}</text>
      {geblieben.map((j) => {
        const [x, y, d] = liegePlatz(cx, j);
        return <Klammer key={j} x={x} y={y} dreh={d} />;
      })}
      <g className={"ms-magnet" + (aktiv ? " aktiv" : "")} onPointerDown={onDown}>
        <rect className="ms-treffer" x={cx - 44} y={tipY - 104} width={88} height={130 + n * 3} />
        <line className="ms-halter" x1={cx} y1={8} x2={cx} y2={tipY - 50} />
        <circle className="ms-griff" cx={cx} cy={14} r={9} />
        <path className="ms-bogen" d={`M ${cx - 20} ${tipY - 14} V ${tipY - 32} A 20 20 0 0 1 ${cx + 20} ${tipY - 32} V ${tipY - 14}`} />
        <rect className="ms-pol n" x={cx - 27} y={tipY - 16} width={14} height={16} />
        <rect className="ms-pol s" x={cx + 13} y={tipY - 16} width={14} height={16} />
        {Array.from({ length: n }, (_, i) => {
          const [x, y, d] = haengePlatz(cx, i, tipY);
          return <Klammer key={i} x={x} y={y} dreh={d} haengt />;
        })}
      </g>
    </g>
  );
}

function AbstandBild({ szene }: { szene: Abstand }) {
  const [d, setD] = useState(Math.max(0, Math.min(ABSTAND_MAX, szene.abstand)));
  const svgRef = useRef<SVGSVGElement>(null);
  const zieh = useRef<{ versatz: number } | null>(null);
  const zwei = szene.vergleich !== undefined;
  const tipY = SPITZE0 - d * SC;
  const nA = klammernBei(szene.staerke, d), nB = zwei ? klammernBei(szene.vergleich!, d) : 0;
  const breite = zwei ? PW * 2 : PW;
  const wert = (v: number) => setD(Math.max(0, Math.min(ABSTAND_MAX, Math.round(v))));

  const hoehe = (event: ReactPointerEvent): number | null => {
    const r = svgRef.current?.getBoundingClientRect();
    return r && r.height ? ((event.clientY - r.top) / r.height) * PH : null;
  };
  const runter = (event: ReactPointerEvent<SVGGElement>) => {
    if (!szene.regler) return;
    const y = hoehe(event);
    if (y === null) return;
    event.preventDefault();
    try { svgRef.current?.setPointerCapture?.(event.pointerId); } catch { /* weiter */ }
    zieh.current = { versatz: y - tipY };
  };
  const bewege = (event: ReactPointerEvent<SVGSVGElement>) => {
    const z = zieh.current, y = hoehe(event);
    if (!z || y === null) return;
    wert((SPITZE0 - (y - z.versatz)) / SC);
  };
  const los = () => { zieh.current = null; };

  const beschreibung = `Der Magnet ist ${d} Zentimeter von den Büroklammern entfernt.${zwei ? ` Am Magneten A hängen ${nA} Büroklammern, am Magneten B hängen ${nB}.` : ` Es hängen ${nA} Büroklammern am Magneten.`}`;
  return (
    <>
      <svg
        ref={svgRef}
        className={"ms-szene abstand" + (zwei ? " zwei" : " einzel") + (szene.regler ? " regler" : "")}
        viewBox={`0 0 ${breite} ${PH}`}
        role="img"
        aria-label={beschreibung}
        style={{ touchAction: szene.regler ? "none" : undefined }}
        onPointerMove={szene.regler ? bewege : undefined}
        onPointerUp={szene.regler ? los : undefined}
        onPointerCancel={szene.regler ? los : undefined}
      >
        <rect className="ms-tisch" x={0} y={TISCH} width={breite} height={PH - TISCH} />
        <line className="ms-boden" x1={0} y1={TISCH} x2={breite} y2={TISCH} />
        <MagnetBild cx={PW / 2} tipY={tipY} n={nA} name={zwei ? "Magnet A" : ""} aktiv={!!szene.regler} onDown={runter} />
        {zwei && <MagnetBild cx={PW + PW / 2} tipY={tipY} n={nB} name="Magnet B" aktiv={!!szene.regler} onDown={runter} />}
        {szene.regler && <line className="ms-mass" x1={8} y1={SPITZE0} x2={8} y2={SPITZE0 - ABSTAND_MAX * SC} />}
        {szene.regler && Array.from({ length: ABSTAND_MAX + 1 }, (_, k) => <g key={k}><line className="ms-mass" x1={3} y1={SPITZE0 - k * SC} x2={13} y2={SPITZE0 - k * SC} /><text className="ms-masszahl" x={18} y={SPITZE0 - k * SC + 5}>{k}</text></g>)}
      </svg>
      {szene.regler ? (
        <div className="ms-regler">
          <p className="ms-anzeige" aria-live="polite">Abstand: {d} cm</p>
          <div className="ms-zeile">
            <button type="button" className="ms-knopf" onClick={() => wert(d - 1)} disabled={d <= 0} aria-label="Magnet näher an die Büroklammern">näher</button>
            <input
              type="range" min={0} max={ABSTAND_MAX} step={1} value={d}
              aria-label="Abstand zwischen Magnet und Büroklammern" aria-valuetext={`${d} Zentimeter`}
              onChange={(event) => wert(Number(event.target.value))}
            />
            <button type="button" className="ms-knopf" onClick={() => wert(d + 1)} disabled={d >= ABSTAND_MAX} aria-label="Magnet weiter weg von den Büroklammern">weiter</button>
          </div>
          <div className="ms-enden"><span>0 cm</span><span>{ABSTAND_MAX} cm</span></div>
        </div>
      ) : (
        <p className="ms-anzeige">Abstand: {szene.abstand} cm</p>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Kompassrose

const RAD = (g: number) => (g * Math.PI) / 180;
const polar = (cx: number, cy: number, r: number, grad: number): [number, number] => [cx + r * Math.sin(RAD(grad)), cy - r * Math.cos(RAD(grad))];

/** Himmelsrichtungsring: Norden immer markiert */
function Ring({ cx, cy, r, namen, achter, klein = false }: { cx: number; cy: number; r: number; namen: boolean; achter: boolean; klein?: boolean }) {
  const buchstaben = ["N", "NO", "O", "SO", "S", "SW", "W", "NW"];
  return (
    <g>
      <circle className="ms-ring" cx={cx} cy={cy} r={r} />
      {Array.from({ length: 8 }, (_, k) => {
        const [x1, y1] = polar(cx, cy, r - (k % 2 ? 7 : 12), k * 45), [x2, y2] = polar(cx, cy, r, k * 45);
        return <line key={k} className={"ms-strich" + (k % 2 ? "" : " haupt")} x1={x1} y1={y1} x2={x2} y2={y2} />;
      })}
      {buchstaben.map((b, k) => {
        if (k !== 0 && !namen) return null;
        if (k % 2 === 1 && !(achter && namen)) return null;
        const [x, y] = polar(cx, cy, r + (klein ? 11 : 18), k * 45);
        return <text key={k} className={"ms-himmel" + (k === 0 ? " nord" : "") + (k % 2 ? " achtel" : "")} x={x} y={y + 5}>{b}</text>;
      })}
    </g>
  );
}

function RoseBild({ szene }: { szene: Rose }) {
  const cx = 130, cy = 130, r = 82;
  const [px, py] = polar(cx, cy, r - 14, szene.pfeil ?? 0);
  return (
    <svg className="ms-szene rose" viewBox="0 0 260 260" role="img" aria-label={szene.pfeil !== undefined ? "Kompassrose mit Norden oben und einem Pfeil" : "Kompassrose mit Norden oben"}>
      <Ring cx={cx} cy={cy} r={r} namen={!!szene.namen} achter={!!szene.achter} />
      {szene.pfeil !== undefined && (
        <g>
          <line className="ms-pfeil" x1={cx} y1={cy} x2={px} y2={py} />
          <polygon className="ms-pfeilspitze" points="0,-13 -8,6 8,6" transform={`translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${szene.pfeil})`} />
        </g>
      )}
      <circle className="ms-mitte" cx={cx} cy={cy} r={5} />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Karte

const ZELLE = 64, RAND = 14;
function KartenBild({ szene }: { szene: Karte }) {
  const alle = [...szene.orte, ...(szene.marken ?? []), ...(szene.weg ?? []), ...(szene.standort ? [szene.standort] : [])];
  const spalten = Math.max(6, ...alle.map((p) => p.x + 1)), zeilen = Math.max(4, ...alle.map((p) => p.y + 1));
  const RS = szene.rose ? 84 : 0; // Streifen rechts neben dem Raster für die Kompassrose: sie verdeckt nie einen Punkt der Karte
  const B = spalten * ZELLE + 2 * RAND, H = zeilen * ZELLE + 2 * RAND, BW = B + RS;
  const px = (x: number) => RAND + x * ZELLE + ZELLE / 2, py = (y: number) => RAND + y * ZELLE + ZELLE / 2;
  const weg = szene.weg ?? [];
  const letzt = weg[weg.length - 1], davor = weg[weg.length - 2];
  const wegWinkel = letzt && davor ? (Math.atan2(py(letzt.y) - py(davor.y), px(letzt.x) - px(davor.x)) * 180) / Math.PI : 0;
  return (
    <svg className="ms-szene karte" viewBox={`0 0 ${BW} ${H}`} role="img" aria-label={`Karte mit Norden oben.${szene.orte.length ? ` Orte: ${szene.orte.map((o) => o.name).join(", ")}.` : ""}`}>
      <rect className="ms-land" x={0} y={0} width={BW} height={H} rx={10} />
      {Array.from({ length: spalten + 1 }, (_, k) => <line key={"v" + k} className="ms-gitter" x1={RAND + k * ZELLE} y1={RAND} x2={RAND + k * ZELLE} y2={H - RAND} />)}
      {Array.from({ length: zeilen + 1 }, (_, k) => <line key={"h" + k} className="ms-gitter" x1={RAND} y1={RAND + k * ZELLE} x2={B - RAND} y2={RAND + k * ZELLE} />)}
      {weg.length > 1 && (
        <g>
          <polyline className="ms-weg" fill="none" points={weg.map((p) => `${px(p.x)},${py(p.y)}`).join(" ")} />
          <polygon className="ms-wegspitze" points="0,0 -13,-7 -13,7" transform={`translate(${px(letzt!.x)} ${py(letzt!.y)}) rotate(${wegWinkel.toFixed(1)})`} />
        </g>
      )}
      {szene.orte.map((o, i) => (
        <g key={o.name}>
          <circle className={"ms-ort o" + (i % 5)} cx={px(o.x)} cy={py(o.y) - 6} r={13} />
          <text className="ms-ortname" x={px(o.x)} y={py(o.y) + 22}>{o.name}</text>
        </g>
      ))}
      {szene.standort && (
        <g>
          <circle className="ms-stand" cx={px(szene.standort.x)} cy={py(szene.standort.y) - 6} r={13} />
          <text className="ms-standtext" x={px(szene.standort.x)} y={py(szene.standort.y) - 1}>Du</text>
        </g>
      )}
      {szene.marken?.map((m) => (
        <g key={m.text}>
          <circle className="ms-marke" cx={px(m.x)} cy={py(m.y)} r={15} />
          <text className="ms-markentext" x={px(m.x)} y={py(m.y) + 6}>{m.text}</text>
        </g>
      ))}
      {szene.rose && (
        <g transform={`translate(${B - RAND + (RS + RAND) / 2} 64)`}>
          <circle className="ms-rosebg" r={27} />
          <line className="ms-strich haupt" x1={0} y1={-18} x2={0} y2={18} /><line className="ms-strich haupt" x1={-18} y1={0} x2={18} y2={0} />
          <polygon className="ms-pfeilspitze" points="0,-22 -6,-8 6,-8" />
          <text className="ms-himmel nord" x={0} y={-32}>N</text>
        </g>
      )}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Kompass neben einem Gegenstand

function KompassBild({ szene }: { szene: Kompass }) {
  const cx = 105, cy = 110, r = 62;
  return (
    <svg className="ms-szene kompass" viewBox="0 0 300 220" role="img" aria-label={`Kompass${szene.titel ? ` ${szene.titel}` : ""}${szene.gegenstand ? ` neben ${szene.gegenstand.name}` : ""}. Die Nadel ist im Bild zu sehen.`}>
      {szene.titel && <text className="ms-titel" x={cx} y={22}>{szene.titel}</text>}
      <circle className="ms-gehaeuse" cx={cx} cy={cy} r={r + 10} />
      <circle className="ms-scheibe" cx={cx} cy={cy} r={r} />
      {Array.from({ length: 4 }, (_, k) => {
        const [x, y] = polar(cx, cy, r - 12, k * 90);
        return <text key={k} className={"ms-himmel" + (k === 0 ? " nord" : "")} x={x} y={y + 5}>{["N", "O", "S", "W"][k]}</text>;
      })}
      <g transform={`rotate(${szene.nadel} ${cx} ${cy})`}>
        <polygon className="ms-nadel-n" points={`${cx},${cy - 44} ${cx - 7},${cy} ${cx + 7},${cy}`} />
        <polygon className="ms-nadel-s" points={`${cx},${cy + 44} ${cx - 7},${cy} ${cx + 7},${cy}`} />
      </g>
      <circle className="ms-mitte" cx={cx} cy={cy} r={3.5} />
      {szene.gegenstand && (
        <g>
          <rect className="ms-ding" x={196} y={cy - 32} width={92} height={64} rx={10} />
          <text className="ms-dingname" x={242} y={cy + 5}>{szene.gegenstand.name}</text>
        </g>
      )}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Nagel streichen

function StreichenBild({ szene }: { szene: Streichen }) {
  const zurSpitze = szene.richtung === "spitze";
  const x0 = zurSpitze ? 110 : 310, x1 = zurSpitze ? 310 : 110;
  const staebe = [x0, (x0 + x1) / 2, x1];
  const polKlasse = szene.pol === "N" ? "n" : "s";
  const pfeilId = "ms-pfeilkopf-" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg className="ms-szene streichen" viewBox="0 0 420 200" role="img" aria-label={`Ein Magnet streicht mit seinem ${szene.pol === "N" ? "Nordpol" : "Südpol"} über einen Nagel, ${zurSpitze ? "vom Kopf zur Spitze" : "von der Spitze zum Kopf"}.`}>
      <defs>
        <marker id={pfeilId} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" className="ms-marker" /></marker>
      </defs>
      {/* Nagel: Kopf links, Spitze rechts */}
      <rect className="ms-nagelkopf" x={36} y={128} width={10} height={34} rx={3} />
      <rect className="ms-nagel" x={46} y={140} width={290} height={10} />
      <polygon className="ms-nagel" points="336,140 336,150 372,145" />
      <text className="ms-name" x={42} y={182}>Kopf</text>
      <text className="ms-name" x={366} y={182}>Spitze</text>
      {/* Magnet: zuerst blass am Anfang, in der Mitte, am Ende */}
      {staebe.map((x, i) => (
        <g key={i} opacity={i === 1 ? 1 : 0.35}>
          <rect className="ms-stab" x={x - 18} y={14} width={36} height={46} />
          <rect className={"ms-stabpol " + polKlasse} x={x - 18} y={60} width={36} height={26} />
          <text className="ms-poltext" x={x} y={79}>{szene.pol}</text>
        </g>
      ))}
      <line className="ms-streichpfeil" x1={x0} y1={108} x2={x1} y2={108} markerEnd={`url(#${pfeilId})`} />
      <text className="ms-name" x={210} y={126}>streichen</text>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Gegenstände als Zeichnung: Mitte bei x = 0, Unterkante (Auflage) bei y = 0, höchstens 56 breit und 40 hoch

function Ding({ name }: { name: string }) {
  const ink = { stroke: "var(--ink)", strokeWidth: 2, strokeLinejoin: "round" as const };
  const metall = "#aeb6c1";
  switch (name) {
    case "Büroklammer":
      return <g fill="none" stroke="#6b7280" strokeWidth={3}><rect x={-22} y={-28} width={44} height={24} rx={12} /><rect x={-14} y={-22} width={36} height={13} rx={6.5} /></g>;
    case "Eisennagel":
      return <g {...ink} fill={metall}><rect x={-28} y={-10} width={6} height={12} rx={2} /><rect x={-22} y={-7} width={44} height={5} /><polygon points="22,-7 22,-2 30,-4.5" /></g>;
    case "Stahlschraube":
      return <g {...ink} fill={metall}><rect x={-28} y={-13} width={8} height={13} rx={2.5} /><rect x={-20} y={-10} width={42} height={7} /><polygon points="22,-10 22,-3 29,-6.5" />{[-14, -7, 0, 7, 14].map((x) => <line key={x} x1={x} y1={-10} x2={x + 3} y2={-3} strokeWidth={1.4} />)}</g>;
    case "Schere aus Stahl":
      return <g {...ink}><polygon points="-6,-14 28,-24 28,-20" fill={metall} /><polygon points="-6,-14 28,-4 28,-8" fill={metall} /><circle cx={-16} cy={-25} r={8} fill="#e0684f" /><circle cx={-16} cy={-5} r={8} fill="#e0684f" /></g>;
    case "Dose aus Weißblech":
      return <g {...ink}><rect x={-16} y={-32} width={32} height={32} rx={3} fill="#dfe3e8" /><rect x={-16} y={-23} width={32} height={12} fill="#d8574a" stroke="none" /><ellipse cx={0} cy={-32} rx={16} ry={4.5} fill="#f2f4f6" /></g>;
    case "Reißzwecke":
      return <g {...ink}><rect x={-4} y={-6} width={8} height={6} fill={metall} /><path d="M-17,-6 Q-17,-24 0,-24 Q17,-24 17,-6 Z" fill="#d8574a" /></g>;
    case "Stecknadel":
      return <g {...ink}><line x1={-24} y1={-4} x2={28} y2={-4} stroke="#6b7280" strokeWidth={2.4} strokeLinecap="round" /><circle cx={-26} cy={-5} r={4.5} fill="#e0684f" /></g>;
    case "Holzstab":
      return <g {...ink}><rect x={-28} y={-9} width={56} height={9} rx={1.5} fill="#c68a4e" /><line x1={-18} y1={-5} x2={-2} y2={-5} strokeWidth={1.2} /><line x1={6} y1={-4} x2={20} y2={-4} strokeWidth={1.2} /></g>;
    case "Radiergummi":
      return <g {...ink}><rect x={-20} y={-20} width={40} height={20} rx={3} fill="#f2a6b6" /><rect x={-20} y={-20} width={15} height={20} rx={3} fill="#5b8bd6" /></g>;
    case "Glasmurmel":
      return <g {...ink}><circle cx={0} cy={-15} r={15} fill="#bfe3f2" fillOpacity={0.85} /><path d="M-8,-20 A9 9 0 0 1 0,-26" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" /></g>;
    case "Plastiklineal":
      return <g {...ink}><rect x={-28} y={-7} width={56} height={7} rx={1} fill="#7bc6e8" fillOpacity={0.85} />{[-20, -10, 0, 10, 20].map((x) => <line key={x} x1={x} y1={-7} x2={x} y2={-3} strokeWidth={1.2} />)}</g>;
    case "Blatt Papier":
      return <g {...ink}><path d="M-17,0 V-36 H8 L17,-27 V0 Z" fill="#fff" /><path d="M8,-36 V-27 H17" fill="none" strokeWidth={1.5} /><line x1={-11} y1={-20} x2={11} y2={-20} strokeWidth={1.2} /><line x1={-11} y1={-13} x2={11} y2={-13} strokeWidth={1.2} /><line x1={-11} y1={-6} x2={5} y2={-6} strokeWidth={1.2} /></g>;
    case "Wollfaden":
      return <g fill="none" stroke="#d6648a" strokeWidth={4} strokeLinecap="round"><path d="M-27,-7 C-18,-30 -8,-2 0,-16 S16,-4 27,-16" /><circle cx={-27} cy={-7} r={2.5} fill="#d6648a" /></g>;
    case "Korken":
      return <g {...ink}><rect x={-15} y={-28} width={30} height={28} rx={3} fill="#cfa971" />{[[-7, -20], [4, -12], [-3, -6], [8, -23]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={1.4} fill="#8a6a3d" stroke="none" />)}</g>;
    case "Bleistift":
      return <g {...ink}><rect x={-30} y={-9} width={6} height={9} rx={1.5} fill="#f2a6b6" /><rect x={-24} y={-9} width={34} height={9} fill="#f1c232" /><polygon points="10,-9 10,0 25,-4.5" fill="#f0d2a8" /><polygon points="21,-6.2 21,-2.8 25,-4.5" fill="#444" stroke="none" /></g>;
    default:
      return <rect {...ink} x={-16} y={-28} width={32} height={28} rx={5} fill="#e2e6ea" />;
  }
}

/** Name auf höchstens zwei Zeilen verteilen */
function zeilen(name: string): string[] {
  if (name.length <= 11 || !name.includes(" ")) return [name];
  const teile = name.split(" ");
  let beste = 1, diff = Infinity;
  for (let k = 1; k < teile.length; k++) {
    const d = Math.abs(teile.slice(0, k).join(" ").length - teile.slice(k).join(" ").length);
    if (d < diff) { diff = d; beste = k; }
  }
  return [teile.slice(0, beste).join(" "), teile.slice(beste).join(" ")];
}

/** Hufeisenmagnet, Spitzen der Pole bei y = 0 nach unten (Mitte x = 0) */
function HufMagnet() {
  return (
    <g aria-hidden="true">
      <path className="ms-bogen" d="M -20 -16 V -34 A 20 20 0 0 1 20 -34 V -16" />
      <rect className="ms-pol n" x={-27} y={-18} width={14} height={18} />
      <rect className="ms-pol s" x={13} y={-18} width={14} height={18} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Magnet ausprobieren

const PZ = 92, PROBE_H = 262, PROBE_TISCH = 186, MAGNET_TIEF = 86, HEBEN = 46;

function ProbeBild({ szene }: { szene: Probe }) {
  const n = szene.dinge.length;
  const [aktuell, setAktuell] = useState<number | null>(null);
  const [getestet, setGetestet] = useState<Record<number, boolean>>({});
  const breite = Math.max(3, n) * PZ;
  const versatz = (breite - n * PZ) / 2;
  const mitte = (i: number) => versatz + i * PZ + PZ / 2;
  const an = (i: number) => !!MAGNET_DINGE[szene.dinge[i]!]?.an;
  const waehle = (i: number) => { setAktuell(i); setGetestet((g) => ({ ...g, [i]: an(i) })); };
  const taste = (i: number) => (event: ReactKeyboardEvent) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); waehle(i); } };
  const status = aktuell === null ? "Tippe einen Gegenstand an: Der Magnet wird darüber gehalten."
    : an(aktuell) ? `${szene.dinge[aktuell]}: Der Magnet zieht ${dingAkkusativ(szene.dinge[aktuell]!)} an.` : `${szene.dinge[aktuell]}: Der Magnet zieht ${dingAkkusativ(szene.dinge[aktuell]!)} nicht an.`;
  return (
    <>
      <svg className="ms-szene probe" viewBox={`0 0 ${breite} ${PROBE_H}`} role="group" aria-label="Magnet ausprobieren: Gegenstände auf dem Tisch">
        <rect className="ms-tisch" x={0} y={PROBE_TISCH} width={breite} height={PROBE_H - PROBE_TISCH} />
        <line className="ms-boden" x1={0} y1={PROBE_TISCH} x2={breite} y2={PROBE_TISCH} />
        <g className="ms-probemagnet" style={{ transform: `translate(${aktuell === null ? breite / 2 : mitte(aktuell)}px, ${MAGNET_TIEF}px)` }}>
          <HufMagnet />
        </g>
        {szene.dinge.map((name, i) => {
          const hoch = aktuell === i && an(i);
          const ergebnis = getestet[i];
          const z = zeilen(name);
          return (
            <g
              key={name} role="button" tabIndex={0} className={"ms-probe-ding" + (aktuell === i ? " aktiv" : "")}
              aria-label={`Magnet an ${name} halten${ergebnis === undefined ? "" : ergebnis ? ": wird angezogen" : ": wird nicht angezogen"}`}
              onClick={() => waehle(i)} onKeyDown={taste(i)}
            >
              <rect className="ms-treffer" x={mitte(i) - PZ / 2} y={MAGNET_TIEF + 10} width={PZ} height={PROBE_H - MAGNET_TIEF - 10} />
              <g className="ms-probeding" style={{ transform: `translate(${mitte(i)}px, ${PROBE_TISCH - 2 - (hoch ? HEBEN : 0)}px) scale(1.55)` }}><Ding name={name} /></g>
              {z.map((t, k) => <text key={k} className="ms-dingname klein" x={mitte(i)} y={PROBE_TISCH + 17 + k * 14}>{t}</text>)}
              {ergebnis !== undefined && <text className={"ms-ergebnis " + (ergebnis ? "ja" : "nein")} x={mitte(i)} y={PROBE_H - 10}>{ergebnis ? "✓ angezogen" : "✗ nicht"}</text>}
            </g>
          );
        })}
      </svg>
      <p className="ms-anzeige" aria-live="polite">{status}</p>
    </>
  );
}

// ---------------------------------------------------------------------------
// Wirkt der Magnet hindurch?

const PLATTE: Record<string, { d: number; fill: string; fillOpacity?: number }> = {
  papier: { d: 4, fill: "#ffffff" }, alufolie: { d: 3, fill: "#d3d8de" }, pappe: { d: 8, fill: "#c9a26b" }, stoff: { d: 8, fill: "#e8a0b4" },
  glas: { d: 12, fill: "#bfe3f2", fillOpacity: 0.8 }, kunststoff: { d: 13, fill: "#f2a65a" }, gummi: { d: 13, fill: "#59606b" }, holz: { d: 17, fill: "#c68a4e" },
  styropor: { d: 20, fill: "#f5f6f7" }, eisen: { d: 22, fill: "#8e97a3" }, stahl: { d: 22, fill: "#8e97a3" }, hand: { d: 30, fill: "#f1c6a3" }, wasser: { d: 34, fill: "#8cc6ea", fillOpacity: 0.85 },
};

/** Höhe des Gegenstands über der Auflage (Einheiten der Zeichnung Ding), damit er unter der Platte anliegt */
const DING_HOEHE: Record<string, number> = {
  "Büroklammer": 29, "Eisennagel": 11, "Stahlschraube": 14, "Schere aus Stahl": 33, "Dose aus Weißblech": 36, "Reißzwecke": 25, "Stecknadel": 10,
  "Holzstab": 10, "Radiergummi": 21, "Glasmurmel": 30, "Plastiklineal": 8, "Blatt Papier": 37, "Wollfaden": 24, "Korken": 29, "Bleistift": 10,
};

function DurchBild({ szene }: { szene: Durch }) {
  const p = PLATTE[szene.platte] ?? PLATTE.papier!;
  const name = MAGNET_PLATTEN[szene.platte] ?? szene.platte;
  const top = 112, unten = top + p.d, tischY = 244;
  // Der Gegenstand klebt unter der Platte (oben an der Unterseite), sonst liegt er auf dem Tisch; der Magnet sitzt auf der Platte
  const dingY = szene.haengt ? unten + (DING_HOEHE[szene.ding] ?? 30) - 1 : tischY - 2;
  // feste Platten ruhen auf zwei Klötzen, Hand und Wasserschale nicht
  const klotz = szene.platte !== "hand" && szene.platte !== "wasser";
  return (
    <svg className="ms-szene durch" viewBox="0 0 300 262" role="img" aria-label={`Aufbau: Oben ein Magnet, darunter ${name}, darunter ${szene.ding}${szene.haengt ? ". Der Gegenstand klebt unter der Platte am Magneten." : "."}`}>
      <rect className="ms-tisch" x={0} y={tischY} width={300} height={262 - tischY} />
      <line className="ms-boden" x1={0} y1={tischY} x2={300} y2={tischY} />
      {klotz && [50, 226].map((x) => <rect key={x} x={x} y={unten} width={24} height={tischY - unten} fill="color-mix(in srgb, #b4651f 30%, var(--surface))" stroke="var(--ink)" strokeWidth={2} />)}
      <g transform={`translate(150 ${top})`}><HufMagnet /></g>
      {szene.platte === "wasser" ? (
        <g>
          <rect x={50} y={top} width={200} height={p.d} rx={3} fill={p.fill} fillOpacity={p.fillOpacity} stroke="none" />
          <path d={`M48,${top - 6} V${unten + 2} H252 V${top - 6}`} fill="none" stroke="var(--ink)" strokeWidth={2.5} strokeLinejoin="round" />
        </g>
      ) : szene.platte === "hand" ? (
        <g stroke="var(--ink)" strokeWidth={2} strokeLinejoin="round">
          <rect x={60} y={top} width={180} height={p.d} rx={14} fill={p.fill} />
          {[100, 130, 160, 190].map((x) => <line key={x} x1={x} y1={top + 4} x2={x} y2={top + 16} strokeWidth={1.4} />)}
        </g>
      ) : (
        <rect x={50} y={top} width={200} height={p.d} rx={szene.platte === "papier" || szene.platte === "alufolie" ? 1 : 3} fill={p.fill} fillOpacity={p.fillOpacity} stroke="var(--ink)" strokeWidth={2} />
      )}
      <text className="ms-dingname" x={150} y={22}>{name}</text>
      <g transform={`translate(150 ${dingY})`}><Ding name={szene.ding} /></g>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Kompass von oben, beschriftet

function AufbauBild({ szene }: { szene: Aufbau }) {
  const cx = 235, cy = 130;
  const zeigen = new Set<string>(szene.teile ?? KOMPASS_BAUTEILE);
  const glas: [number, number] = polar(cx, cy, 58, 55);
  // Beschriftung: Name, Textposition (x, y), Zielpunkt im Bild
  const marken: { name: (typeof KOMPASS_BAUTEILE)[number]; x: number; y: number; ziel: [number, number]; links: boolean }[] = [
    { name: "Ablesemarke", x: 118, y: 46, ziel: [cx, cy - 78], links: true },
    { name: "Magnetnadel", x: 118, y: 100, ziel: polar(cx, cy, 30, 340), links: true },
    { name: "Windrose", x: 118, y: 152, ziel: [cx - 52, cy + 22], links: true },
    { name: "Gehäuse", x: 118, y: 216, ziel: polar(cx, cy, 75, 225), links: true },
    { name: "Glasdeckel", x: 346, y: 46, ziel: glas, links: false },
    { name: "Lagerung (Spitze)", x: 346, y: 130, ziel: [cx, cy], links: false },
  ];
  return (
    <svg className="ms-szene aufbau" viewBox="0 0 480 262" role="img" aria-label={`Kompass von oben. Beschriftet: ${[...zeigen].join(", ")}.`}>
      <circle className="ms-gehaeuse" cx={cx} cy={cy} r={82} />
      <circle className="ms-scheibe" cx={cx} cy={cy} r={68} />
      {Array.from({ length: 4 }, (_, k) => {
        const [x, y] = polar(cx, cy, 54, k * 90);
        return <text key={k} className={"ms-himmel klein" + (k === 0 ? " nord" : "")} x={x} y={y + 5}>{["N", "O", "S", "W"][k]}</text>;
      })}
      <g transform={`translate(${cx} ${cy}) rotate(340)`}>
        <polygon className="ms-nadel-n" points="0,-46 -7,0 7,0" />
        <polygon className="ms-nadel-s" points="0,46 -7,0 7,0" />
      </g>
      <path d={`M ${glas[0] - 18} ${glas[1] + 14} A 58 58 0 0 1 ${glas[0] + 14} ${glas[1] - 16}`} className="ms-glanz" />
      <polygon className="ms-marke-dreieck" points={`${cx},${cy - 66} ${cx - 8},${cy - 90} ${cx + 8},${cy - 90}`} />
      <circle className="ms-mitte" cx={cx} cy={cy} r={5} />
      {marken.filter((m) => zeigen.has(m.name)).map((m) => (
        <g key={m.name}>
          <line className="ms-linie" x1={m.links ? m.x + 4 : m.x - 6} y1={m.y - 5} x2={m.ziel[0]} y2={m.ziel[1]} />
          <circle className="ms-punkt" cx={m.ziel[0]} cy={m.ziel[1]} r={4} />
          <text className="ms-beschr" x={m.x} y={m.y} style={{ textAnchor: m.links ? "end" : "start" }}>{m.name}</text>
        </g>
      ))}
    </svg>
  );
}
