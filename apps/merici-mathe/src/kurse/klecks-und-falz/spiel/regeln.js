// Regeln von „Klecks und Falz“: falten, lochen, aufklappen, bewerten, Bestwert, neue Blätter. Ohne DOM und three.js.
//
// Kästchen [x, y] mit x, y von 1 bis 8, die Mitte des Kästchens ist der Punkt (x|y). Kleckse und Sterne liegen in Kästchen.
// Falz { art, c }: „s“ senkrecht x = c + 0,5, „w“ waagerecht y = c + 0,5, „d“ steigend y − x = c, „a“ fallend x + y = c.
// Umgeklappt wird immer der kleinere Teil, bei gleich großen Teilen der linke oder obere.
import { wuerfel } from "../../spielwerk/zufall.js";

export const N = 8;
export const ARTEN = ["s", "w", "d", "a"];
const MITTE = { s: [4], w: [4], d: [0], a: [9] },
  WEITE = { s: [1, 7], w: [1, 7], d: [-7, 7], a: [2, 16] };
export const nr = (p) => (p[1] - 1) * N + p[0] - 1;
export const kaestchen = (i) => [(i % N) + 1, Math.floor(i / N) + 1];
export const text = (p) => `(${p[0]}|${p[1]})`;
export const gleich = (f, g) => f.art === g.art && f.c === g.c;

/** Lage eines Punktes zum Falz: negativ, 0 auf dem Falz, positiv */
export const seite = ({ art, c }, [x, y]) => (art === "s" ? x - c - 0.5 : art === "w" ? y - c - 0.5 : art === "d" ? y - x - c : x + y - c);
export const spiegle = ({ art, c }, [x, y]) =>
  art === "s" ? [2 * c + 1 - x, y] : art === "w" ? [x, 2 * c + 1 - y] : art === "d" ? [y - c, x + c] : [c - y, c - x];
/** Abstand Punkt–Falz in Kästchen (schräg: in Kästchendiagonalen) */
export const abstand = (f, p) => Math.abs(seite(f, p)) / (f.art === "s" || f.art === "w" ? 1 : 2);

// Jedes Kästchen besteht aus vier Dreiecken (unten, rechts, oben, links): So passt jeder Falz genau
export const VIERTEL = [
  [0, -1 / 3],
  [1 / 3, 0],
  [0, 1 / 3],
  [-1 / 3, 0],
];
const schluessel = (p) => Math.round(p[0] * 3) * 100 + Math.round(p[1] * 3);

/** Flaches Blatt. teile: Dreiecke mit Platz p und Blattstück (Bitmuster der Falze, bei denen es umgeklappt wurde) */
export function flach() {
  const teile = [],
    wo = [];
  for (let i = 0; i < N * N; i++) {
    const [x, y] = kaestchen(i);
    wo.push([x, y]);
    VIERTEL.forEach((v, q) => teile.push({ i, q, p: [x + v[0], y + v[1]], bits: 0 }));
  }
  return { falze: [], teile, wo, stapel: [0] };
}

const gemerkt = new WeakMap(); // Packen ändern sich nie, jeder Falz wird nur einmal berechnet
/** Faltet den Packen. null, wenn das an dieser Linie nicht geht. klappt: Vorzeichen der Seite, die umgeklappt wird */
export function falte(pack, { art, c }) {
  if (!gemerkt.has(pack)) gemerkt.set(pack, new Map());
  const da = gemerkt.get(pack);
  if (!da.has(art + c)) da.set(art + c, falteNeu(pack, art, c));
  return da.get(art + c);
}
function falteNeu(pack, art, c) {
  const f = { art, c },
    flaeche = { "-1": new Set(), 1: new Set() };
  for (const t of pack.teile) flaeche[Math.sign(seite(f, t.p))].add(schluessel(t.p));
  const a = flaeche[-1].size,
    b = flaeche[1].size;
  if (Math.min(a, b) < 4) return null;
  const klappt = a === b ? (art === "s" || art === "d" ? (art === "s" ? -1 : 1) : 1) : a < b ? -1 : 1,
    bit = 1 << pack.falze.length,
    weg = (p) => Math.sign(seite(f, p)) === klappt;
  let drin = false;
  const wo = pack.wo.map((p) => {
    if (!weg(p)) return p;
    drin = true;
    return spiegle(f, p);
  });
  if (!drin || wo.some(([x, y]) => x < 1 || y < 1 || x > N || y > N)) return null;
  const teile = pack.teile.map((t) => (weg(t.p) ? { ...t, p: spiegle(f, t.p), bits: t.bits | bit } : t)),
    da = new Set(teile.map((t) => t.bits)),
    stapel = [...pack.stapel, ...[...pack.stapel].reverse().map((s) => s | bit)].filter((s) => da.has(s));
  return { falze: [...pack.falze, { ...f, klappt }], teile, wo, stapel };
}
const START = flach();
export const falteAlle = (falze) => falze.reduce((p, f) => p && falte(p, f), flach());

