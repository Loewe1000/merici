// Bedienung des Stromkreis-Labors im Bild: Platz antippen, daneben das Bauteil auswählen; den Schalter antippen legt ihn um. Die Tasten liegen
// auf der Bühne (szene.ts) und genauso auf dem Schaltplan, der immer dieselbe Schaltung zeigt, in den Modellansichten mit den Farben des Modells.
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as RKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Schaltzeichen } from "../../ui/content/schaltzeichen";
import type { PanelProps } from "../ui/panelTyp";
import { bruecke, type Ziel } from "./bruecke";
import { DRAHT, GAS, HOEHE, LAMPE, LEER, PLAETZE, REAL, WIDERSTAND, helligkeit, loese, normalisiere, stufe, teilAuf, type Knoten, type PlatzNr, type StromZustand, type Teil } from "./physik";
import "./stromkreis.css";

const AUSWAHL: { teil: Teil; name: string }[] = [{ teil: LAMPE, name: "Lampe" }, { teil: WIDERSTAND, name: "Widerstand" }, { teil: DRAHT, name: "Draht" }, { teil: LEER, name: "leer" }];
const NAMEN = ["leer", "Draht", "Lampe", "Widerstand"];

function TeilBild({ teil }: { teil: Teil }) {
  return (
    <svg viewBox="0 0 104 48" className="sk-bild" aria-hidden="true">
      {teil === LEER ? <rect className="sk-luecke" x={27} y={6} width={50} height={36} rx={8} />
        : <g transform="translate(0 24)">{teil === DRAHT ? <line className="sp-linie" x1={0} y1={0} x2={104} y2={0} /> : <Schaltzeichen art={teil === LAMPE ? "lampe" : "widerstand"} />}</g>}
    </svg>
  );
}

/** Auswahl der Bauteile neben dem angetippten Platz */
function Auswahl({ platz, anker, teil, onWahl, onZu }: { platz: PlatzNr; anker: Element; teil: Teil; onWahl: (t: Teil) => void; onZu: () => void }) {
  const el = useRef<HTMLDivElement>(null);
  const zu = useRef(onZu);
  zu.current = onZu;
  const [ort, setOrt] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const lege = () => {
      const k = el.current;
      if (!k) return;
      const a = anker.getBoundingClientRect(), w = k.offsetWidth, h = k.offsetHeight, rand = 8, ab = 10;
      const mitteX = Math.min(window.innerWidth - w - rand, Math.max(rand, a.left + a.width / 2 - w / 2));
      const mitteY = Math.min(window.innerHeight - h - rand, Math.max(rand, a.top + a.height / 2 - h / 2));
      // stehende Plätze: rechts oder links daneben, liegende: darunter oder darüber; das Bauteil selbst bleibt frei
      const seite = a.right + ab + w + rand <= window.innerWidth ? a.right + ab : a.left - ab - w >= rand ? a.left - ab - w : null;
      // schmal: unter dem ganzen Bild, damit der Stromkreis zu sehen bleibt
      const bild = window.innerWidth < 600 ? anker.closest(".kr-bild")?.getBoundingClientRect() : undefined;
      if (bild && bild.bottom + h + rand <= window.innerHeight) setOrt({ left: (window.innerWidth - w) / 2, top: bild.bottom + 4 });
      else if (a.height > a.width && seite !== null) setOrt({ left: seite, top: mitteY });
      else setOrt({ left: mitteX, top: a.bottom + ab + h + rand <= window.innerHeight ? a.bottom + ab : Math.max(rand, a.top - ab - h) });
    };
    lege();
    window.addEventListener("resize", lege);
    return () => window.removeEventListener("resize", lege);
  }, [anker]);
  useEffect(() => {
    if (!ort) return;
    el.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
  }, [!ort]);
  useEffect(() => {
    // Der angetippte Platz schließt die Auswahl selbst wieder
    const daneben = (e: PointerEvent) => { const t = e.target as Node; if (!el.current?.contains(t) && !anker.contains(t)) zu.current(); };
    const taste = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); zu.current(); (anker as HTMLElement | SVGElement).focus(); } };
    document.addEventListener("pointerdown", daneben);
    document.addEventListener("keydown", taste, true);
    return () => { document.removeEventListener("pointerdown", daneben); document.removeEventListener("keydown", taste, true); };
  }, [anker]);
  return createPortal(
    <div ref={el} className="sk-auswahl" role="dialog" aria-label={`Bauteil für Platz ${platz}`} style={ort ?? { left: 0, top: 0, visibility: "hidden" }}>
      {AUSWAHL.map((a) => (
        <button key={a.teil} type="button" className="sk-teil" aria-pressed={a.teil === teil} onClick={() => { onWahl(a.teil); (anker as HTMLElement | SVGElement).focus(); }}>
          <TeilBild teil={a.teil} /><span>{a.name}</span>
        </button>
      ))}
    </div>,
    document.body,
  );
}

