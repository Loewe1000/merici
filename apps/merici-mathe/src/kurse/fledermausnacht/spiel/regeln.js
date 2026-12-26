// Regeln der Fledermausnacht ohne DOM und three.js. Alle Strecken sind ganze Zahlen in Hundertstel Kilometer (80 = 0,8 km).
import { wuerfel } from "../../spielwerk/zufall.js";
import { ANLAGEN, MITTE } from "./karten.js";
import { lage } from "./lage.js";

export const HOEHLE = 0;
/** Plätze mit Faltern: Schlüssel → Artikel für die Sätze */
export const PLAETZE = {
  laterne: "die Laterne", muehle: "die Mühle", teich: "der Teich", eiche: "die Eiche", zelt: "das Zelt",
  pilze: "die Pilze", kirche: "der Kirchturm", scheuche: "die Vogelscheuche", heu: "der Heuhaufen", beere: "der Beerenstrauch", hoehle: "die Höhle",
};
/** „bei der Mühle“, „von der Mühle“, „beim Teich“, „vom Teich“, „bei den Pilzen“ */
export function wo(platz, wort = "bei") {
  if (platz === "pilze") return `${wort} den Pilzen`;
  const [art, name] = PLAETZE[platz].split(" "),
    mann = art !== "die";
  if (mann) return `${{ bei: "beim", von: "vom", zu: "zum" }[wort]} ${name}`;
  return wort === "zu" ? `zur ${name}` : `${wort} der ${name}`;
}

/**
 * Karte aus einem Level: anlage, plaetze (Platz je Ort ab 1), falter (Anzahl je Ort ab 1, 0 = keiner), beeren { Ort: Kraft },
   laengen (in der Reihenfolge der Wege),
 * meter (Nummern der Wege, deren Schild in m steht), kraft, naechte, ziel
 */
export function baueKarte(l) {
  const a = ANLAGEN[l.anlage],
    spiegel = !!l.spiegel;
  return {
    orte: a.orte.map(([x, z], i) => ({
      x: spiegel ? 2 * MITTE.x - x : x,
      z,
      platz: i === HOEHLE ? "hoehle" : l.beeren?.[i] ? "beere" : l.plaetze[i - 1],
      falter: i === HOEHLE || l.beeren?.[i] ? 0 : l.falter[i - 1],
      beere: l.beeren?.[i] ?? 0,
    })),
    wege: a.wege.map(([von, nach], i) => ({ von, nach, d: l.laengen[i], meter: !!l.meter?.includes(i) })),
    kraft: l.kraft,
    naechte: l.naechte ?? 1,
    ziel: l.ziel,
  };
}
export const wegZwischen = (k, a, b) => k.wege.findIndex((w) => (w.von === a && w.nach === b) || (w.von === b && w.nach === a));
export const nachbarn = (k, ort) => k.wege.flatMap((w, i) => (w.von === ort ? [{ ort: w.nach, weg: i, d: w.d }] : w.nach === ort
  ? [{ ort: w.von, weg: i, d: w.d }] : []));

/** Stand am ersten Abend. falter: was noch an den Orten ist */
export const beginn = (k) => abend(k, { nacht: 0, daheim: 0, falter: k.orte.map((o) => o.falter) });
/** nächste Nacht: volle Kraft, Beeren sind nachgewachsen, heimgebrachte Falter fehlen */
export function abend(k, { nacht, daheim, falter }) {
  return { nacht: nacht + 1, daheim, falter: [...falter], ort: HOEHLE, rest: k.kraft, beutel: 0, beeren: k.orte.map((o) => o.beere), flug: [],
    phase: "unterwegs" };
}
/**
 * Ein Flug zum Nachbarn. phase danach: „unterwegs“,
   „daheim“ (Fang ist sicher, die Nacht ist vorbei) oder „schlaeft“ (Kraft reicht nicht, Fang ist weg).
 * Genau 0 übrig reicht. Beim Einschlafen steht in fehlt, wie viel bis zum Ende des Wegs fehlte.
 */
