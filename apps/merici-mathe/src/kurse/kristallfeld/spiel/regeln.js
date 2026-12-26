// Regeln, Rechner und Erzeuger für das Kristallfeld. Kein DOM, kein three.js.
// Eine Lage hat höchstens 30 Dinge an Gitterpunkten. Was davon noch da ist, steht in einer Bitmaske („da“).
// Ein Schuss ist die Gerade y = (z / nenner) · x + b mit ganzen Zahlen z und b.
import { wuerfel } from "../../spielwerk/zufall.js";

export const X = 6,
  Y = 5,
  MINE = 10;
const ART = { k: "kristall", b: "bombe", m: "mine" };

const ggt = (a, b) => (b ? ggt(b, a % b) : Math.abs(a));
/** Steigung als gekürzter Bruch { z, n } */
export function kuerze(z, nenner) {
  const g = ggt(z, nenner) || 1;
  return { z: z / g || 0, n: nenner / g };
}
const zaehle = (v) => {
  v -= (v >>> 1) & 0x55555555;
  v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
  return Math.imul((v + (v >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
};
const trifft = (t, z, nenner, b) => (t.y - b) * nenner === z * t.x;
const neben = (p, q) => Math.abs(p.x - q.x) <= 1 && Math.abs(p.y - q.y) <= 1;
/** Punkte für n Kristalle in einem Schuss: 1 + 2 + 4 + … */
export const kette = (n) => 2 ** n - 1;

/**
 * Aus den Angaben eines Levels wird eine Lage. kristalle, bomben, minen: Listen von [x, y].
 * brueche: erlaubte Nenner der Steigung, [2, 3] heißt Halbe und Drittel. mMax: größte Steigung
 */
export function baueLage({ kristalle, bomben = [], minen = [], brueche, mMax, schuesse, ziel, doppelt = false, blind = false }) {
  const nenner = brueche.reduce((a, b) => (a * b) / ggt(a, b), 1),
    steigungen = [];
  for (let z = -mMax * nenner; z <= mMax * nenner; z++) if (brueche.some((n) => n % kuerze(z, nenner).n === 0)) steigungen.push(z);
  const teile = [kristalle, bomben, minen].flatMap((l, i) => l.map(([x, y]) => ({ art: ART["kbm"[i]], x, y })));
  const lage = { teile, nenner, steigungen, schuesse, ziel, doppelt, blind, alle: 2 ** teile.length - 1, kristall: 0, bombe: 0, mine: 0 };
  teile.forEach((t, i) => (lage[t.art] |= 1 << i));
  lage.nachbarn = teile.map((c, k) => teile.reduce((v, t, i) => (i !== k && neben(t, c) ? v | (1 << i) : v), 0));
  lage.geraden = [];
  for (const z of steigungen)
    for (let b = -Y; b <= Y; b++) {
      const bits = teile.reduce((v, t, i) => (trifft(t, z, nenner, b) ? v | (1 << i) : v), 0);
      if (bits) lage.geraden.push({ z, b, bits });
    }
  return lage;
}

/**
 * Ein Schuss mit allem, was dabei passiert, der Reihe nach von der Kanone nach außen.
 * mal: 2, wenn seine Kristalle doppelt zählen. Minensteine kosten immer gleich viel
 */
export function schiesse(lage, da, z, b, mal = 1) {
  const { teile, nenner } = lage,
    ereignisse = [],
    bomben = [],
    treffer = teile
      .map((t, i) => i)
      .filter((i) => da & (1 << i) && trifft(teile[i], z, nenner, b))
      .sort((p, q) => Math.abs(teile[p].x) - Math.abs(teile[q].x) || teile[q].x - teile[p].x);
  let n = 0,
    minen = 0;
  const nimm = (i, von) => {
    const { art } = teile[i];
    let punkte = 0;
    da &= ~(1 << i);
    if (art === "kristall") punkte = mal * 2 ** n++;
    else if (art === "bombe") bomben.push(i);
    else if (von === undefined) (minen++, (punkte = -MINE));
    ereignisse.push({ i, art, von, punkte, n });
  };
  for (const i of treffer) nimm(i);
  for (const c of bomben) teile.forEach((_, i) => da & (1 << i) && lage.nachbarn[c] & (1 << i) && nimm(i, c)); // wächst beim Durchlaufen
  return { da, punkte: mal * kette(n) - MINE * minen, kristalle: n, minen, bomben: bomben.length, mal, ereignisse };
}

/** Schnelle Fassung nur mit Bits: [Punkte, was übrig bleibt] */
function wirkung(lage, da, bits, mal = 1) {
  const h = bits & da;
  let n = zaehle(h & lage.kristall),
    offen = h & lage.bombe;
  const minen = zaehle(h & lage.mine);
  da &= ~h;
  while (offen) {
    const i = 31 - Math.clz32(offen),
      weg = lage.nachbarn[i] & da;
    n += zaehle(weg & lage.kristall);
    da &= ~weg;
    offen = (offen & ~(1 << i)) | (weg & lage.bombe);
  }
  return [mal * kette(n) - MINE * minen, da];
}
const faktor = (lage, n) => (lage.doppelt && n === 1 ? 2 : 1);

const RECHNER = new WeakMap();
/** Rechnet Reste vollständig durch, einmal je Lage: rechne(da, n) → Punkte mit n Schüssen, merke[n].get(da).wahl → der Schuss dafür */
function rechner(lage) {
  const alt = RECHNER.get(lage.geraden);
  if (alt) return alt;
  const merke = [];
  // Von mehreren Geraden mit denselben Treffern reicht eine
  const rechne = (v, n) => {
    if (!n || !(v & lage.kristall)) return 0;
    const alt = (merke[n] ??= new Map()).get(v);
    if (alt) return alt.top;
    let top = 0,
      wahl = null;
    const gesehen = new Set();
    for (const g of lage.geraden) {
      const h = g.bits & v;
      if (!h || gesehen.has(h)) continue;
      gesehen.add(h);
      const [p, rest] = wirkung(lage, v, h, faktor(lage, n)),
        s = p + rechne(rest, n - 1);
      if (s > top) ((top = s), (wahl = g));
    }
    // Einen Schuss ins Leere abgeben lohnt nur, wenn der letzte doppelt zählt
    if (lage.doppelt && n > 1) {
      const s = rechne(v, n - 1);
      if (s > top) ((top = s), (wahl = { z: 0, b: Y + 9, bits: 0 }));
    }
    merke[n].set(v, { top, wahl });
    return top;
  };
  const neu = { rechne, merke };
  RECHNER.set(lage.geraden, neu);
  return neu;
}
/** Rechnet den Anfang einer Lage in kleinen Schritten vor, damit der erste Tipp sofort da ist */
export function* vorrechnen(lage) {
  const { rechne } = rechner(lage),
    n = lage.schuesse - 1;
  for (const g of lage.geraden) {
    const [, rest] = wirkung(lage, lage.alle, g.bits);
    if (n > 2)
      for (const h of lage.geraden) {
        if (!(h.bits & rest)) continue;
        rechne(wirkung(lage, rest, h.bits)[1], n - 1);
        yield;
      }
    rechne(rest, n);
    yield;
  }
}
/** Beste Schussfolge, vollständig gerechnet: { punkte, folge: [{ z, b, punkte }] } */
export function beste(lage, da = lage.alle, schuesse = lage.schuesse) {
  const { rechne, merke } = rechner(lage),
    punkte = rechne(da, schuesse),
    folge = [];
  for (let v = da, n = schuesse; n > 0; n--) {
    const g = merke[n]?.get(v)?.wahl;
    if (!g) break;
    const [p, rest] = wirkung(lage, v, g.bits, faktor(lage, n));
    folge.push({ z: g.z, b: g.b, punkte: p });
    v = rest;
  }
  return { punkte, folge };
}
/**
 * Guter nächster Schuss für den Tipp: { gesamt, punkte, rest, geraden } oder null, wenn keiner mehr etwas bringt.
 * Von allen, mit denen am Ende gleich viel herauskommt, zuerst einer, der einen Minenstein wegsprengt (dazu raten die Leveltipps), sonst der
 * stärkste. Schüsse ins Leere zählen nicht. geraden: alle mit denselben Treffern
 */
export function guterSchuss(lage, da, schuesse) {
  const { rechne } = rechner(lage);
  let top = null;
  for (const g of lage.geraden) {
    const h = g.bits & da;
    if (!(h & ~lage.mine)) continue;
    if (top?.h === h) {
      top.geraden.push(g);
      continue;
    }
    const [punkte, nachher] = wirkung(lage, da, h, faktor(lage, schuesse)),
      rest = rechne(nachher, schuesse - 1),
      gesamt = punkte + rest,
      sprengt = +!!(da & ~nachher & ~h & lage.mine),
      vor = top && (gesamt - top.gesamt || sprengt - top.sprengt || punkte - top.punkte);
    if (!top || vor > 0) top = { h, gesamt, sprengt, punkte, rest, geraden: [g] };
  }
  return top;
}
/** So viele Kristalle räumt der stärkste einzelne Schuss. nurBombe: Ohne eine Bombe zu treffen, geht das nicht */
export function laengste(lage, da = lage.alle) {
  let zahl = 0,
    nurBombe = false;
  for (const g of lage.geraden) {
    const [, rest] = wirkung(lage, da, g.bits),
      n = zaehle(da & ~rest & lage.kristall),
      bombe = !!(g.bits & da & lage.bombe);
    if (n > zahl) ((zahl = n), (nurBombe = bombe));
    else if (n === zahl) nurBombe &&= bombe;
  }
  return { zahl, nurBombe };
}

/** Eine laufende Partie */
export const neuePartie = (lage) => ({ lage, da: lage.alle, uebrig: lage.schuesse, punkte: 0, schuesse: [] });
export function feuere(partie, z, b) {
  const { lage } = partie,
    s = schiesse(lage, partie.da, z, b, faktor(lage, partie.uebrig)),
    nachher = { ...partie, da: s.da, uebrig: partie.uebrig - 1, punkte: partie.punkte + s.punkte, schuesse: [...partie.schuesse, { z, b, ...s }] };
  return { partie: nachher, schuss: s };
}
export const fertig = (p) => !p.uebrig || !(p.da & p.lage.kristall);
/** So viele Punkte sind mit den übrigen Schüssen höchstens noch zu holen */
export const nochMoeglich = (p) => beste(p.lage, p.da, p.uebrig).punkte;

/**
 * Der Kristall, den ein Fehlschuss wohl treffen sollte: { i, d }, d in Einheiten der y-Achse, d > 0 heißt: Die Gerade liegt zu hoch.
 * Zuerst zählt die Absicht: Liegt eine Reihe nur eine Stufe von m oder b entfernt, dann ihr nächster Kristall. Sonst der nächste überhaupt.
 * Nur, wo die Gerade im Bild ist, und nur bis zu einem Kästchen Abstand. Sonst null.
 */
export function knapp(lage, da, z, b) {
  const stufe = lage.steigungen.indexOf(z),
    reihe = (g) => zaehle(g.bits & da & (lage.kristall | lage.bombe)),
    daneben = (g) => (g.z === z && Math.abs(g.b - b) === 1) || (g.b === b && Math.abs(lage.steigungen.indexOf(g.z) - stufe) === 1),
    naechster = (bits) => {
      let bestes = null;
      lage.teile.forEach((t, i) => {
        if (!(bits & (1 << i)) || t.art !== "kristall") return;
        const y = b + (z * t.x) / lage.nenner,
          d = y - t.y;
        if (!d || Math.abs(d) > 1 || Math.abs(y) > Y + 0.5) return;
        if (!bestes || Math.abs(d) < Math.abs(bestes.d) - 1e-9) bestes = { i, d };
      });
      return bestes;
    };
  let top = null,
    laenge = 2;
  for (const g of lage.geraden) {
    if (!daneben(g) || reihe(g) < laenge) continue;
    const n = naechster(g.bits & da);
    // Bei gleich langen Reihen die, an der der Schuss näher vorbeiging
    if (n && (reihe(g) > laenge || !top || Math.abs(n.d) < Math.abs(top.d) - 1e-9)) ((top = n), (laenge = reihe(g)));
  }
  return top ?? naechster(da);
}

/**
 * Woran eine Partie am meisten verloren hat, immer eine wahre Aussage über diese Partie:
 * { art: "leer", zahl } so viele Schüsse trafen keinen Kristall
 * { art: "laenge", meiste, zahl, nurBombe } der beste Schuss war kürzer als möglich
 * { art: "mine", zahl } so viele Minensteine getroffen
 * { art: "schnitt", i, zuerst, dann } Kristall i fehlte dem Schuss dann, weil ihn der Schuss zuerst schon geholt hatte
 * { art: "doppelt", kristalle, nr, meiste } der doppelte Schuss war schwächer als der Schuss nr
 * { art: "schwach", nr, punkte } der schwächste Schuss
 */
export function woran(partie) {
  const { lage, schuesse } = partie,
    lang = laengste(lage),
    meiste = Math.max(...schuesse.map((s) => s.kristalle)),
    stark = schuesse.findIndex((s) => s.kristalle === meiste),
    leer = schuesse.filter((s) => !s.kristalle).length,
    minen = schuesse.reduce((n, s) => n + s.minen, 0),
    letzter = schuesse.at(-1),
    gruende = []; // [Kosten in Punkten, Grund]
  if (leer) gruende.push([7 * leer, { art: "leer", zahl: leer }]);
  if (minen) gruende.push([MINE * minen, { art: "mine", zahl: minen }]);
  if (meiste && meiste < lang.zahl) gruende.push([kette(lang.zahl) - kette(meiste), { art: "laenge", meiste, ...lang }]);
  if (letzter.mal > 1 && letzter.kristalle && meiste > letzter.kristalle)
    gruende.push([kette(meiste) - kette(letzter.kristalle), { art: "doppelt", kristalle: letzter.kristalle, nr: stark, meiste }]);
  let vorher = lage.alle;
  schuesse.forEach((s, dann) => {
    const fehlt = lage.teile.map((t, i) => i).filter((i) => lage.kristall & ~vorher & (1 << i) && trifft(lage.teile[i], s.z, lage.nenner, s.b));
    if (fehlt.length) {
      const zuerst = schuesse.findIndex((q) => !(q.da & (1 << fehlt[0])));
      gruende.push([s.mal * (kette(s.kristalle + fehlt.length) - kette(s.kristalle)), { art: "schnitt", i: fehlt[0], zuerst, dann }]);
    }
    vorher = s.da;
  });
  if (gruende.length) return gruende.reduce((a, g) => (g[0] > a[0] ? g : a))[1];
  const nr = schuesse.reduce((a, s, i) => (s.punkte < schuesse[a].punkte ? i : a), 0);
  return { art: "schwach", nr, punkte: schuesse[nr].punkte };
}

/** So lang ist das Strahlstück, das die Kanone vor dem Schuss zeigt: immer unter einem Kästchen, damit es keinen Kristall berührt */
export const RICHTUNG = 0.85;
/** Ende des Strahlstücks, von (0 | b) aus */
export const spitze = (m) => [RICHTUNG / Math.hypot(1, m), (RICHTUNG * m) / Math.hypot(1, m)];

// ---------- Gedachte Kinder (nur zum Messen) ----------
const normal = (r) => Math.sqrt(-2 * Math.log(1 - r.zahl())) * Math.cos(2 * Math.PI * r.zahl());
const LEER = { z: 0, b: 9, bits: 0 };
/** Eine Gerade, die ins Auge fällt: Kristalle in einer Reihe, eher eine lange als eine kurze */
function gesehen(lage, da, r, erlaubt = () => true) {
  const dinge = (g) => zaehle(g.bits & da & (lage.kristall | lage.bombe)),
    l = lage.geraden.filter((g) => dinge(g) >= 2 && erlaubt(g));
  if (!l.length) return null;
  const w = l.map((g) => dinge(g) ** 3);
  let x = r.zahl() * w.reduce((a, b) => a + b, 0);
  return l[w.findIndex((q) => (x -= q) < 0)] ?? l[0];
}
/** Sieht sich ein paar Geraden an und nimmt die mit den meisten Punkten. Plant nicht voraus */
function sieht(lage, da, r, { blicke = 4, erlaubt } = {}) {
  let top = null,
    wert = -99;
  for (let k = 0; k < blicke; k++) {
    const g = gesehen(lage, da, r, erlaubt);
    if (!g) continue;
    const [w] = wirkung(lage, da, g.bits);
    if (w > wert) ((wert = w), (top = g));
  }
  return top;
}
const echt = (lage, g) => g.z / lage.nenner;
/** nächste einstellbare Steigung */
const raste = (lage, m) => lage.steigungen.reduce((a, z) => (Math.abs(z / lage.nenner - m) < Math.abs(a / lage.nenner - m) ? z : a));
const raste_b = (b) => Math.max(-Y, Math.min(Y, Math.round(b)));
const mitFehler = (tu) => (lage, da, n, r) => {
  const g = sieht(lage, da, r);
  return g ? tu(lage, g, r) : LEER;
};
function peile(lage, g, r) {
  const w = Math.atan(echt(lage, g)) + normal(r) * (lage.blind ? 0.14 : 0.09);
  return { z: raste(lage, Math.tan(Math.max(-1.5, Math.min(1.5, w)))), b: g.b + (r.zahl() < 0.8 ? 0 : r.zahl() < 0.5 ? 1 : -1) };
}
export const KINDER = {
  /** stellt irgendetwas ein */
  raet: (lage, da, n, r) => ({ z: r.wahl(lage.steigungen), b: r.ganz(-Y, Y) }),
  /** nimmt nur waagerechte Geraden, rechnet also keine Steigung aus */
  waagerecht: (lage, da, n, r) => sieht(lage, da, r, { blicke: 9, erlaubt: (g) => !g.z }) ?? LEER,
  /** kennt nur die Steigungen 1, 0 und −1 */
  diagonal: (lage, da, n, r) => sieht(lage, da, r, { blicke: 9, erlaubt: (g) => Math.abs(g.z) === lage.nenner || !g.z }) ?? LEER,
  /** schätzt die Steigung nach Augenmaß, ohne Zielhilfe schlechter */
  peilt: mitFehler(peile),
  /** rechnet nicht: dreht m, bis die Zielhilfe auf einem Kristall der Reihe sitzt. Geht das nicht, peilt es */
  legtAn(lage, da, n, r) {
    const g = sieht(lage, da, r);
    if (!g) return LEER;
    const [x, y] = spitze(echt(lage, g)),
      sitzt = [1, -1].some((s) =>
        lage.teile.some((t, i) => da & g.bits & (1 << i) && t.art !== "mine" && Math.hypot(t.x - s * x, t.y - g.b - s * y) < 0.2),
      );
    return !lage.blind && sitzt ? g : peile(lage, g, r);
  },
  /** vertauscht m und b */
  vertauscht: mitFehler((lage, g) => ({ z: raste(lage, g.b), b: raste_b(echt(lage, g)) })),
  /** teilt x durch y statt y durch x */
  kehrwert: mitFehler((lage, g) => ({ z: g.z ? raste(lage, 1 / echt(lage, g)) : 0, b: g.b })),
  /** lässt das Minus der Steigung weg */
  ohneMinus: mitFehler((lage, g) => ({ z: Math.abs(g.z), b: g.b })),
  /** rechnet richtig (jeder 15. Schuss verrechnet), nimmt, was gerade ins Auge fällt */
  rechnet: mitFehler((lage, g, r) => (r.zahl() < 1 / 15 ? { z: r.wahl(lage.steigungen), b: g.b } : g)),
  /** nimmt immer den Schuss, der jetzt die meisten Punkte bringt, Bomben mitgerechnet */
  gierig: (lage, da, n) => {
    let top = LEER,
      wert = 0;
    for (const g of lage.geraden) {
      const [p] = wirkung(lage, da, g.bits);
      if (p > wert) ((wert = p), (top = g));
    }
    return top;
  },
  /** rechnet die ganze Folge voraus */
  plant: (lage, da, n) => beste(lage, da, n).folge[0] ?? LEER,
};
/** Punkte eines gedachten Kindes. bis: hört auf, sobald es so viele hat */
export function spielt(lage, kind, saat, bis = lage.ziel) {
  const r = wuerfel(saat);
  let p = neuePartie(lage);
  while (!fertig(p) && p.punkte < bis) {
    const g = KINDER[kind](lage, p.da, p.uebrig, r);
    p = feuere(p, g.z, g.b).partie;
  }
  return p.punkte;
}
/** Anteil gewonnener Partien */
export function quote(lage, kind, n = 300, saat = 1) {
  let gut = 0;
  for (let i = 0; i < n; i++) gut += spielt(lage, kind, saat * 7919 + i) >= lage.ziel;
  return gut / n;
}
export { zaehle };

// ---------- Immer neue Lagen ----------
const ZUFALL = { mMax: 2, schuesse: 4, blind: true, doppelt: true };
function entwurf(r) {
  const brueche = r.wahl([[2], [3], [2, 3]]),
    { steigungen, nenner } = baueLage({ ...ZUFALL, brueche, kristalle: [] }),
    belegt = new Map(),
    schon = (p) => belegt.has(p + ""),
    leg = (p, art) => belegt.set(p + "", [p, art]),
    auf = (z, b) => {
      const l = [];
      for (let x = -X; x <= X; x++) if (x && (z * x) % nenner === 0 && Math.abs(b + (z * x) / nenner) <= Y) l.push([x, b + (z * x) / nenner]);
      return l;
    },
    frei = () => {
      for (;;) {
        const p = [r.ganz(-X, X), r.ganz(-Y, Y)];
        if (p[0] && !schon(p)) return p;
      }
    };
  // Vier Geraden mit verschiedenen Steigungen, höchstens eine davon ist bequem (0, 1 oder −1)
  const benutzt = new Set();
  let bequem = 0;
  for (let k = 0; k < 200 && benutzt.size < 4; k++) {
    const z = r.wahl(steigungen),
      leicht = !z || Math.abs(z) === nenner,
      p = r.mische(auf(z, r.ganz(-4, 4))),
      n = benutzt.size ? r.ganz(3, 4) : 5;
    if (benutzt.has(z) || p.length < Math.min(n, 4) || (leicht && bequem) || p.slice(0, n).filter(schon).length > 1) continue;
    benutzt.add(z);
    if (leicht) bequem++;
    for (const q of p.slice(0, n)) leg(q, "k");
    // Auf der ersten Geraden liegt manchmal ein Minenstein, auf einer anderen eine Bombe
    const rest = p.slice(n).filter((q) => !schon(q));
    if (rest.length && benutzt.size === 1 && r.zahl() < 0.6) leg(rest[0], "m");
    else if (rest.length && r.zahl() < 0.5 && ![...belegt.values()].some((q) => q[1] === "b")) leg(rest[0], "b");
  }
  const zahl = (art) => [...belegt.values()].filter((q) => q[1] === art).length;
  while (zahl("k") < 17) leg(frei(), "k");
  while (zahl("b") < 1) leg(frei(), "b");
  while (zahl("m") < 2) leg(frei(), "m");
  const nur = (art) => [...belegt.values()].filter((q) => q[1] === art).map((q) => q[0]);
  return { ...ZUFALL, brueche, kristalle: nur("k"), bomben: nur("b"), minen: nur("m") };
}
/** Neue Lage zu einer Saat, mit Ziel und Bestwert. Das Ziel erreicht, wer richtig rechnet, in gut der Hälfte der Partien */
export function neueLage(saat) {
  const r = wuerfel(saat);
  let ersatz = null;
  for (let k = 0; k < 60; k++) {
    const angaben = entwurf(r),
      lage = baueLage({ ...angaben, ziel: Infinity }),
      kinder = Array.from({ length: 60 }, (_, i) => spielt(lage, "rechnet", k * 100 + i)).sort((a, b) => a - b);
    lage.ziel = kinder[24];
    if (lage.ziel < 30 || lage.ziel > 90) continue;
    ersatz ??= lage;
    if (["diagonal", "waagerecht", "ohneMinus", "kehrwert"].some((kind) => quote(lage, kind, 20) > 0.15) || quote(lage, "peilt", 40) > 0.3) continue;
    const { punkte } = beste(lage);
    if (punkte < lage.ziel * 1.15 || punkte > 170) continue;
    return { ...lage, best: punkte };
  }
  return { ...ersatz, best: beste(ersatz).punkte };
}
