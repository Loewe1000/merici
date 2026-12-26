// Regeln für „Kobold am Tor“, ohne DOM und three.js. Ein Brett hat breit · hoch Felder, Feld i = zeile · breit + spalte.
// Feld 0 ist der Start, das letzte Feld ist das Schloss vor dem Tor. Beide rechnen nicht.
import { wuerfel } from "../../spielwerk/zufall.js";

const EPS = 1e-9;

// ---------- Brüche und Platten ----------
const ggt = (a, b) => (b ? ggt(b, a % b) : a);
export const bruch = (z, n = 1) => {
  const g = ggt(z, n);
  return { z: z / g, n: n / g };
};
export const mal = (a, b) => bruch(a.z * b.z, a.n * b.n);
export const wert = (b) => b.z / b.n;
/** „·1/2“, „:0,25“ → { art: "mal" | "geteilt", z, n, dez }. dez: Schreibweise mit Komma oder null */
export function platte(text) {
  const art = text[0] === "·" ? "mal" : "geteilt",
    t = text.slice(1);
  if (t.includes("/")) return { art, z: +t.split("/")[0], n: +t.split("/")[1], dez: null };
  if (!t.includes(",")) return { art, z: +t, n: 1, dez: null };
  const nach = 10 ** t.split(",")[1].length;
  return { art, ...bruch(Math.round(+t.replace(",", ".") * nach), nach), dez: t };
}
export const plattentext = (p) => (p.art === "mal" ? "·" : ":") + (p.dez ?? (p.n === 1 ? p.z : `${p.z}/${p.n}`));
/** Womit die Platte in Wahrheit malnimmt: „:1/2“ → 2 */
export const faktor = (p) => (p.art === "mal" ? bruch(p.z, p.n) : bruch(p.n, p.z));
export const umgedreht = (p) => ({ ...p, art: p.art === "mal" ? "geteilt" : "mal" });
export const rechne = (zahl, p) => (p ? mal(zahl, faktor(p)) : zahl);

// ---------- Brett und Wege ----------
/** { start, ziel, reihen: ["S :1/2 ·2", …, "·3 :2 T"] } aus level.js → Brett */
export function lies({ start, ziel, reihen }) {
  const felder = reihen.map((r) => r.split(" ")),
    platten = felder.flat().map((t) => (t === "S" || t === "T" ? null : platte(t)));
  return { breit: felder[0].length, hoch: felder.length, platten, start: bruch(start), ziel: bruch(ziel) };
}
/** Gleich schweres Brett, an der Schrägen gespiegelt: Wege nach rechts werden Wege nach unten */
export function gespiegelt(b) {
  const platten = [];
  for (let s = 0; s < b.breit; s++) for (let z = 0; z < b.hoch; z++) platten.push(b.platten[z * b.breit + s]);
  return { ...b, breit: b.hoch, hoch: b.breit, platten, gespiegelt: !b.gespiegelt };
}
export const schloss = (b) => b.breit * b.hoch - 1;
export const zeile = (b, i) => Math.floor(i / b.breit);
export const spalte = (b, i) => i % b.breit;
export function schritte(b, i) {
  const aus = [];
  if (spalte(b, i) < b.breit - 1) aus.push(i + 1);
  if (zeile(b, i) < b.hoch - 1) aus.push(i + b.breit);
  return b.gespiegelt ? aus.reverse() : aus; // bei Gleichstand gilt der erste, so antwortet der Kobold gespiegelt genauso
}
/** Zwei Schritte auf einmal, aber nie auf das Schloss */
export function spruenge(b, i) {
  return [...new Set(schritte(b, i).flatMap((j) => schritte(b, j)))].filter((j) => j !== schloss(b));
}
/** Kommt man von a noch nach b? Alles andere bricht weg */
export const erreichbar = (b, von, nach) => zeile(b, nach) >= zeile(b, von) && spalte(b, nach) >= spalte(b, von);

