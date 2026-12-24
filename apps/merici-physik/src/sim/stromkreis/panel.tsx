// Bauleiste auf der Bühne (Bauteile, Schalter der Ansichten) und Schaltplan darunter. Bauteil einsetzen: auf den Platz ziehen oder erst das Bauteil,
// dann den Platz antippen. Der Schaltplan zeigt immer dieselbe Schaltung, in den Modellansichten mit den Farben des Modells.
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { Schaltzeichen } from "../../ui/content/schaltzeichen";
import { BuehnenPlatz } from "../ui/buehnenSlot";
import type { PanelProps } from "../ui/panelTyp";
import { bruecke, type Ziel } from "./bruecke";
import { DESIGNS, MODELLE } from "./def";
import { DRAHT, GAS, HOEHE, LAMPE, LEER, PLAETZE, REAL, WIDERSTAND, helligkeit, loese, modellErlaubt, normalisiere, stufe, teilAuf, type Knoten, type PlatzNr, type StromZustand, type Teil } from "./physik";
import "./stromkreis.css";

const LEISTE: { teil: Teil; name: string }[] = [{ teil: LAMPE, name: "Lampe" }, { teil: WIDERSTAND, name: "Widerstand" }, { teil: DRAHT, name: "Draht" }, { teil: LEER, name: "Leeren" }];

function TeilBild({ teil }: { teil: Teil }) {
  if (teil === LEER) return <svg viewBox="0 0 104 48" className="sk-bild" aria-hidden="true"><path d="M32 12 L72 36 M72 12 L32 36" className="sk-kreuz" /></svg>;
  return <svg viewBox="0 0 104 48" className="sk-bild" aria-hidden="true"><g transform="translate(0 24)">{teil === DRAHT ? <line className="sp-linie" x1={0} y1={0} x2={104} y2={0} /> : <Schaltzeichen art={teil === LAMPE ? "lampe" : "widerstand"} />}</g></svg>;
}