/** Alle Linien, an denen sich der Packen jetzt falten lässt */
export function linien(pack, arten = ARTEN) {
  const aus = [];
  for (const art of arten) for (let c = WEITE[art][0]; c <= WEITE[art][1]; c++) if (falte(pack, { art, c })) aus.push({ art, c });
  return aus;
}
/** Kästchen des Blattes (Nummern), die gerade an der Stelle q liegen */
export const lagen = (pack, q) => pack.wo.flatMap((p, i) => (p[0] === q[0] && p[1] === q[1] ? [i] : []));

// ------------------------------------------------------------ Partie
/**
 * lage: { kleckse: [[x, y]], sterne: [[x, y]], drucke, falze (höchstens), arten, zurueck }
 * zurueck: Das Blatt liegt auf dem Leuchttisch, man sieht alle Lagen. Dafür lässt sich nur so oft ein Falz wieder öffnen,
 * sonst fände man die Falze durch Probieren. Fehlt die Angabe, ist Verdecktes verdeckt und Öffnen frei
 */
export const neuePartie = (lage) => ({
  lage,
  packs: [START],
  drucke: [],
  seitFalz: false,
  loecher: new Set(),
  zurueck: lage.zurueck ?? Infinity,
});
export const leuchtet = (lage) => lage.zurueck !== undefined;
export const pack = (pa) => pa.packs.at(-1);
export const kannFalten = (pa) => pa.packs.length <= pa.lage.falze;
export function falteBlatt(pa, f) {
  const neu = kannFalten(pa) && pa.lage.arten.includes(f.art) && falte(pack(pa), f);
  if (!neu) return false;
  pa.packs.push(neu);
  pa.seitFalz = false;
  return true;
}
/** Der letzte Falz lässt sich öffnen, solange danach nicht gelocht wurde und der Vorrat reicht */
export const kannZurueck = (pa) => pa.packs.length > 1 && !pa.seitFalz && pa.zurueck > 0;
export function zurueck(pa) {
  if (!kannZurueck(pa)) return false;
  pa.packs.pop();
  pa.zurueck--;
  pa.seitFalz = pa.drucke.some((d) => d.stufe === pa.packs.length - 1);
  return true;
}
/** Locht bei q durch alle Lagen. Gibt die getroffenen Kästchen zurück oder null */
export function loche(pa, q) {
  if (pa.drucke.length >= pa.lage.drucke) return null;
  const durch = lagen(pack(pa), q);
  if (!durch.length || durch.every((i) => pa.loecher.has(i))) return null;
  durch.forEach((i) => pa.loecher.add(i));
  pa.drucke.push({ q, durch, stufe: pa.packs.length - 1 });
  pa.seitFalz = true;
  return durch;
}
/** Bewertung nach dem Aufklappen */
export function bewerte(pa) {
  const uebrig = pa.lage.kleckse.filter((p) => !pa.loecher.has(nr(p))),
    kaputt = pa.lage.sterne
      .filter((p) => pa.loecher.has(nr(p)))
      .map((stern) => ({ stern, druck: pa.drucke.find((d) => d.durch.includes(nr(stern))) }));
  return { uebrig, kaputt, geschafft: !uebrig.length && !kaputt.length };
}
/**
 * Warum es nicht gereicht hat, an einem Fehler erklärt. Kleckse (k, m) und Sterne als Kästchen des Blattes, q der Platz im Packen.
 *   getroffen: { stern, klecks (lag im selben Stapel, sonst null), druck }
 *   abstand:   { k, m, falz (Nummer), a, b }: Der Falz sollte k auf m legen, die Abstände a und b sind aber verschieden
 *   frueh:     { k, q }: Bei q wurde gelocht, als k noch nicht dort lag
 *   verdeckt:  { k, q, stern }: Im selben Stapel liegt ein Stern
 *   offen:     { k, q }: Dort ging kein Druck durch
 */
