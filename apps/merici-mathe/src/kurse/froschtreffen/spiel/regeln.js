// Regeln ohne Bild: Terme, Läufe, Gleichungen, Ursachen, Erzeuger. Ein Känguru steht nach x Sprüngen auf Feld m · x + b.
import { wuerfel } from "../../spielwerk/zufall.js";

/**
 * Lage: { ende (letztes Feld), partner: [{ art, m, b, von, bis }] (von/bis: nur dort zählt das Treffen), emu: { m, b } oder nichts,
 *   beeren: [Felder], ziel (so viele Beeren mindestens), weiten: [kleinste, größte], starts: [kleinster, größter] }
 * Einstellung: { m, b } für Rot.
 */
export const LAEUFE = 3;
export const feld = (t, x) => t.m * x + t.b;
export const starts = (l) => Array.from({ length: l.starts[1] - l.starts[0] + 1 }, (_, i) => l.starts[0] + i).filter((b) => !besetzt(l, b));
export const weiten = (l) => Array.from({ length: l.weiten[1] - l.weiten[0] + 1 }, (_, i) => l.weiten[0] + i);
/** Wer steht am Anfang schon auf diesem Feld? */
export const besetzt = (l, b) => alle(l).find((p) => p.b === b) ?? null;
export const alle = (l) => [...l.partner, ...(l.emu ? [{ art: "emu", ...l.emu }] : [])];
const aufWeg = (l, f) => f >= 0 && f <= l.ende;

/** Wann sind zwei Terme gleich? { x, feld } oder { nie: true } oder { immer: true } */
export function gleich(a, p) {
  if (a.m === p.m) return a.b === p.b ? { immer: true } : { nie: true };
  const x = (p.b - a.b) / (a.m - p.m);
  return { x, feld: feld(a, x) };
}
/**
 * Was wird aus dem Treffen mit p? art:
 * treffen | luft (x keine ganze Zahl) | nie (gleiche Weite) | auseinander (x negativ) | dahinter (Feld hinter dem Weg) | anderswo (nicht
 * zwischen von und bis)
 */
export function treffen(l, a, p) {
  const g = gleich(a, p);
  if (g.nie || g.immer) return { art: "nie", abstand: Math.abs(p.b - a.b) };
  if (g.x <= 0) return { art: "auseinander", ...g };
  if (!aufWeg(l, g.feld)) return { art: "dahinter", ...g };
  if (!Number.isInteger(g.x)) return { art: "luft", ...g, davor: Math.floor(g.x) };
  if (p.von !== undefined && (g.feld < p.von || g.feld > p.bis)) return { art: "anderswo", ...g };
  return { art: "treffen", ...g };
}
/** So viele Sprünge bleibt das Känguru auf dem Weg */
export const spruenge = (l, t) => (t.m > 0 ? Math.floor((l.ende - t.b) / t.m) : Math.floor(t.b / -t.m));

/** Ganzer Lauf: { n (Sprünge von Rot), treffen: [je Partner], emu: Treffen mit dem Emu oder null, beeren: [{ x, feld }], sieg } */
export function laufe(l, a) {
  const emu = l.emu ? treffen(l, a, l.emu) : null,
    gepickt = emu?.art === "treffen",
    n = gepickt ? emu.x : spruenge(l, a),
    tr = l.partner.map((p) => treffen(l, a, p)),
    beeren = [];
  for (let x = 0; x <= n; x++) if (l.beeren.includes(feld(a, x)) && !(gepickt && x === n)) beeren.push({ x, feld: feld(a, x) });
  const geschafft = tr.map((t) => t.art === "treffen" && (!gepickt || t.x < n));
  return { n, treffen: tr, geschafft, emu: gepickt ? emu : null, beeren, sieg: !gepickt && geschafft.every(Boolean) && beeren.length >= l.ziel };
}

