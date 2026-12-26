// Spiellogik: Ein Rad rollt ohne zu rutschen von 0 m nach rechts. Ein Klecks beim Winkel α (vom Boden aus nach vorn gezählt)
// druckt bei b = α/360° · U und danach alle U = 2 · π · r. Längen in Metern, Winkel in Grad. Kein DOM, kein three.js.
import { wuerfel } from "../../spielwerk/zufall.js";

export const LANG = 15, // Straße
  R_MIN = 0.5,
  R_MAX = 2,
  R_SCHRITT = 0.1,
  W_SCHRITT = 10,
  W_LUECKE = 30, // so weit liegen zwei Kleckse mindestens auseinander
  STEIN = 0.3, // halbe Breite eines Steins
  DRUCK = 0.2; // halbe Länge eines Drucks

const rund = (x, n = 1) => Math.round(x * 10 ** n) / 10 ** n;
export const umfang = (r) => 2 * Math.PI * r;
export const bogen = (r, winkel) => (winkel / 360) * umfang(r);
export const RADIEN = Array.from({ length: Math.round((R_MAX - R_MIN) / R_SCHRITT) + 1 }, (_, i) => rund(R_MIN + i * R_SCHRITT));
export const WINKEL = Array.from({ length: 360 / W_SCHRITT }, (_, i) => i * W_SCHRITT);
/** Unterschied zweier Winkel, 0 bis 180 */
export const abstand = (a, b) => Math.min((((a - b) % 360) + 360) % 360, (((b - a) % 360) + 360) % 360);

/** Einstellung: { r, winkel: [α] oder [α, β] } → Drucke von links nach rechts: { x, klecks, runde } */
export function drucke({ r, winkel }) {
  const U = umfang(r),
    aus = [];
  winkel.forEach((w, klecks) => {
    for (let runde = 0; ; runde++) {
      const x = bogen(r, w) + runde * U;
      if (x > LANG + 1e-9) break;
      aus.push({ x, klecks, runde });
    }
  });
  return aus.sort((a, b) => a.x - b.x);
}
/** Der Druck berührt den Stein */
export const trifftStein = (x, stein) => Math.abs(x - stein.x) < STEIN + DRUCK;
/** Der Druck berührt die Decke, auf der das Tier liegt */
export const trifftTier = (x, tier) => x > tier.von - DRUCK && x < tier.bis + DRUCK;

/** Lage eines Levels: „10.1*“ ist ein Stein, der zwei Farben braucht */
export function lageVon(level) {
  const steine = level.steine.map((s) => (typeof s === "number" ? { x: s } : { x: parseFloat(s), farben: 2 }));
  return { steine, tiere: level.tiere ?? [], laeufe: level.laeufe, kleckse: level.kleckse ?? 1, nurRad: !!level.nurRad,
    rad: level.rad, start: level.start };
}

/** Stand: welche Läufe (Nummern) haben welchen Stein gefärbt */
export const anfang = (lage) => ({ lauf: 0, farben: lage.steine.map(() => []) });
const braucht = (stein) => stein.farben ?? 1;
export const fertig = (lage, stand, i) => stand.farben[i].length >= braucht(lage.steine[i]);
export const gewonnen = (lage, stand) => lage.steine.every((_, i) => fertig(lage, stand, i));

/**
 * Ein Lauf. Trifft ein Druck ein Tier, zählt der ganze Lauf nicht (der Regen wäscht ihn ab), verbraucht ist er trotzdem.
 * → { drucke: [{ x, klecks, runde, steine: [i], tiere: [i], neu: [i] }], tiere: [i], neu: [i], stand }
 */
