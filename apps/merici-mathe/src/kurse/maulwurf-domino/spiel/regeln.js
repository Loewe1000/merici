// Domino mit Termen, ohne DOM und three.js: Steine geben, anlegen, passen, Ende, Gegner, Löser, Rückblick.
import { wuerfel } from "../../spielwerk/zufall.js";
import { wert } from "./thema.js";

/**
 * Partie: steine [[Term, Term], …], hand { ich: [Nummern], er: [Nummern] }, rest (verdeckter Rest), reihe [{ i, dreh }] von links nach rechts
 * (dreh: zweite Hälfte links), dran, passe (wie oft hintereinander gepasst wurde), verlauf, fertig (null | { sieger, grund }).
 */
export function neuePartie(lage) {
  const n = lage.ich.length,
    m = lage.er.length,
    steine = [lage.start, ...lage.ich, ...lage.er, ...lage.rest].map((s) => (typeof s === "string" ? s.split("|") : [...s]));
  const nr = (von, zahl) => Array.from({ length: zahl }, (_, i) => von + i);
  return {
    steine,
    hand: { ich: nr(1, n), er: nr(1 + n, m) },
    rest: nr(1 + n + m, lage.rest.length),
    reihe: [{ i: 0, dreh: false }],
    dran: "ich",
    passe: 0,
    verlauf: [],
    fertig: null,
  };
}
export const kopie = (p) => ({ ...p, hand: { ich: [...p.hand.ich], er: [...p.hand.er] }, rest: [...p.rest], reihe: p.reihe.map((x) => ({ ...x })),
  verlauf: [...p.verlauf] });

/** Term am offenen Ende: seite "links" oder "rechts" */
export function ende(p, seite) {
  const e = seite === "links" ? p.reihe[0] : p.reihe.at(-1);
  return p.steine[e.i][(seite === "links") === e.dreh ? 1 : 0];
}
export const SEITEN = ["links", "rechts"];
const anderer = (wer) => (wer === "ich" ? "er" : "ich");
/** Welche Hälfte passt an diese Seite? 0, 1 oder −1 */
export function haelfte(p, i, seite) {
  const w = wert(ende(p, seite));
  return p.steine[i].findIndex((t) => wert(t) === w);
}
/** Alle Züge, die gehen: [{ i, seite }] */
export function zuege(p, wer = p.dran) {
  const aus = [];
  for (const i of p.hand[wer]) for (const seite of SEITEN) if (haelfte(p, i, seite) >= 0) aus.push({ i, seite });
  return aus;
}

/**
 * Stein i an eine Seite legen. Passt er, liegt er da und der andere ist dran. Passt er nicht, bleibt er in der Hand, ein Stein vom Rest kommt dazu,
 * und man darf weiter überlegen. Ist der Rest leer, ist stattdessen der Zug vorbei. → { ok, haelfte, gezogen (Nummer oder null), vorbei }
 */
export function lege(p, i, seite) {
  const wer = p.dran,
    h = haelfte(p, i, seite),
    bild = { wer, art: "legen", i, seite, an: ende(p, seite), hand: { ich: [...p.hand.ich], er: [...p.hand.er] },
      reihe: p.reihe.map((x) => ({ ...x })), passe: p.passe };
  if (h < 0) {
    const gezogen = p.rest.shift() ?? null;
    if (gezogen !== null) p.hand[wer].push(gezogen);
    p.verlauf.push({ ...bild, art: "fehler", gezogen });
    if (gezogen === null) weiter(p, !zuege(p, wer).length); // hätte ohnehin nichts gepasst, zählt es wie Passen
    return { ok: false, haelfte: -1, gezogen, vorbei: gezogen === null };
  }
  p.verlauf.push(bild);
  p.hand[wer] = p.hand[wer].filter((x) => x !== i);
  if (seite === "links") p.reihe.unshift({ i, dreh: h === 0 });
  else p.reihe.push({ i, dreh: h === 1 });
  p.passe = 0;
  if (!p.hand[wer].length) p.fertig = { sieger: wer, grund: "leer" };
  else weiter(p, false);
  return { ok: true, haelfte: h, gezogen: null, vorbei: true };
}
/**
 * Aussetzen. Passt wirklich nichts, ist der andere dran. War es ein Irrtum, gilt dasselbe wie beim falschen Anlegen: ein Stein vom Rest kommt dazu,
 * und man bleibt dran. Ist der Rest leer, ist der Zug vorbei. → { verpasst: Zug, der gegangen wäre, oder null, gezogen, vorbei }
 */
