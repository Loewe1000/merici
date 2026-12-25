// Zu zweit an zwei Geräten: die Regeln der fünf Spiele.
//
// Reine Daten, kein Bildschirm und kein Netzwerk. Wer das Spiel einbaut, hält den Stand an
// einer Stelle (auf dem Server), lässt jeden Zug hier prüfen und gibt jedem Gerät nur seine
// `sicht`. Beide spielen immer gleichzeitig, damit niemand zusehen muss.
//
// Ein Sitz ist 0 oder 1. Eine Runde läuft durch die Phasen „bau“ (verdeckt bauen), „raten“
// und „fertig“; nicht jedes Spiel hat alle.

import { bruch, gleicheLadung, ladung, mal, maschinenText, plus, wertBei, zahlText } from "./band.js";
import { BREITE, LEER, TIEFE, anfassen, bahn, benutzt, gebaut, loslassen, luecke, teile, termAn, unterDach, ziehe } from "./netz.js";

export const VARIANTEN = [
  { id: "geheim", gegen: true, titel: "Geheime Halle", kurz: "Beide bauen verdeckt. Schick Zahlen in die fremde Halle und bau sie nach. Wer weniger Zahlen braucht, gewinnt." },
  { id: "rueckweg", gegen: true, titel: "Rückweg", kurz: "Jeder baut eine Fabrik. Dann baut jeder zur fremden Fabrik den Rückweg, bis wieder x ankommt." },
  { id: "ansage", gegen: false, titel: "Ansage", kurz: "Einer sieht die fertige Halle und sagt, was sie rechnet. Der andere baut sie nach." },
  { id: "wege", gegen: false, titel: "Zwei Wege", kurz: "Derselbe Auftrag für beide, aber ihr müsst ihn verschieden bauen. Sprecht euch ab." },
  { id: "post", gegen: false, titel: "Stille Post", kurz: "Aus einem Term wird eine Halle, daraus wieder ein Term. Kommt der richtige an?" },
];
const istGegen = (stand) => VARIANTEN.find((v) => v.id === stand.variante).gegen;

/** Diese Zahlen darf man in die geheime Halle schicken. */
export const ZAHLEN = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const TOR = [0, 3];
const AUSGANG = [8, 3];
const PLATZ = { 3: [[3, 1], [3, 5], [6, 3]], 4: [[2, 4], [3, 1], [4, 3], [6, 2]] };
const beide = (f) => [f(0), f(1)];
const setze = (paar, sitz, wert) => beide((s) => (s === sitz ? wert : paar[s]));
const termVon = (level, netz) => termAn(level, netz, "A");
export const termText = (level, netz) => gebaut(level, netz, "A");
const text = (l, x) => zahlText(wertBei(l, x));
/** Die Rechenschritte in der Reihenfolge des Bandes: „− 3, : 2“. Nur ohne Kopierer. */
export function schritte(level, netz) {
  const nach = (id) => netz.straenge.find((s) => s.von === id)?.nach;
  const aus = [];
  for (let id = nach("tor"); id && id !== "A"; id = nach(id)) aus.push(maschinenText(level.maschinen[Number(id.slice(1))][0]));
  return aus.join(", ");
}

// --- Zufall: steckt im Stand, damit jede Runde neue Zahlen hat -------------------------

