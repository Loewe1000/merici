// Das Formelbild nach dem Aufklappen: Falzlinien g und h, zu jedem ein Paar aus Punkt und Bildpunkt, Zentrum Z.
// Sucht für alle Namen freie Plätze. Nur Rechnung, gemalt wird in zeichnung.js.
import { N, kaestchen, pack, seite } from "./regeln.js";

export const NAME = ["g", "h"];
const LOCH = 0.36,
  HOCH = 0.28, // halbe Höhe eines Namensschilds
  selbe = (a, b) => a[0] === b[0] && a[1] === b[1],
  weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Wie sehr stört ein Schild der halben Breite b bei p? 0 = freier Platz */
function stoert(p, b, hier) {
  const frei = (q) => Math.hypot(Math.max(0, Math.abs(q[0] - p[0]) - b), Math.max(0, Math.abs(q[1] - p[1]) - HOCH));
  let summe = 0;
  for (const { q, r } of hier.kreise) summe += Math.max(0, r + 0.03 - frei(q)) * 3;
  for (const [a, z] of hier.strecken) {
    const n = Math.ceil(weit(a, z) / 0.12);
    let d = 1;
    for (let i = 0; i <= n; i++) d = Math.min(d, frei([a[0] + ((z[0] - a[0]) * i) / n, a[1] + ((z[1] - a[1]) * i) / n]));
    summe += Math.max(0, 0.07 - d) * 12;
  }
  for (const s of hier.schilder) if (Math.abs(s.p[0] - p[0]) < b + s.b + 0.05 && Math.abs(s.p[1] - p[1]) < 2 * HOCH + 0.05) summe += 2;
  return summe + p.reduce((s, z) => s + Math.max(0, 0.45 - z, z - N - 0.55), 0) * 5;
}
/** Bester Platz rund um p, am liebsten in Richtung zu */
function platz(p, b, hier, zu, radien = [0.66, 0.8, 0.95]) {
  let best = null;
  const l = Math.hypot(...zu) || 1;
  for (const r of radien)
    for (let i = 0; i < 24; i++) {
      const w = (i / 24) * Math.PI * 2,
        q = [p[0] + Math.cos(w) * (r + b - HOCH), p[1] + Math.sin(w) * r],
        s = stoert(q, b, hier),
        wert = s + (r - radien[0]) * 0.4 + (1 - (Math.cos(w) * zu[0] + Math.sin(w) * zu[1]) / l) * 0.05;
      if (!best || wert < best.wert) best = { p: q, b, wert, s };
    }
  return best;
}

/** Falzlinien auf dem offenen Blatt mit Platz für ihren Namen am Rand */
export function achsen(knicke, hier) {
  return knicke.map((teile, i) => {
    const rand = teile.flat().filter(([x, y]) => x > N + 0.4 || y > N + 0.4 || x < 0.6 || y < 0.6),
      ort = (rand.length ? rand : [teile[0][0]])
        .map((p) => p.map((z) => Math.min(N + 0.42, Math.max(0.58, z))))
        .map((p) => ({
          p,
          b: 0.24,
          wert: stoert(p, 0.24, { ...hier, strecken: hier.strecken.filter((s) => s.i !== i) }) - (p[1] * 1.1 + p[0]) * 0.02,
        }))
        .sort((a, b) => a.wert - b.wert)[0];
    hier.schilder.push(ort);
    return { name: NAME[i], teile, ort: ort.p };
  });
}
/** Was auf dem Blatt nicht verdeckt werden soll */
export function belegt(pa, knicke, mitKlecksen) {
  const voll = [...pa.loecher].map((i) => ({ q: kaestchen(i), r: LOCH }));
  for (const q of [...pa.lage.sterne, ...(mitKlecksen ? pa.lage.kleckse : [])]) voll.push({ q, r: LOCH });
  return { kreise: voll, strecken: knicke.flatMap((teile, i) => teile.map((s) => Object.assign([...s], { i }))), schilder: [] };
}

