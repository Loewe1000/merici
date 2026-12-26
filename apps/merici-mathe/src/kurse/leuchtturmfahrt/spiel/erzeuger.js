// Neue Lagen: zufällig hinlegen, dann einzelne Dinge verschieben, bis die Nacht mehrere gute Fahrten, Köder und wenig Leerlauf hat.
import { wuerfel } from "../../spielwerk/zufall.js";
import { FELD, LAND, abstand, besteKette, bestes, fahrt, gleich, zuege } from "./regeln.js";

const alle = (n) => Array.from({ length: n }, (_, i) => i),
  reihe = (t) => [...t].sort((a, b) => a - b).join();

// ---------- Wie viel Auswahl eine Lage lässt
/** Geht dieses Stück haarscharf an einer Flasche vorbei oder schrammt es am Land entlang? */
function eng(lage, t) {
  const l = abstand(t.von, t.bis) || 1,
    d = [(t.bis[0] - t.von[0]) / l, (t.bis[1] - t.von[1]) / l],
    zu = (q) => [(q[0] - t.von[0]) * d[0] + (q[1] - t.von[1]) * d[1], Math.abs((q[0] - t.von[0]) * d[1] - (q[1] - t.von[1]) * d[0])];
  return {
    streift: lage.flaschen.some((q) => (([s, quer]) => s > 0 && s < l && quer > 1e-6 && quer < 0.2)(zu(q))),
    schrammt: [...lage.inseln, ...lage.felsen].some((q) => (([s, quer]) => s > 0 && s < l + 0.8 && Math.abs(quer - LAND) < 0.06)(zu(q))),
  };
}
/** Wie gut eine Fahrt nach Augenmaß aussieht: Flaschen, zu denen beide Türme ungefähr gleich weit weg sind, zählen anteilig */
function blick(lage, tuerme, teile) {
  return lage.flaschen.reduce((s, q) => {
    const t = teile.find((t) => {
      const l = abstand(t.von, t.bis) || 1,
        p = ((q[0] - t.von[0]) * (t.bis[0] - t.von[0]) + (q[1] - t.von[1]) * (t.bis[1] - t.von[1])) / l;
      return p > -0.5 && p < l + 0.5;
    });
    if (!t) return s;
    const [a, b] = t.paar.map((k) => abstand(q, lage.inseln[tuerme[k]]));
    return s + Math.exp(-(((a - b) / (0.35 + 0.1 * (a + b))) ** 2));
  }, 0);
}
/**
 * Was die erste Fahrt hergibt. Gezählt werden Aufstellungen (Mengen von Inseln, an der Gabelung die bessere Seite):
 * alle, siege (Ziel mit bester Fortsetzung noch erreichbar), beste (Bestwert), knapp (eine Flasche zu wenig), leer (keine einzige Flasche),
 * koeder (sehen nach Augenmaß fast so gut aus wie die beste, verfehlen aber das Ziel), wege (verschiedene Beute unter den Siegen),
 * streif (Anteil der Fahrten, die weniger als 0,2 Kästchen an einer Flasche vorbeigehen),
 * kippe (gute Fahrten, bei denen das passiert oder die fast an Land schrammen),
 * geradeaus (gute Fahrten, bei denen die Gabelung kaum etwas bringt)
 */
