// Spiellogik ohne Bild: Zahlen lesen, Sprungfolgen, Auswertung eines Versuchs, Löser, Erzeuger, gedachte Kinder.
import { wuerfel } from "../../spielwerk/zufall.js";

/** Alle Werte sind ganze Zahlen in Hundertzwanzigsteln */
export const GANZ = 120;
/** einstellbare Nenner, jeder teilt 120 */
export const NENNER = [2, 3, 4, 5, 6, 8, 10, 12];
/** So steht jeder Floh am Anfang. Keine Leine mit zwei Flöhen hat diese Weite in einer Lösung */
export const START = { z: 1, n: 2 };
const ggt = (a, b) => (b ? ggt(b, a % b) : a);

/** „3/4“, „1 1/4“, „2“, „0,75“, „150%“, „0,(3)“ (Periode) → Wert */
export function wertVon(form) {
  let w;
  if (form.includes("(")) {
    const [, ganz, vor, per] = form.match(/^(\d+),(\d*)\((\d+)\)$/),
      n = 10 ** vor.length * (10 ** per.length - 1);
    w = (Number(ganz) + (Number(vor + per) - Number(vor || 0)) / n) * GANZ;
  } else if (form.endsWith("%")) w = (parseFloat(form) * GANZ) / 100;
  else if (form.includes("/")) {
    const [, ganz, z, n] = form.match(/^(?:(\d+) )?(\d+)\/(\d+)$/);
    w = (Number(ganz ?? 0) + z / n) * GANZ;
  } else w = parseFloat(form.replace(",", ".")) * GANZ;
  if (Math.abs(w - Math.round(w)) > 1e-6) throw new Error("passt nicht ins Raster: " + form);
  return Math.round(w);
}
export const weite = ({ z, n }) => (z * GANZ) / n;
/** höchster Zähler, den man bei diesem Nenner einstellen kann: Weite bis 2 Ganze */
export const hoechstens = (n) => 2 * n;
/** Wert als gekürzter Bruch, ab 1 als gemischte Zahl: { ganz, z, n } */
export function gemischt(wert) {
  const g = ggt(wert % GANZ, GANZ);
  return { ganz: Math.floor(wert / GANZ), z: (wert % GANZ) / g, n: GANZ / g };
}
/** gemischte Zahl als Text im Format von wertVon */
export function form(wert) {
  const { ganz, z, n } = gemischt(wert);
  return z ? (ganz ? ganz + " " : "") + z + "/" + n : String(ganz);
}
/** alle verschiedenen Weiten, jede mit dem kleinsten Nenner */
export const WEITEN = NENNER.flatMap((n) => Array.from({ length: hoechstens(n) }, (_, i) => ({ z: i + 1, n })))
  .filter(({ z, n }) => ggt(z, n) === 1 || (z % n === 0 && n === 2))
  .sort((a, b) => weite(a) - weite(b));

/** Zahl der Flöhe und woher sie kommen: "links" (von 0) oder "rechts" (vom Ende) */
export const kopf = (lage) => lage.floehe ?? ["links"];

/** Landungen eines Flohs bis zum Ende der Leine, Zähler im eingestellten Nenner: [{ z, n, wert }] */
export function folge(ende, { z, n }, von = "links") {
  const l = [];
  for (let k = 1; k * z <= ende * n; k++) {
    const zaehler = von === "links" ? k * z : ende * n - k * z;
    l.push({ z: zaehler, n, wert: (zaehler * GANZ) / n });
  }
  return l;
}

const lies = new WeakMap();
/** Lage mit Werten: { ende, fliegen: [wert], spinnen: [wert] } */
export function werte(lage) {
  if (!lies.has(lage)) lies.set(lage, { fliegen: lage.fliegen.map(wertVon), spinnen: (lage.spinnen ?? []).map(wertVon) });
  return lies.get(lage);
}

/**
 * Ein Versuch: jeder Floh springt mit seiner Weite bis zum Ende der Leine, erst der erste, dann der zweite.
 * Wer allein schon alle erlaubten Sprünge verbraucht, bevor er ankommt, ist müde und bleibt sitzen.
 * → { floehe: [{ sprung: [{ z, n, wert, fliege (Nummer), spinne (Nummer) }], klebt, muede }], uebrig: [Nummern], spruenge, sieg, grund }
 */
