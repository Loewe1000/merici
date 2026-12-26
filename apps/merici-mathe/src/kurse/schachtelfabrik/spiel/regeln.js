// Regeln der Schachtelfabrik: Bogen, Falten im Kopf, die elf Würfelnetze, Bestwert, Zufallsbögen. Ohne DOM und three.js.
import { wuerfel } from "../../spielwerk/zufall.js";

// Bogen als Zeilen: "." Pappe, "#" Loch oder fehlt, "G" Pappe mit Griff. Kästchen = Nummer zeile * breite + spalte.
export function leseBogen(zeilen) {
  const breite = zeilen[0].length,
    hoehe = zeilen.length,
    alle = zeilen.join("");
  return {
    breite,
    hoehe,
    /** Kästchen mit Pappe */
    pappe: new Set([...alle].flatMap((z, i) => (z === "#" ? [] : [i]))),
    griffe: new Set([...alle].flatMap((z, i) => (z === "G" ? [i] : []))),
  };
}
export const ort = (bogen, i) => [i % bogen.breite, Math.floor(i / bogen.breite)];
const nachbarn = (bogen, i) => {
  const { breite, hoehe } = bogen,
    [x, y] = ort(bogen, i);
  return [x > 0 && i - 1, x < breite - 1 && i + 1, y > 0 && i - breite, y < hoehe - 1 && i + breite].filter((n) => n !== false);
};
export const angrenzend = (bogen, i, menge) => nachbarn(bogen, i).some((n) => menge.has(n));

/** Zusammenhängende Stücke einer Menge von Kästchen */
export function stuecke(bogen, menge) {
  const offen = new Set(menge),
    aus = [];
  for (const start of menge) {
    if (!offen.delete(start)) continue;
    const s = [start];
    for (const i of s) for (const n of nachbarn(bogen, i)) if (offen.delete(n)) s.push(n);
    aus.push(s);
  }
  return aus;
}

// ---- Falten: ein Quadrat bleibt liegen, die anderen klappen entlang der Kanten hoch ----
const minus = (v) => v.map((a) => -a),
  name = (v) => v.join();
const SEITEN = [[1, 0], [-1, 0], [0, 1], [0, -1]]; // rechts, links, vorn, hinten
/**
 * form: sechs Punkte [x, y]. Gibt zu jedem Quadrat { n: Richtung seiner Fläche am Würfel, von: Nummer des Quadrats, an dem es hängt, seite }.
 * Das Quadrat `wurzel` ist der Boden. Reihenfolge der Breite nach, so entsteht der Faltbaum.
 */
export function falte(form, wurzel = 0) {
  const wo = new Map(form.map((p, i) => [name(p), i])),
    teile = Array(form.length).fill(null),
    folge = [wurzel];
  teile[wurzel] = { n: [0, -1, 0], x: [1, 0, 0], y: [0, 0, 1], von: -1, seite: null };
  for (const i of folge) {
    const t = teile[i];
    for (const s of SEITEN) {
      const j = wo.get(name([form[i][0] + s[0], form[i][1] + s[1]]));
      if (j === undefined || teile[j]) continue;
      const e = s[0] ? t.x.map((a) => a * s[0]) : t.y.map((a) => a * s[1]); // über diese Kante geht es weiter
      const hoch = minus(t.n), // dorthin zeigt das Quadrat nach dem Klappen
        lang = s[0] ? hoch.map((a) => a * s[0]) : hoch.map((a) => a * s[1]);
      teile[j] = { n: e, x: s[0] ? lang : t.x, y: s[0] ? t.y : lang, von: i, seite: s };
      folge.push(j);
    }
  }
  return { teile, folge };
}
const FLAECHEN = ["1,0,0", "-1,0,0", "0,1,0", "0,-1,0", "0,0,1", "0,0,-1"];
/** Was wird aus der Form? doppelt: Gruppen von Quadraten auf derselben Fläche, offen: Flächen ohne Quadrat, paare: liegen gegenüber */
export function pruefe(form, wurzel = 0) {
  const { teile, folge } = falte(form, wurzel),
    je = new Map(FLAECHEN.map((f) => [f, []]));
  for (const i of folge) je.get(name(teile[i].n.map((a) => a + 0))).push(i);
  const doppelt = [...je.values()].filter((g) => g.length > 1),
    offen = [...je].filter(([, g]) => !g.length).map(([f]) => f.split(",").map(Number)),
    paare = [];
  for (let a = 0; a < form.length; a++)
    for (let b = a + 1; b < form.length; b++) if (name(teile[a].n) === name(minus(teile[b].n))) paare.push([a, b]);
  return { netz: form.length === 6 && !offen.length, doppelt, offen, paare, teile, folge };
}

