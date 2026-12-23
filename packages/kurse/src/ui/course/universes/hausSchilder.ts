/**
 * Smarthaus: Orte der Schildchen. Jedes Schild sucht sich am Rand seines Geräts den Platz, an dem es weder ein anderes Schild noch ein
 * anderes Gerät verdeckt (Reihenfolge = Vorrang). Alles in Pixeln der Bühne, `x` und `y` sind die linke obere Ecke.
 */
import type { Feld } from "./hausSzene";

export interface Wunsch {
  /** Hülle des Geräts */
  geraet: Feld;
  /** Größe des Schilds */
  b: number;
  h: number;
  /** Bevorzugte Seite zuerst */
  seiten: readonly ("unten" | "oben" | "links" | "rechts")[];
  /** Weglassen, wenn kein freier Platz bleibt (Geräte, die das Level nicht braucht) */
  verzichtbar: boolean;
}

const ueberlappt = (a: Feld, b: Feld): number => Math.max(0, Math.min(a.x + a.b, b.x + b.b) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/** `frei`: Felder, die kein Schild verdecken darf (Figur, Raumschilder) */
export function ordneSchilder(wuensche: readonly Wunsch[], rahmen: Feld, frei: readonly Feld[], luft = 3): ({ x: number; y: number } | null)[] {
  const belegt: Feld[] = [...frei];
  return wuensche.map((w, i) => {
    const g = w.geraet;
    const mitteX = g.x + g.b / 2 - w.b / 2;
    const mitteY = g.y + g.h / 2 - w.h / 2;
    const orte: Feld[] = [];
    for (const seite of w.seiten) {
      const senkrecht = seite === "unten" || seite === "oben";
      // Erst mittig, dann schrittweise verschoben
      for (const schub of [0, -0.25, 0.25, -0.5, 0.5]) orte.push({
        b: w.b, h: w.h,
        x: senkrecht ? mitteX + schub * (w.b + g.b) * 0.5 : seite === "links" ? g.x - w.b - luft : g.x + g.b + luft,
        y: senkrecht ? (seite === "unten" ? g.y + g.h + luft : g.y - w.h - luft) : mitteY + schub * (w.h + g.h) * 0.5,
      });
    }
    let bester: Feld | null = null;
    let preis = Infinity;
    orte.forEach((o, k) => {
      const ort = { ...o, x: Math.max(rahmen.x, Math.min(rahmen.x + rahmen.b - o.b, o.x)), y: Math.max(rahmen.y, Math.min(rahmen.y + rahmen.h - o.h, o.y)) };
      const flaeche = w.b * w.h;
      let kosten = k * 0.012 + ueberlappt(ort, g) / flaeche * 0.7;
      for (const b of belegt) kosten += (ueberlappt({ x: ort.x - 2, y: ort.y - 2, b: ort.b + 4, h: ort.h + 4 }, b) / flaeche) * 20;
      wuensche.forEach((anderes, j) => { if (j !== i) kosten += (ueberlappt(ort, anderes.geraet) / flaeche) * (anderes.verzichtbar ? 0.04 : 2); });
      if (kosten < preis) [preis, bester] = [kosten, ort];
    });
    if (!bester || (w.verzichtbar && preis > 0.12)) return null;
    belegt.push(bester);
    return { x: Math.round((bester as Feld).x), y: Math.round((bester as Feld).y) };
  });
}
