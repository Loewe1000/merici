// Zählt alle Figuren eines Felds auf: für die Prüfungen, für die Frage, ob das Ziel noch zu schaffen ist, und für die Tipps.
import { NAH, abstand, drin, keinViereck, neuePartie, ordne, pfeil, pruefe } from "./regeln.js";

const plus = (a, b) => [a[0] + b[0], a[1] + b[1]],
  mal = (a, k) => [a[0] * k, a[1] * k],
  kreuz = (u, v) => u[0] * v[1] - u[1] * v[0],
  punkt = (u, v) => u[0] * v[0] + u[1] * v[1],
  ggt = (a, b) => (b ? ggt(b, a % b) : Math.abs(a));
export const bits = (n) => { let z = 0; for (; n; n &= n - 1) z++; return z; };

/** Alle Richtungen, die ins Feld passen, von u und −u nur eine */
function richtungen([X, Y]) {
  const l = [];
  for (let x = 0; x <= X; x++) for (let y = x ? -Y : 1; y <= Y; y++) l.push([x, y]);
  return l;
}
/** Alle Vierecke eines Netzes ohne ihre Lage: { ecken, b, h, innen, gerade } mit den Gitterpunkten darin, von (0|0) aus. gerade: Seiten längs der Gitterlinien */
function formen(art, feld) {
  const aus = [], da = new Set(), vs = richtungen(feld);
  const nimm = (e) => {
    const l = [0, 1].map((i) => Math.min(...e.map((p) => p[i]))), [b, h] = [0, 1].map((i) => Math.max(...e.map((p) => p[i])) - l[i]);
    if (b > feld[0] || h > feld[1]) return;
    let ecken = e.map((p) => [p[0] - l[0], p[1] - l[1]]);
    const name = ecken.map((p) => p[0] * 64 + p[1]).sort((p, q) => p - q).join();
    if (da.has(name) || keinViereck(ecken)) return;
    da.add(name);
    ecken = ordne(ecken);
    if (pruefe(art, ecken)) return;
    const innen = [];
    for (let x = 0; x <= b; x++) for (let y = 0; y <= h; y++) if (drin(ecken, [x, y]) === 2) innen.push([x, y]);
    aus.push({ ecken, b, h, innen, gerade: ecken.every((p, i) => p[0] === ecken[(i + 1) % 4][0] || p[1] === ecken[(i + 1) % 4][1]) });
  };
  const allePunkte = [...vs, ...vs.map((v) => mal(v, -1))];
  if (art === "drachen") {
    // Spiegelachse von (0|0) nach u, die Ecke d daneben gespiegelt
    for (const u of vs) for (const d of allePunkte) {
      const l = punkt(u, u), t = punkt(u, d);
      if (t <= 0 || t >= l || kreuz(u, d) <= 0 || (2 * t * u[0]) % l || (2 * t * u[1]) % l) continue;
      nimm([[0, 0], [(2 * t * u[0]) / l - d[0], (2 * t * u[1]) / l - d[1]], u, d]);
    }
    return aus;
  }
  for (const u of vs) for (const v of vs) {
    if (kreuz(u, v) <= 0) continue;
    if ((art === "quadrat" || art === "rechteck") && punkt(u, v)) continue;
    if ((art === "quadrat" || art === "raute") && punkt(u, u) !== punkt(v, v)) continue;
    nimm([[0, 0], u, plus(u, v), v]);
  }
  if (art === "trapez")
    for (const g of vs.filter((v) => ggt(...v) === 1)) for (let p = 1; p < 9; p++) for (let q = p + 1; q <= 9; q++) {
      if (g[0] * q > feld[0] || Math.abs(g[1]) * q > feld[1]) break;
      for (const d of allePunkte) if (kreuz(g, d)) nimm([[0, 0], mal(g, p), plus(d, mal(g, q)), d]);
    }
  return aus;
}
const vorrat = new Map(); // je Feld und Netz einmal aufgezählt
export function hole(feld, art) {
  const name = feld + art;
  if (!vorrat.has(name)) vorrat.set(name, formen(art, feld));
  return vorrat.get(name);
}
/** Gitterpunkte, bei denen die Schnur ein Tier berührt, innen wie außen */
function anDerSchnur(f) {
  if (!f.nah) {
    f.nah = [];
    for (let x = -1; x <= f.b + 1; x++) for (let y = -1; y <= f.h + 1; y++) if (abstand(f.ecken, [x, y]) < NAH) f.nah.push([x, y]);
  }
  return f.nah;
}
const schiebe = (f, x, y) => f.ecken.map((p) => [p[0] + x, p[1] + y]);
/** Alle Figuren je Netz, die ganz im Feld liegen: { art: [Ecken, …] } */
export const alleFiguren = (feld, arten) => Object.fromEntries(arten.map((art) => [art, hole(feld, art).flatMap((f) => {
  const l = [];
  for (let x = 0; x <= feld[0] - f.b; x++) for (let y = 0; y <= feld[1] - f.h; y++) l.push(schiebe(f, x, y));
  return l;
})]));

