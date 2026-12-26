// Gedachte Kinder zum Messen (nur für Tests und Prüfskripte). Jedes bekommt Lage, Stand und Zufall und nennt eine Einstellung.
import * as R from "./regeln.js";

const naechstes = (liste, x) => liste.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
const rad = (lage, r) => lage.rad ?? naechstes(R.RADIEN, r);
const winkelFuer = (lage, x, U) => (lage.nurRad ? 0 : (Math.round((((x % U) / U) * 360) / R.W_SCHRITT) * R.W_SCHRITT) % 360);
const offene = (lage, stand) => lage.steine.map((s, i) => ({ ...s, i })).filter((s) => !R.fertig(lage, stand, s.i));
const sauber = (lage, e) => !R.drucke(e).some((p) => lage.tiere.some((t) => R.trifftTier(p.x, t)));
const zahlNeu = (lage, stand, e) => R.rolle(lage, stand, e).neu.length;
const wuerfle = (lage, z) => {
  const a = lage.nurRad ? 0 : z.wahl(R.WINKEL);
  return { r: lage.rad ?? z.wahl(R.RADIEN), winkel: lage.kleckse === 2 ? [a, (a + z.ganz(3, 33) * 10) % 360] : [a] };
};
/** Bauweise für zwei Steine: erst der ganze Abstand als Umfang, dann der halbe … faktor: Fehler beim Rechnen oder Schätzen */
function paar(lage, a, b, faktor = 1, dreh = 1) {
  const D = lage.nurRad ? a.x : b.x - a.x,
    aus = [];
  for (let k = 1; k < 6; k++) {
    const r = rad(lage, (D / k / 2 / Math.PI) * faktor);
    if (!lage.rad && Math.abs(D / k / 2 / Math.PI - r) > 0.08 && faktor === 1) continue;
    aus.push({ r, winkel: [winkelFuer(lage, a.x * dreh, R.umfang(r))] });
  }
  return aus;
}
/** alle Bauweisen aus zwei grauen Steinen, gemischt */
function paare(lage, stand, z) {
  const o = z.mische(offene(lage, stand)),
    aus = [];
  if (lage.nurRad) return o.flatMap((s) => paar(lage, s));
  for (let i = 0; i < o.length; i++) for (let j = i + 1; j < o.length; j++) aus.push(...paar(lage, ...(o[i].x < o[j].x ? [o[i], o[j]] : [o[j],
    o[i]])));
  return aus;
}
/** ein einzelner Stein, großes Rad zuerst */
function einzeln(lage, stand, z, prueft) {
  const s = z.wahl(offene(lage, stand));
  let erst = null;
  for (const r of lage.rad ? [lage.rad] : [...R.RADIEN].reverse()) {
    const e = { r, winkel: [winkelFuer(lage, s.x, R.umfang(r))] };
    if (zahlNeu(lage, stand, e) || (!prueft && !lage.nurRad)) return e;
    erst ??= e;
  }
  return erst;
}
/** zweiter Klecks für den ersten Stein, der noch fehlt */
function dazu(lage, stand, e) {
  if (lage.kleckse !== 2) return e;
  const da = R.rolle(lage, stand, e).neu,
    U = R.umfang(e.r);
  let best = e;
  for (const s of offene(lage, stand)) {
    if (da.includes(s.i)) continue;
    const w = winkelFuer(lage, s.x, U),
      f = { r: e.r, winkel: [e.winkel[0], w] };
    if (R.abstand(w, e.winkel[0]) >= R.W_LUECKE && sauber(lage, f) && zahlNeu(lage, stand, f) > zahlNeu(lage, stand, best)) best = f;
  }
  return best;
}