// ---------- Spielstand ----------
export const neuerStand = (brett, { sprung = false, drehen = false } = {}) => ({
  brett,
  platten: brett.platten,
  ort: 0,
  zahl: brett.start,
  dran: "du",
  sprung,
  drehen,
  verlauf: [],
});
/** Zug: { art: "gehen" | "springen" | "drehen", nach }. Gibt einen neuen Stand zurück */
export function ziehe(s, zug) {
  const t = { ...s, verlauf: [...s.verlauf, { zug, wer: s.dran, vorher: s }] };
  if (zug.art === "drehen") return { ...t, drehen: false, platten: s.platten.map((p, i) => (i === zug.nach ? umgedreht(p) : p)) };
  if (zug.art === "springen") t.sprung = false;
  return { ...t, ort: zug.nach, zahl: rechne(s.zahl, s.platten[zug.nach]), dran: s.dran === "du" ? "kobold" : "du" };
}
export const amTor = (s) => s.ort === schloss(s.brett);
/** Reicht die Zahl, ist das Tor offen */
export const offen = (s) => wert(s.zahl) >= wert(s.brett.ziel) - EPS;
export const gehen = (s) => schritte(s.brett, s.ort).map((nach) => ({ art: "gehen", nach }));
export function deineZuege(s) {
  const z = gehen(s);
  if (s.sprung) z.push(...spruenge(s.brett, s.ort).map((nach) => ({ art: "springen", nach })));
  if (s.drehen) s.platten.forEach((p, nach) => p && nach !== s.ort && erreichbar(s.brett, s.ort, nach) && z.push({ art: "drehen", nach }));
  return z;
}
/** Bleibt nur ein Zug, geht der Steinling von selbst */
export const einzigerZug = (s) => {
  const z = s.dran === "du" ? deineZuege(s) : gehen(s);
  return z.length === 1 ? z[0] : null;
};

// ---------- Kobold ----------
/** 1: nimmt die kleinste nächste Zahl, 2: denkt an deine Antwort mit, 3: rechnet alles durch. Springen und Umdrehen erwartet er nie */
export function koboldZug(s, stufe) {
  const w = schritte(s.brett, s.ort),
    f = (i) => (s.platten[i] ? wert(faktor(s.platten[i])) : 1),
    sicher = (i, du) => {
      const l = schritte(s.brett, i);
      return l.length ? (du ? Math.max : Math.min)(...l.map((j) => f(j) * sicher(j, !du))) : 1;
    },
    guete = (j) => f(j) * (stufe === 1 ? 1 : stufe === 2 ? Math.max(1e-9, ...schritte(s.brett, j).map(f)) : sicher(j, true));
  return { art: "gehen", nach: w.length > 1 && guete(w[1]) < guete(w[0]) - EPS ? w[1] : w[0] };
}

// ---------- Was wäre möglich? Der Kobold antwortet immer gleich, also lässt sich alles durchgehen ----------
export const ohneAktionen = (s) => ({ ...s, sprung: false, drehen: false });
/** Beste erreichbare Zahl am Tor von hier aus, mit dem Weg dorthin */
export function bestes(s, stufe) {
  if (amTor(s)) return s;
  if (s.dran === "kobold") return bestes(ziehe(s, koboldZug(s, stufe)), stufe);
  let gut = null;
  for (const z of deineZuege(s)) {
    const e = bestes(ziehe(s, z), stufe);
    // bei Gleichstand der Weg, der Springen und Umdrehen aufspart
    if (!gut || wert(e.zahl) > wert(gut.zahl) + EPS) gut = e;
  }
  return gut;
}
export const gehtNoch = (s, stufe) => offen(bestes(s, stufe));
/** Ein Weg, der reicht, und zwar möglichst ohne Springen und Umdrehen. Reicht keiner, der beste */
export function guterWeg(s, stufe) {
  let e = null;
  for (const t of [ohneAktionen(s), { ...s, drehen: false }, { ...s, sprung: false }, s])
    if (offen((e = bestes(t, stufe)))) return e;
  return e;
}
export const guterZug = (s, stufe) => guterWeg(s, stufe).verlauf[s.verlauf.length].zug;
/**
 * Nach einer Niederlage der eigene Zug, nach dem das Tor nicht mehr zu öffnen war, auch nicht mit Springen oder Umdrehen.
 * { stelle (Index im Verlauf), stand (davor), zug, besser (Stand am Ende eines Wegs, der gereicht hätte) }
 */