export default function StromkreisPanel({ zustand, gesperrt, onAendern }: PanelProps) {
  const z = normalisiere(zustand);
  const [wahl, setWahl] = useState<Teil | null>(null);
  const [zug, setZug] = useState<{ teil: Teil; x: number; y: number } | null>(null);
  const [hinweis, setHinweis] = useState("");
  const start = useRef<{ x: number; y: number; teil: Teil; zieht: boolean } | null>(null);
  const frei = (p: PlatzNr) => !gesperrt.includes(`platz${p}`);
  const kannBauen = PLAETZE.some(frei);
  const uhr = useRef(0);
  const sage = (t: string) => { window.clearTimeout(uhr.current); setHinweis(t); uhr.current = window.setTimeout(() => setHinweis(""), 3500); };
  useEffect(() => () => window.clearTimeout(uhr.current), []);

  const setze = (ziel: Ziel | null, teil: Teil) => {
    if (ziel === null || ziel === "schalter") return false;
    if (!frei(ziel)) { sage(`Platz ${ziel} ist in dieser Aufgabe fest.`); return false; }
    onAendern(`platz${ziel}`, teil);
    setHinweis("");
    return true;
  };
  const tippen = (ziel: Ziel) => {
    if (ziel === "schalter") { if (gesperrt.includes("schalter")) { if (kannBauen) sage("Der Schalter ist in dieser Aufgabe fest."); } else onAendern("schalter", !z.schalter); return; }
    if (wahl === null) { if (kannBauen) sage(frei(ziel) ? "Wähle zuerst unten ein Bauteil." : `Platz ${ziel} ist in dieser Aufgabe fest.`); return; }
    if (setze(ziel, wahl)) setWahl(null);
  };
  const tippRef = useRef(tippen);
  tippRef.current = tippen;
  useEffect(() => { const f = (t: Ziel) => tippRef.current(t); bruecke.onTippen = f; return () => { if (bruecke.onTippen === f) bruecke.onTippen = null; }; }, []);
  useEffect(() => { bruecke.hebe?.(null, wahl !== null); }, [wahl]);
  useEffect(() => { if (!kannBauen) setWahl(null); }, [kannBauen]);

  const ab = (e: RPointerEvent<HTMLButtonElement>, teil: Teil) => { e.currentTarget.setPointerCapture(e.pointerId); start.current = { x: e.clientX, y: e.clientY, teil, zieht: false }; };
  const bewege = (e: RPointerEvent) => {
    const s = start.current;
    if (!s) return;
    if (!s.zieht && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 10) return;
    s.zieht = true;
    setZug({ teil: s.teil, x: e.clientX, y: e.clientY });
    const t = bruecke.treffer?.(e.clientX, e.clientY) ?? null;
    bruecke.hebe?.(t !== null && t !== "schalter" && frei(t) ? t : null, true);
  };
  const auf = (e: RPointerEvent, abgebrochen = false) => {
    const s = start.current;
    start.current = null;
    if (!s?.zieht) return;
    setZug(null); setWahl(null);
    bruecke.hebe?.(null, false);
    if (!abgebrochen && !setze(bruecke.treffer?.(e.clientX, e.clientY) ?? null, s.teil)) setHinweis((h) => h || "Lass das Bauteil auf einem Platz los.");
    // das Klicken nach dem Ziehen soll nichts auswählen
    gezogen.current = true; window.setTimeout(() => { gezogen.current = false; }, 0);
  };
  const gezogen = useRef(false);

  const modelle = MODELLE.filter((m) => modellErlaubt(z, m.wert));
  return (
    <div className="sim-panel">
      <BuehnenPlatz ort="steuerung">
        <div className={"sk-leiste" + (z.design ? " reihe" : "")}>
          <p className="sk-hinweis" role="status">{hinweis || (wahl !== null ? (wahl === LEER ? "Tippe auf den Platz, den du leeren willst." : "Tippe jetzt auf einen Platz.") : "")}</p>
          {kannBauen && (
            <div className="sk-teile" role="group" aria-label="Bauteile">
              {LEISTE.map(({ teil, name }) => (
                <button key={teil} type="button" className={"sk-teil" + (wahl === teil ? " an" : "")} aria-pressed={wahl === teil}
                  onPointerDown={(e) => ab(e, teil)} onPointerMove={bewege} onPointerUp={(e) => auf(e)} onPointerCancel={(e) => auf(e, true)}
                  onClick={() => { if (!gezogen.current) { setHinweis(""); setWahl(wahl === teil ? null : teil); } }}>
                  <TeilBild teil={teil} /><span>{name}</span>
                </button>
              ))}
            </div>
          )}
          {modelle.length > 1 && (
            <div className="sk-modelle" role="group" aria-label="Ansicht des Stromkreises">
              {modelle.map((m) => <button key={m.wert} type="button" disabled={gesperrt.includes("modell")} className={z.modell === m.wert ? "an" : ""} aria-pressed={z.modell === m.wert} onClick={() => onAendern("modell", m.wert)}>{m.name}</button>)}
            </div>
          )}
        </div>
      </BuehnenPlatz>
      {zug && <div className="sk-zug" style={{ left: zug.x, top: zug.y }}><TeilBild teil={zug.teil} /></div>}
      {/* Nur im Entwurf: Wahl der Darstellung. Fällt weg, sobald eine feststeht */}
      <section className="sp-karte sk-entwurf" aria-labelledby="sk-entwurf">
        <h3 id="sk-entwurf">Entwurf der Darstellung</h3>
        <div className="sk-entwuerfe" role="group" aria-labelledby="sk-entwurf">
          {DESIGNS.map((d) => <button key={d.wert} type="button" className={z.design === d.wert ? "an" : ""} aria-pressed={z.design === d.wert} onClick={() => onAendern("design", d.wert)}>{d.wert ? `${d.wert} ${d.name}` : d.name}</button>)}
        </div>
        <p>{DESIGNS.find((d) => d.wert === z.design)?.text}</p>
      </section>
      {z.design !== 3 && (
        <section className="sp-karte" aria-labelledby="sk-plan">
          <h3 id="sk-plan">Schaltplan</h3>
          <Schaltplan z={z} />
        </section>
      )}
    </div>
  );
}

