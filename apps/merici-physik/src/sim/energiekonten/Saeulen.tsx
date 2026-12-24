// Ein Säulendiagramm der Energiekonten (Kästchen gestapelt): Anzeige der Simulation oder eigene Säulen zum Einstellen.
// Einstellen: tippen oder ziehen in der Säule, Pfeiltasten, dazu − und + unter den Diagrammen (panel.tsx). Schritt: ein halbes Kästchen.
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { KONTEN, kaestchenGenau, kaestchenText, type KontenWerte, type KontoId } from "../../content/physik/konten";

const SPALTE = 40, LUECKE = 8, KOPF = 24, FUSS = 26, RAND = 6;

export interface SaeulenProps {
  titel: string;
  konten: readonly KontoId[];
  werte: KontenWerte;
  skala: number;
  /** Konten, deren Säule „?“ zeigt */
  verdeckt?: ReadonlySet<KontoId>;
  /** eigene Säulen: Änderung melden */
  onWert?: (konto: KontoId, wert: number) => void;
  /** eigene Säulen, die fest sind */
  fest?: ReadonlySet<KontoId>;
  gewaehlt?: KontoId | null;
  onWaehlen?: (konto: KontoId) => void;
  /** Zeile unter dem Diagramm */
  fuss?: string;
}

export function Saeulen({ titel, konten, werte, skala, verdeckt, onWert, fest, gewaehlt, onWaehlen, fuss }: SaeulenProps) {
  const svg = useRef<SVGSVGElement>(null);
  const zieht = useRef<KontoId | null>(null);
  const breite = 2 * RAND + konten.length * SPALTE + (konten.length - 1) * LUECKE;
  // Höhe der Säulen passend zum freien Platz: hochkant schmal und hoch, quer niedrig, die Breite einer Säule bleibt gut zu treffen
  const [form, setForm] = useState(1.2);
  useLayoutEffect(() => {
    const el = svg.current;
    if (!el) return;
    const mess = () => { const { width, height } = el.getBoundingClientRect(); if (width > 10 && height > 10) setForm(height / width); };
    mess();
    const ro = new ResizeObserver(mess);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const HOEHE = Math.min(400, Math.max(130, Math.round(form * breite) - KOPF - FUSS));
  const kh = HOEHE / skala;
  const unten = KOPF + HOEHE;
  const wertBei = (y: number): number => {
    const m = svg.current?.getScreenCTM();
    if (!m) return 0;
    const lokal = (y - m.f) / m.d;
    return Math.min(skala, Math.max(0, Math.round(((unten - lokal) / kh) * 2) / 2));
  };
  const start = (k: KontoId) => (e: PointerEvent<SVGGElement>) => {
    if (!onWert || fest?.has(k)) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    zieht.current = k;
    onWaehlen?.(k);
    onWert(k, wertBei(e.clientY));
  };
  const zug = (k: KontoId) => (e: PointerEvent<SVGGElement>) => { if (zieht.current === k) onWert?.(k, wertBei(e.clientY)); };
  const ende = () => { zieht.current = null; };
  const taste = (k: KontoId) => (e: KeyboardEvent<SVGGElement>) => {
    if (!onWert || fest?.has(k)) return;
    const d = e.key === "ArrowUp" || e.key === "ArrowRight" ? 0.5 : e.key === "ArrowDown" || e.key === "ArrowLeft" ? -0.5 : 0;
    if (!d) return;
    e.preventDefault();
    onWert(k, Math.min(skala, Math.max(0, (werte[k] ?? 0) + d)));
  };
  return (
    <figure className={"ek-saeulen" + (onWert ? " eigene" : "")} style={{ flexGrow: konten.length }}>
      <figcaption>{titel}</figcaption>
      <svg ref={svg} viewBox={`0 0 ${breite} ${unten + FUSS}`} role="group" aria-label={titel} style={{ maxWidth: konten.length * 80 }}>
        {konten.map((k, i) => {
          const x = RAND + i * (SPALTE + LUECKE), w = werte[k] ?? 0, info = KONTEN[k], zu = !!verdeckt?.has(k);
          const stell = !!onWert && !fest?.has(k);
          const hoch = Math.min(w, skala) * kh;
          return (
            <g
              key={k} className={"ek-saeule" + (stell ? " stellbar" : "") + (gewaehlt === k ? " gewaehlt" : "")}
              {...(stell
                ? { role: "slider", tabIndex: 0, "aria-label": `${titel}: ${info.name}`, "aria-valuemin": 0, "aria-valuemax": skala, "aria-valuenow": w, "aria-valuetext": `${kaestchenText(w)} Kästchen`, onPointerDown: start(k), onPointerMove: zug(k), onPointerUp: ende, onPointerCancel: ende, onKeyDown: taste(k), onFocus: () => onWaehlen?.(k) }
                : { role: "img", "aria-label": zu ? `${info.name}: verdeckt` : `${info.name}: ${kaestchenText(w)} Kästchen` })}
            >
              <rect className="ek-feld" x={x} y={KOPF} width={SPALTE} height={HOEHE} />
              {zu
                ? <text className="ek-frage" x={x + SPALTE / 2} y={KOPF + HOEHE / 2 + 10}>?</text>
                : <rect x={x} y={unten - hoch} width={SPALTE} height={hoch} fill={info.hell} stroke={info.farbe} strokeWidth={hoch > 0 ? 2 : 0} />}
              {!zu && Array.from({ length: skala - 1 }, (_, n) => <line key={n} className="ek-linie" x1={x} x2={x + SPALTE} y1={unten - (n + 1) * kh} y2={unten - (n + 1) * kh} />)}
              {stell && <rect className="ek-griff" x={x + 8} y={unten - hoch - 3} width={SPALTE - 16} height={6} rx={3} />}
              {!zu && <text className="ek-zahl" x={x + SPALTE / 2} y={KOPF - 7}>{onWert ? kaestchenText(w) : kaestchenGenau(w)}</text>}
              <text className="ek-buchstabe" x={x + SPALTE / 2} y={unten + 20}>{k}</text>
            </g>
          );
        })}
      </svg>
      {fuss !== undefined && <p className="ek-fuss">{fuss}</p>}
    </figure>
  );
}
