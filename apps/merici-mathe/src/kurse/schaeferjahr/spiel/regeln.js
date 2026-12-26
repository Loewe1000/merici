// Regeln des Schäferjahrs, ohne Bild und Bedienung.
//
// lage: { b, h (Wiese in m), wand: { oben|unten|links|rechts: [von, bis] }, hindernis: [{ art: "fels"|"teich", x, y, b, h }],
//         geld, sommer (Anzahl), zaunpreis (Taler je m), arten: [{ art, preis, gras (m² je Tier), ertrag }], ziel: [Anzahl je Art],
//         extra: Taler für jede volle Weide (kein Platz frei, kein Tier zu viel), messen: das Kind bestellt den Zaun selbst,
//         duerre: { sommer, gras } (nur eine Art), weiden: [erstes Rechteck je Art] }
// Zug: { weiden, kauf: [Anzahl je Art], zaun: bestellte Meter (nur bei messen) }. Fehlt Zaun, läuft je Meter Lücke ein Tier davon.
// Weide: { x, y, b, h } in ganzen Metern. An Felswand, Felsblock und Teich steht kein Zaun, auf Fels und Wasser wächst kein Gras.
import { wuerfel } from "../../spielwerk/zufall.js";

/** kürzeste Seite einer Weide in m */
export const MIN = 2;

const innen = (r, x, y) => x >= r.x && x < r.x + r.b && y >= r.y && y < r.y + r.h;
const hindernis = (lage, x, y) => (lage.hindernis ?? []).some((q) => innen(q, x, y));
const anWand = (lage, seite, i) => {
  const w = lage.wand?.[seite];
  return !!w && i >= w[0] && i < w[1];
};
/** gemeinsames Stück zweier Rechtecke oder null */
export function schnitt(p, q) {
  const x = Math.max(p.x, q.x), y = Math.max(p.y, q.y), b = Math.min(p.x + p.b, q.x + q.b) - x, h = Math.min(p.y + p.h, q.y + q.h) - y;
  return b > 0 && h > 0 ? { x, y, b, h } : null;
}
/** Bedarf eines Tiers im Sommer nr (ab 1) in m² */
export const bedarf = (lage, i, nr) => (lage.duerre?.sommer === nr ? lage.duerre.gras : lage.arten[i].gras);

/** Fels- und Teichstücke in der Weide: { art, x, y, b, h } */
export const luecken = (lage, w) => (lage.hindernis ?? []).map((q) => ({ ...schnitt(w, q), art: q.art })).filter((q) => q.b);
export const grasflaeche = (lage, w) => w.b * w.h - luecken(lage, w).reduce((s, q) => s + q.b * q.h, 0);
/** Quadratmeter mit Gras: [x, y] */
export function graszellen(lage, w) {
  const aus = [];
  for (let y = w.y; y < w.y + w.h; y++) for (let x = w.x; x < w.x + w.b; x++) if (!hindernis(lage, x, y)) aus.push([x, y]);
  return aus;
}

/**
 * Teilt das Gras auf: je Tier ein Stück aus `je` Kästchen, das wenn möglich zusammenhängt:
 * { stuecke: [[[x, y], …], …], rest: [[x, y], …] }.
 * Beginnt in Winkeln und Nischen, damit dort nichts Einzelnes übrig bleibt.
 */
export function teileGras(kaesten, je, n) {
  const offen = new Map(kaesten.map((k) => [k.join(), k])), stuecke = [];
  const nachbarn = ([x, y]) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].map((k) => offen.get(k.join())).filter(Boolean);
  const bestes2 = (l, wert) => l.reduce((a, b) => (wert(b) < wert(a) ? b : a));
  while (stuecke.length < n && offen.size >= je) {
    const start = bestes2([...offen.values()], (k) => nachbarn(k).length * 100 + k[0] + k[1]), st = [];
    for (let k = start; k; ) {
      st.push(k);
      offen.delete(k.join());
      if (st.length === je) break;
      const mx = st.reduce((s, q) => s + q[0], 0) / st.length, my = st.reduce((s, q) => s + q[1], 0) / st.length;
      const rand = st.flatMap(nachbarn), weit = (q) => Math.hypot(q[0] - mx, q[1] - my);
      k = bestes2(rand.length ? rand : [...offen.values()], (q) => (rand.length ? weit(q) + nachbarn(q).length * 0.45 : weit(q)));
    }
    stuecke.push(st);
  }
  return { stuecke, rest: [...offen.values()] };
}

