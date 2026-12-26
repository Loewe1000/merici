// Regeln der Containerflut, ohne DOM und three.js. Alle Längen in Metern, Volumen in Kubikmetern.
// Raum { l, b, h }: Länge längs im Schiff (x), Breite quer (z), Höhe bis zur Bordwand.
// hoehen[x + z · l] = Oberkante des obersten Pakets über diesem Bodenfeld. Ein Paket rutscht nur senkrecht.
import { wuerfel } from "../../spielwerk/zufall.js";

export const inhalt = (q) => q.l * q.b * q.h;
export const oberflaeche = ({ l, b, h }) => 2 * (l * b + l * h + b * h);
/** Höhe zu Länge und Breite, null wenn sie keine ganze Zahl ist */
export const hoeheZu = (v, l, b) => (v % (l * b) ? null : v / (l * b));

/** alle Formen eines Pakets, die in den leeren Raum passen, auch gedrehte: { l, b, h } */
export function formen(v, raum) {
  const aus = [];
  for (let l = 1; l <= raum.l; l++)
    for (let b = 1; b <= raum.b; b++) {
      const h = hoeheZu(v, l, b);
      if (h && h <= raum.h) aus.push({ l, b, h });
    }
  return aus;
}
/** So hängt ein neues Paket zuerst am Kran: möglichst lang, der Rest gedrungen, wie ein Container */
export const vorgabe = (v, raum) =>
  formen(v, raum).reduce((a, f) =>
    f.l > a.l || (f.l === a.l && (Math.abs(f.b - f.h) < Math.abs(a.b - a.h) || (Math.abs(f.b - f.h) === Math.abs(a.b - a.h) && f.b > a.b))) ? f : a,
  );

/** Wohin rutscht eine Form an der Stelle (x|z)? y = Unterkante, luecke = leerer Raum, der darunter für immer zu ist */
export function falle(hoehen, raum, f, x, z) {
  let y = 0,
    summe = 0;
  for (let i = x; i < x + f.l; i++)
    for (let k = z; k < z + f.b; k++) {
      const h = hoehen[i + k * raum.l];
      if (h > y) y = h;
      summe += h;
    }
  return { y, luecke: y * f.l * f.b - summe, ueber: Math.max(0, y + f.h - raum.h) };
}
function belegt(hoehen, raum, f, x, z, y) {
  const neu = hoehen.slice();
  for (let i = x; i < x + f.l; i++) for (let k = z; k < z + f.b; k++) neu[i + k * raum.l] = y + f.h;
  return neu;
}
/** alle Plätze eines Pakets: { l, b, h, x, z, y, luecke }, nur solche unter der Bordwand */
export function plaetze(hoehen, raum, v, hoechstLuecke = Infinity) {
  const aus = [];
  for (const f of formen(v, raum))
    for (let x = 0; x + f.l <= raum.l; x++)
      for (let z = 0; z + f.b <= raum.b; z++) {
        const q = falle(hoehen, raum, f, x, z);
        if (!q.ueber && q.luecke <= hoechstLuecke) aus.push({ ...f, x, z, y: q.y, luecke: q.luecke });
      }
  return aus;
}

/** Partie: lage = { raum, pakete, rest (so viel darf leer bleiben), folie (m² oder undefined) } */
export const neuePartie = (lage) => ({
  ...lage,
  hoehen: Array(lage.raum.l * lage.raum.b).fill(0),
  kisten: [],
  kai: [],
  i: 0,
  folieRest: lage.folie ?? null,
});