export function grund(pa) {
  const { uebrig, kaputt } = bewerte(pa),
    ende = pack(pa),
    { kleckse, sterne } = pa.lage;
  if (kaputt.length) {
    const faelle = kaputt.map(({ stern, druck }) => {
      const dabei = kleckse.filter((k) => druck.durch.includes(nr(k)));
      return { art: "getroffen", stern, druck, klecks: dabei.find((k) => selbe(k, druck.q)) ?? dabei[0] ?? null };
    });
    return faelle.find((f) => f.klecks) ?? faelle[0];
  }
  const rang = ["abstand", "frueh", "verdeckt", "offen"],
    wert = (g) => rang.indexOf(g.art) * 2 + (g.q && selbe(g.k, g.q) ? 1 : 0); // lieber ein Klecks, der gewandert ist
  return uebrig
    .map((k) => {
      const q = ende.wo[nr(k)],
        stern = sterne.find((s) => selbe(ende.wo[nr(s)], q));
      if (pa.drucke.some((d) => selbe(d.q, q))) return { art: "frueh", k, q };
      return verfehlt(pa, k) ?? (stern && ende.falze.length ? { art: "verdeckt", k, q, stern } : { art: "offen", k, q });
    })
    .sort((g, h) => wert(g) - wert(h))[0];
}
const selbe = (p, q) => p[0] === q[0] && p[1] === q[1];
/** Hat der Falz, der k zuerst bewegt, die Mitte zu einem anderen Klecks verfehlt? Nur, wenn er mehr Paare verfehlt als trifft */
function verfehlt(pa, k) {
  const falz = bewegt(pa, k);
  if (falz < 0) return null;
  const f = pack(pa).falze[falz],
    vor = pa.packs[falz],
    da = pa.lage.kleckse.filter((p) => selbe(vor.wo[nr(p)], p)),
    trifft = (p) => da.some((r) => r !== p && selbe(r, spiegle(f, p))),
    allein = da.filter((p) => seite(f, p) && !trifft(p)),
    gegenueber = (p) => {
      const [x, y] = spiegle(f, p).map((z, i) => z - p[i]);
      return allein
        .filter((r) => seite(f, r) * seite(f, p) < 0 && (r[0] - p[0]) * y === (r[1] - p[1]) * x)
        .sort((r, s) => Math.abs(abstand(f, r) - abstand(f, p)) - Math.abs(abstand(f, s) - abstand(f, p)))[0];
    },
    m = allein.includes(k) && gegenueber(k),
    daneben = allein.filter((p) => seite(f, p) * f.klappt > 0 && gegenueber(p)).length,
    getroffen = da.filter((p) => seite(f, p) * f.klappt > 0 && trifft(p)).length;
  return m && daneben > getroffen ? { art: "abstand", k, m, falz, a: abstand(f, k), b: abstand(f, m) } : null;
}
/** Nummer des ersten Falzes, der das Kästchen bewegt, sonst -1 */
const bewegt = (pa, k) => pa.packs.slice(1).findIndex((p) => !selbe(p.wo[nr(k)], k));
/** Weg eines Kästchens durch die Falze bis zur Stufe des Drucks: Punkte, an denen es nacheinander lag */
export const weg = (pa, i, stufe = pa.packs.length - 1) => pa.packs.slice(0, stufe + 1).map((p) => p.wo[i]);