/** Meterstücke Zaun um alle Weiden: { x, y, quer } (quer: von (x|y) nach rechts, sonst nach unten). Ein gemeinsames Stück zählt einmal. */
export function zaunstuecke(lage, weiden) {
  const aus = new Map();
  const pruefe = (x, y, quer, a, b, seite, i) => {
    if (seite && anWand(lage, seite, i)) return;
    if (hindernis(lage, ...a) || hindernis(lage, ...b)) return;
    aus.set(`${x},${y},${quer ? 1 : 0}`, { x, y, quer });
  };
  for (const w of weiden) {
    for (let x = w.x; x < w.x + w.b; x++) {
      pruefe(x, w.y, true, [x, w.y], [x, w.y - 1], w.y === 0 && "oben", x);
      pruefe(x, w.y + w.h, true, [x, w.y + w.h - 1], [x, w.y + w.h], w.y + w.h === lage.h && "unten", x);
    }
    for (let y = w.y; y < w.y + w.h; y++) {
      pruefe(w.x, y, false, [w.x, y], [w.x - 1, y], w.x === 0 && "links", y);
      pruefe(w.x + w.b, y, false, [w.x + w.b - 1, y], [w.x + w.b, y], w.x + w.b === lage.b && "rechts", y);
    }
  }
  return [...aus.values()];
}
/**
 * Die Zaunstücke in der Reihenfolge, in der man sie setzt: { x, y, quer, neu } (neu = hier beginnt eine Seite).
 * Beginnt links am Fels, frei auf der Wiese vorn rechts: Reicht der Zaun nicht, liegt die Lücke auf der Seite zum Garten.
 */
export function rundweg(stuecke) {
  const offen = new Map(stuecke.map((s) => [`${s.x},${s.y},${s.quer ? 1 : 0}`, s])), aus = [];
  const an = (x, y) =>
    [[x, y, 0, 0, 1], [x, y - 1, 0, 0, -1], [x, y, 1, 1, 0], [x - 1, y, 1, -1, 0]]
      .map(([a, b, q, dx, dy]) => ({ k: `${a},${b},${q}`, dx, dy })).filter((e) => offen.has(e.k));
  while (offen.size) {
    const punkte = [...offen.values()].flatMap((s) => [[s.x, s.y], s.quer ? [s.x + 1, s.y] : [s.x, s.y + 1]]);
    const enden = punkte.filter(([x, y]) => an(x, y).length % 2);
    let [x, y] = enden.length ? enden.reduce((a, b) => (b[0] < a[0] || (b[0] === a[0] && b[1] > a[1]) ? b : a))
      : punkte.reduce((a, b) => (b[0] + b[1] > a[0] + a[1] ? b : a));
    for (let vor = null; ;) {
      const l = an(x, y), e = l.find((q) => vor && q.dx === vor.dx && q.dy === vor.dy) ?? l.find((q) => q.dy < 0) ?? l[0];
      if (!e) break;
      aus.push({ ...offen.get(e.k), neu: !vor || e.dx !== vor.dx || e.dy !== vor.dy });
      offen.delete(e.k);
      x += e.dx;
      y += e.dy;
      vor = e;
    }
  }
  return aus;
}
/** Längen der Zaunseiten in m, der Reihe nach */
export function seiten(stuecke) {
  const aus = [];
  for (const s of rundweg(stuecke)) s.neu ? aus.push(1) : aus[aus.length - 1]++;
  return aus;
}
export const zaunlaenge = (lage, weiden) => zaunstuecke(lage, weiden).length;
/** Liegt die Weide auf der Wiese und keine auf der anderen? */
export function passt(lage, weiden) {
  for (const w of weiden) {
    if (![w.x, w.y, w.b, w.h].every(Number.isInteger) || w.b < MIN || w.h < MIN) return false;
    if (w.x < 0 || w.y < 0 || w.x + w.b > lage.b || w.y + w.h > lage.h) return false;
  }
  return weiden.every((w, i) => weiden.every((q, k) => k <= i || !schnitt(w, q)));
}