export function versuche(lage, weiten) {
  const { fliegen, spinnen } = werte(lage),
    weg = new Set();
  let spruenge = 0;
  const floehe = kopf(lage).map((von, i) => {
    const sprung = [],
      ganz = folge(lage.ende, weiten[i], von);
    let klebt = false;
    for (const l of ganz.slice(0, lage.spruenge)) {
      const fliege = fliegen.indexOf(l.wert),
        spinne = spinnen.indexOf(l.wert);
      spruenge++;
      sprung.push({ ...l, fliege: fliege >= 0 && !weg.has(fliege) ? fliege : -1, spinne });
      if (fliege >= 0) weg.add(fliege);
      if (spinne >= 0) {
        klebt = true;
        break;
      }
    }
    return { sprung, klebt, muede: !klebt && ganz.length > lage.spruenge };
  });
  const uebrig = fliegen.flatMap((_, i) => (weg.has(i) ? [] : [i])),
    klebt = floehe.some((f) => f.klebt);
  const v = { floehe, uebrig, spruenge, sieg: !uebrig.length && !klebt && spruenge <= lage.spruenge };
  v.grund = v.sieg ? null : grundVon(lage, weiten, v);
  return v;
}
/** Woran lag es? Netz vor müde vor zu vielen Sprüngen vor übrigen Fliegen */
function grundVon(lage, weiten, v) {
  const { fliegen } = werte(lage),
    k = v.floehe.findIndex((f) => f.klebt),
    m = v.floehe.findIndex((f) => f.muede);
  if (k >= 0) return { art: "netz", floh: k, sprung: v.floehe[k].sprung.at(-1) };
  if (m >= 0) return { art: "muede", floh: m, spruenge: v.floehe[m].sprung.length };
  if (!v.uebrig.length) return { art: "zuviel", spruenge: v.spruenge };
  // die Fliege, an der ein Floh am knappsten vorbeigesprungen ist
  let best = null;
  for (const i of v.uebrig)
    v.floehe.forEach((f, floh) => {
      const richtung = kopf(lage)[floh] === "links" ? 1 : -1;
      f.sprung.forEach((s, nr) => {
        const d = Math.abs(s.wert - fliegen[i]);
        if (best && d >= best.abstand) return;
        const zuweit = (s.wert - fliegen[i]) * richtung > 0;
        best = { art: "daneben", floh, fliege: i, sprung: s, nr, abstand: d, zuweit, davor: f.sprung[zuweit ? nr - 1 : nr] ?? null,
          danach: f.sprung[zuweit ? nr : nr + 1] ?? null };
      });
    });
  if (!best) return { art: "keiner" }; // Weiten größer als die Leine
  // Bei einem Floh wäre der Abstand oft schon die gesuchte Weite: dort heißt es nur, zwischen welchen Landungen die Fliege sitzt
  best.offen = v.floehe.length === 1;
  return best;
}
/** Werte, die in der Rückmeldung stehen und die man abschreiben könnte */
export const genannt = (g) => (g?.art !== "daneben" ? [] : g.offen ? [g.davor?.wert, g.danach?.wert].filter(Boolean) : [g.abstand, g.sprung.wert]);

/** Alle Weiten (bei zwei Flöhen Paare), die gewinnen, wenigste Sprünge zuerst: [{ weiten, spruenge }] */
export function loesungen(lage) {
  const { fliegen, spinnen } = werte(lage),
    k = kopf(lage),
    gleich = k.length === 2 && k[0] === k[1],
    bild = (von) =>
      WEITEN.map((w) => {
        const f = folge(lage.ende, w, von).map((s) => s.wert);
        return { w, n: f.length, ok: !f.some((x) => spinnen.includes(x)), fang: fliegen.reduce((m, x, i) => (f.includes(x) ? m | (1 << i) : m), 0) };
      }).filter((x) => x.ok && x.n),
    alle = (1 << fliegen.length) - 1,
    aus = [];
  if (k.length === 1) {
    for (const a of bild(k[0])) if (a.fang === alle && a.n <= lage.spruenge) aus.push({ weiten: [a.w], spruenge: a.n });
  } else {
    const A = bild(k[0]),
      B = gleich ? A : bild(k[1]);
    A.forEach((a, i) => B.forEach((b, j) => {
      if (gleich && j < i) return;
      if ((a.fang | b.fang) === alle && a.n + b.n <= lage.spruenge) aus.push({ weiten: [a.w, b.w], spruenge: a.n + b.n });
    }));
  }
  return aus.sort((a, b) => a.spruenge - b.spruenge);
}
export const bestwert = (lage) => loesungen({ ...lage, spruenge: 99 })[0]?.spruenge ?? null;

