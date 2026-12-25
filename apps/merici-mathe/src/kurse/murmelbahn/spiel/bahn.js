// Murmelbahn: Funktionsstücke und Rollphysik (ohne DOM, in Node testbar).
// Ein Teil = { typ, von, bis, p: {…} }. Die Murmel wird vorab ganz durchgerechnet und danach nur noch abgespielt.
export const R = 0.25,
  G = 9.5,
  FELD = { x0: -8, x1: 8, y0: 0, y1: 9 };
const klemm = (w, a, b) => Math.min(b, Math.max(a, w));

/** Bausteine: Parameter mit Schritt, Grenzen und Startwert */
export const TYPEN = {
  gerade: { name: "Gerade", p: { m: [0.25, -4, 4, -0.5], b: [0.5, -8, 16, 4] }, f: ({ m, b }, x) => m * x + b },
  parabel: { name: "Parabel", p: { a: [0.1, -2, 2, 0.2], d: [0.5, -8, 8, 0], e: [0.5, -4, 9, 1] }, f: ({ a, d, e }, x) => a * (x - d) ** 2 + e },
  sinus: { name: "Sinus", p: { a: [0.25, -3, 3, 0.5], d: [0.5, -8, 8, 0], e: [0.5, 0, 9, 3] }, f: ({ a, d, e }, x) => a * Math.sin(x - d) + e },
  exp: { name: "Exponential", p: { a: [0.5, -6, 8, 1], b: [0.1, 0.3, 2, 0.6], e: [0.5, -2, 9, 1] }, f: ({ a, b, e }, x) => a * b ** x + e },
};
/** Tangententeil: läuft auf der festen Kurve bis x0 und danach gerade mit der Steigung m weiter */
export const wert = (t, x) => (t.typ === "fest" ? t.f(x) : t.typ === "tangente" ? t.kurve.f(t.p.x0) + t.p.m * (x - t.p.x0) : TYPEN[t.typ].f(t.p, x));

export function punkte(t, schritt = 0.05) {
  const n = Math.max(2, Math.ceil((t.bis - t.von) / schritt)),
    l = [];
  for (let i = 0; i <= n; i++) {
    const x = t.von + ((t.bis - t.von) * i) / n,
      y = wert(t, x);
    if (y > -3 && y < 14) l.push([x, y]);
    else if (l.length > 1) break;
    else l.length = 0;
  }
  return l;
}

/** Übergang zwischen zwei Teilen, deren Enden nah beieinander liegen (höchstens eine Einheit auseinander oder überlappend).
 *  Zahlen und Steigungen rasten in Schritten ein, exakt glatt geht deshalb selten. Passt es ungefähr, verbindet ein Holzstück
 *  die Enden glatt: höchstens 0,5 Höhenunterschied und 30° Knick. Die Naht zur festen Kurve bekommt keins, dort ist die Steigung die Aufgabe.
 *  Ergebnis je Naht: { l, r (Index), x, stufe (rechts − links), sl, sr (Steigungen), glatt, a, b, punkte } */
export const STUFE = 0.5,
  KNICK = Math.PI / 6,
  HALBE = 0.4;