export function fliege(k, st, ziel) {
  const i = wegZwischen(k, st.ort, ziel);
  if (i < 0 || st.phase !== "unterwegs") return null;
  const d = k.wege[i].d,
    rest = st.rest - d,
    eintrag = { von: st.ort, nach: ziel, weg: i, d, plus: 0, vorher: st.rest };
  if (rest < 0) {
    return { ...st, rest: 0, fehlt: -rest, phase: "schlaeft", verloren: st.beutel, beutel: 0, flug: [...st.flug, eintrag] };
  }
  const n = { ...st, ort: ziel, rest, falter: [...st.falter], beeren: [...st.beeren], flug: [...st.flug, eintrag] };
  if (ziel === HOEHLE) return { ...n, daheim: st.daheim + st.beutel, gebracht: st.beutel, beutel: 0, phase: "daheim" };
  eintrag.plus = n.beeren[ziel];
  eintrag.fang = n.falter[ziel];
  n.rest += n.beeren[ziel];
  n.beeren[ziel] = 0;
  n.beutel += n.falter[ziel];
  n.falter[ziel] = 0;
  return n;
}
/** Nach dem Einschlafen sind die Falter wieder an ihren Plätzen */
export const falterZurueck = (k, vorNacht) => [...vorNacht.falter];

// ---------- Bestwert ----------
/**
 * Beste Restkraft je (Ort, eingesammelte Falterplätze, gepflückte Beeren) ab einem Stand. Mehr Rest ist nie schlechter,
   darum genügt je Zustand der beste.
 * Gibt die Fangmengen zurück, mit denen man heimkommt: Map Maske → { rest, weg (Orte) }
 */
export function heimkehren(k, st) {
  const bit = new Map(),
    n = k.orte.length;
  k.orte.forEach((o, i) => (st.falter[i] || st.beeren[i]) && bit.set(i, 1 << bit.size));
  const best = new Map(),
    von = new Map(),
    heim = new Map(),
    liste = [st.ort];
  best.set(st.ort, st.rest);
  const nb = k.orte.map((_, i) => nachbarn(k, i));
  while (liste.length) {
    const s = liste.shift(),
      ort = s % n,
      maske = (s - ort) / n,
      rest = best.get(s);
    for (const { ort: z, d } of nb[ort]) {
      let r = rest - d;
      if (r < 0) continue;
      if (z === HOEHLE) {
        if (!heim.has(maske) || heim.get(maske).rest < r) heim.set(maske, { rest: r, ab: s });
        continue;
      }
      const b = bit.get(z) ?? 0;
      if (b && !(maske & b)) r += st.beeren[z];
      const t = (maske | b) * n + z;
      if ((best.get(t) ?? -1) >= r) continue;
      best.set(t, r);
      von.set(t, s);
      if (!liste.includes(t)) liste.push(t);
    }
  }
  const wert = (m) => [...bit].reduce((s, [i, b]) => s + (m & b ? st.falter[i] : 0), 0),
    nurFalter = [...bit].reduce((s, [i, b]) => s + (st.falter[i] ? b : 0), 0);
  const weg = (h) => {
    const orte = [HOEHLE];
    for (let s = h.ab, z = 0; s !== undefined && z++ < 99; s = s === st.ort ? undefined : von.get(s)) orte.unshift(s % n);
    return orte.slice(1);
  };
  const plaetze = (m) => [...bit].reduce((s, [i, b]) => s + (m & b && st.falter[i] ? 1 << i : 0), 0); // Falterplätze als Bits der Orte
  return { heim, wert, nurFalter, weg, plaetze };
}
/** Bestmöglicher Fang in `naechte` Nächten ab dem Abend st, mit einer Folge von Runden (Orte je Nacht) */
export function bestes(k, st, naechte = 1) {
  const { heim, wert, nurFalter, weg } = heimkehren(k, st),
    einzeln = new Map();
  for (const [m, h] of heim) {
    const f = m & nurFalter;
    if (!einzeln.has(f) || einzeln.get(f).rest < h.rest) einzeln.set(f, h);
  }
  // Nächte vereinigen: Wer heute etwas holt, ändert die Wege von morgen nicht
  let stand = new Map([[0, []]]);
  for (let i = 0; i < naechte; i++) {
    const neu = new Map();
    for (const [a, runden] of stand) for (const [b, h] of einzeln) if (!neu.has(a | b)) neu.set(a | b, [...runden, h]);
    if (!neu.size) break;
    stand = neu;
  }
  let sieger = { falter: 0, runden: [] };
  for (const [m, runden] of stand) if (wert(m) > sieger.falter) sieger = { falter: wert(m), runden };
  return { falter: sieger.falter, runden: sieger.runden.map(weg) };
}
/** Beste Fortsetzung der laufenden Nacht: { falter (dazu), weg } oder null, wenn kein Heimweg mehr reicht */
export function restDerNacht(k, st) {
  const { heim, wert, weg } = heimkehren(k, st);
  let b = null;
  for (const [m, h] of heim) if (!b || wert(m) > b.falter || (wert(m) === b.falter && h.rest > b.rest)) b = { falter: wert(m), rest: h.rest, h };
  return b && { falter: b.falter, weg: weg(b.h) };
}
/**
 * Was vom Stand st aus, mitten in der Nacht, bis zum letzten Morgen noch geht: { falter (alle, die dann daheim sind), heute (neu dazu in dieser
 * Nacht), weg (Orte bis zur Höhle) } oder null, wenn kein Heimweg mehr reicht. Bei gleichem Ausgang holt sie heute möglichst viel.
 */
