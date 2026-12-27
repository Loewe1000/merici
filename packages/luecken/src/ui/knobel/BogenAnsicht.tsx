// Ansicht der Brettart „bogen“: Kisten aus der Leiste unter den Brückenbogen ziehen (oder antippen und mit den Pfeilen schieben). Sie rasten auf halbe
// Meter ein und fallen. Ob eine Ecke hinter der Mauer verschwindet, sieht man erst nach „Prüfen“ richtig: dann regnet es, und was herausragt, wird nass.
import { useId, useRef, useState, type PointerEvent } from "react";
import { bogenhoehe, darauf, fallen, halbeBreite, kisteText, ragtRaus, rand, type BogenBrett, type Platz } from "../../content/knobel/art-bogen";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { teil, useAblauf, useLage } from "./lage";
import { Schieber } from "./Schieber";
import { masse, type BrettProps } from "./typen";
import { useZiel } from "./useZiel";
import { useTasten } from "./useZiehen";
import "./bogen.css";

/** rechts neben dem Bogen (Breite BREIT) steht der Maßpfeil */
const WEIT = 366, BREIT = 340, WAND = 0.75;
const z = (n: number) => String(n).replace("-", "−").replace(".", ",");
interface Zug { i: number; griff: number; links: number; unten: boolean; weit: boolean; x: number; y: number }

