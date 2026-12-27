// Gleichung aus Hölzchen: Hölzchen antippen (es hebt sich, freie Stellen erscheinen), Stelle antippen, oder ziehen. Nur ein Hölzchen darf woanders
// liegen: Wer ein zweites nimmt, legt das erste zurück. Unten setzt das Brett nach „Prüfen“ Zahlen für x ein und wiegt beide Seiten.
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { bruchText, type Bruch } from "../../content/knobel";
import { gelegteZeichen, gleichungAus, seitenBei, strichZahl, zeichenVon, zugErlaubt, type Holzzeichen, type HolzgleichungBrett } from "../../content/knobel/art-holzgleichung";
import { Term } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import { type BrettProps } from "./typen";
import { useZiel } from "./useZiel";
import "./holzgleichung.css";

/** ein Strich: Zeichen, Nummer, Mitte, waagerecht? Länge 1 */
interface Strich { i: number; s: number; x: number; y: number; quer: boolean }
const ORTE: [x: number, y: number, quer: boolean][] = [[0.5, 0, true], [0.5, 1, true], [0.5, 2, true], [0, 0.5, false], [0, 1.5, false], [1, 0.5, false], [1, 1.5, false]];
const BREIT: Record<string, number> = { x: 1.05, "·": 0.5, "(": 0.42, ")": 0.42, "=": 1 };
const RAND = 0.34, ZEILE = 2.75;

/** Ort jedes Zeichens; zweizeilig bricht vor dem Gleichheitszeichen um */
function setze(zeichen: readonly Holzzeichen[], zweizeilig: boolean) {
  const zeilen: number[][] = [[]];
  zeichen.forEach((z, i) => { if (zweizeilig && z.text === "=") zeilen.push([]); zeilen[zeilen.length - 1].push(i); });
  const x: number[] = [], y: number[] = [], breiten = zeilen.map((zeile, r) => {
    let ab = 0;
    zeile.forEach((i, k) => {
      const z = zeichen[i], vor = zeile[k - 1] === undefined ? null : zeichen[zeile[k - 1]], luft = !vor ? 0 : z.art === "rechen" || vor.art === "rechen" || z.text === "=" || vor.text === "=" ? 0.42 : z.art === "ziffer" && vor.art === "ziffer" ? 0.4 : z.text === ")" || vor.text === "(" ? 0.24 : 0.22;
      x[i] = ab + luft; y[i] = r * ZEILE; ab = x[i] + (z.art === "druck" ? BREIT[z.text] ?? 0.6 : 1);
    });
    return ab;
  }), b = Math.max(...breiten);
  zeilen.forEach((zeile, r) => zeile.forEach((i) => { x[i] += (b - breiten[r]) / 2; }));
  return { x, y, b, h: (zeilen.length - 1) * ZEILE + 2 };
}