// ------------------------------------------------------------ Bestwert
const KEINE = new Set();
/**
 * Wenigste Drucke bei fester Faltfolge. Lochen geht vor, zwischen und nach den Falzen. plan: [{ stufe, q }]
 * Mitten in der Partie: ab = Stufe, auf der das Blatt jetzt liegt, weg = Löcher bisher. null, wenn ein Klecks nicht mehr ohne Stern zu treffen ist
 */
export function drucke(lage, packs, { ab = 0, weg = KEINE } = {}) {
  const art = new Int8Array(N * N);
  lage.kleckse.forEach((p) => weg.has(nr(p)) || (art[nr(p)] = 1));
  lage.sterne.forEach((p) => (art[nr(p)] = 2));
  const loese = (stufe, liste) => {
    const k = liste.filter((i) => art[i] === 1);
    if (!k.length) return [];
    if (!ab && k.length === 1) return [{ stufe: 0, q: kaestchen(k[0]) }];
    const stern = liste.some((i) => art[i] === 2),
      hier = [{ stufe, q: packs[stufe].wo[liste[0]] }];
    if (stufe <= ab) return stern ? null : hier;
    const teile = new Map();
    for (const i of liste) {
      const s = nr(packs[stufe - 1].wo[i]);
      if (!teile.has(s)) teile.set(s, []);
      teile.get(s).push(i);
    }
    const einzeln = [];
    for (const t of teile.values()) {
      const l = loese(stufe - 1, t);
      if (!l) return stern ? null : hier;
      einzeln.push(...l);
    }
    return einzeln.length > 1 && !stern ? hier : einzeln;
  };
  const plan = [];
  for (const l of stapelungen(packs.at(-1))) {
    const p = loese(packs.length - 1, l);
    if (!p) return null;
    plan.push(...p);
  }
  return plan.sort((a, b) => a.stufe - b.stufe);
}
/** Kästchen nach ihrem Platz gebündelt, je Packen einmal berechnet */
const gebuendelt = new WeakMap();
function stapelungen(p) {
  if (!gebuendelt.has(p)) {
    const alle = new Map();
    p.wo.forEach((q, i) => alle.set(nr(q), [...(alle.get(nr(q)) ?? []), i]));
    gebuendelt.set(p, [...alle.values()]);
  }
  return gebuendelt.get(p);
}
/** Alle Faltfolgen mit höchstens `falze` Falzen, einmal berechnet: tu(packs) */
const bekannt = new Map();
function folgen(lage, tu) {
  const k = lage.arten.join("") + lage.falze;
  if (!bekannt.has(k)) {
    const alle = [[START]];
    if (lage.falze)
      for (const f of linien(START, lage.arten)) {
        const p = falte(START, f);
        alle.push([START, p]);
        if (lage.falze > 1) for (const g of linien(p, lage.arten)) alle.push([START, p, falte(p, g)]);
      }
    bekannt.set(k, alle);
  }
  bekannt.get(k).forEach(tu);
}
/** { drucke, folgen (Zahl aller), gut (Zahl der Folgen, die das Ziel schaffen), falze, plan } */
export function bestwert(lage, ziel = lage.drucke ?? 0) {
  let best = null,
    n = 0,
    gut = 0;
  folgen(lage, (packs) => {
    const plan = drucke(lage, packs);
    n++;
    if (plan.length <= ziel) gut++;
    if (!best || plan.length < best.plan.length || (plan.length === best.plan.length && packs.length < best.packs.length)) best = { plan, packs };
  });
  return { drucke: best.plan.length, folgen: n, gut, falze: best.packs.at(-1).falze, plan: best.plan };
}

// ------------------------------------------------------------ Tipps aus dem jetzigen Stand
/** Alle Fortsetzungen einer Faltfolge bis zur erlaubten Zahl von Falzen */
function* weiterGefaltet(lage, packs) {
  yield packs;
  if (packs.length > lage.falze) return;
  for (const f of linien(packs.at(-1), lage.arten)) yield* weiterGefaltet(lage, [...packs, falte(packs.at(-1), f)]);
}
/**
 * Bester Weg zum Sieg von hier aus oder null: { zurueck (so viele Falze erst öffnen), packs (Faltfolge bis zum Schluss), plan,
 *   selbe (Weg mit genau den Falzen, die schon da sind, sonst null: Dann fehlte nur ein Druck davor) }
 * Öffnen hilft nur gleich am Anfang, darum genügt es, erst zurückzugehen und dann nur noch nach vorn zu suchen
 */