// ---------- Gedachte Kinder: jedes liefert für seinen Versuch nr (ab 0) Weiten ----------
const alsWeite = (wert) => {
  const g = ggt(wert, GANZ);
  return { z: wert / g, n: GANZ / g };
};
const einstellbar = (wert) => wert > 0 && wert <= 2 * GANZ && NENNER.some((n) => (wert * n) % GANZ === 0);
/** Weiten, auf die man ohne Rechnen kommt: Zahl einer Fliege, kleinster Abstand zweier Fliegen */
function abgelesen(lage) {
  const f = [...werte(lage).fliegen].sort((a, b) => a - b),
    von = kopf(lage);
  return von.map((v) => {
    const g = v === "links" ? f : f.map((x) => lage.ende * GANZ - x).filter((x) => x).sort((a, b) => a - b),
      luecke = Math.min(...f.slice(1).map((x, i) => x - f[i]));
    return { g, luecke };
  });
}
/** Kommt man mit den kleinsten Fliegen oder dem kleinsten Abstand durch? */
export function billig(lage) {
  const a = abgelesen(lage),
    ok = (ws) => ws.every(einstellbar) && versuche(lage, ws.map(alsWeite)).sieg;
  if (a.length === 1) return ok([a[0].g[0]]) || ok([a[0].luecke]);
  const eins = [a[0].g[0], a[0].g[1], a[0].luecke],
    zwei = [a[1].g[0], a[1].g[1], a[1].luecke];
  return eins.some((x) => zwei.some((y) => ok([x, y])));
}
/** Fliegenzahlen als Weiten, kleinste zuerst */
const fliegenWeiten = (lage) => [...werte(lage).fliegen].filter(einstellbar).sort((a, b) => a - b).map(alsWeite);
const normal = (z) => Math.sqrt(-2 * Math.log(1 - z.zahl())) * Math.cos(6.283 * z.zahl());
export const KINDER = {
  /** rät irgendwelche Weiten */
  raet: (lage, z) => () => kopf(lage).map(() => z.wahl(WEITEN.filter((w) => weite(w) >= 24 && weite(w) <= 180))),
  /** nimmt die Zahlen, die dastehen, kleinste zuerst */
  liestAb(lage, z) {
    const f = fliegenWeiten(lage),
      plaene = f.length > 1 && kopf(lage).length > 1 ? f.flatMap((a, i) => f.slice(i + 1).map((b) => [a, b])) : f.map((a) => [a, a]);
    return (nr) => plaene[Math.min(nr, plaene.length - 1)] ?? KINDER.raet(lage, z)();
  },
  /** lässt einen Floh auf dem Startwert und gibt dem anderen nacheinander jede Fliegenzahl */
  faul(lage, z) {
    const p = fliegenWeiten(lage).flatMap((w) => (kopf(lage).length > 1 ? [[START, w], [w, START]] : [[w]]));
    return (nr) => p[nr] ?? KINDER.raet(lage, z)();
  },
  /** nimmt die kleinsten Fliegenzahlen, danach jede Zahl, die in der Rückmeldung steht */
  schreibtAb(lage, z) {
    const f = fliegenWeiten(lage),
      zwei = kopf(lage).length > 1,
      plan = zwei ? [[f[0], f[1] ?? f[0]], [START, f[0]], [f[0], START]] : f.map((w) => [w]),
      war = new Set();
    return () => {
      let ws;
      do ws = plan.shift() ?? KINDER.raet(lage, z)();
      while (war.has(ws.map(weite).join()) && plan.length);
      war.add(ws.map(weite).join());
      const g = versuche(lage, ws).grund;
      for (const x of genannt(g).filter(einstellbar)) {
        const mit = (i) => ws.map((w, j) => (i === j ? alsWeite(x) : w));
        plan.unshift(...(zwei ? [mit(1 - g.floh), mit(g.floh)] : [mit(0)]));
      }
      return ws;
    };
  },
  /** peilt nach dem Bild: „die da mit zwei Sprüngen“, liest die Stelle auf etwa 1/20 genau */
  peilt: (lage, z) => () =>
    kopf(lage).map((von) => {
      const x = z.wahl(werte(lage).fliegen),
        weg = (von === "links" ? x : lage.ende * GANZ - x) + normal(z) * 6,
        soll = Math.max(20, weg / z.ganz(1, 3));
      return WEITEN.reduce((a, b) => (Math.abs(weite(b) - soll) < Math.abs(weite(a) - soll) ? b : a));
    }),
  /** behält einen Floh, der ohne Netz am meisten fing, und dreht am anderen */
  probiert(lage, z) {
    let halt = null;
    const wahl = KINDER.raet(lage, z);
    return () => {
      const ws = wahl();
      if (ws.length > 1 && halt) ws[halt.i] = halt.w;
      versuche(lage, ws).floehe.forEach((f, i) => {
        const fang = f.sprung.filter((s) => s.fliege >= 0).length;
        if (!f.klebt && fang >= 2 && fang > (halt?.fang ?? 0)) halt = { i, w: ws[i], fang };
      });
      return ws;
    };
  },
  /** rechnet richtig, plant nicht: der erste Floh nimmt so viele Fliegen wie möglich, der zweite den Rest */
  rechnet(lage) {
    const { fliegen, spinnen } = werte(lage),
      k = kopf(lage),
      wert = (von, rest) => (w) => {
        const f = folge(lage.ende, w, von).map((s) => s.wert);
        return f.some((x) => spinnen.includes(x)) ? -1 : rest.filter((x) => f.includes(x)).length * 100 - f.length;
      },
      beste = (von, rest) => [...WEITEN].sort((a, b) => wert(von, rest)(b) - wert(von, rest)(a));
    const erste = beste(k[0], fliegen);
    return (nr) => {
      const a = erste[nr],
        f = folge(lage.ende, a, k[0]).map((s) => s.wert);
      return k.length === 1 ? [a] : [a, beste(k[1], fliegen.filter((x) => !f.includes(x)))[0]];
    };
  },
};
/** Nummer des Versuchs (ab 1), in dem das Kind gewinnt, sonst Infinity */
export function versucheBis(lage, kind, saat, hoechstes = 40) {
  const k = KINDER[kind](lage, wuerfel(saat));
  for (let nr = 0; nr < hoechstes; nr++) if (versuche(lage, k(nr)).sieg) return nr + 1;
  return Infinity;
}

