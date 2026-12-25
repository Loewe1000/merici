// Regeln des Schleusenmeisters, ohne DOM und three.js.
// Kanal: { h: Höhen in dm, breit?: 1 oder 2 je Becken, boot: Nummer des Beckens, n: Öffnungen, ziel: { art: "min" | "max" | "genau", h } }
// Tor t liegt zwischen Becken t und t + 1. Eine Folge ist eine Liste von Toren, höchstens n lang.
import { wuerfel } from "../../spielwerk/zufall.js";

const FEIN = 1e-9;
export const gleich = (a, b) => Math.abs(a - b) < FEIN;
/** Viertel gehen im Kopf */
export const glatt = (x) => gleich(x * 4, Math.round(x * 4));
export const breite = (k, i) => k.breit?.[i] ?? 1;

/** Tor t öffnen: beide Becken stehen danach auf dem Mittelwert, breite zählen doppelt */
export function oeffne(k, h, t) {
  const a = breite(k, t),
    b = breite(k, t + 1),
    m = (a * h[t] + b * h[t + 1]) / (a + b);
  return h.map((x, i) => (i === t || i === t + 1 ? m : x));
}
/** alle Wasserstände der Reihe nach, der erste ist der Anfang */
export const verlauf = (k, folge) => folge.reduce((l, t) => [...l, oeffne(k, l.at(-1), t)], [k.h]);
export const bootshoehe = (k, folge) => verlauf(k, folge).at(-1)[k.boot];
export function erfuellt(ziel, hoehe) {
  if (gleich(hoehe, ziel.h)) return true;
  return ziel.art === "min" ? hoehe > ziel.h : ziel.art === "max" && hoehe < ziel.h;
}
/** wie weit am Ziel vorbei, 0 = geschafft */
export const abstand = (ziel, hoehe) => (erfuellt(ziel, hoehe) ? 0 : Math.abs(hoehe - ziel.h));

/** Alle Folgen bis zur Länge n ohne zweimal dasselbe Tor hintereinander (das änderte nichts) */
export function folgen(tore, n) {
  let stufe = [[]];
  const alle = [];
  for (let i = 0; i < n; i++) {
    stufe = stufe.flatMap((f) =>
      Array.from({ length: tore }, (_, t) => t)
        .filter((t) => t !== f.at(-1))
        .map((t) => [...f, t]),
    );
    alle.push(...stufe);
  }
  return alle;
}
/** jede Folge mit der Höhe des Boots, kürzere zuerst */
export function ausgaenge(k) {
  let stufe = [{ folge: [], h: k.h }];
  const alle = [];
  for (let i = 0; i < k.n; i++) {
    const naechste = [];
    for (const { folge, h } of stufe)
      for (let t = 0; t < h.length - 1; t++) {
        if (t === folge.at(-1)) continue;
        const da = oeffne(k, h, t);
        naechste.push({ folge: [...folge, t], h: da });
        alle.push({ folge: naechste.at(-1).folge, hoehe: da[k.boot] });
      }
    stufe = naechste;
  }
  return alle;
}
/** kürzeste Folge zum Ziel oder null. alle: schon berechnete Ausgänge */
export const loese = (k, alle = ausgaenge(k)) => alle.find((a) => erfuellt(k.ziel, a.hoehe))?.folge ?? null;
/** höchste (min) oder tiefste (max) Lage, die das Boot erreichen kann */
export function bestwert(k) {
  const alle = ausgaenge(k).map((a) => a.hoehe);
  return k.ziel.art === "max" ? Math.min(...alle) : Math.max(...alle);
}
/** Anteil der Folgen mit voller Länge, die zum Ziel führen */
export function trefferquote(k, alle = ausgaenge(k)) {
  const voll = alle.filter((a) => a.folge.length === k.n);
  return voll.filter((a) => erfuellt(k.ziel, a.hoehe)).length / voll.length;
}

