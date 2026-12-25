// Spielregeln ohne Bild und Bedienung. x nach rechts, y nach oben (wie im Heft), Winkel in Grad gegen den Uhrzeigersinn, Längen in Metern.
import { GAERTEN } from "./gaerten.js";
import { wuerfel } from "../../spielwerk/zufall.js";

export const FELD = { b: 9, h: 8.5 }; // Mitte bei (0|0)
/** Halbmesser von Blumenbeet und Katzendecke: Berührt das Wasser sie, wird es dort nass */
export const BEET = 0.32, DECKE = 0.45;
export const SCHRITT = 5, R_SCHRITT = 0.5, R_MIN = 1, R_MAX = 6;
export const BUCHSTABEN = ["α", "β", "γ"];
const GRAD = 180 / Math.PI;

export const rund = (g) => ((g % 360) + 360) % 360;
/** kleinster Unterschied zweier Richtungen mit Vorzeichen, −180 bis 180 */
export const versatz = (a, b) => rund(a - b + 180) - 180;
export const richtung = (m, p) => rund(Math.atan2(p[1] - m[1], p[0] - m[0]) * GRAD);
export const abstand = (m, p) => Math.hypot(p[0] - m[0], p[1] - m[1]);

/** So weit kommt das Wasser von m aus in Richtung g, höchstens r. Mauern halten es auf */
export function reicht(mauern, m, g, r) {
  const dx = Math.cos(g / GRAD), dy = Math.sin(g / GRAD);
  let best = r;
  for (const [x1, y1, x2, y2] of mauern ?? []) {
    const ex = x2 - x1, ey = y2 - y1, n = dx * ey - dy * ex;
    if (Math.abs(n) < 1e-9) continue;
    const t = ((x1 - m[0]) * ey - (y1 - m[1]) * ex) / n, u = ((x1 - m[0]) * dy - (y1 - m[1]) * dx) / n;
    if (t > 0 && t < best && u >= 0 && u <= 1) best = t;
  }
  return best;
}

/** Unter welchen Richtungen trifft Wasser vom Punkt m mit Radius r den runden Fleck p (Halbmesser q)? { mitte, von, bis } oder null */
export function fenster(mauern, m, p, q, r) {
  const d = abstand(m, p), mitte = richtung(m, p);
  if (d - q > r + 1e-9) return null;
  const halb = (r * r >= d * d - q * q ? Math.asin(q / d) : Math.acos((d * d + r * r - q * q) / (2 * d * r))) * GRAD;
  if (!mauern?.length) return { mitte, von: -halb, bis: halb };
  let von = null, bis = null;
  for (let i = -6; i <= 6; i++) {
    const w = (halb * i) / 6 * 0.999, s = d * Math.sin(w / GRAD), nah = d * Math.cos(w / GRAD) - Math.sqrt(Math.max(0, q * q - s * s));
    if (reicht(mauern, m, mitte + w, r) < nah - 1e-6) continue;
    von ??= w;
    bis = w;
  }
  return von === null ? null : { mitte, von, bis };
}
/** Ab welchem überstrichenen Winkel wird das Fenster nass? null = gar nicht */
export function wann(f, start, winkel) {
  if (!f) return null;
  const a = rund(f.mitte + f.von - start), breite = f.bis - f.von;
  if (a + breite >= 360 || a < 1e-9) return 0; // der Startschenkel liegt schon darin
  return a <= winkel + 1e-9 ? a : null;
}

export const summe = (zug) => zug.reduce((s, z) => s + z.winkel, 0);
/** Was hindert am Aufdrehen? "summe" oder null */
export const einwand = (lage, zug) => (lage.summe && summe(zug) > lage.summe ? "summe" : null);

/** Ein Lauf. zug: je Sprenger { an (Nummer des Anschlusses), start, winkel, r }. treffer je Sprenger in der Reihenfolge des Drehens */
export function giesse(lage, zug) {
  const blumen = new Set(), katzen = new Set();
  const laeufe = zug.map((z) => {
    const m = lage.anschluesse[z.an], treffer = [];
    const pruefe = (liste, art, q, menge) => liste.forEach((p, i) => {
      const t = wann(fenster(lage.mauern, m, p, q, z.r), z.start, z.winkel);
      if (t === null) return;
      treffer.push({ art, i, bei: t });
      menge.add(i);
    });
    pruefe(lage.blumen, "blume", BEET, blumen);
    pruefe(lage.katzen, "katze", DECKE, katzen);
    return treffer.sort((a, b) => a.bei - b.bei);
  });
  const geschafft = blumen.size >= lage.ziel && katzen.size <= (lage.nasse ?? 0);
  return { laeufe, blumen: [...blumen], katzen: [...katzen], geschafft };
}

