// Oszilloskopbild zur Leiterschleife (Ablese-Modus): Raster 10 × 8 Kästchen, die Spur der Induktionsspannung, kleine Striche (Fünftel Kästchen) an den
// Mittelachsen und am linken Rand. Die Spannung steht nirgends als Zahl, nur die Angabe „x mV je Kästchen“ unter dem Bild. Geometrie in ablese.ts.
import { useMemo } from "react";
import { RichText } from "../../ui/content/richText";
import { RASTER, plateauKaestchen, spannungJeKaestchen, spannungTex, spur, zeitJeKaestchen, zeitTex } from "./ablese";
import { dauer, type InduktionZustand } from "./physik";

const DX = 56, DY = 44, M = 12;
const BREITE = RASTER.kaestenX * DX, HOEHE = RASTER.kaestenY * DY;
const MITTE_Y = M + HOEHE / 2, MITTE_X = M + BREITE / 2;
const HELL = "#8fd1ad", GITTER = "#3f7f60";

export function Raster({ z, t }: { z: InduktionZustand; t: number }) {
  const U = spannungJeKaestchen(z), T = zeitJeKaestchen(z);
  const D = dauer(z);
  const pfad = useMemo(() => {
    const px = (s: number) => M + (s / (T * RASTER.kaestenX)) * BREITE;
    const py = (k: number) => MITTE_Y - k * DY;
    // Streuung wie am echten Gerät (nur ohne Hilfslinie): leichte Welligkeit, weil die Schleife nicht ganz gleichmäßig läuft; der Mittelwert bleibt
    const welle = (s: number) => (z.ablesen === 2 ? (0.25 / RASTER.teile) * (0.7 * Math.sin((2 * Math.PI * 23 * s) / D) + 0.3 * Math.sin((2 * Math.PI * 59 * s) / D)) : 0);
    return spur(z).map(([s, k0]) => [s, k0 + welle(s)] as const).map(([s, k], i) => `${i ? "L" : "M"}${px(s).toFixed(1)} ${py(k).toFixed(1)}`).join("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [z.N, z.v, z.B, z.magnet]);
  const jetzt = M + (Math.min(t, D) / (T * RASTER.kaestenX)) * BREITE;
  const hilfe = z.ablesen === 1 ? MITTE_Y + plateauKaestchen(z) * DY : null;
  const feinY = Array.from({ length: RASTER.kaestenY * RASTER.teile + 1 }, (_, i) => i).filter((i) => i % RASTER.teile !== 0);
  const feinX = Array.from({ length: RASTER.kaestenX * RASTER.teile + 1 }, (_, i) => i).filter((i) => i % RASTER.teile !== 0);
  return (
    <figure className="in-raster" style={{ margin: 0 }}>
      {/* Skalenangabe direkt über der Kurve: gut sichtbar ohne Scrollen */}
      <figcaption className="sp-hinweis" style={{ fontWeight: 700, margin: "0 0 6px", fontSize: "1.05rem" }}>
        <RichText text={`Spannung: $${spannungTex(U)}$ je Kästchen. Zeit: $${zeitTex(T)}$ je Kästchen.`} />
      </figcaption>
      <svg viewBox={`0 0 ${BREITE + 2 * M} ${HOEHE + 2 * M}`} role="img" style={{ width: "100%", height: "auto", display: "block", maxHeight: "62vh" }}
        aria-label={`Oszilloskopbild der Induktionsspannung gegen die Zeit, Raster ${RASTER.kaestenX} mal ${RASTER.kaestenY} Kästchen. Die Höhe der Kurve liest du in Kästchen ab.`}>
        <rect x={0} y={0} width={BREITE + 2 * M} height={HOEHE + 2 * M} rx={10} fill="#0d1b14" />
        {Array.from({ length: RASTER.kaestenX + 1 }, (_, i) => <line key={"x" + i} x1={M + i * DX} x2={M + i * DX} y1={M} y2={M + HOEHE} stroke={i === RASTER.kaestenX / 2 ? HELL : GITTER} strokeWidth={i === RASTER.kaestenX / 2 ? 2 : 1.2} strokeOpacity={0.9} />)}
        {Array.from({ length: RASTER.kaestenY + 1 }, (_, i) => <line key={"y" + i} x1={M} x2={M + BREITE} y1={M + i * DY} y2={M + i * DY} stroke={i === RASTER.kaestenY / 2 ? HELL : GITTER} strokeWidth={i === RASTER.kaestenY / 2 ? 2 : 1.2} strokeOpacity={0.9} />)}
        {feinY.map((i) => {
          const y = M + (i * DY) / RASTER.teile;
          return (
            <g key={"fy" + i}>
              <line x1={MITTE_X - 6} x2={MITTE_X + 6} y1={y} y2={y} stroke={HELL} strokeWidth={1.6} />
              <line x1={M} x2={M + 8} y1={y} y2={y} stroke={HELL} strokeWidth={1.6} />
            </g>
          );
        })}
        {feinX.map((i) => <line key={"fx" + i} x1={M + (i * DX) / RASTER.teile} x2={M + (i * DX) / RASTER.teile} y1={MITTE_Y - 5} y2={MITTE_Y + 5} stroke={HELL} strokeWidth={1.6} />)}
        <defs><clipPath id="in-raster-clip"><rect x={M} y={M} width={BREITE} height={HOEHE} /></clipPath></defs>
        <g clipPath="url(#in-raster-clip)">
          {hilfe !== null && <line x1={M} x2={M + BREITE} y1={hilfe} y2={hilfe} stroke="#ffd24a" strokeWidth={1.4} strokeDasharray="5 4" />}
          <path d={pfad} fill="none" stroke="#62ffa3" strokeWidth={3.4} strokeLinejoin="round" strokeLinecap="round" />
          <line x1={jetzt} x2={jetzt} y1={M} y2={M + HOEHE} stroke="#ff5a3c" strokeWidth={1.8} strokeDasharray="4 4" />
        </g>
      </svg>
    </figure>
  );
}
