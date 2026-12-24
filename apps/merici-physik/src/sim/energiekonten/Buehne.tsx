// Bild einer Szene der Energiekonten: für die Hauptfläche der Level (panel.tsx) und das Erklär-Level (erklaer.tsx).
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Sim } from "../../content/physik/sims";
import { markenOrte, zeichneSzene } from "../../ui/content/bewegung/draw";
import { lageText } from "./def";
import { SCHRITT, SZENEN_LISTE, aufAnfang, baueSim, type EkZustand } from "./physik";

const GANZ = { x0: 0, y0: 0, x1: 1200, y1: 700 };

/** Zeichenfläche: führt eine eigene Szene bis zur gewünschten Lage nach (rückwärts: neu vom Start) und zeichnet sie eingepasst */
export function Buehne({ z, kennung, tick, aktiv, waerme, still, ohneMarken = false, onStelle, erreichbar }: { z: EkZustand; kennung: string; tick: number; aktiv: number; waerme: boolean; still: boolean; /** ohne die Schilder A, B, C (B ist sonst leicht mit dem Konto B zu verwechseln) */ ohneMarken?: boolean; onStelle: (i: number) => void; erreichbar: (i: number) => boolean }) {
  const rahmenEl = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [groesse, setGroesse] = useState({ b: 0, h: 0 });
  const stand = useRef<{ sim: Sim; n: number } | null>(null);
  // Der Kasten der Murmelbahn ändert nur das Bild, nicht die Fahrt
  const sim = useMemo(() => { const s = baueSim(z); s.heizAn = z.umgebung; stand.current = { sim: s, n: 0 }; return s; }, [kennung, z.sockel]); // eslint-disable-line react-hooks/exhaustive-deps
  const r = sim.rahmen ?? GANZ;
  const orte = useMemo(() => markenOrte(sim), [sim]);
  useLayoutEffect(() => {
    const el = rahmenEl.current;
    if (!el) return;
    const mess = () => {
      const verh = (r.x1 - r.x0) / (r.y1 - r.y0);
      const b = Math.min(el.clientWidth, el.clientHeight * verh);
      setGroesse({ b: Math.floor(b), h: Math.floor(b / verh) });
    };
    mess();
    const ro = new ResizeObserver(mess);
    ro.observe(el);
    return () => ro.disconnect();
  }, [r]);
  useLayoutEffect(() => {
    const c = canvas.current, s = stand.current;
    if (!c || !s || groesse.b < 2) return;
    const schritte = tick - s.n;
    if (tick < s.n) { aufAnfang(s.sim); s.n = 0; }
    while (s.n < tick) { s.sim.schritt(SCHRITT, true); s.n++; }
    // Wärme breitet sich nur beim Abspielen aus, nicht beim Springen
    if (z.umgebung && schritte > 0 && schritte < 30) s.sim.waerme.schritt(schritte * SCHRITT);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const b = Math.round(groesse.b * dpr), h = Math.round(groesse.h * dpr);
    if (c.width !== b || c.height !== h) { c.width = b; c.height = h; }
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const k = b / (r.x1 - r.x0);
    ctx.setTransform(k, 0, 0, k, -r.x0 * k, -r.y0 * k);
    zeichneSzene(ctx, s.sim, { aktiv, waermebild: waerme, bahn: !still, marken: !ohneMarken, legende: false, rahmen: r });
  }, [sim, tick, groesse, aktiv, waerme, still, ohneMarken, r, z.umgebung]);
  return (
    <div className="ek-buehne" ref={rahmenEl}>
      <div className="ek-bild" style={{ width: groesse.b, height: groesse.h }}>
        <canvas ref={canvas} role="img" aria-label={`${SZENEN_LISTE[z.szene]!.name}, ${lageText({ ...z, tick })}`} />
        {!still && orte.map((o, i) => erreichbar(i) && (
          <button key={i} type="button" className="ek-stelle" aria-label={`Zu Stelle ${sim.marken[i]!.name}`} title={`Zu Stelle ${sim.marken[i]!.name}`} style={{ left: `${((o.x - r.x0) / (r.x1 - r.x0)) * 100}%`, top: `${((o.y - r.y0) / (r.y1 - r.y0)) * 100}%` }} onClick={() => onStelle(i)} />
        ))}
      </div>
    </div>
  );
}