export const anfang = (lage) => ({ nr: 1, geld: lage.geld, zaun: 0, tiere: lage.arten.map(() => 0),
  weiden: (lage.weiden ?? []).map((w) => ({ ...w })) });
/** Was der Zug kostet. zaun = nötige Meter, neu = gekaufte, vorrat = danach vorhandene, fehlt = Lücke in m */
export function kosten(lage, stand, zug) {
  const zaun = zaunlaenge(lage, zug.weiden), neu = lage.messen ? (zug.zaun ?? 0) : Math.max(0, zaun - stand.zaun), vorrat = stand.zaun + neu;
  const tiere = zug.kauf.map((k, i) => k * lage.arten[i].preis), zaungeld = neu * lage.zaunpreis;
  const summe = zaungeld + tiere.reduce((a, b) => a + b, 0);
  return { zaun, neu, vorrat, fehlt: Math.max(0, zaun - vorrat), zaungeld, tiere, summe, rest: stand.geld - summe };
}
/** Warum der Sommer noch nicht beginnen kann: "geld", "zaun", "tiere", "weide" oder null */
export function einwand(lage, stand, zug) {
  if (!passt(lage, zug.weiden)) return "weide";
  if (kosten(lage, stand, zug).rest < 0) return "geld";
  if (lage.messen && !(stand.zaun + (zug.zaun ?? 0))) return "zaun";
  if (zug.kauf.every((k, i) => k + stand.tiere[i] === 0)) return "tiere";
  return null;
}
/** Ein Sommer: { stand (danach), bilanz } */
export function sommer(lage, stand, zug) {
  const k = kosten(lage, stand, zug), da = lage.arten.map((_, i) => stand.tiere[i] + zug.kauf[i]), durch = da.map(() => 0);
  for (let n = k.fehlt; n > 0; n--) {
    const i = da.reduce((m, q, j) => (q - durch[j] > da[m] - durch[m] ? j : m), 0);
    if (durch[i] < da[i]) durch[i]++;
  }
  const arten = lage.arten.map((a, i) => {
    const gras = grasflaeche(lage, zug.weiden[i]), je = bedarf(lage, i, stand.nr), platz = Math.floor(gras / je);
    const herde = da[i], satt = Math.min(herde - durch[i], platz);
    return { art: a.art, weide: { ...zug.weiden[i] }, luecken: luecken(lage, zug.weiden[i]), gras, je, platz, herde, satt, durch: durch[i],
      weg: herde - durch[i] - satt, frei: platz - satt, voll: herde === platz && !durch[i], ertrag: satt * a.ertrag };
  });
  const wolle = arten.reduce((s, a) => s + a.ertrag, 0), extra = arten.filter((a) => a.voll).length * (lage.extra ?? 0);
  return {
    bilanz: { nr: stand.nr, zaun: k.zaun, neu: k.neu, vorrat: k.vorrat, fehlt: k.fehlt, kosten: k.summe, rest: k.rest, wolle, extra, arten },
    stand: { nr: stand.nr + 1, geld: k.rest + wolle + extra, zaun: k.vorrat, tiere: arten.map((a) => a.satt),
      weiden: zug.weiden.map((w) => ({ ...w })) },
  };
}
export const amZiel = (lage, tiere) => lage.ziel.every((z, i) => tiere[i] >= z);