/** Legt das nächste Paket ab. Gibt { partie (neu), wo: "bord" | "kai" | "folie" (reicht nicht, nichts passiert), y, luecke, ueber, braucht } */
export function lege(p, f, x, z) {
  const v = p.pakete[p.i],
    q = falle(p.hoehen, p.raum, f, x, z),
    braucht = p.folieRest === null ? 0 : oberflaeche(f);
  if (p.folieRest !== null && braucht > p.folieRest) return { partie: p, wo: "folie", braucht, ...q };
  const rolle = p.folieRest === null ? null : p.folieRest - braucht;
  if (q.ueber) return { partie: { ...p, kai: [...p.kai, { ...f, v, nr: p.i }], i: p.i + 1 }, wo: "kai", braucht: 0, ...q };
  const kiste = { ...f, v, x, z, y: q.y, nr: p.i };
  return {
    partie: { ...p, hoehen: belegt(p.hoehen, p.raum, f, x, z, q.y), kisten: [...p.kisten, kiste], i: p.i + 1, folieRest: rolle },
    wo: "bord",
    braucht,
    ...q,
  };
}
/** Paket ohne Platz geht an den Kai */
export const anDenKai = (p) => ({ ...p, kai: [...p.kai, { ...vorgabe(p.pakete[p.i], p.raum), v: p.pakete[p.i], nr: p.i }], i: p.i + 1 });

/** Warum passt das nächste Paket nicht mehr? null = es passt noch, "platz" oder "folie" */
export function keinPlatz(p) {
  const alle = plaetze(p.hoehen, p.raum, p.pakete[p.i]);
  if (!alle.length) return "platz";
  return p.folieRest !== null && !alle.some((f) => oberflaeche(f) <= p.folieRest) ? "folie" : null;
}
const summe = (l) => l.reduce((a, b) => a + b, 0);
const amKai = (p) => summe(p.kai.map((k) => k.v));
/** leerer Raum unter Paketen, an den nichts mehr herankommt */
export const zugebaut = (p) => summe(p.hoehen) - summe(p.kisten.map(inhalt));
/** So viel bleibt mindestens leer: Die Pakete füllen den Raum genau, also fehlt am Ende das, was am Kai steht. */
export const sicherLeer = (p) => Math.max(zugebaut(p), amKai(p));
export const geladen = (p) => summe(p.kisten.map(inhalt));
export const leer = (p) => inhalt(p.raum) - geladen(p);
/** null = läuft noch */
export function ergebnis(p) {
  if (sicherLeer(p) > p.rest) return "verloren";
  return p.i >= p.pakete.length ? "geschafft" : null;
}

/** Flächen gleicher Höhe von oben gesehen, für die Zahlen im Plan: [[x, z, y]] mit der Mitte eines Feldes der Fläche */
export function plan({ hoehen, raum }) {
  const da = new Set(),
    aus = [];
  hoehen.forEach((y, start) => {
    if (da.has(start)) return;
    const l = [start];
    da.add(start);
    for (let i = 0; i < l.length; i++) {
      const x = l[i] % raum.l,
        z = Math.floor(l[i] / raum.l);
      for (const [a, c] of [
        [x + 1, z],
        [x - 1, z],
        [x, z + 1],
        [x, z - 1],
      ]) {
        const n = a + c * raum.l;
        if (a < 0 || c < 0 || a >= raum.l || c >= raum.b || da.has(n) || hoehen[n] !== y) continue;
        da.add(n);
        l.push(n);
      }
    }
    const ort = l.map((n) => [(n % raum.l) + 0.5, Math.floor(n / raum.l) + 0.5]),
      m = [0, 1].map((i) => summe(ort.map((o) => o[i])) / ort.length),
      nah = ort.reduce((a, o) => (Math.hypot(o[0] - m[0], o[1] - m[1]) < Math.hypot(a[0] - m[0], a[1] - m[1]) ? o : a));
    const [bx, bz] = [0, 1].map((i) => new Set(ort.map((o) => o[i])).size);
    aus.push([...(bx * bz === ort.length ? m : nah), y]);
  });
  return aus;
}