/**
 * Warum blieb die Blume trocken? Zum Sprenger, bei dem am wenigsten fehlte: { was, sprenger, abstand, grad, kosten }.
 * was: "neben" (ein größerer Winkel genügt), "weit" (ein größerer Radius genügt), "beides", "mauer" (von hier aus unerreichbar)
 */
export function warumTrocken(lage, zug, i) {
  const p = lage.blumen[i];
  return zug.map((z, s) => {
    const m = lage.anschluesse[z.an], d = abstand(m, p), frei = fenster(lage.mauern, m, p, BEET, 99), hier = fenster(lage.mauern, m, p, BEET, z.r);
    const f = hier ?? frei, daneben = f && wann(f, z.start, z.winkel) === null;
    const was = !frei ? "mauer" : hier ? "neben" : daneben ? "beides" : "weit";
    // bis zum nächsten Rand des Beets: am Ende weiter drehen oder früher anfangen
    const grad = daneben ? Math.min(rund(f.mitte + f.von - z.start) - z.winkel, 360 - rund(f.mitte + f.bis - z.start)) : 0;
    const kosten = grad / 10 + Math.max(0, d - BEET - z.r) * 2 + (was === "mauer" ? 100 : 0);
    return { was, sprenger: s, abstand: d, grad, kosten };
  }).reduce((a, b) => (b.kosten < a.kosten ? b : a));
}

// ---------- Löser ----------
const radien = (lage) => {
  if (lage.radius) return [lage.radius];
  const l = [];
  for (let r = R_MIN; r <= R_MAX; r += R_SCHRITT) l.push(r);
  return l;
};
const zaehle = (x) => { let n = 0; for (; x; x &= x - 1) n++; return n; };
const rauf = (w) => Math.max(SCHRITT, Math.ceil(w / SCHRITT - 1e-6) * SCHRITT);

/**
 * Alle sinnvollen Sektoren je Anschluss: { an, start, winkel (kleinster), bis (größter ohne neue Katze), r, maske, katzen }.
 * genau: Start am letzten möglichen Rand der ersten Blume (echter Bestwert), sonst zielt der Startschenkel auf die Blumenmitte wie ein Kind.
 */