// ---- Löser ----
export function* rechtecke(lage) {
  for (let y = 0; y < lage.h; y++)
    for (let x = 0; x < lage.b; x++) for (let h = MIN; y + h <= lage.h; h++) for (let b = MIN; x + b <= lage.b; b++) yield { x, y, b, h };
}
const tafeln = new WeakMap();
/** Kürzester Zaun für mindestens A m² Gras (eine Weide): Tafel [A] → { zaun, w } */
export function zauntafel(lage) {
  if (tafeln.has(lage)) return tafeln.get(lage);
  const t = [];
  for (const w of rechtecke(lage)) {
    const A = grasflaeche(lage, w);
    if (A < 1) continue;
    const zaun = zaunlaenge(lage, [w]);
    if (!t[A] || zaun < t[A].zaun) t[A] = { zaun, w };
  }
  for (let A = t.length - 1; A >= 0; A--) if (!t[A] || (t[A + 1] && t[A + 1].zaun < t[A].zaun)) t[A] = t[A + 1];
  tafeln.set(lage, t);
  return t;
}
const volle = new WeakMap();
/** Kürzester Zaun für eine Weide, auf der bei Bedarf je genau s Tiere satt werden: Tafel [s] → { zaun, w } */
function vollTafel(lage, je) {
  if (!volle.has(lage)) volle.set(lage, new Map());
  const m = volle.get(lage);
  if (m.has(je)) return m.get(je);
  const t = [];
  for (const w of rechtecke(lage)) {
    const s = Math.floor(grasflaeche(lage, w) / je), zaun = zaunlaenge(lage, [w]);
    if (s && (!t[s] || zaun < t[s].zaun)) t[s] = { zaun, w };
  }
  m.set(je, t);
  return t;
}
/** Größte Grasfläche mit höchstens `zaun` Metern (eine Weide) */
export function besteFlaeche(lage, zaun) {
  const t = zauntafel(lage);
  let A = 0;
  while (t[A + 1] && t[A + 1].zaun <= zaun) A++;
  return A;
}
/**
 * Meiste Tiere nach dem letzten Sommer bei bestem Spiel ab `stand` (eine Weide): { tiere, plan: [{ weiden, kauf }] }.
 * Zaun auf Vorrat lohnt nie (fester Preis), Lücken auch nicht (ein Tier kostet mindestens so viel wie 1 m Zaun), überzählige Tiere laufen weg:
 * Darum genügt es, je Sommer die Größe der Herde zu wählen, einmal mit voller Weide und einmal mit der billigsten.
 */
export function bestes(lage, stand = anfang(lage)) {
  const a = lage.arten[0], t = zauntafel(lage);
  let schicht = [{ s: stand.tiere[0], m: stand.geld, f: stand.zaun, davor: null }];
  for (let nr = stand.nr; nr <= lage.sommer; nr++) {
    const je = bedarf(lage, 0, nr), neu = new Map(), v = vollTafel(lage, je);
    for (const q of schicht)
      for (let s = 1; t[s * je]; s++) {
        if (q.m < (s - q.s) * a.preis) break;
        for (const [e, extra] of [[t[s * je], 0], [s >= q.s && v[s], lage.extra ?? 0]]) {
          if (!e) continue;
          const f = Math.max(q.f, e.zaun), m = q.m - (f - q.f) * lage.zaunpreis - Math.max(0, s - q.s) * a.preis;
          if (m < 0) continue;
          const key = s * 1000 + f, alt = neu.get(key), geld = m + s * a.ertrag + extra;
          if (!alt || alt.m < geld) neu.set(key, { s, m: geld, f, davor: q, w: e.w });
        }
      }
    // nur behalten, was von keinem anderen in allem übertroffen wird
    const l = [...neu.values()].sort((x, y) => y.m - x.m || y.s - x.s || y.f - x.f), gut = [];
    for (const q of l) if (!gut.some((g) => g.s >= q.s && g.f >= q.f && g.m >= q.m) || nr === lage.sommer) gut.push(q);
    schicht = gut;
  }
  const best = schicht.reduce((x, y) => (!x || y.s > x.s || (y.s === x.s && y.m > x.m) ? y : x), null);
  if (!best) return { tiere: 0, plan: [] };
  const plan = [];
  for (let q = best; q.davor; q = q.davor) plan.unshift({ weiden: [q.w], kauf: [Math.max(0, q.s - q.davor.s)], zaun: q.f - q.davor.f });
  return { tiere: best.s, plan };
}

// ---- Zwei Weiden (Schafe und Ziegen) ----
const paare = new WeakMap();
/**
 * Kürzester gemeinsamer Zaun für s Schafe und z Ziegen, vier Tafeln [s][z] → { zaun, w: [Weide, Weide] }. Rechnet einmal je Lage.
 * t[0]: Platz für mindestens s und z, t[1]: genau s, t[2]: genau z, t[3]: beide genau (volle Weiden)
 */
