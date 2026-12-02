// Optikbank (t: "optikbank", Klasse 5): Gegenstand, Sammellinse oder Lochblende und Schirm von der Seite; das Bild auf dem Schirm wird live gezeichnet
// (umgekehrt, größer oder kleiner, bei falscher Schirmstellung unscharf, bei der Lochkamera mit großem Loch heller und unschärfer).
// Bedienung (iPad, Finger oder Maus): Regler unter der Bank oder Gegenstand und Schirm direkt ziehen; mit Tastatur die Regler.
// Mit draw: Lücke „einstellen“. Ohne draw: Versuch zum Ausprobieren (wird nicht gespeichert). Geprüft wird nie hier (content/physik/optikbank.ts).
import { useId, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { GapInput, OptikbankContent, OptikbankGap, OptikbankRegler, OptikbankSzene } from "../../content";
import {
  LINSE_HALB, LOCH_MAX, LOCH_MIN, bild, bildFuer, bildWorte, brennweite, folgtSchirm, gBereich, optikbankLeer, optikbankSolution, sBereich, werte,
} from "../../content/physik/optikbank";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import "./kleinformate.css";

type OptikbankInput = Extract<GapInput, { kind: "optikbank" }>;
const U = 34; // Pixel je Kästchen
const SH = 2.8; // halbe Höhe von Schirm und Lochblende in Kästchen
const ACHSE = SH + 0.7, HOEHE = ACHSE + SH + 0.9; // in Kästchen (oben Platz für den Griff am Schirm, unten für die Namen)
const LEER_SZENE: OptikbankSzene = { art: "linse", gegenstand: "pfeil", g: 5, s: 4 };
const NO_GAP: OptikbankGap = { gap: "optikbank", modus: "einstellen", szene: LEER_SZENE, ziel: "scharf", regler: [] };
const rund = (v: number, schritt: number) => Math.round(v / schritt) * schritt;
const klemme = (x: number, [von, bis]: [number, number]) => Math.min(bis, Math.max(von, x));

/** Gegenstand in Einheitshöhe 1, Fuß bei (0|0), nach oben (y negativ); Kerze mit Flamme oder Pfeil */
function Figur({ art }: { art: "kerze" | "pfeil" }) {
  return art === "kerze" ? (
    <g>
      <rect className="ob-kerze" x={-0.16} y={-0.72} width={0.32} height={0.72} rx={0.03} />
      <line className="ob-docht" x1={0} y1={-0.72} x2={0} y2={-0.8} />
      <path className="ob-flamme" d="M0 -1 C0.15 -0.9 0.13 -0.82 0 -0.78 C-0.13 -0.82 -0.15 -0.9 0 -1Z" />
    </g>
  ) : (
    <g>
      <rect className="ob-pfeil" x={-0.06} y={-0.78} width={0.12} height={0.78} />
      <polygon className="ob-pfeil" points="0,-1 0.24,-0.72 -0.24,-0.72" />
    </g>
  );
}

const nah = (wert: number, [von, bis]: [number, number]) => { const t = (wert - von) / (bis - von || 1); return t < 0.34 ? 0 : t < 0.67 ? 1 : 2; };

export function OptikbankView({ node }: { node: OptikbankContent }) {
  const gap = node.draw ?? NO_GAP;
  const view = useGap(gap, optikbankLeer() as OptikbankInput);
  const svgRef = useRef<SVGSVGElement>(null);
  const fid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [zieht, setZieht] = useState<{ was: "g" | "s"; id: number } | null>(null);
  const [lokal, setLokal] = useState<OptikbankInput>(optikbankLeer());
  const hatLuecke = !!node.draw;
  const szene = node.draw?.szene ?? node.szene ?? LEER_SZENE;
  const linse = szene.art === "linse";
  const stumm = !!node.stumm;
  const editierbar = hatLuecke ? view.editable : true;
  const loesung = hatLuecke && view.mode === "solution" && !view.ownCorrect;
  const input: OptikbankInput = hatLuecke ? (loesung ? optikbankSolution(gap) : view.input.kind === "optikbank" ? view.input : optikbankLeer()) : lokal;
  const fehler = hatLuecke && view.mark === "error" && view.mode === "edit";
  const regler: OptikbankRegler[] = hatLuecke ? gap.regler : node.regler ?? (linse ? ["gegenstand", "schirm"] : ["gegenstand", "schirm", "loch"]);
  const folgt = linse && (hatLuecke ? folgtSchirm(gap) : !!node.folgt);
  const lupeNoetig = hatLuecke ? gap.ziel === "lupe" : linse && !node.folgt;
  const gb = gBereich(szene, lupeNoetig), sb = sBereich(szene);
  const f = brennweite(szene);

  const w = werte(szene, input);
  const g = klemme(w.g, gb), d = w.loch;
  const b = hatLuecke ? bildFuer(gap, { ...input, g }) : bild(szene, g, w.s, d, folgt);
  const sEff = b.schirm;
  const L = gb[1] + 1; // x der Linse bzw. des Lochs
  const breite = L + sb[1] + 2.2;
  const X = (x: number) => x * U, Y = (y: number) => (ACHSE - y) * U;
  const hGeg = 1.25;

  const set = (next: Partial<OptikbankInput>) => {
    if (!editierbar) return;
    if (hatLuecke) { view.activate(); view.set({ ...input, ...next }); } else setLokal({ ...input, ...next });
  };
  const setG = (v: number) => set({ g: klemme(rund(v, 0.1), gb) });
  const setS = (v: number) => set({ s: klemme(rund(v, 0.1), sb) });

  const punktX = (e: { clientX: number; clientY: number }): number => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return 0;
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse()).x / U;
  };
  const down = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!editierbar || (e.pointerType === "mouse" && e.button !== 0)) return;
    const x = punktX(e);
    const kandidaten: { was: "g" | "s"; abstand: number }[] = [];
    if (regler.includes("gegenstand")) kandidaten.push({ was: "g", abstand: Math.abs(x - (L - g)) });
    if (regler.includes("schirm") && !folgt) kandidaten.push({ was: "s", abstand: Math.abs(x - (L + sEff)) });
    const best = kandidaten.sort((a, c) => a.abstand - c.abstand)[0];
    if (!best || best.abstand > 1.2) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setZieht({ was: best.was, id: e.pointerId });
  };
  const move = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!zieht || e.pointerId !== zieht.id) return;
    e.preventDefault();
    const x = punktX(e);
    if (zieht.was === "g") setG(L - x); else setS(x - L);
  };
  const up = (e: ReactPointerEvent<SVGSVGElement>) => { if (zieht && e.pointerId === zieht.id) setZieht(null); };

  // Strahlen von der Spitze des Gegenstands
  const tx = L - g, ty = hGeg;
  const strahlen: { x1: number; y1: number; x2: number; y2: number; gestrichelt?: boolean }[] = [];
  const lochY = [d / 2, -d / 2];
  if (linse) {
    for (const yl of [1.25, 0.1, -1.15]) {
      strahlen.push({ x1: tx, y1: ty, x2: L, y2: yl });
      if (b.reell) {
        const bildY = -(b.m * hGeg);
        strahlen.push({ x1: L, y1: yl, x2: L + sEff, y2: yl + ((bildY - yl) * sEff) / b.b });
      } else if (b.virtuell) {
        const vy = b.m * hGeg, laenge = Math.min(b.v, L - 0.6);
        strahlen.push({ x1: L, y1: yl, x2: L + 3, y2: yl + ((yl - vy) * 3) / b.v });
        strahlen.push({ x1: L, y1: yl, x2: L - laenge, y2: yl + ((vy - yl) * laenge) / b.v, gestrichelt: true });
      } else {
        strahlen.push({ x1: L, y1: yl, x2: L + sEff, y2: yl - (ty / g) * sEff });
      }
    }
  } else {
    for (const yl of lochY) {
      strahlen.push({ x1: tx, y1: ty, x2: L, y2: yl });
      strahlen.push({ x1: L, y1: yl, x2: L + sEff, y2: yl + ((yl - ty) / g) * sEff });
    }
  }

  const blur = b.scharf || !b.reell ? 0 : Math.min(4.5, 1 + b.fleck * U * 0.15); // unscharf, aber der Pfeil bleibt erkennbar
  const bildGroesse = (hGeg * sEff) / g; // Höhe des Bildes auf dem Schirm in Kästchen (Strahl durch die Mitte)
  const bildOpacity = linse ? 1 : 0.5 + 0.5 * b.hell;
  const sichtbarBild = b.reell;
  // In Lücken ohne das, was dem Ziel entspricht (sonst liest die Anzeige die Antwort vor)
  const worte = hatLuecke ? bildWorte(szene, b, { ziel: gap.ziel, folgt }) : bildWorte(szene, b);
  const was = regler.map((r) => (r === "gegenstand" ? "den Gegenstand" : r === "schirm" ? "den Schirm" : "die Lochgröße"));
  const hinweis = hatLuecke
    ? `Verschiebe ${was.length > 1 ? `${was.slice(0, -1).join(", ")} und ${was[was.length - 1]}` : was[0] ?? "alles"} mit den Reglern oder durch Ziehen und schau dir das Bild an.`
    : "Probiere aus: Verschiebe mit den Reglern und schau, wie sich das Bild verändert.";

  const reglerZeile = (was: OptikbankRegler) => {
    if (was === "gegenstand") {
      return (
        <label className="ob-regler" key={was}>
          <span className="ob-name">Gegenstand</span>
          <span className="ob-enden" aria-hidden="true"><span>weiter weg</span><span>näher</span></span>
          <input type="range" min={-gb[1]} max={-gb[0]} step={0.1} value={-g} disabled={!editierbar} onChange={(e) => setG(-Number(e.target.value))}
            aria-label={`Gegenstand verschieben, nach rechts näher an ${linse ? "die Linse" : "das Loch"}`}
            aria-valuetext={["weit weg", "mittlerer Abstand", "nah"][2 - nah(g, gb)] + (linse ? " an der Linse" : " am Loch")} />
        </label>
      );
    }
    if (was === "schirm") {
      return (
        <label className="ob-regler" key={was}>
          <span className="ob-name">Schirm</span>
          <span className="ob-enden" aria-hidden="true"><span>näher</span><span>weiter weg</span></span>
          <input type="range" min={sb[0]} max={sb[1]} step={0.1} value={klemme(w.s, sb)} disabled={!editierbar} onChange={(e) => setS(Number(e.target.value))}
            aria-label={`Schirm verschieben, nach rechts weiter weg von ${linse ? "der Linse" : "dem Loch"}`}
            aria-valuetext={["nah", "mittlerer Abstand", "weit weg"][nah(w.s, sb)] + (linse ? " von der Linse" : " vom Loch")} />
        </label>
      );
    }
    return (
      <label className="ob-regler" key={was}>
        <span className="ob-name">Loch</span>
        <span className="ob-enden" aria-hidden="true"><span>kleiner</span><span>größer</span></span>
        <input type="range" min={LOCH_MIN} max={LOCH_MAX} step={0.05} value={d} disabled={!editierbar} onChange={(e) => set({ loch: Math.round(Number(e.target.value) * 100) / 100 })}
          aria-label="Größe des Lochs, nach rechts größer" aria-valuetext={["kleines", "mittleres", "großes"][nah(d, [LOCH_MIN, LOCH_MAX])] + " Loch"} />
      </label>
    );
  };

  return (
    <div className={"ct-optikbank" + (hatLuecke ? markClass(view) : "")} data-gap={hatLuecke && view.index >= 0 ? view.index : undefined}>
      {editierbar && (hatLuecke || (regler.length > 0 && !node.caption)) && <p className="pb-caption">{hinweis}</p>}
      {node.caption && <p className="pb-caption">{node.caption}</p>}
      <svg ref={svgRef} className={"ct-svg ob-szene" + (editierbar ? " aktiv" : "")} viewBox={`-6 0 ${X(breite) + 12} ${HOEHE * U}`}
        role="img" aria-label={`${linse ? "Gegenstand, Sammellinse und Schirm" : "Gegenstand, Lochblende und Schirm"} von der Seite. ${stumm || worte.length === 0 ? "" : `Bild: ${worte.join(", ")}.`}`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <defs>
          <filter id={`ob-${fid}`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation={blur} /></filter>
          <clipPath id={`ob-k-${fid}`}><rect x={X(L + sEff) - 6} y={Y(SH)} width={80} height={2 * SH * U} /></clipPath>
        </defs>
        {/* optische Achse */}
        <line className="ob-achse" x1={X(0.3)} y1={Y(0)} x2={X(breite - 0.3)} y2={Y(0)} />
        {/* Schirm */}
        <rect className="ob-schirm" x={X(L + sEff) - 6} y={Y(SH)} width={12} height={2 * SH * U} rx={3} />
        {sichtbarBild && (
          <g clipPath={`url(#ob-k-${fid})`}>
            <g opacity={bildOpacity} filter={blur > 0.6 ? `url(#ob-${fid})` : undefined}>
              <g className="ob-bild" transform={`translate(${X(L + sEff) + 1} ${Y(0)}) scale(${U * bildGroesse} ${-U * bildGroesse})`}>
                <Figur art={szene.gegenstand} />
              </g>
            </g>
          </g>
        )}
        {/* Strahlen */}
        {!stumm && strahlen.map((s, i) => <line key={i} className={"ob-strahl" + (s.gestrichelt ? " virtuell" : "")} x1={X(s.x1)} y1={Y(s.y1)} x2={X(s.x2)} y2={Y(s.y2)} />)}
        {/* scheinbares Bild der Lupe */}
        {!stumm && linse && b.virtuell && L - b.v >= 0.8 && (
          <g className="ob-bild virtuell" transform={`translate(${X(L - b.v)} ${Y(0)}) scale(${U * hGeg * b.m} ${U * hGeg * b.m})`}><Figur art={szene.gegenstand} /></g>
        )}
        {/* Linse bzw. Lochblende */}
        {linse ? (
          <>
            <ellipse className="ob-linse" cx={X(L)} cy={Y(0)} rx={11} ry={LINSE_HALB * U} />
            {/* links F, rechts F′; steht der Schirm am rechten Brennpunkt, rückt die Beschriftung nach links, damit sie nicht unter dem Schirm liegt */}
            {[-1, 1].map((v) => {
              const nahSchirm = v === 1 && Math.abs(sEff - f) < 0.7;
              return (
                <g key={v}>
                  <line className="ob-brenn" x1={X(L + v * f)} y1={Y(0) - 7} x2={X(L + v * f)} y2={Y(0) + 7} />
                  <text className={"ob-text" + (nahSchirm ? " ende" : "")} x={X(L + v * f) + (nahSchirm ? -9 : 0)} y={Y(0) + 26}>{v === 1 ? "F′" : "F"}</text>
                </g>
              );
            })}
          </>
        ) : (
          <>
            <rect className="ob-wand" x={X(L) - 6} y={Y(SH)} width={12} height={(SH - d / 2) * U} rx={2} />
            <rect className="ob-wand" x={X(L) - 6} y={Y(-d / 2)} width={12} height={(SH - d / 2) * U} rx={2} />
          </>
        )}
        {/* Gegenstand */}
        <g className="ob-gegenstand" transform={`translate(${X(L - g)} ${Y(0)}) scale(${U * hGeg})`}><Figur art={szene.gegenstand} /></g>
        {/* Griffe zum Ziehen */}
        {editierbar && regler.includes("gegenstand") && <text className={"ob-griff" + (zieht?.was === "g" ? " zieht" : "")} x={X(L - g)} y={Y(0) + 0.55 * U + 14} aria-hidden="true">◀ ▶</text>}
        {editierbar && regler.includes("schirm") && !folgt && <text className={"ob-griff" + (zieht?.was === "s" ? " zieht" : "")} x={X(L + sEff)} y={Y(SH) - 8} aria-hidden="true">◀ ▶</text>}
        {/* Namen */}
        <text className="ob-text" x={X(L - g)} y={Y(hGeg) - 10}>{szene.gegenstand === "kerze" ? "Kerze" : "Pfeil"}</text>
        {/* Linse bzw. Loch links, Schirm rechts von ihrer Mitte, beide in einer Zeile unten: so überlappen die Namen auch bei dicht stehendem Schirm nicht */}
        <text className="ob-text ende" x={X(L) + 10} y={HOEHE * U - 6}>{linse ? "Sammellinse" : "Lochblende"}</text>
        <text className="ob-text start" x={X(L + sEff) - 10} y={HOEHE * U - 6}>Schirm</text>
      </svg>
      <div className="ob-reglerzeile">{regler.filter((r) => !(r === "schirm" && folgt)).map(reglerZeile)}</div>
      {!stumm && <p className="ob-anzeige" aria-live="polite">{worte.length === 0 ? " " : `${linse && b.virtuell ? "Durch die Linse siehst du: " : "Bild auf dem Schirm: "}${worte.join(", ")}`}</p>}
      {hatLuecke && <ErrorFlag show={fehler} ok={okFlag(view)} className="corner" />}
    </div>
  );
}