export function sektoren(lage, { genau = false } = {}) {
  const nasse = lage.nasse ?? 0, max = lage.summe ?? 360;
  return lage.anschluesse.map((m, an) => {
    const beste = new Map();
    for (const r of radien(lage)) {
      const B = lage.blumen.map((p) => fenster(lage.mauern, m, p, BEET, r)), K = lage.katzen.map((p) => fenster(lage.mauern, m, p, DECKE, r));
      B.forEach((f) => {
        if (!f) return;
        const start = rund(f.mitte + (genau ? f.bis - 0.01 : 0)), wer = [];
        B.forEach((g, i) => { const t = wann(g, start, 360); if (t !== null) wer.push([rauf(t), 1 << i, 0]); });
        K.forEach((g, i) => { const t = wann(g, start, 360); if (t !== null) wer.push([rauf(t), 0, 1 << i]); });
        wer.sort((a, b) => a[0] - b[0]);
        let maske = 0, katzen = 0;
        for (let i = 0; i < wer.length;) {
          const w = wer[i][0];
          for (; i < wer.length && wer[i][0] === w; i++) (maske |= wer[i][1]), (katzen |= wer[i][2]);
          if (w > max || w > 360 || zaehle(katzen) > nasse) break;
          const kn = wer.slice(i).find((x) => x[2]), bis = Math.min(max, 360, kn ? kn[0] - SCHRITT : 360), key = maske + "," + katzen,
            alt = beste.get(key);
          if (!alt || w < alt.winkel || (w === alt.winkel && bis > alt.bis)) beste.set(key,
            { an, start, winkel: w, bis, r, maske, katzen, n: zaehle(maske) });
        }
      });
    }
    const l = [...beste.values()].sort((a, b) => b.n - a.n || a.winkel - b.winkel);
    return l.filter((s, i) => !l.slice(0, i).some((t) => (t.maske & s.maske) === s.maske && (t.katzen & s.katzen) === t.katzen
      && t.winkel <= s.winkel && (genau || t.bis - t.winkel >= s.bis - s.winkel)));
  });
}
/** Beste Aufstellungen: { n, wege: [[Sektor …], …] }. ab: nur Wege mit mindestens so vielen Blumen (sonst nur die besten) */
export function loese(lage, { genau = false, ab = 0, spiel = 0, hoechstens = 400, alle = null } = {}) {
  const S = (alle ?? sektoren(lage, { genau })).map((l) => l.filter((s) => s.bis - s.winkel >= spiel)), max = lage.summe ?? 1e9,
    nasse = lage.nasse ?? 0;
  const meist = Math.max(0, ...S.flat().map((s) => s.n));
  let n = 0, wege = [];
  const tief = (an, frei, w, maske, katzen, weg) => {
    if (zaehle(katzen) > nasse || w > max) return;
    const k = zaehle(maske);
    if (weg.length && (ab ? k >= ab : k >= n)) {
      if (!ab && k > n) wege = [];
      n = Math.max(n, k);
      if (wege.length < hoechstens) wege.push(weg);
    }
    if (!frei) return;
    for (let a = an; a < S.length; a++) for (const s of S[a]) {
      if (k + s.n + (frei - 1) * meist < (ab || (hoechstens === 1 ? n + 1 : n))) break; // nach Blumen sortiert: Der Rest kann nichts mehr bringen
      if ((s.maske & ~maske) && w + s.winkel <= max) tief(a + 1, frei - 1, w + s.winkel, maske | s.maske, katzen | s.katzen, [...weg, s]);
    }
  };
  tief(0, lage.sprenger, 0, 0, 0, []);
  return { n, wege };
}
export const bestwert = (lage) => loese(lage, { genau: true, hoechstens: 1 }).n;
/** Zug aus einem Weg: Winkel in die Mitte des Spielraums, soweit die Summe reicht; übrige Sprenger klein in eine leere Ecke */
export function zugAus(lage, weg) {
  let rest = (lage.summe ?? 360 * 3) - weg.reduce((s, w) => s + w.winkel, 0) - (lage.sprenger - weg.length) * SCHRITT;
  const zug = weg.map((s) => {
    const mehr = Math.max(0, Math.min(rest, Math.floor((s.bis - s.winkel) / 2 / SCHRITT) * SCHRITT));
    rest -= mehr;
    return { an: s.an, start: s.start, winkel: s.winkel + mehr, r: s.r };
  });
  for (let an = 0; zug.length < lage.sprenger; an++) {
    if (zug.some((z) => z.an === an)) continue;
    const r = lage.radius ?? R_MIN;
    let start = 0;
    while (start < 355 && giesse(lage, [{ an, start, winkel: SCHRITT, r }]).katzen.length) start += 5;
    zug.push({ an, start, winkel: SCHRITT, r });
  }
  return zug;
}
/** Musterzug, der das Ziel sicher erreicht, oder null */
export function musterzug(lage, alle = null) {
  const wege = loese(lage, { ab: lage.ziel, hoechstens: 4000, alle }).wege.map((w) => zugAus(lage, w)).filter((z) => !einwand(lage, z)
    && giesse(lage, z).geschafft);
  return wege[0] ?? null;
}

/** Anfangsstellung: Sprenger auf den ersten Anschlüssen, Winkel klein, nichts verraten */
export const anfang = (lage) => (lage.start ?? Array.from({ length: lage.sprenger },
  (_, i) => ({ an: i, start: 90, winkel: 45, r: lage.radius ?? 2 }))).map((z) => ({ ...z }));

/** Kommt man ans Ziel, wenn alle Sprenger denselben Radius haben? Dann wäre der Radius keine Entscheidung */
export const einRadiusReicht = (lage, liste = radien(lage)) => liste.some((radius) => loese({ ...lage, radius }, { hoechstens: 1 }).n >= lage.ziel);

