// Punkte und Griffe in der Ebene: gemeinsamer Unterbau für Bretter, auf denen man Punkte setzt, Ecken zieht oder Figuren aufzieht. Er kümmert sich um
// Zeiger, Einrasten auf den nächsten erlaubten Punkt, Lupe über dem Finger, Pfeiltasten und Vorlesen; gezeichnet wird in children.
// Alles geht auch mit zweimal Antippen: Griff antippen (gewählt), dann das Ziel. Rechnen dazu: content/knobel/ebene.ts.
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { abstand, einrasten, gleicherPunkt, schrittZu, zeichenflaeche, type Ausschnitt, type Erlaubt, type Punkt } from "../../content/knobel";
import { masse } from "./typen";
import { useZiel } from "./useZiel";

export interface Griff { id: string; bei: Punkt; /** wohin er darf; fehlt = erlaubt der Ebene */ erlaubt?: Erlaubt; /** zum Vorlesen: „Ecke A“ */ name?: string }
/** Was gerade geschieht, für die Zeichnung: px = Bildpunkte je Kästchen, hin = Kästchen → Zeichnung (y nach unten) */
export interface EbenenLage { px: number; hin: (p: Punkt) => Punkt; ring: Punkt | null; gewaehlt: string | null; zieht: string | null }

/** So nah am Finger (in px) wird ein Griff gefasst; weiter weg zählt das Tippen dem nächsten erlaubten Punkt */
const FANG = 24;
/** ab dieser Strecke ist es Ziehen, vorher Tippen */
const ZIEHEN = 7;