export const KINDER = {
  /** würfelt */
  raet: (lage, stand, z) => wuerfle(lage, z),
  /** kleinstes Rad, viele Drucke, der erste auf den ersten grauen Stein, geschätzt */
  klein: (lage, stand, z) => {
    const r = rad(lage, 0.5), s = offene(lage, stand)[0], a = winkelFuer(lage, s.x * (0.8 + z.zahl() * 0.4), R.umfang(r));
    return { r, winkel: lage.kleckse === 2 ? [a, (a + 180) % 360] : [a] };
  },
  /** sieht die Abstände, schätzt das Rad nach Augenmaß (bis 20 % daneben) */
  peilt: (lage, stand, z) => {
    const o = offene(lage, stand), a = o[0], b = o[1] ?? { x: a.x + 6 };
    const e = paar(lage, a, b, 0.8 + z.zahl() * 0.4)[0];
    return { ...e, winkel: [lage.nurRad ? 0 : (e.winkel[0] + z.ganz(-4, 4) * 10 + 360) % 360] };
  },
  /** Fehlvorstellung U = π · r */
  irrt: (lage, stand) => {
    const o = offene(lage, stand);
    return paar(lage, o[0], o[1] ?? { x: o[0].x + 6 }, 2)[0];
  },
  /** rechnet richtig, nimmt irgendein Paar grauer Steine und schaut nicht auf die Tiere */
  blind: (lage, stand, z) => {
    const p = paare(lage, stand, z);
    return p[0] ?? einzeln(lage, stand, z, false);
  },
  /** rechnet, prüft die Tiere, nimmt irgendein Paar, das geht. Kein Blick auf die übrigen Steine */
  rechnet: (lage, stand, z) => {
    for (const e of paare(lage, stand, z)) if (sauber(lage, e) && zahlNeu(lage, stand, e) > 1) return dazu(lage, stand, e);
    return dazu(lage, stand, einzeln(lage, stand, z, true));
  },
  /** wie rechnet, vertut sich aber bei jedem vierten Lauf (Radius ein Zehntel oder Winkel 30° daneben) */
  schusselt: (lage, stand, z) => {
    const e = KINDER.rechnet(lage, stand, z);
    if (z.zahl() > 0.25) return e;
    return z.zahl() < 0.5 && !lage.rad ? { ...e, r: rad(lage, e.r + 0.2) }
      : { ...e, winkel: e.winkel.map((w) => (lage.nurRad ? w : (w + 30) % 360)) };
  },
  /** nimmt jedes Mal den Lauf mit den meisten Steinen */
  gierig: (lage, stand, z) => {
    let best = null, n = 0, gleich = 0;
    for (const { e } of (lage.vor ??= R.moeglich(lage))) {
      const q = zahlNeu(lage, stand, e);
      if (q > n) ((n = q), (best = e), (gleich = 1));
      else if (q === n && q && z.zahl() < 1 / ++gleich) best = e;
    }
    return best ?? wuerfle(lage, z);
  },
};
/** eine Partie: gewonnen? */
export function spiele(lage, kind, z) {
  let stand = R.anfang(lage);
  while (stand.lauf < lage.laeufe) {
    stand = R.rolle(lage, stand, KINDER[kind](lage, stand, z)).stand;
    if (R.gewonnen(lage, stand)) return true;
  }
  return false;
}
/** Drückt nach jedem Lauf einmal Plus (um = 1) oder Minus, am Anschlag andersherum: Partien bis zum Sieg, höchstens 100 */
export function druecke(lage, um) {
  const liste = lage.rad ? R.WINKEL : R.RADIEN;
  let i = lage.rad ? 0 : liste.indexOf(lage.start ?? 1.5);
  for (let partie = 1; partie <= 100; partie++) {
    let stand = R.anfang(lage);
    while (stand.lauf < lage.laeufe) {
      stand = R.rolle(lage, stand, lage.rad ? { r: lage.rad, winkel: [liste[i]] } : { r: liste[i], winkel: [0] }).stand;
      if (R.gewonnen(lage, stand)) return partie;
      if (lage.rad) i = (i + um + liste.length) % liste.length;
      else {
        if (!liste[i + um]) um = -um;
        i += um;
      }
    }
  }
  return 100;
}