export default function HolzgleichungAnsicht({ brett, stand, onStand, stellen }: BrettProps<HolzgleichungBrett>) {
  const kasten = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null), ziel = useZiel(svg), spielt = !!onStand, [schmal, setSchmal] = useState(false);
  const [wahl, setGewaehlt] = useState<Strich | null>(null), [zug, setZug] = useState<{ von: Strich; ueber: Strich | null; x: number; y: number } | null>(null), [ring, setRing] = useState<Strich | null>(null);
  const start = useRef<{ strich: Strich | null; x: number; y: number; zieht: boolean } | null>(null);
  useLayoutEffect(() => {
    const el = kasten.current;
    if (!el) return;
    const miss = () => { if (el.clientWidth) setSchmal(el.clientWidth < 560); };
    miss();
    const beobachter = new ResizeObserver(miss);
    beobachter.observe(el);
    return () => beobachter.disconnect();
  }, []);
  useEffect(() => { if (!spielt) { setGewaehlt(null); setZug(null); setRing(null); } }, [spielt]);

  const anfang = zeichenVon(brett.gleichung), zeichen = gelegteZeichen(brett, stand.zug), lage = setze(anfang, schmal), [von, vonS, nach, nachS] = stand.zug;
  const strich = (i: number, s: number): Strich => { const [ox, oy, quer] = anfang[i].art === "rechen" ? ([0.5, 1, s === 0] as const) : ORTE[s]; return { i, s, x: lage.x[i] + ox, y: lage.y[i] + oy, quer }; };
  const liegend = zeichen.flatMap((z, i) => z.striche.map((s) => strich(i, s))), gleich = (p: Strich | null, q: Strich | null) => !!p && !!q && p.i === q.i && p.s === q.s, neu = (p: Strich) => p.i === nach && p.s === nachS;
  // nach „Rückgängig“ liegt das gewählte Hölzchen vielleicht nicht mehr dort
  const gewaehlt = wahl && liegend.some((q) => gleich(q, wahl)) ? wahl : null;
  /** Zug, wenn dieses Hölzchen auf jene Stelle kommt; null = geht nicht */
  const zugMit = (p: Strich, q: Strich): number[] | null => { const quelle = neu(p) ? [von, vonS] : [p.i, p.s], z = quelle[0] === q.i && quelle[1] === q.s ? [] : [...quelle, q.i, q.s]; return zugErlaubt(brett, z) ? z : null; };
  const hebt = zug?.von ?? gewaehlt, frei = hebt ? anfang.flatMap((z, i) => Array.from({ length: strichZahl(z) }, (_, s) => strich(i, s))).filter((q) => !gleich(q, hebt) && zugMit(hebt, q) !== null) : [];
  /** nächster Strich; Rechenzeichen: quer und hoch kreuzen sich, dort zählt die Richtung */
  const nahe = (liste: readonly Strich[], p: { x: number; y: number }, weit: number): Strich | null => {
    let beste: Strich | null = null, kurz = weit;
    for (const q of liste) { const laengs = Math.max(0, Math.abs(q.quer ? p.x - q.x : p.y - q.y) - 0.34), ab = Math.abs(q.quer ? p.y - q.y : p.x - q.x), d = Math.hypot(laengs, ab) + 0.04 * Math.hypot(p.x - q.x, p.y - q.y); if (d < kurz) { kurz = d; beste = q; } }
    return beste;
  };
  const lege = (p: Strich, q: Strich) => { const z = zugMit(p, q); if (z) onStand?.({ art: "holzgleichung", zug: z }); setGewaehlt(null); };
  const nimm = (p: Strich) => { if (stand.zug.length && !neu(p)) { onStand?.({ art: "holzgleichung", zug: [] }); } setGewaehlt(p); };
  const tippe = (p: { x: number; y: number }) => {
    if (gewaehlt) {
      const q = nahe(frei, p, 0.36), da = nahe(liegend, p, 0.36);
      if (q && (!da || nahe([q, da], p, 1) === q)) { lege(gewaehlt, q); return; }
      if (!da || gleich(da, gewaehlt)) { setGewaehlt(null); return; }
      nimm(da); return;
    }
    const da = nahe(liegend, p, 0.45);
    if (da) nimm(da);
  };
  const runter = (e: PointerEvent<SVGSVGElement>) => { const p = spielt && e.button === 0 ? ziel(e) : null; if (!p) return; e.currentTarget.setPointerCapture(e.pointerId); setRing(null); start.current = { strich: nahe(liegend, p, 0.45), x: e.clientX, y: e.clientY, zieht: false }; };
  const bewegt = (e: PointerEvent<SVGSVGElement>) => {
    const s = start.current, p = s && ziel(e);
    if (!s?.strich || !p || (!s.zieht && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 8)) return;
    s.zieht = true;
    setGewaehlt(null);
    // die freien Stellen für dieses Hölzchen; liegt schon ein anderes woanders, kommt das beim Ablegen zurück
    const orte = anfang.flatMap((z, i) => Array.from({ length: strichZahl(z) }, (_, q) => strich(i, q))).filter((q) => !gleich(q, s.strich) && zugMit(s.strich!, q) !== null);
    setZug({ von: s.strich, ueber: nahe(orte, p, 0.6), ...p });
  };
  const hoch = (e: PointerEvent<SVGSVGElement>) => { const s = start.current, p = ziel(e), z = zug; start.current = null; setZug(null); if (!s || !p) return; if (!s.zieht) { tippe(p); return; } if (z?.ueber) lege(z.von, z.ueber); };
  const taste = (e: KeyboardEvent) => {
    const um = ({ ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 } as Record<string, number>)[e.key], liste = gewaehlt ? frei : liegend;
    if (um) { e.preventDefault(); const k = liste.findIndex((q) => gleich(q, ring)); setRing(liste[(k + um + liste.length) % liste.length] ?? null); }
    else if ((e.key === "Enter" || e.key === " ") && ring) { e.preventDefault(); e.stopPropagation(); if (gewaehlt && !liegend.some((q) => gleich(q, ring))) lege(gewaehlt, ring); else nimm(ring); setRing(null); }
    else if (e.key === "Escape" && gewaehlt) { e.preventDefault(); e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); setGewaehlt(null); }
  };
  const holz = (p: Strich, klasse: string, dx = 0, dy = 0) => <g key={`${p.i}.${p.s}`} data-ort={`${p.i}.${p.s}`} className={`holz ${klasse}`} transform={`translate(${p.x + dx} ${p.y + dy})${p.quer ? "" : " rotate(90)"}`}><rect x={-0.42} y={-0.075} width={0.84} height={0.15} rx={0.06} /><path d="M-.32,-.02H.2M-.1,.03H.33" /></g>;
  const markiert = new Set((stellen ?? []).map(([i]) => i)), wort = (p: Strich) => `Hölzchen in ${zeichen[p.i].text === "?" ? "einem Zeichen, das man nicht lesen kann" : zeichen[p.i].text}, ${zeichen[p.i].art === "rechen" ? (p.quer ? "quer" : "hoch") : ["oben", "Mitte", "unten", "links oben", "links unten", "rechts oben", "rechts unten"][p.s]}`;
  const b = lage.b + 2 * RAND, h = lage.h + 2 * RAND;
  return (
    <div ref={kasten} className={"knb knb-holzgleichung" + (schmal ? " schmal" : "")} style={{ "--weit": b, "--hoch": h } as React.CSSProperties}>
      <svg
        ref={svg} className="knb-svg" viewBox={`${-RAND} ${-RAND} ${b} ${h}`} role={spielt ? "application" : "img"} tabIndex={spielt ? 0 : undefined}
        aria-label={`Gleichung aus Hölzchen: ${gleichungAus(zeichen) ?? "nicht lesbar"}.` + (spielt ? " Pfeiltasten wandern von Hölzchen zu Hölzchen, Leertaste nimmt eins und legt es ab." : "")}
        onPointerDown={runter} onPointerMove={bewegt} onPointerUp={hoch} onPointerCancel={() => { start.current = null; setZug(null); }} onKeyDown={spielt ? taste : undefined} onBlur={() => setRing(null)}
      >
        {zeichen.map((z, i) => (z.text === "?" ? <rect key={i} className={"unlesbar" + (markiert.has(i) ? " markiert" : "")} x={lage.x[i] - 0.2} y={lage.y[i] - 0.2} width={1.4} height={2.4} rx={0.16} /> : null))}
        {anfang.map((z, i) => (z.art !== "druck" ? null : z.text === "=" ? <path key={i} className="druck" d={`M${lage.x[i] + 0.12},${lage.y[i] + 0.8}h.76m0,.4h-.76`} /> : z.text === "·" ? <circle key={i} className="druckpunkt" cx={lage.x[i] + 0.25} cy={lage.y[i] + 1} r={0.13} />
          : <g key={i} transform={`translate(${lage.x[i] + (BREIT[z.text] ?? 0.6) / 2} ${lage.y[i] + (z.text === "x" ? 1.98 : 1.0)}) scale(.01)`}><text className={z.text === "x" ? "buchstabe" : "klammer"} fontSize={z.text === "x" ? 225 : 215}>{z.text === "x" ? "𝑥" : z.text}</text></g>))}
        {stand.zug.length > 0 && !zug && !gleich(gewaehlt, strich(nach, nachS)) && (() => { const p = strich(von, vonS); return <line className="alt" {...enden(p)} />; })()}
        {frei.map((q) => <line key={`${q.i}.${q.s}`} className={"frei" + (gleich(zug?.ueber ?? null, q) ? " ueber" : "")} data-frei data-ort={`${q.i}.${q.s}`} {...enden(q)} />)}
        {liegend.map((p) => (gleich(p, zug?.von ?? null) ? holz(p, "leer") : gleich(p, gewaehlt) ? holz(p, "gewaehlt", p.quer ? 0 : 0.05, -0.09) : holz(p, neu(p) ? "neu" : "")))}
        {zug && holz({ ...zug.von, x: zug.x, y: zug.y, quer: zug.ueber?.quer ?? zug.von.quer }, "gezogen")}
        {ring && <circle className="ring" cx={ring.x} cy={ring.y} r={0.26} />}
      </svg>
      <Proben brett={brett} gleichung={gleichungAus(zeichen)} />
      <span className="visually-hidden" aria-live="polite">{ring ? wort(ring) : gewaehlt ? `${wort(gewaehlt)}, gewählt` : ""}</span>
    </div>
  );
}
const enden = (p: Strich) => (p.quer ? { x1: p.x - 0.36, x2: p.x + 0.36, y1: p.y, y2: p.y } : { x1: p.x, x2: p.x, y1: p.y - 0.36, y2: p.y + 0.36 });