/**
 * Jeder Wurf ohne Igel im Netz und ohne Pfosten auf einem sichtbaren Igel: tu(form, x, y, maske0, maske1). igel: [{ ort, versteckt }], maske0 = Würmchen darin beim jetzigen Fang (und beim übernächsten),
 * maske1 = beim Fang danach. gerade: nur Seiten längs der Gitterlinien
 */
function jederWurf(feld, art, igel, orte, tu, gerade = false) {
  const [X, Y] = feld, B = X + 1, belegt = new Uint8Array(B * (Y + 1)), steht = new Uint8Array(B * (Y + 1)),
    m = [new Int32Array(B * (Y + 1)), new Int32Array(B * (Y + 1))];
  for (const { ort: [x, y], versteckt } of igel) (belegt[x + y * B] = 1), (steht[x + y * B] = versteckt ? 0 : 1);
  orte.forEach((o, z) => o.forEach(({ ort: [x, y], nr }) => { if (x >= 0 && y >= 0 && x <= X && y <= Y) m[z][x + y * B] |= 1 << nr; }));
  for (const f of hole(feld, art)) {
    if (gerade && !f.gerade) continue;
    const innen = f.innen.map(([x, y]) => x + y * B), ecken = f.ecken.map(([x, y]) => x + y * B);
    for (let x = 0; x <= X - f.b; x++)
      naechster: for (let y = 0; y <= Y - f.h; y++) {
        let a = 0, b = 0;
        const v = x + y * B;
        for (const i of ecken) if (steht[i + v]) continue naechster;
        for (const i of innen) {
          if (belegt[i + v]) continue naechster;
          a |= m[0][i + v];
          b |= m[1][i + v];
        }
        if (a | b) tu(f, x, y, a, b);
      }
  }
}
/** Wo die freien Würmchen beim nächsten und beim übernächsten Fang sitzen */
const orteVon = (pa) => [0, 1].map((z) => pa.wuermer.filter((w) => !w.weg).map((w) => {
  let ort = w.ort;
  for (let i = 0; i <= z; i++) ort = plus(ort, pfeil(pa, w.s, pa.zug + i));
  return { nr: w.nr, ort };
}));
/** Brauchbare Würfe je Netz: { m: [Maske vor Fang 1, 3, 5, Maske vor Fang 2, 4], ecken } ohne Igel, gleiche nur einmal */
export function wuerfe(lage) {
  const pa = neuePartie(lage), orte = orteVon(pa);
  return lage.netze.map((art) => {
    const m = new Map();
    jederWurf(lage.feld, art, pa.igel, orte, (f, x, y, a, b) => {
      const name = a * 2 ** 20 + b;
      if (!m.has(name)) m.set(name, { m: [a, b], ecken: schiebe(f, x, y) });
    });
    return [...m.values()];
  });
}

/** Nur Masken, die in keiner anderen ganz enthalten sind, große zuerst */
function groesste(masken) {
  const aus = [];
  for (const m of [...masken].sort((a, b) => bits(b) - bits(a))) if (m && !aus.some((g) => (g & m) === m)) aus.push(m);
  return aus;
}
/**
 * Sucht vom jetzigen Stand aus: reicht(tief, da, rest) sagt, ob das Ziel mit den Netzen rest noch zu schaffen ist,
 * wenn bis dahin tief Netze geworfen und die Würmchen der Maske da gefangen sind.
 */
