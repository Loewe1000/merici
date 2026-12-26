// Gedachte Kinder, nur für Tests und Messungen: Jedes sieht nur, was ein Kind sehen kann.
import { ausgang, eindeutig, fahre, fehlen, ladungen, neuePartie, paare, planeWeiter, schonGefahren } from "./regeln.js";

const frei = (p) => ladungen(p.lage.korb).filter(([r, b]) => schonGefahren(p, r, b) < 0);
const naechste = (liste, wert) => liste.reduce((a, l) => (a === null || wert(l) < wert(a) ? l : a), null);
/** beste Ladung, wenn man die Gewichte (x, y) glaubt; gemischt bei Gleichstand */
function fuer(p, x, y, z) {
  const L = z.mische(frei(p));
  return naechste(L, ([r, b]) => Math.min(...p.offen.map((g) => Math.abs(g - r * x - b * y))));
}
export const KINDER = {
  /** irgendeine Ladung */
  raet: (p, z) => z.wahl(frei(p)),
  /** hält alle Monster für gleich schwer und teilt die Tiefe durch die Anzahl */
  gleich(p, z) {
    const f = p.gefahren;
    if (!f.length) return z.wahl(frei(p));
    const m = f.reduce((s, q) => s + q.d, 0) / f.reduce((s, q) => s + q.r + q.b, 0);
    return fuer(p, p.lage.kennt ? p.lage.x : m, m, z);
  },
  /** tastet sich heran: nimmt von der nächsten Fahrt aus ein Monster dazu oder weg */
  tastet(p, z) {
    if (!p.gefahren.length) return z.wahl(frei(p));
    let best = null;
    for (const f of p.gefahren) for (const g of p.offen) if (!best || Math.abs(g - f.d) < Math.abs(best.g - best.f.d)) best = { f, g };
    const s = Math.sign(best.g - best.f.d),
      L = frei(p).filter(([r, b]) => Math.abs(r - best.f.r) + Math.abs(b - best.f.b) <= 2 && Math.sign(r + b - best.f.r - best.f.b) === s);
    return L.length ? z.wahl(L) : z.wahl(frei(p));
  },
  /** misst mit irgendeiner anderen Mischung, bis beide Gewichte klar sind, und rechnet dann richtig */
  rechnet(p, z) {
    if (eindeutig(p)) return fuer(p, p.lage.x, p.lage.y, z);
    const L = frei(p).filter(([r, b]) => r + b <= 5 && !p.gefahren.some((f) => f.r * b === f.b * r));
    return z.wahl(L.length ? L : frei(p));
  },
  /** wie „rechnet“, aber jede vierte Rechnung geht um 1 daneben */
  verrechnet(p, z) {
    if (!eindeutig(p)) return KINDER.rechnet(p, z);
    const dx = z.zahl() < 0.25 ? z.wahl([-1, 1]) : 0;
    return fuer(p, p.lage.x + dx, p.lage.y, z);
  },
  /** wählt jede Fahrt so, dass sie bei den noch möglichen Gewichten am ehesten Gold trifft oder Neues verrät */
  plant(p, z) {
    const K = paare(p);
    if (K.length > 30) {
      // Beginn ohne Marke: kleine Ladung, die über alle Gewichte am häufigsten auf Gold liegt
      const L = z.mische(frei(p));
      return naechste(L, ([r, b]) => -K.filter(([x, y]) => p.offen.includes(r * x + b * y)).length);
    }
    const w = planeWeiter(p);
    return w.r ? [w.r, w.b] : KINDER.rechnet(p, z);
  },
};
export function spiele(lage, kind, z) {
  const p = neuePartie(lage);
  while (!ausgang(p)) fahre(p, ...KINDER[kind](p, z));
  return { sieg: ausgang(p) === "sieg", gold: p.geholt.length, fehlt: fehlen(p) };
}