// ---------- Erzeuger ----------
const POOL = WEITEN.filter((w) => weite(w) >= 30 && weite(w) <= 160 && w.n < 12 && weite(w) !== GANZ);
const kommt = (wert) => {
  const g = ggt(wert, GANZ),
    n = GANZ / g,
    z = wert / g,
    dez = [2, 4, 5, 8, 10].includes(n);
  return { z, n, dez };
};
/** Schreibweisen eines Werts. arten: b Bruch, e erweitert, g gemischt, d Dezimalzahl, p Prozent, u Periode */
export function schreibweisen(wert, arten) {
  const { z, n, dez } = kommt(wert),
    a = [];
  if (n === 1) {
    a.push(String(z));
    if (arten.includes("p")) a.push(z * 100 + "%");
    if (arten.includes("e")) a.push(`${z * 4}/4`, `${z * 3}/3`);
    return a;
  }
  if (arten.includes("b")) a.push(`${z}/${n}`);
  if (arten.includes("e")) for (const f of [2, 3]) if (n * f <= 12 && z * f <= 30) a.push(`${z * f}/${n * f}`);
  if (arten.includes("g") && z > n) a.push(form(wert));
  if (arten.includes("d") && dez) a.push(String(wert / GANZ).replace(".", ","));
  if (arten.includes("p") && dez && n !== 8) a.push(Math.round((wert / GANZ) * 100) + "%");
  if (arten.includes("u") && n === 3) a.push(`${Math.floor(z / 3)},(${(z % 3) * 3})`);
  return a;
}
/**
 * Neue Leine. art: { ende, floehe, fliegen (Anzahl), spinnen (Anzahl), arten, versteckt,
 * luft (Sprünge über dem Bestwert), hoechstens (Lösungen) }.
 * Leinen, auf denen Ablesen genügt, fallen durch.
 */