export function auswahl(lage) {
  const F = alle(lage.flaschen.length),
    liste = zuege(lage, lage.fahrten[0], F),
    m = new Map();
  let streif = 0,
    kippe = 0,
    geradeaus = 0;
  for (const x of liste) {
    const frei = F.filter((i) => !x.fang.includes(i)),
      dann = lage.fahrten[1],
      wert = x.fang.length + (!dann ? 0 : dann.art === "kette" ? besteKette(lage, frei) : bestes(lage, 1, frei, x.tuerme).wert),
      name = reihe(x.tuerme),
      f = fahrt(lage, x.tuerme),
      teile = [...f.teile, ...(f.gabel ? [f.gabel.wahl[x.zweig]] : [])],
      e = teile.map((t) => eng(lage, t));
    if (!(m.get(name)?.wert >= wert)) m.set(name, { wert, fang: x.fang, blick: blick(lage, x.tuerme, teile) });
    streif += e.some((x) => x.streift);
    if (f.gabel && x.fang.length > 3 && f.gabel.wahl[x.zweig].fang.length < 2) geradeaus++;
    if (x.fang.length > 2) kippe += e.some((x) => x.streift || x.schrammt);
  }
  const w = [...m.values()],
    best = Math.max(0, ...w.map((x) => x.wert)),
    ziel = lage.ziel ?? best - 1,
    zahl = (tu) => w.filter(tu).length,
    schein = Math.max(0, ...w.filter((x) => x.wert >= ziel).map((x) => x.blick));
  return { best, alle: w.length, siege: zahl((x) => x.wert >= ziel), beste: zahl((x) => x.wert === best), knapp: zahl((x) => x.wert === ziel - 1),
    koeder: zahl((x) => x.wert < ziel && x.blick > schein - 0.35),
    leer: zahl((x) => !x.fang.length), wege: new Set(w.filter((x) => x.wert >= ziel).map((x) => reihe(x.fang))).size,
    streif: streif / liste.length, kippe, geradeaus };
}

// ---------- Platz auf dem Meer
/** Der Turm auf einer Insel ragt nach oben, hochkant nach rechts: dort läge eine Flasche verdeckt */
const verdeckt = (insel, q) => gleich([insel[0], insel[1] + 1], q) || gleich([insel[0] + 1, insel[1]], q),
  /** Abstände, die zwei Dinge voneinander halten */
  PLATZ = {
    inseln: { inseln: 2, felsen: 1.5, flaschen: 1 },
    felsen: { inseln: 1.5, felsen: 2, flaschen: 1.3 },
    flaschen: { inseln: 1, felsen: 1.3, flaschen: 1 },
  };
/** Passt q als Nummer j der Art dorthin? Am rechten und oberen Rand steht keine Insel, der Turm ragte sonst in die Kopfzeile */
function passt(lage, art, q, j = -1) {
  if (q[0] < 0 || q[1] < 0 || q[0] > FELD.b || q[1] > FELD.h || q[0] + q[1] < 2) return false; // unten links ist der Hafen
  if (art === "inseln" && (q[0] < 1 || q[0] > FELD.b - 1 || q[1] > FELD.h - 1)) return false;
  if (art === "flaschen" && lage.inseln.some((i) => verdeckt(i, q))) return false;
  if (art === "inseln" && lage.flaschen.some((f) => verdeckt(q, f))) return false;
  return ["inseln", "felsen", "flaschen"].every((a) => lage[a].every((x, i) => (a === art && i === j) || abstand(x, q) >= PLATZ[art][a] - 1e-9));
}

/** Wie weit eine Lage von den Wünschen weg ist, 0 = gut */
export function mangel(lage, v) {
  const a = auswahl(lage),
    h = (x, von, bis = 99) => (x < von ? von - x : Math.max(0, x - bis)),
    viertel = [0, 0, 0, 0];
  for (const q of [...lage.flaschen, ...lage.inseln]) viertel[(q[0] > 5.5 ? 1 : 0) + (q[1] > 3.5 ? 2 : 0)]++;
  let dicht = 0,
    linie = 0;
  lage.flaschen.forEach((p, i) => lage.flaschen.forEach((q, j) => (dicht += j < i && abstand(p, q) < 1.1)));
  for (const k of [0, 1]) for (let x = 0; x <= FELD.b; x++) linie += Math.max(0, lage.inseln.filter((q) => q[k] === x).length - 2);
  return 1.5 * h(a.best, ...v.best) + 0.7 * h(a.siege, ...v.siege) + 0.6 * h(a.wege, 2) + 0.5 * h(a.beste, 1, v.umzug ? 2 : 1)
    + 0.3 * h(a.knapp, 3) + 0.25 * h(a.koeder, v.fahrten[0].tuerme === 3 ? 4 : 3) + 4 * h(a.leer / a.alle, 0, 0.45)
    + 5 * h(a.streif, 0, 0.1) + 0.5 * Math.min(2, a.kippe + a.geradeaus) + 0.25 * h(dicht, 0, 3) + 0.4 * h(linie, 0, 1)
    + 0.3 * h(Math.min(...viertel), 3);
}

