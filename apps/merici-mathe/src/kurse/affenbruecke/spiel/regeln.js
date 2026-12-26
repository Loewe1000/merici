// Spiellogik der Affenbrücke, ohne DOM und three.js. Längen in Metern, x ab dem linken Fels, y ab dem Fuß des festen Stabs.
import { wuerfel } from "../../spielwerk/zufall.js";

export const ARM = 0.6; // so weit neben einem Stab holt der Affe noch eine Banane
export const TELE = 10; // längster Teleskopstab
const EPS = 1e-6,
  GRAD = Math.PI / 180;

/** Stück im Kasten: 5 = Stab, "4@60" = Winkelstab (4 m im Winkel 60°), "@50" = Teleskopstab im Winkel 50° */
export function stueck(k) {
  if (typeof k === "number") return { art: "stab", l: k };
  const [l, w] = k.split("@").map(Number);
  return l ? { art: "winkel", l, w } : { art: "tele", w };
}

/**
 * Lage: { breite, oben (Oberkante des rechten Felsens), fluss (Wasserhöhe, negativ), basis (Länge des festen Stabs), kasten, bananen: [[x, y]],
 * nester: [[x, y, Radius]], ziel (Bananen), boegen, dreiecke (so viele plant der Löser) }
 */
export function neuerBau(lage) {
  return {
    lage,
    punkte: [
      [0, lage.basis],
      [0, 0],
    ],
    stangen: [{ a: 0, b: 1, l: lage.basis, art: "stab", fest: true }],
    dreiecke: [],
    kasten: lage.kasten.map((_, i) => i), // noch da
    weg: [], // in den Fluss gefallen
  };
}

/** Offene Kanten: { s (Stange), a, b (Punkte, a links oder oben), n (Normale nach außen), l } */
export function kanten(p) {
  return p.stangen.flatMap((s, i) => {
    const d = p.dreiecke.filter((t) => t.stangen.includes(i));
    if (d.length > (s.fest ? 0 : 1)) return [];
    const gegen = s.fest ? [-1, p.lage.basis / 2] : p.punkte[d[0].punkte.find((q) => q !== s.a && q !== s.b)];
    return [kante(p, i, gegen)];
  });
}
function kante(p, i, gegen) {
  const s = p.stangen[i];
  let { a, b } = s;
  const [A, B] = [p.punkte[a], p.punkte[b]],
    senkrecht = Math.abs(A[0] - B[0]) < 0.35 * Math.abs(A[1] - B[1]);
  if (senkrecht ? A[1] < B[1] : A[0] > B[0]) [a, b] = [b, a];
  const [P, Q] = [p.punkte[a], p.punkte[b]];
  let n = [-(Q[1] - P[1]) / s.l, (Q[0] - P[0]) / s.l];
  if ((gegen[0] - P[0]) * n[0] + (gegen[1] - P[1]) * n[1] > 0) n = [-n[0], -n[1]];
  return { s: i, a, b, n, l: s.l };
}
/** Punkt aus Strecke l und Winkel w (Grad) an einem Ende der Kante, nach außen */
export function spitze(p, k, ende, l, w) {
  const [A, B] = ende === "a" ? [p.punkte[k.a], p.punkte[k.b]] : [p.punkte[k.b], p.punkte[k.a]],
    u = [(B[0] - A[0]) / k.l, (B[1] - A[1]) / k.l],
    [c, s] = [Math.cos(w * GRAD) * l, Math.sin(w * GRAD) * l];
  return [A[0] + u[0] * c + k.n[0] * s, A[1] + u[1] * c + k.n[1] * s];
}
/**
 * Was entsteht über der Kante k, wenn an a das Stück x und an b das Stück y sitzt (eins darf null sein: Winkelstab)?
 * { ok, satz: "sss" | "sws" | "wsw", la, lb, wa, wb (Winkel an a und b), punkt } oder { ok: false, grund, fehlt }
 */