function suche(pa, gerade) {
  const { lage } = pa, orte = orteVon(pa), fehlt = lage.ziel - pa.gefangen,
    offen = pa.netze.flatMap((n, nr) => (n.fang === null ? [nr] : [])),
    listen = {}, tot = new Set();
  for (const nr of offen) {
    const a = new Set(), b = new Set();
    jederWurf(lage.feld, pa.netze[nr].art, pa.igel, orte, (f, x, y, p, q) => (a.add(p), b.add(q)), gerade);
    listen[nr] = [groesste(a), groesste(b)];
  }
  const reicht = (tief, da, rest) => {
    const noch = fehlt - bits(da);
    if (noch <= 0) return true;
    if (!rest.length) return false;
    const name = da + "|" + rest.join();
    if (tot.has(name)) return false;
    // Mehr als jedes Netz für sich kann es nicht werden
    let grenze = 0;
    for (const nr of rest) grenze += Math.max(...listen[nr].map((l) => l.reduce((g, m) => Math.max(g, bits(m & ~da)), 0)));
    if (grenze >= noch) {
      const wahl = [];
      for (const nr of rest) for (const m of listen[nr][tief % 2]) if (m & ~da) wahl.push({ nr, neu: m & ~da });
      wahl.sort((p, q) => bits(q.neu) - bits(p.neu));
      for (const { nr, neu } of wahl) if (reicht(tief + 1, da | neu, rest.filter((x) => x !== nr))) return true;
      // leer auswerfen und auf den nächsten Zug warten
      if (rest.length > 1 && lage.pfeile) for (const nr of rest) if (reicht(tief + 1, da, rest.filter((x) => x !== nr))) return true;
    }
    tot.add(name);
    return false;
  };
  return { reicht, offen, orte };
}
/** Ist das Ziel mit den übrigen Netzen dieser Partie noch zu schaffen? gerade: auch ohne eine einzige schräge Seite? */
export function gehtNoch(pa, gerade = false) {
  if (pa.gefangen >= pa.lage.ziel) return true;
  const { reicht, offen } = suche(pa, gerade);
  return pa.faden > 0 && reicht(0, 0, offen);
}

/**
 * Der nächste gute Wurf vom jetzigen Stand aus, danach ist das Ziel nachweislich noch zu schaffen: { nr, nummern (gefangene Würmchen), ecken }.
 * null, wenn das Ziel nicht mehr zu schaffen ist. wahl: Netz, das das Kind schon in der Hand hat, es kommt zuerst dran, wenn das geht.
 */
export function guterWurf(pa, wahl = -1) {
  const { reicht, offen, orte } = suche(pa);
  if (pa.faden <= 0 || !reicht(0, 0, offen)) return null;
  const rand = 2, B = pa.lage.feld[0] + 1 + 2 * rand, stelle = (x, y) => x + rand + (y + rand) * B,
    stoert = new Map(orte[0].map((w) => [stelle(...w.ort), 4]));
  for (const g of pa.igel) stoert.set(stelle(...g.ort), 0.5);
  for (const nrn of [offen.filter((nr) => nr === wahl), offen]) {
    // Je Fang die schönste Figur: lieber gerade und nicht unnötig groß. Berührt die Schnur ein Tier, kommt sie erst ganz zuletzt dran
    const beste = new Map();
    for (const nr of nrn)
      jederWurf(pa.lage.feld, pa.netze[nr].art, pa.igel, orte, (f, x, y, a) => {
        if (!a) return;
        const name = nr * 2 ** 32 + a, da = beste.get(name);
        let note = bits(a) - 0.04 * f.innen.length - (f.gerade ? 0 : 0.3);
        if (da && note <= da.note) return;
        for (const p of anDerSchnur(f)) note -= stoert.get(stelle(p[0] + x, p[1] + y)) ?? 0;
        if (!da || note > da.note) beste.set(name, { note, nr, a, f, x, y });
      });
    for (const { nr, a, f, x, y } of [...beste.values()].sort((p, q) => q.note - p.note))
      if (reicht(1, a, offen.filter((n) => n !== nr)))
        return { nr, ecken: schiebe(f, x, y), nummern: pa.wuermer.filter((w) => a & (1 << w.nr)).map((w) => w.nr) };
  }
  return null; // nur mit einem leeren Netz als Nächstes, das ist kein guter Rat
}

/** Nimmt jedes Mal den ergiebigsten Wurf. anteil < 1: sieht davon nur einen Teil, stueck: nur so viele (zufall liefert 0 bis 1) */
export function spiele(liste, { anteil = 1, stueck = 0, zufall = Math.random, daneben = false } = {}) {
  const offen = new Set(liste.keys());
  let da = 0;
  for (let zug = 0; offen.size; zug++) {
    let best = { z: 0, maske: 0, nr: [...offen][0] };
    const schau = (nr, k) => {
      // daneben: zielt auf die Würmchen, wo sie jetzt sitzen, und vergisst den Pfeil
      const z = bits(k.m[(zug + (daneben ? 1 : 0)) % 2] & ~da);
      if (z > best.z) best = { z, maske: k.m[zug % 2] & ~da, nr };
    };
    if (stueck) {
      const nrn = [...offen].filter((nr) => liste[nr].length);
      for (let i = 0; i < stueck && nrn.length; i++) {
        const nr = nrn[Math.floor(zufall() * nrn.length)];
        schau(nr, liste[nr][Math.floor(zufall() * liste[nr].length)]);
      }
    } else for (const nr of offen) for (const k of liste[nr]) if (anteil >= 1 || zufall() <= anteil) schau(nr, k);
    offen.delete(best.nr);
    da |= best.maske;
  }
  return bits(da);
}