export const T2 = { art: "tuerme", tuerme: 2 },
  T3 = { art: "tuerme", tuerme: 3 },
  KETTE = { art: "kette" },
  /** Vorgaben für neue Nächte, mit Aufgabe */
  NAECHTE = [
    { fahrten: [T3], inseln: 7, flaschen: 11, felsen: 1, best: [5, 6], siege: [2, 4], zirkel: 3, text: "Drei Türme, eine Fahrt" },
    { fahrten: [T2, { ...T2, umsetzen: true }], inseln: 7, flaschen: 11, felsen: 1, best: [6, 7], siege: [3, 6], umzug: true, zirkel: 4,
      text: "Zwei Fahrten, dazwischen setzt du einen Turm um" },
    { fahrten: [T2, KETTE], inseln: 7, flaschen: 11, felsen: 1, best: [7, 8], siege: [3, 7], zirkel: 4,
      text: "Erst zwischen zwei Türmen, dann an der Kette" },
    { fahrten: [T3, KETTE], inseln: 7, flaschen: 12, felsen: 1, best: [8, 10], siege: [3, 9], zirkel: 4,
      text: "Erst mit drei Türmen, dann an der Kette" },
  ];
/** Eine Lage zur Saat: höchstens so viele Schritte, dann das Beste bisher. → { lage, rest (was noch fehlt) } */
function suche(saat, v, schritte) {
  const z = wuerfel(saat),
    irgendwo = () => [z.ganz(0, FELD.b), z.ganz(0, FELD.h)];
  let l;
  do {
    l = { inseln: [], felsen: [], flaschen: [], fahrten: v.fahrten };
    for (const [art, n] of [["inseln", v.inseln], ["felsen", v.felsen], ["flaschen", v.flaschen]])
      for (let i = 0; i < 300 && l[art].length < n; i++) {
        const q = irgendwo();
        if (passt(l, art, q)) l[art].push(q);
      }
  } while (l.flaschen.length < v.flaschen || l.felsen.length < v.felsen || l.inseln.length < v.inseln);
  let rest = mangel(l, v);
  for (let i = 0; i < schritte && rest > 0.01; i++) {
    const art = z.wahl(["inseln", "flaschen", "flaschen", "felsen"]),
      j = z.ganz(0, l[art].length - 1),
      alt = l[art][j],
      q = z.zahl() < 0.4 ? [alt[0] + z.ganz(-1, 1), alt[1] + z.ganz(-1, 1)] : irgendwo();
    if (gleich(q, alt) || !passt(l, art, q, j)) continue;
    const neu = { ...l, [art]: l[art].map((x, k) => (k === j ? q : x)) },
      m = mangel(neu, v);
    if (m <= rest + 0.12 * (1 - i / schritte) * z.zahl()) (l = neu), (rest = m);
  }
  return { lage: l, rest };
}
/** Zufallslage zur Saat, die Saat bestimmt auch die Art der Nacht */
export function neueNacht(saat) {
  const v = NAECHTE[(saat >>> 0) % NAECHTE.length];
  let gut = null;
  for (let i = 0; i < 3 && !(gut?.rest < 0.5); i++) {
    const x = suche((saat + i * 104729) | 0, v, 1100);
    if (!gut || x.rest < gut.rest) gut = x;
  }
  const best = bestes(gut.lage).wert,
    ziel = best - 1;
  return { ...gut.lage, best, ziel, zirkel: v.zirkel, text: `${v.text}: Hol mindestens ${ziel} Flaschen.` };
}