export function passe(p) {
  const wer = p.dran,
    ging = zuege(p, wer),
    gezogen = ging.length ? (p.rest.shift() ?? null) : null,
    verpasst = ging[0] ?? null;
  p.verlauf.push({ wer, art: "passen", an: [ende(p, "links"), ende(p, "rechts")], verpasst, gezogen,
    hand: { ich: [...p.hand.ich], er: [...p.hand.er] }, reihe: p.reihe.map((x) => ({ ...x })), passe: p.passe });
  if (gezogen !== null) p.hand[wer].push(gezogen);
  else weiter(p, !ging.length);
  return { verpasst, gezogen, vorbei: gezogen === null };
}
/** Die Partie steht erst, wenn wirklich keiner mehr legen kann, nicht wenn sich jemand vertan hat */
function weiter(p, echt) {
  p.passe = echt ? p.passe + 1 : 0;
  p.dran = anderer(p.dran);
  if (p.passe >= 2) p.fertig = { sieger: p.hand.ich.length <= p.hand.er.length ? "ich" : "er", grund: "fest" };
}

// ---------- Löser: beide sehen alles und spielen bestmöglich, der Rest bleibt liegen ----------
/** Gewinnt „ich“ aus dieser Lage? werte: Paare der Wertnummern je Stein */
export function baueLoeser(steine) {
  const nr = new Map(),
    W = steine.map((s) => s.map((t) => nr.get(wert(t)) ?? (nr.set(wert(t), nr.size), nr.size - 1))),
    buch = new Map();
  // Punkte: Sieg des Kindes positiv, je mehr Steine Vorsprung, desto höher
  function wertung(l, r, ich, er, dran, passe) {
    const key = `${Math.min(l, r)},${Math.max(l, r)},${ich},${er},${dran ? 1 : 0}${passe}`,
      da = buch.get(key);
    if (da !== undefined) return da;
    const hand = dran ? ich : er;
    let best = null;
    for (let i = 0; i < W.length; i++) {
      if (!(hand & (1 << i))) continue;
      const rest = hand & ~(1 << i);
      for (const s of l === r ? [0] : [0, 1]) {
        const e = s ? r : l,
          h = W[i].indexOf(e);
        if (h < 0) continue;
        const neu = W[i][1 - h],
          x = !rest ? (dran ? 1 : -1) * (10 + zahl(dran ? er : ich))
            : wertung(s ? l : neu, s ? neu : r, dran ? rest : ich, dran ? er : rest, !dran, 0);
        if (best === null || (dran ? x > best : x < best)) best = x;
      }
    }
    if (best === null) best = passe ? ((d) => (d >= 0 ? 1 + d : d))(zahl(er) - zahl(ich)) : wertung(l, r, ich, er, !dran, 1);
    buch.set(key, best);
    return best;
  }
  const maske = (h) => h.reduce((m, i) => m | (1 << i), 0),
    code = (p, seite) => {
      const e = seite === "links" ? p.reihe[0] : p.reihe.at(-1);
      return W[e.i][(seite === "links") === e.dreh ? 1 : 0];
    };
  return {
    /** Punkte der Lage aus Sicht des Kindes, über 0 heißt gewonnen */
    lage: (p) => (p.fertig ? (p.fertig.sieger === "ich" ? 1 : -1) * 20
      : wertung(code(p, "links"), code(p, "rechts"), maske(p.hand.ich), maske(p.hand.er), p.dran === "ich", p.passe ? 1 : 0)),
  };
}
const zahl = (m) => {
  let n = 0;
  for (; m; m &= m - 1) n++;
  return n;
};
/** Alle Züge, der beste zuerst. Bei gleichem Ausgang zählt, was man sieht: viele eigene Anschlüsse, wenige des anderen */
export function bester(p, loeser = baueLoeser(p.steine)) {
  const g = p.dran === "ich" ? 1 : -1;
  return zuege(p).map((z) => {
    const q = kopie(p);
    lege(q, z.i, z.seite);
    return { ...z, punkte: loeser.lage(q), ich: passend(q, "ich"), er: passend(q, "er") };
  }).sort((a, b) => g * (b.punkte - a.punkte || b.ich - b.er - a.ich + a.er));
}

// ---------- Der Maulwurf ----------
/**
 * art: „zufall“ legt irgendeinen passenden Stein. „eigen“ hält sich selbst Wege offen und sieht die Steine des Kindes nicht,
 * merkt sich aber, wo es gepasst hat. „stoert“ lässt dem Kind möglichst wenige Züge. „plant“ rechnet bis zum Ende.
 * klug: Anteil der Züge nach dieser Art.
 * Er übersieht nie einen Zug und passt nur, wenn wirklich nichts geht.
 */