export function Ebene({ flaeche, erlaubt, griffe = [], spielt, name, fuss = 0, klasse = "", zeigeGriffe = true, sag, onTipp, onGriff, onAufziehen, children }: {
  flaeche: Ausschnitt;
  /** wo Punkte liegen dürfen (Tippen, Aufziehen, Griffe) */
  erlaubt: Erlaubt;
  griffe?: readonly Griff[];
  spielt: boolean;
  /** Beschreibung zum Vorlesen, mit dem eigenen Versuch */
  name: string;
  /** Platz in px unter der Ebene für eigene Bedienteile */
  fuss?: number;
  klasse?: string;
  /** Griffe selbst zeichnen: false */
  zeigeGriffe?: boolean;
  /** Ort der Pfeiltasten zum Vorlesen; fehlt = „3 | 2“ */
  sag?: (p: Punkt) => string;
  /** freier erlaubter Punkt angetippt */
  onTipp?: (p: Punkt) => void;
  /** Griff an einen anderen Punkt; mit = gehört zum selben Zug (ein Schritt für „Zurück“) */
  onGriff?: (id: string, nach: Punkt, mit: boolean) => void;
  /** von einem freien Punkt aus gezogen: fertig = losgelassen. Ohne onAufziehen zählt es als Tippen auf den letzten Punkt. */
  onAufziehen?: (von: Punkt, nach: Punkt, fertig: boolean) => void;
  children: ReactNode | ((lage: EbenenLage) => ReactNode);
}) {
  const svg = useRef<SVGSVGElement>(null), kasten = useRef<HTMLDivElement>(null), ziel = useZiel(svg);
  const zf = zeichenflaeche(flaeche);
  const [px, setPx] = useState(50);
  useLayoutEffect(() => {
    const el = svg.current;
    if (!el) return;
    const miss = () => { if (el.clientWidth) setPx(el.clientWidth / zf.breite); };
    miss();
    const beobachter = new ResizeObserver(miss);
    beobachter.observe(el);
    return () => beobachter.disconnect();
  }, [zf.breite]);

  const [ring, setRing] = useState<Punkt | null>(null);
  const [gewaehlt, setGewaehlt] = useState<string | null>(null);
  const [zieht, setZieht] = useState<string | null>(null);
  const [tasten, setTasten] = useState(false);
  /** Lupe: Stelle des Fingers im Kasten (px) */
  const [lupe, setLupe] = useState<{ x: number; y: number } | null>(null);
  const zug = useRef<{ x: number; y: number; griff: Griff | null; von: Punkt | null; letzter: Punkt | null; daneben: Punkt | null; bewegt: boolean; gemeldet: boolean } | null>(null);
  const lupenUhr = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(lupenUhr.current), []);
  const gibtEs = gewaehlt !== null && griffe.some((g) => g.id === gewaehlt);
  useEffect(() => { if (!spielt || (gewaehlt !== null && !gibtEs)) { setGewaehlt(null); } if (!spielt) { setRing(null); setZieht(null); setLupe(null); zug.current = null; } }, [spielt, gibtEs, gewaehlt]);

  const stelle = (e: PointerEvent): Punkt | null => { const p = ziel(e); return p && zf.her([p.x, p.y]); };
  const ortIn = (e: PointerEvent) => { const r = kasten.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const nah = (p: Punkt): Griff | null => {
    let beste: Griff | null = null, weit = FANG / px;
    for (const g of griffe) { const d = abstand(g.bei, p); if (d <= weit) { weit = d; beste = g; } }
    return beste;
  };
  const fest = (p: Punkt, g: Griff | null): Punkt | null => einrasten(flaeche, g?.erlaubt ?? erlaubt, p);
  const versetze = (g: string, nach: Punkt, mit: boolean) => { const alt = griffe.find((x) => x.id === g); if (alt && !gleicherPunkt(alt.bei, nach)) onGriff?.(g, nach, mit); };

  const runter = (e: PointerEvent<SVGSVGElement>) => {
    if (!spielt || e.button !== 0) return;
    const p = stelle(e);
    if (!p) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const griff = nah(p), aktiv = gibtEs ? griffe.find((g) => g.id === gewaehlt)! : null, von = griff ? griff.bei : fest(p, aktiv);
    // der gewählte Griff fängt auch den Nachbarpunkt: ein Tipp dorthin versetzt ihn um einen Schritt
    const daneben = griff && griff === aktiv ? fest(p, griff) : null;
    zug.current = { x: e.clientX, y: e.clientY, griff, von, letzter: von, daneben, bewegt: false, gemeldet: false };
    setTasten(false);
    setRing(von);
    if (griff) setZieht(griff.id);
    if (e.pointerType === "touch") { const da = ortIn(e); lupenUhr.current = window.setTimeout(() => setLupe(da), 170); }
  };
  const bewegt = (e: PointerEvent<SVGSVGElement>) => {
    const z = zug.current;
    if (!z) { if (spielt && e.pointerType === "mouse" && !tasten) { const p = stelle(e), g = p && nah(p); setRing(p && (g ? g.bei : fest(p, null))); } return; }
    if (!z.bewegt && Math.hypot(e.clientX - z.x, e.clientY - z.y) < ZIEHEN) return;
    z.bewegt = true;
    const p = stelle(e), aktiv = z.griff ?? (gibtEs ? griffe.find((g) => g.id === gewaehlt)! : null), nach = p && fest(p, aktiv);
    if (e.pointerType === "touch") { window.clearTimeout(lupenUhr.current); setLupe(ortIn(e)); }
    if (!nach || gleicherPunkt(nach, z.letzter)) return;
    z.letzter = nach;
    setRing(nach);
    if (z.griff) { versetze(z.griff.id, nach, z.gemeldet); z.gemeldet = true; }
    else if (!gibtEs && z.von) onAufziehen?.(z.von, nach, false);
  };
  const ende = (e: PointerEvent<SVGSVGElement>, gilt: boolean) => {
    const z = zug.current;
    zug.current = null;
    window.clearTimeout(lupenUhr.current);
    setLupe(null);
    setZieht(null);
    if (e.pointerType !== "mouse") setRing(null);
    if (!z || !gilt) return;
    if (z.griff && z.daneben && !z.bewegt) versetze(z.griff.id, z.daneben, false);
    if (z.griff) { setGewaehlt(z.bewegt || gewaehlt === z.griff.id ? null : z.griff.id); return; }
    if (!z.letzter) return;
    if (gibtEs) { versetze(gewaehlt!, z.letzter, false); setGewaehlt(null); return; }
    if (z.bewegt && onAufziehen && z.von) { onAufziehen(z.von, z.letzter, true); return; }
    onTipp?.(z.letzter);
  };
  const taste = (e: KeyboardEvent) => {
    const richtung = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, Punkt>)[e.key];
    const aktiv = gibtEs ? griffe.find((g) => g.id === gewaehlt)! : null, wo: Erlaubt = aktiv?.erlaubt ?? erlaubt;
    if (richtung) {
      e.preventDefault();
      setTasten(true);
      const hier = tasten && ring ? ring : aktiv?.bei ?? griffe[0]?.bei ?? einrasten(flaeche, wo, [(flaeche.xMin + flaeche.xMax) / 2, (flaeche.yMin + flaeche.yMax) / 2]);
      if (!hier) return;
      // ohne gewählten Griff springt der Ring auch auf die Griffe
      let neu = schrittZu(flaeche, wo, hier, richtung);
      if (!aktiv && griffe.length) { const auch = schrittZu(flaeche, griffe.map((g) => g.bei), hier, richtung); if (!gleicherPunkt(auch, hier) && (gleicherPunkt(neu, hier) || abstand(auch, hier) < abstand(neu, hier))) neu = auch; }
      setRing(tasten && ring ? neu : hier);
    } else if ((e.key === " " || e.key === "Enter") && tasten && ring) {
      e.preventDefault();
      e.stopPropagation();
      const griff = griffe.find((g) => gleicherPunkt(g.bei, ring));
      if (gibtEs) { if (gewaehlt !== griff?.id) versetze(gewaehlt!, ring, false); setGewaehlt(null); }
      else if (griff) setGewaehlt(griff.id);
      else onTipp?.(ring);
    } else if (e.key === "Escape" && gibtEs) { e.preventDefault(); e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); setGewaehlt(null); }
  };

  const lage: EbenenLage = { px, hin: zf.hin, ring, gewaehlt: gibtEs ? gewaehlt : null, zieht };
  const amRing = ring && zf.hin(ring), benannt = griffe.find((g) => gleicherPunkt(g.bei, ring)), LUPE = 116, ausschnitt = LUPE / (1.7 * px);
  // Lupe über dem Finger; ganz oben ist dort kein Platz, dann daneben
  const kastenBreite = zf.breite * px, lupenOrt = lupe && (lupe.y > LUPE + 10 ? { left: Math.max(0, Math.min(kastenBreite - LUPE, lupe.x - LUPE / 2)), top: lupe.y - LUPE - 34 } : { left: lupe.x > kastenBreite / 2 ? lupe.x - LUPE - 44 : lupe.x + 44, top: Math.max(-6, lupe.y - LUPE / 2) });
  // für die Lupe ein zweites Mal gezeichnet (mit <use> gehen in Chrome die Farben aus den CSS-Regeln verloren)
  const zeichnung = (
    <>
      {typeof children === "function" ? children(lage) : children}
      {zeigeGriffe && griffe.map((g) => { const [x, y] = zf.hin(g.bei), an = lage.gewaehlt === g.id || zieht === g.id; return <g key={g.id}><circle className={"knb-griff" + (an ? " gewaehlt" : "")} cx={x} cy={y} r={(an ? 11 : 8.5) / px} strokeWidth={2 / px} />{lage.gewaehlt === g.id && <circle className="knb-griffring" cx={x} cy={y} r={18 / px} strokeWidth={2} />}</g>; })}
      {spielt && amRing && !zieht && <circle className="knb-ring" cx={amRing[0]} cy={amRing[1]} r={13 / px} style={{ strokeWidth: 3 / px }} />}
    </>
  );
  return (
    <div className={`knb ${klasse}`} style={masse(zf.breite, zf.hoehe, fuss)}>
      <div ref={kasten} className="knb-ebene">
        <svg
          ref={svg} className="knb-svg" viewBox={zf.viewBox} role={spielt ? "application" : "img"} tabIndex={spielt ? 0 : undefined}
          aria-label={name + (spielt ? " Pfeiltasten bewegen den Ring, Leertaste wählt oder setzt." : "")}
          onPointerDown={runter} onPointerMove={bewegt} onPointerUp={(e) => ende(e, true)} onPointerCancel={(e) => ende(e, false)} onPointerLeave={() => { if (!zug.current && !tasten) setRing(null); }}
          onKeyDown={spielt ? taste : undefined} onBlur={() => { if (tasten) { setRing(null); setTasten(false); } }}
        >
          {zeichnung}
        </svg>
        {lupenOrt && amRing && <div className="knb-lupe" style={lupenOrt} aria-hidden="true"><svg viewBox={`${amRing[0] - ausschnitt / 2} ${amRing[1] - ausschnitt / 2} ${ausschnitt} ${ausschnitt}`}>{zeichnung}</svg></div>}
      </div>
      <span className="visually-hidden" aria-live="polite">{tasten && ring ? `${sag ? sag(ring) : ring.map((x) => String(x).replace("-", "−").replace(".", ",")).join(" | ")}${benannt ? `, ${benannt.name ?? "Griff"}` : ""}${gibtEs ? `, ${griffe.find((g) => g.id === gewaehlt)?.name ?? "Griff"} gewählt` : ""}` : ""}</span>
    </div>
  );
}

