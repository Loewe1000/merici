// Regeln von „Strandduell“, ohne DOM und Szene. Der Sand ist die x-Achse, das Netz steht bei x = 0 auf der y-Achse.
// Die Robbe hat x < 0, die Krabben haben x > 0. Ein Ball: { a (< 0), von, nach }, y = a · (x − von) · (x − nach).
// Die Kurve ist die Unterseite des Balls.
import { wuerfel } from "../../spielwerk/zufall.js";

export const FELD = 8; // so weit reicht das Feld nach beiden Seiten
export const HECHT = 1; // so weit wirft sich eine Krabbe nach dem Laufen noch
export const WEITEN = [1, 2, 3, 4, 5, 6, 7, 8];
export const PLAETZE = [-8, -7, -6, -5, -4, -3, -2];
const rund = (x, s = 100) => Math.round(x * s) / s,
  GLATT = [0.05, 0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.8]; // so fliegen die Bälle der Krabben, damit ihre Terme freundlich sind

export const hoehe = (b, x) => rund(b.a * (x - b.von) * (x - b.nach), 1e6);
export const amNetz = (b) => rund(hoehe(b, 0));
export const scheitel = (b) => ({ x: (b.von + b.nach) / 2, y: rund(hoehe(b, (b.von + b.nach) / 2), 1e4) });
/** Flugzeit in s, auf Zehntel: hängt nur von der Höhe des Scheitels ab (Fall mit 10 m/s²) */
export const flugzeit = (b) => rund(2 * Math.sqrt((2 * scheitel(b).y) / 10), 10);
/** flachstes a in Hundertsteln, mit dem der Ball über das Netz kommt, null: dafür müsste a unter −0,99 liegen */
export function flachstes(von, nach, netz) {
  const n = Math.ceil((netz / Math.abs(von * nach)) * 100 - 1e-9);
  return n > 99 ? null : -n / 100;
}
/** Was eine Krabbe in der Flugzeit schafft: lauf und dazu der Hechtsprung */
export const reichweite = (krabbe, zeit) => {
  const lauf = rund(krabbe.v * zeit);
  return { lauf, ganz: rund(lauf + HECHT) };
};

/**
 * Schlag der Robbe. art: „netz“ (Punkt für die Krabben), „frei“ (keine kommt hin, Punkt für die Robbe),
 * „hecht“ (gerade noch, der Ball kommt zurück), „da“ (sie steht rechtzeitig da und schmettert, Punkt für die Krabben)
 */
export function schlage({ von, krabben, netz }, a, nach) {
  const ball = { a, von, nach },
    zeit = flugzeit(ball),
    y0 = amNetz(ball),
    weiten = krabben.map((k) => ({ ...reichweite(k, zeit), weg: Math.abs(nach - k.x) }));
  let wer = 0;
  weiten.forEach((w, i) => w.lauf - w.weg > weiten[wer].lauf - weiten[wer].weg && (wer = i));
  const w = weiten[wer],
    art = y0 < netz - 1e-9 ? "netz" : w.weg <= w.lauf ? "da" : w.weg <= w.ganz ? "hecht" : "frei";
  return { art, ball, zeit, y0, luft: rund(y0 - netz), scheitel: scheitel(ball), weiten, wer };
}

/** Ball einer Krabbe von x = von nach x = nach: der flachste mit glattem a, der über das Netz kommt */
export function krabbenball(von, nach, netz) {
  const g = GLATT.find((a) => a * Math.abs(von * nach) >= netz - 1e-9);
  return g ? { a: -g, von, nach } : null;
}
const ziele = (von, netz) => PLAETZE.filter((p) => krabbenball(von, p, netz));
/** Gibt es einen Schlag, bei dem keine Krabbe rechtzeitig dasteht? */
export const spielbar = (lage) => WEITEN.some((q) => {
  const a = flachstes(lage.von, q, lage.netz);
  return a !== null && schlage(lage, a, q).art !== "da";
});
/** Wohin der Ball nach dem Hechtsprung kommen darf: woanders hin und nie so, dass jeder Schlag verliert */
export function antworten(lage, s) {
  const neu = nachHecht(lage, s);
  return ziele(s.ball.nach, lage.netz).filter((p) => p !== lage.von && spielbar({ ...neu, von: p }));
}

