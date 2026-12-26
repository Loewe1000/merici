// Regeln von „Weichenwerk“, ohne DOM und three.js: Netze aus Weichen, Kugeln zufällig laufen lassen, Chancen, Löser, Erzeuger, gedachte Kinder.
//
// lage    { netz, drehen, kugeln (feste Zahl je Öffnen) | vorrat + nachlegen, bretter }
//         Der Schieber geht auf jedem Brett einmal auf, dazu nachlegen-mal im ganzen Level noch einmal
// brett   { weichen: [[1, 3], …] (Anteil nach links), gaeste: [{ fach, braucht } | { fach, hoechstens }], fest: { Platz: Bruch } }
// stellung  je Platz { w (Nummer im Kasten), um (umgedreht) } oder null; feste Plätze bleiben null
import { wuerfel } from "../../spielwerk/zufall.js";
import { LAGEN } from "./zufall-lagen.js";

export const SCHRITT = 10;

// ---------- Netze: x in Fachbreiten, reihe von oben. Ziel eines Astes: k = nächster Platz, f = Fach ----------
export const NETZE = {
  /** zwei Reihen, jedes Fach hat genau einen Weg */
  baum: {
    reihen: 2,
    knoten: [
      { x: 0, reihe: 0, zu: [{ k: 1 }, { k: 2 }] },
      { x: -1, reihe: 1, zu: [{ f: 0 }, { f: 1 }] },
      { x: 1, reihe: 1, zu: [{ f: 2 }, { f: 3 }] },
    ],
    faecher: [-1.5, -0.5, 0.5, 1.5],
  },
  /** zwei Reihen, zur Mitte führen zwei Wege */
  mitte: {
    reihen: 2,
    knoten: [
      { x: 0, reihe: 0, zu: [{ k: 1 }, { k: 2 }] },
      { x: -0.7, reihe: 1, zu: [{ f: 0 }, { f: 1 }] },
      { x: 0.7, reihe: 1, zu: [{ f: 1 }, { f: 2 }] },
    ],
    faecher: [-1.4, 0, 1.4],
  },
  /** drei Reihen: Der unterste Platz bekommt Kugeln von links und von rechts */
  raute: {
    reihen: 3,
    knoten: [
      { x: 0, reihe: 0, zu: [{ k: 1 }, { k: 2 }] },
      { x: -0.9, reihe: 1, zu: [{ f: 0 }, { k: 3 }] },
      { x: 0.9, reihe: 1, zu: [{ k: 3 }, { f: 3 }] },
      { x: 0, reihe: 2, zu: [{ f: 1 }, { f: 2 }] },
    ],
    faecher: [-1.5, -0.5, 0.5, 1.5],
  },
};
/** Alle Wege in ein Fach: je Weg eine Liste [Platz, Seite] (Seite 0 = links) */
const wegMerk = new Map();
export function wege(netz, fach) {
  const key = netz + fach;
  if (!wegMerk.has(key)) wegMerk.set(key, sucheWege(netz, fach));
  return wegMerk.get(key);
}
function sucheWege(netz, fach) {
  const N = NETZE[netz],
    aus = [];
  const geh = (k, weg) =>
    N.knoten[k].zu.forEach((z, s) => {
      const neu = [...weg, [k, s]];
      if (z.f === fach) aus.push(neu);
      else if (z.k !== undefined) geh(z.k, neu);
    });
  geh(0, []);
  return aus;
}

// ---------- Brüche als [Zähler, Nenner] ----------
const ggt = (a, b) => (b ? ggt(b, a % b) : a);
export const kuerze = ([z, n]) => {
  const g = ggt(z, n) || 1;
  return [z / g, n / g];
};
export const mal = (a, b) => kuerze([a[0] * b[0], a[1] * b[1]]);
export const plus = (a, b) => kuerze([a[0] * b[1] + b[0] * a[1], a[1] * b[1]]);
export const rest = ([z, n]) => [n - z, n];
export const wert = ([z, n]) => z / n;