export function aussicht(k, st) {
  const faenge = (s) => {
      const { heim, plaetze, weg } = heimkehren(k, s),
        aus = new Map();
      for (const [m, h] of heim) {
        const p = plaetze(m);
        if (!aus.has(p) || aus.get(p).h.rest < h.rest) aus.set(p, { h, weg });
      }
      return aus;
    },
    wert = (p) => st.falter.reduce((s, n, i) => s + ((p >> i) & 1 ? n : 0), 0);
  let spaeter = new Set([0]);
  if (st.nacht < k.naechte) {
    const naechste = [...faenge(abend(k, st)).keys()];
    for (let n = st.nacht; n < k.naechte; n++) spaeter = new Set([...spaeter].flatMap((a) => naechste.map((b) => a | b)));
  }
  let best = null;
  for (const [p, { h, weg }] of faenge(st))
    for (const q of spaeter) {
      const guete = wert(p | q) * 1e6 + wert(p) * 1e4 + h.rest;
      if (!best || guete > best.guete) best = { guete, p, q, h, weg };
    }
  return best && { falter: st.daheim + st.beutel + wert(best.p | best.q), heute: wert(best.p), weg: best.weg(best.h) };
}
/** Kürzester Heimweg von jedem Ort in Hundertstel */
export function heimwege(k) {
  const d = k.orte.map((_, i) => (i === HOEHLE ? 0 : Infinity));
  for (let r = 0; r < d.length; r++)
    for (const w of k.wege) (d[w.von] = Math.min(d[w.von], d[w.nach] + w.d)), (d[w.nach] = Math.min(d[w.nach], d[w.von] + w.d));
  return d;
}
/** Nach dem Einschlafen: der letzte Stand, von dem noch ein Heimweg reichte, und der erste, von dem keiner mehr reichte */
export function wendepunkt(k, vorNacht) {
  return (flug) => {
    let st = vorNacht;
    for (const f of flug) {
      const n = fliege(k, st, f.nach);
      if (n.phase === "schlaeft" || !restDerNacht(k, n)) return { gut: st, schlecht: n };
      st = n;
    }
    return null;
  };
}

