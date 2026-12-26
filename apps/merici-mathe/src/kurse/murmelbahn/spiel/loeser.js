// Weg vom jetzigen Bau zu einer Bahn, die alle Sterne holt, mit möglichst wenig Änderungen. Jede Bahn wird mit lauf() nachgerechnet.
// Ohne DOM. Bau = { teile: [{ typ, von, bis, p, n }], tang: { x0, m, bis } oder null }, lage = Bahn aus level.js mit fertiger kurve (kurve.js)
import { groesstesX0, kurventeile, lauf, optionen, TYPEN, wert } from "./bahn.js";

const ENDE = 0.5, // Schritt der Enden
  GENUG = 7000, // so viele Takte (1/120 s) werden für eine einzelne passende Zahl höchstens durchprobiert, damit der Tipp sofort da ist
  NAH = 0.4, // so weit darf ein Stern höchstens neben dem Graphen liegen, auf dem die Murmel ihn holt
  gleich = (a, b) => Math.abs(a - b) < 1e-6,
  rund = (w) => Math.round(w * 1000) / 1000;

export const alle = (lage, bau) => [...(lage.kurve ? kurventeile(lage.kurve, bau.tang) : []), ...bau.teile];
export const rolle = (lage, bau) => lauf(alle(lage, bau), lage.start, lage.sterne, optionen(lage.schub, lage.kurve, bau.tang));
/** Größter Abstand, in dem die Murmel an einem Stern vorbeikommt: je kleiner, desto schöner die Bahn */
const knapp = (lage, e) =>
  Math.max(...lage.sterne.map(([sx, sy]) => e.weg.reduce((m, [x, y]) => Math.min(m, (x - sx) ** 2 + (y - sy) ** 2), 1e9)));

/** Abstand eines Punkts vom Graphen, quer zu ihm gemessen */
export function quer(t, x, y) {
  const st = (wert(t, x + 1e-3) - wert(t, x - 1e-3)) / 2e-3;
  return Math.abs(wert(t, x) - y) / Math.hypot(1, st);
}
/** Wie weit liegen die Sterne neben den Graphen, auf denen die Murmel sie holt? Sterne im Flug zählen nicht */
function daneben(lage, bau, e) {
  const teile = alle(lage, bau);
  return Math.max(0, ...e.geholt.map((g) => {
    const [sx, sy] = lage.sterne[g.i];
    if (!(e.weg[Math.round(g.t * 120)]?.[2] >= 0)) return 0;
    return Math.min(...teile.filter((t) => sx >= t.von - 0.5 && sx <= t.bis + 0.5).map((t) => quer(t, sx, sy)));
  }));
}

/** So legt das Regal ein Bauteil aufs Brett: wie in der Bahn angegeben, sonst rechts neben das letzte */
export function einlegen(lage, teile, typ) {
  if (lage.neu?.[typ]) return structuredClone(lage.neu[typ]);
  const p = Object.fromEntries(Object.entries(TYPEN[typ].p).map(([k, v]) => [k, v[3]])),
    von = teile.length ? Math.min(3, Math.max(...teile.map((t) => t.bis))) : Math.max(-8, Math.floor(lage.start[0]) - 1);
  if (typ === "gerade" && teile.some((t) => t.typ === typ)) Object.assign(p, { m: 0.25, b: 1 });
  if ("d" in p) p.d = Math.min(8, Math.max(-8, Math.round((von + 2) * 2) / 2));
  return { typ, von, bis: Math.min(8, von + 5), p };
}

/** Teil des Baus: 0, 1, 2 oder "g" für die angebaute Rampe */
const teil = (bau, i) => (i === "g" ? bau.tang : bau.teile[i]);
export const lies = (bau, i, wer) => {
  const t = teil(bau, i);
  return t.p && wer in t.p ? t.p[wer] : t[wer];
};
/** Kopie des Baus mit anderen Werten: liste = [{ i, wer, nach }] */
export function setze(bau, liste) {
  const neu = { ...bau, teile: bau.teile.map((t) => ({ ...t, p: { ...t.p } })), tang: bau.tang && { ...bau.tang } };
  for (const { i, wer, nach } of liste) {
    const t = teil(neu, i);
    if (t.p && wer in t.p) t.p[wer] = nach;
    else t[wer] = nach;
  }
  return neu;
}
const werteVon = (t) => [...Object.keys(t.p), "von", "bis"];
/** Erlaubter Bereich eines Werts beim Verstellen: [Schritt, kleinster, größter] */
function bereich(lage, bau, i, wer) {
  const t = teil(bau, i);
  if (i === "g") {
    if (wer === "m") return [0.25, -4, 4];
    if (wer === "x0") return [1, Math.ceil(lage.start[0] + 1), groesstesX0(lage.kurve, lage.bisP)];
    return [ENDE, t.x0 + ENDE, 8];
  }
  if (wer === "von") return [ENDE, -8, t.bis - ENDE];
  if (wer === "bis") return [ENDE, t.von + ENDE, 8];
  return TYPEN[t.typ].p[wer];
}
export function erlaubt(lage, bau, { i, wer, nach }) {
  const [, a, b] = bereich(lage, bau, i, wer),
    typ = bau.teile[i]?.typ;
  return nach >= a - 1e-6 && nach <= b + 1e-6 && !lage.sperre?.[typ]?.includes(wer) && !(wer === "a" && gleich(nach, 0)) && !(typ === "exp" && wer === "b" && gleich(nach, 1));
}