// ---------- Aufstellung ----------
export const leer = (lage, brett) => NETZE[lage.netz].knoten.map(() => null);
/** Bruch an einem Ast oder null, wenn dort noch keine Weiche liegt */
export function ast(brett, stellung, k, seite) {
  const s = stellung[k],
    b = brett.fest?.[k] ?? (s ? brett.weichen[s.w] : null);
  if (!b) return null;
  const links = s?.um ? rest(b) : b;
  return seite ? rest(links) : links;
}
export const fertig = (brett, stellung) => stellung.every((s, k) => s || brett.fest?.[k]);
/** Wahrscheinlichkeit je Fach als Bruch */
export function anteile(lage, brett, stellung) {
  return NETZE[lage.netz].faecher.map((_, f) =>
    wege(lage.netz, f)
      .map((w) => w.map(([k, s]) => ast(brett, stellung, k, s)).reduce(mal, [1, 1]))
      .reduce(plus, [0, 1]),
  );
}

// ---------- Kugeln ----------
/** Lässt n Kugeln laufen, jede entscheidet an jeder Weiche neu. zufall(): 0 bis unter 1 */
export function lasse(lage, brett, stellung, n, zufall = Math.random) {
  const K = NETZE[lage.netz].knoten,
    links = K.map((_, k) => wert(ast(brett, stellung, k, 0))),
    zahl = K.map(() => [0, 0]),
    faecher = NETZE[lage.netz].faecher.map(() => 0),
    bahnen = [];
  for (let i = 0; i < n; i++) {
    const bahn = [];
    for (let k = 0; ;) {
      const u = zufall(),
        s = u < links[k] ? 0 : 1,
        z = K[k].zu[s]; // u ist auch die Stelle, an der die Kugel auf das Dach trifft
      bahn.push([k, s, u]);
      zahl[k][s]++;
      if (z.f !== undefined) {
        faecher[z.f]++;
        bahnen.push({ bahn, fach: z.f });
        break;
      }
      k = z.k;
    }
  }
  return { n, zahl, faecher, bahnen };
}

// ---------- Partie ----------
export function neuePartie(lage, p = {}) {
  Object.assign(p, { nr: 0, vorrat: lage.vorrat ?? 0, nach: lage.nachlegen ?? 0, benutzt: 0 });
  return beginneBrett(lage, p);
}
/** Neues Brett. Der Stand davor bleibt gemerkt: Nach einem Fehler geht es hier weiter, nicht ganz vorn */
export function beginneBrett(lage, p, nr = p.nr) {
  Object.assign(p, { nr, da: NETZE[lage.netz].faecher.map(() => 0), regen: [], start: { vorrat: p.vorrat, nach: p.nach, benutzt: p.benutzt } });
  return p;
}
export function nochmal(lage, p) {
  Object.assign(p, p.start);
  return beginneBrett(lage, p);
}
export const brettVon = (lage, p) => lage.bretter[p.nr];
export const maxKugeln = (lage, p) => (lage.kugeln ? (brettVon(lage, p).kugeln ?? lage.kugeln) : p.vorrat);
/** Geht der Schieber auf diesem Brett noch auf? */
export const gehtAuf = (lage, p) => !p.regen.length || (!lage.kugeln && p.nach > 0);
export function oeffne(lage, p, stellung, n, zufall) {
  const brett = brettVon(lage, p);
  if (!fertig(brett, stellung) || n <= 0 || n > maxKugeln(lage, p) || !gehtAuf(lage, p)) return null;
  const e = lasse(lage, brett, stellung, n, zufall),
    p0 = anteile(lage, brett, stellung);
  if (!lage.kugeln) {
    p.vorrat -= n;
    if (p.regen.length) p.nach--;
  }
  p.benutzt += n;
  e.faecher.forEach((z, f) => (p.da[f] += z));
  Object.assign(e, { stellung: stellung.map((s) => (s ? { ...s } : null)), anteile: p0, erwartet: p0.map((a) => wert(a) * n) });
  p.regen.push(e);
  return e;
}
export const fehlt = (p, g) => (g.braucht ? Math.max(0, g.braucht - p.da[g.fach]) : 0);
export const wach = (p, g) => g.hoechstens !== undefined && p.da[g.fach] > g.hoechstens;
/** "satt" (Brett geschafft), "wach", "hungrig" (nachlegen geht), "zu" (Nachlegen verbraucht), "leer" (Kugeln reichen nicht mehr) */
export function stand(lage, p) {
  const g = brettVon(lage, p).gaeste;
  if (g.some((x) => wach(p, x))) return "wach";
  if (g.every((x) => !fehlt(p, x))) return "satt";
  if (!gehtAuf(lage, p)) return "zu";
  return aussicht(lage, p).chance < KAUM ? "leer" : "hungrig";
}
export const letztes = (lage, p) => p.nr === lage.bretter.length - 1;