// ---------- Fahrt: mehrere Schleusen, ein gemeinsamer Vorrat an Läufen ----------
/**
 * lage: { schleusen: [Kanal], laeufe, endlos?, ziel? }. Endlos: ziel Schleusen reichen, danach geht es weiter,
 * und wer eine Schleuse beim ersten Lauf schafft, bekommt den Lauf zurück.
 */
export const neueFahrt = (lage) => ({ nr: 0, laeufe: lage.laeufe, verbraucht: 0, hier: 0 });
/** Ein Lauf: { hoehen (alle Stände), hoehe (am Boot), passt, dazu (Lauf zurück), fahrt (danach), aus: null | "geschafft" | "verloren" | "leer" } */
export function laufe(lage, fahrt, folge) {
  const k = lage.schleusen[fahrt.nr],
    hoehen = verlauf(k, folge),
    hoehe = hoehen.at(-1)[k.boot],
    passt = erfuellt(k.ziel, hoehe),
    dazu = !!lage.endlos && passt && !fahrt.hier,
    danach = {
      nr: fahrt.nr + (passt ? 1 : 0),
      laeufe: fahrt.laeufe - (dazu ? 0 : 1),
      verbraucht: fahrt.verbraucht + 1,
      hier: passt ? 0 : fahrt.hier + 1,
    },
    ziel = lage.endlos ? lage.ziel : lage.schleusen.length;
  let aus = null;
  if (passt && danach.nr === ziel) aus = "geschafft";
  else if (danach.laeufe <= 0) aus = danach.nr >= ziel ? "leer" : "verloren"; // leer: Ziel längst geschafft, nur der Vorrat ist alle
  return { hoehen, hoehe, passt, dazu, fahrt: danach, aus };
}

// ---------- Erzeuger ----------
const name = (f) => f.join("");
/** rundeste Zahl von b (eingeschlossen) in Richtung a (ausgeschlossen): erst ganze, dann halbe, dann Viertel */
function zwischen(a, b) {
  const v = b > a ? 1 : -1;
  for (const s of [1, 2, 4]) {
    const z = (v * Math.floor(v * b * s + 1e-5)) / s;
    if (v * (z - a) > 1e-5) return z;
  }
  return b;
}
/**
 * Sucht einen Kanal zum Aufbau { becken, boot, n, art, breit?, weit? }, dessen kürzeste Lösung genau die Folge `wunsch` ist
 * (mit weit: eine gleich lange). Alle Höhen auf dem Weg dorthin sind glatt, höchstens `quote` aller vollen Folgen führen zum Ziel.
 */