// ---------- Zufallsgärten ----------
/** o: { blumen, katzen, anschluesse, sprenger, summe, mauern, nasse, abzug (Ziel = Bestes für Kinder minus abzug) } */
export function wuerfleGarten(saat, o, ab = 0) {
  const halb = [FELD.b / 2, FELD.h / 2];
  for (let versuch = ab; versuch < 60000; versuch++) {
    const w = wuerfel(saat * 60013 + versuch), punkte = [];
    const ort = (rand, frei) => {
      for (let k = 0; k < 60; k++) {
        const p = [halb[0] - rand, halb[1] - rand].map((g) => Math.round((w.zahl() * 2 - 1) * g * 10) / 10);
        if (punkte.every(([q, f]) => abstand(p, q) >= (f + frei))) return punkte.push([p, frei]), p;
      }
      return null;
    };
    const lage = { sprenger: o.sprenger, summe: o.summe, tage: o.tage ?? 3, geo: true, nasse: o.nasse ?? 0, mauern: [] };
    lage.anschluesse = Array.from({ length: o.anschluesse }, () => ort(1.1, 0.85));
    lage.katzen = Array.from({ length: o.katzen }, () => ort(0.7, 0.62));
    lage.blumen = Array.from({ length: o.blumen }, () => ort(0.6, 0.5));
    if ([...lage.anschluesse, ...lage.katzen, ...lage.blumen].some((p) => !p)) continue;
    for (let k = 0; k < 40 && lage.mauern.length < (o.mauern ?? 0); k++) {
      const x = Math.round((w.zahl() * 2 - 1) * 5) / 2, y = Math.round((w.zahl() * 2 - 1) * 5) / 2, l = w.wahl([1.5, 2]), quer = w.zahl() < 0.5;
      const q = quer ? [x - l / 2, y, x + l / 2, y] : [x, y - l / 2, x, y + l / 2];
      const nah = (p) => Math.hypot(p[0] - Math.min(q[2], Math.max(q[0], p[0])), p[1] - Math.min(q[3], Math.max(q[1], p[1])));
      if (lage.mauern.some((m) => abstand([(m[0] + m[2]) / 2, (m[1] + m[3]) / 2], [x, y]) < 2.6)) continue;
      if ([...lage.anschluesse, ...lage.katzen, ...lage.blumen].every((p) => nah(p) > 0.72)) lage.mauern.push(q);
    }
    if (lage.mauern.length < (o.mauern ?? 0)) continue;
    const alle = sektoren(lage), gut = loese(lage, { spiel: 15, hoechstens: 1, alle });
    lage.ziel = gut.n - (o.abzug ?? 1);
    if (lage.ziel < o.blumen * 0.6 || lage.ziel > o.blumen - 1) continue;
    // ein Sprenger allein darf nicht reichen, und mehrere Aufstellungen sollen gehen
    if (o.sprenger > 1 && alle.some((l) => l[0]?.n >= lage.ziel)) continue;
    // mit demselben mittleren Radius für alle (oder immer voll auf) darf es nicht reichen
    if (einRadiusReicht(lage, [3.5, 4, 4.5, R_MAX])) continue;
    const wege = loese(lage, { ab: lage.ziel, spiel: 15, hoechstens: 60, alle }).wege;
    if (new Set(wege.map((x) => x.map((s) => s.an).join())).size < Math.min(2, o.anschluesse - 1)) continue;
    if (!musterzug(lage, alle)) continue;
    const quote = (art, n) => { let k = 0; for (let i = 0; i < n; i++) k += kind(lage, art, 31 * i + 7) > 0; return k / n; };
    if (quote("raet", 40) > 0.45 || quote("gleich", 24) > 0.45 || quote("skala", 24) > 0.5 || quote("rechnet", 40) < 0.7) continue;
    return { ...lage, versuch };
  }
  return null;
}
export const FREI = [
  { blumen: 8, katzen: 3, anschluesse: 4, sprenger: 2, summe: 240, mauern: 0, abzug: 1 },
  { blumen: 8, katzen: 3, anschluesse: 4, sprenger: 2, summe: 200, mauern: 1, abzug: 1 },
  { blumen: 9, katzen: 4, anschluesse: 4, sprenger: 3, summe: 300, mauern: 2, abzug: 1 },
];
/** Garten zur Saat: In gaerten.js steht, welcher Versuch gelingt. Das Suchen dauert bis zu einer Sekunde, das Nachbauen wenige Millisekunden */
export function zufallslage(saat) {
  const n = Math.abs(saat) % GAERTEN.length;
  return wuerfleGarten(n, FREI[n % FREI.length], GAERTEN[n]);
}

