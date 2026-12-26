// Punkte setzen: tippen setzt den nächsten Gitterpunkt, noch einmal tippen nimmt ihn weg. Beim Halten zeigt ein Ring, wo er landet.
// Gesetzte Punkte lassen sich ziehen. Orte, Schatz, Wege und gesuchte Vierecke: PunkteTeile.tsx.
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { rundherum, setzePunkt, streiche, verschiebePunkt, vierecke, type PunkteBrett, type Viereck, type Zelle } from "../../content/knobel";
import { Formen, Ort, Schatz, Wege, Wegzeilen } from "./PunkteTeile";
import { masse, type BrettProps } from "./typen";
import { useZiel } from "./useZiel";

const punkte = (liste: readonly Zelle[], hoch: number) => liste.map(([x, y]) => `${x},${hoch - y}`).join(" ");

export function PunkteAnsicht({ brett, stand, onStand, imSpiel, stellen }: BrettProps<PunkteBrett>) {
  const svg = useRef<SVGSVGElement>(null);
  const ziel = useZiel(svg);
  const spielt = !!onStand;
  const fest = brett.fest?.map((p) => p.bei) ?? [];
  const { xMax, yMax } = brett;
  /** Ring: beim Halten bzw. mit den Pfeiltasten */
  const [ring, setRing] = useState<Zelle | null>(null);
  const [tasten, setTasten] = useState(false);
  const haelt = useRef(false);
  /** gesetzter Punkt, der gerade gezogen wird */
  const zieht = useRef<{ bei: Zelle; bewegt: boolean } | null>(null);
  /** mehr Punkte als erlaubt: kurzer Hinweis unter dem Brett */
  const [voll, setVoll] = useState(false);
  useEffect(() => { setVoll(false); }, [stand]);
  const setze = (p: Zelle) => {
    const neu = setzePunkt(brett, stand, p);
    if (neu === stand && stand.punkte.length >= (brett.hoechstens ?? 40) && !fest.some((q) => String(q) === String(p))) setVoll(true);
    else onStand?.(neu);
  };

  const gitterpunkt = (e: PointerEvent): Zelle | null => {
    const p = ziel(e);
    if (!p) return null;
    const x = Math.round(p.x), y = Math.round(yMax - p.y);
    return x < 0 || y < 0 || x > xMax || y > yMax ? null : [x, y];
  };
  const taste = (e: KeyboardEvent) => {
    const schritt = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, Zelle>)[e.key];
    const hier = ring ?? [0, 0];
    if (schritt) {
      e.preventDefault();
      setTasten(true);
      setRing(ring ? [Math.max(0, Math.min(xMax, hier[0] + schritt[0])), Math.max(0, Math.min(yMax, hier[1] + schritt[1]))] : hier);
    } else if ((e.key === " " || e.key === "Enter") && ring) {
      e.preventDefault();
      e.stopPropagation();
      setze(ring);
    }
  };

  const figuren = brett.figur === "einzeln" ? stand.punkte.map((p) => rundherum([...fest, p])) : brett.figur === "zusammen" ? [rundherum([...fest, ...stand.punkte])] : brett.figur === "folge" ? [[...fest, ...stand.punkte]] : [];
  const frei = brett.wege ? 0.56 : 0.45, links = brett.achsen ? 0.75 : frei, unten = links; // Karte: die runden Ortsbilder brauchen am Rand Luft
  const breite = xMax + links + frei + (brett.achsen ? 0.15 : 0), hoehe = yMax + unten + frei + (brett.achsen ? 0.15 : 0);
  const pfeile = brett.achsen === true;

  // Vierecke: sofort gezeigte und das angetippte
  const [form, setForm] = useState<Viereck | null>(null);
  const { zeigt, sucht } = brett.vierecke ?? {};
  const gefunden = useMemo(() => (zeigt || sucht ? vierecke([...(brett.fest ?? []).map((p) => p.bei), ...stand.punkte], [...(zeigt ?? []), ...(sucht ?? [])]) : []), [brett, stand]); // eslint-disable-line react-hooks/exhaustive-deps
  const eines = form && gefunden.find((v) => v.name === form);
  // eine neu gefundene Form gleich einzeichnen: so sieht man, wo sie steckt
  const da = (sucht ?? []).filter((name) => gefunden.some((v) => v.name === name)), vorher = useRef(da);
  useEffect(() => {
    const neu = da.filter((name) => !vorher.current.includes(name)).at(-1);
    vorher.current = da;
    if (neu) setForm(neu);
  }, [da.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const gezeichnet = [...gefunden.filter((v) => zeigt?.includes(v.name)), ...(eines ? [eines] : [])];
  const gestrichen = stand.gestrichen ?? [], schatz = stand.punkte[0];
  const grenze = brett.hoechstens !== undefined && brett.hoechstens > 1;
  const fuss = (brett.wege ? Math.ceil(fest.length / 2) * 52 + 6 : 0) + (sucht ? (sucht.length > 3 ? 2 : 1) * 54 + 6 : 0) + (grenze && (spielt || imSpiel) ? 34 : 0);
  const gesetzt = (x: number, y: number) => stand.punkte.some((p) => p[0] === x && p[1] === y);
  return (
    <div className="knb knb-punkte" style={masse(breite, hoehe, fuss)}>
      <svg
        ref={svg} className="knb-svg" viewBox={`${-links} ${-frei - (brett.achsen ? 0.15 : 0)} ${breite} ${hoehe}`} tabIndex={spielt ? 0 : undefined} role={spielt ? "application" : "img"}
        aria-label={`Gitter von 0 bis ${xMax} und 0 bis ${yMax}. ${brett.fest?.map((p) => `Gegeben: ${p.name ?? "Punkt"} (${p.bei.join(" | ")}).`).join(" ") ?? ""} ${stand.punkte.length ? `Gesetzt: ${stand.punkte.map((p) => `(${p.join(" | ")})`).join(", ")}.` : "Noch kein Punkt gesetzt."}${spielt ? " Pfeiltasten bewegen den Ring, Leertaste setzt oder löscht." : ""}`}
        onKeyDown={spielt ? taste : undefined} onBlur={() => { if (tasten) { setRing(null); setTasten(false); } }}
        onPointerDown={(e) => { if (!spielt || e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); haelt.current = true; setTasten(false); const p = gitterpunkt(e); zieht.current = p && gesetzt(...p) ? { bei: p, bewegt: false } : null; setRing(p); }}
        onPointerMove={(e) => {
          const z = zieht.current;
          if (z && onStand) {
            const p = gitterpunkt(e);
            if (!p || String(p) === String(z.bei)) return;
            const neu = verschiebePunkt(brett, stand, z.bei, p);
            if (neu !== stand) { onStand(neu, z.bewegt); zieht.current = { bei: p, bewegt: true }; setRing(p); }
            return;
          }
          if (spielt && (haelt.current || e.pointerType === "mouse")) { const p = gitterpunkt(e); if (String(p) !== String(ring)) setRing(p); }
        }}
        onPointerUp={(e) => {
          if (!haelt.current) return;
          haelt.current = false;
          const p = gitterpunkt(e), gezogen = zieht.current?.bewegt;
          zieht.current = null;
          if (p && !gezogen) setze(p);
          if (e.pointerType !== "mouse") setRing(null);
        }}
        onPointerLeave={() => { if (!haelt.current && !tasten) setRing(null); }}
        onPointerCancel={() => { haelt.current = false; zieht.current = null; setRing(null); }}
      >
        <g className={"knb-gitter" + (brett.gitter === "punkte" ? " punkte" : "")} aria-hidden="true">
          {Array.from({ length: xMax + 1 }, (_, x) => <line key={`x${x}`} x1={x} y1={0} x2={x} y2={yMax} />)}
          {Array.from({ length: yMax + 1 }, (_, y) => <line key={`y${y}`} x1={0} y1={y} x2={xMax} y2={y} />)}
          {brett.gitter === "punkte" && Array.from({ length: (xMax + 1) * (yMax + 1) }, (_, i) => <circle key={i} cx={i % (xMax + 1)} cy={Math.floor(i / (xMax + 1))} r={0.065} />)}
        </g>
        {brett.achsen && (
          <g className="knb-achsen" aria-hidden="true">
            {pfeile && <><line x1={0} y1={yMax} x2={xMax + 0.4} y2={yMax} /><line x1={0} y1={yMax} x2={0} y2={-0.4} />
            <path d={`M${xMax + 0.55} ${yMax}l-.22 -.11v.22z`} /><path d="M0 -.55l-.11 .22h.22z" /></>}
            {Array.from({ length: xMax }, (_, i) => <text key={`x${i}`} x={i + 1} y={yMax + 0.42}>{i + 1}</text>)}
            {Array.from({ length: yMax }, (_, i) => <text key={`y${i}`} x={-0.36} y={yMax - i - 1}>{i + 1}</text>)}
            {pfeile ? <text x={-0.3} y={yMax + 0.36}>0</text> : <><text x={0} y={yMax + 0.42}>0</text><text x={-0.36} y={yMax}>0</text></>}
          </g>
        )}
        {brett.linien?.map((zug, i) => <polyline key={`l${i}`} className="knb-strecke" points={punkte(zug, yMax)} />)}
        {figuren.map((f, i) => f.length > 1 && <polygon key={`f${i}`} className={`knb-vieleck v${(i % 3) + 1}`} points={punkte(f, yMax)} />)}
        {brett.wege && schatz && <Wege brett={brett} schatz={schatz} hoch={yMax} gestrichen={gestrichen} />}
        {gezeichnet.map((v) => <polygon key={`${v.name}${v.ecken}`} className={"knb-fund" + (v === eines ? " gut" : "")} points={punkte(v.ecken, yMax)} />)}
        {stellen && !gezeichnet.length && <polygon className="knb-fund" points={punkte(stellen as Zelle[], yMax)} />}
        {ring && !brett.fest?.some((p) => String(p.bei) === String(ring)) && <circle className="knb-ring" cx={ring[0]} cy={yMax - ring[1]} r={0.27} />}
        {stand.punkte.map(([x, y], i) => brett.marke === "schatz" ? <g key={i} transform={`translate(${x} ${yMax - y})`}><Schatz /></g> : <circle key={`${x}-${y}`} className={`knb-punkt v${brett.figur === "einzeln" ? (i % 3) + 1 : 1}`} cx={x} cy={yMax - y} r={0.17} />)}
        {brett.fest?.map((p, i) => (
          p.bild ? <g key={`p${i}`} transform={`translate(${p.bei[0]} ${yMax - p.bei[1]})`} opacity={gestrichen.includes(i) ? 0.35 : 1}><Ort bild={p.bild} /></g> : <g key={`p${i}`} className="knb-festpunkt">
            {p.name && <text x={p.bei[0] + (p.bei[0] > xMax - 0.5 ? -0.34 : 0.34)} y={yMax - p.bei[1] - 0.32}>{p.name}</text>}
            <circle cx={p.bei[0]} cy={yMax - p.bei[1]} r={0.15} />
          </g>
        ))}
      </svg>
      {brett.wege && <Wegzeilen brett={brett} schatz={schatz} gestrichen={gestrichen} onStreiche={onStand && ((i) => onStand(streiche(stand, i)))} />}
      {sucht && <Formen sucht={sucht} gefunden={new Set(gefunden.map((v) => v.name))} gewaehlt={eines ? form : null} onWahl={setForm} />}
      {grenze && (spielt || imSpiel) && <p className="knb-hinweis" role="status">{voll ? "Alle Punkte liegen schon. Zieh einen oder tippe ihn weg." : ""}</p>}
      <span className="visually-hidden" aria-live="polite">{tasten && ring ? `${ring[0]} | ${ring[1]}${gesetzt(ring[0], ring[1]) ? ", gesetzt" : ""}` : ""}</span>
    </div>
  );
}