export const einstellungen = (l) => weiten(l).flatMap((m) => starts(l).map((b) => ({ m, b })));
/** Alle Einstellungen, die gewinnen, die mit den meisten Beeren zuerst */
export const loesungen = (l) =>
  einstellungen(l).map((a) => ({ ...a, beeren: laufe(l, a).beeren.length, sieg: laufe(l, a).sieg })).filter((a) => a.sieg)
    .sort((a, b) => b.beeren - a.beeren);

// ---------- Gleichung Zeile für Zeile ----------
/**
 * Umformung von a = p, x landet auf der Seite mit der größeren Weite.
 * Zeilen: { links: { m, b }, rechts: { m, b }, tu: { art: "x" | "zahl" | "teile", wert } oder nichts }. Dazu falsch: true, wenn am Ende 4 = 2 steht
 */
export function umformung(a, p) {
  const z = [{ links: { m: a.m, b: a.b }, rechts: { m: p.m, b: p.b } }];
  const tu = (art, wert) => {
    const l = z.at(-1),
      um = ({ m, b }) => (art === "x" ? { m: m - wert, b } : art === "zahl" ? { m, b: b - wert } : { m: m / wert, b: b / wert });
    l.tu = { art, wert };
    z.push({ links: um(l.links), rechts: um(l.rechts) });
  };
  tu("x", Math.min(a.m, p.m));
  if (a.m === p.m) return { zeilen: z, falsch: true };
  const seite = a.m > p.m ? "links" : "rechts";
  if (z.at(-1)[seite].b) tu("zahl", z.at(-1)[seite].b);
  if (z.at(-1)[seite].m !== 1) tu("teile", z.at(-1)[seite].m);
  return { zeilen: z };
}

// ---------- Lagen beurteilen ----------
/** Alle Lagen eines festen Levels, für jeden Tag eine */
export const lagen = (level) => level.tage.map((t) => ({ ...level, ...t }));
/** In diesen Reihenfolgen dreht man ohne nachzudenken durch: ein Rad ganz durch, dann das andere um eins weiter, auf- oder abwärts */
export function reihen(l) {
  const b = starts(l),
    m = weiten(l),
    um = (x) => [...x].reverse();
  return [b, um(b)].flatMap((B) => [m, um(m)].flatMap((M) => [
    B.flatMap((y) => M.map((x) => ({ m: x, b: y }))),
    M.flatMap((x) => B.map((y) => ({ m: x, b: y }))),
  ]));
}
/** Im wievielten Lauf gewinnt stures Durchdrehen bei der günstigsten Reihenfolge? */
export const frueh = (l, s = loesungen(l)) =>
  Math.min(...reihen(l).map((r) => r.findIndex((a) => s.some((c) => c.m === a.m && c.b === a.b)) + 1 || Infinity));
/** Diese Einstellungen treffen den Partner p, was sonst passiert, ist egal */
export const passend = (l, p) => einstellungen(l).filter((a) => treffen(l, a, p).art === "treffen");
/** Wer immer nur für einen Partner richtig rechnet: Aussicht, in drei Läufen zu gewinnen (genau gerechnet, Mittel über die Partner) */
export function einerReicht(l, s = loesungen(l)) {
  const drei = (n) => (n < 3 ? 0 : n * (n - 1) * (n - 2));
  return l.partner.reduce((q, p) => {
    const n = passend(l, p).length;
    return q + (n <= 3 ? +!!s.length : 1 - drei(n - s.length) / drei(n));
  }, 0) / l.partner.length;
}