export function maulwurfZug(p, { art = "zufall", klug = 1 } = {}, saat = 0) {
  const w = wuerfel(saat * 7919 + p.verlauf.length * 104729 + p.reihe.length * 31),
    alle = zuege(p, "er");
  if (!alle.length) return null;
  const gemischt = w.mische(alle);
  if (art === "zufall" || w.zahl() > klug) return gemischt[0];
  const letzter = gemischt.find(() => p.hand.er.length === 1);
  if (letzter) return letzter;
  if (art === "plant") return bester(p).at(0);
  const fehlt = new Set(p.verlauf.filter((v) => v.wer === "ich" && v.art === "passen" && !v.verpasst).flatMap((v) => v.an.map(wert)));
  let best = null;
  for (const z of gemischt) {
    const q = kopie(p);
    lege(q, z.i, z.seite);
    const eigene = new Set(zuege(q, "er").map((x) => x.i)).size,
      seine = new Set(zuege(q, "ich").map((x) => x.i)).size,
      zu = SEITEN.filter((s) => fehlt.has(wert(ende(q, s)))).length,
      gut = art === "stoert" ? eigene - 1.6 * seine : eigene + 1.5 * zu;
    if (!best || gut > best.gut) best = { z, gut };
  }
  return best.z;
}

// ---------- Rückblick und Tipps ----------
const passend = (p, wer) => new Set(zuege(p, wer).map((z) => z.i)).size;
/** Partie, wie sie vor dem Eintrag v stand, der Rest bleibt außen vor */
const davor = (p, v) => ({ steine: p.steine, hand: { ich: [...v.hand.ich], er: [...v.hand.er] }, reihe: v.reihe.map((x) => ({ ...x })), rest: [],
  dran: v.wer, passe: v.passe, verlauf: [], fertig: null });
/** und danach, samt gezogenem Stein */
export function lagen(p, k) {
  const v = p.verlauf[k],
    vor = davor(p, v),
    nach = k + 1 < p.verlauf.length ? davor(p, p.verlauf[k + 1]) : { ...kopie(p), verlauf: [] };
  return { vor, nach };
}
/**
 * Der letzte Schritt des Kindes, vor dem die Partie noch zu gewinnen war und danach nicht mehr. Das kann ein Zug sein (art „legen“),
 * ein Stein, der nicht passte („fehler“), oder ein Irrtum beim Passen („passen“).
 * → { k (Stelle im Verlauf), nr (der wievielte eigene Zug), art, gezogen, vor, war, besser,
 *   er: [passende Steine des Maulwurfs nach war, nach besser],
 *   ich: […], n: Steine des Maulwurfs, spaeter: Nummer des nächsten eigenen Zugs, in dem wirklich nichts ging, oder null } oder null
 */
export function rueckblick(p) {
  const loeser = baueLoeser(p.steine);
  for (let k = p.verlauf.length - 1; k >= 0; k--) {
    const v = p.verlauf[k];
    if (v.wer !== "ich") continue;
    const { vor, nach } = lagen(p, k);
    if (loeser.lage(vor) <= 0 || loeser.lage(nach) > 0) continue;
    const besser = bester(vor, loeser)[0] ?? null; // null: Passen wäre richtig gewesen
    const endet = (x) => x.wer === "ich" && (x.art === "legen" || (x.gezogen ?? null) === null),
      nummer = (bis) => 1 + p.verlauf.slice(0, bis).filter(endet).length,
      nr = nummer(k),
      passte = p.verlauf.findIndex((x, i) => i > k && x.wer === "ich" && x.art === "passen" && !x.verpasst);
    return { k, nr, art: v.art, gezogen: v.gezogen ?? null, vor, war: v.art === "legen" ? { i: v.i, seite: v.seite } : null, besser,
      er: [passend(nach, "er"), besser?.er], ich: [passend(nach, "ich"), besser?.ich], n: vor.hand.er.length,
      spaeter: passte < 0 ? null : nummer(passte) };
  }
  return null;
}
/**
 * Blick auf die Lage für die Tipps: der beste Zug, ob noch etwas zu gewinnen ist, und ein Grund, der wirklich für ihn spricht:
 * „fehlt“ (Wert, bei dem der Maulwurf gepasst hat), „nichts“ (er kann danach nicht legen), „wenig“ (weniger seiner Steine als sonst),
 * „eigene“ (mehr eigene Steine als sonst) oder null. sieht: Die Steine des Maulwurfs liegen offen.
 */