export function kanal(w, a, wunsch, { quote = 0.17, bis = 18, versuche = 400 } = {}) {
  for (let i = 0; i < versuche; i++) {
    const h = Array.from({ length: a.becken }, () => 2 * w.ganz(1, bis / 2));
    if (new Set(h).size < a.becken - 1) continue;
    const k = { h, boot: a.boot, n: a.n, ziel: { art: a.art, h: 0 } };
    if (a.breit) k.breit = a.breit;
    const hoehe = bootshoehe(k, wunsch);
    if (Math.abs(hoehe - h[a.boot]) < 1 || !verlauf(k, wunsch).flat().every(glatt)) continue;
    const wege = ausgaenge(k),
      alle = wege.map((x) => x.hoehe),
      andere = alle.filter((x) => !gleich(x, hoehe));
    if (a.art === "genau") {
      if (!gleich(hoehe * 2, Math.round(hoehe * 2)) || Math.min(...andere.map((x) => Math.abs(x - hoehe))) < 0.2) continue;
      if (Math.min(...alle) > hoehe - FEIN || Math.max(...alle) < hoehe + FEIN) continue;
      k.ziel.h = hoehe;
    } else {
      // a.weit: auch bessere Höhen als die der Wunschfolge sind möglich, sonst ist sie die beste
      const v = a.art === "min" ? 1 : -1,
        stufen = [...new Set(alle.map((x) => Math.round(v * x * 1e6) / 1e6))].sort((x, y) => y - x),
        rang = stufen.findIndex((x) => Math.abs(x - v * hoehe) < 1e-5),
        letzte = stufen[rang],
        grenze = stufen[rang + 1];
      if ((rang && !a.weit) || grenze === undefined || letzte < grenze + 0.2) continue;
      k.ziel.h = zwischen(v * grenze, v * letzte);
    }
    if (!gleich(k.ziel.h * 2, Math.round(k.ziel.h * 2))) continue; // Ziele nur auf ganze und halbe dm
    if (erfuellt(k.ziel, h[a.boot])) continue; // sonst läge das Boot schon richtig
    const kurz = loese(k, wege);
    if (a.weit ? kurz.length !== wunsch.length : name(kurz) !== name(wunsch)) continue;
    if (trefferquote(k, wege) > Math.max(quote, a.becken > 3 ? 0 : 0.5 ** (a.n - 1))) continue;
    return k;
  }
  return null;
}
/** Folgen, die bei diesem Aufbau überhaupt einmal die beste sein können: volle Länge oder eine weniger, das letzte Tor liegt am Boot */
export const muster = (a) =>
  folgen(a.becken - 1, a.n).filter((f) => {
    if (f.length < Math.max(2, a.n - 1)) return false;
    let da = new Set([a.boot]); // rückwärts: nur Tore, die das Boot noch erreichen
    for (const t of [...f].reverse()) {
      if (!da.has(t) && !da.has(t + 1)) return false;
      da = new Set([...da, t, t + 1]);
    }
    return !f.some((t, i) => i && Math.abs(t - f[i - 1]) > 1 && t < f[i - 1]); // unabhängige Tore nur in einer Reihenfolge
  });
/** Kanal mit gleichmäßig gezogener Lösungsfolge */
export function zufallskanal(w, a, o) {
  for (const wunsch of w.mische(muster(a))) {
    const k = kanal(w, a, wunsch, o);
    if (k) return k;
  }
  return zufallskanal(w, a, o);
}
/** Dieselbe Schleuse mit neuen Höhen: gleicher Aufbau, gleich lange Lösung, zu raten höchstens in jedem sechsten Fall */
export function variante(k, saat) {
  const w = wuerfel(saat),
    laenge = loese(k).length,
    wert = k.h.length > 4 ? trefferquote(k) : 0,
    a = { becken: k.h.length, boot: k.boot, n: k.n, art: k.ziel.art, breit: k.breit, weit: k.n > 3 },
    wege = muster(a).filter((f) => f.length === laenge);
  for (;;)
    for (const wunsch of w.mische(wege)) {
      const neu = kanal(w, a, wunsch, { bis: 16, versuche: 60 });
      if (neu && name(neu.h) !== name(k.h) && trefferquote(neu) >= 0.35 * wert) return neu;
    }
}
/**
 * Fahrt durch ein festes Level: beim ersten Anlauf (0) von Hand gewählte Höhen, danach neue,
 * bei denen weder das übliche Muster noch Durchprobieren der Reihe nach reicht
 */