export function paartafel(lage) {
  if (paare.has(lage)) return paare.get(lage);
  const [ga, gb] = lage.arten.map((a) => a.gras), n = [];
  const alle = [...rechtecke(lage)].map((w) => ({ w, A: grasflaeche(lage, w), f: zaunlaenge(lage, [w]) }));
  const trag = (A, f, a, b) => {
    const s = Math.floor(A[0] / ga), z = Math.floor(A[1] / gb);
    if (!n[s]) n[s] = [];
    if (!n[s][z] || f < n[s][z].zaun) n[s][z] = { zaun: f, w: [a, b] };
  };
  // Gemeinsame Seite zählt einmal. Ohne gemeinsame Seite ist ein Paar nie kürzer als zwei einzelne beste Weiden, darum genügen Nachbarn.
  const links = new Map(), oben = new Map();
  for (const q of alle) {
    if (!links.has(q.w.x)) links.set(q.w.x, []);
    links.get(q.w.x).push(q);
    if (!oben.has(q.w.y)) oben.set(q.w.y, []);
    oben.get(q.w.y).push(q);
  }
  const gemeinsam = (von, bis, x, y, quer) => {
    let k = 0;
    for (let i = von; i < bis; i++) {
      const a = quer ? [i, y] : [x, i], b = quer ? [i, y - 1] : [x - 1, i];
      if (!hindernis(lage, ...a) && !hindernis(lage, ...b)) k++;
    }
    return k;
  };
  for (const p of alle) {
    for (const q of links.get(p.w.x + p.w.b) ?? []) {
      const von = Math.max(p.w.y, q.w.y), bis = Math.min(p.w.y + p.w.h, q.w.y + q.w.h);
      if (bis <= von) continue;
      const f = p.f + q.f - gemeinsam(von, bis, q.w.x, 0, false);
      trag([p.A, q.A], f, p.w, q.w);
      trag([q.A, p.A], f, q.w, p.w);
    }
    for (const q of oben.get(p.w.y + p.w.h) ?? []) {
      const von = Math.max(p.w.x, q.w.x), bis = Math.min(p.w.x + p.w.b, q.w.x + q.w.b);
      if (bis <= von) continue;
      const f = p.f + q.f - gemeinsam(von, bis, 0, q.w.y, true);
      trag([p.A, q.A], f, p.w, q.w);
      trag([q.A, p.A], f, q.w, p.w);
    }
  }
  const S = n.length, Z = Math.max(...Array.from(n, (r) => r?.length ?? 0));
  const auf = (t, ds, dz) => {
    const aus = Array.from({ length: S }, (_, s) => [...(t[s] ?? [])]);
    for (let s = S - 1; s >= 0; s--)
      for (let z = Z - 1; z >= 0; z--) {
        const v = aus[s + ds]?.[z + dz];
        if (v && (!aus[s][z] || v.zaun < aus[s][z].zaun)) aus[s][z] = v;
      }
    return aus;
  };
  const genauS = auf(n, 0, 1), tafel4 = [auf(genauS, 1, 0), genauS, auf(n, 1, 0), auf(n, 0, 0)];
  paare.set(lage, tafel4);
  return tafel4;
}
/** Kann das Ziel der zwei Herden ab `stand` noch erreicht werden? Gibt den Plan zurück oder null. mehr: Zuschlag auf das Ziel (zum Ausmessen) */
export function planPaar(lage, stand = anfang(lage), ziel = lage.ziel) {
  const [a, b] = lage.arten, tafeln4 = paartafel(lage), t = tafeln4[0];
  let schicht = [{ s: stand.tiere[0], z: stand.tiere[1], m: stand.geld, f: stand.zaun, davor: null }];
  for (let nr = stand.nr; nr <= lage.sommer; nr++) {
    const neu = new Map();
    for (const q of schicht)
      for (let s = q.s; t[s]; s++) {
        if (q.m - (s - q.s) * a.preis < 0) break;
        for (let z = q.z; t[s][z]; z++) {
          if (!s && !z) continue;
          const bleibt = q.m - (s - q.s) * a.preis - (z - q.z) * b.preis;
          if (bleibt < 0) break;
          for (const [i, volle] of [0, 1, 1, 2].entries()) {
            const e = tafeln4[i][s]?.[z];
            if (!e || (volle && !lage.extra) || (i & 1 && !s) || (i & 2 && !z)) continue;
            const f = Math.max(q.f, e.zaun), m = bleibt - (f - q.f) * lage.zaunpreis;
            if (m < 0) continue;
            const geld = m + s * a.ertrag + z * b.ertrag + volle * (lage.extra ?? 0), key = s * 1e5 + z * 1e3 + f, alt = neu.get(key);
            if (!alt || alt.m < geld) neu.set(key, { s, z, m: geld, f, davor: q, w: e.w });
          }
        }
      }
    const l = [...neu.values()].sort((x, y) => y.m - x.m || y.s + y.z - x.s - x.z || y.f - x.f), gut = [];
    if (nr === lage.sommer) {
      const e = l.find((q) => q.s >= ziel[0] && q.z >= ziel[1]);
      if (!e) return null;
      const plan = [];
      for (let q = e; q.davor; q = q.davor) {
        const { s, z, f } = q.davor;
        plan.unshift({ weiden: q.w.map((w) => ({ ...w })), kauf: [q.s - s, q.z - z], zaun: q.f - f });
      }
      return plan;
    }
    for (const q of l) if (!gut.some((g) => g.s >= q.s && g.z >= q.z && g.f >= q.f && g.m >= q.m)) gut.push(q);
    schicht = gut;
  }
  return null;
}