export function treffen(p, k, x, y) {
  const c = k.l,
    fertig = (satz, la, wa, lb, wb) => {
      const punkt = spitze(p, k, "a", la, wa);
      if (punkt[1] < p.lage.fluss + 0.3) return { ok: false, satz, grund: "wasser", la, lb, wa, wb, punkt };
      return { ok: true, satz, la, lb, wa, wb, punkt };
    };
  if (x && y && x.art === "stab" && y.art === "stab") {
    const [a, b] = [x.l, y.l];
    if (Math.abs(a + b - c) < EPS) return { ok: false, satz: "sss", grund: "flach", fehlt: 0, wa: 0, wb: 0 };
    if (a + b < c) return { ok: false, satz: "sss", grund: "kurz", fehlt: c - a - b, wa: 0, wb: 0 };
    if (Math.abs(Math.abs(a - b) - c) < EPS) return { ok: false, satz: "sss", grund: "flach", fehlt: 0, wa: a > b ? 0 : 180, wb: a > b ? 180 : 0 };
    if (a > b + c) return { ok: false, satz: "sss", grund: "steht", fehlt: a - b - c, wa: 0, wb: 180 };
    if (b > a + c) return { ok: false, satz: "sss", grund: "steht", fehlt: b - a - c, wa: 180, wb: 0 };
    const w = (g, m, n) => Math.acos((m * m + n * n - g * g) / (2 * m * n)) / GRAD;
    return fertig("sss", a, w(b, a, c), b, w(a, b, c));
  }
  if (x && y && x.art === "tele" && y.art === "tele") {
    const dritter = 180 - x.w - y.w;
    if (dritter <= 0) return { ok: false, satz: "wsw", grund: "parallel", wa: x.w, wb: y.w };
    const f = c / Math.sin(dritter * GRAD),
      [la, lb] = [f * Math.sin(y.w * GRAD), f * Math.sin(x.w * GRAD)];
    if (Math.max(la, lb) > TELE) return { ok: false, satz: "wsw", grund: "weit", fehlt: Math.max(la, lb) - TELE, wa: x.w, wb: y.w };
    return fertig("wsw", la, x.w, lb, y.w);
  }
  const s = x ?? y;
  if (s?.art === "winkel" && !(x && y)) {
    const m = s.l,
      [q0, q1] = [c - m * Math.cos(s.w * GRAD), m * Math.sin(s.w * GRAD)],
      seil = Math.hypot(q0, q1),
      w = Math.atan2(q1, q0) / GRAD;
    return x ? fertig("sws", m, s.w, seil, w) : fertig("sws", seil, w, m, s.w);
  }
  return null; // passt nicht zusammen
}

/** Zug: { s (Stange), a, b (Stelle im Kasten oder null) }. Verändert p und gibt das Ergebnis von `treffen` zurück */
export function baue(p, z) {
  const k = kanten(p).find((q) => q.s === z.s),
    [x, y] = [z.a, z.b].map((i) => (i === null || i === undefined ? null : stueck(p.lage.kasten[i]))),
    e = k && treffen(p, k, x, y);
  if (!e) return null;
  const benutzt = [z.a, z.b].filter((i) => i !== null && i !== undefined);
  p.kasten = p.kasten.filter((i) => !benutzt.includes(i));
  if (!e.ok) {
    p.weg.push(...benutzt);
    return e;
  }
  const n = p.punkte.push(e.punkt) - 1,
    art = (s) => (s ? s.art : "seil"),
    i = p.stangen.push({ a: k.a, b: n, l: e.la, art: art(x), w: x?.w }, { a: k.b, b: n, l: e.lb, art: art(y), w: y?.w });
  p.dreiecke.push({ stangen: [k.s, i - 2, i - 1], punkte: [k.a, k.b, n], satz: e.satz });
  return e;
}

export function abstand([x, y], [ax, ay], [bx, by]) {
  const [dx, dy] = [bx - ax, by - ay],
    t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return { d: Math.hypot(x - ax - t * dx, y - ay - t * dy), t };
}
export const amFels = (lage, [x, y]) => x >= lage.breite - EPS && y <= lage.oben + EPS;