/** Bester Schlag aus dieser Lage: { nach, a, wert }, wert = Aussicht auf den Punkt */
export function bester(lage, tiefe = 2, klug = false) {
  let best = null;
  for (const nach of WEITEN) {
    const a = flachstes(lage.von, nach, lage.netz);
    if (a === null) continue;
    const s = schlage(lage, a, nach),
      frei = s.weiten.reduce((m, w) => Math.min(m, w.weg - w.ganz), 99);
    let wert = s.art === "frei" ? 1 : 0;
    if (s.art === "hecht") {
      const danach = nachHecht(lage, s);
      wert = 0.3;
      if (tiefe > 1) {
        const w = antworten(lage, s).map((p) => bester({ ...danach, von: p }, tiefe - 1, klug)?.wert ?? 0);
        wert = 0.98 * (klug ? Math.min(...w) : w.reduce((x, y) => x + y, 0) / w.length);
      }
    }
    if (!best || wert > best.wert + 1e-9 || (Math.abs(wert - best.wert) < 1e-9 && frei > best.frei)) best = { nach, a, wert, frei, art: s.art };
  }
  return best;
}
export const nachHecht = (lage, s) => ({ ...lage, krabben: lage.krabben.map((k, i) => (i === s.wer ? { ...k, x: s.ball.nach } : k)) });

/** Wohin die Krabbe nach dem Hechtsprung spielt. klug: dorthin, wo es für die Robbe am schwersten wird. form: Schreibweise ihres Terms */
export function antwort(lage, s, z, klug = false, form = null) {
  const neu = nachHecht(lage, s),
    von = s.ball.nach;
  let l = antworten(lage, s),
    schoen = form ? l.filter((p) => glatt(krabbenball(von, p, lage.netz), form)) : l;
  if (schoen.length) l = schoen;
  if (klug) {
    const w = l.map((p) => bester({ ...neu, von: p }, 1)?.wert ?? 0),
      m = Math.min(...w);
    l = l.filter((_, i) => w[i] === m);
  }
  const p = z.wahl(l);
  return { lage: { ...neu, von: p }, ball: krabbenball(von, p, lage.netz) };
}

// ---------- Term des Balls einer Krabbe ----------
export const FORMEN = ["faktor", "scheitel", "allgemein"];
/** Zahlen für die Schreibweise: allgemein y = a x² + b x + c, scheitel y = a (x − d)² + e */
export function zahlen(b) {
  const s = scheitel(b);
  return { a: b.a, b: rund(-b.a * (b.von + b.nach), 1e4), c: rund(b.a * b.von * b.nach, 1e4), d: s.x, e: s.y };
}
/**
 * Die zwei Klammern eines Terms: { vor, klammern: [{ k, x, um }] } für vor · (k·x − k·x₀) · …, um dreht die Klammer um: (x₀ − x).
 * art 0: (x − 3) · (x + 4), 1: (x − 3) · (2x + 8), 2: (3 − x) · (2x + 8). Der Faktor k steht an der Landestelle, sie ist dann nicht abzulesen.
 */
export function klammern(ball, art = 0) {
  const n = Math.round(-ball.a * 100),
    moeglich = [2, 3, 4, 5].filter((k) => n % k === 0),
    lockt = moeglich.find((q) => q * Math.abs(ball.nach) <= FELD), // bei 2x + 8 liegt auch −8 noch im Feld
    k = art ? (lockt ?? moeglich[art % moeglich.length] ?? 1) : 1,
    ab = { k: 1, x: ball.von, um: art === 2 },
    an = { k, x: ball.nach, um: false };
  return { vor: rund(((art === 2 ? 1 : -1) * n) / k / 100, 1e4), klammern: n % 2 ? [an, ab] : [ab, an] };
}
/** Ist der Term dieser Form angenehm zu lesen? */
export function glatt(ball, form) {
  const { b, c, d, e } = zahlen(ball),
    stellen = (x, n) => Math.abs(x * 10 ** n - Math.round(x * 10 ** n)) < 1e-9;
  if (form === "scheitel") return Number.isInteger(d) && stellen(e, 2);
  return form === "faktor" || (stellen(b, 1) && stellen(c, 1));
}