export function uebergaenge(teile) {
  const st = (t, x) => (wert(t, x + 1e-4) - wert(t, x - 1e-4)) / 2e-4,
    l = [];
  teile.forEach((A, i) =>
    teile.forEach((B, j) => {
      if (i === j || A.typ === "fest" || B.typ === "fest" || B.typ === "tangente" || B.von <= A.von || B.bis <= A.bis || Math.abs(B.von - A.bis) > 1)
        return;
      const x = (A.bis + B.von) / 2,
        ya = wert(A, x),
        yb = wert(B, x),
        sl = st(A, x),
        sr = st(B, x),
        stufe = yb - ya,
        a = x - HALBE,
        b = x + HALBE;
      if (!(Math.abs(stufe) < 0.8) || ya < -0.4 || ya > 9.4) return;
      const glatt = Math.abs(stufe) <= STUFE + 1e-6 && Math.abs(Math.atan(sr) - Math.atan(sl)) <= KNICK && a > A.von + 0.05 && b < B.bis - 0.05,
        n = { l: i, r: j, x, stufe, sl, sr, glatt, a, b, punkte: null };
      if (glatt) {
        const w = b - a,
          y0 = wert(A, a),
          y1 = wert(B, b),
          m0 = st(A, a) * w,
          m1 = st(B, b) * w;
        n.punkte = Array.from({ length: 17 }, (_, k) => {
          const q = k / 16,
            c = q * q * q,
            d = q * q;
          return [a + w * q, (2 * c - 3 * d + 1) * y0 + (c - 2 * d + q) * m0 + (3 * d - 2 * c) * y1 + (c - d) * m1];
        });
      }
      l.push(n);
    }),
  );
  // jedes Ende höchstens einmal verbinden, das besser passende zuerst
  const zu = new Set();
  return l
    .sort((p, q) => Math.abs(p.stufe) - Math.abs(q.stufe))
    .filter((n) => {
      const k = ["l" + n.l, "r" + n.r];
      if (k.some((e) => zu.has(e))) return false;
      k.forEach((e) => zu.add(e));
      return true;
    });
}
/** Teile, wie sie auf dem Brett liegen: an verbundenen Enden gekürzt */
export const gekuerzt = (teile, naehte) =>
  teile.map((t, i) => {
    const r = naehte.find((n) => n.glatt && n.l === i),
      l = naehte.find((n) => n.glatt && n.r === i);
    return r || l ? { ...t, von: l ? l.b : t.von, bis: r ? r.a : t.bis } : t;
  });

/** Rechnet den ganzen Lauf. Ergebnis: Weg im 1/120-s-Takt, eingesammelte Sterne mit Zeit, Stöße (für Klang und Funken),
 *  ende = warum er aufhört: "knick" | "liegt" | "pendelt" | "unten" | "seite" | "zeit" | "fertig", ab = x der letzten Berührung (null: nie).
 *  knick = { x0, y0, soll, ist }: Passt die Steigung der Rampe bei x0 nicht zur Kurve, springt die Murmel dort aus der Bahn.
 *  Nach dem Knick zählt kein Stern mehr. */
