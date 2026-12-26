// Regeln ohne DOM: Vorrat [Quadrate, Streifen, Einer], Rechtecke (a·x + b)·(x + c), Räuberin, Rückblick, Löser, gedachte Kinder.
// a = 0 heißt b · (x + c). spiel: { formen: [a, …], bis (größte Zahl), sieht, geizt, wach, allein }
import { wuerfel } from "../../spielwerk/zufall.js";

export const SORTEN = ["quadrat", "streifen", "einer"];
/** Fliesen im Rechteck: Quadrate, Streifen, Einer */
export const kosten = ({ a, b, c }) => [a, a * c + b, b * c];
export const minus = (v, k) => v.map((n, i) => n - k[i]);
/** Was im Vorrat fehlt, oder null, wenn alles da ist */
export function fehlt(v, z) {
  const f = kosten(z).map((n, i) => Math.max(0, n - v[i]));
  return f.some(Boolean) ? f : null;
}
/** Alle Rechtecke, die der Vorrat hergibt. (x + 2)(x + 5) und (x + 5)(x + 2) zählen einmal */
export function zuege(v, spiel) {
  const aus = [];
  for (const a of spiel.formen)
    for (let b = 1; b <= spiel.bis; b++) for (let c = a === 1 ? b : 1; c <= spiel.bis; c++) if (!fehlt(v, { a, b, c })) aus.push({ a, b, c });
  return aus;
}
/** Kein Rechteck mehr möglich. Das kleinste ist immer 1 · (x + 1), (x + 1)(x + 1) oder (2x + 1)(x + 1) */
export const amEnde = (v, spiel) => !!fehlt(v, { a: spiel.formen[0], b: 1, c: 1 });
/** Sorten, an denen selbst das kleinste Rechteck scheitert */
export const knapp = (v, spiel) => fehlt(v, { a: spiel.formen[0], b: 1, c: 1 })?.flatMap((n, i) => (n ? [i] : [])) ?? [];

/** Kann, wer dran ist, den Sieg erzwingen? */
const gemerkt = new Map();
export function gewinnbar(v, spiel) {
  const art = spiel.formen.join() + "/" + spiel.bis;
  let m = gemerkt.get(art);
  if (!m) gemerkt.set(art, (m = new Map()));
  const k = v[0] * 1e4 + v[1] * 100 + v[2];
  let g = m.get(k);
  if (g === undefined) m.set(k, (g = zuege(v, spiel).some((z) => !gewinnbar(minus(v, kosten(z)), spiel))));
  return g;
}
const danach = (v, z) => minus(v, kosten(z));
/** Züge, nach denen der andere sofort nichts mehr legen kann */
export const schlusszuege = (v, spiel) => zuege(v, spiel).filter((z) => amEnde(danach(v, z), spiel));
/** Züge, nach denen der andere nicht gleich gewinnt */
export const sichere = (v, spiel) => zuege(v, spiel).filter((z) => !schlusszuege(danach(v, z), spiel).length);

// ---------- Partie ----------
export const neuerSaal = (vorrat, spiel) => ({ v: [...vorrat], spiel, dran: "ich", zuege: [] });
/** Zug ausführen. Fehlt etwas, bleibt der Vorrat, aber der andere ist dran */
export function lege(p, z) {
  const f = fehlt(p.v, z),
    e = { wer: p.dran, z, k: kosten(z), fehlt: f, vor: [...p.v] };
  if (!f) p.v = minus(p.v, e.k);
  e.nach = [...p.v];
  p.zuege.push(e);
  if (!p.spiel.allein) p.dran = p.dran === "ich" ? "sie" : "ich";
  return e;
}
/** null, "ich" oder "sie". Allein: „ich“, wenn alles weg ist, „sie“ heißt nicht geschafft */
export function sieger(p) {
  if (p.spiel.allein) {
    if (p.v.every((n) => !n)) return "ich";
    return p.zuege.length >= p.spiel.allein || amEnde(p.v, p.spiel) ? "sie" : null;
  }
  return amEnde(p.v, p.spiel) ? (p.dran === "ich" ? "sie" : "ich") : null;
}
/**
 * Zug der Räuberin. sieht: so oft bemerkt sie einen Schlusszug. geizt: so oft lässt sie von Streifen und Einern mehr als die größte Zahl liegen,
 * dann reicht 1 · (x + 5) nicht zum Leeren und das Kind braucht ein echtes Produkt
 * wach: so oft nutzt sie einen Fehlgriff mit dem besten Zug aus, sonst wäre absichtliches Danebengreifen ein Trick zum Aussetzen
 */