// ---------- Satz ----------
/** Lage aus den Leveldaten: [von, Krabbe 1, Krabbe 2] */
export function baueLage(level, nr) {
  const [von, ...x] = level.lagen[nr % level.lagen.length],
    netz = Array.isArray(level.netz) ? level.netz[nr % level.netz.length] : level.netz;
  return { von, netz, krabben: x.map((q, i) => ({ x: q, v: level.krabben[i] })) };
}
/**
 * Wer den Ballwechsel eröffnet: abwechselnd, aber nur, wenn ihr Ball über das Netz passt und sein Term angenehm ist.
 * Die große Krabbe steht hinten und braucht zum Schlagen vorn Platz neben der kleinen.
 */
export function aufschlag(lage, nr, form) {
  const k = lage.krabben,
    n = k.length,
    ball = (i) => krabbenball(k[i].x, lage.von, lage.netz),
    platz = (i) => n < 2 || k[i].v > 1 || Math.abs(k[0].x - k[1].x) > 1,
    reihe = [nr % n, (nr + 1) % n].filter((i) => ball(i) && platz(i)),
    schoen = reihe.filter((i) => !form || glatt(ball(i), form)),
    wer = schoen.find((i) => !form || ball(i).a >= -0.5) ?? schoen[0] ?? reihe[0] ?? n - 1; // steile Bälle nur, wenn es nicht anders geht
  return { wer, ball: ball(wer) ?? { a: -0.5, von: k[wer].x, nach: lage.von } };
}
/** Plätze, die am weitesten von der nächsten Krabbe weg sind (und die ein Ball über das Netz erreicht) */
export function weiteste(lage) {
  const weg = (q) => (flachstes(lage.von, q, lage.netz) === null ? -1 : Math.min(...lage.krabben.map((k) => Math.abs(k.x - q)))),
    m = Math.max(...WEITEN.map(weg));
  return WEITEN.filter((q) => weg(q) === m);
}
/** Immer zu gewinnen, aber nicht überall. schwer: Der größte Abstand ist nicht der richtige Platz */
export function taugt(lage, schwer) {
  const f = freie(lage);
  if (f.length > 3 || (!f.length && !schwer)) return false;
  const falle = weiteste(lage).some((q) => !f.includes(q));
  return falle === schwer && (f.length > 0 || bester(lage, 2, true).wert > 0.9);
}
/** Neue Lagen für das Zufallslevel: abwechselnd leichte und solche, bei denen man die Tempos beachten muss */
export function neueLagen(saat, level, n = 10) {
  const z = wuerfel(saat),
    aus = [];
  for (let i = 0; aus.length < n && i < 6000; i++) {
    const nr = aus.length,
      von = z.wahl(PLAETZE),
      x = z.mische(WEITEN).slice(0, level.krabben.length),
      lage = baueLage({ ...level, lagen: [[von, ...x]] }, nr);
    if (aus.slice(-2).some((l) => l[0] === von)) continue;
    if (!glatt(aufschlag(lage, nr, formVon(level, nr)).ball, formVon(level, nr)) || !taugt(lage, nr % 2 === 1)) continue;
    aus.push([von, ...x]);
  }
  return aus;
}
/** Form des Terms in diesem Ballwechsel, null: Der Ball ist ganz zu sehen */
export const formVon = (level, nr) => (level.form === "gemischt" ? FORMEN[(nr + 1) % 3] : (level.form ?? null));
/** Plätze, an denen der flachste Ball den Punkt bringt */
export const freie = (lage) =>
  WEITEN.filter((q) => {
    const a = flachstes(lage.von, q, lage.netz);
    return a !== null && schlage(lage, a, q).art === "frei";
  });
/** Alle a (in Hundertsteln), die an diesem Platz den Punkt bringen */
export const passende = (lage, nach) => Array.from({ length: 99 }, (_, i) => -(i + 1) / 100).filter((a) => schlage(lage, a, nach).art === "frei");
