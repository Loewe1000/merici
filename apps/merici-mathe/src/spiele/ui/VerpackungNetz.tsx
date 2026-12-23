// Das Netz des fertigen Körpers: die Teilflächen liegen mit ihren Flächeninhalten auf der Schneidematte, dann falten sie sich
// zum Paket zusammen (Teil von Verpackung.tsx). Schematisch, die Längen sind an die eingestellten Maße angelehnt.
import type { CSSProperties, ReactNode } from "react";
import { mantel, teile, type Form } from "../verpackung";

/** Namen der Teilflächen in derselben Reihenfolge wie teile() */
export const TEILNAMEN: Record<Form, string[]> = {
  zylinder: ["Boden", "Deckel", "Mantel"], quader: ["Boden", "Deckel", "4 Seiten"], eimer: ["Boden", "Mantel"], kegel: ["Boden", "Mantel"],
  pyramide: ["Boden", "4 Dreiecke"], kapsel: ["Boden", "Mantel", "Halbkugel"], silo: ["Boden", "Mantel", "Kegeldeckel"], eistuete: ["Mantel", "Halbkugel"],
};

interface Teil { x: number; y: number; w: number; h: number; form: ReactNode; name?: number }

const rechteck = (w: number, h: number) => <rect x={-w / 2} y={-h / 2} width={w} height={h} />;
const kreis = (r: number) => <circle r={r} />;
/** Kreisausschnitt (abgewickelter Kegelmantel), Spitze oben */
const sektor = (s: number) => <path d={`M0 ${-s / 2} L${-s * 0.7} ${s * 0.21} A${s} ${s} 0 0 0 ${s * 0.7} ${s * 0.21} Z`} />;
/** die Halbkugel als sechs Blütenblätter */
const blaetter = (b: number, h: number) => <path d={Array.from({ length: 6 }, (_, i) => `M${-3 * b + i * b} ${h / 2} q${b / 2} ${-2 * h} ${b} 0 z`).join(" ")} />;

/** Teile untereinander und nebeneinander in Einheiten der Körpermaße */
function netz(form: Form, a: number, h: number): Teil[] {
  const u = 2 * Math.PI * a, s = mantel(form, a, h);
  const t = (x: number, y: number, w: number, hh: number, f: ReactNode, name?: number): Teil => ({ x, y, w, h: hh, form: f, name });
  switch (form) {
    case "zylinder": return [t(0, -h / 2 - a, 2 * a, 2 * a, kreis(a), 1), t(0, 0, u, h, rechteck(u, h), 2), t(0, h / 2 + a, 2 * a, 2 * a, kreis(a), 0)];
    case "eimer": return [t(0, 0, u, h, rechteck(u, h), 1), t(0, h / 2 + a, 2 * a, 2 * a, kreis(a), 0)];
    case "quader": return [
      t(0, -(h + a) / 2, a, a, rechteck(a, a), 1), t(-a, 0, a, h, rechteck(a, h)), t(0, 0, a, h, rechteck(a, h), 2),
      t(a, 0, a, h, rechteck(a, h)), t(2 * a, 0, a, h, rechteck(a, h)), t(0, (h + a) / 2, a, a, rechteck(a, a), 0)];
    case "kegel": return [t(0, 0, 1.4 * s, s, sektor(s), 1), t(0, s / 2 + a, 2 * a, 2 * a, kreis(a), 0)];
    case "pyramide": {
      const d = (dreh: number, x: number, y: number, name?: number) => t(x, y, dreh % 180 ? s : a, dreh % 180 ? a : s, <path transform={`rotate(${dreh})`} d={`M${-a / 2} ${s / 2} L0 ${-s / 2} L${a / 2} ${s / 2} Z`} />, name);
      return [t(0, 0, a, a, rechteck(a, a), 0), d(0, 0, -(a + s) / 2, 1), d(90, (a + s) / 2, 0), d(180, 0, (a + s) / 2), d(270, -(a + s) / 2, 0)];
    }
    case "kapsel": return [t(0, -h / 2 - a / 2, u, a, blaetter(u / 6, a), 2), t(0, 0, u, h, rechteck(u, h), 1), t(0, h / 2 + a, 2 * a, 2 * a, kreis(a), 0)];
    case "silo": return [t(0, -(h + s) / 2, 1.4 * s, s, sektor(s), 2), t(0, 0, u, h, rechteck(u, h), 1), t(0, h / 2 + a, 2 * a, 2 * a, kreis(a), 0)];
    case "eistuete": return [t(0, -s / 2 - a / 2, u, a, blaetter(u / 6, a), 1), t(0, 0, 1.4 * s, s, sektor(s), 0)];
  }
}

export function Netz({ form, p1, p2 }: { form: Form; p1: number; p2: number }) {
  const liste = netz(form, p1, p2);
  const flaechen = teile(form, p1, p2);
  const x0 = Math.min(...liste.map((t) => t.x - t.w / 2)), x1 = Math.max(...liste.map((t) => t.x + t.w / 2));
  const y0 = Math.min(...liste.map((t) => t.y - t.h / 2)), y1 = Math.max(...liste.map((t) => t.y + t.h / 2));
  const k = Math.min(300 / (x1 - x0), 250 / (y1 - y0));
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  return (
    <svg viewBox="0 0 340 320" className="vp-netz" aria-hidden="true">
      <rect x={4} y={4} width={332} height={312} rx={14} className="matte" />
      {liste.map((t, i) => {
        const x = 170 + (t.x - mx) * k, y = 150 + (t.y - my) * k;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <g className="falt" style={{ animationDelay: `${1.7 + i * 0.12}s`, "--dx": `${170 - x}px`, "--dy": `${170 - y}px` } as CSSProperties}>
              <g className="teil" style={{ animationDelay: `${i * 0.14}s` }}>
                <g transform={`scale(${k})`}>{t.form}</g>
                {t.name != null && <text y={5} textAnchor="middle">{TEILNAMEN[form][t.name]} {Math.round(flaechen[t.name])}</text>}
              </g>
            </g>
          </g>
        );
      })}
      <text x={170} y={303} textAnchor="middle" className="titel">Das Netz wird gefaltet</text>
    </svg>
  );
}