/** Was der Affe mit diesem Bau schafft: { drueben (Gelenk oder -1), bananen: [Stelle], gesperrt: [Stange], nah: [{ b, s, t }] } */
export function urteil(p) {
  const { lage, punkte, stangen } = p,
    gesperrt = stangen.flatMap((s, i) => ((lage.nester ?? []).some(([x, y, r]) => abstand([x, y], punkte[s.a], punkte[s.b]).d < r - EPS) ? [i] : [])),
    da = new Set([0]);
  for (let neu = true; neu;) {
    neu = false;
    stangen.forEach((s, i) => {
      if (gesperrt.includes(i) || da.has(s.a) === da.has(s.b)) return;
      da.add(s.a).add(s.b);
      neu = true;
    });
  }
  const nah = lage.bananen.flatMap((q, b) => {
    const s = stangen
      .map((s, i) => ({ b, s: i, ...abstand(q, punkte[s.a], punkte[s.b]) }))
      .filter((o) => o.d <= ARM + EPS && !gesperrt.includes(o.s) && da.has(stangen[o.s].a))
      .sort((u, v) => u.d - v.d);
    return s.slice(0, 1);
  });
  const drueben = punkte.reduce((best, q, i) => (da.has(i) && amFels(lage, q) && (best < 0 || q[0] < punkte[best][0]) ? i : best), -1),
    weit = punkte.reduce((best, q, i) => (da.has(i) && q[0] > punkte[best][0] ? i : best), 0);
  return { drueben, weit, bananen: nah.map((o) => o.b), nah, gesperrt };
}
export const geschafft = (p, u = urteil(p)) => u.drueben >= 0 && u.bananen.length >= p.lage.ziel;

/** Weg des Affen: Liste von Punkten { q: [x, y], s: Stange, b: Banane oder undefined } vom Start über alle Bananen zum Ende */
export function weg(p, u = urteil(p)) {
  const { punkte, stangen } = p,
    frei = stangen.map((s, i) => ({ ...s, i })).filter((s) => !u.gesperrt.includes(s.i)),
    kuerzeste = (von) => {
      const d = punkte.map(() => Infinity),
        her = [];
      d[von] = 0;
      for (let r = 0; r < punkte.length; r++)
        for (const s of frei)
          for (const [x, y] of [
            [s.a, s.b],
            [s.b, s.a],
          ])
            if (d[x] + s.l < d[y] - EPS) ((d[y] = d[x] + s.l), (her[y] = { von: x, s: s.i }));
      return { d, her };
    },
    pfad = (her, nach) => {
      const l = [];
      for (let q = nach; her[q]; q = her[q].von) l.unshift({ q: punkte[q], s: her[q].s, g: q });
      return l;
    };
  const ende = u.drueben >= 0 ? u.drueben : u.weit,
    offen = [...u.nah],
    wege = [{ q: punkte[0], s: 0, g: 0 }];
  // Der Affe steht immer an einem Gelenk oder mitten auf einer Stange (ort)
  let ort = { g: 0 };
  const strecke = (s, t) => stangen[s].l * t,
    stelle = (o) => {
      const [a, b] = [punkte[stangen[o.s].a], punkte[stangen[o.s].b]];
      return [a[0] + (b[0] - a[0]) * o.t, a[1] + (b[1] - a[1]) * o.t];
    };
  /** Länge und Punkte von ort zu einem Ziel (Gelenk g oder Stelle s, t) */
  const zu = (z) => {
    if (ort.s !== undefined && z.s === ort.s) return { l: strecke(z.s, Math.abs(z.t - ort.t)), w: [] };
    const starts =
        ort.g !== undefined
          ? [[ort.g, 0]]
          : [
              [stangen[ort.s].a, strecke(ort.s, ort.t)],
              [stangen[ort.s].b, strecke(ort.s, 1 - ort.t)],
            ],
      enden =
        z.g !== undefined
          ? [[z.g, 0]]
          : [
              [stangen[z.s].a, strecke(z.s, z.t)],
              [stangen[z.s].b, strecke(z.s, 1 - z.t)],
            ];
    let best = { l: Infinity };
    for (const [g, l0] of starts) {
      const { d, her } = kuerzeste(g);
      for (const [h, l1] of enden)
        if (l0 + d[h] + l1 < best.l)
          best = { l: l0 + d[h] + l1, w: [...(ort.g === undefined ? [{ q: punkte[g], s: ort.s, g }] : []), ...pfad(her, h)] };
    }
    return best;
  };
  while (offen.length) {
    const wahl = offen.map((o) => ({ o, ...zu(o) })).sort((x, y) => x.l - y.l)[0];
    wege.push(...wahl.w, { q: stelle(wahl.o), s: wahl.o.s, b: wahl.o.b });
    ort = wahl.o;
    offen.splice(offen.indexOf(wahl.o), 1);
  }
  const heim = zu({ g: ende });
  wege.push(...heim.w);
  if (!heim.w.length && wege.at(-1).g !== ende) wege.push({ q: punkte[ende], s: ort.s, g: ende });
  return wege;
}

