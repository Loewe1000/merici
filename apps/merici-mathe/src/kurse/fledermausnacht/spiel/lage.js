// Lage einer Karte im Bild: Plätze, Wege mit wahrer Länge und die Standorte der Bauwerke. Ohne DOM und three.js, die Szene und der Test benutzen
// dieselben Punkte. Einheit ist etwa eine Kartenbreite durch 14, x nach rechts, y nach vorn.
import { MITTE } from "./karten.js";

/** Bauwerke im Bild: Halbe Breite links und rechts, Höhe nach hinten, Tiefe nach vorn und Abstand vom Platz */
const BAUWERK = {
  hoehle: [1.5, 1.58, 1.75, 0.4, 1.3], laterne: [0.75, 0.42, 1, 0.15, 1], muehle: [0.7, 0.7, 1.35, 0.45, 1], teich: [0.9, 0.9, 0.7, 0.55, 1.15],
  eiche: [0.68, 0.68, 1.35, 0.2, 1], zelt: [0.9, 0.62, 0.75, 0.45, 1.1], pilze: [0.65, 0.65, 0.95, 0.35, 1], kirche: [0.5, 0.75, 1.35, 0.25, 1.05],
  scheuche: [0.58, 0.58, 1.05, 0.3, 1], heu: [0.68, 0.8, 0.9, 0.3, 1.15], beere: [0.55, 0.55, 0.6, 0.4, 0.05],
};
const N = 40, // Stücke je Weg
  weich = (t) => ((t = Math.max(0, Math.min(1, t))), t * t * (3 - 2 * t)),
  weite = (p, q) => Math.sqrt((p.x - q.x) ** 2 + (p.y - q.y) ** 2); // viel schneller als Math.hypot

/** Mittellinie eines Wegs: `wellen` halbe Schwingungen mit Ausschlag a um die Luftlinie, an den Plätzen läuft sie gerade ein */
function kurve(p, q, a, wellen) {
  const c = weite(p, q),
    nx = -(q.y - p.y) / c,
    ny = (q.x - p.x) / c,
    ruhig = 0.3 / c; // auf der Platte noch gerade
  return Array.from({ length: N + 1 }, (_, i) => {
    const t = i / N,
      s = (t - ruhig) / (1 - 2 * ruhig),
      v = s <= 0 || s >= 1 ? 0 : a * Math.sin(wellen * Math.PI * s) * weich(s / 0.3) * weich((1 - s) / 0.3);
    return { x: p.x + (q.x - p.x) * t + nx * v, y: p.y + (q.y - p.y) * t + ny * v };
  });
}
export const laenge = (punkte) => punkte.reduce((s, p, i) => (i ? s + weite(p, punkte[i - 1]) : 0), 0);
/** Weg von p nach q, dessen Mittellinie genau `soll` lang ist: Der Ausschlag wird gesucht. seite: 1 oder −1 */
function wegkurve(p, q, soll, wellen, seite) {
  let kurz = 0,
    weit = 3;
  for (let i = 0; i < 14; i++) {
    const a = (kurz + weit) / 2;
    if (laenge(kurve(p, q, a, wellen)) < soll) kurz = a;
    else weit = a;
  }
  return { punkte: kurve(p, q, kurz * seite, wellen), ausschlag: kurz };
}

/** Bildeinheiten je Hundertstel Kilometer: so klein wie möglich, der gestreckteste Weg ist fast gerade */
const massstab = (k, orte) => 1.012 * Math.max(...k.wege.map((w) => weite(orte[w.von], orte[w.nach]) / w.d));

const FORMEN = [1, 2, 3, 4].flatMap((wellen) => [1, -1].map((seite) => [wellen, seite]));
/** Rechteck eines Bauwerks im Bild, das in Richtung v (Bogenmaß) neben dem Platz p steht */
function flaeche(platz, p, v, mehr = 0) {
  const [links, rechts, hoch, tief, nah] = BAUWERK[platz],
    weit = nah + mehr,
    x = p.x + Math.cos(v) * weit,
    y = p.y + Math.sin(v) * weit * 0.85;
  return { x, y, x0: x - links, x1: x + rechts, y0: y - hoch, y1: y + tief };
}
const drin = (p, f, rand = 0) => p.x > f.x0 - rand && p.x < f.x1 + rand && p.y > f.y0 - rand && p.y < f.y1 + rand;