export function levelfahrt(l, anlauf = 0) {
  if (!anlauf) return l;
  for (let i = 0; ; i++) {
    const lage = { laeufe: l.laeufe, schleusen: l.schleusen.map((k, j) => variante(k, anlauf * 1009 + i * 131 + j * 17)) };
    if (i > 25 || !(erfolg(lage, "muster", 1) || erfolg(lage, "reihe", 1))) return lage;
  }
}
/** Aufbau der Schleuse nr (ab 0) im Zufallslevel: erst vier gleiche Becken, dann auch breite, später fünf */
export function aufbau(w, nr) {
  const art = w.wahl(["min", "max", "genau"]);
  if (nr >= 4 && nr % 3 === 1) return { becken: 5, boot: w.ganz(1, 3), n: 4, art: art === "genau" ? "min" : art, weit: true };
  const boot = w.ganz(1, 2);
  if (nr >= 2 && nr % 3 === 2)
    return {
      becken: 4,
      boot,
      n: 3,
      art,
      breit: w.wahl([
        [1, 2, 1, 1],
        [1, 1, 2, 1],
      ]),
    };
  return { becken: 4, boot: nr ? boot : w.wahl([1, 2, 3]), n: 3, art };
}
/** Fahrt ohne Ende: schleusen wächst mit naechste(lage). Hintereinander nie dieselbe Lösungsfolge */
export function zufallsfahrt(saat, laeufe, ziel) {
  const lage = { schleusen: [], laeufe, ziel, endlos: true, w: wuerfel(saat) };
  for (let i = 0; i < ziel; i++) naechste(lage);
  return lage;
}
export function naechste(lage) {
  const letzte = lage.schleusen.at(-1);
  let k;
  do k = zufallskanal(lage.w, aufbau(lage.w, lage.schleusen.length), { bis: 16, quote: 0.17 });
  while (letzte && name(loese(k)) === name(loese(letzte)));
  lage.schleusen.push(k);
  return lage;
}