// ---- Schaltplan: gleiche Lage wie auf dem Brett von oben
const PX = { bat: 50, a: 190, b: 330, c: 470 }, OBEN = 46, UNTEN = 206, SC = 52;
const mische = (p: number) => (p < 0.5 ? `color-mix(in srgb, #2f6bff ${Math.round((1 - 2 * p) * 100)}%, #8b94a3)` : `color-mix(in srgb, #e0301f ${Math.round((2 * p - 1) * 100)}%, #8b94a3)`);
const de = (v: number, n: number) => (Math.abs(v) < 0.5 * 10 ** -n ? 0 : v).toFixed(n).replace(".", ",");

function Schaltplan({ z }: { z: StromZustand }) {
  const e = loese(z);
  const farbe = (k: Knoten) => (z.modell === REAL ? undefined : { stroke: mische(stufe(e.v[k], z.modell === HOEHE ? z.oben : 0)) });
  const linie = (k: Knoten, x1: number, y1: number, x2: number, y2: number, key?: string) => <line key={key} className="sp-linie" style={farbe(k)} x1={x1} y1={y1} x2={x2} y2={y2} />;
  const lage: Record<PlatzNr, { x: number; y: number; senkrecht: boolean; von: Knoten; bis: Knoten; laenge: number }> = {
    1: { x: PX.a, y: OBEN, senkrecht: false, von: "A", bis: "B", laenge: 140 }, 2: { x: PX.b, y: OBEN, senkrecht: true, von: "B", bis: "M", laenge: 160 },
    3: { x: PX.b, y: OBEN, senkrecht: false, von: "B", bis: "C", laenge: 140 }, 4: { x: PX.c, y: OBEN, senkrecht: true, von: "C", bis: "M", laenge: 160 },
  };
  const wert = (p: PlatzNr) => { const t = e.platz[p]; return z.modell === GAS ? [`${de(t.i, 2)} A`] : z.modell === HOEHE ? [`${de(t.u, 1)} V`] : [`${de(t.u, 1)} V`, `${de(t.i, 2)} A`]; };
  return (
    <svg className="ct-svg sp-svg sk-plan" viewBox="0 0 560 240" role="img" aria-label={`Schaltplan: Batterie, Schalter ${z.schalter ? "geschlossen" : "offen"}, ${PLAETZE.map((p) => `Platz ${p} ${["leer", "Draht", "Lampe", "Widerstand"][teilAuf(z, p)]}`).join(", ")}`}>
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
            <text className="sk-nr" x={l.senkrecht ? l.x - 16 : l.x + m} y={l.senkrecht ? l.y + m - 40 : l.y - 26} textAnchor="middle">{p}</text>
            {z.werte && (t === LAMPE || t === WIDERSTAND) && wert(p).map((w, i, alle) => <text key={i} className="sk-wert" x={l.senkrecht ? l.x + 30 : l.x + m} y={l.senkrecht ? l.y + m + 5 + (i - (alle.length - 1) / 2) * 20 : l.y + 42 + i * 20} textAnchor={l.senkrecht ? "start" : "middle"}>{w}</text>)}
          </g>
        );
      })}
      {[[PX.b, OBEN], [PX.b, UNTEN]].map(([x, y], i) => <circle key={i} className="sp-knoten" cx={x} cy={y} r={4.5} />)}
      {z.werte && <text className="sk-wert" x={PX.bat + 30} y={150} textAnchor="start">{z.modell === HOEHE ? "6,0 V" : `${de(e.iGesamt, 2)} A`}</text>}
      {e.kurzschluss && <text className="sk-kurz" x={260} y={232} textAnchor="middle">Kurzschluss: Sicherung aus</text>}
    </svg>
  );
}