// ---------- Gedachte Kinder (für Tests und die Auswahl der Karten) ----------
/** 0,8 + 0,35 = 0,43: Ziffern hinter dem Komma wie ganze Zahlen */
const zerlege = (d) => [Math.floor(d / 100), d % 100 === 0 ? 0 : d % 10 === 0 ? (d % 100) / 10 : d % 100];
function falschPlus(liste) {
  const [g, n] = liste.map(zerlege).reduce((s, t) => [s[0] + t[0], s[1] + t[1]], [0, 0]);
  return g * 100 + (n === 0 ? 0 : n < 10 ? n * 10 : n < 100 ? n : n / 10);
}
/** rest: was das Kind für seine Kraft hält; passt(rest, d, heim): glaubt es, dass es noch reicht? */
export const KINDER = {
  raet: null,
  // achtet nur auf den nächsten Weg und kehrt um, wenn die Hälfte weg ist
  naechster: { passt: (rest, d) => rest >= d },
  halbe: { passt: (rest, d, h, k) => rest - d >= k.kraft * 0.4 },
  komma: { rest: (k, st, sieht) => (sieht ? st.rest : k.kraft + st.flug.reduce((s, f) => s + f.plus, 0) - falschPlus(st.flug.map((f) => f.d))),
    passt: (rest, d, h) => falschPlus([d, h]) <= rest },
  // vergleichen die gezeichneten Wege mit den Augen, statt zu rechnen. streut: [Maßstab der Karte, jeder Weg]
  augenmass: { laenge: (w) => w.gemalt, passt: (rest, d, h) => d + h <= rest, streut: [0.08, 0.1] },
  scharfauge: { laenge: (w) => w.gemalt, passt: (rest, d, h) => d + h <= rest, streut: [0, 0.05] },
  ueberschlag: { laenge: (w) => Math.round(w.d / 50) * 50, passt: (rest, d, h) => d + h <= rest },
  // rundet jede Strecke auf Zehntel
  zehntel: { laenge: (w) => Math.round(w.d / 10) * 10, passt: (rest, d, h) => d + h <= rest },
  rechnet: { passt: (rest, d, h) => d + h <= rest },
};
/** eine Nacht eines gedachten Kindes. Gibt den Stand am Morgen zurück */
export function kindNacht(k, st, art, w, sieht = true) {
  const kind = KINDER[art],
    L = kind?.laenge ?? ((x) => x.d),
    gefuehlt = { ...k, wege: k.wege.map((x) => ({ ...x, d: L(x) })) },
    heim = heimwege(gefuehlt);
  for (let zug = 0; zug < 30 && st.phase === "unterwegs"; zug++) {
    const nb = nachbarn(k, st.ort);
    if (!kind) {
      st = fliege(k, st, w.wahl(nb).ort);
      continue;
    }
    const rest = kind.rest ? kind.rest(k, st, sieht) : sieht ? st.rest : k.kraft + st.flug.reduce((s, f) => s + f.plus - L(k.wege[f.weg]), 0),
      gut = nb.map((x) => ({ ...x, d: gefuehlt.wege[x.weg].d }))
        .filter((x) => x.ort !== HOEHLE && (st.falter[x.ort] || st.beeren[x.ort])
        && kind.passt(rest + 0, x.d, Math.max(0, heim[x.ort] - st.beeren[x.ort]), k));
    // ohne Plan: meist viele Falter auf kurzem Weg, manchmal irgendetwas, das passt
    const reiz = (x) => (st.falter[x.ort] || 0.8) / (x.d + 25);
    let z = gut.length ? (w.zahl() < 0.65 ? gut.reduce((a, b) => (reiz(b) > reiz(a) ? b : a)) : w.wahl(gut)) : null;
    if (!z && art === "naechster") z = nb.reduce((a, b) => (b.d < a.d ? b : a));
    // sonst kürzester Heimweg
    z ??= nb.map((x) => ({ ...x, um: gefuehlt.wege[x.weg].d + heim[x.ort] })).reduce((a, b) => (b.um < a.um ? b : a));
    st = fliege(k, st, z.ort);
  }
  return st;
}
/** Anteil der Partien, in denen das Kind das Ziel erreicht, und mittlerer Anteil am Bestwert */
export function messe(k, art, { partien = 200, saat = 5, sieht = true } = {}) {
  const w = wuerfel(saat),
    best = bestes(k, beginn(k), k.naechte).falter;
  let sieg = 0,
    fang = 0;
  for (let p = 0; p < partien; p++) {
    const gesehen = KINDER[art]?.streut ? mitAugenmass(k, w, ...KINDER[art].streut) : k;
    let st = beginn(k);
    for (let n = 1; ; n++) {
      const vor = st,
        m = kindNacht(gesehen, st, art, w, sieht),
        daheim = m.phase === "daheim";
      const ab = { nacht: n, daheim: daheim ? m.daheim : vor.daheim, falter: daheim ? m.falter : vor.falter };
      if (n >= k.naechte) {
        sieg += ab.daheim >= k.ziel;
        fang += ab.daheim / best;
        break;
      }
      st = abend(k, ab);
    }
  }
  return { sieg: sieg / partien, fang: fang / partien };
}
const ALLE = Object.keys(PLAETZE).filter((p) => p !== "beere" && p !== "hoehle");
/**
 * Längen für einen Grundriss: jede mindestens so groß wie die Luftlinie, manche Wege schlängeln sich und sind dann länger.
 * schritt: 5 = auch Hundertstel, 10 = nur Zehntel. weit: höchstens so vielfach wie die Luftlinie
 */