/** Welches Teil auf dem Brett welches der Musterlösung wird: gleiche Art, möglichst wenig zu ändern. Liste: Index in teile oder −1 */
function ordneZu(teile, muster) {
  let best = null;
  const weit = (t, z) => {
    const w = werteVon(z).map((k) => (k === "von" || k === "bis" ? Math.abs(t[k] - z[k]) / ENDE : Math.abs(t.p[k] - z.p[k]) / TYPEN[t.typ].p[k][0]));
    return w.filter((x) => x > 1e-6).length * 3 + w.reduce((s, x) => s + Math.min(x, 12), 0) / 6;
  };
  const suche = (j, wahl, summe) => {
    if (best && summe >= best.summe) return;
    if (j === muster.length) return void (best = { wahl, summe });
    teile.forEach((t, i) => t.typ === muster[j].typ && !wahl.includes(i) && suche(j + 1, [...wahl, i], summe + weit(t, muster[j])));
    suche(j + 1, [...wahl, -1], summe + 40);
  };
  suche(0, [], 0);
  return best.wahl;
}

/**
 * { ziel (Bau, der alle Sterne holt), aendern: [{ i, wer, nach }], neu: [Index in ziel.teile], weg: [Index in bau.teile], e (Lauf im Ziel) }.
 * i zählt in bau.teile, die neuen Teile hängen in ziel.teile hinten an. Vor dem Ziel liegt zuerst alles, was schon steht.
 */