// ---------- Chancen ----------
const LF = [0];
const lf = (n) => {
  while (LF.length <= n) LF.push(LF.at(-1) + Math.log(LF.length));
  return LF[n];
};
function binom(n, k, p) {
  if (p <= 0) return k ? 0 : 1;
  if (p >= 1) return k === n ? 1 : 0;
  return Math.exp(lf(n) - lf(k) - lf(n - k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
}
/** Wahrscheinlichkeit, dass nach n Kugeln alle satt sind und niemand wach ist. p: Anteile je Fach als Zahlen */
export function chance(gaeste, da, p, n) {
  const merk = new Map();
  const geh = (i, m, uebrig) => {
    if (i === gaeste.length) return 1;
    const key = i * 1000 + m;
    if (merk.has(key)) return merk.get(key);
    const g = gaeste[i],
      q = Math.min(1, p[g.fach] / uebrig),
      von = g.braucht ? Math.max(0, g.braucht - da[g.fach]) : 0,
      bis = g.braucht ? m : Math.min(m, g.hoechstens - da[g.fach]);
    let summe = 0;
    for (let k = von; k <= bis; k++) {
      const b = binom(m, k, q);
      if (b > 1e-9) summe += b * geh(i + 1, m - k, uebrig - p[g.fach]);
    }
    merk.set(key, summe);
    return summe;
  };
  return geh(0, n, 1);
}

// ---------- Löser ----------
const gemerkt = new WeakMap();
/** Alle verschiedenen Aufstellungen eines Bretts mit ihren Anteilen */
export function stellungen(lage, brett) {
  if (gemerkt.has(brett)) return gemerkt.get(brett);
  const aus = new Map(),
    n = NETZE[lage.netz].knoten.length,
    wichtig = brett.gaeste.map((g) => g.fach);
  const geh = (k, st, frei) => {
    if (k === n) {
      const p = anteile(lage, brett, st).map(wert),
        key = wichtig.map((f) => p[f].toFixed(6)).join();
      if (!aus.has(key)) aus.set(key, { stellung: st.map((s) => s && { ...s }), p });
      return;
    }
    if (brett.fest?.[k]) return geh(k + 1, [...st, null], frei);
    const da = new Set();
    for (const w of frei)
      for (const um of lage.drehen ? [false, true] : [false]) {
        const b = um ? rest(brett.weichen[w]) : brett.weichen[w],
          key = b.join("/");
        if (da.has(key)) continue;
        da.add(key);
        geh(
          k + 1,
          [...st, { w, um }],
          frei.filter((x) => x !== w),
        );
      }
  };
  geh(
    0,
    [],
    brett.weichen.map((_, i) => i),
  );
  const liste = [...aus.values()];
  gemerkt.set(brett, liste);
  return liste;
}
/** Kugeln, die im Mittel nötig sind, damit alle satt werden */
export const bedarf = (gaeste, da, p) =>
  Math.max(0, ...gaeste.map((g) => (g.braucht ? Math.max(0, g.braucht - da[g.fach]) / Math.max(p[g.fach], 1e-9) : 0)));
/** Verträgt sich die Aufstellung mit den Schläfern, wenn man im Mittel genug Kugeln nimmt? */
export const ruhig = (gaeste, da, p, n) => gaeste.every((g) => g.hoechstens === undefined || da[g.fach] + n * p[g.fach] <= g.hoechstens);
/**
 * Gute Wahl für dieses Brett: { stellung, p, n, chance, mittel }. Die sparsamste Zahl, mit der es in mindestens `sicher` der Fälle klappt,
 * sonst die mit der größten Chance.
 */
const planMerk = new WeakMap();
export function plane(lage, brett, da, vorrat, sicher = 0.93) {
  const m = planMerk.get(brett) ?? new Map(),
    key = [da, vorrat, sicher].join();
  planMerk.set(brett, m);
  if (m.has(key)) return m.get(key);
  const max = lage.kugeln ? (brett.kugeln ?? lage.kugeln) : vorrat,
    liste = stellungen(lage, brett)
      .map((s) => ({ ...s, mittel: bedarf(brett.gaeste, da, s.p) }))
      .map((s) => ({ ...s, folge: s.mittel * (ruhig(brett.gaeste, da, s.p, s.mittel * 1.1) ? 1 : 3) }))
      .sort((a, b) => a.folge - b.folge)
      .slice(0, 14);
  let best = null;
  for (const s of liste) {
    if (best && best.chance >= sicher && s.mittel > best.n) break;
    const von = lage.kugeln ? max : Math.min(max, Math.max(SCHRITT, Math.floor(s.mittel / SCHRITT) * SCHRITT));
    for (let n = von; n <= max; n += SCHRITT) {
      const c = chance(brett.gaeste, da, s.p, n);
      if (
        !best ||
        (c >= sicher && (best.chance < sicher || n < best.n || (n === best.n && c > best.chance))) ||
        (best.chance < sicher && c > best.chance)
      ) {
        best = { ...s, n, chance: c };
      }
      if (c >= sicher || n > s.mittel * 2.2 + 40) break;
    }
  }
  m.set(key, best);
  return best;
}
/** Unter dieser Chance gilt eine Partie als verloren: Dann sagt das Spiel es sofort, statt das Kind weitermachen zu lassen */
export const KAUM = 0.03;
/**
 * Wie gut steht es noch für dieses Brett (ab = 0) oder erst ab dem nächsten (ab = 1) bis zum Ende, wenn man den Vorrat bestmöglich aufteilt?
 * { chance: je Brett ein Regen, mittel: Kugeln, die im Mittel mindestens nötig sind }
 */
export function aussicht(lage, p, ab = 0) {
  const nichts = p.da.map(() => 0),
    max = Math.floor(p.vorrat / SCHRITT);
  let c = Array(max + 1).fill(1), // beste Chance mit höchstens i · 10 Kugeln
    mittel = 0;
  for (let i = p.nr + ab; i < lage.bretter.length; i++) {
    const b = lage.bretter[i],
      je = kurve(lage, b, i === p.nr ? p.da : nichts, max);
    mittel += je.mittel;
    c = c.map((_, v) => {
      let best = 0;
      for (let n = 0; n <= v; n++) best = Math.max(best, je.c[n] * c[v - n]);
      return best;
    });
  }
  return { chance: c[max], mittel };
}
const kurvenMerk = new WeakMap();
/** Beste Chance eines Bretts für 0, 10, 20 … Kugeln mit den sparsamsten Aufstellungen */
function kurve(lage, brett, da, max) {
  const m = kurvenMerk.get(brett) ?? new Map(),
    key = [da, max].join();
  kurvenMerk.set(brett, m);
  if (m.has(key)) return m.get(key);
  const liste = stellungen(lage, brett)
      .map((s) => ({ p: s.p, mittel: bedarf(brett.gaeste, da, s.p) }))
      .sort((a, b) => a.mittel - b.mittel),
    ruhige = liste.filter((s) => ruhig(brett.gaeste, da, s.p, s.mittel * 1.1)),
    gut = [...ruhige.slice(0, 4), ...liste.slice(0, 2)],
    c = Array.from({ length: max + 1 }, (_, i) => Math.max(...gut.map((s) => (i ? chance(brett.gaeste, da, s.p, i * SCHRITT) : 0))));
  const aus = { c, mittel: (ruhige[0] ?? liste[0]).mittel };
  m.set(key, aus);
  return aus;
}

// ---------- Faustregel ohne Pfadregel ----------
/** Hunger unterhalb eines Astes: So viel wollen die Vögel, zu denen er führt (geteilt durch die Zahl der Wege dorthin) */
export function hunger(lage, brett, da) {
  const N = NETZE[lage.netz],
    h = (z) =>
      z.f !== undefined
        ? brett.gaeste.reduce((a, g) => a + (g.fach === z.f && g.braucht ? Math.max(0, g.braucht - da[z.f]) / wege(lage.netz, z.f).length : 0), 0)
        : h(N.knoten[z.k].zu[0]) + h(N.knoten[z.k].zu[1]);
  return N.knoten.map((k) => k.zu.map(h));
}
/** An jeder Weiche von oben nach unten den Bruch, der am besten zum Hunger links und rechts passt. z: Würfel, der bei Gleichstand
 * entscheidet und welche Seite zuerst drankommt */
export function nachVerhaeltnis(lage, brett, da, z, rechts = !!z && z.zahl() < 0.5) {
  const h = hunger(lage, brett, da),
    frei = brett.weichen.map((_, i) => i),
    aus = h.map(() => null),
    will = (k) => h[k][0] + h[k][1] > 0,
    knoten = NETZE[lage.netz].knoten,
    folge = h // erst die Plätze auf dem Weg, von oben nach unten
      .map((_, k) => k)
      .sort((a, b) => will(b) - will(a) || knoten[a].reihe - knoten[b].reihe || (knoten[a].x - knoten[b].x) * (rechts ? -1 : 1));
  for (const k of folge) {
    if (brett.fest?.[k]) continue;
    const [l, r] = h[k],
      soll = l + r ? l / (l + r) : 0.5,
      wahl = frei.flatMap((w) =>
        (lage.drehen ? [false, true] : [false]).map((um) => ({ w, um, ab: Math.abs(wert(um ? rest(brett.weichen[w]) : brett.weichen[w]) - soll) })),
      ),
      nah = Math.min(...wahl.map((q) => q.ab)),
      beste = wahl.filter((q) => q.ab < nah + 1e-9),
      x = z ? z.wahl(beste) : beste[0];
    frei.splice(frei.indexOf(x.w), 1);
    aus[k] = { w: x.w, um: x.um };
  }
  return aus;
}
/** Faustregeln für die Zahl der Kugeln: ein festes Vielfaches des Hungers */
export const FAUST = {
  max2: (h) => 2 * Math.max(...h),
  max3: (h) => 3 * Math.max(...h),
  max4: (h) => 4 * Math.max(...h),
  max6: (h) => 6 * Math.max(...h),
  summe2: (h) => 2 * h.reduce((a, b) => a + b, 0),
  summe3: (h) => 3 * h.reduce((a, b) => a + b, 0),
};

// ---------- Zufallslagen ----------
const spiegle = (F, b) => ({
  weichen: b.weichen,
  gaeste: b.gaeste.map((g) => ({ ...g, fach: F - 1 - g.fach })).reverse(),
  ...(b.fest ? { fest: { 0: rest(b.fest[0]) } } : {}),
});
/** Eine der gemessenen Lagen, jedes Brett manchmal gespiegelt. Am Schwierigkeitsgrad ändert das nichts, weil man die Weichen drehen darf */
export function zufallslage(saat) {
  const z = wuerfel(saat),
    [kopf, ...bretter] = z.wahl(LAGEN).split(" | "),
    [netz, vorrat] = kopf.split(" "),
    bruch = (t) => t.split("/").map(Number);
  return {
    netz,
    drehen: true,
    vorrat: +vorrat,
    nachlegen: 1,
    bretter: bretter.map((t) => {
      const teile = t.split(" "),
        fest = teile.find((x) => x[0] === "^"),
        b = {
          weichen: teile.filter((x) => /^\d/.test(x)).map(bruch),
          gaeste: teile
            .filter((x) => /^[A-D]/.test(x))
            .map((x) => ({ fach: "ABCD".indexOf(x[0]), ...(x[1] === "<" ? { hoechstens: +x.slice(2) } : { braucht: +x.slice(1) }) })),
          ...(fest ? { fest: { 0: bruch(fest.slice(1)) } } : {}),
        };
      return z.zahl() < 0.5 ? spiegle(NETZE[netz].faecher.length, b) : b;
    }),
  };
}
