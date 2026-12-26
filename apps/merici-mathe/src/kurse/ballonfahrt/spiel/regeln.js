// Spielregeln der Ballonfahrt, ohne DOM und three.js.
// Fahrplan: Liste von Punkten [Zeit in s, Höhe in m], beginnt bei [0, 0] und endet bei [ENDE, 0], dazwischen gerade Stücke.
// Lage: { punkte (so viele darf das Kind setzen), ziel (Sterne), sterne: [{ h, von, bis }],
//   kraehen: [{ weg: [[t, h], …], tabelle }], maus: { weg } }
import { wuerfel } from "../../spielwerk/zufall.js";

export const ENDE = 12,
  HOCH = 8,
  TEMPO = 2, // m je Sekunde
  ABSTAND = 1; // m zur Krähe
const E = 1e-9;

export const ordne = (punkte) => [...punkte].sort((a, b) => a[0] - b[0]);
/** eigene Punkte mit Start und Landung */
export const fahrplan = (punkte) => [[0, 0], ...ordne(punkte), [ENDE, 0]];
/** Höhe zur Zeit t auf einem Streckenzug, null außerhalb */
export function hoehe(weg, t) {
  if (t < weg[0][0] - E || t > weg.at(-1)[0] + E) return null;
  for (let i = 1; i < weg.length; i++) {
    const [a, b] = [weg[i - 1], weg[i]];
    if (t <= b[0] + E) return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]);
  }
  return weg.at(-1)[1];
}
/** Stücke, die steiler sind als erlaubt: [{ von, bis, dt, dh }] */
export const zuSteil = (plan) =>
  plan.slice(1).flatMap((b, i) => {
    const a = plan[i],
      dt = b[0] - a[0],
      dh = b[1] - a[1];
    return Math.abs(dh) > TEMPO * dt + E ? [{ nr: i, von: a, bis: b, dt, dh }] : [];
  });

/** erster Zeitpunkt auf dem Stück a–b, an dem der Ballon der Krähe zu nahe kommt, sonst null */
function pikst(a, b, weg) {
  let frueh = null;
  for (let i = 1; i < weg.length; i++) {
    const t0 = Math.max(a[0], weg[i - 1][0]),
      t1 = Math.min(b[0], weg[i][0]);
    if (t1 - t0 < E) continue;
    const d = (t) => hoehe([a, b], t) - hoehe([weg[i - 1], weg[i]], t),
      d0 = d(t0),
      d1 = d(t1);
    // Abstand ist auf dem Stück linear. Genau 1 m reicht
    if (Math.abs(d0) < ABSTAND - E) frueh = t0;
    else if (Math.sign(d0) !== Math.sign(d1) || Math.abs(d1) < ABSTAND - E) frueh = t0 + ((Math.sign(d0) * ABSTAND - d0) / (d1 - d0)) * (t1 - t0);
    if (frueh !== null) return frueh;
  }
  return null;
}
/** erster Zeitpunkt in [von, bis], an dem das Stück a–b die Höhe der Strecke c–d hat, sonst null */
function trifft(a, b, c, d) {
  const t0 = Math.max(a[0], c[0]),
    t1 = Math.min(b[0], d[0]);
  if (t0 > t1 + E) return null;
  const f = (t) => hoehe([a, b], t) - (d[0] - c[0] < E ? c[1] : hoehe([c, d], t)),
    f0 = f(t0),
    f1 = f(Math.max(t0, t1));
  if (Math.abs(f0) < E) return t0;
  if (Math.abs(f1) < E) return t1;
  return f0 * f1 < 0 ? t0 + (f0 / (f0 - f1)) * (t1 - t0) : null;
}
const trifftWeg = (a, b, weg, ab = 0) => {
  for (let i = 1; i < weg.length; i++) {
    if (weg[i][0] < ab - E) continue;
    const c = weg[i - 1][0] < ab ? [ab, hoehe(weg, ab)] : weg[i - 1],
      t = trifft(a, b, c, weg[i]);
    if (t !== null) return t;
  }
  return null;
};

/**
 * Fährt den Plan ab. → { treffer: { t, h, kraehe, kh } | null, sterne: [{ nr, t, h }] nach Zeit, maus: { t, h } | null, heil, geschafft }
 */