export function wuerfleLaengen(w, anlage, { schritt = 5, weit = 1.4, einheit = 6.2 + w.zahl() * 1.8 } = {}) {
  const { orte, wege } = ANLAGEN[anlage];
  return wege.map(([a, b]) => {
    const c = Math.hypot(orte[a][0] - orte[b][0], orte[a][1] - orte[b][1]),
      luft = (c / einheit) * (100 / schritt),
      von = Math.ceil(luft - 0.2),
      bis = Math.max(von, Math.floor(luft * (1 + (weit - 1) * Math.min(1, 4 / c)))); // lange Wege schwängen sonst zu weit aus
    return Math.round(von + (bis - von) * w.zahl() ** 1.5) * schritt;
  });
}
/** Alle Wege und Bauwerke haben quer und hochkant Platz */
export const passtInsBild = (k) => lage(k).enge < 0.6 && lage(k, true).enge < 0.6;
/**
 * Neue Karte, immer schaffbar: Das Ziel liegt knapp unter dem Bestwert und verlangt Beeren oder zwei Nächte.
 * Überschlagen, Augenmaß und Raten reichen selten.
 */
export function zufallsLevel(saat) {
  const w = wuerfel(saat);
  let ersatz = null;
  for (let v = 0; v < 400 && (v < 200 || !ersatz); v++) {
    const anlage = w.wahl(["kranz", "stern", "faecher", "wald"]),
      n = ANLAGEN[anlage].orte.length - 1,
      naechte = w.zahl() < 0.4 ? 2 : 1,
      plaetze = w.mische(ALLE).slice(0, n),
      falter = plaetze.map(() => w.wahl([1, 1, 2, 2, 3])),
      beeren = {};
    for (const o of w.mische(plaetze.map((_, i) => i + 1)).slice(0, n > 7 ? 2 : 1)) (beeren[o] = w.ganz(8, 16) * 5), (falter[o - 1] = 0);
    const laengen = wuerfleLaengen(w, anlage),
      meter = w.zahl() < 0.5 ? laengen.map((_, i) => i).filter(() => w.zahl() < 0.4) : [],
      l = { anlage, spiegel: w.zahl() < 0.5, plaetze, falter, beeren, laengen, meter, kraft: w.wahl([250, 280, 300, 320, 350]), naechte, ziel: 1 },
      k = baueKarte(l),
      best = bestes(k, beginn(k), naechte),
      zuege = best.runden.map((x) => x.length);
    if (!zuege.length || Math.min(...zuege) < 3 || Math.max(...zuege) < 4 || Math.max(...zuege) > 8) continue;
    k.ziel = l.ziel = best.falter - 1;
    if (l.ziel < 4 || (naechte > 1 && bestes(k, beginn(k), 1).falter >= l.ziel)) continue;
    const kann = messe(k, "rechnet", { partien: 50 }).sieg;
    if (kann < 0.55 && v < 100) continue;
    let ohne = 0; // so weit kommen Kinder, die nicht genau rechnen
    for (const [art, zaehlt] of [["scharfauge", 0.8], ["ueberschlag", 1], ["komma", 1.75], ["halbe", 1.75]])
      if (ohne < 0.35 || v >= 100) ohne = Math.max(ohne, zaehlt * messe(k, art, { partien: 40, sieht: false }).sieg);
    const wert = kann - ohne,
      gut = kann >= 0.55 && ohne < 0.35;
    // Die Lage im Bild zu prüfen dauert am längsten, darum zuletzt. Erst nach vielen Versuchen zählt auch eine schwächere Karte
    if ((!gut && (v < 100 || (ersatz && wert <= ersatz.wert))) || !passtInsBild(k)) continue;
    if (gut) return l;
    ersatz = { wert, l };
  }
  return ersatz.l;
}
/** So sieht ein Kind mit Augenmaß die Karte: ganze Karte und jeder Weg um etwa so viel falsch geschätzt */
export function mitAugenmass(k, w, karte, weg) {
  const irrt = (x) => 1 + x * (w.zahl() + w.zahl() + w.zahl() + w.zahl() - 2) * 1.73, // x: Streuung
    alles = irrt(karte);
  return { ...k, wege: k.wege.map((x) => ({ ...x, gemalt: x.d * alles * irrt(weg) })) };
}
