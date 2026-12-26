// Gedachte Kinder für Test und Messung, nicht Teil des Spiels.
import { wuerfel } from "../../spielwerk/zufall.js";
import { PLAETZE, WEITEN, antwort, baueLage, bester, flachstes, flugzeit, freie, reichweite, schlage } from "./regeln.js";

const naechste = (lage, q) => Math.min(...lage.krabben.map((k) => Math.abs(k.x - q))),
  geht = (lage) => WEITEN.filter((q) => flachstes(lage.von, q, lage.netz) !== null),
  /** so weit weg wie möglich von der nächsten Krabbe */
  weit = (lage, z, liste = geht(lage)) => {
    const m = Math.max(...liste.map((q) => naechste(lage, q)));
    return z.wahl(liste.filter((q) => naechste(lage, q) === m));
  },
  hundertstel = (x) => -Math.min(0.99, Math.max(0.01, Math.round(x * 100) / 100));

/** Schlag eines Kindes: (lage, z, gedaechtnis) → { nach, a } */
export const KINDER = {
  raet: (l, z) => ({ nach: z.wahl(WEITEN), a: -z.ganz(1, 30) / 100 }),
  // guter Platz, Höhe nach Gefühl
  auge: (l, z) => {
    const nach = weit(l, z, WEITEN);
    return { nach, a: hundertstel((l.netz / Math.abs(l.von * nach)) * (0.6 + 0.9 * z.zahl())) };
  },
  // dreht a nach dem letzten Ergebnis: Netz → steiler, erreicht → flacher
  dreht: (l, z, g) => {
    g.a ??= 0.1;
    if (g.art === "netz") g.a += 0.03;
    if (g.art === "da") g.a = Math.max(0.02, g.a - 0.03);
    return { nach: weit(l, z, WEITEN), a: hundertstel(g.a) };
  },
  fest08: (l, z) => ({ nach: weit(l, z, WEITEN), a: -0.08 }),
  fest12: (l, z) => ({ nach: weit(l, z, WEITEN), a: -0.12 }),
  fest20: (l, z) => ({ nach: weit(l, z, WEITEN), a: -0.2 }),
  // Fehlvorstellung: Der Scheitel muss so hoch sein wie das Netz
  scheitel: (l, z) => {
    const nach = weit(l, z);
    return { nach, a: hundertstel(Math.ceil((400 * l.netz) / (nach - l.von) ** 2 - 1e-9) / 100) };
  },
  // rechnet das flachste a, Platz egal
  irgendwo: (l, z) => {
    const nach = z.wahl(geht(l));
    return { nach, a: flachstes(l.von, nach, l.netz) };
  },
  // rechnet, spielt weit weg von allen Krabben
  rechnet: (l, z) => {
    const nach = weit(l, z);
    return { nach, a: flachstes(l.von, nach, l.netz) };
  },
  // rechnet und achtet darauf, welche Krabbe schneller ist
  achtet: (l, z) => {
    const luft = (q) => {
      const zeit = 1.5;
      return Math.min(...l.krabben.map((k) => Math.abs(k.x - q) - reichweite(k, zeit).ganz));
    };
    const liste = geht(l),
      m = Math.max(...liste.map(luft)),
      nach = z.wahl(liste.filter((q) => luft(q) === m));
    return { nach, a: flachstes(l.von, nach, l.netz) };
  },
  // Faustregel des Spiels: 4 m weg von der kleinen, 2 m weg von der großen
  zaehlt: (l, z) => {
    const luft = (q) => Math.min(...l.krabben.map((k) => Math.abs(k.x - q) - (k.v > 1 ? 4 : 2))),
      liste = geht(l),
      m = Math.min(0, Math.max(...liste.map(luft))),
      nach = z.wahl(liste.filter((q) => luft(q) >= m));
    return { nach, a: flachstes(l.von, nach, l.netz) };
  },
  plant: (l, z, g) => bester(l, 2, g.klug),
};
/** Stufe 3: Findet das Kind die Landestelle? */
const NIMMT_AN = { raet: 1 / 7, auge: 1 / 4, dreht: 1 / 4, fest08: 1 / 4, fest12: 1 / 4, fest20: 1 / 4 };

/** Ein ganzer Satz. { sieg, punkte: [Robbe, Krabben], schlaege, wechsel } */
export function spieleSatz(level, name, saat, { ab = 0 } = {}) {
  const z = wuerfel(saat),
    kind = KINDER[name],
    g = { klug: !!level.klug },
    p = [0, 0];
  let schlaege = 0,
    nr = ab;
  for (; Math.max(...p) < level.bis; nr++) {
    let lage = baueLage(level, nr),
      aus = null;
    for (let i = 0; aus === null && i < 30; i++) {
      if (level.form && z.zahl() > (NIMMT_AN[name] ?? 1)) {
        aus = 1;
        break;
      }
      const { nach, a } = kind(lage, z, g),
        s = schlage(lage, a, nach);
      schlaege++;
      g.art = s.art;
      if (s.art === "hecht") lage = antwort(lage, s, z, level.klug).lage;
      else aus = s.art === "frei" ? 0 : 1;
    }
    p[aus ?? 1]++;
  }
  return { sieg: p[0] > p[1], punkte: p, schlaege, wechsel: nr - ab };
}
export { PLAETZE, flugzeit, freie };
