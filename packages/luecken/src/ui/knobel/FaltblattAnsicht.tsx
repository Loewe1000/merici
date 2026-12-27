// Gefaltetes Blatt: links (am Handy oben) schneidet man Kästchen aus, daneben liegt das ganze Blatt. Es klappt erst nach „Prüfen“ auf und bleibt
// dann liegen, grau, sobald man weiterschneidet: so lassen sich Schnitt und Ergebnis vergleichen.
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { bleibtHeil, imBlatt, kaestchenOrt, klappeAuf, schneide, type FaltBrett, type FaltStand } from "../../content/knobel/art-faltblatt";
import type { Zelle } from "../../content/knobel";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import "./faltblatt.css";

const Stern = ({ x, y, g = 1 }: { x: number; y: number; g?: number }) => <path className="stern" d={Array.from({ length: 10 }, (_, k) => { const r = (k % 2 ? 0.11 : 0.26) * g, w = (k * Math.PI) / 5; return `${k ? "L" : "M"}${(x + r * Math.sin(w)).toFixed(3)} ${(y - r * Math.cos(w)).toFixed(3)}`; }).join("") + "Z"} />;

/** Umriss des gefalteten Blatts */
const umriss = ({ spalten: s, zeilen: z, dreimal }: FaltBrett): string => (dreimal ? `M0 0V${z}H${s}Z` : `M0 0H${s}V${z}H0Z`);

/** Mitte der Gruppe: das Kästchen, das dem Schwerpunkt am nächsten liegt */
function mitte(zellen: readonly Zelle[]): Zelle {
  const sx = zellen.reduce((a, [x]) => a + x, 0) / zellen.length, sy = zellen.reduce((a, [, y]) => a + y, 0) / zellen.length;
  return zellen.reduce((a, b) => (Math.hypot(b[0] - sx, b[1] - sy) < Math.hypot(a[0] - sx, a[1] - sy) - 1e-9 ? b : a));
}

/** aufgeklapptes Blatt; t = 0 gefaltet … 1 offen */
function Offen({ brett, weg, t }: { brett: FaltBrett; weg: readonly number[]; t: number }) {
  const { spalten: s, zeilen: z } = brett, auf = klappeAuf(brett, weg), schritte = brett.dreimal ? 3 : 2, bis = 0.78;
  const p = Array.from({ length: schritte }, (_, i) => teil(t, 0.04 + (i * (bis - 0.04)) / schritte, 0.04 + ((i + 1) * (bis - 0.04)) / schritte));
  // Wo sich zwei Ausschnitte nur an einer Ecke berühren, hält das Papier dort nicht: Die Ecken sind abgeschnitten, damit man das Loch als eins sieht
  const papier = (x: number, y: number) => {
    const fehlt = (a: number, b: number) => auf.weg[b]?.[a] === true;
    return `M${[[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b], i) => {
      const ex = x + 0.5 + a * 0.504, ey = y + 0.5 + b * 0.504, ab = 0.2;
      if (!(fehlt(x + a, y) && fehlt(x, y + b) && !fehlt(x + a, y + b) && auf.weg[y + b]?.[x + a] === false)) return [`${ex} ${ey}`];
      const quer = `${ex - a * ab} ${ey}`, hoch = `${ex} ${ey - b * ab}`;
      return i % 2 ? [quer, hoch] : [hoch, quer];
    }).join("L")}Z`;
  };
  // Kästchen eines Bereichs mit Löchern
  const feld = (gilt: (x: number, y: number) => boolean) => { let d = ""; auf.weg.forEach((zeile, y) => zeile.forEach((raus, x) => { if (!raus && gilt(x, y)) d += papier(x, y); })); return d; };
  /** Klappe über einer Falte: −1 liegt noch auf dem Blatt, 1 liegt offen daneben */
  const klappe = (q: number, art: "quer" | "hoch" | "schraeg", inhalt: ReactNode) => {
    if (q <= 0) return null;
    const k = -Math.cos(Math.PI * q), matrix = art === "quer" ? `matrix(${k} 0 0 1 ${s * (1 - k)} 0)` : art === "hoch" ? `matrix(1 0 0 ${k} 0 ${z * (1 - k)})` : `matrix(${(1 + k) / 2} ${(1 - k) / 2} ${(1 - k) / 2} ${(1 + k) / 2} 0 0)`;
    return <g key={art} transform={matrix} className={q < 1 ? "klappt" : undefined}>{inhalt}</g>;
  };
  const viertel = (
    <>
      <path className="papier" d={brett.dreimal ? feld((x, y) => x < s && y < z && x <= y) : feld((x, y) => x < s && y < z)} clipPath={brett.dreimal && p[0] <= 0 ? "polygon(0 0, 0 100%, 100% 100%)" : undefined} />
      {brett.dreimal && klappe(p[0], "schraeg", <path className="papier" d={feld((x, y) => x < s && y < z && x > y)} />)}
    </>
  );
  const links = <>{viertel}{klappe(p[schritte - 2], "hoch", <path className="papier" d={feld((x, y) => x < s && y >= z)} />)}</>;
  const zahlen = brett.zaehlt === "loecher" ? auf.loecher : auf.teile, sicht = teil(t, bis + 0.02, 1), viele = zahlen.length > 9;
  return (
    <>
      {brett.zaehlt === "teile" && t >= 1 && auf.teile.length > 1 ? auf.teile.map((g, i) => <path key={i} className={`papier teil t${i % 4}`} d={g.map(([x, y]) => papier(x, y)).join("")} />) : <>{links}{klappe(p[schritte - 1], "quer", <path className="papier" d={feld((x) => x >= s)} />)}</>}
      {t > bis && <g className="falten" opacity={sicht}><path d={`M${s} 0V${2 * z}M0 ${z}H${2 * s}${brett.dreimal ? `M0 0L${2 * s} ${2 * z}M${2 * s} 0L0 ${2 * z}` : ""}`} /></g>}
      {sicht > 0 && (zahlen.length > 1 || brett.zaehlt === "loecher") && <g className={brett.zaehlt} opacity={sicht}>{zahlen.map((g, i) => { const [x, y] = mitte(g); return <text key={i} x={x + 0.5} y={y + 0.52} fontSize={viele ? 0.68 : 0.82}>{i + 1}</text>; })}</g>}
    </>
  );
}