export default function StromkreisPanel({ zustand, gesperrt, onAendern }: PanelProps) {
  const z = normalisiere(zustand);
  const [offen, setOffen] = useState<{ platz: PlatzNr; anker: Element } | null>(null);
  const frei = (ziel: Ziel) => !gesperrt.includes(ziel === "schalter" ? "schalter" : `platz${ziel}`);
  const name = (ziel: Ziel) => (ziel === "schalter" ? `Schalter, ${z.schalter ? "geschlossen" : "offen"}` : `Platz ${ziel}: ${NAMEN[teilAuf(z, ziel)]}. Bauteil wählen`);
  const tippen = (ziel: Ziel, anker: Element) => {
    if (!frei(ziel)) return;
    if (ziel === "schalter") { setOffen(null); onAendern("schalter", !z.schalter); return; }
    setOffen(offen?.platz === ziel ? null : { platz: ziel, anker });
  };
  const tippRef = useRef(tippen);
  tippRef.current = tippen;
  useEffect(() => { const f = (t: Ziel, a: Element) => tippRef.current(t, a); bruecke.onTippen = f; return () => { if (bruecke.onTippen === f) bruecke.onTippen = null; }; }, []);
  // Die Bühne kann nach dem Panel fertig werden: nach jedem Zeichnen und noch einmal kurz danach beschriften
  useEffect(() => {
    const lege = () => bruecke.tasten?.(frei, name, offen?.platz ?? null);
    lege();
    if (bruecke.tasten) return;
    const uhr = window.setInterval(() => { if (bruecke.tasten) { lege(); window.clearInterval(uhr); } }, 100);
    return () => window.clearInterval(uhr);
  });
  const gesperrtJetzt = offen !== null && !frei(offen.platz);
  useEffect(() => { if (gesperrtJetzt) setOffen(null); }, [gesperrtJetzt]);

  return (
    <div className="sim-panel">
      {offen && !gesperrtJetzt && <Auswahl key={offen.platz} platz={offen.platz} anker={offen.anker} teil={teilAuf(z, offen.platz)} onZu={() => setOffen(null)} onWahl={(t) => { onAendern(`platz${offen.platz}`, t); setOffen(null); }} />}
      <section className="sp-karte" aria-labelledby="sk-plan">
        <h3 id="sk-plan">Schaltplan</h3>
        <Schaltplan z={z} frei={frei} name={name} offen={offen?.platz ?? null} onTippen={tippen} />
      </section>
    </div>
  );
}

// ---- Schaltplan: gleiche Lage wie auf dem Brett von oben
const PX = { bat: 50, a: 190, b: 330, c: 470 }, OBEN = 46, UNTEN = 206, SC = 52;
const mische = (p: number) => (p < 0.5 ? `color-mix(in srgb, #2f6bff ${Math.round((1 - 2 * p) * 100)}%, #8b94a3)` : `color-mix(in srgb, #e0301f ${Math.round((2 * p - 1) * 100)}%, #8b94a3)`);
const de = (v: number, n: number) => (Math.abs(v) < 0.5 * 10 ** -n ? 0 : v).toFixed(n).replace(".", ",");