export function rueckblick(ende, stufe) {
  for (let k = ende.verlauf.length - 1; k >= 0; k--) {
    const { zug, wer, vorher } = ende.verlauf[k];
    if (wer !== "du") continue;
    const besser = guterWeg(vorher, stufe);
    if (offen(besser)) return { stelle: k, stand: vorher, zug, besser };
  }
  return null;
}
/** Bester Ausgang an diesem Tor mit denselben Hilfen, die das Kind hier benutzt hat */
export function bestwert(s, stufe) {
  const nahm = (art) => s.verlauf.some((e) => e.zug.art === art);
  return bestes(neuerStand(s.brett, { sprung: nahm("springen"), drehen: nahm("drehen") }), stufe);
}

// ---------- Drei Tore ----------
/** ergebnisse: Liste aus true und false. "geschafft", "verloren" oder null (es geht weiter) */
export function ausgang(ergebnisse, noetig, tore) {
  const auf = ergebnisse.filter(Boolean).length;
  if (auf >= noetig) return "geschafft";
  return ergebnisse.length - auf > tore - noetig ? "verloren" : null;
}

// ---------- Gedachte Kinder ----------
const groessterZug = (s, guete) => gehen(s).reduce((a, b) => (guete(b.nach, s) > guete(a.nach, s) + EPS ? b : a));
const f = (s, i) => (s.platten[i] ? wert(faktor(s.platten[i])) : 1);
/** Fehlvorstellung: Mal macht immer größer, Geteilt immer kleiner */
const irr = (s, i) => {
  const p = s.platten[i];
  if (!p) return 1;
  const g = Math.max(p.z / p.n, p.n / p.z);
  return p.art === "mal" ? g : 1 / g;
};
const zweiVoraus = (g) => (s) => groessterZug(s, (i) => g(s, i) * Math.min(...schritte(s.brett, i).map((j) => g(s, j))));
export const KINDER = {
  /** rechnet richtig und schaut nur auf die eigene nächste Zahl */
  groesste: (s) => groessterZug(s, (i) => f(s, i)),
  /** nimmt die größte Zahl, die auf einer Platte steht */
  aufdruck: (s) => groessterZug(s, (i) => (s.platten[i] ? s.platten[i].z / s.platten[i].n : 0)),
  malGroesser: (s) => groessterZug(s, (i) => irr(s, i)),
  malGroesserVoraus: zweiVoraus(irr),
  kleinste: (s) => groessterZug(s, (i) => -f(s, i)),
  kleinDannGross: (s) => (s.ort ? KINDER.groesste : KINDER.kleinste)(s),
  grossDannKlein: (s) => (s.ort ? KINDER.kleinste : KINDER.groesste)(s),
  rechts: (s) => groessterZug(s, (i) => -i),
  unten: (s) => groessterZug(s, (i) => i),
  /** rechnet richtig: eigener Zug und die Antwort des Kobolds */
  rechnet: zweiVoraus(f),
};
/** Wie „rechnet“, prüft aber bei den letzten beiden eigenen Zügen, ob das Tor so aufgeht, und nimmt sonst Sprung oder Umdrehen */
export function rechnetMitHilfe(s) {
  const rest = s.brett.breit + s.brett.hoch - 2 - zeile(s.brett, s.ort) - spalte(s.brett, s.ort),
    zug = KINDER.rechnet(s),
    reicht = (t) => {
      while (!amTor(t)) t = ziehe(t, t.dran === "du" ? KINDER.rechnet(t) : koboldZug(t, 3));
      return offen(t);
    };
  if (rest > 5 || (!s.sprung && !s.drehen) || reicht(ziehe(s, zug))) return zug;
  return deineZuege(s).find((z) => z.art !== "gehen" && reicht(ziehe(s, z))) ?? zug;
}
/** Nimmt immer, was die Zahl sofort am größten macht, auch mit Sprung und Umdrehen */
export function gierigMitHilfe(s) {
  const bringt = (z) => (z.art === "drehen" ? (schritte(s.brett, s.ort).includes(z.nach) ? 1 / f(s, z.nach) : 0) : f(s, z.nach));
  return deineZuege(s).reduce((a, b) => (bringt(b) > bringt(a) + EPS ? b : a), KINDER.groesste(s));
}
export function spieleMit(brett, stufe, kind, hilfen) {
  let s = neuerStand(brett, hilfen);
  while (!amTor(s)) s = ziehe(s, s.dran === "du" ? kind(s) : koboldZug(s, stufe));
  return s;
}
/** Wahrscheinlichkeit, dass zufälliges Gehen das Tor öffnet */
export function gluecksquote(brett, stufe, s = neuerStand(brett)) {
  if (amTor(s)) return offen(s) ? 1 : 0;
  if (s.dran === "kobold") return gluecksquote(brett, stufe, ziehe(s, koboldZug(s, stufe)));
  const z = gehen(s);
  return z.reduce((a, b) => a + gluecksquote(brett, stufe, ziehe(s, b)), 0) / z.length;
}

