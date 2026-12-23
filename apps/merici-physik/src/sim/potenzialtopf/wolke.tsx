// Nachweise als Punktwolke: Orte aus der Rechnung, auf eine Leinwand gezeichnet, mit dem Finger oder der Maus drehbar (ohne three.js).
import { useEffect, useRef, useState } from "react";

export type Punkt3 = readonly [number, number, number];

export function Wolke({ punkte, halb, kasten, titel, drehbar = true, gross = false }: {
  /** Orte, Koordinaten von −halb bis +halb; z zeigt nach oben */
  punkte: readonly Punkt3[];
  halb: number;
  /** Kanten eines Würfels um den Ursprung zeichnen */
  kasten?: boolean;
  titel: string;
  drehbar?: boolean;
  /** größere Punkte und eine Mindesthöhe, damit wenige Punkte erkennbar bleiben */
  gross?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [winkel, setWinkel] = useState(drehbar ? 0.55 : 0);
  const zug = useRef<{ x: number; w: number } | null>(null);
  const kippen = drehbar ? 0.32 : 0;

  useEffect(() => {
    const c = ref.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    const B = c.width, M = B / 2, mass = (M * 0.92) / (halb * (kasten ? 1.5 : 1));
    const cw = Math.cos(winkel), sw = Math.sin(winkel), ck = Math.cos(kippen), sk = Math.sin(kippen);
    const lage = ([x, y, z]: Punkt3): [number, number, number] => {
      const x1 = x * cw - y * sw, y1 = x * sw + y * cw;
      return [M + x1 * mass, M - (z * ck - y1 * sk) * mass, y1 * ck + z * sk];
    };
    g.fillStyle = "#0d1420";
    g.fillRect(0, 0, B, B);
    if (kasten) {
      g.strokeStyle = "#7d8da1";
      g.lineWidth = 2;
      const e = [-halb, halb];
      for (const a of e) for (const b of e) {
        for (const [p, q] of [[[-halb, a, b], [halb, a, b]], [[a, -halb, b], [a, halb, b]], [[a, b, -halb], [a, b, halb]]] as [Punkt3, Punkt3][]) {
          const [x1, y1] = lage(p), [x2, y2] = lage(q);
          g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        }
      }
    }
    for (const p of punkte) {
      const [x, y, tiefe] = lage(p);
      const h = Math.max(0, Math.min(1, 0.5 - tiefe / (2.4 * halb)));
      g.fillStyle = `rgba(${Math.round(130 + 125 * h)}, ${Math.round(190 + 60 * h)}, 255, ${(0.35 + 0.55 * h).toFixed(2)})`;
      g.beginPath(); g.arc(x, y, (1.6 + 1.4 * h) * (gross ? 1.6 : 1), 0, 2 * Math.PI); g.fill();
    }
    // Kern bzw. Mitte
    if (!kasten) { g.fillStyle = "#ffb000"; g.beginPath(); g.arc(M, M, 5, 0, 2 * Math.PI); g.fill(); }
  }, [punkte, halb, kasten, winkel, kippen, gross]);

  return (
    <canvas
      ref={ref} width={640} height={640} className="sp-leinwand" role="img" aria-label={titel}
      style={{ width: "100%", maxHeight: "22rem", minHeight: gross ? "15rem" : undefined, objectFit: "contain", display: "block", margin: "0 auto", touchAction: drehbar ? "none" : "auto", cursor: drehbar ? "grab" : "default" }}
      onPointerDown={(e) => { if (!drehbar) return; e.currentTarget.setPointerCapture(e.pointerId); zug.current = { x: e.clientX, w: winkel }; }}
      onPointerMove={(e) => { if (zug.current) setWinkel(zug.current.w + (e.clientX - zug.current.x) / 90); }}
      onPointerUp={() => { zug.current = null; }}
      onPointerCancel={() => { zug.current = null; }}
    />
  );
}
