// Punkte in der Ebene, ohne Oberfläche: Ausschnitt, Einrasten auf den nächsten erlaubten Punkt, Schritte mit den Pfeiltasten.
// x nach rechts, y nach oben, in Kästchen; erlaubte Punkte dürfen Kommazahlen sein (Schnittpunkte, Randmarken). Die Ansicht dazu: ui/knobel/Ebene.tsx.

export type Punkt = readonly [x: number, y: number];
/** Ausschnitt in Kästchen; rand = Platz außen herum (Standard 0,5) */
export interface Ausschnitt { xMin: number; xMax: number; yMin: number; yMax: number; rand?: number }
/** Wo Punkte liegen dürfen: eine Liste oder ein Gitter (schritt 1 = jede Kreuzung, 0.5 = auch Mitten); ausser = dort nicht */
export type Erlaubt = readonly Punkt[] | { gitter: number; ausser?: (p: Punkt) => boolean };

export const abstand = (a: Punkt, b: Punkt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const gleicherPunkt = (a: Punkt | null | undefined, b: Punkt | null | undefined): boolean => !!a && !!b && Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
const rund = (x: number): number => Math.round(x * 1e6) / 1e6 || 0;
const drin = (f: Ausschnitt, [x, y]: Punkt): boolean => x >= f.xMin - 1e-9 && x <= f.xMax + 1e-9 && y >= f.yMin - 1e-9 && y <= f.yMax + 1e-9;

/** Kästchen ↔ Zeichnung (viewBox): in der Zeichnung zeigt y nach unten, 1 Einheit = 1 Kästchen */
export const zeichenflaeche = (f: Ausschnitt) => {
  const rand = f.rand ?? 0.5, breite = f.xMax - f.xMin + 2 * rand, hoehe = f.yMax - f.yMin + 2 * rand;
  return {
    breite, hoehe, viewBox: `${f.xMin - rand} ${-f.yMax - rand} ${breite} ${hoehe}`,
    hin: ([x, y]: Punkt): Punkt => [x, -y || 0],
    her: ([x, y]: Punkt): Punkt => [x, -y || 0],
  };
};

/** nächster erlaubter Punkt; hoechstens = so weit darf er weg sein (in Kästchen), sonst null */
export function einrasten(f: Ausschnitt, erlaubt: Erlaubt, ziel: Punkt, hoechstens = Infinity): Punkt | null {
  let beste: Punkt | null = null, weit = hoechstens + 1e-9;
  const nimm = (p: Punkt) => { const d = abstand(p, ziel); if (d < weit && drin(f, p)) { weit = d; beste = p; } };
  if ("gitter" in erlaubt) {
    // nur die Kreuzungen rundherum ansehen; mit ausser notfalls weiter außen suchen
    const s = erlaubt.gitter, cx = Math.round(ziel[0] / s), cy = Math.round(ziel[1] / s);
    for (let ring = 0; ring <= (erlaubt.ausser ? 6 : 2) && (beste === null || ring <= 1); ring++) for (let i = -ring; i <= ring; i++) for (let j = -ring; j <= ring; j++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue;
      const p: Punkt = [rund((cx + i) * s), rund((cy + j) * s)];
      if (!erlaubt.ausser?.(p)) nimm(p);
    }
  } else for (const p of erlaubt) nimm(p);
  return beste;
}

/** Alle erlaubten Punkte im Ausschnitt */
export function allePunkte(f: Ausschnitt, erlaubt: Erlaubt): Punkt[] {
  if (!("gitter" in erlaubt)) return erlaubt.filter((p) => drin(f, p));
  const out: Punkt[] = [], s = erlaubt.gitter;
  for (let y = Math.ceil(f.yMax / s - 1e-9); y >= f.yMin / s - 1e-9; y--) for (let x = Math.ceil(f.xMin / s - 1e-9); x <= f.xMax / s + 1e-9; x++) {
    const p: Punkt = [rund(x * s), rund(y * s)];
    if (drin(f, p) && !erlaubt.ausser?.(p)) out.push(p);
  }
  return out;
}

/** Pfeiltaste: der nächste erlaubte Punkt in dieser Richtung ([1, 0] = rechts, [0, 1] = oben). Liegt keiner dort, bleibt der Ring stehen. */
export function schrittZu(f: Ausschnitt, erlaubt: Erlaubt, von: Punkt, richtung: Punkt): Punkt {
  let beste = von, gut = Infinity;
  for (const p of allePunkte(f, erlaubt)) {
    const dx = p[0] - von[0], dy = p[1] - von[1], vor = dx * richtung[0] + dy * richtung[1], quer = Math.abs(dx * richtung[1] - dy * richtung[0]);
    // seitliche Abweichung zählt doppelt; mehr als 60 Grad daneben zählt nicht
    if (vor > 1e-9 && quer <= vor * 1.75) { const mass = vor + 2 * quer; if (mass < gut - 1e-9) { gut = mass; beste = p; } }
  }
  return beste;
}