export function fahre(lage, plan) {
  let treffer = null,
    maus = null;
  const sterne = [];
  for (let i = 1; i < plan.length && !treffer; i++) {
    const a = plan[i - 1],
      b = plan[i];
    lage.kraehen.forEach((k, nr) => {
      const t = pikst(a, b, k.weg);
      if (t !== null && (!treffer || t < treffer.t)) treffer = { t, h: hoehe([a, b], t), kraehe: nr, kh: hoehe(k.weg, t) };
    });
    lage.sterne.forEach((s, nr) => {
      if (sterne.some((x) => x.nr === nr)) return;
      const t = trifft(a, b, [s.von, s.h], [s.bis, s.h]);
      if (t !== null && !(treffer && t >= treffer.t)) sterne.push({ nr, t, h: s.h });
    });
  }
  sterne.sort((x, y) => x.t - y.t);
  if (lage.maus && sterne.length)
    for (let i = 1; i < plan.length && !maus; i++) {
      const t = plan[i][0] < sterne[0].t - E ? null : trifftWeg(plan[i - 1], plan[i], lage.maus.weg, sterne[0].t);
      if (t !== null && !(treffer && t >= treffer.t)) maus = { t, h: hoehe(plan, t) };
    }
  const heil = !treffer;
  return { treffer, sterne, maus, heil, geschafft: heil && sterne.length >= lage.ziel && (!lage.maus || !!maus) };
}

/**
 * Bester Plan auf dem ganzzahligen Gitter. → { sterne, plan (eigene Punkte), mengen: erreichbare Sternmengen als Bitmuster }
 * `muss`: nur Pläne mit dieser Sternmenge. `fest`: eigene Punkte, die der Plan enthalten soll
 */
export function loese(lage, punkte = lage.punkte, muss = null, fest = []) {
  const n = lage.sterne.length,
    M = 1 << (n + 1), // letztes Bit: Stern übergeben
    B = HOCH + 1,
    voll = 1 << n,
    kanten = alleKanten(lage),
    erlaubt = (t, t2, h2) => fest.every(([ft, fh]) => ft <= t || ft > t2 || (ft === t2 && fh === h2));
  let schicht = new Map([[0, null]]); // Schlüssel: (t * B + h) * M + Maske
  const gesehen = new Map([[0, null]]);
  let ziele = new Map();
  for (let k = 0; k <= punkte; k++) {
    const neu = new Map();
    for (const s of schicht.keys()) {
      const maske = s % M,
        ort = (s - maske) / M;
      for (const e of kanten[ort]) {
        if (fest.length && !erlaubt(Math.floor(ort / B), Math.floor(e.nach / B), e.nach % B)) continue;
        let m = maske | e.m;
        if (lage.maus && !(m & voll) && ((maske && e.maus !== null) || e.dann)) m |= voll;
        const s2 = e.nach * M + m,
          ende = e.nach === ENDE * B;
        if (ende) {
          if (!ziele.has(m)) ziele.set(m, s);
        } else if (k < punkte && !gesehen.has(s2)) (gesehen.set(s2, s), neu.set(s2, s));
      }
    }
    schicht = neu;
  }
  const zahl = (m) => (m & (voll - 1)).toString(2).replaceAll("0", "").length,
    gut = [...ziele.keys()].filter((m) => (!lage.maus || m & voll) && (muss === null || (m & (voll - 1)) === muss));
  if (!gut.length) return null;
  const best = gut.reduce((a, b) => (zahl(b) > zahl(a) ? b : a)),
    plan = [];
  for (let s = ziele.get(best); s; s = gesehen.get(s)) {
    const ort = Math.floor(s / M);
    plan.unshift([Math.floor(ort / B), ort % B]);
  }
  return { sterne: zahl(best), plan, mengen: [...new Set(gut.map((m) => m & (voll - 1)))] };
}
const KANTEN = new WeakMap(); // je Lage einmal
function alleKanten(lage) {
  const alt = KANTEN.get(lage);
  if (alt) return alt;
  const B = HOCH + 1,
    aus = [];
  KANTEN.set(lage, aus);
  for (let t = 0; t <= ENDE; t++)
    for (let h = 0; h <= HOCH; h++) {
      const l = [];
      if (t || !h)
        for (let t2 = t + 1; t2 <= ENDE; t2++)
          for (let h2 = Math.max(0, h - TEMPO * (t2 - t)); h2 <= Math.min(HOCH, h + TEMPO * (t2 - t)); h2++) {
            if (t2 === ENDE && h2) continue;
            const a = [t, h],
              b = [t2, h2];
            if (lage.kraehen.some((k) => pikst(a, b, k.weg) !== null)) continue;
            let m = 0,
              erst = 99;
            lage.sterne.forEach((s, i) => {
              const z = trifft(a, b, [s.von, s.h], [s.bis, s.h]);
              if (z !== null) (m |= 1 << i), (erst = Math.min(erst, z));
            });
            l.push({ nach: t2 * B + h2, m, maus: lage.maus ? trifftWeg(a, b, lage.maus.weg) : null,
              dann: !!lage.maus && m > 0 && trifftWeg(a, b, lage.maus.weg, erst) !== null });
          }
      aus.push(l);
    }
  return aus;
}