export function rat(p, sieht = true) {
  const alle = bester(p),
    zug = alle[0] ?? null;
  if (!zug) return { zug: null, gut: baueLoeser(p.steine).lage(p) > 0, grund: null };
  const q = kopie(p),
    fehlt = fehltIhm(p),
    andere = alle.slice(1),
    { er, ich } = zug,
    n = p.hand.er.length;
  lege(q, zug.i, zug.seite);
  const neu = q.fertig ? null : ende(q, zug.seite),
    grund = p.hand.ich.length === 1 ? "letzter"
      : neu && fehlt.has(wert(neu)) ? "fehlt"
        : sieht && !er ? "nichts"
          : sieht && er * 2 <= n && andere.every((z) => z.er > er) && andere.length ? "wenig"
            : ich > 1 && andere.every((z) => z.ich < ich) ? "eigene" : null;
  return { zug, gut: zug.punkte > 0, grund, er, ich, n, neu };
}
/** Werte, bei denen der Maulwurf zu Recht gepasst hat. Er zieht nie nach, sie fehlen ihm also bis zum Ende */
export const fehltIhm = (p) => new Set(passteEr(p.verlauf).map(wert));
const passteEr = (verlauf) => verlauf.filter((v) => v.wer === "er" && v.art === "passen").flatMap((v) => v.an);
/** dieselben als Terme für die Tafel, jeder Wert einmal. verlauf: die ganze Partie oder ihr Anfang */
export const tafelTerme = (verlauf) => passteEr(verlauf).filter((t, i, l) => l.findIndex((x) => wert(x) === wert(t)) === i);

// ---------- Geben ----------
/**
 * Lage würfeln. o: { formen: { Wert: [Terme] }, ich, er, rest (Zahlen der Steine), fehlt }. Jeder Wert und jede Schreibweise kommt etwa gleich oft
 * vor, Kind und Maulwurf haben möglichst verschiedene Schreibweisen: Wer nur gleiche Zeichen sucht, findet wenig.
 * fehlt: So viele Werte hat der Maulwurf gar nicht, das Kind dafür doppelt so oft.
 */
export function gib(o, saat) {
  const w = wuerfel(saat),
    werte = Object.keys(o.formen),
    N = 1 + o.ich + o.er + o.rest,
    ohne = w.mische(werte).slice(0, o.fehlt ?? 0),
    seine = werte.filter((v) => !ohne.includes(v)),
    topf = (von, n) => w.mische(Array.from({ length: Math.ceil((2 * n) / von.length) }, () => w.mische(von)).flat().slice(0, 2 * n));
  let paare;
  for (let versuch = 0; ; versuch++) {
    const t = ohne.length
      ? [topf(werte, 1), topf([...seine, ...ohne, ...ohne], o.ich), topf(seine, o.er), topf(werte, o.rest)].flat()
      : topf(werte, N);
    paare = Array.from({ length: N }, (_, i) => [t[2 * i], t[2 * i + 1]]);
    const oft = new Map();
    for (const q of paare) oft.set([...q].sort().join(), (oft.get([...q].sort().join()) ?? 0) + 1);
    const doppel = paare.filter(([a, b]) => a === b).length;
    if ((Math.max(...oft.values()) <= 2 && doppel <= Math.ceil(N / 7) && paare[0][0] !== paare[0][1]) || versuch > 400) break;
  }
  const terme = schreibweisen(paare, (i) => (i === 0 ? "er" : i <= o.ich ? "ich" : i <= o.ich + o.er ? "er" : "ich"), o.formen, w);
  return { start: terme[0], ich: terme.slice(1, 1 + o.ich), er: terme.slice(1 + o.ich, 1 + o.ich + o.er), rest: terme.slice(1 + o.ich + o.er) };
}
/** Zu Paaren von Werten passende Terme: jeder schreibt möglichst abwechslungsreich und anders als der andere */
function schreibweisen(paare, wer, formen, w) {
  const benutzt = { ich: new Map(), er: new Map() };
  return paare.map(([a, b], i) => {
    const lager = benutzt[wer(i)],
      fremd = benutzt[wer(i) === "ich" ? "er" : "ich"],
      nimm = (v, nicht) => {
        const note = (x) => (lager.get(x) ?? 0) + 1.5 * (fremd.get(x) ?? 0) + (x === nicht ? 9 : 0),
          t = w.mische(formen[v]).sort((x, y) => note(x) - note(y))[0];
        lager.set(t, (lager.get(t) ?? 0) + 1);
        return t;
      },
      x = nimm(a);
    return [x, nimm(b, x)];
  });
}
/**
 * Dieselbe Partie mit anderen Zahlen: gleiche Steine passen aneinander, aber Werte und Schreibweisen sind neu. Wer sich nur gemerkt hat,
 * was gleich ist, muss wieder rechnen. saetze: [{ text (statt der Aufgabe des Levels), formen: { Wert: [Terme] } }], reihum, nr ab 1.
 */
