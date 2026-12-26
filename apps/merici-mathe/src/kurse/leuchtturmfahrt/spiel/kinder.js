// Gedachte Kinder zum Messen der Level (nur für Tests und die Auswahl der Lagen, im Spiel nicht benutzt).
import { wuerfel } from "../../spielwerk/zufall.js";
import { FELD, abstand, bestes, beute, fahrt, gleich, zuege } from "./regeln.js";

const alle = (n) => Array.from({ length: n }, (_, i) => i);
const reihe = (t) => [...t].sort((a, b) => a - b).join();

// ---------- Kinder, die nur schauen: Zahl der Versuche bis zum Sieg (99: nie)
const glocke = (z) => Array.from({ length: 12 }, () => z.zahl()).reduce((a, b) => a + b) - 6;
const schaffbar = (lage, x) => x.fang.length + (lage.fahrten[1]
  ? bestes(lage, 1, alle(lage.flaschen.length).filter((i) => !x.fang.includes(i)), x.tuerme).wert : 0) >= lage.ziel;
/** schätzt jeden Abstand mit relativem Fehler und probiert die besten Aufstellungen der Reihe nach, bei zwei Fahrten zählt die erste */
export function augenmass(lage, z, fehler = 0.1) {
  const d = lage.flaschen.map((q) => lage.inseln.map((i) => abstand(q, i) * (1 + fehler * glocke(z)))),
    wert = (x) => {
      const f = fahrt(lage, x.tuerme),
        teile = [...f.teile, ...(f.gabel ? [f.gabel.wahl[x.zweig]] : [])];
      return lage.flaschen.reduce((s, q, i) => {
        const t = teile.find((t) => {
          const l = abstand(t.von, t.bis) || 1,
            p = ((q[0] - t.von[0]) * (t.bis[0] - t.von[0]) + (q[1] - t.von[1]) * (t.bis[1] - t.von[1])) / l;
          return p > -0.5 && p < l + 0.5;
        });
        return t ? s + Math.exp(-(((d[i][x.tuerme[t.paar[0]]] - d[i][x.tuerme[t.paar[1]]]) / 0.45) ** 2)) : s;
      }, 0);
    },
    da = new Set();
  for (const { x } of zuege(lage, lage.fahrten[0], alle(lage.flaschen.length)).map((x) => ({ x, w: wert(x) })).sort((a, b) => b.w - a.w)) {
    const name = reihe(x.tuerme) + x.zweig;
    if (da.has(name)) continue;
    da.add(name);
    if (schaffbar(lage, x)) return da.size;
  }
  return 99;
}
/** sieht gerade Reihen von Flaschen und stellt zwei Inseln auf, die gespiegelt aussehen (nur zwei Türme) */
export function reihensucher(lage, z, fehler = 0.5) {
  const F = lage.flaschen,
    reihen = new Map(),
    kand = [];
  for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
    const l = abstand(F[i], F[j]),
      d = [(F[j][0] - F[i][0]) / l, (F[j][1] - F[i][1]) / l],
      m = alle(F.length).filter((k) => Math.abs((F[k][0] - F[i][0]) * d[1] - (F[k][1] - F[i][1]) * d[0]) < 1e-6);
    if (m.length > 2) reihen.set(m.join(), { n: m.length, p: F[i], d });
  }
  for (const r of reihen.values()) lage.inseln.forEach((a, i) => lage.inseln.forEach((b, j) => {
    if (j <= i) return;
    const t = (a[0] - r.p[0]) * r.d[0] + (a[1] - r.p[1]) * r.d[1],
      s = [2 * (r.p[0] + r.d[0] * t) - a[0], 2 * (r.p[1] + r.d[1] * t) - a[1]];
    if (abstand(s, a) >= 0.8) kand.push({ t: [i, j], wert: r.n - Math.abs(abstand(s, b) + (z.zahl() + z.zahl() + z.zahl() - 1.5) * 2 * fehler) });
  }));
  const da = new Set();
  for (const k of kand.sort((a, b) => b.wert - a.wert)) {
    if (da.has(k.t.join())) continue;
    da.add(k.t.join());
    const f = fahrt(lage, k.t);
    if (f && schaffbar(lage, { tuerme: k.t, fang: beute(f) })) return da.size;
  }
  return 99;
}
/** Anteil der Kinder, die es in höchstens k Versuchen schaffen */
export function quote(wie, lage, k = 1, n = 200, saat = 5) {
  const z = wuerfel(saat);
  let s = 0;
  for (let i = 0; i < n; i++) s += wie(lage, z) <= k;
  return s / n;
}