// ---------- Gedachte Kinder: jedes gibt eigene Punkte zurück ----------
const heilBis = (lage, plan) => !lage.kraehen.some((k) => plan.slice(1).some((b, i) => pikst(plan[i], b, k.weg) !== null));
const passt = (a, b) => b[0] > a[0] && Math.abs(b[1] - a[1]) <= TEMPO * (b[0] - a[0]);
const glatt = (punkte) => !zuSteil(fahrplan(punkte)).length;
/** setzt der Reihe nach, was von der Höchstgeschwindigkeit her geht */
function setze(liste, n) {
  const p = [];
  for (const q of liste) if (p.length < n && !p.some((x) => x[0] === q[0]) && q[0] > 0 && q[0] < ENDE && q[1] >= 0 && q[1] <= HOCH
    && glatt([...p, q])) p.push(q);
  return p;
}
export const KINDER = {
  /** setzt irgendwelche Punkte */
  raet: (lage, z) => setze(Array.from({ length: 12 }, () => [z.ganz(1, ENDE - 1), z.ganz(0, HOCH)]), lage.punkte),
  /** einmal hoch, einmal runter: probiert jede Spitze */
  berg(lage) {
    for (let t = 1; t < ENDE; t++)
      for (let h = 1; h <= HOCH; h++) if (glatt([[t, h]]) && fahre(lage, fahrplan([[t, h]])).geschafft) return [[t, h]];
    return [[6, HOCH]];
  },
  /** so schnell wie möglich hin und her */
  zickzack: (lage, z) => (z.zahl() < 0.5 ? [[4, 8], [8, 0], [10, 4]] : [[3, 6], [6, 0], [9, 6]]).slice(0, lage.punkte),
  /** hält den Graphen für ein Bild: fährt die Fenster von unten nach oben ab, gleichmäßig verteilt */
  bild(lage) {
    const l = [...lage.sterne].sort((a, b) => a.h - b.h).slice(0, lage.punkte);
    return setze(l.map((s, i) => [Math.round(((i + 1) * ENDE) / (l.length + 1)), s.h]), lage.punkte);
  },
  /** liest die Zeit ab, trägt aber Höhe und Zeit vertauscht ein */
  vertauscht: (lage) => setze(lage.sterne.map((s) => [s.h, s.von]), lage.punkte),
  /** richtige Höhen, Zeiten geraten */
  nurHoehe: (lage, z) => setze(z.mische(lage.sterne).map((s) => [z.ganz(2, 10), s.h]), lage.punkte),
  /** richtige Punkte für die Sterne, denkt nicht an die Krähen */
  ohneKraehen: (lage) => setze([...lage.sterne].sort((a, b) => a.von - b.von).map((s) => [s.von, s.h]), lage.punkte),
  /** überträgt alles richtig, nimmt immer den nächsten Stern, den es heil erreicht, und plant nicht voraus */
  rechnet(lage) {
    const versuche = lage.maus ? lage.sterne.map((_, i) => reihe(lage, i + 1)) : [reihe(lage, 99)];
    return versuche.reduce((a, b) => (wert(lage, b) > wert(lage, a) ? b : a)).slice(1).filter((q) => q[0] < ENDE);
  },
  plant: (lage) => loese(lage)?.plan ?? [],
};
const wert = (lage, plan) => {
  const f = fahre(lage, plan);
  return plan.at(-1)[0] < ENDE || !f.heil || (lage.maus && !f.maus) ? 0 : f.sterne.length;
};
/** Sterne nach ihrer Zeit abarbeiten, nach `zurMaus` geholten Sternen erst zur Maus */
function reihe(lage, zurMaus) {
  let plan = [[0, 0]],
    da = 0;
  const heim = (p) => bisHin(lage, p, [ENDE, 0], lage.punkte - p.length + 1);
  const hin = (t, h) => {
    const p = bisHin(lage, plan, [t, h], lage.punkte - plan.length);
    return p && heim(p) ? ((plan = p), true) : false;
  };
  for (const s of [...lage.sterne].sort((a, b) => a.bis - b.bis)) {
    if (da === zurMaus)
      for (let t = plan.at(-1)[0] + 1; t < ENDE; t++) {
        const h = hoehe(lage.maus.weg, t);
        if (Number.isInteger(h) && hin(t, h)) break;
      }
    for (let t = s.von; t <= s.bis; t++)
      if (hin(t, s.h)) {
        da++;
        break;
      }
  }
  return heim(plan) ?? plan;
}
/** Plan heil bis zum Punkt q verlängern, mit höchstens `mehr` Zwischenpunkten (0 oder 1). null = geht nicht so einfach */
function bisHin(lage, plan, q, mehr) {
  const a = plan.at(-1);
  if (q[0] < ENDE && mehr < 0) return null;
  if (passt(a, q) && heilBis(lage, [...plan, q])) return [...plan, q];
  if (mehr < 1) return null;
  for (let t = q[0] - 1; t > a[0]; t--)
    for (let h = 0; h <= HOCH; h++)
      if (passt(a, [t, h]) && passt([t, h], q) && heilBis(lage, [...plan, [t, h], q])) return [...plan, [t, h], q];
  return null;
}
/** Anteil der Partien, in denen ein gedachtes Kind das Ziel erreicht */
export function erfolg(lage, name, n = 200, saat = 1) {
  const z = wuerfel(saat);
  let gut = 0;
  for (let i = 0; i < n; i++) {
    const p = KINDER[name](lage, z);
    if (glatt(p) && p.length <= lage.punkte && fahre(lage, fahrplan(p)).geschafft) gut++;
  }
  return gut / n;
}