/** Quadrate, die zu viert um einen Punkt liegen. Das lässt sich nicht zur Würfelecke falten, dort treffen sich nur drei Flächen */
export function block(form) {
  const wo = new Map(form.map((p, i) => [name(p), i])),
    vier = form.map(([x, y]) => [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]].map((p) => wo.get(name(p))));
  return [...new Set(vier.filter((v) => !v.includes(undefined)).flat())].sort();
}
/**
 * Bauplan für die Bühne: welches Quadrat liegen bleibt und wie weit jedes klappt (90 Grad). Liegen zwei auf derselben Fläche, bleibt das spätere
 * sichtbar abgespreizt. dreh: Drehung um die Hochachse, damit die offene Seite vorn liegt. Gewählt wird die Lage, in der man den Fehler gut sieht.
 * riss: Bei vier Quadraten im Block muss beim Falten eine Linie aufgehen, hier als Paar von Nummern. Sie liegt dann vorn.
 */
export function faltplan(form) {
  let best = null;
  for (let wurzel = 0; wurzel < form.length; wurzel++) {
    const { teile, folge, offen, doppelt } = pruefe(form, wurzel),
      tiefe = Array(form.length).fill(0),
      winkel = Array(form.length).fill(90),
      auf = offen.find((n) => n[1] > 0) ?? offen[0],
      dreh = !auf || auf[1] ? 0 : Math.atan2(Math.sin(0.5 - Math.atan2(auf[0], auf[2])), Math.cos(0.5 - Math.atan2(auf[0], auf[2]))),
      belegt = new Map();
    let last = 0;
    for (const i of folge) {
      const { n, von } = teile[i],
        mal = belegt.get(name(n)) ?? 0;
      if (von >= 0) tiefe[i] = tiefe[von] + 1;
      belegt.set(name(n), mal + 1);
      last += tiefe[i] * 0.5;
      if (!mal) continue;
      winkel[i] = 90 - 28 * mal;
      const vorn = n[2] * Math.cos(dreh) - n[0] * Math.sin(dreh);
      last += (n[1] > 0 ? 0 : n[1] < 0 ? 20 : vorn > 0.4 ? 3 : 7) + (teile.some((t) => t.von === i) ? 10 : 0);
    }
    if (!best || last < best.last) best = { last, wurzel, teile, folge, tiefe, winkel, dreh, auf: auf ?? null, offen, doppelt };
  }
  const zu = (i, j) => best.teile[i].von === j || best.teile[j].von === i,
    riss = form.flatMap((p, i) => form.flatMap((q, j) => (i < j && Math.hypot(p[0] - q[0], p[1] - q[1]) === 1 && !zu(i, j) ? [[i, j]] : [])));
  if (riss.length) {
    const m = (k) => (Math.min(...form.map((p) => p[k])) + Math.max(...form.map((p) => p[k]))) / 2,
      [a, b] = riss[0].map((i) => form[i]);
    best.dreh = -Math.atan2((a[0] + b[0]) / 2 - m(0), (a[1] + b[1]) / 2 - m(1) || 0.01);
  }
  return { ...best, riss };
}

