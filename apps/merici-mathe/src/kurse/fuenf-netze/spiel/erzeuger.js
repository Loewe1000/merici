// „Neue Nacht“: wählt eine der geprüften Lagen aus naechte.js und spiegelt sie zufällig.
import { wuerfel } from "../../spielwerk/zufall.js";
import { NAECHTE } from "./naechte.js";
import { ordne } from "./regeln.js";

const ART = { q: "quadrat", e: "rechteck", r: "raute", p: "parallelogramm", d: "drachen" };
/** Eine Zeile aus naechte.js lesen, siehe dort. v: { feld, netze } */
export function nacht(zeile, v) {
  const [ziel, pfeile, wuermer, igel, versteckt, muster] = zeile.split(" "),
    zu = (t, n) => Array.from({ length: t.length / n }, (_, i) => [...t.slice(i * n, i * n + n)].map(Number));
  return {
    feld: v.feld,
    netze: v.netze,
    ziel: +ziel,
    wuermer: zu(wuermer, 3),
    igel: zu(igel, 2),
    versteckt: zu(versteckt, 2),
    pfeile: zu(pfeile, 2).map(([x, y]) => [[x - 5, y - 5], [5 - x, 5 - y]]),
    muster: Array.from({ length: muster.length / 9 }, (_, i) => muster.slice(i * 9, i * 9 + 9))
      .map((t) => ({ art: ART[t[0]], ecken: zu(t.slice(1), 2) })),
  };
}
/** Lage an der senkrechten oder waagerechten Mitte des Felds spiegeln, samt Pfeilen */
export function spiegele(lage, quer, hoch) {
  const [X, Y] = lage.feld, p = ([x, y, ...rest]) => [quer ? X - x : x, hoch ? Y - y : y, ...rest],
    v = ([x, y]) => [(quer ? -x : x) + 0, (hoch ? -y : y) + 0];
  return { ...lage, wuermer: lage.wuermer.map(p), igel: lage.igel.map(p), versteckt: lage.versteckt.map(p), pfeile: lage.pfeile.map((l) => l.map(v)),
    muster: lage.muster.map((m) => ({ ...m, ecken: ordne(m.ecken.map(p)) })) };
}
export function neueLage(saat, v) {
  const w = wuerfel(saat);
  return spiegele(nacht(w.wahl(NAECHTE), v), w.zahl() < 0.5, w.zahl() < 0.5);
}
