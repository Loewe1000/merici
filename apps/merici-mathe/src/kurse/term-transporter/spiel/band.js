// Der mathematische Kern: Was passiert mit der Ladung, wenn sie durch eine
// Maschine fährt? Kein Bildschirm, keine Zeit — deshalb vollständig prüfbar.
//
// Eine Ladung ist immer a Kisten und b Würfel, also a·x + b. In jeder Kiste
// steckt dieselbe Zahl x von Würfeln. Mehr braucht das Spiel nicht: Alle
// Maschinen führen von einer solchen Ladung zur nächsten. Damit ist
// Gleichwertigkeit keine Stichprobe mehr, sondern exakt: gleich viele Kisten
// und gleich viele Würfel.

// --- Brüche ------------------------------------------------------------------
// ":2" macht aus 3 Würfeln anderthalb. Mit Kommazahlen würde 1/3·3 nicht wieder
// 1; deshalb wird mit Zähler und Nenner gerechnet.

const ggt = (a, b) => (b ? ggt(b, a % b) : Math.abs(a));

export function bruch(z, n = 1) {
  if (n === 0) throw new Error("Division durch null");
  const t = ggt(z, n) || 1;
  const v = n < 0 ? -1 : 1;
  return Object.freeze({ z: (v * z) / t || 0, n: (v * n) / t });
}

const alsBruch = (x) => (typeof x === "number" ? bruch(x) : x);
export const plus = (p, q) => bruch(p.z * q.n + q.z * p.n, p.n * q.n);
export const mal = (p, q) => bruch(p.z * q.z, p.n * q.n);
export const zahl = (p) => p.z / p.n;
export const istGleich = (p, q) => p.z === q.z && p.n === q.n;
export const istGanz = (p) => p.n === 1;

/** Wie man die Zahl in Klasse 7 schreibt: 1,5 — aber 1/3 bleibt ein Bruch. */
export function zahlText(p) {
  const q = alsBruch(p);
  const minus = q.z < 0 ? "−" : "";
  const z = Math.abs(q.z);
  let rest = q.n;
  while (rest % 2 === 0) rest /= 2;
  while (rest % 5 === 0) rest /= 5;
  if (rest === 1) return minus + String(z / q.n).replace(".", ",");
  return `${minus}${z}/${q.n}`;
}

// --- Maschinen ---------------------------------------------------------------
// Eine Maschine ist ein kurzer Text: "+3", "-3", "*2", ":2", "+x", "-x", "-2x".

export function liesMaschine(id) {
  const m = /^([+\-*:])(\d*)(x?)$/.exec(id);
  if (!m || !(m[2] + m[3]) || (m[3] && "*:".includes(m[1]))) {
    throw new Error(`Unbekannte Maschine: ${id}`);
  }
  return { art: m[1], kiste: !!m[3], wert: m[2] ? Number(m[2]) : 1 };
}

const groesse = (m) => (m.kiste ? `${m.wert === 1 ? "" : m.wert}x` : m.wert);

const ZEICHEN = { "+": "+", "-": "−", "*": "·", ":": ":" };

export function maschinenText(id) {
  const m = liesMaschine(id);
  return `${ZEICHEN[m.art]} ${groesse(m)}`;
}

/** Für Vorlesewerkzeuge — „·“ liest sonst jedes anders vor. */
export function maschinenWort(id) {
  const m = liesMaschine(id);
  const wort = { "+": "plus", "-": "minus", "*": "mal", ":": "geteilt durch" }[m.art];
  return `${wort} ${groesse(m)}`;
}

// --- Ladungen ----------------------------------------------------------------

export const ladung = (a, b) => Object.freeze({ a: alsBruch(a), b: alsBruch(b) });
export const KISTE = ladung(1, 0);

export function wende(l, id) {
  const m = liesMaschine(id);
  if (m.art === "+" || m.art === "-") {
    const w = bruch(m.art === "+" ? m.wert : -m.wert);
    return m.kiste ? ladung(plus(l.a, w), l.b) : ladung(l.a, plus(l.b, w));
  }
  const f = m.art === "*" ? bruch(m.wert) : bruch(1, m.wert);
  return ladung(mal(l.a, f), mal(l.b, f));
}

/** Alle Zwischenstände, der Start eingeschlossen. Leere Plätze (null) ändern nichts. */
export function fahre(kette, start = KISTE) {
  const staende = [start];
  for (const id of kette) {
    const l = staende[staende.length - 1];
    staende.push(id ? wende(l, id) : l);
  }
  return staende;
}

export const ergebnis = (kette, start = KISTE) => fahre(kette, start).at(-1);
export const gleicheLadung = (p, q) => istGleich(p.a, q.a) && istGleich(p.b, q.b);
export const wertBei = (l, x) => plus(mal(l.a, alsBruch(x)), l.b);

// --- Schreibweisen -----------------------------------------------------------

/** Der Term so, wie das Band ihn baut: 2 · (x + 3), nicht gleich 2x + 6. */
export function termWieGebaut(kette) {
  let text = "x";
  let form = "x"; // x | produkt | quotient | summe
  for (const id of kette) {
    if (!id) continue;
    const m = liesMaschine(id);
    if (m.art === "+" || m.art === "-") {
      text += ` ${ZEICHEN[m.art]} ${groesse(m)}`;
      form = "summe";
    } else if (m.art === "*") {
      if (form === "x") text = `${m.wert}x`;
      else if (form === "produkt") text = `${m.wert} · ${text}`;
      else text = `${m.wert} · (${text})`;
      form = "produkt";
    } else {
      text = form === "summe" ? `(${text}) : ${m.wert}` : `${text} : ${m.wert}`;
      form = "quotient";
    }
  }
  return text;
}

/** Aufgeräumt: höchstens ein x-Teil und eine Zahl. */
export function kurzform(l) {
  const { a, b } = l;
  if (a.z === 0) return zahlText(b);
  const betrag = bruch(Math.abs(a.z), a.n);
  const vorzahl = istGleich(betrag, bruch(1)) ? "" : zahlText(betrag);
  const luecke = vorzahl.includes("/") ? " " : "";
  let text = `${a.z < 0 ? "−" : ""}${vorzahl}${luecke}x`;
  if (b.z !== 0) text += ` ${b.z < 0 ? "−" : "+"} ${zahlText(bruch(Math.abs(b.z), b.n))}`;
  return text;
}

const mehrzahl = (p, ein, viele) => `${zahlText(p)} ${istGleich(p, bruch(1)) ? ein : viele}`;

/** Die Ladung in Worten: „2 Kisten und 6 Würfel“. */
export function ladungInWorten({ a, b }) {
  const teile = [];
  if (a.z !== 0) teile.push(mehrzahl(a, "Kiste", "Kisten"));
  if (b.z !== 0 || a.z === 0) teile.push(mehrzahl(b, "Würfel", "Würfel"));
  return teile.join(" und ");
}