export function suche(lage, bau) {
  const jetzt = rolle(lage, bau);
  if (jetzt.alle) return { ziel: bau, aendern: [], neu: [], weg: [], e: jetzt, jetzt };
  const muster = lage.loesung ?? [],
    wahl = ordneZu(bau.teile, muster),
    weg = bau.teile.map((_, i) => i).filter((i) => !wahl.includes(i));
  let fehlt = muster.filter((_, j) => wahl[j] < 0);
  // Alles, was sich von der Musterlösung unterscheidet, in Gruppen je Teil
  let aendern = [];
  if (bau.tang) for (const wer of ["x0", "m", "bis"]) aendern.push({ i: "g", wer, nach: lage.loesungT[wer] });
  wahl.forEach((i, j) => i >= 0 && werteVon(muster[j]).forEach((wer) => aendern.push({ i, wer, nach: muster[j].p[wer] ?? muster[j][wer] })));
  aendern = aendern.filter(({ i, wer, nach }) => !gleich(lies(bau, i, wer), nach));
  const baue = (liste, ohne = weg) => {
    const b = setze(bau, liste);
    return { ...b, teile: [...b.teile.filter((_, i) => !ohne.includes(i)), ...fehlt.map((t) => structuredClone(t))] };
  };
  /** Die neuen Teile hängen hinten an */
  const neue = (ziel) => fehlt.map((_, j) => ziel.teile.length - fehlt.length + j);
  /** Rechnet eine Bahn nach: Lauf, wenn sie aufgeht. Eine Rampe an der Kurve muss die Murmel dabei auch benutzen */
  let gerollt = 0;
  const geht = (liste, ohne) => {
    const e = rolle(lage, baue(liste, ohne));
    gerollt += e.weg.length;
    return e.alle && (!bau.tang || e.weg.some((p) => p[2] === 1)) ? e : null;
  };

  // Eine Abkürzung gilt nur, wenn die Sterne danach auch am Graphen liegen: Eine Rampe, die überall zu tief liegt, sieht falsch aus
  let grenze = null;
  const schoen = (liste, ohne, e) => {
    if (grenze === null) {
      const m = { teile: muster, tang: bau.tang && lage.loesungT };
      grenze = Math.max(NAH, daneben(lage, m, rolle(lage, m)));
    }
    return daneben(lage, baue(liste, ohne), e) <= grenze + 1e-6;
  };

  // 1. Reicht eine einzige Zahl? Am liebsten die der Musterlösung (dort liegen die Sterne genau am Graphen), sonst die mit der schönsten Bahn
  if (!fehlt.length && !weg.length) {
    let best = null;
    const probe = (c) => {
      const x = erlaubt(lage, bau, c) && geht([c], []),
        guete = x && knapp(lage, x);
      if (x && (aendern.length === 1 || schoen([c], [], x)) && (!best || guete < best.guete)) best = { c, e: x, guete };
    };
    aendern.forEach(probe);
    if (!best) {
      const wer = [...(bau.tang ? ["x0", "m", "bis"].map((w) => ["g", w]) : []), ...bau.teile.flatMap((t, i) => werteVon(t).map((w) => [i, w]))],
        weit = wer.length <= 5 ? 4 : wer.length <= 10 ? 2 : 1;
      for (let k = 1; k <= weit; k++)
        for (const [i, w] of wer) for (const s of [k, -k]) if (gerollt < GENUG) probe({ i, wer: w, nach: rund(lies(bau, i, w) + s * bereich(lage, bau, i, w)[0]) });
    }
    if (best) return { ziel: baue([best.c], []), aendern: [best.c], neu: [], weg: [], e: best.e, jetzt };
  }

  // 2. Es fehlt noch ein Teil: Passt eines, ohne dass sich an den anderen etwas ändert? Dafür darf es etwas anders liegen als im Muster
  if (fehlt.length && aendern.length) {
    const grund = fehlt;
    let best = null;
    const probe = (l) => {
      fehlt = l;
      const e = geht([], []),
        guete = e && knapp(lage, e);
      if (e && schoen([], [], e) && (!best || guete < best.guete)) best = { l, e, guete };
    };
    probe(grund);
    if (!best)
      grund.forEach((t, j) => {
        const da = { teile: [t], tang: null };
        for (const wer of werteVon(t))
          for (const k of grund.length > 1 ? [1, -1] : [1, -1, 2, -2]) {
            const c = { i: 0, wer, nach: rund(lies(da, 0, wer) + k * bereich(lage, da, 0, wer)[0]) };
            if (erlaubt(lage, da, c)) probe(grund.map((q, i) => (i === j ? setze(da, [c]).teile[0] : q)));
          }
      });
    fehlt = best?.l ?? grund;
    if (best) {
      const ziel = baue([], []);
      return { ziel, aendern: [], neu: neue(ziel), weg: [], e: best.e, jetzt };
    }
  }

  // 3. Von der Musterlösung aus zurücknehmen, was nicht nötig ist: erst ganze Teile, dann einzelne Zahlen
  let liste = aendern,
    ohne = weg,
    e = geht(liste, ohne);
  const versuche = (neueListe, neuesOhne = ohne) => {
    const x = geht(neueListe, neuesOhne);
    if (!x || !schoen(neueListe, neuesOhne, x)) return false;
    [liste, ohne, e] = [neueListe, neuesOhne, x];
    return true;
  };
  for (const i of weg) versuche(liste, ohne.filter((q) => q !== i));
  const teile = [...new Set(liste.map((c) => c.i))];
  for (const i of teile) if (liste.filter((c) => c.i === i).length > 1) versuche(liste.filter((c) => c.i !== i));
  for (const c of [...liste].sort((p, q) => (q.wer === "von" || q.wer === "bis") - (p.wer === "von" || p.wer === "bis"))) versuche(liste.filter((q) => q !== c));
  // Rampe an der Kurve: Vielleicht geht es auch von der Stelle aus, an der P schon liegt
  if (bau.tang && liste.some((c) => c.i === "g" && c.wer === "x0")) {
    const m = lage.kurve.s(bau.tang.x0),
      andere = liste.filter((c) => c.i !== "g" || c.wer === "bis"),
      c = { i: "g", wer: "m", nach: m };
    if (gleich(m * 4, Math.round(m * 4)) && Math.abs(m) <= 4) versuche(gleich(m, bau.tang.m) ? andere : [...andere, c]);
  }
  const ziel = baue(liste, ohne);
  return { ziel, aendern: liste, neu: neue(ziel), weg: ohne, e, jetzt };
}

/** Bereich um den Zielwert, in dem die Bahn aufgeht, wenn alles andere stimmt: [kleinster, größter] */
export function spielraum(lage, ziel, i, wer, hoechstens = 4) {
  const [st] = bereich(lage, ziel, i, wer),
    mitte = lies(ziel, i, wer);
  return [-1, 1].map((r) => {
    let gut = mitte;
    for (let k = 1; k <= hoechstens; k++) {
      const c = { i, wer, nach: rund(mitte + r * k * st) };
      if (!erlaubt(lage, ziel, c) || !rolle(lage, setze(ziel, [c])).alle) break;
      gut = c.nach;
    }
    return gut;
  });
}