// ---------- Erzeuger ----------
const FARBEN = ["blau", "gruen", "lila"];
/** Die Arten der Zufallslagen, der Reihe nach. gut: so viele Einstellungen gewinnen, einer: so oft reicht Rechnen für einen Partner */
export const ARTEN = [
  { name: "paar", partner: 2, ort: 1, ende: 30, starts: [0, 12], beeren: 5, ziel: 2, gut: [3, 5], einer: 0.6 },
  { name: "emu", partner: 2, emu: true, ende: 36, starts: [0, 14], beeren: 6, ziel: 3, gut: [3, 5], einer: 0.5 },
  { name: "rechts", partner: 2, rueck: true, ende: 30, starts: [0, 12], beeren: 5, ziel: 2, gut: [3, 5], einer: 0.5 },
  { name: "drei", partner: 3, ende: 36, starts: [0, 14], beeren: 6, ziel: 2, gut: [3, 5], einer: 0.45 },
  { name: "emurechts", partner: 2, rueck: true, emu: true, ende: 36, starts: [0, 14], beeren: 6, ziel: 3, gut: [3, 5], einer: 0.5 },
];
/** So viele Läufe muss stures Durchdrehen mindestens kosten */
export const STUR = 7;
export function erzeuge(saat, art = ARTEN[0]) {
  const z = wuerfel(saat),
    { ende } = art;
  for (;;) {
    const partner = Array.from({ length: art.partner }, (_, i) =>
        art.rueck && i === art.partner - 1
          ? { art: FARBEN[i], m: -z.ganz(1, 3), b: z.ganz(ende - 6, ende) }
          : { art: FARBEN[i], m: z.ganz(1, 5), b: z.ganz(1, 14) },
      ),
      l = { ende, partner, beeren: [], ziel: 0, weiten: [1, 6], starts: art.starts };
    if (art.emu) l.emu = { m: z.ganz(1, 4), b: z.ganz(0, 14) };
    if (art.ort !== undefined) {
      const von = z.ganz(16, ende - 6);
      Object.assign(partner[art.ort], { von, bis: von + 4 });
    }
    const da = alle(l);
    if (new Set(da.map((p) => p.b)).size < da.length || new Set(da.map((p) => p.m)).size < da.length) continue;
    if (partner.some((p) => spruenge(l, p) < 5)) continue;
    const trifft = (a, p) => treffen(l, a, p).art === "treffen",
      ohneEmu = einstellungen(l).filter((a) => partner.every((p) => trifft(a, p))),
      gut = l.emu ? ohneEmu.filter((a) => !trifft(a, l.emu)) : ohneEmu;
    // der Emu muss mindestens einer sonst guten Einstellung im Weg stehen
    if (gut.length < art.gut[0] || (l.emu && gut.length === ohneEmu.length)) continue;
    const beeren = (a) => l.beeren.filter((f) => f >= a.b && (f - a.b) % a.m === 0).length;
    for (let v = 0; v < 40; v++) {
      l.beeren = z.mische(Array.from({ length: ende - 3 }, (_, i) => i + 3)).slice(0, art.beeren).sort((a, b) => a - b);
      l.ziel = art.ziel;
      const s = gut.filter((a) => beeren(a) >= l.ziel);
      if (s.length < art.gut[0] || s.length > art.gut[1] || new Set(s.map((a) => a.m)).size < 2) continue;
      if (s.some((a) => a.b < 2 || feld(a, 1) === feld(partner[0], 1)) || einerReicht(l, s) < art.einer || frueh(l, s) < STUR) continue;
      l.vor = anfang(l, s);
      if (!l.vor) continue;
      return l;
    }
  }
}
/** Womit die Räder am Anfang stehen: Mit nur einem Rad kommt man von hier nicht zum Ziel */
export const anfang = (l, s = loesungen(l)) =>
  einstellungen(l).find((a) => a.m >= 2 && !s.some((c) => c.m === a.m || c.b === a.b) && !laufe({ ...l, ziel: 0 }, a).sieg && !laufe(l, a).emu);