export function ausweg(pa) {
  const { lage, loecher } = pa,
    rest = lage.drucke - pa.drucke.length;
  if (lage.sterne.some((p) => loecher.has(nr(p)))) return null;
  for (let ab = pa.packs.length - 1, n = 0; ; ab--, n++) {
    const wege = [];
    const pruefe = (packs) => {
      const plan = drucke(lage, packs, { ab, weg: loecher });
      if (plan && plan.length <= rest) wege.push({ zurueck: n, packs, plan });
    };
    if (ab) for (const packs of weiterGefaltet(lage, pa.packs.slice(0, ab + 1))) pruefe(packs);
    else folgen(lage, pruefe);
    if (wege.length) {
      const wert = (w) => w.plan.length * 4 + w.packs.length,
        best = Math.min(...wege.map(wert)),
        paareDanach = (w) => (w.packs[ab + 1] ? paare(lage, w.packs[ab + 1]) : 0);
      return {
        ...wege.filter((w) => wert(w) === best).reduce((x, y) => (paareDanach(y) > paareDanach(x) ? y : x)),
        selbe: wege.find((w) => pa.packs.every((p, i) => !i || (w.packs[i] && gleich(w.packs[i].falze.at(-1), p.falze.at(-1))))) ?? null,
      };
    }
    if (!ab || pa.zurueck <= n || (n ? pa.drucke.some((d) => d.stufe === ab) : pa.seitFalz)) return null;
  }
}
/**
 * Der nächste gute Schritt für die Tipps. Plätze sind die im gefalteten Blatt.
 *   verloren: { grund: „stern“ (hat ein Loch), „falz“ (passt nicht und geht nicht mehr auf), „falze“ (beide), „davor“ (Falz passt, aber es fehlte ein Druck),
 *             „verdeckt“ (Klecks liegt mit einem Stern zusammen) oder „drucke“ (reichen nicht) }
 *   zurueck:  { anzahl, davor: null (der letzte Falz passt nicht) oder { q (dort fehlte ein Druck), jetzt (dort liegt der Klecks nun auf einem Stern) } }
 *   druck:    { q, kleckse (Kästchen, die er trifft), stern (Platz eines Sterns, der beim nächsten Falz dazukäme), paar }
 *   falz:     { f, nummer (0 oder 1), paar: [a, b] zwei Plätze mit Klecksen, die er aufeinanderlegt }
 *   auf:      Alles ist gelocht
 */