// ---- Auswertung ----
/** Ist das Ziel ab `stand` noch zu schaffen? */
export const erreichbar = (lage, stand) => (lage.arten.length > 1 ? !!planPaar(lage, stand) : bestes(lage, stand).tiere >= lage.ziel[0]);
/** Musterlösung als Zugfolge */
export const muster = (lage) => (lage.arten.length > 1 ? planPaar(lage) : bestes(lage).plan);
/**
 * Was am meisten gekostet hat, aus den Bilanzen einer Partie: { was, nr, i (Art), taler, b (Bilanz) } oder null. was:
 * "luecke" = Zaun zu kurz, "weg" = zu viele Tiere, "form" = mit demselben Zaun ging mehr Gras, "frei" = leere Plätze,
 * "vorrat" = Zaun gekauft und nicht gebraucht, "geld" = liegen geblieben
 */
export function rueckblick(lage, verlauf) {
  const l = [];
  for (const b of verlauf) {
    const frueh = 1 + 0.4 * (lage.sommer - b.nr), rein = (was, i, taler) => l.push({ was, nr: b.nr, i, b, taler: taler * frueh });
    const unnuetz = Math.min(b.neu, b.vorrat - b.zaun);
    if (unnuetz > 0) rein("vorrat", 0, unnuetz * lage.zaunpreis);
    if (b.fehlt) rein("luecke", b.arten.findIndex((a) => a.durch), b.arten.reduce((s, a, i) => s + a.durch * lage.arten[i].preis, lage.extra ?? 0));
    b.arten.forEach((a, i) => {
      if (a.weg) rein("weg", i, a.weg * lage.arten[i].preis + (lage.extra ?? 0));
      let frei = a.frei && !a.durch ? (lage.extra ?? 0) : 0;
      if (lage.arten.length === 1 && b.neu) {
        const t = zauntafel(lage), fuerGras = t[a.gras].zaun, fuerTiere = t[Math.max(1, a.satt * a.je)].zaun;
        const form = Math.min(b.neu, b.zaun - fuerGras);
        if (form > 0 && besteFlaeche(lage, b.zaun) >= a.gras + a.je) rein("form", i, form * lage.zaunpreis);
        if (!a.durch) frei += Math.max(0, Math.min(b.neu, b.zaun - fuerTiere) - form) * lage.zaunpreis;
      }
      if (frei > 0 && a.frei > 0) rein("frei", i, frei);
    });
    const billig = Math.min(...lage.arten.map((a) => a.preis));
    if (b.rest >= billig + lage.zaunpreis * 2) rein("geld", 0, b.rest * 0.8);
  }
  return l.reduce((x, y) => (!x || y.taler > x.taler ? y : x), null);
}

// ---- Gegenspieler ----
/**
 * Endstand der Faustregel ohne jede Rechnung: jeden Sommer den Anteil p des Geldes in eine möglichst große Weide in bester Form,
 * dann Schafe kaufen, bis das Geld alle ist. Der Zaun passt dabei immer.
 */