export function andereZahlen(lage, saetze, nr) {
  const w = wuerfel(nr * 613 + 17),
    { formen, text } = saetze[(nr - 1) % saetze.length],
    neu = w.mische(Object.keys(formen)),
    alt = new Map(),
    n = lage.ich.length,
    m = lage.er.length,
    paare = [lage.start, ...lage.ich, ...lage.er, ...lage.rest].map((s) => (typeof s === "string" ? s.split("|") : s).map((t) => {
      if (!alt.has(wert(t))) alt.set(wert(t), neu[alt.size]);
      return alt.get(wert(t));
    })),
    terme = schreibweisen(paare, (i) => (i > 0 && i <= n ? "ich" : i > n + m ? "ich" : "er"), formen, w);
  return { start: terme[0], ich: terme.slice(1, 1 + n), er: terme.slice(1 + n, 1 + n + m), rest: terme.slice(1 + n + m), saat: lage.saat, text };
}

/**
 * Neue Lage für das Zufallslevel: sechs Werte, von denen dem Maulwurf zwei fehlen, dafür hat er weniger Steine. level.gruppen: Werte, die
 * nur zusammen vorkommen, zum Beispiel Zahl und Gegenzahl. Mit bestem Spiel zu gewinnen,
 * am Anfang passen mindestens zwei Steine, wer ohne Plan anlegt, gewinnt etwa die Hälfte der Partien,
 * und wer aus dem Passen schließt, deutlich mehr.
 */
export function zufallsLage(level, formen, saat) {
  const w = wuerfel(saat);
  let best = null;
  for (let i = 0; i < 40; i++) {
    const werte = [...new Set(w.mische(level.gruppen ? [...level.gruppen] : Object.keys(formen)).flat())].slice(0, 6),
      lage = gib({ formen: Object.fromEntries(werte.map((v) => [v, formen[v]])), ich: level.steine, er: level.seine, rest: 3, fehlt: level.fehlt },
        w.ganz(1, 1e9)),
      p = neuePartie(lage);
    if (zuege(p).length < 2 || baueLoeser(p.steine).lage(p) <= 0) continue;
    const n = 40,
      s = w.ganz(1, 1e6),
      ohne = anteil(level, lage, s, n, (q, u) => u.wahl(zuege(q)) ?? null),
      eigene = anteil(level, lage, s, n, (q, u) => vorausschau(q, u, 0)),
      schluss = anteil(level, lage, s, n, (q, u) => vorausschau(q, u, 2.5)),
      gut = Math.min(0, ohne - 0.45) + Math.min(0, 0.75 - ohne) + Math.min(0, schluss - eigene - 0.15) + Math.min(0, schluss - 0.75);
    if (!best || gut > best.gut) best = { gut, lage };
    if (gut === 0) break;
  }
  return best.lage;
}
/** Zug mit den meisten eigenen Anschlüssen. fehlt: So viel zählt ein Ende, an dem der Maulwurf schon passen musste */
export function vorausschau(p, w, fehlt) {
  const nicht = fehlt ? fehltIhm(p) : null;
  let best = null;
  for (const z of w.mische(zuege(p))) {
    const q = kopie(p);
    lege(q, z.i, z.seite);
    const gut = q.fertig ? 99 : passend(q, "ich") + (nicht ? fehlt * SEITEN.filter((s) => nicht.has(wert(ende(q, s)))).length : 0);
    if (!best || gut > best.gut) best = { z, gut };
  }
  return best?.z ?? null;
}
/** Anteil der Siege, wenn das Kind immer richtig anlegt, und zwar den Stein, den waehle nennt */
function anteil(level, lage, saat, n, waehle) {
  let siege = 0;
  for (let i = 0; i < n; i++) {
    const w = wuerfel(saat + i),
      p = neuePartie(lage);
    while (!p.fertig) {
      const z = p.dran === "ich" ? waehle(p, w) : maulwurfZug(p, level.maulwurf, level.saat ?? saat + i);
      if (z) lege(p, z.i, z.seite);
      else passe(p);
    }
    if (p.fertig.sieger === "ich") siege++;
  }
  return siege / n;
}