// ---------- Neue Bretter ----------
const ZAHLEN = {
  1: ["2", "2", "3", "1/2", "1/2", "1/3", "1/3"],
  2: ["2", "3", "4", "1/2", "0,5", "0,5", "1/3", "1/4", "0,25", "0,25"],
  3: ["2", "3", "1/2", "0,5", "1/3", "1/4", "0,25", "2/3", "2/3", "1,5", "1,5", "0,2", "5"],
};
const STARTS = { 1: [12, 18, 24, 36], 2: [12, 24, 36, 48], 3: [12, 24, 30, 36, 60] },
  GRENZE = { 1: 110, 2: 150, 3: 200 };
export const RUND = [
  8, 9, 10, 12, 15, 16, 18, 20, 24, 27, 30, 32, 36, 40, 45, 48, 50, 54, 60, 64, 72, 75, 80, 90, 96, 100, 108, 120, 144, 150, 180, 200, 216, 240,
];

const VORRAT = Object.fromEntries(
  Object.entries(ZAHLEN).map(([k, l]) => [k, ["·", ":"].map((art) => l.map((t) => ({ p: platte(art + t), f: wert(faktor(platte(art + t))) })))]),
);
/** Platten so legen, dass auf jedem Weg nur ganze Zahlen vorkommen (halbe erst ab Stufe 3). Rechnet schnell mit Kommazahlen */
function lege(breit, hoch, stufe, w) {
  const b = { breit, hoch, platten: Array(breit * hoch).fill(null), start: bruch(w.wahl(STARTS[stufe])) },
    n = breit * hoch,
    teil = stufe === 3 ? 2 : 1,
    passt = (x) => x >= 1 - EPS && x <= GRENZE[stufe] + EPS && Math.abs(x * teil - Math.round(x * teil)) < EPS,
    f = [],
    da = [[wert(b.start)]];
  for (let i = 1; i < n - 1; i++) {
    const rein = [...(spalte(b, i) ? da[i - 1] : []), ...(zeile(b, i) ? da[i - breit] : [])],
      neben = i >= breit && spalte(b, i) < breit - 1 ? f[i - breit + 1] : 0;
    for (let v = 0; v < 16 && !da[i]; v++) {
      const x = w.wahl(VORRAT[stufe][w.zahl() < 0.5 ? 0 : 1]);
      if (Math.abs(neben - x.f) < EPS) continue; // sonst gibt es nichts zu entscheiden
      if (!rein.every((z) => passt(z * x.f))) continue;
      b.platten[i] = x.p;
      f[i] = x.f;
      da[i] = [...new Set(rein.map((z) => Math.round(z * x.f * teil) / teil))];
    }
    if (!da[i]) return null;
  }
  return b;
}
/** An wie vielen Stellen entscheidet die Wahl auf dem guten Weg über das Tor? */
export function gabeln(brett, stufe) {
  let s = neuerStand(brett),
    n = 0;
  while (!amTor(s)) {
    if (s.dran === "du" && gehen(s).filter((z) => gehtNoch(ziehe(s, z), stufe)).length === 1 && gehen(s).length === 2) n++;
    s = ziehe(s, s.dran === "du" ? guterZug(s, stufe) : koboldZug(s, stufe));
  }
  return n;
}
/**
 * wunsch: { rechnet: Boolean (reicht Rechnen ohne großen Plan?), glueck: höchste Quote für zufälliges Gehen, gabeln: mindestens,
 * hilfen: { sprung, drehen } (wenn es geht, reicht Gier auch damit nicht) }
 */