/** Strecken a–b mit Platz für ihre Längen t: [{ a, b, t }] → dazu ort */
export function masse(liste, hier) {
  hier.strecken.push(...liste.map(({ a, b }) => [a, b]));
  return liste.map((l) => {
    const m = [(l.a[0] + l.b[0]) / 2, (l.a[1] + l.b[1]) / 2],
      p = platz(m, 0.16 + l.t.length * 0.1, hier, [0.3, 1], [0.42, 0.55, 0.7]);
    hier.schilder.push(p);
    return { ...l, ort: p.p };
  });
}

/** Schnittpunkt zweier Falze im rechten Winkel, wenn das ganze Lochbild punktsymmetrisch dazu ist */
function zentrum(pa) {
  const [g, h] = pack(pa).falze;
  if (!h || !["sw", "ws", "da", "ad"].includes(g.art + h.art)) return null;
  const d = g.art === "s" || g.art === "d" ? g : h,
    a = d === g ? h : g,
    z = d.art === "s" ? [d.c + 0.5, a.c + 0.5] : [(a.c - d.c) / 2, (a.c + d.c) / 2],
    alle = [...pa.loecher].map(kaestchen);
  return alle.every(([x, y]) => alle.some((p) => p[0] === 2 * z[0] - x && p[1] === 2 * z[1] - y)) ? z : null;
}
/** Alle Paare zum Falz i mit Plätzen für ihre Namen, die besten zuerst. benutzt: Kästchen, die schon ein Paar zeigen */
function paareZu(pa, i, hier, benutzt = []) {
  const f = pack(pa).falze[i],
    vor = pa.packs[i].wo,
    nach = pa.packs[i + 1].wo,
    aus = [];
  for (const a of pa.loecher)
    for (const b of pa.loecher) {
      let [A, B] = [kaestchen(a), kaestchen(b)];
      if (a === b || !selbe(nach[a], nach[b]) || !selbe(vor[a], A) || !selbe(vor[b], B) || seite(f, A) * f.klappt > 0) continue;
      if (A[0] > B[0] || (A[0] === B[0] && A[1] > B[1])) [A, B] = [B, A]; // P links oder unten
      const d = weit(A, B),
        m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2],
        dazu = {
          kreise: [...hier.kreise, { q: m, r: 0.45 }],
          strecken: [...hier.strecken, [A, B]],
          schilder: [...hier.schilder],
        },
        p = platz(A, 0.26, dazu, [A[0] - m[0], A[1] - m[1]]);
      dazu.schilder.push(p);
      const q = platz(B, 0.35, dazu, [B[0] - m[0], B[1] - m[1]]);
      dazu.schilder.push(q);
      const eng = p.s + q.s,
        doppelt = benutzt.some((o) => selbe(o, A) || selbe(o, B)),
        wert = -Math.abs(d - 3.6) - (doppelt ? 4 : 0) - (d < 1.6 ? 3 : 0) - eng * 8;
      // kein freier Platz: Strecke und rechter Winkel genügen
      aus.push({ a: A, b: B, f, wert, namen: eng > 0.3 && i ? null : [p.p, q.p], hier: dazu });
    }
  return aus.sort((g, h) => h.wert - g.wert).slice(0, 6);
}
/** { achsen, paare: [{ a, b, f, namen (Plätze oder null) } oder null], z: { p, ort } oder null } */
export function formelbild(pa, knicke) {
  let hier = belegt(pa, knicke);
  const z = zentrum(pa);
  if (z) hier.kreise.push({ q: z, r: 0.12 });
  const zwei = knicke.length > 1,
    erste = paareZu(pa, 0, hier),
    wahl = (erste.length ? erste : [null])
      .map((g) => ({ g, h: (zwei && paareZu(pa, 1, g?.hier ?? hier, g ? [g.a, g.b] : [])[0]) || null }))
      .sort((x, y) => (y.g?.wert ?? 0) + (y.h?.wert ?? -9) - (x.g?.wert ?? 0) - (x.h?.wert ?? -9))[0],
    paare = zwei ? [wahl.g, wahl.h] : [wahl.g];
  if (wahl.h && !wahl.h.namen) wahl.h.hier.schilder.splice(-2);
  hier = wahl.h?.hier ?? wahl.g?.hier ?? hier;
  const ort = z && platz(z, 0.26, hier, [1, 1]);
  if (ort) hier.schilder.push(ort);
  return { paare, z: z && { p: z, ort: ort.p }, achsen: achsen(knicke, hier) };
}