// ---------- Löser ----------
const kopie = (p) => ({ ...p, punkte: [...p.punkte], stangen: [...p.stangen], dreiecke: [...p.dreiecke], kasten: [...p.kasten], weg: [...p.weg] });
export { kopie };
/** Alle verschiedenen Züge, bei denen ein Dreieck entstehen könnte. nurGueltig lässt die weg, die nicht schließen */
export function zuege(p, nurGueltig = true) {
  const da = [...new Map(p.kasten.map((i) => [String(p.lage.kasten[i]) + typeof p.lage.kasten[i], i])).values()],
    zwei = (i) => p.kasten.filter((j) => p.lage.kasten[j] === p.lage.kasten[i]),
    aus = [];
  for (const k of kanten(p)) {
    const pruefe = (a, b) => {
      const e = treffen(p, k, a === null ? null : stueck(p.lage.kasten[a]), b === null ? null : stueck(p.lage.kasten[b]));
      if (e && (e.ok || !nurGueltig)) aus.push({ z: { s: k.s, a, b }, k, e });
    };
    for (const i of da) {
      const art = stueck(p.lage.kasten[i]).art;
      if (art === "winkel") (pruefe(i, null), pruefe(null, i));
      else
        for (const j of da) {
          const m = i === j ? zwei(i)[1] : j;
          if (m !== undefined && zwei(i)[0] !== undefined) pruefe(i === j ? zwei(i)[0] : i, m);
        }
    }
  }
  return aus;
}
/** Durchsucht alle Bauten bis `tief` Dreiecke. tu(p, zuege) wird für jeden geschafften Bau gerufen, true bricht ab */
export function suche(p, tief, tu, folge = []) {
  for (const { z } of zuege(p)) {
    const q = kopie(p);
    baue(q, z);
    const f = [...folge, z];
    if (geschafft(q) && tu(q, f)) return true;
    if (tief > 1 && q.kasten.length && suche(q, tief - 1, tu, f)) return true;
  }
  return false;
}
/** Kürzeste Lösung ab dem jetzigen Stand oder null */
export function loese(p, tief = (p.lage.dreiecke ?? 2) - p.dreiecke.length) {
  if (geschafft(p)) return [];
  for (let t = 1; t <= Math.max(1, tief); t++) {
    let l = null;
    suche(p, t, (_, f) => ((l = f), true));
    if (l) return l;
  }
  return null;
}
/** Höchste Zahl Bananen einer Brücke, mit höchstens `dreiecke` Dreiecken */
export function bestwert(lage) {
  let best = 0;
  suche(neuerBau({ ...lage, ziel: 0 }), lage.dreiecke ?? 2, (q) => ((best = Math.max(best, urteil(q).bananen.length)), best === lage.bananen.length));
  return best;
}
/** Anteil der Stabpaare, die über dem festen Stab kein Dreieck ergeben (nur gewöhnliche Stäbe) */
export function fehlpaare(lage) {
  const l = zuege(neuerBau(lage), false).filter(({ e }) => e.satz === "sss");
  return l.length ? l.filter(({ e }) => !e.ok).length / l.length : 0;
}
/** Geht mit den übrigen Stücken noch ein Dreieck? */
export const gehtWeiter = (p) => zuege(p).length > 0;