// ---------- Neue Türme ----------
const ueberlappt = (a, b) => a.von <= b.bis && b.von <= a.bis;
/** Zufallslage. art: { punkte, sterne, kraehen, schraeg, tabelle, maus } */
export function wirf(z, art) {
  const sterne = [],
    kraehen = [];
  for (let v = 0; v < 60 && kraehen.length < art.kraehen; v++) {
    const von = z.ganz(1, 8),
      dauer = z.ganz(2, kraehen.length < (art.schraeg ?? 0) ? 5 : 3),
      bis = Math.min(11, von + dauer),
      h = z.ganz(1, 7);
    if (kraehen.some((k) => k.weg[0][0] < bis + 1 && von < k.weg.at(-1)[0] + 1)) continue;
    let weg = [[von, h], [bis, h]];
    if (kraehen.length < (art.schraeg ?? 0)) {
      const je = z.wahl([-1, 1]),
        h2 = h + je * (bis - von);
      if (h2 < 1 || h2 > 8) continue;
      weg = [[von, h], [bis, h2]];
    }
    kraehen.push({ weg });
  }
  if (art.tabelle) {
    const k = z.wahl(kraehen);
    if (k) k.tabelle = true;
  }
  for (let v = 0; v < 80 && sterne.length < art.sterne; v++) {
    const von = z.ganz(1, 10),
      bis = Math.min(11, von + z.wahl([1, 1, 2])),
      s = { h: z.ganz(1, 8), von, bis };
    if (sterne.some((q) => (q.h === s.h && ueberlappt({ von: q.von - 1, bis: q.bis + 1 }, s)))) continue;
    // Ein Stern an einer Stelle, an der die ganze Zeit eine Krähe sitzt, ist nie zu holen
    if (s.h > TEMPO * bis || s.h > TEMPO * (ENDE - von)) continue;
    sterne.push(s);
  }
  if (kraehen.length < art.kraehen || sterne.length < art.sterne) return null;
  const lage = { punkte: art.punkte, ziel: 0, sterne: sterne.sort((a, b) => a.h - b.h || a.von - b.von), kraehen };
  if (art.maus) lage.maus = { weg: z.wahl([[[0, 0], [12, 6]], [[0, 0], [8, 8], [12, 8]], [[0, 0], [12, 8]]]) };
  return lage;
}
const ARTEN = [
  { punkte: 5, sterne: 4, kraehen: 2 },
  { punkte: 5, sterne: 4, kraehen: 2, schraeg: 1, tabelle: true },
  { punkte: 3, sterne: 5, kraehen: 2 },
  { punkte: 5, sterne: 5, kraehen: 3, schraeg: 1 },
  { punkte: 5, sterne: 4, kraehen: 2, schraeg: 1, maus: true },
  { punkte: 5, sterne: 5, kraehen: 3, schraeg: 1, tabelle: true, maus: true },
];
/** Neuer Turm zu einer Saat: immer schaffbar, und ohne Übertragen in den Graphen kommt man nicht durch */
export function neuerTurm(saat) {
  const z = wuerfel(saat),
    art = ARTEN[Math.floor(z.zahl() * ARTEN.length)];
  let not = null;
  for (let v = 0; v < 400; v++) {
    const lage = wirf(z, art);
    if (!lage) continue;
    lage.saat = Math.abs(saat);
    const oft = {};
    for (const s of lage.sterne) oft[s.h] = (oft[s.h] ?? 0) + 1;
    if (Object.values(oft).some((n) => n > 2)) continue;
    lage.ziel = 1;
    const best = loese(lage)?.sterne ?? 0;
    if (best < 2) continue;
    lage.ziel = Math.min(best, 4);
    lage.best = best;
    not ??= lage;
    if ((loese(lage, 2)?.sterne ?? 0) >= lage.ziel) continue; // drei Punkte braucht man immer
    if (best < 3 || ["ohneKraehen", "berg", "bild"].some((k) => erfolg(lage, k, 1)) || erfolg(lage, "zickzack", 6)) continue;
    if (art.tabelle && !mitTabelle(lage)) continue;
    return lage;
  }
  return not ?? neuerTurm(saat + 1);
}
/** Die Krähe aus der Tabelle muss dem besten Plan ohne sie im Weg sein, sonst braucht man die Tabelle nicht */
function mitTabelle(lage) {
  const ohne = { ...lage, kraehen: lage.kraehen.filter((k) => !k.tabelle) },
    plan = loese(ohne)?.plan;
  return !!plan && !fahre(lage, fahrplan(plan)).heil;
}
/** Lage zu einem Level */
export function lageAus(level, saat = 1) {
  if (level.zufall) return neuerTurm(saat);
  return {
    punkte: level.punkte,
    ziel: level.ziel,
    saat: Number(level.id.split("-")[1]) || 0,
    sterne: level.sterne.map(([h, von, bis]) => ({ h, von, bis })),
    kraehen: level.kraehen.map((weg, i) => ({ weg, tabelle: level.tabelle === i })),
    ...(level.maus ? { maus: { weg: level.maus } } : {}),
  };
}
/** Wertetabelle zu einem Weg, jede ganze Sekunde: [[t, h], …] */
export const tabelle = (weg) => Array.from({ length: weg.at(-1)[0] - weg[0][0] + 1 }, (_, i) => [weg[0][0] + i, hoehe(weg, weg[0][0] + i)]);
/**
 * Stelle, an der man den Unfall zeigt: { t, h, kh }. Am ersten Zeitpunkt ist der Abstand oft noch genau 1 m, das sieht erlaubt aus.
 * Darum bis zu 1,5 s weiter, bis es höchstens 0,8 m sind, sonst die engste Stelle davor.
 */
export function unfallStelle(lage, plan, { t: ab, kraehe }) {
  const weg = lage.kraehen[kraehe].weg,
    bis = Math.min(weg.at(-1)[0], ab + 1.5);
  let beste = null;
  for (let i = 0; ; i++) {
    const t = Math.min(bis, i ? Math.ceil(ab * 10 - E) / 10 + (i - 1) / 10 : ab),
      h = hoehe(plan, t),
      kh = hoehe(weg, t);
    if (!beste || Math.abs(h - kh) < Math.abs(beste.h - beste.kh) - E) beste = { t, h, kh };
    if (Math.abs(beste.h - beste.kh) <= 0.8 + E || t >= bis) return beste;
  }
}
/** In welchen Höhen der Plan war, während das Fenster offen stand: [tiefste, höchste] */
export function dabei(plan, s) {
  const l = [s.von, s.bis, ...plan.map((p) => p[0]).filter((t) => t > s.von && t < s.bis)].map((t) => hoehe(plan, t));
  return [Math.min(...l), Math.max(...l)];
}