/** Zusammenhängende Lücken: [{ zellen: [[x, y, z]], v }], die größte zuerst. nurZu: nur die zugebauten */
export function luecken(p, nurZu = false) {
  const { l, b, h } = p.raum,
    voll = new Set(),
    nr = (x, y, z) => x + l * (z + b * y);
  for (const k of p.kisten)
    for (let x = k.x; x < k.x + k.l; x++) for (let y = k.y; y < k.y + k.h; y++) for (let z = k.z; z < k.z + k.b; z++) voll.add(nr(x, y, z));
  if (nurZu) for (let x = 0; x < l; x++) for (let z = 0; z < b; z++) for (let y = p.hoehen[x + z * l]; y < h; y++) voll.add(nr(x, y, z));
  const aus = [];
  for (let y = 0; y < h; y++)
    for (let z = 0; z < b; z++)
      for (let x = 0; x < l; x++) {
        if (voll.has(nr(x, y, z))) continue;
        const zellen = [[x, y, z]];
        voll.add(nr(x, y, z));
        for (let i = 0; i < zellen.length; i++)
          for (const [dx, dy, dz] of [
            [1, 0, 0],
            [-1, 0, 0],
            [0, 1, 0],
            [0, -1, 0],
            [0, 0, 1],
            [0, 0, -1],
          ]) {
            const [a, c, d] = [zellen[i][0] + dx, zellen[i][1] + dy, zellen[i][2] + dz];
            if (a < 0 || c < 0 || d < 0 || a >= l || c >= h || d >= b || voll.has(nr(a, c, d))) continue;
            voll.add(nr(a, c, d));
            zellen.push([a, c, d]);
          }
        aus.push({ zellen, v: zellen.length });
      }
  return aus.sort((a, c) => c.v - a.v);
}

/**
 * Löser: füllt von der Partie p aus den Rest mit möglichst wenig Folie, höchstens `rest` bleibt leer.
 * Gibt { zuege: [{ l, b, h, x, z } | null (an den Kai)], folie } oder null. Vollständige Suche mit Gedächtnis.
 * Bricht sie an der Grenze ab, ist das Ergebnis undefined: nicht bekannt.
 * merk: Gedächtnis für mehrere Fragen zu derselben Fracht (gleicher Raum, gleiche Pakete, gleicher rest)
 */
export function loese(p, { grenze = 400000, merk = new Map() } = {}) {
  const { raum, pakete, rest } = p;
  let knoten = 0;
  const spiegel = (a) => {
    // gespiegelte Lagen sind gleich schwer: eine davon genügt
    let best = null;
    for (const [sx, sz] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]) {
      let t = "";
      for (let z = 0; z < raum.b; z++) for (let x = 0; x < raum.l; x++) t += a[(sx ? raum.l - 1 - x : x) + (sz ? raum.b - 1 - z : z) * raum.l];
      if (best === null || t < best) best = t;
    }
    return best;
  };
  /** kleinste Folie ab Paket i, Infinity wenn es nicht geht */
  function suche(hoehen, i, zu, kai) {
    if (i === pakete.length) return 0;
    const s = i + "|" + zu + "|" + kai + "|" + spiegel(hoehen);
    if (merk.has(s)) return merk.get(s);
    if (++knoten > grenze) return Infinity;
    let best = Infinity;
    for (const f of plaetze(hoehen, raum, pakete[i], rest - zu)) {
      const o = oberflaeche(f);
      if (o >= best) continue;
      best = Math.min(best, o + suche(belegt(hoehen, raum, f, f.x, f.z, f.y), i + 1, zu + f.luecke, kai));
    }
    if (kai + pakete[i] <= rest) best = Math.min(best, suche(hoehen, i + 1, zu, kai + pakete[i]));
    merk.set(s, best);
    return best;
  }
  const gesamt = suche(p.hoehen, p.i, zugebaut(p), amKai(p));
  if (gesamt === Infinity) return knoten > grenze ? undefined : null;
  const zuege = [];
  let { hoehen, i } = p,
    zu = zugebaut(p),
    kai = amKai(p),
    ziel = gesamt;
  while (i < pakete.length) {
    const f = plaetze(hoehen, raum, pakete[i], rest - zu).find(
      (q) => oberflaeche(q) + suche(belegt(hoehen, raum, q, q.x, q.z, q.y), i + 1, zu + q.luecke, kai) === ziel,
    );
    if (f) {
      ziel -= oberflaeche(f);
      hoehen = belegt(hoehen, raum, f, f.x, f.z, f.y);
      zu += f.luecke;
      zuege.push({ l: f.l, b: f.b, h: f.h, x: f.x, z: f.z });
    } else {
      kai += pakete[i];
      zuege.push(null);
    }
    i++;
  }
  return { zuege, folie: gesamt };
}