export function rolle(lage, stand, einstellung) {
  const d = drucke(einstellung).map((p) => ({
      ...p,
      steine: lage.steine.flatMap((s, i) => (trifftStein(p.x, s) ? [i] : [])),
      tiere: lage.tiere.flatMap((t, i) => (trifftTier(p.x, t) ? [i] : [])),
      neu: [],
    })),
    tiere = [...new Set(d.flatMap((p) => p.tiere))],
    da = new Set();
  for (const p of d)
    for (const i of p.steine)
      if (!da.has(i) && !fertig(lage, stand, i)) {
        da.add(i);
        p.neu.push(i);
      }
  const neu = tiere.length ? [] : [...da];
  return {
    drucke: d,
    tiere,
    neu,
    stand: { lauf: stand.lauf + 1, farben: stand.farben.map((f, i) => (neu.includes(i) ? [...f, stand.lauf] : f)) },
  };
}

/** Warum blieb ein Stein grau? Der Stein und der Druck daneben, die sich am nächsten kamen: { stein, x, ab (> 0: zu weit) } */
export function knapp(lage, stand, d) {
  let best = null;
  lage.steine.forEach((s, stein) => {
    if (fertig(lage, stand, stein)) return;
    for (const p of d) {
      const ab = p.x - s.x;
      if (lage.steine.some((x) => trifftStein(p.x, x))) continue; // der hat seinen Stein
      if (!best || Math.abs(ab) < Math.abs(best.ab)) best = { stein, x: p.x, ab };
    }
  });
  return best;
}

// ---------- Löser ----------
/** Alle Bauweisen, die in dieser Lage erlaubt sind */
export function* bauweisen(lage) {
  const radien = lage.rad ? [lage.rad] : RADIEN,
    winkel = lage.nurRad ? [0] : WINKEL;
  for (const r of radien)
    for (const a of winkel) {
      yield { r, winkel: [a] };
      if (lage.kleckse === 2) for (const b of winkel) if (b > a && abstand(a, b) >= W_LUECKE) yield { r, winkel: [a, b] };
    }
}
/** Bauweisen ohne Tiertreffer, je Menge getroffener Steine die mit dem besten Sitz: [{ maske, sitz, e }] */
export function moeglich(lage) {
  const je = new Map();
  for (const e of bauweisen(lage)) {
    let maske = 0,
      sitz = 9;
    const d = drucke(e);
    if (lage.tiere.some((t) => d.some((p) => trifftTier(p.x, t)))) continue;
    lage.steine.forEach((s, i) => {
      const ab = Math.min(...d.map((p) => Math.abs(p.x - s.x)));
      if (ab < STEIN + DRUCK) ((maske |= 1 << i), (sitz = Math.min(sitz, STEIN + DRUCK - ab)));
    });
    for (const t of lage.tiere) for (const p of d) sitz = Math.min(sitz, Math.max(t.von - DRUCK - p.x, p.x - t.bis - DRUCK));
    if (!maske) continue;
    sitz -= (e.winkel.length - 1) * 0.12; // lieber ein Klecks weniger
    if (!je.has(maske) || je.get(maske).sitz < sitz) je.set(maske, { maske, sitz, e });
  }
  return [...je.values()];
}
const vorrat = new WeakMap();
const alle = (lage) => vorrat.get(lage) ?? (vorrat.set(lage, moeglich(lage)), vorrat.get(lage));

/** Kürzeste Folge von Läufen bis zum Sieg, höchstens `hoechstens`: Liste von Einstellungen oder null */
export function loese(lage, stand = anfang(lage), hoechstens = lage.laeufe - stand.lauf) {
  const offen = lage.steine.map((s, i) => Math.max(0, braucht(s) - stand.farben[i].length)),
    m = alle(lage);
  const suche = (rest, n) => {
    const erst = rest.findIndex((x) => x > 0);
    if (erst < 0) return { sitz: 9, folge: [] };
    if (!n || Math.max(...rest) > n) return null;
    let best = null;
    const gesehen = new Set();
    for (const x of [...m].sort((a, b) => b.sitz - a.sitz)) {
      if (!(x.maske & (1 << erst))) continue;
      const nach = rest.map((y, i) => (y && x.maske & (1 << i) ? y - 1 : y)),
        k = nach.join();
      if (gesehen.has(k)) continue;
      gesehen.add(k);
      const q = suche(nach, n - 1);
      if (q && (!best || Math.min(q.sitz, x.sitz) > best.sitz)) best = { sitz: Math.min(q.sitz, x.sitz), folge: [x.e, ...q.folge] };
    }
    return best;
  };
  for (let n = 0; n <= hoechstens; n++) {
    const q = suche(offen, n);
    if (q) return q.folge;
  }
  return null;
}
export const bestwert = (lage) => loese(lage, anfang(lage), lage.laeufe)?.length ?? null;