export function neuesBrett(breit, hoch, stufe, saat, wunsch = {}) {
  const w = wuerfel(saat),
    { rechnet = true, glueck = 0.2, gabeln: g = 2, gier = false, hilfen = null } = wunsch,
    egal = breit + hoch === 6 ? ["rechnet", gier ? "groesste" : "kleinDannGross"] : ["rechnet"]; // auf 3 · 3 gewinnt immer eins von beiden
  let not = null;
  for (let v = 0; v < 4000; v++) {
    const b = lege(breit, hoch, stufe, w);
    if (!b) continue;
    const klein = b.platten.filter((p) => p && p.z < p.n);
    if (klein.filter((p) => p.art === "mal").length < hoch - 1 || klein.filter((p) => p.art === "geteilt").length < hoch - 1) continue;
    const kann = Object.fromEntries(Object.entries(KINDER).map(([k, kind]) => [k, wert(spieleMit(b, stufe, kind).zahl)])),
      best = wert(bestes(neuerStand(b), stufe).zahl),
      ohne = Math.max(...Object.entries(kann).map(([k, z]) => (egal.includes(k) ? 0 : z))),
      ziele = RUND.filter((z) => z > wert(b.start) && z > ohne && (rechnet ? z <= kann.rechnet : z > kann.rechnet && z <= best));
    if (!ziele.length) continue;
    const gierig = hilfen ? wert(spieleMit(b, stufe, gierigMitHilfe, hilfen).zahl) : 0,
      streng = ziele.filter((z) => z > gierig);
    if (hilfen && !streng.length && v < 600) continue;
    b.ziel = bruch(w.wahl(streng.length ? streng : ziele));
    not ??= b;
    if (gluecksquote(b, stufe) > glueck || gabeln(b, stufe) < g) continue;
    return b;
  }
  return not;
}
/** Drei neue Stege für das Zufallslevel. Für einen reicht Rechnen ohne großen Plan, bei den anderen braucht es dazu einen Plan oder eine Hilfe */
export function zufallssatz(L, saat) {
  const w = wuerfel(saat),
    leicht = w.ganz(0, L.groessen.length - 1),
    hilfen = { sprung: !!L.sprung, drehen: !!L.drehen };
  return L.groessen.map(([breit, hoch], i) => {
    for (;;) {
      const b = neuesBrett(breit, hoch, L.kobold, w.ganz(1, 2 ** 30), { rechnet: i === leicht, gabeln: 2, glueck: 0.2, hilfen });
      if (b) return b;
    }
  });
}
/** Stege für den wievielten Anlauf: erst die festen Sätze, dann dieselben gespiegelt */
export function satzFuer(L, anlauf) {
  const n = L.saetze.length,
    s = L.saetze[anlauf % n].map(lies);
  return Math.floor(anlauf / n) % 2 ? s.map(gespiegelt) : s;
}