export function naechster(pa) {
  const w = ausweg(pa),
    { lage, loecher } = pa,
    ab = pa.packs.length - 1;
  if (!w) return { art: "verloren", grund: verlorenWeil(pa) };
  if (w.zurueck) return { art: "zurueck", anzahl: w.zurueck, davor: w.selbe && fehlteDavor(pa, w) };
  const jetzt = w.packs[ab],
    danach = w.packs[ab + 1],
    voll = lage.kleckse.map(nr).filter((i) => !loecher.has(i)),
    druck = ({ q }) => ({ art: "druck", q, kleckse: lagen(jetzt, q).filter((i) => voll.includes(i)).map(kaestchen), stern: null, paar: null });
  if (!danach) return w.plan.length ? w.plan.map(druck).reduce((a, b) => (b.kleckse.length > a.kleckse.length ? b : a)) : { art: "auf" };
  const f = danach.falze.at(-1),
    sternBei = (q, p) => lage.sterne.find((s) => selbe(p.wo[nr(s)], q)),
    paar = findePaar(f, jetzt, danach, voll, (q) => !sternBei(q, danach));
  for (const d of w.plan.filter((x) => x.stufe === ab)) {
    const s = sternBei(danach.wo[lagen(jetzt, d.q)[0]], danach);
    if (s) return { ...druck(d), stern: jetzt.wo[nr(s)], paar };
  }
  return { art: "falz", f: { art: f.art, c: f.c }, nummer: ab, paar };
}
function verlorenWeil(pa) {
  const { lage, loecher } = pa;
  if (lage.sterne.some((p) => loecher.has(nr(p)))) return "stern";
  const w = ausweg({ ...pa, zurueck: Infinity }); // nur am leeren Vorrat gescheitert?
  if (w) return w.selbe ? "davor" : w.zurueck > 1 ? "falze" : "falz";
  return drucke(lage, pa.packs, { ab: pa.packs.length - 1, weg: loecher }) ? "drucke" : "verdeckt";
}
/** Der Druck, der vor den schon gemachten Falzen nötig war: Sein Klecks liegt jetzt mit einem Stern zusammen */
function fehlteDavor(pa, { zurueck: n, selbe: w }) {
  const stufe = pa.packs.length - 1 - n,
    platz = (d) => pack(pa).wo[lagen(pa.packs[stufe], d.q)[0]],
    d = w.plan.find((x) => x.stufe === stufe && pa.lage.sterne.some((s) => selbe(pack(pa).wo[nr(s)], platz(x))));
  return d ? { q: d.q, jetzt: platz(d) } : null;
}
/** Zwei Kleckse, die der Falz aufeinanderlegt, am liebsten nah beieinander und ohne Stern darunter */
function findePaar(f, jetzt, danach, voll, frei) {
  const aus = [];
  for (const i of voll)
    for (const j of voll) {
      const [a, b] = [jetzt.wo[i], jetzt.wo[j]];
      if (seite(f, a) < 0 && selbe(spiegle(f, a), b)) aus.push({ a, b, wert: Math.hypot(a[0] - b[0], a[1] - b[1]) + (frei(danach.wo[i]) ? 0 : 20) });
    }
  aus.sort((x, y) => x.wert - y.wert);
  return aus.length ? [aus[0].a, aus[0].b] : null;
}