export function lauf(teile, start, sterne, { fang = 0.46, max = 16, schub = 0, knick = null } = {}) {
  const naehte = uebergaenge(teile),
    linien = [
      ...gekuerzt(teile, naehte).map((t, j) => ({ l: punkte(t), j })),
      ...naehte.filter((n) => n.glatt).map((n) => ({ l: n.punkte, j: n.r })),
    ],
    dt = 1 / 960;
  let [x, y] = start,
    vx = schub,
    vy = 0,
    steht = 0;
  const weg = [],
    geholt = [],
    stoss = [],
    offen = new Set(sterne.keys());
  const stolper = knick && Math.abs(knick.soll - knick.ist) > 0.01 ? knick : null;
  let raus = false,
    ende = "zeit",
    ab = null,
    richtung = 0,
    wenden = 0,
    kennt = new Set(); // Pendeln: zweimal gewendet, kein neues Teil und kein neuer Stern
  for (let k = 0; k * dt < max; k++) {
    vy -= G * dt;
    x += vx * dt;
    y += vy * dt;
    let auf = -1;
    if (!raus)
      linien.forEach(({ l, j }) => {
        if (l.length < 2 || x < l[0][0] - R || x > l.at(-1)[0] + R) return;
        const br = (l.at(-1)[0] - l[0][0]) / (l.length - 1),
          i0 = klemm(Math.floor((x - R - l[0][0]) / br), 0, l.length - 2),
          i1 = klemm(Math.ceil((x + R - l[0][0]) / br), 1, l.length - 1);
        let best = R,
          nx = 0,
          ny = 0;
        for (let i = i0; i < i1; i++) {
          const [ax, ay] = l[i],
            bx = l[i + 1][0] - ax,
            by = l[i + 1][1] - ay,
            t = klemm(((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by), 0, 1);
          const ex = x - ax - t * bx,
            ey = y - ay - t * by,
            d = Math.hypot(ex, ey);
          if (d < best && d > 1e-9) {
            best = d;
            nx = ex / d;
            ny = ey / d;
          }
        }
        if (best < R) {
          x += nx * (R - best);
          y += ny * (R - best);
          auf = j;
          const vn = vx * nx + vy * ny;
          if (vn < 0) {
            const hart = -vn;
            if (hart > 0.9) stoss.push({ t: k * dt, x, y, hart });
            const zurueck = hart > 0.9 ? 1.22 : 1;
            vx -= zurueck * vn * nx;
            vy -= zurueck * vn * ny;
          }
          const reib = 1 - 0.035 * dt;
          vx *= reib;
          vy *= reib;
        }
      });
    if (
      stolper &&
      !raus &&
      y < stolper.y0 + 0.9 &&
      ((auf === 1 && Math.abs(x - stolper.x0) < 0.6) || (x >= stolper.x0 && x - vx * dt < stolper.x0))
    ) {
      raus = true;
      vx *= 0.3;
      vy = 2.4;
      stoss.push({ t: k * dt, x, y, hart: 5 });
    }
    if (auf >= 0) {
      ab = x;
      if (!kennt.has(auf)) {
        kennt.add(auf);
        wenden = 0;
      }
      const s = Math.abs(vx) > 0.15 ? Math.sign(vx) : 0;
      if (s) {
        if (richtung && s !== richtung) wenden++;
        richtung = s;
      }
    }
    if (k % 8 === 0) weg.push([x, y, auf]);
    if (!raus)
      for (const i of offen)
        if (Math.hypot(sterne[i][0] - x, sterne[i][1] - y) < fang) {
          offen.delete(i);
          geholt.push({ i, t: k * dt });
          wenden = 0;
        }
    if (y < -0.6 || x < -8.8 || x > 8.8) {
      ende = y < -0.6 ? "unten" : "seite";
      break;
    }
    if (offen.size && wenden >= 2) {
      ende = "pendelt";
      break;
    }
    steht = Math.hypot(vx, vy) < 0.12 ? steht + dt : 0;
    if (steht > 0.5) {
      ende = "liegt";
      break;
    }
    if (!offen.size && geholt.length && k * dt > geholt.at(-1).t + 0.7) {
      ende = "fertig";
      break;
    }
  }
  return { weg, geholt, stoss, alle: offen.size === 0, ende: raus ? "knick" : ende, ab };
}

/** Term als Teile für das Einstellen: HTML-Text oder { p: Parameter, art: "roh" | "plus" | "minus" (zeigt −p mit Rechenzeichen) } */
export function term(t) {
  const x = '<i class="v">x</i>',
    mal = '<span class="op">·</span>';
  if (t.typ === "gerade") return [{ p: "m", art: "roh", als: "bruch" }, mal + x, { p: "b", art: "plus" }];
  if (t.typ === "parabel") return [{ p: "a", art: "roh" }, `${mal}(${x}`, { p: "d", art: "minus" }, ")<sup>2</sup>", { p: "e", art: "plus" }];
  if (t.typ === "sinus")
    return [{ p: "a", art: "roh" }, `${mal}<span class="fn">sin</span>(${x}`, { p: "d", art: "minus" }, ")", { p: "e", art: "plus" }];
  if (t.typ === "exp") return [{ p: "a", art: "roh" }, mal, { p: "b", art: "roh" }, `<sup>${x}</sup>`, { p: "e", art: "plus" }];
  return [];
}

/** feste Kurve bis x0 und danach die angebaute Gerade */
export const kurventeile = (k, { x0, m, bis = 8 }) => [
  { typ: "fest", f: k.f, k, von: k.von, bis: x0 },
  { typ: "tangente", kurve: k, von: x0, bis, p: { x0, m } },
];
/** So weit nach rechts darf P: nicht unter die x-Achse, nicht oben aus dem Brett, höchstens bis 7 oder bis zur Angabe der Bahn */
export function groesstesX0(k, bisP = 7) {
  let x = bisP;
  while (x > -8 && (k.f(x) < 0 || k.f(x) > 8.5)) x--;
  return x;
}
/** Zusatzangaben für lauf(): Anschub und, bei angebauter Rampe, die beiden Steigungen an der Nahtstelle */
export const optionen = (schub, k, t) => ({ schub, knick: k ? { x0: t.x0, y0: k.f(t.x0), soll: k.s(t.x0), ist: t.m } : null });