/** Fehlt irgendwo in den ersten zwei Zügen weniger als 10 cm? Das kann niemand sehen oder schätzen */
export function beinahe(lage) {
  const knapp = (p) => zuege(p, false).some(({ e }) => !e.ok && e.fehlt > 1e-6 && e.fehlt < 0.1);
  return zuege(neuerBau(lage)).some(({ z }) => {
    const p = neuerBau(lage);
    baue(p, z);
    return knapp(p);
  });
}

// ---------- Rezepte ----------
/**
 * Feste Standardzüge ohne Hinsehen: [i, j, unten, k, l]. Erst der i-t- und der j-t-längste Stab, dann immer an der untersten
 * (oder obersten) Kante der k-t- und l-t-längste der übrigen
 */
export const REZEPTE = [0, 1, 2, 3].flatMap((i) =>
  [0, 1, 2, 3]
    .filter((j) => j !== i)
    .flatMap((j) =>
      [true, false].flatMap((unten) =>
        [
          [0, 1],
          [1, 0],
          [0, 2],
          [2, 0],
        ].map((q) => [i, j, unten, ...q]),
      ),
    ),
);
export function rezeptSiegt(lage, [i, j, unten, k, l]) {
  const p = neuerBau(lage),
    hoehe = (q) => (p.punkte[q.a][1] + p.punkte[q.b][1]) * (unten ? 1 : -1);
  for (let zug = 0; zug < lage.dreiecke; zug++) {
    const da = p.kasten.filter((x) => typeof lage.kasten[x] === "number").sort((x, y) => lage.kasten[y] - lage.kasten[x]),
      [a, b] = (zug ? [k, l] : [i, j]).map((n) => da[n]),
      kante = kanten(p).sort((x, y) => hoehe(x) - hoehe(y))[0];
    if (a === undefined || b === undefined || !kante) return false;
    if (!baue(p, { s: kante.s, a, b }).ok) return false;
    if (geschafft(p)) return true;
  }
  return false;
}

// ---------- Erzeuger ----------
const rund = (x) => Math.round(x * 2) / 2;
/**
 * Neue Schlucht zu einer Saat. o: { breite: [von, bis], oben, fluss, basis: [von, bis], staebe (Zahl), laengen: [von, bis],
 * winkel, tele (Zahl der Stücke),
 * bananen, ziel, nester, dreiecke, boegen, loesungen (mindestens), fehl (so viele Stabpaare schließen mindestens nicht, Anteil),
 * rezepte (höchstens so viele der REZEPTE führen zum Ziel), blind (so oft von 10 gewinnt höchstens ein Kind, das die
 * Dreiecksungleichung nicht kennt) }. Bananen hängen an einer geheimen Musterbrücke, dazu kommen andere.
 */