// ---- Formen: gleich, wenn sie durch Drehen und Umklappen aufeinanderpassen ----
const anfang = (f) => {
  const x = Math.min(...f.map((p) => p[0])),
    y = Math.min(...f.map((p) => p[1]));
  return f.map((p) => [p[0] - x, p[1] - y]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
};
export const text = (f) => anfang(f).map(name).join(" ");
/** alle verschiedenen Lagen einer Form (bis zu 8) */
export function lagenVon(form) {
  const m = new Map();
  let f = form;
  for (let i = 0; i < 8; i++) {
    f = i === 4 ? f.map(([x, y]) => [-x, y]) : f.map(([x, y]) => [y, -x]);
    m.set(text(f), anfang(f));
  }
  return [...m.values()];
}
export const kennung = (form) => lagenVon(form).map(text).sort()[0];

const zeichne = (z) => z.split("/").flatMap((r, y) => [...r].flatMap((c, x) => (c === "x" ? [[x, y]] : [])));
/** Die elf Würfelnetze. Die Reihenfolge steht in den Sammelheften der Kinder: nie ändern */
export const NETZE = [
  "_x__/xxxx/_x__", "x___/xxxx/x___", "x___/xxxx/_x__", "x___/xxxx/__x_", "x___/xxxx/___x", "_x__/xxxx/__x_",
  "xx__/_xxx/_x__", "xx__/_xxx/__x_", "xx__/_xxx/___x", "xx__/_xx_/__xx", "xxx__/__xxx",
].map(zeichne);
const NUMMER = new Map(NETZE.flatMap((n, i) => lagenVon(n).map((l) => [text(l), i])));
/** Nummer des Netzes (0 bis 10) oder -1 */
export const netzNummer = (form) => NUMMER.get(text(form)) ?? -1;
export const formAus = (bogen, felder) => felder.map((i) => ort(bogen, i));

const ALLE = NETZE.flatMap((n, nr) => lagenVon(n).map((form) => ({ nr, form, paare: pruefe(form).paare })));
/** Punkte einer Schachtel: zwei Griffe genau gegenüber zählen doppelt */
export const traegt = (bogen, felder, paare) => paare.some(([a, b]) => bogen.griffe.has(felder[a]) && bogen.griffe.has(felder[b]));

/** alle Stellen, an denen noch ein Netz passt: [{ nr, felder, wert }]. nur: Liste der erlaubten Netze */
export function stellen(bogen, frei = bogen.pappe, nur = null) {
  const aus = [];
  for (const { nr, form, paare } of ALLE) {
    if (nur && !nur.includes(nr)) continue;
    const b = Math.max(...form.map((p) => p[0])),
      h = Math.max(...form.map((p) => p[1]));
    for (let y = 0; y + h < bogen.hoehe; y++)
      for (let x = 0; x + b < bogen.breite; x++) {
        const felder = form.map((p) => (p[1] + y) * bogen.breite + p[0] + x);
        if (felder.every((i) => frei.has(i))) aus.push({ nr, felder, wert: traegt(bogen, felder, paare) ? 2 : 1 });
      }
  }
  return aus;
}
export const passtNoch = (bogen, frei) => stellen(bogen, frei).length > 0;

/**
 * Höchste Punktzahl aus dem Rest: läuft Kästchen für Kästchen über den Bogen, die kurze Seite zuerst. Was davor liegt, ist entschieden,
 * es zählt nur, welche der nächsten 30 Kästchen schon vergeben sind. Mit frist (ms) gibt es nach Ablauf null zurück.
 * nur: Liste der erlaubten Netze. verschieden: jedes Netz zählt nur einmal, die Netze aus `schon` gar nicht mehr.
 * genug: So viel reicht, dann hört die Suche bei „verschieden“ auf.
 * Ergebnis: { wert, plan: [{ nr, felder, wert }] }
 */
export function bestwert(bogen, frei = bogen.pappe, { frist = Infinity, verschieden = false, schon = [], nur = null, genug = Infinity } = {}) {
  const quer = bogen.breite >= bogen.hoehe,
    kurz = quer ? bogen.hoehe : bogen.breite,
    n = bogen.breite * bogen.hoehe,
    rang = (i) => {
      const [x, y] = ort(bogen, i);
      return quer ? x * kurz + y : y * kurz + x;
    },
    da = Array.from({ length: n }, () => []),
    fest = Array(n + 1).fill(true),
    ende = Date.now() + frist,
    erlaubt = verschieden ? NETZE.map((_, i) => i).filter((i) => !schon.includes(i) && (!nur || nur.includes(i))) : nur;
  for (const i of frei) fest[rang(i)] = false;
  for (const s of stellen(bogen, frei, erlaubt)) {
    const r = s.felder.map(rang),
      a = Math.min(...r);
    da[a].push({ maske: r.reduce((m, q) => m | (1 << (q - a)), 0), s });
  }
  const merk = Array.from({ length: n + 1 }, () => new Map());
  let schritte = 0;
  const zaehle = () => {
    if ((++schritte & 1023) === 0 && Date.now() > ende) throw suche;
  };
  const suche = (p, belegt) => {
    while (p < n && (fest[p] || belegt & 1 || !da[p].length)) {
      p++;
      belegt >>>= 1;
    }
    if (p >= n) return 0;
    const alt = merk[p].get(belegt);
    if (alt !== undefined) return alt;
    zaehle();
    let best = suche(p + 1, belegt >>> 1);
    for (const z of da[p]) if (!(z.maske & belegt)) best = Math.max(best, z.s.wert + suche(p + 1, (belegt | z.maske) >>> 1));
    merk[p].set(belegt, best);
    return best;
  };
  // Jedes Netz nur einmal: der Wert ohne diese Regel ist eine obere Schranke, damit fallen die meisten Zweige weg
  const einmal = (oben) => {
    const gesehen = Array.from({ length: n + 1 }, () => new Map());
    let best = { wert: 0, plan: [] };
    const geh = (p, belegt, weg, wert, plan) => {
      if (wert > best.wert) best = { wert, plan };
      while (p < n && (fest[p] || belegt & 1 || !da[p].length)) {
        p++;
        belegt >>>= 1;
      }
      if (p >= n || best.wert >= oben || wert + suche(p, belegt) <= best.wert) return;
      const wort = belegt * 2048 + weg;
      if (gesehen[p].get(wort) >= wert) return;
      gesehen[p].set(wort, wert);
      zaehle();
      const zuege = da[p]
        .filter((z) => !(z.maske & belegt) && !(weg & (1 << z.s.nr)))
        .map((z) => ({ z, b: (belegt | z.maske) >>> 1, hoch: z.s.wert + suche(p + 1, (belegt | z.maske) >>> 1) }))
        .sort((a, b) => b.hoch - a.hoch);
      for (const { z, b } of zuege) geh(p + 1, b, weg | (1 << z.s.nr), wert + z.s.wert, [...plan, z.s]);
      geh(p + 1, belegt >>> 1, weg, wert, plan);
    };
    geh(0, 0, 0, 0, []);
    return best;
  };
  try {
    const wert = suche(0, 0),
      plan = [];
    if (verschieden) return { ...(wert < genug && genug < Infinity ? { wert, plan: [] } : einmal(Math.min(wert, genug))), schritte };
    for (let p = 0, belegt = 0, rest = wert; rest > 0; p++, belegt >>>= 1) {
      const passt = (z) => !(z.maske & belegt) && z.s.wert + suche(p + 1, (belegt | z.maske) >>> 1) === rest,
        z = fest[p] || belegt & 1 ? null : da[p].find(passt);
      if (!z) continue;
      plan.push(z.s);
      rest -= z.s.wert;
      belegt |= z.maske;
    }
    return { wert, plan, schritte };
  } catch (e) {
    if (e !== suche) throw e;
    return null;
  }
}

/**
 * Spielt einen Bogen ohne Plan zu Ende und gibt die Punkte zurück. w: Würfel. So misst das Spiel, wie schwer ein Bogen ist.
 * ordentlich: nimmt immer eine Stelle, die wenig Abfall macht, Griffpaare zuerst. Sonst irgendeine passende Stelle.
 */
export function spieleBlind(bogen, w, { verschieden = false, ordentlich = false, nur = null, alle = stellen(bogen, bogen.pappe, nur) } = {}) {
  const frei = new Set(bogen.pappe);
  let s = alle,
    punkte = 0;
  while (s.length) {
    let auswahl = s;
    if (ordentlich) {
      const last = s.map((x) => {
        const rest = new Set(frei);
        for (const i of x.felder) rest.delete(i);
        return stuecke(bogen, rest).reduce((a, t) => a + (t.length % 6), 0) - 3 * x.wert;
      });
      const wenig = Math.min(...last);
      auswahl = s.filter((_, i) => last[i] === wenig);
    }
    const z = w.wahl(auswahl);
    punkte += z.wert;
    for (const i of z.felder) frei.delete(i);
    s = s.filter((x) => x.felder.every((i) => frei.has(i)) && !(verschieden && x.nr === z.nr));
  }
  return punkte;
}
/** Anteil der Partien ohne Plan, die das Ziel erreichen (0 bis 1) */
export function blindAnteil(bogen, ziel, n, o = {}) {
  const alle = stellen(bogen, bogen.pappe, o.nur);
  let gut = 0;
  for (let i = 1; i <= n; i++) if (spieleBlind(bogen, wuerfel(i), { ...o, alle }) >= ziel) gut++;
  return gut / n;
}

// ---- Eine Partie ----
/** level: { bogen, ziel, verschieden, griffe, proben } */
export function neuePartie(level) {
  const bogen = leseBogen(level.bogen);
  return {
    level,
    bogen,
    /** Kästchen, die noch auf dem Tisch liegen */
    frei: new Set(bogen.pappe),
    /** gefaltete Formen in ihrer Reihenfolge: { art, felder, nr, wert, ... } */
    schnitte: [],
    punkte: 0,
    proben: level.proben ?? 0,
  };
}
export const schonNetze = (p) => p.schnitte.filter((s) => s.nr >= 0).map((s) => s.nr);
/** Warum lassen sich diese Kästchen nicht ausschneiden? null, wenn es geht */
export function hindernis(p, felder) {
  if (felder.some((i) => !p.frei.has(i))) return "weg";
  if (felder.length !== 6) return "anzahl";
  return stuecke(p.bogen, new Set(felder)).length > 1 ? "lose" : null;
}
/**
 * Was wird aus den sechs Kästchen? art: "schachtel", "trage" (zwei Griffe gegenüber), "nochmal" (Netz gab es schon) oder "schrott".
 * griffe: Nummern (0 bis 5) der Felder mit Griff
 */
export function beurteile(p, felder) {
  const form = formAus(p.bogen, felder),
    e = pruefe(form),
    vier = block(form),
    plan = faltplan(form),
    nr = netzNummer(form),
    griffe = felder.flatMap((i, k) => (p.bogen.griffe.has(i) ? [k] : [])),
    trage = e.netz && traegt(p.bogen, felder, e.paare),
    art = !e.netz ? "schrott" : p.level.verschieden && schonNetze(p).includes(nr) ? "nochmal" : trage ? "trage" : "schachtel";
  const wert = { schrott: 0, nochmal: 0, schachtel: 1, trage: 2 }[art];
  // Mit vier Quadraten im Block hängt es vom Boden ab, was doppelt liegt: Dann ist der Block der Grund
  const doppelt = vier.length ? [] : e.doppelt;
  return { art, wert, form, felder: [...felder], nr, griffe, plan, block: vier, doppelt, offen: e.offen.length, paare: e.paare };
}
/** Schneidet aus: verändert die Partie und gibt das Urteil zurück */
export function schneide(p, felder) {
  if (hindernis(p, felder)) return null;
  const e = beurteile(p, felder);
  for (const i of felder) p.frei.delete(i);
  p.schnitte.push(e);
  p.punkte += e.wert;
  return e;
}
/** Kästchen in Stücken, die für sechs zu klein sind */
export const verschnitt = (p) => stuecke(p.bogen, p.frei).filter((s) => s.length < 6).flat();
export function nochMoeglich(p, frist = 400) {
  return bestwert(p.bogen, p.frei, { frist, verschieden: p.level.verschieden, schon: schonNetze(p) })?.wert ?? null;
}
/** Passt noch ein Netz, das zählt? */
export function gehtWeiter(p) {
  const schon = p.level.verschieden ? schonNetze(p) : [];
  return stellen(p.bogen, p.frei).some((s) => !schon.includes(s.nr));
}

// ---- Zufallsbögen ----
/**
 * Bogen mit Löchern und Griffen, jedes Netz zählt einmal. Ziel: ein bis drei Punkte unter dem berechneten Bestwert, und zwar so, dass
 * planloses Legen selten reicht, wer auf wenig Abfall und auf die Griffe achtet, aber gute Aussichten hat.
 */
export function zufallsBogen(saat) {
  const w = wuerfel(saat);
  for (;;) {
    const [b, h, loecher, griffe] = w.wahl([[7, 5, 1, 7], [8, 5, 2, 8], [8, 5, 3, 8], [8, 6, 4, 9]]),
      felder = w.mische([...Array(b * h).keys()]),
      loch = new Set(felder.slice(0, loecher)),
      griff = new Set(felder.slice(loecher, loecher + griffe)),
      zeichen = (i) => (loch.has(i) ? "#" : griff.has(i) ? "G" : "."),
      zeilen = Array.from({ length: h }, (_, y) => Array.from({ length: b }, (_, x) => zeichen(y * b + x)).join("")),
      bogen = leseBogen(zeilen);
    if (stuecke(bogen, bogen.pappe).length > 1) continue;
    const best = bestwert(bogen, bogen.pappe, { verschieden: true }).wert;
    for (let ziel = best - 1; ziel >= Math.max(4, best - 3); ziel--) {
      const blind = blindAnteil(bogen, ziel, 60, { verschieden: true });
      if (blind > 0.25) break;
      if (blind >= 0.08 && blindAnteil(bogen, ziel, 12, { verschieden: true, ordentlich: true }) >= 0.6) return { bogen: zeilen, ziel, best };
    }
  }
}
