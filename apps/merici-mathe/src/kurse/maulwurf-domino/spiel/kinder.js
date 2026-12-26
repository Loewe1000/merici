// Gedachte Kinder: So spielen sie, damit sich messen lässt, wie viel Rechnen und Planen in einem Level bringt.
import { wuerfel } from "../../spielwerk/zufall.js";
import * as R from "./regeln.js";
import { irrtum, ungefaehr, wert } from "./thema.js";

const alle = (p) => p.hand.ich.flatMap((i) => R.SEITEN.map((seite) => ({ i, seite })));
const passtNach = (f) => (p) => alle(p).filter((z) => p.steine[z.i].some((t) => f(t) === f(R.ende(p, z.seite))));
/** Zug eines Kindes: { i, seite } oder null (passt). weg: in diesem Zug schon vergeblich versucht, name: Fehlvorstellung aus dem Thema */
export const KINDER = {
  /** probiert irgendetwas, höchstens drei Mal je Zug */
  raet: (p, w, weg) => (weg.length > 2 ? null : w.wahl(alle(p).filter((z) => !weg.some((x) => x.i === z.i && x.seite === z.seite))) ?? null),
  /** legt nur an, was gleich aussieht, sonst passt es */
  gleich: (p, w) => w.wahl(passtNach((t) => t)(p)) ?? null,
  /** rechnet nie, legt nur an, was schon als gleich zu sehen war, auch in früheren Partien, sonst passt es */
  merkt: (p, w, weg, buch) => w.wahl(passtNach(buch.wert)(p)) ?? null,
  /** wie merkt, probiert aber einen Stein aus, bevor es passt */
  merktUndRaet: (p, w, weg, buch) => w.wahl(passtNach(buch.wert)(p)) ??
    (weg.length ? null : w.wahl(alle(p))) ?? null,
  /** Fehlvorstellung aus dem Thema, „irrt“ ist die erste, „irrt:name“ eine bestimmte */
  irrt: (p, w, weg, buch, name) =>
    w.wahl(passtNach((t) => irrtum(t, name))(p).filter((z) => !weg.some((x) => x.i === z.i && x.seite === z.seite))) ?? null,
  /** schätzt auf eine halbe Einheit genau */
  schaetzt: (p, w, weg) => w.wahl(alle(p).filter((z) => !weg.some((x) => x.i === z.i && x.seite === z.seite)
    && p.steine[z.i].some((t) => Math.abs(ungefaehr(t) - ungefaehr(R.ende(p, z.seite))) < 0.5))) ?? null,
  /** rechnet richtig, wählt aber ohne Plan */
  rechnet: (p, w) => w.wahl(R.zuege(p)) ?? null,
  /** rechnet, übersieht aber jede vierte passende Hälfte. Nach einem Irrtum sieht es genauer hin */
  uebersieht: (p, w, weg) => w.wahl(R.zuege(p).filter(() => w.zahl() > (weg.length ? 0 : 0.25))) ?? null,
  /** rechnet und hält sich selbst möglichst viele Wege offen */
  ordnet: (p, w) => R.vorausschau(p, w, 0),
  /** wie ordnet, legt außerdem Werte hin, bei denen der Maulwurf gepasst hat */
  schliesst: (p, w) => R.vorausschau(p, w, 2.5),
  /** rechnet und lässt dem Maulwurf wenig übrig */
  sperrt: (p, w) => denke(p, w, (q) => zahl(q, "ich") - 1.5 * zahl(q, "er")),
  /** spielt bestmöglich mit Blick auf alle Steine */
  plant: (p) => R.bester(p)[0] ?? null,
};
const zahl = (p, wer) => new Set(R.zuege(p, wer).map((z) => z.i)).size;
function denke(p, w, gut) {
  let best = null;
  for (const z of w.mische(R.zuege(p))) {
    const q = R.kopie(p);
    R.lege(q, z.i, z.seite);
    const g = q.fertig ? 99 : gut(q);
    if (!best || g > best.g) best = { z, g };
  }
  return best?.z ?? null;
}
/** Gedächtnis ohne Rechnen: umfang ist die Zahl der Terme, die es behält. Fertige Terme wie 2√3 oder 3/4 kennt es */
export function buch(umfang = 99) {
  const m = new Map();
  return {
    wert: (t) => m.get(t) ?? (wert(t) === t ? t : "?" + t),
    lerne(...terme) {
      for (const t of terme) {
        m.delete(t);
        m.set(t, wert(t));
        if (m.size > umfang) m.delete(m.keys().next().value);
      }
    },
  };
}
/** Eine ganze Partie. → { sieg, zuege, reihe, fehler, wahl (Anteil der Züge mit mindestens zwei Möglichkeiten) } */
export function partie(level, lage, kind, saat, b = buch()) {
  const [art, name] = kind.split(":"),
    p = R.neuePartie(lage),
    w = wuerfel(saat),
    lege = (z) => {
      const an = R.ende(p, z.seite),
        e = R.lege(p, z.i, z.seite);
      b.lerne(an, ...(e.ok ? [p.steine[z.i][e.haelfte]] : p.steine[z.i])); // das zeigt das Spiel danach
      return e;
    };
  let fehler = 0, eigene = 0, wahl = 0, gepasst = 0, irrtum = 0;
  for (let runde = 0; !p.fertig && runde < 200; runde++) {
    if (p.dran === "er") {
      const z = R.maulwurfZug(p, level.maulwurf, level.saat ?? lage.saat ?? saat);
      if (z) lege(z);
      else R.passe(p);
      continue;
    }
    const weg = [];
    eigene++;
    if (R.zuege(p).length > 1) wahl++;
    while (p.dran === "ich" && !p.fertig) {
      const z = KINDER[art](p, w, weg, b, name);
      if (!z) {
        gepasst++;
        if (R.passe(p).gezogen !== null) (irrtum++, weg.push({}));
      } else if (!lege(z).ok) (fehler++, weg.push(z));
    }
  }
  return { sieg: p.fertig?.sieger === "ich", grund: p.fertig?.grund, p, eigene, reihe: p.reihe.length, fehler, irrtum, wahl: wahl / eigene, gepasst };
}
export function quote(level, lage, kind, n = 200) {
  let s = 0;
  for (let i = 0; i < n; i++) s += partie(level, typeof lage === "function" ? lage(i) : lage, kind, i + 1).sieg;
  return s / n;
}
/** Anteil der Kinder ohne Mathematik, die in der ersten und bis zur dritten Partie einmal gewinnen. lage(nr, kind): nr 0 bis 2 */
export function dreiVersuche(level, lage, kind, n = 200, umfang = 99) {
  const aus = [0, 0];
  for (let i = 0; i < n; i++) {
    const b = buch(umfang);
    for (let j = 0; j < 3; j++)
      if (partie(level, lage(j, i), kind, i * 31 + j + 1, b).sieg) {
        aus[1]++;
        if (!j) aus[0]++;
        break;
      }
  }
  return aus.map((x) => x / n);
}