/** Vor dem ersten Prüfen: so wurde gefaltet */
function Anleitung({ brett: { spalten: s, zeilen: z, dreimal } }: { brett: FaltBrett }) {
  return (
    <>
      <rect className="blass" x={0} y={0} width={2 * s} height={2 * z} />
      <path className="hier" d={dreimal ? `M0 0V${z}H${s}Z` : `M0 0H${s}V${z}H0Z`} />
      <g className="falten"><path d={`M${s} 0V${2 * z}M0 ${z}H${2 * s}${dreimal ? `M0 0L${s} ${z}` : ""}`} /></g>
      <g className="pfeile">
        <path d={`M${1.6 * s} ${0.62 * z}Q${1.05 * s} ${0.12 * z} ${0.62 * s} ${0.42 * z}`} /><path d={`M${0.62 * s + 0.62} ${0.42 * z - 0.62}L${0.62 * s} ${0.42 * z}l.86 .1`} />
        <path d={`M${0.5 * s} ${1.6 * z}Q${0.12 * s} ${1.1 * z} ${0.34 * s} ${0.72 * z}`} /><path d={`M${0.34 * s - 0.6} ${0.72 * z + 0.55}L${0.34 * s} ${0.72 * z}l.1 .86`} />
      </g>
    </>
  );
}

