// Zufallsbahnen: Eine zufällige Musterlösung wird durchgerechnet, die Sterne hängen an ihrem Weg. Damit ist jede Bahn lösbar.
import { groesstesX0, kurventeile, lauf, optionen, R, wert } from "./bahn.js";
import { baueKurve } from "./kurve.js";
import { BAHNEN } from "./level.js";

const TEILE = { "murmel-geraden": ["gerade", "gerade"], "murmel-parabeln": ["parabel", "parabel"], "murmel-kurven": ["sinus", "exp"] };
const abstand = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);

/** Halbe Einheiten nah am Weg, möglichst weit verteilt */
function sterneAm(weg, start, wieViele, ab = -9) {
  const platz = [];
  for (let i = 60; i < weg.length; i += 2) {
    const [x, y, auf] = weg[i];
    const p = [Math.round(x * 2) / 2, Math.round((y - (auf < 0 ? 0 : R)) * 2) / 2];
    if (p[0] >= ab && p[1] >= 0.5 && abstand(p, [x, y]) <= 0.33 && Math.abs(p[0]) <= 7.5 && abstand(p, start) >= 1.2) platz.push(p);
  }
  let sterne = [];
  for (let weit = 4; weit > 1.8 && sterne.length < wieViele; weit -= 0.25) {
    sterne = [];
    for (const p of platz) if (sterne.every((s) => abstand(s, p) > weit)) sterne.push(p);
  }
  return sterne;
}

function rampen(arten, zufall, ganz) {
  const x1 = ganz(-5, -3, 0.5), start = [-7.4, 8.6], m = -ganz(0.5, 1.25, 0.25), b = Math.round((ganz(6.5, 8, 0.5) + 7 * m) * 2) / 2;
  const x2 = x1 + ganz(3, 6, 0.5), y1 = m * x1 + b, art = arten[Math.floor(zufall() * arten.length)];
  const p = {
    gerade: () => { const q = ganz(-0.75, 0.25, 0.25) || -0.25; return { m: q, b: Math.round((y1 - ganz(0.5, 2, 0.5) - q * x1) * 2) / 2 }; },
    parabel: () => ({ a: ganz(0.2, 0.5, 0.1), d: ganz(x1 + 1, x2 - 1.5, 0.5), e: ganz(0.5, 3, 0.5) }),
    sinus: () => ({ a: ganz(0.5, 1, 0.25), d: ganz(-3, 3, 0.5), e: ganz(1.5, 4, 0.5) }),
    exp: () => ({ a: 1, b: ganz(0.5, 0.8, 0.1), e: ganz(0.5, 2.5, 0.5) }),
  }[art]();
  const mitte = { typ: art, von: x1, bis: x2, p }, tiefer = y1 - wert(mitte, x1);
  if (tiefer < 0.1 || tiefer > 2.5) return null;
  const x3 = Math.min(5, x2 + ganz(1, 3, 0.5)), gerade = arten.includes("gerade") || zufall() < 0.5;
  const ende = gerade
    ? { typ: "gerade", von: x3, bis: 8, p: { m: ganz(-0.5, 0.5, 0.25) || 0.25, b: ganz(-1, 4, 0.5) } }
    : { typ: "parabel", von: x3, bis: 8, p: { a: ganz(0.2, 0.5, 0.1), d: ganz(x3 + 0.5, 7, 0.5), e: ganz(0.5, 2, 0.5) } };
  const loesung = [{ typ: "gerade", von: -8, bis: x1, p: { m, b } }, mitte, ende];
  const { weg } = lauf(loesung, start, []);
  if (![0, 1, 2].every((i) => weg.some((q) => q[2] === i)) || Math.max(...weg.map((q) => q[0])) < 6) return null;
  const sterne = sterneAm(weg, start, 5);
  if (sterne.length < 5 || sterne.length > 6 || !lauf(loesung, start, sterne).alle) return null;
  if (loesung.some((_, j) => lauf(loesung.filter((_, i) => i !== j), start, sterne).alle)) return null; // jedes Teil wird gebraucht
  const vorrat = {};
  for (const t of loesung) vorrat[t.typ] = (vorrat[t.typ] ?? 0) + 1;
  return { start, sterne, vorrat, anfang: [], loesung };
}

/** Tal oder Hügel, dazu die Stelle, an der es ohne Knick weitergeht */
function tangente(zufall, ganz) {
  const tal = zufall() < 0.5, n = [4, 8][Math.floor(zufall() * 2)], d = tal ? ganz(-2, 1, 1) : ganz(-7, -5, 1), e = tal ? ganz(1, 2, 1) : ganz(6, 8, 1);
  const links = tal ? -Math.sqrt((8 - e) * n) + d : d + 0.6;
  if (links < -7) return null;
  const start = [Math.round(links * 10) / 10 + 0.3, tal ? 8.7 : e + 0.7], x0 = d + ganz(1, 6, 1);
  const kurve = { a: [tal ? 1 : -1, n], d, e, von: tal ? start[0] - 0.5 : d - 1 }, k = baueKurve(kurve), m = k.s(x0);
  if (x0 < Math.ceil(start[0] + 1) || x0 > 3 || Math.abs(m) > 1.5 || Math.round(m * 4) !== m * 4 || k.f(x0) < 1.5) return null;
  const schub = tal ? 0 : 0.6, loesungT = { x0, m, bis: 8 };
  const { weg } = lauf(kurventeile(k, loesungT), start, [], optionen(schub, k, loesungT));
  const vorn = sterneAm(weg, start, 1).filter((p) => p[0] < x0).slice(0, 2), hinten = sterneAm(weg, start, 3, x0 + 1.5).slice(0, 3), sterne = [...vorn, ...hinten];
  if (!vorn.length || hinten.length < 2 || !lauf(kurventeile(k, loesungT), start, sterne, optionen(schub, k, loesungT)).alle) return null;
  // Mit falscher Steigung darf die Bahn nicht aufgehen, auch nicht, wenn P weit rechts liegt und die Murmel darüber hinwegfliegt
  for (let x = Math.ceil(start[0] + 1), max = groesstesX0(k); x <= max; x++)
    for (const q of [0, -1, -3, 1])
      if (Math.abs(q - k.s(x)) > 0.01 && lauf(kurventeile(k, { x0: x, m: q, bis: 8 }), start, sterne, optionen(schub, k, { x0: x, m: q })).alle) return null;
  return { start, sterne, schub, kurve, vorrat: {}, anfangT: { x0: groesstesX0(k, Math.min(7, x0 + 3)), m: 0, bis: 8 }, loesungT };
}

/** Neue Bahn zu einer Zufallsbahn aus level.js. zufall() liefert Zahlen in [0, 1) */
export function zufallsbahn(bahn, zufall = Math.random) {
  const ganz = (a, b, s) => Math.round((a + s * Math.floor(zufall() * (Math.round((b - a) / s) + 1))) * 100) / 100;
  for (let versuch = 0; versuch < 6000; versuch++) {
    const neu = bahn.zufall === "murmel-tangenten" ? tangente(zufall, ganz) : rampen(TEILE[bahn.zufall], zufall, ganz);
    if (neu) return { ...bahn, ...neu };
  }
  return { ...BAHNEN.find((b) => b.id === `${bahn.zufall}-5`), id: bahn.id, name: bahn.name, zufall: bahn.zufall };
}