// ------------------------------------------------------------ Gedachte Kinder: Erreicht es das Ziel? (0 bis 1)
const paare = (lage, p) => {
  const st = new Set(lage.sterne.map(nr)),
    kl = new Set(lage.kleckse.map(nr));
  let n = 0;
  for (const l of stapelungen(p)) {
    if (l.length > 1 && !l.some((j) => st.has(j)) && l.filter((j) => kl.has(j)).length > 1) n++;
  }
  return n;
};
export const KINDER = {
  /** faltet nie */
  einzeln: (lage) => +(lage.kleckse.length <= lage.drucke),
  /** faltet nur in der Blattmitte, locht dann bestens */
  mitte(lage) {
    let gut = 0;
    const m = lage.arten.map((art) => ({ art, c: MITTE[art][0] }));
    for (const f of m) {
      const p = falte(START, f);
      if (drucke(lage, [START, p]).length <= lage.drucke) gut = 1;
      if (lage.falze > 1)
        for (const g of linien(p, lage.arten).filter((l) => halb(p, l))) if (drucke(lage, [START, p, falte(p, g)]).length <= lage.drucke) gut = 1;
    }
    return gut;
  },
  /** faltet irgendwo, weiß dann aber genau, was wo liegt */
  raet(lage) {
    let gut = 0,
      n = 0;
    folgen(lage, (packs) => {
      if (packs.length - 1 < lage.falze) return;
      n++;
      gut += drucke(lage, packs).length <= lage.drucke;
    });
    return gut / n;
  },
  /** findet die guten Falze, denkt sich das Umklappen aber als Verschieben */
  schiebt(lage) {
    const b = bestwert(lage),
      packs = folge(b.falze),
      pa = neuePartie(lage);
    let p = pa.packs[0];
    for (let s = 0; s < packs.length; s++) {
      if (s) falteBlatt(pa, b.falze[s - 1]);
      for (const d of b.plan.filter((x) => x.stufe === s)) {
        if (!s) loche(pa, d.q);
        else {
          const f = b.falze[s - 1],
            ziele = [...new Set(lagen(packs[s], d.q).map((i) => nr(packs[s - 1].wo[i])))].map(kaestchen),
            im = ziele.find((z) => Math.sign(seite(f, z)) === packs[s].falze[s - 1].klappt);
          loche(pa, im ? verschoben(packs[s - 1], packs[s], f, im) : d.q);
        }
      }
      p = pa.packs.at(-1);
    }
    return +(p && bewerte(pa).geschafft);
  },
  /** findet den besten Falz, verzählt sich aber um eine Linie */
  verzaehlt(lage) {
    const b = bestwert(lage),
      f = b.falze[0];
    if (!f) return 0;
    return (
      [-1, 1]
        .map((d) => {
          const p = falte(START, { art: f.art, c: f.c + d });
          if (!p) return 0;
          if (drucke(lage, [START, p]).length <= lage.drucke) return 1;
          return +(lage.falze > 1 && linien(p, lage.arten).some((g) => drucke(lage, [START, p, falte(p, g)]).length <= lage.drucke));
        })
        .reduce((x, y) => x + y) / 2
    );
  },
  /** rechnet richtig, nimmt aber immer den Falz mit den meisten Paaren und locht sofort */
  hastig(lage) {
    const erg = [],
      alle = linien(START, lage.arten).map((f) => ({ f, p: falte(START, f) })),
      m = Math.max(...alle.map((a) => paare(lage, a.p)));
    for (const { p } of alle.filter((a) => paare(lage, a.p) === m)) {
      if (lage.falze < 2) {
        erg.push(drucke(lage, [START, p]).length <= lage.drucke);
        continue;
      }
      const sofort = drucke(lage, [START, p]).filter((d) => d.stufe === 1),
        weg = new Set(sofort.flatMap((d) => lagen(p, d.q)));
      const rest = { ...lage, kleckse: lage.kleckse.filter((k) => !weg.has(nr(k))) },
        zwei = linien(p, lage.arten).map((g) => drucke(rest, [START, p, falte(p, g)]).length);
      erg.push(sofort.length + Math.min(rest.kleckse.length, ...zwei) <= lage.drucke);
    }
    return erg.filter(Boolean).length / erg.length;
  },
  /** nimmt zuerst den Falz mit den meisten Paaren, sucht danach den besten zweiten und locht erst dann */
  rechnet(lage) {
    const alle = linien(START, lage.arten).map((f) => falte(START, f)),
      m = Math.max(...alle.map((p) => paare(lage, p))),
      gute = alle.filter((p) => paare(lage, p) === m);
    return (
      gute.filter(
        (p) =>
          drucke(lage, [START, p]).length <= lage.drucke ||
          (lage.falze > 1 && linien(p, lage.arten).some((g) => drucke(lage, [START, p, falte(p, g)]).length <= lage.drucke)),
      ).length / gute.length
    );
  },
  plant: (lage) => +(bestwert(lage).drucke <= lage.drucke),
};
/** Geht es mit höchstens einem Falz? Dann wäre der zweite geschenkt */
export const einFalzReicht = (lage) =>
  [[START], ...linien(START, lage.arten).map((f) => [START, falte(START, f)])].some((p) => drucke(lage, p).length <= lage.drucke);
const halb = (p, f) => {
  const s = { "-1": new Set(), 1: new Set() };
  for (const t of p.teile) s[Math.sign(seite(f, t.p))].add(schluessel(t.p));
  return s[-1].size === s[1].size;
};
const folge = (falze) => falze.reduce((l, f) => [...l, falte(l.at(-1), f)], [START]);
/** Wo das Kästchen läge, wenn das umgeklappte Stück bloß herübergeschoben würde */
function verschoben(vor, nach, f, z) {
  const stuecke = vor.wo.filter((p) => Math.sign(seite(f, p)) === nach.falze.at(-1).klappt),
    ziel = stuecke.map((p) => spiegle(f, p)),
    min = (l, k) => Math.min(...l.map((p) => p[k]));
  return [z[0] - min(stuecke, 0) + min(ziel, 0), z[1] - min(stuecke, 1) + min(ziel, 1)];
}