/** Waagen: je eingesetzte Zahl eine, links und rechts der Wert der Seite */
function Proben({ brett, gleichung }: { brett: HolzgleichungBrett; gleichung: string | null }) {
  const t = useAblauf(), n = brett.probe.length;
  return (
    <div className={"hg-proben n" + n}>
      {brett.probe.map((x, i) => {
        const werte: [Bruch, Bruch] | null = t !== null && gleichung ? seitenBei(gleichung, [x, 1]) : null, an = t === null ? 0 : teil(t, 0.05 + (i * 0.75) / n, 0.05 + ((i + 0.55) * 0.75) / n), kippt = werte ? Math.sign(werte[1][0] * werte[0][1] - werte[0][0] * werte[1][1]) * 11 * teil(t!, 0.05 + ((i + 0.4) * 0.75) / n, 0.05 + ((i + 1.25) * 0.75) / n) : 0;
        const seite = (k: 0 | 1) => <span className="wert" style={{ opacity: an }}>{werte && <Term text={bruchText(werte[k])} />}</span>;
        return (
          <div key={x} className="hg-probe" role="img" aria-label={`x = ${x}${werte && t === 1 ? `: links ${bruchText(werte[0])}, rechts ${bruchText(werte[1])}` : ""}`}>
            <span className="fuer"><Term text={`x = ${String(x).replace("-", "−")}`} /></span>
            <span className="hg-waage">
              {seite(0)}
              <svg viewBox="0 0 100 34" aria-hidden="true"><path className="fuss" d="M50,10L60,32H40Z" /><g transform={`rotate(${kippt} 50 10)`}><path className="balken" d="M4,10H96" /><path className="schale" d="M-6,10q10,9 20,0ZM86,10q10,9 20,0Z" /></g></svg>
              {seite(1)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