export default function FaltblattAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<FaltBrett>) {
  const { spalten: s, zeilen: z } = brett, spielt = !!onStand, t = useAblauf(), { geprueft, alt } = useLage(), [voll, setVoll] = useState(0), [hier, setHier] = useState<Zelle>([0, 0]), svg = useRef<SVGSVGElement>(null);
  const rest = brett.schnitte - stand.weg.length, zeigt = geprueft as FaltStand | null, zellen = Array.from({ length: s * z }, (_, k): Zelle => [k % s, Math.floor(k / s)]).filter(([x, y]) => imBlatt(brett, x, y));
  const start = zellen.some(([x, y]) => x === hier[0] && y === hier[1]) ? hier : zellen[0];
  const tippe = (x: number, y: number) => {
    if (!onStand || bleibtHeil(brett, x, y)) return;
    const neu = schneide(brett, stand, x, y);
    if (neu) { setVoll(0); onStand(neu); } else setVoll((n) => n + 1);
  };
  const taste = (e: KeyboardEvent, [x, y]: Zelle) => {
    const um = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, Zelle>)[e.key];
    if (um) { e.preventDefault(); const neu: Zelle = [x + um[0], y + um[1]]; if (imBlatt(brett, ...neu)) { setHier(neu); svg.current?.querySelector<SVGElement>(`[data-zelle="${neu.join("-")}"]`)?.focus(); } }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); tippe(x, y); }
  };
  const lage = zeigt ? klappeAuf(brett, zeigt.weg) : null, n = lage && (brett.zaehlt === "loecher" ? lage.loecher.length : lage.teile.length), laeuft = t !== null && t < 1;
  return (
    <div className="knb knb-faltblatt" style={{ "--s": s, "--z": z } as React.CSSProperties}>
      <figure className="gefaltet">
        <svg ref={svg} viewBox={`-.3 -.3 ${s + 0.75} ${z + 0.75}`} role="group" aria-label={`Gefaltetes Blatt, ${brett.dreimal ? "dreimal" : "zweimal"} gefaltet`}>
          <defs><clipPath id="knb-faltblatt-ecke"><path d={`M-.02 -.05V${z}H${s + 0.05}Z`} /></clipPath></defs>
          {/* Lagen schauen an den offenen Kanten hervor */}
          <path className="lage" d={umriss(brett)} transform="translate(-.13 -.13)" /><path className="lage" d={umriss(brett)} transform="translate(-.065 -.065)" />
          <path className="unter" d={umriss(brett)} />
          {zellen.map(([x, y]) => {
            const heil = bleibtHeil(brett, x, y), raus = stand.weg.includes(y * s + x), name = `Kästchen ${kaestchenOrt(brett, [x, y])}${heil ? ", mit Stern, bleibt drin" : raus ? ", ausgeschnitten" : ""}`;
            return (
              <g
                key={`${x}-${y}`} data-zelle={`${x}-${y}`} className={"kaestchen" + (raus ? " raus" : "") + (heil ? " heil" : "")}
                {...(spielt && !heil ? { role: "button", "aria-pressed": raus, tabIndex: start[0] === x && start[1] === y ? 0 : -1, onClick: () => { setHier([x, y]); tippe(x, y); }, onKeyDown: (e: KeyboardEvent) => taste(e, [x, y]) } : { role: "img" })} aria-label={name}
              >
                <rect className="griff" x={x} y={y} width={1} height={1} />
                <g clipPath={brett.dreimal && x === y ? "url(#knb-faltblatt-ecke)" : undefined}>
                  <rect className="blatt" x={x} y={y} width={1} height={1} />
                  {raus && <path className="schnitt" d={`M${x + 0.02} ${y + 0.02}h.96v.96h-.96Z`} />}
                </g>
                {heil && (brett.dreimal && x === y ? <Stern x={x + 0.29} y={y + 0.7} g={0.75} /> : <Stern x={x + 0.5} y={y + 0.5} />)}
              </g>
            );
          })}
          <path className="rand" d={brett.dreimal ? `M0 0V${z}` : `M${s} 0H0V${z}`} />
          <path className="falte" d={brett.dreimal ? `M0 ${z + 0.06}H${s + 0.06}L0 0` : `M0 ${z + 0.06}H${s + 0.06}V0`} />
        </svg>
        {(spielt || imSpiel || !!geprueft) && <figcaption key={voll} className={"rest" + (voll ? " voll" : "")} aria-live="polite">{rest === 0 ? (voll ? "Kein Schnitt mehr übrig" : "kein Schnitt mehr übrig") : `noch ${rest} ${rest === 1 ? "Schnitt" : "Schnitte"}`}</figcaption>}
      </figure>
      <figure className={"offen" + (zeigt && alt && !laeuft ? " alt" : "")}>
        <svg viewBox={`-.3 -.3 ${2 * s + 0.6} ${2 * z + 0.6}`} role="img" aria-label={laeuft || !lage ? "Das ganze Blatt mit den Falten" : `Aufgeklapptes Blatt mit ${lage.loecher.length} ${lage.loecher.length === 1 ? "Loch" : "Löchern"}, ${lage.teile.length} ${lage.teile.length === 1 ? "Teil" : "Teile"}`}>
          {laeuft ? <Offen brett={brett} weg={stand.weg} t={t} /> : zeigt ? <Offen brett={brett} weg={zeigt.weg} t={1} /> : <Anleitung brett={brett} />}
        </svg>
        <figcaption>{laeuft ? "klappt auf" : !zeigt ? "So ist es gefaltet" : `${alt ? "zuletzt" : "aufgeklappt"}: ${n} ${brett.zaehlt === "loecher" ? (n === 1 ? "Loch" : "Löcher") : n === 1 ? "Teil" : "Teile"}`}</figcaption>
      </figure>
    </div>
  );
}