export function faustregel(lage, p) {
  let stand = anfang(lage);
  while (stand.nr <= lage.sommer) {
    const A = besteFlaeche(lage, stand.zaun + Math.floor((p * stand.geld) / lage.zaunpreis));
    if (!A) return 0;
    const { zaun, w } = zauntafel(lage)[A], neu = Math.max(0, zaun - stand.zaun);
    const kauf = Math.floor((stand.geld - neu * lage.zaunpreis) / lage.arten[0].preis);
    if (!(kauf + stand.tiere[0])) return 0;
    stand = sommer(lage, stand, { weiden: [w], kauf: [kauf], zaun: neu }).stand;
  }
  return stand.tiere[0];
}
/** alle Anteile, die ein Kind so ausprobieren könnte */
export const ANTEILE = [0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7];
export const bestesOhneRechnen = (lage) => Math.max(...ANTEILE.map((p) => faustregel(lage, p)));

// ---- Zufallslage ----
const schaf = (preis, gras, ertrag) => [{ art: "schaf", preis, gras, ertrag }];
/** Immer neue Lage: Fels und Teich, Preise, Geld. Weder die Faustregel noch Quadrate mitten auf der Wiese erreichen das Ziel. */
export function zufallslage(saat) {
  const z = wuerfel(saat);
  for (let versuch = 0; ; versuch++) {
    const b = z.ganz(12, 13), h = z.ganz(8, 9), wand = {}, hind = [], bauplan = z.ganz(0, 4);
    const von = z.ganz(0, 4), bis = Math.min(b, von + z.ganz(6, 9));
    if (bauplan === 0) wand.oben = [von, bis];
    if (bauplan === 1) Object.assign(wand, { oben: [0, z.ganz(5, 9)], links: [0, z.ganz(4, h)] });
    if (bauplan === 2) hind.push({ art: "teich", x: z.ganz(2, 5), y: 0, b: z.ganz(5, 7), h: z.ganz(2, 3) });
    if (bauplan === 3) {
      wand.oben = [0, b];
      hind.push({ art: "fels", x: z.ganz(3, 7), y: 0, b: z.ganz(2, 4), h: z.ganz(2, 3) });
    }
    if (bauplan === 4) {
      wand.links = [0, h];
      hind.push({ art: "teich", x: z.ganz(3, 6), y: h - 3, b: z.ganz(4, 6), h: 3 });
    }
    const lage = {
      saat, b, h, wand, hindernis: hind, sommer: z.ganz(3, 4), zaunpreis: z.ganz(2, 3), geld: z.ganz(14, 25) * 2,
      extra: 7, messen: true, ziel: [0], weiden: [startweide(b, h, hind)],
      arten: z.wahl([schaf(3, 4, 3), schaf(4, 4, 3), schaf(4, 4, 4), schaf(3, 5, 4), schaf(4, 5, 4), schaf(5, 4, 4), schaf(5, 5, 3)]),
    };
    if (z.zahl() < 0.25) lage.duerre = { sommer: z.ganz(2, lage.sommer), gras: lage.arten[0].gras + 2 };
    const best = bestes(lage).tiere;
    lage.ziel = [Math.round(best * 0.68)];
    lage.best = best;
    if (best >= 12 && best <= 20 && quadrate(lage) < lage.ziel[0] && bestesOhneRechnen(lage) < lage.ziel[0]) return lage;
  }
}
function startweide(b, h, hind) {
  const w = { x: Math.floor(b / 2) - 1, y: h - 4, b: 3, h: 2 };
  while (hind.some((q) => schnitt(w, q)) && w.x > 0) w.x--;
  return w;
}
/** Endstand, wenn jemand richtig rechnet, aber nur Quadrate (oder fast) mit Zaun ringsum baut */
export function quadrate(lage) {
  const a = lage.arten[0];
  let geld = lage.geld, zaun = 0, s = 0;
  for (let nr = 1; nr <= lage.sommer; nr++) {
    const je = bedarf(lage, 0, nr);
    let best = null;
    for (let b = MIN; b <= lage.b; b++)
      for (const h of [b - 1, b]) {
        if (h < MIN || h > lage.h) continue;
        const neu = Math.max(0, 2 * (b + h) - zaun), rest = geld - neu * lage.zaunpreis, platz = Math.floor((b * h) / je);
        if (rest < 0) continue;
        const n = Math.min(platz, s + Math.floor(rest / a.preis));
        if (n > 0 && (!best || n > best.n || (n === best.n && neu < best.neu))) best = { n, neu };
      }
    if (!best) return s;
    geld += -best.neu * lage.zaunpreis - Math.max(0, best.n - s) * a.preis + best.n * a.ertrag;
    zaun += best.neu;
    s = best.n;
  }
  return s;
}