// ------------------------------------------------------------ Neue Blätter
/**
 * vorgabe: { arten, falze, sterne, zurueck, druck: [Zahl je Stufe 0, 1, 2], luft (Ziel = Bestwert + luft), schraeg (mindestens ein schräger Falz),
 *   lueckig (so viele Gruppen treffen auch ein leeres Kästchen) }
 * Erst entsteht eine Lösung, ihre Löcher werden zu Klecksen. Sterne liegen dort, wo spätes Lochen oder andere Falze stören.
 */
export function erzeuge(saat, v) {
  const w = wuerfel(saat);
  for (let versuch = 0; ; versuch++) {
    const lage = eins(w, v);
    if (lage && (versuch > 6000 || brauchbar(lage))) return lage;
  }
}
function eins(w, v) {
  const packs = [START];
  while (packs.length <= v.falze) {
    const l = linien(packs.at(-1), v.arten).filter((f) => {
      const p = falte(packs.at(-1), f);
      return !halb(packs.at(-1), f) && p.wo.filter((q, i) => q !== packs.at(-1).wo[i]).length >= 10;
    });
    if (!l.length) return null;
    packs.push(falte(packs.at(-1), w.wahl(l)));
  }
  const falze = packs.at(-1).falze,
    voll = new Set(),
    leer = new Set(),
    heikel = [];
  if (v.schraeg && !falze.some((f) => f.art === "d" || f.art === "a")) return null;
  let zahl = 0,
    luecken = v.lueckig ?? 0;
  for (const stufe of [2, 1, 0]) {
    let n = v.druck[stufe] ?? 0;
    for (const q of w.mische([...Array(N * N).keys()]).map(kaestchen)) {
      if (n < 1) break;
      const l = lagen(packs[Math.min(stufe, v.falze)], q);
      if (l.length !== 2 ** stufe || l.some((i) => voll.has(i) || leer.has(i))) continue;
      const aus = stufe === 2 && luecken > 0 ? w.wahl(l) : -1;
      if (aus >= 0) luecken--;
      l.forEach((i) => (i === aus ? leer : voll).add(i));
      if (stufe < v.falze) {
        // Lage, die bei spätem Lochen dazukäme
        const spaet = lagen(packs[v.falze], packs[v.falze].wo[l[0]]).filter((i) => !l.includes(i));
        if (spaet.length) heikel.push(w.wahl(spaet));
      }
      n--;
      zahl++;
    }
    if (n) return null;
  }
  const lage = { kleckse: [...voll].sort((a, b) => a - b).map(kaestchen), sterne: [], falze: v.falze, arten: v.arten };
  for (let s = 0; s < v.sterne; s++) {
    const frei = (i) => !voll.has(i) && !leer.has(i) && !lage.sterne.some((t) => nr(t) === i),
      h = heikel
        .splice(0)
        .filter(frei)
        .slice(0, v.sterne - s - 1);
    if (h.length) {
      h.forEach((i) => frei(i) && (lage.sterne.push(kaestchen(i)), s++));
      s--;
      continue;
    }
    let gut = null; // dorthin, wo am wenigsten Faltfolgen übrig bleiben
    for (const i of w.mische([...Array(N * N).keys()].filter(frei)).slice(0, v.falze > 1 ? 6 : 12)) {
      const b = bestwert({ ...lage, sterne: [...lage.sterne, kaestchen(i)] }, zahl + (v.luft ?? 0));
      if (b.drucke <= zahl && (!gut || b.gut < gut.n)) gut = { n: b.gut, i };
    }
    if (!gut) return null;
    lage.sterne.push(kaestchen(gut.i));
  }
  const b = bestwert(lage, zahl);
  if (b.drucke !== zahl) return null;
  return { ...lage, drucke: zahl + (v.luft ?? 0), best: zahl, ...(v.zurueck === undefined ? {} : { zurueck: v.zurueck }) };
}
function brauchbar(lage) {
  if (KINDER.einzeln(lage) || KINDER.mitte(lage) || KINDER.schiebt(lage)) return false;
  if (lage.falze > 1 && einFalzReicht(lage)) return false;
  return KINDER.raet(lage) < 0.12 && KINDER.verzaehlt(lage) < 0.5;
}