// ---------- Gedachte Kinder (nur für Tests und Messungen) ----------
/** Jedes bekommt Lage, Würfel, die Läufe dieses Tages und eigene Notizen (nr = der wievielte Lauf überhaupt) und gibt { m, b } zurück */
const neu = (liste, bisher) => liste.filter((a) => !bisher.some((c) => c.m === a.m && c.b === a.b));
const waehle = (z, l, liste, bisher) => z.wahl([neu(liste, bisher), neu(einstellungen(l), bisher)].find((x) => x.length) ?? einstellungen(l));
const abstand = (l, a) => {
  const r = laufe(l, a);
  return r.treffen.reduce((s, t, i) => {
    const p = l.partner[i];
    let d = 99;
    for (let x = 1; x <= Math.min(spruenge(l, a), spruenge(l, p)); x++) d = Math.min(d, Math.abs(feld(a, x) - feld(p, x)));
    return s + (t.art === "treffen" ? 0 : d + 1);
  }, 0) + (r.emu ? 5 : 0);
};
export const KINDER = {
  /** dreht irgendwas ein */
  raet: (z, l, b) => waehle(z, l, einstellungen(l), b),
  /** dreht der Reihe nach durch und macht am nächsten Tag weiter, wo es war */
  stur: (z, l, b, n) => {
    n.reihe ??= z.ganz(0, 7);
    const r = reihen(l)[n.reihe];
    return r[n.nr % r.length];
  },
  /** „gleich schnell, dann treffen wir uns“ */
  gleicheWeite: (z, l, b) => waehle(z, l, einstellungen(l).filter((a) => l.partner.some((p) => p.m === a.m)), b),
  /** will den ersten Partner gleich nach dem ersten Sprung treffen */
  einSprung: (z, l, b) => waehle(z, l, einstellungen(l).filter((a) => feld(a, 1) === feld(l.partner[0], 1)), b),
  /** sieht nur die Beeren */
  beeren: (z, l, b) => {
    const n = neu(einstellungen(l), b).map((a) => ({ a, n: laufe({ ...l, emu: null }, a).beeren.length })).sort((x, y) => y.n - x.n
      || z.zahl() - 0.5);
    return n[0]?.a ?? z.wahl(einstellungen(l));
  },
  /** dreht nach jedem Lauf an einem Rad um 1 und behält, was näher dran war */
  tastet: (z, l, b) => {
    if (!b.length) return z.wahl(einstellungen(l));
    const best = b.reduce((x, y) => (abstand(l, y) <= abstand(l, x) ? y : x)),
      nah = einstellungen(l).filter((a) => Math.abs(a.m - best.m) + Math.abs(a.b - best.b) === 1);
    return waehle(z, l, nah, b);
  },
  /** rechnet das Treffen mit einem Partner richtig aus und lässt alles andere auf sich zukommen */
  einer: (z, l, b, n) => {
    if (!b.length) n.partner = z.wahl(l.partner);
    return waehle(z, l, passend(l, n.partner), b);
  },
  /** rechnet für alle Partner und den Emu, schaut nicht auf die Beeren */
  alle: (z, l, b) => waehle(z, l, einstellungen(l).filter((a) => laufe({ ...l, ziel: 0 }, a).sieg), b),
  plant: (z, l, b) => waehle(z, l, loesungen(l), b),
};
/** Anteil gewonnener Partien. liste: die Lagen der Tage, nach der letzten geht es von vorn los */
export function messe(liste, kind, { n = 400, tage = 1 } = {}) {
  let sieg = 0;
  for (let s = 0; s < n; s++) {
    const z = wuerfel(s * 97 + 5),
      notiz = { nr: 0 },
      gewinnt = (l) => {
        const bisher = [];
        for (let i = 0; i < LAEUFE; i++, notiz.nr++) {
          const a = KINDER[kind](z, l, bisher, notiz);
          if (laufe(l, a).sieg) return true;
          bisher.push(a);
        }
        return false;
      };
    if (Array.from({ length: tage }, (_, t) => liste[t % liste.length]).some(gewinnt)) sieg++;
  }
  return sieg / n;
}