/**
 * Lage der Karte k, hoch = Hochformat, flach: so viel niedriger wird sie gezeichnet, damit sie ins Bild passt (1 bis 0,85). Gibt zurück:
 * mass (Einheiten je Hundertstel km), orte [{ x, y, haus: { x, y, x0, x1, y0, y1 } }], wege [{ punkte }],
 * enge (0 = alles frei: Wege, Plätze und Bauwerke halten Abstand)
 */
export function lage(k, hoch = false, flach = 1) {
  const kopf = k.orte[0].x > MITTE.x + 0.6 ? -1 : 1, // hochkant liegt die Höhle immer oben
    orte = k.orte.map((o) => (hoch ? { x: o.z - MITTE.z, y: (o.x - MITTE.x) * kopf * flach } : { x: o.x - MITTE.x, y: (o.z - MITTE.z) * flach })),
    mass = massstab(k, orte),
    B = Math.max(...orte.map((o) => Math.abs(o.x))),
    H = Math.max(...orte.map((o) => Math.abs(o.y))),
    // Zu jedem Weg alle Schwünge, die auf seine Länge kommen
    formen = k.wege.map((w) => FORMEN.map(([wellen, seite]) => {
      const f = wegkurve(orte[w.von], orte[w.nach], w.d * mass, wellen, seite),
        enden = [orte[w.von], orte[w.nach]];
      let kosten = wellen * 0.12 + f.ausschlag * (wellen > 1 ? 0.5 : 0.8);
      // scharfe Kehren sehen nicht nach Weg aus
      const c = weite(...enden);
      kosten += Math.max(0, (f.ausschlag * wellen) / c - 0.62) * 9;
      for (const p of f.punkte) {
        kosten += Math.max(0, Math.abs(p.x) - B - 0.55) * 2 + Math.max(0, Math.abs(p.y) - H - 0.5) * 2;
        for (const o of orte) if (!enden.includes(o)) kosten += Math.max(0, 1.12 - weite(p, o)) * 6;
      }
      const [xs, ys] = ["x", "y"].map((c) => f.punkte.map((p) => p[c]));
      return { ...f, kosten, kasten: { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) } };
    })),
    // Störung zweier Wege: zu nah, oder sie kreuzen sich
    paar = new Map(),
    stoerung = (i, a, j, b) => {
      if (i > j) [i, a, j, b] = [j, b, i, a];
      const n = ((i * 32 + j) * 8 + a) * 8 + b;
      const [e, f] = [formen[i][a].kasten, formen[j][b].kasten]; // weit auseinander: nichts zu rechnen
      if (e.x0 - f.x1 > 0.95 || f.x0 - e.x1 > 0.95 || e.y0 - f.y1 > 0.95 || f.y0 - e.y1 > 0.95) return 0;
      if (!paar.has(n)) {
        const [v, w] = [k.wege[i], k.wege[j]],
          g = [v.von, v.nach].find((x) => x === w.von || x === w.nach),
          mitte = g === undefined ? null : orte[g];
        let s = 0;
        for (let n = 0; n <= N; n += 2) {
          const p = formen[i][a].punkte[n],
            r = mitte ? weite(p, mitte) : 9,
            soll = mitte ? Math.min(0.8, Math.max(0, r - 0.62) * 0.9) : 0.95;
          let d = 9;
          for (let e = 0; e <= N; e += 2) d = Math.min(d, weite(p, formen[j][b].punkte[e]));
          s += Math.max(0, soll - d) * 10;
        }
        paar.set(n, s);
      }
      return paar.get(n);
    };
  const wahl = k.wege.map(() => 0),
    // Der Strauch steht auf seinem Platz, die Wege dorthin enden an ihm
    ausserhalb = (p, o) => weite(p, orte[o]) > (k.orte[o].platz === "beere" ? 0.95 : 0.6),
    haus = orte.map(() => null),
    verdeckt = (i, a) => haus.reduce((s, h, o) => s + (h ? formen[i][a].punkte.reduce((x, p) =>
      x + (drin(p, h, 0.12) && ausserhalb(p, o) ? 1.1 : 0), 0) : 0), 0),
    wegKosten = (i, a) => formen[i][a].kosten + verdeckt(i, a) + k.wege.reduce((s, _, j) => (j === i ? s : s + stoerung(i, a, j, wahl[j])), 0);
  function richteWege() {
    for (let r = 0; r < 6; r++) {
      let neu = false;
      k.wege.forEach((_, i) => {
        let best = wahl[i],
          wert = wegKosten(i, best);
        for (let a = 0; a < FORMEN.length; a++) {
          const x = wegKosten(i, a);
          if (x < wert - 1e-6) (wert = x), (best = a), (neu = true);
        }
        wahl[i] = best;
      });
      if (!neu) break;
    }
  }
  /** Bauwerke stehen nicht ineinander: gemeinsame Fläche samt etwas Luft */
  const ueberlappt = (f, h, luft = 0) => Math.max(0, Math.min(f.x1, h.x1) - Math.max(f.x0, h.x0) + luft)
    * Math.max(0, Math.min(f.y1, h.y1) - Math.max(f.y0, h.y0) + luft);
  const hausKosten = (o, f, v) => {
    let s = Math.sin(v) * 1.2 + 1.2; // lieber hinter dem Platz als davor
    k.wege.forEach((_, i) => {
      for (const p of formen[i][wahl[i]].punkte) if (drin(p, f, 0.12) && ausserhalb(p, o)) s += 1.1;
    });
    orte.forEach((q, j) => {
      const x = Math.max(f.x0, Math.min(f.x1, q.x)),
        y = Math.max(f.y0, Math.min(f.y1, q.y)),
        d = Math.sqrt(((q.x - x) / 0.75) ** 2 + ((q.y - y) / 0.62) ** 2);
      s += j === o ? Math.max(0, 0.85 - d) * 7 : Math.max(0, 1 - d) * 9;
      const h = haus[j];
      if (j !== o && h)
        s += ueberlappt(f, h, 0.12) * 14;
    });
    // Rand des Bilds: hinten ist Platz für ein Dach, vorn fast keiner
    return s + Math.max(0, Math.abs(f.x) - B - 0.95) * 5 + Math.max(0, f.y - H - 0.45) * 8 + Math.max(0, -f.y - H - (o ? 1 : 1.2)) * 5;
  };
  function richteHaeuser() {
    orte.forEach((p, o) => {
      const platz = o ? k.orte[o].platz : "hoehle";
      let best = null;
      for (let i = 0; i < 48; i++) {
        const v = (i / 24 - 1) * Math.PI;
        for (const mehr of [0, 0.2, 0.4, 0.6]) {
          const f = flaeche(platz, p, v, mehr),
            wert = platz === "beere" ? 0 : hausKosten(o, f, v) + mehr;
          if (!best || wert < best.wert) best = { ...f, wert };
        }
      }
      haus[o] = best;
    });
  }
  richteWege();
  for (let r = 0; r < 3; r++) richteHaeuser(), richteWege();
  // Was übrig bleibt, ist Enge, die man sähe
  let enge = 0;
  k.wege.forEach((_, i) => {
    enge += verdeckt(i, wahl[i]) + Math.max(0, formen[i][wahl[i]].kosten - 1.5);
    for (let j = i + 1; j < k.wege.length; j++) enge += stoerung(i, wahl[i], j, wahl[j]);
  });
  haus.forEach((f, i) => haus.slice(i + 1).forEach((h) => (enge += ueberlappt(f, h) * 5)));
  orte.forEach((o, i) => (o.haus = haus[i]));
  return { mass, orte, wege: k.wege.map((_, i) => ({ punkte: formen[i][wahl[i]].punkte })), enge };
}