/** Gitter für die Ebene: Linien (Standard) oder Punkte an den Kreuzungen */
export function Gitter({ flaeche: f, schritt = 1, punkte = false }: { flaeche: Ausschnitt; schritt?: number; punkte?: boolean }) {
  const xs: number[] = [], ys: number[] = [];
  for (let x = Math.ceil(f.xMin / schritt); x * schritt <= f.xMax + 1e-9; x++) xs.push(x * schritt);
  for (let y = Math.ceil(f.yMin / schritt); y * schritt <= f.yMax + 1e-9; y++) ys.push(y * schritt);
  return (
    <g className="knb-gitter" aria-hidden="true">
      {punkte ? ys.flatMap((y) => xs.map((x) => <circle key={`${x}|${y}`} cx={x} cy={-y} r={0.06} />)) : <>{xs.map((x) => <line key={`x${x}`} x1={x} x2={x} y1={-f.yMin} y2={-f.yMax} />)}{ys.map((y) => <line key={`y${y}`} x1={f.xMin} x2={f.xMax} y1={-y} y2={-y} />)}</>}
    </g>
  );
}
/** Streckenzug bzw. Vieleck in Kästchen als points für polyline und polygon */
export const alsPunkte = (liste: readonly Punkt[]): string => liste.map(([x, y]) => `${x},${-y}`).join(" ");