export function ihrZug(p, w) {
  const { v, spiel } = p,
    alle = zuege(v, spiel),
    aus = p.zuege.at(-1)?.fehlt && w.zahl() < (spiel.wach ?? 0) ? alle.filter((z) => !gewinnbar(danach(v, z), spiel)) : [];
  if (aus.length) {
    const s = schlusszuege(v, spiel);
    return w.wahl(s.length ? s : aus);
  }
  if (w.zahl() < (spiel.sieht ?? 0)) {
    const s = schlusszuege(v, spiel);
    if (s.length) return w.wahl(s);
  }
  const ruhig = alle.filter((z) => !amEnde(danach(v, z), spiel)); // übersehen heißt auch wirklich nicht machen
  if (w.zahl() < (spiel.geizt ?? 0)) {
    const s = ruhig.filter((z) => danach(v, z).every((n, i) => !i || n > spiel.bis));
    if (s.length) return w.wahl(s);
  }
  return w.wahl(ruhig.length ? ruhig : alle);
}
/**
 * Rückblick: der letzte eigene Zug, an dem noch ein besserer da war.
 * { nr, vor, z (der bessere Zug), nach, sofort (gewinnt gleich) } oder null
 */
export function rueckblick(p) {
  for (let nr = p.zuege.length - 1; nr >= 0; nr--) {
    const e = p.zuege[nr];
    if (e.wer !== "ich") continue;
    const s = schlusszuege(e.vor, p.spiel);
    if (s.length) {
      const leer = s.filter((z) => danach(e.vor, z).slice(1).includes(0)), // Streifen oder Einer leer zeigt eine Rechnung, das letzte Quadrat nicht
        z = schoenster(leer.length ? leer : s);
      return { nr, vor: e.vor, z, nach: danach(e.vor, z), sofort: true };
    }
    const g = zuege(e.vor, p.spiel).filter((z) => !gewinnbar(danach(e.vor, z), p.spiel));
    if (g.length) return { nr, vor: e.vor, z: schoenster(g), nach: danach(e.vor, schoenster(g)), sofort: false };
  }
  return null;
}
const schoenster = (l) => l.reduce((x, y) => (y.b + y.c + 3 * y.a < x.b + x.c + 3 * x.a ? y : x));

/** Allein: Folge von höchstens n Rechtecken, die alles wegräumt */
export function raeumeAus(v, spiel, n = spiel.allein) {
  if (v.every((x) => !x)) return [];
  if (!n) return null;
  for (const z of zuege(v, spiel)) {
    const rest = raeumeAus(danach(v, z), spiel, n - 1);
    if (rest) return [z, ...rest];
  }
  return null;
}

// ---------- Zufall ----------
/** Vorrat, bei dem es am Anfang noch keinen Schlusszug gibt, aber einen Weg zum Sieg */
export function zufallsVorrat(spiel, saat) {
  const w = wuerfel(saat),
    [q, s, e] = spiel.von;
  for (let i = 0; ; i++) {
    const v = [w.ganz(...q), w.ganz(...s), w.ganz(...e)];
    if (i > 400) return [9, 28, 29];
    if (!gewinnbar(v, spiel) || schlusszuege(v, spiel).length) continue;
    const klein = { a: spiel.formen[0], b: 1, c: 1 }; // der kleinste Zug soll nicht der richtige sein
    if (!gewinnbar(danach(v, klein), spiel)) continue;
    const gut = zuege(v, spiel).filter((z) => !gewinnbar(danach(v, z), spiel)).length;
    if (gut >= 2) return v;
  }
}