/** Ist das Ziel von hier aus noch zu erreichen? null = zu lange gesucht, nicht bekannt */
export function schaffbar(p, merk) {
  if (sicherLeer(p) > p.rest) return false;
  const s = loese(p, { merk });
  return s === undefined ? null : !!s && (p.folieRest === null || s.folie <= p.folieRest);
}
/** Stände nacheinander (vor jedem Zug und am Ende): Nach wie vielen Zügen war das Ziel nicht mehr zu erreichen? null = nicht bekannt */
export function fehlerzug(staende) {
  for (let i = staende.length - 1; i >= 0; i--) {
    const s = schaffbar(staende[i]);
    if (s === null) return null;
    if (s) return i + 1;
  }
  return null;
}
/**
 * Warum bekommt das nächste Paket keine Folie mehr? form: die sparsamste, die noch hineinpasst (einzige: keine andere passt),
 * braucht: ihre Folie. klein: Eine andere Form käme mit dem Rest aus, passt aber nicht in die Lücken.
 */
export function folienGrund(p) {
  const v = p.pakete[p.i],
    sparsam = (l) => l.reduce((a, f) => (oberflaeche(f) < oberflaeche(a) ? f : a)),
    da = plaetze(p.hoehen, p.raum, v),
    form = sparsam(da);
  return {
    form,
    braucht: oberflaeche(form),
    klein: oberflaeche(sparsam(formen(v, p.raum))) <= p.folieRest,
    einzige: da.every((f) => oberflaeche(f) === oberflaeche(form)),
  };
}

/** Zerschneidet den Laderaum: Folge von Paketen, die ihn in dieser Reihenfolge genau füllt. vorrat = erlaubte Volumen */
export function zerschneide(raum, vorrat, [von, bis], w) {
  for (let versuch = 0; versuch < 4000; versuch++) {
    let hoehen = Array(raum.l * raum.b).fill(0),
      offen = inhalt(raum);
    const pakete = [];
    while (offen && pakete.length < bis) {
      const v = w.wahl(vorrat);
      if (v > offen) {
        if (offen < Math.min(...vorrat)) break;
        continue;
      }
      const f = plaetze(hoehen, raum, v, 0);
      if (!f.length) {
        if (!vorrat.some((u) => u <= offen && plaetze(hoehen, raum, u, 0).length)) break;
        continue;
      }
      const q = w.wahl(f);
      hoehen = belegt(hoehen, raum, q, q.x, q.z, q.y);
      offen -= v;
      pakete.push(v);
    }
    const gleiche = Math.max(...pakete.map((v) => pakete.filter((u) => u === v).length));
    if (!offen && pakete.length >= von && gleiche <= Math.ceil(pakete.length / 3)) return pakete;
  }
  return null;
}