// ---------- Gedachte Kinder: (kanal, schon probierte Folgen, würfel) → Folge ----------
const neu = (liste, schon) => liste.filter((f) => !schon.some((s) => name(s) === name(f)));
const voll = (k) => folgen(k.h.length - 1, k.n).filter((f) => f.length === k.n);
export const KINDER = {
  /** tippt irgendwelche Tore an */
  raet: (k, schon, w) => w.wahl(neu(voll(k), schon)),
  /** probiert stur der Reihe nach: ABA, ABC, ACA … */
  reihe: (k, schon) => neu(voll(k), schon)[0],
  /** von einem Ende zum Boot, dann von beiden, dann hin und her: Muster ohne auf die Höhen zu sehen */
  muster(k, schon) {
    const l = Array.from({ length: k.boot }, (_, t) => t),
      r = Array.from({ length: k.h.length - 1 - k.boot }, (_, i) => k.h.length - 2 - i),
      z = (f) => Array.from({ length: k.n }, (_, i) => f[f.length - 1 - ((k.n - 1 - i) % f.length)]).filter((t) => t !== undefined);
    const ideen = [[...l, ...r], [...r, ...l], l, r, l.slice(-2), r.slice(-2)]
      .filter((f) => f.length)
      .map((f) => (f.length > k.n ? f.slice(-k.n) : f.length > 1 ? z(f) : f));
    return neu(ideen, schon)[0] ?? neu(voll(k), schon)[0];
  },
  /** holt das Wasser aus dem höchsten (tiefsten) Becken ohne Umweg zum Boot, danach vom nächsten */
  groesstes(k, schon) {
    const v = k.ziel.art === "max" || (k.ziel.art === "genau" && k.ziel.h < k.h[k.boot]) ? -1 : 1,
      ideen = k.h
        .map((h, i) => ({ h, i }))
        .filter((x) => x.i !== k.boot)
        .sort((a, b) => v * (b.h - a.h))
        .map(({ i }) =>
          (i < k.boot ? Array.from({ length: k.boot - i }, (_, j) => i + j) : Array.from({ length: i - k.boot }, (_, j) => i - 1 - j)).slice(-k.n),
        );
    return neu([...ideen, ...ideen.flatMap((a) => ideen.map((b) => [...b, ...a].slice(-k.n)))], schon)[0] ?? neu(voll(k), schon)[0];
  },
  /** glaubt, das Boot landet auf dem Mittelwert aller verbundenen Becken, die Reihenfolge sei egal */
  mittelVonAllen(k, schon) {
    const liste = [];
    for (let a = 0; a <= k.boot; a++)
      for (let b = k.boot; b < k.h.length; b++) {
        if (a === b || b - a > k.n) continue;
        const teil = k.h.slice(a, b + 1);
        liste.push({ f: Array.from({ length: b - a }, (_, i) => a + i), m: teil.reduce((x, y) => x + y, 0) / teil.length });
      }
    liste.sort((x, y) => (k.ziel.art === "min" ? y.m - x.m : k.ziel.art === "max" ? x.m - y.m : Math.abs(x.m - k.ziel.h) - Math.abs(y.m - k.ziel.h)));
    return (
      neu(
        liste.map((x) => x.f),
        schon,
      )[0] ?? neu(voll(k), schon)[0]
    );
  },
  /** rechnet jeden Schritt richtig, nimmt aber immer das Tor, das dem Boot sofort am meisten bringt */
  gierig(k, schon, w) {
    const f = schon.length ? [w.ganz(0, k.h.length - 2)] : [];
    let h = f.reduce((x, t) => oeffne(k, x, t), k.h);
    while (f.length < k.n && !(f.length && erfuellt(k.ziel, h[k.boot]))) {
      const wert = (t) =>
        k.ziel.art === "min"
          ? oeffne(k, h, t)[k.boot]
          : k.ziel.art === "max"
            ? -oeffne(k, h, t)[k.boot]
            : -Math.abs(oeffne(k, h, t)[k.boot] - k.ziel.h);
      const t = Array.from({ length: k.h.length - 1 }, (_, i) => i)
        .filter((x) => x !== f.at(-1))
        .sort((a, b) => wert(b) - wert(a))[0];
      f.push(t);
      h = oeffne(k, h, t);
    }
    return f;
  },
  /** rechnet vor jedem Lauf drei vernünftige Folgen richtig durch und nimmt die beste, ohne zu planen */
  rechnet(k, schon, w) {
    const wahl = w.mische(neu(muster({ becken: k.h.length, boot: k.boot, n: k.n }), schon)).slice(0, 3);
    const v = (f) => (k.ziel.art === "min" ? -bootshoehe(k, f) : k.ziel.art === "max" ? bootshoehe(k, f) : abstand(k.ziel, bootshoehe(k, f)));
    return wahl.sort((a, b) => v(a) - v(b))[0] ?? w.wahl(voll(k));
  },
  plant: (k) => loese(k),
};
/** Mittlere Zahl der Läufe bis zum ersten Sieg, mit allen Neustarts. fahrten: vorbereitete Fahrten je Anlauf */
export function laeufeBisSieg(fahrten, kind, spiele = 100, saat = 1) {
  const w = wuerfel(saat);
  let alle = 0;
  for (let i = 0; i < spiele; i++)
    for (let anlauf = 0, aus = null; aus !== "geschafft" && anlauf < 400; anlauf++) {
      const lage = fahrten[anlauf % fahrten.length];
      let f = neueFahrt(lage),
        schon = [];
      for (aus = null; !aus;) {
        const folge = KINDER[kind](lage.schleusen[f.nr], schon, w),
          z = laufe(lage, f, folge);
        schon = z.passt ? [] : [...schon, folge];
        ({ fahrt: f, aus } = z);
        alle++;
      }
    }
  return alle / spiele;
}
/** Anteil der Fahrten, die ein gedachtes Kind schafft */
export function erfolg(lage, kind, spiele = 200, saat = 1) {
  const w = wuerfel(saat);
  let gut = 0;
  for (let i = 0; i < spiele; i++) {
    let f = neueFahrt(lage),
      schon = [];
    for (;;) {
      const folge = KINDER[kind](lage.schleusen[f.nr], schon, w),
        z = laufe(lage, f, folge);
      schon = z.passt ? [] : [...schon, folge];
      f = z.fahrt;
      if (z.aus) {
        gut += z.aus === "geschafft";
        break;
      }
    }
  }
  return gut / spiele;
}