export function erzeuge(saat, art) {
  const z = wuerfel(saat),
    von = kopf(art),
    ende = art.ende * GANZ;
  for (let mal = 0; mal < 4000; mal++) {
    const paar = z.mische(POOL).slice(0, von.length),
      wege = paar.map((w, i) => folge(art.ende, w, von[i]).map((s) => s.wert)),
      n = wege.reduce((a, f) => a + f.length, 0);
    if (n < (art.von ?? 6) || n > (art.bis ?? 10) || wege.some((f) => f.length < 2)) continue;
    const alle = [...new Set(wege.flat())].filter((x) => x > 0 && x <= ende),
      frei = von.includes("rechts") ? alle.filter((x) => x < ende) : alle; // auf dem Start von Blau sitzt keine Fliege
    let fliegen = z.mische(frei).slice(0, art.fliegen);
    if (fliegen.length < art.fliegen) continue;
    if (wege.length > 1 && wege.some((f, i) => fliegen.filter((x) => f.includes(x) && !wege[1 - i].includes(x)).length < 2)) continue;
    const weitGenug = (l) => [...l].sort((a, b) => a - b).every((x, i, s) => !i || x - s[i - 1] >= 20);
    if (!weitGenug(fliegen)) continue;
    // Spinnen sitzen dort, wo naheliegende falsche Weiten landen
    const lockt = WEITEN.filter((w) => weite(w) >= 20)
        .flatMap((w) => von.map((v) => folge(art.ende, w, v).map((s) => s.wert)))
        .filter((f) => fliegen.filter((x) => f.includes(x)).length >= 2)
        .flat()
        .filter((x) => x > 0 && x < ende && !alle.includes(x) && kommt(x).n < 12 && x % weite(START)), // der Startwert klebt nie sofort
      spinnen = [];
    for (const x of z.mische(lockt)) if (spinnen.length < art.spinnen && weitGenug([...fliegen, ...spinnen, x])) spinnen.push(x);
    if (spinnen.length < art.spinnen) continue;
    fliegen = fliegen.sort((a, b) => a - b);
    const benutzt = [],
      schreib = (x) => {
        const l = schreibweisen(x, art.arten),
          neu = l.filter((f) => !benutzt.includes(artVon(f))),
          f = z.wahl(neu.length ? neu : l);
        benutzt.push(artVon(f));
        if (benutzt.length > 3) benutzt.shift();
        return f;
      };
    const lage = { ende: art.ende, floehe: von, fliegen: fliegen.map(schreib), spinnen: spinnen.sort((a, b) => a - b).map(schreib),
      versteckt: art.versteckt };
    lage.spruenge = bestwert(lage) + (art.luft ?? 0);
    const l = loesungen(lage);
    if (l.length > (art.hoechstens ?? 2) || billig(lage)) continue;
    // Wer den Startwert stehen lässt, darf nicht gewinnen
    if (l.some((x) => x.weiten.some((w) => weite(w) === weite(START)))) continue;
    if (versucheBis(lage, "schreibtAb", 1, 4) <= 4) continue;
    if (art.streng && loesungen({ ...lage, spinnen: [] }).length === l.length) continue; // sonst wären die Spinnen nur Zierde
    if (l[0].weiten.filter((w) => fliegen.includes(weite(w))).length > (art.offen ?? 1)) continue;
    const r = versucheBis(lage, "rechnet", 1, 8);
    if (r > (art.versuche ?? 6)) continue;
    return lage;
  }
  throw new Error("keine Leine zur Saat " + saat);
}
const artVon = (f) => (f.endsWith("%") ? "p" : f.includes(",") ? "d" : f.includes(" ") ? "g" : f.includes("/") ? "b" + f.split("/")[1] : "n");