// ---------- Neue Straßen ----------
const TIERE = ["katze", "gans"];
/**
 * Neue Straße. plan: { rollen: [Zahl der Kleckse je verstecktem Lauf], steine: [von, bis], tiere, laeufe, kleckse, doppelt }
 * Die Steine liegen dort, wo die versteckten Läufe drucken, die Tiere dazwischen.
 */
export function neueStrasse(saat, plan) {
  const z = wuerfel(saat);
  for (let versuch = 0; versuch < 40000; versuch++) {
    const lose = plan.rollen.map((n) => {
      const r = z.wahl(RADIEN.slice(1)),
        a = z.wahl(WINKEL);
      if (n === 1) return { r, winkel: [a] };
      let b;
      do b = z.wahl(WINKEL);
      while (abstand(a, b) < 50);
      return { r, winkel: [a, b].sort((p, q) => p - q) };
    });
    const drin = (x) => x >= 1 && x <= LANG - 0.5,
      je = lose.map((e) => drucke(e).map((p) => rund(p.x)).filter(drin)),
      orte = je.flat(),
      steine = [],
      doppelt = [];
    // Steine für zwei Farben: dort drucken zwei versteckte Läufe fast an derselben Stelle
    for (let n = 0; n < (plan.doppelt ?? 0); n++) {
      const da = je.flatMap((a, i) => je.slice(i + 1).flatMap((b) => a.flatMap((x) => b.filter((y) => Math.abs(x - y) < 0.55)
        .map((y) => rund((x + y) / 2)))));
      const frei = da.filter((x) => doppelt.every((s) => Math.abs(s - x) >= 1.3));
      if (frei.length) doppelt.push(z.wahl(frei));
    }
    if (doppelt.length < (plan.doppelt ?? 0)) continue;
    steine.push(...doppelt);
    for (const x of z.mische(orte)) if (steine.length < plan.steine && steine.every((s) => Math.abs(s - x) >= 1.3)) steine.push(x);
    if (steine.length < plan.steine) continue;
    steine.sort((a, b) => a - b);
    const tiere = [];
    for (let i = 0; i < 60 && tiere.length < plan.tiere; i++) {
      const breit = z.wahl([1.5, 2]),
        von = z.ganz(3, 2 * (LANG - 0.5 - breit)) / 2,
        t = { art: TIERE[tiere.length % 2], von, bis: von + breit };
      if (orte.some((x) => x > t.von - 0.45 && x < t.bis + 0.45)) continue;
      if (steine.some((x) => x > t.von - 0.6 && x < t.bis + 0.6) || tiere.some((q) => q.von < t.bis + 0.5 && t.von < q.bis + 0.5)) continue;
      tiere.push(t);
    }
    if (tiere.length < plan.tiere) continue;
    tiere.sort((a, b) => a.von - b.von);
    const lage = { steine: steine.map((x) => (doppelt.includes(x) ? { x, farben: 2 } : { x })), tiere, laeufe: plan.laeufe, kleckse: plan.kleckse
      ?? 1 };
    if (loese(lage)?.length !== plan.rollen.length) continue; // mit weniger Läufen wäre es zu leicht
    return lage;
  }
  throw new Error("keine Straße gefunden");
}