export function erzeuge(o, saat) {
  const w = wuerfel(saat);
  for (let versuch = 0; versuch < 30000; versuch++) {
    const locker = Math.floor(versuch / 1000); // selten zu streng: dann nach und nach nachgeben
    const laengen = Array.from({ length: o.staebe }, () => w.ganz(...(o.laengen ?? [2, 8]))).sort((a, b) => a - b);
    if (laengen.some((l, i) => l === laengen[i + 2])) continue; // höchstens zwei gleiche
    const winkel = Array.from({ length: o.winkel ?? 0 }, () => `${w.ganz(3, 7)}@${w.wahl([30, 45, 60, 75, 90, 110])}`),
      tele = w
        .mische([35, 40, 50, 60, 70, 80, 90, 100])
        .slice(0, o.tele ?? 0)
        .sort((a, b) => a - b)
        .map((x) => "@" + x),
      lage = {
        breite: w.ganz(...o.breite),
        oben: o.oben ?? 7,
        fluss: o.fluss ?? -4,
        basis: w.ganz(...o.basis),
        kasten: [...laengen, ...winkel, ...tele],
        bananen: [],
        nester: [],
        ziel: 0,
        boegen: o.boegen ?? 2,
        dreiecke: o.dreiecke ?? 2,
      };
    if (o.fehl && fehlpaare(lage) < o.fehl) continue;
    // Musterbrücke
    const muster = neuerBau(lage);
    for (let i = 0; i < lage.dreiecke; i++) {
      const l = zuege(muster).filter(({ e }) => e.punkt[1] < lage.oben + 2 && e.punkt[1] > lage.fluss + 1 && e.punkt[0] > 0.8);
      if (!l.length) break;
      baue(muster, w.wahl(l).z);
    }
    if (muster.dreiecke.length < lage.dreiecke || urteil(muster).drueben < 0) continue;
    const passt = ([x, y], rand = 1.1) =>
      x >= rand &&
      x <= lage.breite - 0.6 &&
      y <= lage.oben + 1.5 &&
      y >= lage.fluss + 1.6 &&
      lage.bananen.every((b) => Math.hypot(b[0] - x, b[1] - y) >= 1.4);
    const amMuster = (n) => {
      for (let i = 0; i < 60 && lage.bananen.length < n; i++) {
        const s = w.wahl(muster.stangen.slice(1)),
          t = 0.15 + 0.7 * w.zahl(),
          [A, B] = [muster.punkte[s.a], muster.punkte[s.b]],
          q = [rund(A[0] + (B[0] - A[0]) * t), rund(A[1] + (B[1] - A[1]) * t)];
        if (passt(q) && abstand(q, A, B).d <= ARM * 0.6) lage.bananen.push(q);
      }
    };
    amMuster(o.ziel);
    if (lage.bananen.length < o.ziel) continue;
    for (let i = 0; i < 60 && lage.bananen.length < o.bananen; i++) {
      const q = [rund(1 + w.zahl() * (lage.breite - 1.5)), rund(lage.fluss + 1.6 + w.zahl() * (lage.oben + 1 - lage.fluss - 1.6))];
      if (passt(q)) lage.bananen.push(q);
    }
    if (lage.bananen.length < o.bananen) continue;
    lage.bananen.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    lage.ziel = o.ziel;
    if (o.nester) {
      // Nester sperren naheliegende Wege, aber nicht die Musterbrücke
      for (let i = 0; i < 80 && lage.nester.length < o.nester; i++) {
        const q = [rund(1.5 + w.zahl() * (lage.breite - 2.5)), rund(lage.fluss + 2 + w.zahl() * (lage.oben - lage.fluss - 2)), 1];
        if (lage.bananen.some((b) => Math.hypot(b[0] - q[0], b[1] - q[1]) < 1.9)) continue;
        if (muster.stangen.some((s) => abstand(q, muster.punkte[s.a], muster.punkte[s.b]).d < 1.25)) continue;
        if (lage.nester.every((n) => Math.hypot(n[0] - q[0], n[1] - q[1]) > 3)) lage.nester.push(q);
      }
      if (lage.nester.length < o.nester) continue;
    }
    if (o.leicht !== true && loese(neuerBau(lage), lage.dreiecke - 1)) continue; // mit weniger Dreiecken wäre es geschenkt
    let geht = 0;
    if (!suche(neuerBau(lage), lage.dreiecke, () => ++geht >= Math.max(1, (o.loesungen ?? 1) - locker))) continue;
    if (o.rezepte !== undefined && REZEPTE.filter((q) => rezeptSiegt(lage, q)).length > o.rezepte + locker) continue;
    if (o.fehl && beinahe(lage)) continue;
    if (o.blind !== undefined && Array.from({ length: 10 }, (_, i) => spiele(lage, "blind", saat + i * 7919)).filter((q) => q.ok).length > o.blind)
      continue;
    return lage;
  }
  throw new Error("keine Lage zu Saat " + saat);
}