/** Spielt eine Partie zu Ende: wahl(liste der Plätze, partie) entscheidet. Zum Messen, wie schwer eine Lage ist. */
export function spieleDurch(lage, wahl) {
  let p = neuePartie(lage);
  while (!ergebnis(p)) {
    const da = plaetze(p.hoehen, p.raum, p.pakete[p.i]).filter((f) => p.folieRest === null || oberflaeche(f) <= p.folieRest);
    if (!da.length) p = anDenKai(p);
    else {
      const f = wahl(da, p);
      p = lege(p, f, f.x, f.z).partie;
    }
  }
  return p;
}
const kleinste = (l, wert) => {
  const m = Math.min(...l.map(wert));
  return l.filter((f) => wert(f) === m);
};
/** Höhenstufen zwischen Nachbarfeldern, wenn f liegt: 0 = alles auf einer Ebene */
function stufen(p, f) {
  const n = belegt(p.hoehen, p.raum, f, f.x, f.z, f.y),
    { l, b } = p.raum;
  let s = 0;
  for (let x = 0; x < l; x++)
    for (let z = 0; z < b; z++) {
      const h = n[x + z * l];
      if (x + 1 < l && n[x + 1 + z * l] !== h) s++;
      if (z + 1 < b && n[x + (z + 1) * l] !== h) s++;
    }
  return s;
}
export const SPIELWEISEN = {
  /** irgendeine Form irgendwohin */
  zufall: (w) => (da) => w.wahl(da),
  /** lässt jedes Paket, wie es am Kran hängt, und sucht nur einen guten Platz */
  ungeformt: (w) => (da, p) => {
    const v = vorgabe(p.pakete[p.i], p.raum),
      l = da.filter((f) => f.l === v.l && f.b === v.b);
    return w.wahl(kleinste(l.length ? l : da, (f) => f.luecke));
  },
  /** immer die gedrungenste Form: kennt zu jedem Volumen nur eine Zerlegung */
  einform: (w) => (da) => w.wahl(kleinste(kleinste(da, oberflaeche), (f) => f.luecke)),
  /** kennt alle Formen und lässt keine Lücke, denkt aber nicht voraus */
  ordentlich: (w) => (da) => w.wahl(kleinste(da, (f) => f.luecke)),
  /** Faustregel ohne Rechnen: keine Lücke, an die tiefste Stelle, so flach wie möglich */
  flach: (w) => (da) => w.wahl(kleinste(kleinste(kleinste(da, (f) => f.luecke), (f) => f.y), (f) => f.h)),
  /** Faustregel: keine Lücke, an die tiefste Stelle, oben möglichst eben */
  glatt: (w) => (da, p) => w.wahl(kleinste(kleinste(kleinste(da, (f) => f.luecke), (f) => f.y), (f) => stufen(p, f))),
  /** kennt alle Formen und denkt an die Pakete, die es schon sieht */
  planer: (w) => (da, p) => {
    const passt = (hoehen, i, n) =>
      n === 0 ||
      i >= p.pakete.length ||
      plaetze(hoehen, p.raum, p.pakete[i], 0).some((f) => passt(belegt(hoehen, p.raum, f, f.x, f.z, f.y), i + 1, n - 1));
    const klein = w.mische(kleinste(da, (f) => f.luecke)),
      gut = klein.filter((f) => passt(belegt(p.hoehen, p.raum, f, f.x, f.z, f.y), p.i + 1, p.sicht ?? 2)),
      l = gut.length ? gut : klein;
    return p.folieRest === null ? l[0] : kleinste(l, oberflaeche)[0];
  },
};
/** Anteil gewonnener Partien einer Spielweise */
export function quote(lage, art, n, saat = 1) {
  const wahl = SPIELWEISEN[art](wuerfel(saat));
  let gut = 0;
  for (let i = 0; i < n; i++) if (ergebnis(spieleDurch(lage, wahl)) === "geschafft") gut++;
  return gut / n;
}

const SCHIFFE = [
  { raum: { l: 4, b: 3, h: 3 }, vorrat: [4, 6, 8, 9, 12], n: [4, 6] },
  { raum: { l: 4, b: 4, h: 3 }, vorrat: [4, 6, 8, 9, 12, 16], n: [5, 6] },
  { raum: { l: 5, b: 4, h: 4 }, vorrat: [4, 6, 8, 10, 12, 16, 18, 20, 24], n: [6, 7] },
  { raum: { l: 6, b: 4, h: 3 }, vorrat: [6, 8, 9, 10, 12, 16, 18, 20, 24], n: [5, 7] },
];
/** Neue Lage: immer schaffbar, mit Vorausschau meistens, ohne selten */
export function zufallslage(saat, sicht = 3) {
  const w = wuerfel(saat);
  for (;;) {
    const s = w.wahl(SCHIFFE),
      pakete = zerschneide(s.raum, s.vorrat, s.n, w);
    if (!pakete) continue;
    const lage = { raum: s.raum, pakete, rest: 0, sicht };
    if (w.zahl() < 0.5) lage.folie = loese(neuePartie(lage)).folie + (inhalt(s.raum) > 60 ? 6 : 2);
    const blind = quote(lage, "ordentlich", 60, saat);
    if (blind > 0.35 || quote(lage, "flach", 30, saat) > 0.3 || quote(lage, "glatt", 30, saat) > 0.5) continue;
    if (quote(lage, "ungeformt", 20, saat) > 0.2 || quote(lage, "planer", 10, saat) < 0.7) continue;
    return lage;
  }
}