// ---------- Gedachte Kinder: geben für eine Lage die gefangenen Flaschen einer Partie zurück
function spiele(lage, waehle) {
  let frei = alle(lage.flaschen.length),
    vorher = null,
    summe = 0;
  for (const plan of lage.fahrten) {
    const liste = zuege(lage, plan, frei, vorher);
    if (!liste.length) break;
    const zug = waehle(liste, plan, frei);
    summe += zug.fang.length;
    frei = frei.filter((i) => !zug.fang.includes(i));
    vorher = zug.tuerme;
  }
  return summe;
}
const zumSegment = (q, a, b) => {
  const l = abstand(a, b),
    t = Math.max(0, Math.min(1, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / l ** 2));
  return abstand(q, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
};
const paare = (t) => (t.length === 2 ? [[t[0], t[1]]] : [[t[0], t[1]], [t[0], t[2]], [t[1], t[2]]]);
/** welche Flaschen nach den gemessenen Abständen erreicht werden (ohne Land zu beachten) */
function gesehen(lage, zug, frei) {
  if (zug.art === "kette") {
    const m = lage.inseln[zug.tuerme[0]],
      r = abstand(m, zug.p);
    return frei.filter((i) => Math.abs(abstand(lage.flaschen[i], m) - r) < 0.06).length;
  }
  const [a, b, c] = zug.tuerme,
    P = c === undefined ? [[a, b]] : [[a, b], zug.zweig ? [b, c] : [a, c]];
  return frei.filter((i) => {
    const q = lage.flaschen[i];
    return P.some(([x, y]) => {
      const X = lage.inseln[x],
        Y = lage.inseln[y],
        dritter = zug.tuerme.find((t) => t !== x && t !== y);
      if (dritter !== undefined && abstand(q, lage.inseln[dritter]) < abstand(q, X) - 0.3) return false;
      return Math.abs(abstand(q, X) - abstand(q, Y)) < 0.06;
    });
  }).length;
}
const hoechste = (z, liste, wert) => {
  let b = -1e9,
    w = [];
  for (const x of liste) {
    const k = wert(x);
    if (k > b + 1e-9) (b = k), (w = [x]);
    else if (k > b - 1e-9) w.push(x);
  }
  return z.wahl(w);
};
export const KINDER = {
  /** stellt irgendwo auf */
  raet: (z) => (l) => z.wahl(l),
  /** glaubt, das Boot fährt von Turm zu Turm */
  verbindung: (z, lage) => (l, plan, frei) => hoechste(z, l, (x) => (x.art === "kette" ? 0
    : frei.filter((i) => paare(x.tuerme).some(([a, b]) => zumSegment(lage.flaschen[i], lage.inseln[a], lage.inseln[b]) < 0.4)).length)),
  /** stellt Türme so nah wie möglich an die Flaschen */
  nah: (z, lage) => (l, plan, frei) => hoechste(z, l, (x) =>
    x.tuerme.reduce((s, t) => s + frei.filter((i) => abstand(lage.flaschen[i], lage.inseln[t]) < 2.3).length, 0)),
  /** achtet nur darauf, dass eine Flasche genau in der Mitte zwischen den Türmen liegt */
  mitte: (z, lage) => (l, plan, frei) => hoechste(z, l, (x) => (x.art === "kette" ? 0
    : paare(x.tuerme).filter(([a, b]) => {
      const A = lage.inseln[a], B = lage.inseln[b];
      return frei.some((i) => abstand(lage.flaschen[i], [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]) < 0.6);
    }).length)),
  /** misst genau, prüft aber nur sechs Aufstellungen und nimmt die beste, Land übersieht es */
  misst: (z, lage) => (l, plan, frei) => {
    const genau = (x) => gesehen(lage, x, frei),
      beste = (liste) => {
        const gut = liste.filter((x) => genau(x) >= 2);
        return hoechste(z, z.mische(gut.length ? gut : liste).slice(0, 6), genau);
      };
    if (l[0].tuerme.length < 3) return beste(l);
    // zu dritt: erst die ersten zwei Türme, dann der dritte
    const zuerst = zuege(lage, { ...plan, tuerme: 2 }, frei);
    for (let i = 0; i < 3; i++) {
      const t = beste(zuerst).tuerme,
        dann = l.filter((x) => t.every((k, j) => x.tuerme[j] === k));
      if (dann.length) return beste(dann);
    }
    return beste(l);
  },
  /** misst genau und vergleicht alles, achtet auf Inseln im Weg, plant aber die zweite Fahrt nicht */
  plant: (z) => (l) => hoechste(z, l, (x) => x.fang.length),
};
export function erfolg(lage, kind, n = 200, saat = 1) {
  const z = wuerfel(saat * 7919);
  let k = 0;
  for (let i = 0; i < n; i++) k += spiele(lage, KINDER[kind](z, lage)) >= lage.ziel;
  return k / n;
}
/** eine Lage als Text, zum Ansehen */
export function bild(lage) {
  const z = [];
  for (let y = FELD.h; y >= 0; y--)
    z.push(y + " " + Array.from({ length: FELD.b + 1 }, (_, x) => {
      const i = lage.inseln.findIndex((q) => gleich(q, [x, y]));
      return i >= 0 ? String.fromCharCode(65 + i) : lage.flaschen.some((q) => gleich(q, [x, y])) ? "o"
        : lage.felsen.some((q) => gleich(q, [x, y])) ? "#" : "·";
    }).join(" "));
  return z.join("\n") + "\n  0 1 2 3 4 5 6 7 8 9 0 1";
}