// ---------- gedachte Kinder (für Tests und Levelwahl) ----------
const normal = (w) => Math.sqrt(-2 * Math.log(w.zahl() + 1e-12)) * Math.cos(2 * Math.PI * w.zahl());
/** Eine Partie. kind: "raet" | "lang" | "blind" | "schaetzt" | "plant". fehler: Schätzfehler je Meter Stablänge */
export function spiele(lage, kind, saat, fehler = 0.09) {
  const w = wuerfel(saat),
    p = neuerBau(lage),
    tief = lage.dreiecke ?? 2;
  let boegen = lage.boegen ?? 2;
  /** geschätzter Bau: das Gelenk landet ungefähr da, wo das Kind es sich denkt */
  const geschaetzt = (q, z, k, e) => {
    const g = kopie(q);
    if (!e.ok) {
      // „blind“ kennt die Dreiecksungleichung nicht und stellt sich trotzdem eine Spitze vor
      const [A, B] = [q.punkte[k.a], q.punkte[k.b]],
        l = (i) => stueck(lage.kasten[i]).l ?? 5,
        la = (l(z.a ?? z.b) + l(z.b ?? z.a)) / 2,
        punkt = [0, 1].map((i) => (A[i] + B[i]) / 2 + k.n[i] * la * 0.8);
      const n = g.punkte.push(punkt) - 1;
      const i = g.stangen.push({ a: k.a, b: n, l: la }, { a: k.b, b: n, l: la });
      g.dreiecke.push({ stangen: [k.s, i - 2, i - 1], punkte: [k.a, k.b, n] });
      g.kasten = g.kasten.filter((x) => x !== z.a && x !== z.b);
      return g;
    }
    baue(g, z);
    const f = (fehler * (e.la + e.lb)) / 2;
    g.punkte[g.punkte.length - 1] = [e.punkt[0] + normal(w) * f, e.punkt[1] + normal(w) * f];
    return g;
  };
  const wert = (g) => {
    const u = urteil(g),
      x = Math.max(...g.punkte.map((q) => (q[1] <= lage.oben + 0.3 ? q[0] : 0)));
    return (
      (geschafft(g, u) ? 100 : 0) + (u.drueben >= 0 ? 10 : 0) + 3 * Math.min(u.bananen.length, lage.ziel) + Math.min(x, lage.breite) + w.zahl() * 0.01
    );
  };
  for (let zug = 0; zug < tief + 1 && !geschafft(p); zug++) {
    const alle = zuege(p, kind !== "raet" && kind !== "lang" && kind !== "blind");
    if (!alle.length) break;
    let z;
    if (kind === "raet") z = w.wahl(alle);
    else if (kind === "lang") {
      const l = (i) => (i === null ? 0 : (stueck(lage.kasten[i]).l ?? stueck(lage.kasten[i]).w / 15));
      z = alle.map((x) => ({ ...x, v: l(x.z.a) + l(x.z.b) + w.zahl() * 0.5 })).sort((a, b) => b.v - a.v)[0];
    } else {
      const rest = tief - p.dreiecke.length,
        plan = kind === "plant" && rest > 1;
      let liste = alle.map((x) => {
        const g = geschaetzt(p, x.z, x.k, x.e);
        return { ...x, g, v: wert(g) };
      });
      if (plan)
        for (const x of liste) {
          // zweites Dreieck in Gedanken, beim dritten zählt nur noch, wie weit es noch ist
          const nach = zuege(x.g).map((y) => wert(geschaetzt(x.g, y.z, y.k, y.e))),
            gut = nach.filter((v) => v >= 100).length;
          x.v = Math.max(x.v, gut ? 40 + 6 * Math.min(8, gut) : Math.max(0, ...nach) - 1);
        }
      liste.sort((a, b) => b.v - a.v);
      z = liste[0];
      // ein Bogenpaar zeigt den Ort genau: Der letzte Schritt wird damit geprüft
      for (let i = 0; i < liste.length && boegen >= 2 && liste[i].v >= 100; i++) {
        boegen -= 2;
        const g = kopie(p);
        baue(g, liste[i].z);
        z = geschafft(g) || !liste[i + 1] ? liste[i] : liste[i + 1];
      }
    }
    baue(p, z.z);
  }
  return { ok: geschafft(p), p };
}