export default function BogenAnsicht({ brett, stand, onStand, stellen }: BrettProps<BogenBrett>) {
  const { kisten, scheitel } = brett, { lagen } = stand, spielt = !!onStand, svg = useRef<SVGSVGElement>(null), ziel = useZiel(svg), id = useId(), gezogen = useRef(false);
  const t = useAblauf(), { ablauf } = useLage(), [hinweis] = useHinweis(JSON.stringify(lagen)), [gewaehlt, setGewaehlt] = useState<number | null>(null), [zug, setZug] = useState<Zug | null>(null);
  const R = rand(brett), S = Math.min(BREIT / (2 * R + 1.4), Math.max(13.8, 232 / (scheitel + WAND + 0.7))), OBEN = (WAND + 0.7) * S, BODEN = OBEN + scheitel * S, H = BODEN + 30, X = (x: number) => BREIT / 2 + x * S, Y = (y: number) => BODEN - y * S;
  const wahl = spielt && gewaehlt !== null && lagen[gewaehlt] ? gewaehlt : null;

  /** Kiste i mit allem, was auf ihr steht, an die neue linke Kante (null = in die Leiste) */
  const versetzt = (i: number, links: number | null): Platz[] => {
    const da = lagen[i], mit = da && links !== null ? darauf(brett, lagen, i) : [], neu = lagen.map((p): Platz => p && [...p]);
    if (links === null) { neu[i] = null; return fallen(brett, neu); }
    const l = Math.max(-R, Math.min(R - kisten[i][0], Math.round(links * 2) / 2)), d = da ? l - da[0] : 0;
    neu[i] = [l, da?.[1] ?? 0];
    for (const k of mit) neu[k] = [Math.max(-R, Math.min(R - kisten[k][0], neu[k]![0] + d)), neu[k]![1]];
    return fallen(brett, neu, [i, ...mit]);
  };
  const gib = (neu: Platz[]) => { if (JSON.stringify(neu) !== JSON.stringify(lagen)) onStand?.({ art: "bogen", lagen: neu }); };
  /** Antippen in der Leiste: freie Stelle am Boden, möglichst nah an der Mitte */
  const stelleHin = (i: number) => {
    const b = kisten[i][0], orte = Array.from({ length: (2 * R - b) * 2 + 1 }, (_, k) => -R + k / 2).sort((p, q) => Math.abs(p + b / 2) - Math.abs(q + b / 2));
    const frei = orte.find((l) => lagen.every((p, k) => !p || k === i || p[1] > 0 || l + b <= p[0] || p[0] + kisten[k][0] <= l));
    gib(versetzt(i, frei ?? orte[0])); setGewaehlt(i);
  };

  // ---- Ziehen: aus der Leiste oder im Bogen ----
  const fahr = (e: PointerEvent) => setZug((q) => {
    const p = q && ziel(e);
    if (!q || !p || (!q.weit && Math.hypot(e.clientX - q.x, e.clientY - q.y) < 7)) return q;
    return { ...q, weit: true, links: (p.x - BREIT / 2) / S - q.griff, unten: p.y > H - 4 };
  });
  const ab = () => setZug(null);
  const los = (tipp: () => void) => () => {
    if (!zug) return;
    setZug(null);
    gezogen.current = zug.weit;
    if (!zug.weit) { tipp(); return; }
    gib(versetzt(zug.i, zug.unten ? null : zug.links)); setGewaehlt(zug.unten ? null : zug.i);
  };
  const greif = (e: PointerEvent, i: number, griff: number) => { e.currentTarget.setPointerCapture(e.pointerId); gezogen.current = false; setZug({ i, griff, links: 0, unten: true, weit: false, x: e.clientX, y: e.clientY }); };
  /** Kiste unter dem Finger, die oberste; schmale fangen etwas daneben */
  const unter = (e: PointerEvent): { i: number; griff: number } | null => {
    const p = ziel(e);
    if (!p) return null;
    const x = (p.x - BREIT / 2) / S, y = (BODEN - p.y) / S, plus = 0.35;
    const da = lagen.flatMap((q, i) => (q && x > q[0] - plus && x < q[0] + kisten[i][0] + plus && y > q[1] - (q[1] ? 0 : 1.2) && y < q[1] + kisten[i][1] + plus ? [{ i, griff: x - q[0], weg: Math.max(0, q[0] - x, x - q[0] - kisten[i][0]), y: q[1] }] : []));
    return da.sort((a, b) => a.weg - b.weg || b.y - a.y)[0] ?? null;
  };
  const schritt = (d: number) => (wahl === null || lagen[wahl]![0] + d < -R || lagen[wahl]![0] + d + kisten[wahl][0] > R ? null : () => gib(versetzt(wahl, lagen[wahl]![0] + d)));
  useTasten(spielt, (taste) => {
    if (taste === "ArrowLeft" || taste === "ArrowRight") { if (wahl === null) return false; schritt(taste === "ArrowLeft" ? -0.5 : 0.5)?.(); return true; }
    if ((taste === "Backspace" || taste === "Delete") && wahl !== null) { gib(versetzt(wahl, null)); setGewaehlt(null); return true; }
    return false;
  });

  const zeigt = zug?.weit && !zug.unten ? versetzt(zug.i, zug.links) : zug?.weit ? versetzt(zug.i, null) : lagen, aktiv = zug?.weit ? zug.i : wahl;
  // ---- Regen ----
  const gut = ablauf?.status === "ok" && t !== null, W = halbeBreite(brett), nass = t === null ? [] : kisten.flatMap((_, i) => (ragtRaus(brett, i, lagen[i]).includes(true) ? [i] : [])), faerbt = t === null ? 0 : teil(t, 0.35, 0.6), regnet = t !== null && t < 1, stark = t === null ? 0 : Math.min(1, t / 0.1, (1 - t) / 0.14);
  const kurve = (d: number, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const x = -W + (2 * W * i) / n, steil = (-2 * x) / brett.teiler, l = Math.hypot(steil, 1); return [x - (steil / l) * d, bogenhoehe(brett, x) + d / l] as const; });
  const innen = kurve(0), aussen = kurve(WAND), als = (l: readonly (readonly [number, number])[]) => l.map(([x, y]) => `${X(x)},${Y(y)}`).join("L");
  const steine = Math.round(W * 3.2), fugen = Array.from({ length: steine - 1 }, (_, i) => { const k = Math.round(((i + 1) * 48) / steine); return `M${X(innen[k][0])},${Y(innen[k][1])}L${X(aussen[k][0])},${Y(aussen[k][1])}`; }).join("");
  const markiert = stellen?.flat() ?? [];
  const schild = (i: number) => {
    // schmale hohe Kisten: Aufschrift hochkant, flache: etwas kleiner
    const [b, h] = kisten[i], weit = kisteText(kisten[i]).replace(/\u00a0/g, "\u2009"), em = (s: string) => [...s].reduce((n, c) => n + (c === "," ? 0.28 : c === "\u2009" ? 0.2 : 0.58), 0), passt = (b * S - 5) / em(weit), hochkant = passt < 11.5 && h * S > 50;
    const text = passt < 10 && !hochkant ? weit.replace(/\u2009/g, "") : weit, eng = text === weit ? passt : (b * S - 3) / em(text);
    return <text transform={`translate(${(b * S) / 2} ${(h * S) / 2})${hochkant ? " rotate(-90)" : ""}`} style={{ fontSize: hochkant ? 13 : Math.min(13, eng) }}>{text}</text>;
  };
  const kiste = (i: number, [l, u]: NonNullable<Platz>) => {
    const [b, h] = kisten[i];
    return (
      <g key={i} className={"kiste" + (i === aktiv ? " gewaehlt" : "") + (markiert.includes(i) ? " markiert" : "") + (gut && t! > 0.8 ? " da" : "")} transform={`translate(${X(l)} ${Y(u + h)})`}>
        <rect className="holz" x={0.8} y={0.8} width={b * S - 1.6} height={h * S - 1.6} rx={2} />
        <path className="latte" d={h * S > 40 ? `M5,6H${b * S - 5}M5,${h * S - 6}H${b * S - 5}` : ""} />
        {schild(i)}
      </g>
    );
  };
  const drin = zeigt.flatMap((p, i) => (p ? [{ p, i }] : [])).sort((a, b) => Number(a.i === aktiv) - Number(b.i === aktiv)), hoch = Math.max(...kisten.map((k) => k[1])), breit = Math.max(...kisten.map((k) => k[0])), draussen = lagen.filter((p) => !p).length;
  return (
    <MitFuss
      klasse="knb-bogen" spielt={spielt} hinweis={hinweis} noch={draussen} von={kisten.length} wort={["Kiste", "Kisten"]}
      mehr={wahl !== null && spielt ? <Schieber name={`Kiste ${kisteText(kisten[wahl])}`} links={schritt(-0.5)} rechts={schritt(0.5)} weg={() => { gib(versetzt(wahl, null)); setGewaehlt(null); }}>{z(lagen[wahl]![0])} bis {z(lagen[wahl]![0] + kisten[wahl][0])}</Schieber> : undefined}
      feld={
        <div className="knb" style={masse(WEIT / 40, H / 40, FUSS + 64)}>
          <svg
            ref={svg} className="knb-svg" viewBox={`0 0 ${WEIT} ${H}`} role="group" aria-label={`Brückenbogen, ${z(scheitel)} Meter hoch. ${drin.length ? drin.map(({ p, i }) => `Kiste ${kisteText(kisten[i])} von ${z(p[0])} bis ${z(p[0] + kisten[i][0])}${p[1] ? `, Unterkante ${z(p[1])}` : ""}`).join("; ") : "Noch keine Kiste darunter"}.`}
            onPointerDown={(e) => { if (!spielt || e.button !== 0) return; const da = unter(e); if (da) greif(e, da.i, da.griff); else setGewaehlt(null); }} onPointerMove={fahr} onPointerCancel={ab}
            onPointerUp={los(() => setGewaehlt((g) => (g === zug!.i ? null : zug!.i)))}
          >
            <clipPath id={id + "a"}><path d={`M-20,-20H${WEIT + 20}V${BODEN}H${X(W)}L${als([...innen].reverse())}H-20Z`} /></clipPath>
            <rect className="himmel" x={1} y={1} width={WEIT - 2} height={H - 2} rx={14} />
            {gut && t! > 0.75 && <g className="sonne" opacity={teil(t!, 0.75, 1)} transform="translate(34 34)"><circle r={13} />{Array.from({ length: 8 }, (_, i) => <path key={i} d="M0,-18V-25" transform={`rotate(${i * 45})`} />)}</g>}
            <g className="hoehe"><path d={`M${X(0)},${Y(scheitel)}H${WEIT - 10}M${WEIT - 18},${Y(scheitel)}V${BODEN}M${WEIT - 22},${Y(scheitel) + 8}L${WEIT - 18},${Y(scheitel)}L${WEIT - 14},${Y(scheitel) + 8}M${WEIT - 22},${BODEN - 8}L${WEIT - 18},${BODEN}L${WEIT - 14},${BODEN - 8}`} /><text x={WEIT - 18} y={(Y(scheitel) + BODEN) / 2}>{z(scheitel)}</text></g>
            <path className="hohl" d={`M${als(innen)}Z`} />
            <path className="mitte" d={`M${X(0)},${BODEN}V${Y(scheitel)}`} />
            {drin.map(({ p, i }) => kiste(i, p))}
            <path className="mauer" d={`M${als(innen)}L${als([...aussen].reverse())}Z`} /><path className="fugen" d={fugen} />
            {/* was herausragt: über der Mauer gezeichnet, nur der Teil über der Parabel */}
            {nass.length > 0 && faerbt > 0 && <g className="nass" opacity={faerbt} clipPath={`url(#${id}a)`}>{nass.map((i) => { const [l, u] = lagen[i]!, [b, h] = kisten[i]; return <rect key={i} x={X(l)} y={Y(u + h)} width={b * S} height={h * S} rx={2} />; })}</g>}
            {nass.length > 0 && faerbt > 0 && nass.map((i) => <g key={i} className="kiste" opacity={faerbt} transform={`translate(${X(lagen[i]![0])} ${Y(lagen[i]![1] + kisten[i][1])})`}>{schild(i)}</g>)}
            {nass.length > 0 && faerbt > 0 && <g className="ecken" opacity={faerbt}>{nass.flatMap((i) => ragtRaus(brett, i, lagen[i]).flatMap((raus, k) => (raus ? [<circle key={`${i}${k}`} cx={X(lagen[i]![0] + (k ? kisten[i][0] : 0))} cy={Y(lagen[i]![1] + kisten[i][1])} r={9} />] : [])))}</g>}
            {regnet && <g className="regen" opacity={stark}>{Array.from({ length: 84 }, (_, i) => { const x = -R - 0.4 + ((2 * R + 0.8) * ((i * 0.5698) % 1)), grund = Math.abs(x) >= W + WAND ? BODEN : Y(bogenhoehe(brett, x) + WAND * Math.hypot(1, (2 * x) / brett.teiler)), y = ((t! * 6 + i * 0.7549) % 1) * (BODEN + 30) - 20; return y < Math.min(grund, BODEN) - 8 ? <path key={i} d={`M${X(x)},${y}v11`} /> : y < Math.min(grund, BODEN) + 14 ? <path key={i} d={`M${X(x) - 4},${Math.min(grund, BODEN) - 5}l3,4M${X(x) + 4},${Math.min(grund, BODEN) - 5}l-3,4`} /> : null; })}</g>}
            <path className="boden" d={`M4,${BODEN}H${WEIT - 4}`} />
            {Array.from({ length: 2 * R + 1 }, (_, i) => i - R).map((n) => <g key={n} className="zahl"><path d={`M${X(n)},${BODEN}v5`} />{(S > 19 || n % 2 === 0) && <text x={X(n)} y={BODEN + 17}>{z(n)}</text>}</g>)}
          </svg>
          <div className="bo-leiste" role="group" aria-label="Kisten">
            {kisten.map((k, i) => {
              const da = !!lagen[i], bild = <><svg viewBox={`${-breit / 2 - 0.4} ${-hoch - 0.3} ${breit + 0.8} ${hoch + 0.6}`} aria-hidden="true"><rect x={-k[0] / 2} y={-k[1]} width={k[0]} height={k[1]} rx={0.15} /></svg><b>{kisteText(k).replace(/\u00a0/g, "\u2009")}</b></>, klasse = "bo-karte" + (da ? " drin" : "") + (aktiv === i ? " an" : "");
              return spielt ? (
                <button
                  key={i} type="button" data-keep-enter className={klasse} aria-pressed={wahl === i} aria-label={`Kiste ${kisteText(k)}, ${da ? "unter dem Bogen" : "draußen"}`}
                  onPointerDown={(e) => { if (e.button === 0) greif(e, i, k[0] / 2); }} onPointerMove={fahr} onPointerCancel={ab} onPointerUp={los(() => undefined)}
                  onClick={() => { if (gezogen.current) { gezogen.current = false; return; } if (da) setGewaehlt(wahl === i ? null : i); else stelleHin(i); }}
                >{bild}</button>
              ) : <span key={i} className={klasse}>{bild}</span>;
            })}
          </div>
        </div>
      }
    />
  );
}