interface PlanProps { z: StromZustand; frei: (ziel: Ziel) => boolean; name: (ziel: Ziel) => string; offen: Ziel | null; onTippen: (ziel: Ziel, anker: Element) => void }
function Schaltplan({ z, frei, name, offen, onTippen }: PlanProps) {
  const e = loese(z);
  const farbe = (k: Knoten) => (z.modell === REAL ? undefined : { stroke: mische(stufe(e.v[k], z.modell === HOEHE ? z.oben : 0)) });
  const linie = (k: Knoten, x1: number, y1: number, x2: number, y2: number, key?: string) => <line key={key} className="sp-linie" style={farbe(k)} x1={x1} y1={y1} x2={x2} y2={y2} />;
  const lage: Record<PlatzNr, { x: number; y: number; senkrecht: boolean; von: Knoten; bis: Knoten; laenge: number }> = {
    1: { x: PX.a, y: OBEN, senkrecht: false, von: "A", bis: "B", laenge: 140 }, 2: { x: PX.b, y: OBEN, senkrecht: true, von: "B", bis: "M", laenge: 160 },
    3: { x: PX.b, y: OBEN, senkrecht: false, von: "B", bis: "C", laenge: 140 }, 4: { x: PX.c, y: OBEN, senkrecht: true, von: "C", bis: "M", laenge: 160 },
  };
  const wert = (p: PlatzNr) => { const t = e.platz[p]; return z.modell === GAS ? [`${de(t.i, 2)} A`] : z.modell === HOEHE ? [`${de(t.u, 1)} V`] : [`${de(t.u, 1)} V`, `${de(t.i, 2)} A`]; };
  const taste = (ziel: Ziel, x: number, y: number, b: number, h: number) => frei(ziel) && (
    <rect key={`t${ziel}`} className="sk-taste" x={x - b / 2} y={y - h / 2} width={b} height={h} rx={12} role="button" tabIndex={0} aria-label={name(ziel)}
      {...(ziel === "schalter" ? { "aria-pressed": z.schalter } : { "aria-haspopup": "dialog" as const, "aria-expanded": offen === ziel })}
      onClick={(e) => onTippen(ziel, e.currentTarget)}
      onKeyDown={(e: RKeyboardEvent<SVGRectElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onTippen(ziel, e.currentTarget); } }} />
  );
  return (
    <svg className="ct-svg sp-svg sk-plan" viewBox="0 -16 560 256" role="group" aria-label={`Schaltplan: Batterie, Schalter ${z.schalter ? "geschlossen" : "offen"}, ${PLAETZE.map((p) => `Platz ${p} ${["leer", "Draht", "Lampe", "Widerstand"][teilAuf(z, p)]}`).join(", ")}`}>
      {linie("M", PX.bat, UNTEN, PX.c, UNTEN)}
      {linie("P", PX.bat, OBEN, PX.bat, 126 - SC)}{linie("M", PX.bat, 126 + SC, PX.bat, UNTEN)}
      <g transform={`translate(${PX.bat} ${126 - SC}) rotate(90)`}><Schaltzeichen art="quelle" dreh={90} /></g>
      {linie("P", PX.bat, OBEN, 120 - SC, OBEN)}{linie("A", 120 + SC, OBEN, PX.a, OBEN)}
      <g transform={`translate(${120 - SC} ${OBEN})`}><Schaltzeichen art="schalter" z={{ zu: z.schalter }} /></g>
      {PLAETZE.map((p) => {
        const l = lage[p], t = teilAuf(z, p), rand = (l.laenge - 2 * SC) / 2, m = l.laenge / 2;
        return (
          <g key={p}>
            <g transform={`translate(${l.x} ${l.y})${l.senkrecht ? " rotate(90)" : ""}`}>
              {t === LEER && <>{linie(l.von, 0, 0, m - 20, 0)}{linie(l.bis, m + 20, 0, l.laenge, 0)}</>}
              {t === DRAHT && linie(l.von, 0, 0, l.laenge, 0)}
              {(t === LAMPE || t === WIDERSTAND) && <>{linie(l.von, 0, 0, rand + 8, 0)}{linie(l.bis, l.laenge - rand - 8, 0, l.laenge, 0)}<g transform={`translate(${rand} 0)`}><Schaltzeichen art={t === LAMPE ? "lampe" : "widerstand"} z={{ hell: helligkeit(e.platz[p].p) }} /></g></>}
            </g>
            <text className="sk-nr" x={l.senkrecht ? l.x - 44 : l.x + m} y={l.senkrecht ? l.y + m + 6 : l.y - 38} textAnchor="middle">{p}</text>
            {z.werte && (t === LAMPE || t === WIDERSTAND) && wert(p).map((w, i, alle) => <text key={i} className="sk-wert" x={l.senkrecht ? l.x + 30 : l.x + m} y={l.senkrecht ? l.y + m + 5 + (i - (alle.length - 1) / 2) * 20 : l.y + 42 + i * 20} textAnchor={l.senkrecht ? "start" : "middle"}>{w}</text>)}
          </g>
        );
      })}
      {[[PX.b, OBEN], [PX.b, UNTEN]].map(([x, y], i) => <circle key={i} className="sp-knoten" cx={x} cy={y} r={4.5} />)}
      {z.werte && <text className="sk-wert" x={PX.bat + 30} y={150} textAnchor="start">{z.modell === HOEHE ? "6,0 V" : `${de(e.iGesamt, 2)} A`}</text>}
      {e.kurzschluss && <text className="sk-kurz" x={260} y={232} textAnchor="middle">Kurzschluss: Sicherung aus</text>}
      {taste("schalter", 120, OBEN, 104, 60)}
      {PLAETZE.map((p) => { const l = lage[p]; return l.senkrecht ? taste(p, l.x, l.y + l.laenge / 2, 60, 104) : taste(p, l.x + l.laenge / 2, l.y, 104, 60); })}
    </svg>
  );
}
