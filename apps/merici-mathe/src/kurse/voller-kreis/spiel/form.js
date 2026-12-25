// Formen der Glasteile: wahre Gestalt für die Blüte und Skizze für die Auslage. Reine Geometrie, ohne Bild.
const G = Math.PI / 180;

/** Eckpunkte [x, y] gegen den Uhrzeigersinn, an Ecke i liegt der Innenwinkel w[i] (Grad).
    breit: gewünschte Breite zu Höhe beim allgemeinen Viereck */
export function vieleck(art, w, breit = 1) {
  const [a, b, c, d] = w.map((x) => x * G);
  if (w.length === 3) return [[0, 0], [Math.sin(c), 0], [Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a)]];
  if (art === "drachen") return [[0, 1 / Math.tan(a / 2)], [-1, 0], [0, -1 / Math.tan(c / 2)], [1, 0]];
  if (art === "trapez") {
    const g = 2 * Math.cos(a) + 0.8;
    return [[0, 0], [g, 0], [g - Math.cos(a), Math.sin(a)], [Math.cos(a), Math.sin(a)]];
  }
  if (art === "viereck") {
    // zwei Seiten an Ecke 0 vorgeben, die anderen beiden schneiden sich in Ecke 2. Gewählt wird die Form ohne zu kurze Seite
    let best = null;
    for (const q of [1, 0.9, 1.1, 0.8, 1.25, 0.65, 1.5, 0.5, 2, 0.4, 2.5]) {
      const u = [Math.cos(Math.PI - b), Math.sin(Math.PI - b)],
        v = [Math.cos(a + Math.PI + d), Math.sin(a + Math.PI + d)],
        [x, y] = [q * Math.cos(a) - 1, q * Math.sin(a)],
        det = u[1] * v[0] - u[0] * v[1],
        s = (y * v[0] - x * v[1]) / det,
        t = (u[0] * y - u[1] * x) / det;
      if (s <= 0 || t <= 0) continue;
      const p = [[0, 0], [1, 0], [1 + s * u[0], s * u[1]], [q * Math.cos(a), q * Math.sin(a)]],
        hoch = Math.min(q, s) * breit,
        guete = Math.min(1, t, hoch) / Math.max(1, t, hoch);
      if (guete > (best?.guete ?? 0)) best = { guete, p };
    }
    if (best) return best.p;
  }
  const l = { rechteck: 1.4, parallelogramm: 1.45 }[art] ?? 1,
    p = [Math.cos(a), Math.sin(a)];
  return [[0, 0], [l, 0], [l + p[0], p[1]], p];
}

/** Umriss des Blattes: Ecke e im Ursprung, eine Seite nach rechts, die andere um den Winkel w[e] weitergedreht. Fernste Ecke bei 1 */
export function blattForm(art, w, e) {
  const p = vieleck(art, w),
    n = p.length,
    [x0, y0] = p[e],
    [x1, y1] = p[(e + 1) % n],
    dreh = Math.atan2(y1 - y0, x1 - x0),
    q = Array.from({ length: n }, (_, i) => {
      const [x, y] = p[(e + i) % n],
        r = Math.hypot(x - x0, y - y0),
        f = Math.atan2(y - y0, x - x0) - dreh;
      return [r * Math.cos(f), r * Math.sin(f)];
    }),
    weit = Math.max(...q.map(([x, y]) => Math.hypot(x, y)));
  return q.map(([x, y]) => [x / weit, y / weit]);
}
/** Blatt vom Start der Partie, ohne eigenes Teil: gleichschenkliges Dreieck oder Raute */
export const startForm = (w) =>
  w <= 80 ? blattForm("gleichschenklig", [w, (180 - w) / 2, (180 - w) / 2], 0) : blattForm("raute", [w, 180 - w, w, 180 - w], 0);

/** Gezeichnete Winkel der Skizze: nur spitz, recht oder stumpf stimmt, damit Augenmaß nicht hilft */
export function skizzenWinkel(t) {
  const { art, w } = t;
  if (art === "rechteck") return w;
  if (art === "gleichseitig") return w;
  if (art === "gleichschenklig") return w[0] > 90 ? [98, 41, 41] : w[0] === 90 ? [90, 45, 45] : w[0] >= 60 ? [74, 53, 53] : [48, 66, 66];
  if (w.length === 3) {
    const folge = [0, 1, 2].sort((i, j) => w[i] - w[j]),
      groesster = w[folge[2]],
      bild = groesster > 90 ? [35, 47, 98] : groesster === 90 ? [37, 53, 90] : [56, 60, 64],
      aus = [];
    folge.forEach((i, nr) => (aus[i] = bild[nr]));
    return aus;
  }
  if (art === "drachen") return w[1] < 90 ? [130, 87, 56, 87] : w[0] > 90 ? [94, 104, 58, 104]
    : [80, 114, 52, 114];
  if (art === "trapez") return [62, 62, 118, 118];
  if (art === "viereck") return w.map((x) => 90 + (x - 90) * 0.2);
  return w.map((x) => (x < 90 ? 66 : 114));
}

/** Striche und Pfeile je Seite (Seite i geht von Ecke i zu i + 1): [Art, Anzahl, Richtung] */
export const ZEICHEN = {
  gleichschenklig: [["strich", 1], null, ["strich", 1]],
  gleichseitig: [["strich", 1], ["strich", 1], ["strich", 1]],
  raute: [["strich", 1], ["strich", 1], ["strich", 1], ["strich", 1]],
  parallelogramm: [["pfeil", 1, 1], ["pfeil", 2, 1], ["pfeil", 1, -1], ["pfeil", 2, -1]],
  drachen: [["strich", 1], ["strich", 2], ["strich", 2], ["strich", 1]],
  trapez: [["pfeil", 1, 1], ["strich", 1], ["pfeil", 1, -1], ["strich", 1]],
};