// ---------- gedachte Kinder (für Tests und Messungen) ----------
const irgendein = (spiel, w) => ({ a: w.wahl(spiel.formen), b: w.ganz(1, spiel.bis), c: w.ganz(1, spiel.bis) });
/** multipliziert nur die ersten und die letzten Glieder: 3 · (x + 4) = 3x + 4, (x + 2)(x + 5) = x² + 10 */
const falsch = ({ a, b, c }) => (a ? [a, 0, b * c] : [0, b, c]);
export const KINDER = {
  raet: (v, spiel, w) => irgendein(spiel, w),
  klein: (v, spiel) => ({ a: spiel.formen[0], b: 1, c: 1 }),
  falsch(v, spiel, w) {
    const alle = [];
    for (const a of spiel.formen) for (let b = 1; b <= spiel.bis; b++) for (let c = a === 1 ? b : 1; c <= spiel.bis; c++) alle.push({ a, b, c });
    const geht = alle.filter((z) => falsch(z).every((n, i) => n <= v[i])),
      leer = geht.filter((z) => falsch(z).some((n, i) => (i || spiel.formen[0]) && v[i] && n === v[i]));
    return w.wahl(leer.length ? leer : geht.length ? geht : alle);
  },
  /** rechnet nie ein Produkt aus: beide Zahlen zusammen sollen die Streifen ergeben, eine möglichst klein. Vorn eine Klammer: zählt nur Streifen */
  addiert(v, spiel, w) {
    const s = v[1],
      l = irgendeinMitEins(spiel);
    if (!spiel.formen[0]) return { a: 0, b: s <= spiel.bis ? s : s % (spiel.bis + 1) || 1, c: 1 };
    for (const a of spiel.formen) for (let c = 1; c <= spiel.bis; c++) if (s - a * c >= 1 && s - a * c <= spiel.bis) return { a, b: s - a * c, c };
    return w.wahl(l);
  },
  /** eine Zahl ist immer 1. So räumt es am Ende leer, was klein genug ist */
  einsen(v, spiel, w) {
    const l = irgendeinMitEins(spiel, true).filter((z) => !fehlt(v, z)),
      leer = l.filter((z) => danach(v, z).slice(1).includes(0));
    return w.wahl(leer.length ? leer : l);
  },
  /** zählt nur die Quadrate, lässt möglichst 3 übrig und legt sonst Einsen */
  quadrate: (v, spiel) => ({ a: spiel.formen.length > 1 ? v[0] % 3 || 2 : spiel.formen[0], b: 1, c: 1 }),
  /** erst die größten Zahlen, danach nur addieren */
  dick(v, spiel, w) {
    const z = { a: spiel.formen.at(-1), b: spiel.bis, c: spiel.bis };
    return fehlt(v, z) ? KINDER.addiert(v, spiel, w) : z;
  },
  /** setzt mit Absicht aus, solange die Quadrate für den anderen aufgehen, und legt sonst Einsen */
  setztAus(v, spiel) {
    const z = { a: spiel.formen.at(-1), b: spiel.bis, c: spiel.bis },
      a = spiel.formen[0];
    return a && Math.floor(v[0] / a) % 2 === 0 && fehlt(v, z) ? z : { a, b: 1, c: 1 };
  },
  /** legt immer das Rechteck mit den meisten Fliesen */
  gross: (v, spiel) => zuege(v, spiel).reduce((x, y) => (summe(y) > summe(x) ? y : x)),
  /** multipliziert richtig aus, sieht einen Schlusszug, plant aber nicht */
  rechnet(v, spiel, w) {
    const s = schlusszuege(v, spiel);
    return w.wahl(s.length ? s : zuege(v, spiel));
  },
  /** wie rechnet, verrechnet sich aber bei jedem fünften Zug */
  verrechnet: (v, spiel, w) => (w.zahl() < 0.2 ? { a: spiel.formen.at(-1), b: spiel.bis, c: spiel.bis } : KINDER.rechnet(v, spiel, w)),
  /** denkt zusätzlich an die Antwort der Räuberin */
  plant(v, spiel, w) {
    const s = schlusszuege(v, spiel),
      g = s.length ? s : sichere(v, spiel);
    return w.wahl(g.length ? g : zuege(v, spiel));
  },
};
/** Alle Rechtecke mit zweiter Zahl 1, beide: auch mit erster Zahl 1 */
const irgendeinMitEins = (spiel, beide) =>
  spiel.formen.flatMap((a) => Array.from({ length: spiel.bis }, (_, i) => [{ a, b: i + 1, c: 1 }, ...(beide ? [{ a, b: 1, c: i + 1 }] : [])]).flat());
const summe = (z) => kosten(z).reduce((x, y) => x + y);
/** Ein Saal, gespielt von einem gedachten Kind: { ich: Boolean, n: eigene Züge } */
export function spieleSaal(vorrat, spiel, kind, w) {
  const p = neuerSaal(vorrat, spiel);
  for (let i = 0; i < 80 && !sieger(p); i++) lege(p, p.dran === "ich" ? KINDER[kind](p.v, spiel, w) : ihrZug(p, w));
  return { ich: sieger(p) === "ich", n: p.zuege.filter((e) => e.wer === "ich").length };
}
/** Ganzes Level: zuerst `siege` Säle. Allein zählt ein Versuch */
export function spieleLevel(level, kind, w, start = 0) {
  let ich = 0,
    sie = 0,
    n = 0;
  for (let i = start; ; i++) {
    const s = spieleSaal(level.zufall ? zufallsVorrat(level, w.ganz(1, 1e9)) : level.lagen[i % level.lagen.length], level, kind, w);
    n += s.n;
    if (s.ich) ich++;
    else sie++;
    if (level.allein || ich >= level.siege || sie >= level.siege) return { ich: s.ich && (level.allein || ich >= level.siege), n, saele: ich + sie };
  }
}