function wuerfel(saat) {
  let s = saat;
  const w = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  w.aus = (liste) => liste[Math.floor(w() * liste.length)];
  w.mische = (liste) => { const a = [...liste]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(w() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  w.saat = () => s;
  return w;
}

// --- Hallen ----------------------------------------------------------------------------

const halle = (ops, mehr = {}) => ({ tor: TOR, maschinen: ops.map((op, i) => [op, ...PLATZ[ops.length][i]]), ausgaenge: [{ name: "A", ort: AUSGANG }], ...mehr });

/** Die ersten beiden Runden mit drei Maschinen, danach mit vieren. */
function material(w, runde) {
  const viele = runde > 2;
  const plusse = w.mische([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 2).map((n) => `+${n}`);
  const male = w.mische([2, 3, 4]).slice(0, viele ? 2 : 1).map((n) => `*${n}`);
  return w.mische([...plusse, ...male]);
}

/** Verlegt ein Band durch die Maschinen in dieser Reihenfolge (Nummern in level.maschinen). */
export function verlege(level, reihe) {
  let zug = anfassen(level, LEER, level.tor);
  for (const ort of [...reihe.map((i) => level.maschinen[i].slice(1)), level.ausgaenge[0].ort]) {
    const neu = ziehe(level, zug, ort);
    if (neu === zug || String(neu.weg.at(-1)) !== String(ort)) return null;
    zug = neu;
  }
  const netz = loslassen(level, zug);
  return luecke(level, netz) ? null : netz;
}

function zufallsnetz(w, level, mindestens = 2) {
  const alle = w.mische(level.maschinen.map((_, i) => i));
  const n = mindestens + Math.floor(w() * (alle.length - mindestens + 1));
  return verlege(level, alle.slice(0, n)) ?? verlege(level, alle.slice(0, 2));
}

/** Zum Rückweg: über dem Tor die fremde Fabrik, in der Halle zu jeder Maschine die umgekehrte. */
export function rueckhalle(level, fabrik) {
  const um = { "+": "-", "*": ":" };
  return {
    tor: [1, 3], dach: { term: fabrik.term, schild: fabrik.schild },
    maschinen: level.maschinen.map(([op, c, r]) => [um[op[0]] + op.slice(1), Math.max(3, c), r]),
    ausgaenge: [{ name: "A", ort: AUSGANG, ziel: [1, 0], zeige: "term", schild: "x" }],
  };
}

/** Aufträge, die auf mindestens zwei Arten gehen. */
function auftragZweiWege(w, runde) {
  const art = runde <= 2 ? 0 : (runde - 3) % 3 === 2 ? 0 : ((runde - 3) % 3) + 1;
  const mit = (maschinen, ziel, schild, mehr = {}) => ({ tor: TOR, maschinen, ausgaenge: [{ name: "A", ort: AUSGANG, ziel, zeige: "beides", schild }], ...mehr });
  if (art === 1) {
    const b = w.aus([2, 3, 4, 5, 6, 7, 8, 9]);
    return mit([[`+${b}`, 3, 1], [`+${2 * b}`, 3, 5], ["+", 5, 3]], [2, 2 * b], `2 · (x + ${b})`, { kopierer: true });
  }
  if (art === 2) {
    const [e, f] = w.aus([[4, 3], [5, 2], [5, 3], [6, 2], [4, 2], [6, 3]]);
    const c = w.aus([10, 20, 30, 40, 50]);
    return mit([[`*${e}`, 3, 1], [`*${f}`, 3, 3], [`*${e + f}`, 3, 5], ["+", 5, 2], [`+${c}`, 6, 4]], [e + f, c], `${e} · x + ${f} · x + ${c}`, { kopierer: true });
  }
  const m = w.aus([2, 3, 4]);
  const b = w.aus([2, 3, 4, 5, 6]);
  return mit(w.mische([`*${m}`, `+${b}`, `+${m * b}`]).map((op, i) => [op, ...PLATZ[3][i]]), [m, m * b], `${m} · (x + ${b})`);
}

// --- Eine Runde beginnt -----------------------------------------------------------------

export function start(variante, rnd) {
  const id = VARIANTEN.some((v) => v.id === variante) ? variante : VARIANTEN[0].id;
  return { zuege: [0, 0], ...neueRunde({ variante: id, runde: 0, punkte: [0, 0], gemeinsam: 0, saat: 1 + Math.floor(rnd() * 2147483000) }) };
}

function neueRunde({ variante, runde: vorher, punkte, gemeinsam, saat }) {
  const w = wuerfel(saat);
  for (let i = 0; i < 3; i++) w();
  const runde = vorher + 1;
  const s = {
    variante, runde, punkte, gemeinsam, phase: "bau",
    netz: [null, null], nachbau: [null, null], fertig: [false, false], auf: [false, false], bereit: [false, false], gewonnen: null,
  };
  if (variante === "wege") {
    s.halle = auftragZweiWege(w, runde);
    s.gleich = 0;
  } else s.halle = halle(material(w, runde));
  if (variante === "geheim") s.zeilen = [[], []];
  if (variante === "rueckweg") { s.fabrik = [null, null]; s.fehler = [0, 0]; }
  if (variante === "ansage") {
    s.phase = "raten";
    s.ansager = (runde - 1) % 2;
    s.netz[s.ansager] = zufallsnetz(w, s.halle, runde > 2 ? 3 : 2);
    // Beim anderen stehen dieselben Maschinen woanders: „die obere“ hilft dann nicht, man muss sagen, was sie rechnet.
    const ops = s.halle.maschinen.map((m) => m[0]);
    s.andereHalle = halle([...ops.slice(1), ops[0]]);
    s.versuche = 0;
    s.daneben = null;
  }
  if (variante === "post") {
    const ersteLoesung = zufallsnetz(w, s.halle, runde > 2 ? 3 : 2);
    let zweite = ersteLoesung;
    for (let i = 0; i < 40 && gleicheLadung(termVon(s.halle, zweite), termVon(s.halle, ersteLoesung)); i++) zweite = zufallsnetz(w, s.halle, runde > 2 ? 3 : 2);
    s.auftrag = [ersteLoesung, zweite].map((n) => termText(s.halle, n));
    s.antwort = [null, null];
  }
  s.saat = w.saat();
  return s;
}

/** Die Halle, in der dieser Sitz gerade baut (oder zuschaut). */
export function halleVon(stand, sitz) {
  if (stand.variante === "ansage" && sitz !== stand.ansager) return stand.andereHalle;
  if (stand.variante === "rueckweg" && stand.phase !== "bau") return rueckhalle(stand.halle, stand.fabrik[1 - sitz]);
  return stand.halle;
}

// --- Züge ---------------------------------------------------------------------------------

/**
 * Prüft einen Zug und gibt den neuen Stand zurück, sonst einen Satz für das Kind.
 * { t: "netz", netz } gebaut · { t: "zahl", x } in die geheime Halle · { t: "term", text } Stille Post ·
 * { t: "aufloesen" } aufgeben · { t: "weiter" } bereit für die nächste Runde
 */
export function zug(stand, sitz, z) {
  const neu = fuehreAus(stand, sitz, z);
  // Mitgezählt, damit ein Gerät die Antwort auf den eigenen Zug von einem Zug des anderen unterscheidet
  return typeof neu === "string" ? neu : { ...neu, zuege: setze(stand.zuege, sitz, stand.zuege[sitz] + 1) };
}

function fuehreAus(stand, sitz, z) {
  if (z?.t === "weiter") {
    if (stand.phase !== "fertig") return "Die Runde läuft noch.";
    const bereit = setze(stand.bereit, sitz, true);
    return bereit[0] && bereit[1] ? neueRunde(stand) : { ...stand, bereit };
  }
  if (stand.phase === "fertig") return "Diese Runde ist schon vorbei.";
  if (z?.t === "netz") {
    const level = halleVon(stand, sitz);
    const netz = pruefeNetz(level, z.netz);
    if (!netz || luecke(level, netz)) return "Das Band ist noch nicht vollständig.";
    if (stand.variante === "wege") return zweiWege(stand, sitz, netz);
    return stand.phase === "bau" ? baue(stand, sitz, netz) : rate(stand, sitz, netz);
  }
  if (stand.phase !== "raten" || stand.fertig[sitz]) return "Das geht gerade nicht.";
  if (z?.t === "zahl" && stand.variante === "geheim") {
    if (!ZAHLEN.includes(z.x)) return "Diese Zahl gibt es hier nicht.";
    if (stand.zeilen[sitz].some((q) => q.x === z.x)) return "Diese Zahl hast du schon geschickt.";
    return { ...stand, zeilen: setze(stand.zeilen, sitz, [...stand.zeilen[sitz], zeile(stand, sitz, z.x)]) };
  }
  if (z?.t === "term" && stand.variante === "post") {
    const t = String(z.text ?? "").slice(0, 60);
    if (!liesTerm(t)) return "Diesen Term kann man nicht lesen.";
    return schliesse({ ...stand, antwort: setze(stand.antwort, sitz, t), fertig: setze(stand.fertig, sitz, true) });
  }
  if (z?.t === "aufloesen" && stand.variante !== "post") {
    if (stand.variante === "ansage") return schliesse({ ...stand, auf: [true, true], fertig: [true, true] });
    return schliesse({ ...stand, auf: setze(stand.auf, sitz, true), fertig: setze(stand.fertig, sitz, true) });
  }
  return "Unbekannter Zug.";
}

const zeile = (stand, sitz, x, mehr = {}) => ({ x, kommt: text(termVon(stand.halle, stand.netz[1 - sitz]), x), ...mehr });
const anzahlMaschinen = (level, netz) => benutzt(level, netz).split(" ").filter(Boolean).length;

function baue(stand, sitz, netz) {
  if (stand.netz[sitz]) return "Du bist schon fertig.";
  if (stand.variante !== "post" && anzahlMaschinen(stand.halle, netz) < 2) return "Nimm mindestens zwei Maschinen, sonst ist es zu leicht.";
  const s = { ...stand, netz: setze(stand.netz, sitz, netz) };
  if (!s.netz[0] || !s.netz[1]) return s;
  s.phase = "raten";
  if (s.variante === "rueckweg") s.fabrik = s.netz.map((n) => { const t = termVon(s.halle, n); return { term: [t.a.z, t.b.z], schild: termText(s.halle, n) }; });
  return s;
}

function rate(stand, sitz, netz) {
  if (stand.fertig[sitz]) return "Du bist schon fertig.";
  const mein = termVon(halleVon(stand, sitz), netz);
  const s = { ...stand, nachbau: setze(stand.nachbau, sitz, netz) };
  const geloest = () => schliesse({ ...s, fertig: setze(s.fertig, sitz, true) });
  if (stand.variante === "geheim") {
    const zeilen = stand.zeilen[sitz];
    if (!zeilen.length) return "Schick zuerst eine Zahl hinein.";
    const soll = termVon(stand.halle, stand.netz[1 - sitz]);
    if (gleicheLadung(mein, soll)) return geloest();
    if (zeilen.some((q) => q.kommt !== text(mein, q.x))) return "Dein Nachbau passt noch nicht zu deinen Zahlen.";
    // Passt zu allen Zahlen, ist aber nicht dieselbe Halle: Das Spiel zeigt eine Zahl, bei der man es sieht.
    const x = [2, 5, 3, 1, 4, 10, 6, 7, 8, 9, 0].find((q) => !zeilen.some((y) => y.x === q) && text(mein, q) !== text(soll, q));
    return { ...s, nachbau: stand.nachbau, zeilen: setze(stand.zeilen, sitz, [...zeilen, zeile(stand, sitz, x, { gegen: true })]) };
  }
  if (stand.variante === "rueckweg") {
    if (gleicheLadung(mein, ladung(1, 0))) return geloest();
    return { ...s, nachbau: stand.nachbau, fehler: setze(stand.fehler, sitz, stand.fehler[sitz] + 1) };
  }
  if (stand.variante === "ansage" && sitz !== stand.ansager) {
    const soll = termVon(stand.halle, stand.netz[stand.ansager]);
    s.versuche = stand.versuche + 1;
    if (gleicheLadung(mein, soll)) return schliesse({ ...s, daneben: null, fertig: [true, true] });
    const x = [2, 1, 5].find((q) => text(mein, q) !== text(soll, q));
    return { ...s, nachbau: stand.nachbau, daneben: { x, dort: text(mein, x), hier: text(soll, x) } };
  }
  return "Das geht gerade nicht.";
}

function zweiWege(stand, sitz, netz) {
  if (!gleicheLadung(termVon(stand.halle, netz), ladung(...stand.halle.ausgaenge[0].ziel))) return "Dein Weg passt noch nicht zum Auftrag.";
  const s = { ...stand, netz: setze(stand.netz, sitz, netz) };
  if (!s.netz[0] || !s.netz[1]) return s;
  if (benutzt(s.halle, s.netz[0]) === benutzt(s.halle, s.netz[1])) return { ...s, gleich: s.gleich + 1 };
  return schliesse({ ...s, fertig: [true, true] });
}

/** Sind beide fertig, wird gezählt und alles aufgedeckt. */
function schliesse(s) {
  if (!s.fertig[0] || !s.fertig[1]) return s;
  let gewonnen;
  if (istGegen(s)) {
    const mass = beide((i) => (s.auf[i] ? Infinity : s.variante === "geheim" ? s.zeilen[i].length : s.fehler[i]));
    gewonnen = beide((i) => mass[i] <= mass[1 - i] && mass[i] < Infinity);
  } else {
    const gut = s.variante === "post" ? kette(s, 0).gut && kette(s, 1).gut : !s.auf[0];
    gewonnen = [gut, gut];
  }
  return {
    ...s, phase: "fertig", gewonnen,
    punkte: istGegen(s) ? beide((i) => s.punkte[i] + (gewonnen[i] ? 1 : 0)) : s.punkte,
    gemeinsam: s.gemeinsam + (!istGegen(s) && gewonnen[0] ? 1 : 0),
  };
}

/** Stille Post: der Weg des Auftrags, den `sitz` bekommen hat, und wo er abgebogen ist. */
export function kette(stand, sitz) {
  const auftrag = liesTerm(stand.auftrag[sitz]);
  const gebautes = termVon(stand.halle, stand.netz[sitz]);
  const antwort = liesTerm(stand.antwort[1 - sitz]);
  const bauGut = gleicheLadung(auftrag, gebautes);
  const leseGut = gleicheLadung(gebautes, antwort);
  return { auftrag: stand.auftrag[sitz], gebaut: termText(stand.halle, stand.netz[sitz]), antwort: stand.antwort[1 - sitz], bauGut, leseGut, gut: gleicheLadung(auftrag, antwort) };
}

/** Wer gewonnen hat, sobald die Runde vorbei ist; zusammen gewinnen beide oder keiner. */
export const ergebnis = (stand) => (stand.phase === "fertig" ? stand.gewonnen : null);

/** Was dieser Sitz wissen darf. Am Ende der Runde ist alles offen. */
export function sicht(stand, sitz) {
  const o = 1 - sitz;
  const s = { ...stand, saat: 0, steht: beide((i) => !!stand.netz[i]) };
  if (stand.phase === "fertig") return s;
  const verdecke = (paar, wert = null) => setze(paar, o, wert);
  s.nachbau = verdecke(stand.nachbau);
  if (!(stand.variante === "post" && stand.phase === "raten")) s.netz = verdecke(stand.netz);
  if (stand.variante === "geheim") s.zeilen = verdecke(stand.zeilen, stand.zeilen[o].map(() => null));
  if (stand.variante === "ansage" && sitz !== stand.ansager) s.daneben = null;
  if (stand.variante === "post") { s.auftrag = verdecke(stand.auftrag); s.antwort = verdecke(stand.antwort); }
  return s;
}

// --- Netze aus dem Netz ---------------------------------------------------------------------

/**
 * Ein Bandnetz kommt vom anderen Gerät. Nur was wirklich ein Netz ist, darf in die Rechnung:
 * bekannte Teile, Felder am Stück, kein Kreis. Sonst null.
 */
export function pruefeNetz(level, roh) {
  if (!roh || !Array.isArray(roh.straenge) || roh.straenge.length > 40) return null;
  const feld = (z) => Array.isArray(z) && z.length === 2 && z.every(Number.isInteger) && z[0] >= 0 && z[1] >= 0 && z[0] < BREITE && z[1] < TIEFE && !unterDach(level, z);
  const kopierer = Object.entries(roh.kopierer ?? {});
  if (kopierer.length > (level.kopierer ? 12 : 0) || !kopierer.every(([id, ort]) => /^k\d+$/.test(id) && feld(ort))) return null;
  const netz = { straenge: [], kopierer: Object.fromEntries(kopierer.map(([id, [c, r]]) => [id, [c, r]])), naechste: Number.isInteger(roh.naechste) ? roh.naechste : 1000 };
  const da = new Map(teile(level, netz).map((t) => [t.id, t]));
  const orte = new Set([...da.values()].map((t) => String(t.ort)));
  if (orte.size !== da.size) return null;
  const ids = new Set();
  const zahl = {};
  for (const s of roh.straenge) {
    if (typeof s?.id !== "string" || s.id.length > 40 || ids.has(s.id)) return null;
    ids.add(s.id);
    const [von, nach] = [da.get(s.von), s.nach === null ? null : da.get(s.nach)];
    if (!von || von.art === "ausgang" || nach === undefined || nach?.art === "tor") return null;
    if (!Array.isArray(s.zellen) || s.zellen.length > BREITE * TIEFE * 2 || !s.zellen.every((z) => feld(z) && !orte.has(String(z)))) return null;
    const neu = { id: s.id, von: s.von, nach: s.nach, zellen: s.zellen.map(([c, r]) => [c, r]) };
    if (bahn(level, netz, neu).some((z, i, w) => i && Math.abs(z[0] - w[i - 1][0]) + Math.abs(z[1] - w[i - 1][1]) !== 1)) return null;
    zahl[`>${s.von}`] = (zahl[`>${s.von}`] ?? 0) + 1;
    if (zahl[`>${s.von}`] > (von.art === "kopierer" ? 3 : 1)) return null;
    if (nach) {
      zahl[`${s.nach}<`] = (zahl[`${s.nach}<`] ?? 0) + 1;
      if (zahl[`${s.nach}<`] > (nach.art === "summe" ? 2 : 1)) return null;
    }
    netz.straenge.push(neu);
  }
  // Kein Kreis: Immer wieder Teile abräumen, in die nichts mehr führt; bleibt etwas übrig, läuft es im Kreis.
  let rest = netz.straenge.filter((s) => s.nach);
  for (;;) {
    const frei = rest.filter((s) => !rest.some((q) => q.nach === s.von));
    if (!frei.length) break;
    rest = rest.filter((s) => !frei.includes(s));
  }
  return rest.length ? null : netz;
}

// --- Terme lesen -------------------------------------------------------------------------------

/** Liest „2 · (x + 3)“ als Ladung a·x + b, auch „2x“ und „(x + 3) · 2“. null, wenn es kein solcher Term ist. */
export function liesTerm(eingabe) {
  const z = String(eingabe).replace(/\s/g, "").replace(/[*⋅]/g, "·").replace(/[-–]/g, "−").match(/\d+|[x+−·()]|./g) ?? [];
  let i = 0;
  const mal2 = (p, q) => (p && q && (p.a.z === 0 || q.a.z === 0) ? ladung(plus(mal(p.a, q.b), mal(q.a, p.b)), mal(p.b, q.b)) : null);
  const teil = () => {
    const t = z[i++];
    if (t === "x") return ladung(1, 0);
    if (/^\d{1,6}$/.test(t ?? "")) return ladung(0, Number(t));
    if (t !== "(") return null;
    const innen = summe();
    return z[i++] === ")" ? innen : null;
  };
  const produkt = () => {
    let p = teil();
    while (p && (z[i] === "·" || z[i] === "x" || z[i] === "(")) { if (z[i] === "·") i++; p = mal2(p, teil()); }
    return p;
  };
  function summe() {
    let s = produkt();
    while (s && (z[i] === "+" || z[i] === "−")) {
      const v = bruch(z[i++] === "+" ? 1 : -1);
      const p = produkt();
      s = p && ladung(plus(s.a, mal(v, p.a)), plus(s.b, mal(v, p.b)));
    }
    return s;
  }
  const alles = summe();
  return alles && i === z.length ? alles : null;
}