// ---------- Gedachte Kinder (nur zum Messen) ----------
const gemerkt = new WeakMap();
function vorrat(lage) {
  if (!gemerkt.has(lage)) {
    const alle = sektoren(lage);
    let wege = null;
    gemerkt.set(lage, { S: alle, wege: () => (wege ??= loese(lage, { ab: lage.ziel, spiel: 15, hoechstens: 60, alle }).wege) });
  }
  return gemerkt.get(lage);
}
/** Spielt eine Partie über alle Tage, gibt den Tag des Erfolgs zurück oder 0 */
export function kind(lage, art, saat) {
  const w = wuerfel(saat), glocke = () => (w.zahl() + w.zahl() + w.zahl() - 1.5) / 0.5; // Streuung 1
  const auf5 = (x) => Math.min(360, Math.max(SCHRITT, Math.round(x / 5) * 5));
  const { S, wege } = vorrat(lage), max = lage.summe ?? 360;
  /** Ein Sprenger nach dem anderen, jeder dorthin, wo er gerade am meisten bringt. kante: schaut auf die Summe */
  const gierig = (kennt) => {
    let maske = 0, rest = max;
    const weg = [];
    for (let i = 0; i < lage.sprenger; i++) {
      const l = S.flat().filter((s) => !weg.some((g) => g.an === s.an) && (!kennt || s.winkel <= rest) && s.maske & ~maske)
        .map((s) => ({ s, wert: zaehle(s.maske & ~maske) - s.winkel / 400 + (s.bis - s.winkel) / 200 + w.zahl() * 0.9 }))
        .sort((a, b) => b.wert - a.wert);
      if (!l.length) break;
      weg.push(l[0].s);
      maske |= l[0].s.maske;
      rest -= l[0].s.winkel;
    }
    return weg;
  };
  const kapp = (zug) => { // zu viel: überall gleich kürzen
    while (summe(zug) > max) zug.reduce((a, b) => (b.winkel > a.winkel ? b : a)).winkel -= 5;
    return zug;
  };
  let weg = null, wn = null;
  for (let tag = 1; tag <= lage.tage; tag++) {
    let zug;
    if (art === "wild") zug = kapp(w.mische(lage.anschluesse.map((_, i) => i)).slice(0, lage.sprenger).map((an) =>
      ({ an, start: w.ganz(0, 359), winkel: auf5(w.ganz(20, 180)), r: lage.radius ?? w.ganz(4, 10) / 2 })));
    else {
      if (art === "plant") weg ??= w.wahl(wege());
      else weg ??= gierig(art === "rechnet");
      const kennt = art === "plant" || art === "rechnet", s = kennt ? (tag === 1 ? 10 : 5) : 0;
      if (kennt) {
        const ziel = weg.map((x) => x.winkel + Math.min(15, (x.bis - x.winkel) / 2));
        wn = ziel.map((x) => auf5(x + glocke() * s * Math.min(1.4, 0.6 + x / 180)));
      } else if (art === "gleich") wn ??= weg.map(() => auf5(max / lage.sprenger > 180 ? 90 : max / lage.sprenger));
      else if (art === "skala") wn ??= weg.map((x) => auf5(Math.abs(180 - x.winkel - 5)));
      else wn ??= weg.map(() => auf5(w.ganz(30, 180))); // rät
      zug = kapp(weg.map((x, i) => ({ an: x.an, start: rund(x.start + glocke() * 2), winkel: wn[i], r: x.r })));
    }
    const e = giesse(lage, zug);
    if (e.geschafft) return tag;
    if (!weg) continue;
    if (art === "rechnet") {
      const summeZiel = zaehle(weg.reduce((m, x) => m | x.maske, 0));
      if (summeZiel < lage.ziel) weg = null; // der Plan gab nicht genug her
    } else if (art !== "plant") {
      // sieht die nasse Fläche und stellt nach: 30° mehr oder weniger, nicht genauer
      wn = zug.map((z, i) => auf5(z.winkel + (e.laeufe[i].some((t) => t.art === "katze") ? -30
        : (weg[i].maske & ~e.laeufe[i].reduce((m, t) => m | (t.art === "blume" ? 1 << t.i : 0), 0)) ? 30 : 0)));
    }
  }
  return 0;
}
export const KINDER = ["wild", "raet", "gleich", "skala", "rechnet", "plant"];
/** Anteil der gewonnenen Partien und der am ersten Tag gewonnenen je gedachtem Kind */
export function messe(lage, n = 200) {
  return Object.fromEntries(KINDER.map((art) => {
    let da = 0, erst = 0;
    for (let i = 0; i < n; i++) { const t = kind(lage, art, 1000 + i * 77); da += t > 0; erst += t === 1; }
    return [art, [Math.round((da / n) * 100), Math.round((erst / n) * 100)]];
  }));
}
