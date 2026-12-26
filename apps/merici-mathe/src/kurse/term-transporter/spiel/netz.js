// Das Bandnetz: Wer liefert wohin, was kommt dabei heraus, wann ist es wo?
//
// Reine Daten, kein Bildschirm. Auf den Bändern fahren nur Zahlen; der Weg durch
// die Maschinen ist der Term.
//
// Ein Netz ist { straenge: [{ id, von, nach, zellen }], kopierer: { id: [c, r] } }.
// `von` und `nach` nennen Teile (Tor, Maschine, Zusammenzähler, Kopierer,
// Ausgang), `zellen` die Felder dazwischen. `nach: null` ist ein offenes Ende.

import { KISTE, ladung, liesMaschine, maschinenText, plus, wende, wertBei, zahlText } from "./band.js";

export const BREITE = 9;
export const TIEFE = 6;
const RICHTUNGEN = [[1, 0], [0, 1], [-1, 0], [0, -1]];

export const LEER = Object.freeze({ straenge: [], kopierer: {}, naechste: 1 });
const gleich = (p, q) => p[0] === q[0] && p[1] === q[1];

/** Die fertige Fabrik unter dem Dach belegt zwei mal zwei Felder; das Tor ist ihre Ecke unten rechts. */
export const unterDach = (level, [c, r]) => !!level.dach && c <= level.tor[0] && c > level.tor[0] - 2 && r <= level.tor[1] && r > level.tor[1] - 2;
const drin = (level, z) => z[0] >= 0 && z[1] >= 0 && z[0] < BREITE && z[1] < TIEFE && (gleich(z, level.tor) || !unterDach(level, z));

/** Was aus dem Tor kommt: x selbst, oder was die Fabrik unter dem Dach daraus gemacht hat. */
export const amTor = (level) => (level.dach ? ladung(...level.dach.term) : KISTE);

/** Alle Teile, feste und selbst gesetzte: { id, art, ort, op? } */
export function teile(level, netz) {
  return [
    { id: "tor", art: "tor", ort: level.tor },
    ...level.maschinen.map(([op, c, r], i) => ({ id: `m${i}`, art: op === "+" ? "summe" : "maschine", op, ort: [c, r] })),
    ...level.ausgaenge.map((a) => ({ ...a, id: a.name, art: "ausgang" })),
    ...Object.entries(netz.kopierer).map(([id, ort]) => ({ id, art: "kopierer", ort })),
  ];
}

export const teilBei = (level, netz, ort) => teile(level, netz).find((t) => gleich(t.ort, ort));
const teil = (level, netz, id) => teile(level, netz).find((t) => t.id === id);

/** Der ganze Weg eines Strangs, die beiden Teile eingeschlossen. */
export function bahn(level, netz, s) {
  return [teil(level, netz, s.von).ort, ...s.zellen, ...(s.nach ? [teil(level, netz, s.nach).ort] : [])];
}

/** Läuft der Weg im Feld i geradeaus? Dann waagerecht (0) oder senkrecht (1), sonst -1. */
function achse(weg, i) {
  const [a, b, c] = [weg[i - 1], weg[i], weg[i + 1]];
  if (!a) return -1;
  if (c && (b[0] - a[0] !== c[0] - b[0] || b[1] - a[1] !== c[1] - b[1])) return -1;
  return b[0] !== a[0] ? 0 : 1;
}

/** Feld -> was dort schon liegt: [{ strang, achse }] */
function belegung(level, netz) {
  const m = new Map();
  for (const s of netz.straenge) {
    const weg = bahn(level, netz, s);
    s.zellen.forEach((z, i) => {
      const k = String(z);
      // Ein offenes Ende kreuzt man nicht, man könnte es noch verlängern wollen.
      m.set(k, [...(m.get(k) ?? []), { strang: s.id, achse: !s.nach && i === s.zellen.length - 1 ? -1 : achse(weg, i + 1) }]);
    });
  }
  return m;
}

const kommtRein = (netz, id) => netz.straenge.filter((s) => s.nach === id);
const gehtRaus = (netz, id) => netz.straenge.filter((s) => s.von === id);

function erreicht(netz, von, ziel) {
  const offen = [von];
  const da = new Set();
  while (offen.length) {
    const t = offen.pop();
    if (t === ziel) return true;
    if (da.has(t)) continue;
    da.add(t);
    for (const s of gehtRaus(netz, t)) if (s.nach) offen.push(s.nach);
  }
  return false;
}

/**
 * Wo ein Zug beginnt, wenn man dieses Feld anfasst: { netz, von, weg }.
 * Auf einem Band entsteht ein Kopierer (wenn es ihn im Level gibt), sonst wird
 * ab dort neu verlegt. `von` liefert, `weg` sind die Felder danach.
 */
export function anfassen(level, netz, ort) {
  const t = teilBei(level, netz, ort);
  if (t) {
    if (t.art === "ausgang") return null;
    if (t.art === "kopierer") return gehtRaus(netz, t.id).length < 3 ? { netz, von: t.id, weg: [] } : null;
    return { netz: ohne(netz, gehtRaus(netz, t.id).map((s) => s.id)), von: t.id, weg: [] };
  }
  const hier = netz.straenge.filter((s) => s.zellen.some((z) => gleich(z, ort)));
  if (hier.length !== 1) return null; // leer oder Brücke
  const s = hier[0];
  const i = s.zellen.findIndex((z) => gleich(z, ort));
  const amEnde = !s.nach && i === s.zellen.length - 1;
  if (amEnde || !level.kopierer) return { netz: ohne(netz, [s.id]), von: s.von, weg: s.zellen.slice(0, i + 1) };
  const id = `k${netz.naechste}`;
  return {
    netz: {
      straenge: netz.straenge.flatMap((q) => (q === s
        ? [{ ...s, nach: id, zellen: s.zellen.slice(0, i) }, { ...s, id: `${s.id}+`, von: id, zellen: s.zellen.slice(i + 1) }]
        : [q])),
      kopierer: { ...netz.kopierer, [id]: ort },
      naechste: netz.naechste + 1,
    },
    von: id,
    weg: [],
  };
}

const ohne = (netz, ids) => ({ ...netz, straenge: netz.straenge.filter((s) => !ids.includes(s.id)) });

/** Legt den Zug in das Netz: Jedes Teil auf dem Weg teilt ihn in Stränge. */
export function lege(level, { netz, von, weg }) {
  let n = netz;
  let q = von;
  let zellen = [];
  let nr = n.naechste;
  const fertig = (nach) => {
    n = { ...n, straenge: [...n.straenge, { id: `s${nr++}`, von: q, nach, zellen }] };
    zellen = [];
  };
  for (const z of weg) {
    const t = teilBei(level, netz, z);
    if (!t) { zellen.push(z); continue; }
    // In eine Maschine passt ein Band, in den Zusammenzähler passen zwei.
    if (t.art !== "summe") n = ohne(n, kommtRein(n, t.id).map((s) => s.id));
    fertig(t.id);
    if (z !== weg.at(-1)) n = ohne(n, gehtRaus(n, t.id).map((s) => s.id));
    q = t.id;
  }
  if (zellen.length) fertig(null);
  return { ...n, naechste: nr };
}

/** Darf der Zug in dieses Teil hinein? */
function nimmtAn(level, zug, t) {
  const n = lege(level, zug);
  const letzter = [...zug.weg].reverse().map((z) => teilBei(level, zug.netz, z)).find(Boolean)?.id ?? zug.von;
  if (t.art === "tor" || t.art === "kopierer" || erreicht(n, t.id, letzter)) return false;
  return t.art !== "summe" || kommtRein(n, t.id).length < 2;
}

/**
 * Führt den Zug bis zum Feld unter dem Finger weiter. Springt der Finger über
 * Felder, wird dazwischen der einfachste Weg gesucht. Andere Bänder werden nur
 * gerade überquert; durch Maschinen geht es nur, wenn der Finger darauf zeigt.
 */
export function ziehe(level, zug, ziel) {
  if (!drin(level, ziel)) return zug;
  const start = teil(level, zug.netz, zug.von).ort;
  const ganz = [start, ...zug.weg];
  const schon = ganz.findLastIndex((z) => gleich(z, ziel));
  if (schon === ganz.length - 1) return zug;
  const zurueck = schon >= 0 ? { ...zug, weg: zug.weg.slice(0, schon) } : null;
  // Hinter einer Maschine geht es oft schräg zurück, dicht am ankommenden Band
  // entlang. Das soll es nicht löschen: Gekürzt wird nur das Stück seit der letzten
  // Maschine — oder ganz bewusst, indem man bis auf ein früheres Gerät zurückzieht.
  const seit = ganz.findLastIndex((z) => teilBei(level, zug.netz, z));
  if (zurueck && schon < seit) return teilBei(level, zug.netz, ziel) ? zurueck : zug;
  if (zurueck && ganz.length - 1 - schon <= 3) return zurueck;

  const zielteil = teilBei(level, zug.netz, ziel);
  if (zielteil && !nimmtAn(level, zug, zielteil)) return zurueck ?? zug;
  const letztes = teilBei(level, zug.netz, ganz.at(-1));
  if (letztes?.art === "ausgang") return zug;

  const n = lege(level, zug);
  const belegt = belegung(level, n);
  const ort = ganz.at(-1);
  const vor = ganz.at(-2);
  const dir0 = vor ? RICHTUNGEN.findIndex((d) => d[0] === ort[0] - vor[0] && d[1] === ort[1] - vor[1]) : -1;
  // Eigene Felder dieses Zuges: Das letzte ist die Spitze und zählt nicht als belegt.
  const liegt = (z) => {
    const eigene = ganz.findIndex((q) => gleich(q, z));
    const andere = (belegt.get(String(z)) ?? []);
    return eigene > 0 && eigene < ganz.length - 1 ? [{ achse: achse(ganz, eigene) }] : andere;
  };
  const kreuzung = (z) => ganz.slice(0, -1).some((q) => gleich(q, z)) || zug.netz.straenge.some((s) => n.straenge.some((q) => q.id === s.id) && s.zellen.some((q) => gleich(q, z)));

  const offen = [{ z: ort, d: dir0, preis: 0, weg: [], fest: !letztes && kreuzung(ort) }];
  const best = new Map();
  while (offen.length) {
    offen.sort((a, b) => a.preis - b.preis);
    const k = offen.shift();
    if (k.weg.length && gleich(k.z, ziel)) return { ...zug, weg: [...zug.weg, ...k.weg] };
    const name = `${k.z},${k.d}`;
    if (best.has(name)) continue;
    best.set(name, 1);
    for (const [d, [dc, dr]] of RICHTUNGEN.entries()) {
      if (k.d >= 0 && (d + 2) % 4 === k.d) continue;
      if (k.fest && d !== k.d) continue;
      const z = [k.z[0] + dc, k.z[1] + dr];
      if (!drin(level, z)) continue;
      const t = teilBei(level, zug.netz, z);
      if (t && !gleich(z, ziel)) continue;
      const da = t ? [] : liegt(z);
      if (da.length > 1 || (da.length === 1 && da[0].achse !== 1 - (d % 2))) continue;
      offen.push({ z, d, fest: da.length === 1, weg: [...k.weg, z], preis: k.preis + 1 + (k.d >= 0 && d !== k.d ? 0.2 : 0) + da.length * 1.5 });
    }
  }
  return zurueck ?? zug;
}

/** Finger hoch: hängende Brücken abschneiden, überflüssige Kopierer auflösen. */
export function loslassen(level, zug) {
  const weg = [...zug.weg];
  const n0 = lege(level, { ...zug, weg: [] });
  const liegtDa = (z, i) => !teilBei(level, zug.netz, z) && (n0.straenge.some((s) => s.zellen.some((q) => gleich(q, z))) || weg.slice(0, i).some((q) => gleich(q, z)));
  while (weg.length && liegtDa(weg.at(-1), weg.length - 1)) weg.pop();
  return raeumeAuf(lege(level, { ...zug, weg }));
}

/** Ein Kopierer mit nur einem Band dahinter ist keiner. */
export function raeumeAuf(netz) {
  for (const [id, ort] of Object.entries(netz.kopierer)) {
    const rein = kommtRein(netz, id)[0];
    const raus = gehtRaus(netz, id);
    if (rein && raus.length > 1) continue;
    const { [id]: _, ...kopierer } = netz.kopierer;
    const rest = netz.straenge.filter((s) => s !== rein && !raus.includes(s));
    const neu = rein ? [{ ...rein, nach: raus[0]?.nach ?? null, zellen: [...rein.zellen, ort, ...(raus[0]?.zellen ?? [])] }] : [];
    return raeumeAuf({ ...netz, kopierer, straenge: [...rest, ...neu] });
  }
  return netz;
}

/** Antippen nimmt weg: ein Band, oder am Kopierer alles bis auf das ursprüngliche. */
export function nimmWeg(level, netz, ort) {
  const t = teilBei(level, netz, ort);
  if (t?.art === "kopierer") return raeumeAuf(ohne(netz, gehtRaus(netz, t.id).slice(1).map((s) => s.id)));
  if (t) return netz;
  const s = netz.straenge.findLast((q) => q.zellen.some((z) => gleich(z, ort)));
  return s ? raeumeAuf(ohne(netz, [s.id])) : netz;
}

/** Felder, in denen ein Strang über einen anderen führt. Der spätere liegt oben. */
export function bruecken(netz) {
  const oben = {};
  netz.straenge.forEach((s, i) => {
    oben[s.id] = s.zellen.map((z, k) => (netz.straenge.slice(0, i).some((q) => q.zellen.some((w) => gleich(w, z))) || s.zellen.slice(0, k).some((w) => gleich(w, z)) ? k : -1)).filter((k) => k >= 0);
  });
  return oben;
}

// --- Rechnen --------------------------------------------------------------------

/** Der Term a·x + b an einem Teil (was es ausgibt), oder null, wenn etwas fehlt. */
export function termAn(level, netz, id) {
  if (id === "tor") return amTor(level);
  const t = teil(level, netz, id);
  const rein = kommtRein(netz, id).map((s) => termAn(level, netz, s.von));
  if (rein.length < (t.art === "summe" ? 2 : 1) || rein.includes(null)) return null;
  if (t.art === "maschine") return wende(rein[0], t.op);
  if (t.art === "summe") return ladung(plus(rein[0].a, rein[1].a), plus(rein[0].b, rein[1].b));
  return rein[0];
}

/**
 * Der Term so, wie das Netz ihn baut: (x + 3) + (x + 3), nicht gleich 2x + 6.
 * Summen, in denen eine Zahl steckt, behalten beim Zusammenzählen ihre Klammer.
 * `tor` ist, was aus dem Tor kommt, unter einem Dach also mehr als x.
 */
export function gebaut(level, netz, id, tor = { text: "x", form: "x" }) {
  const lies = (q) => {
    const t = teil(level, netz, q);
    if (t.art === "tor") return tor;
    const rein = kommtRein(netz, q).map((s) => lies(s.von));
    if (t.art === "summe") {
      const [p, r] = rein.sort((v, w) => (v.form === "zahlsumme") - (w.form === "zahlsumme"));
      const beide = p.form === "zahlsumme";
      const k = (v) => (v.form === "zahlsumme" ? `(${v.text})` : v.text);
      return { text: `${beide ? k(p) : p.text} + ${k(r)}`, form: beide || r.form === "zahlsumme" ? "zahlsumme" : "summe" };
    }
    if (t.art !== "maschine") return rein[0];
    const [{ text, form }, { art, wert }] = [rein[0], liesMaschine(t.op)];
    const k = form.endsWith("summe") ? `(${text})` : text;
    if (art === "*") return { text: `${wert} · ${k}`, form: "punkt" };
    if (art === ":") return { text: `${k} : ${wert}`, form: "punkt" };
    return { text: `${text} ${maschinenText(t.op)}`, form: "zahlsumme" };
  };
  return lies(id).text;
}

/** Welche Maschinen benutzt werden — daran erkennt das Spiel einen wirklich anderen Weg. */
export function benutzt(level, netz) {
  const da = new Set();
  const geh = (id) => { da.add(id); kommtRein(netz, id).forEach((s) => geh(s.von)); };
  level.ausgaenge.forEach((a) => geh(a.name));
  return level.maschinen.flatMap(([op], i) => (da.has(`m${i}`) && op !== "+" ? [op] : [])).sort().join(" ");
}

/** Was fehlt noch, bevor es losgehen kann? */
export function luecke(level, netz) {
  for (const a of level.ausgaenge) {
    if (termAn(level, netz, a.name)) continue;
    const seite = level.ausgaenge.length > 1 ? `Zum Ausgang ${a.name}` : "Zum Ausgang";
    const rueck = (id) => {
      const rein = kommtRein(netz, id);
      const t = teil(level, netz, id);
      if (t.art === "summe" && rein.length === 1) return { teil: id, text: "Dem Zusammenzähler fehlt noch ein Band." };
      if (!rein.length && id !== "tor") return { teil: id, text: id === a.name ? `${seite} führt noch kein Band.` : `Zu „${maschinenText(t.op ?? "+0")}“ führt noch kein Band.` };
      return rein.map((s) => rueck(s.von)).find(Boolean) ?? null;
    };
    return rueck(a.name) ?? { teil: a.name, text: `${seite} führt noch kein Band.` };
  }
  return null;
}

// --- Fahrplan --------------------------------------------------------------------
// Zeit in Feldern: Ein Paket braucht ein Zeitstück je Feld. Der Plan steht vor der
// Fahrt vollständig fest; gezeichnet wird daraus nur noch der Zustand zur Zeit t.

const HALT = { maschine: 3, summe: 3, kopierer: 1.2 };

/**
 * fahrten: [{ strang, t0, t1, bis, wert, vor }] — das Paket fährt von t0 bis t1
 * über den Strang und steht bis `bis` an dessen Ende (`vor` Felder davor).
 * halte: [{ teil, art, t0, t1, frage, text, wert }] — was an den Geräten passiert.
 * `kurz` staucht die Halte, für den Serienlauf.
 */
export function fahrplan(level, netz, x, { kurz = 1 } = {}) {
  const fahrten = [];
  const halte = [];
  const ankunft = [];
  const wartet = {};
  const los = (id, t, wert) => {
    for (const s of gehtRaus(netz, id)) {
      const t1 = t + s.zellen.length + (s.nach ? 1 : 0);
      const f = { strang: s.id, t0: t, t1, bis: s.nach ? t1 : Infinity, wert, vor: 0 };
      fahrten.push(f);
      if (s.nach) offen.push({ id: s.nach, t: t1, f });
    }
  };
  const an = ({ id, t, f }) => {
    const p = teil(level, netz, id);
    const { wert } = f;
    if (p.art === "ausgang") {
      f.bis = Infinity;
      ankunft.push({ ausgang: id, t, wert, fahrt: f });
    } else if (p.art === "summe") {
      const a = wartet[id];
      if (!a) { wartet[id] = f; f.vor = 0.72; f.bis = Infinity; return; }
      a.bis = t;
      const summe = plus(a.wert, wert);
      const frage = `${zahlText(a.wert)} + ${zahlText(wert)}`;
      halte.push({ teil: id, art: p.art, t0: t, t1: t + HALT.summe * kurz, frage, text: `${frage} = ${zahlText(summe)}`, wert: summe });
      los(id, t + HALT.summe * kurz, summe);
    } else if (p.art === "maschine") {
      const neu = wertBei(wende(ladung(0, wert), p.op), 0);
      const frage = `${zahlText(wert)} ${maschinenText(p.op)}`;
      halte.push({ teil: id, art: p.art, t0: t, t1: t + HALT.maschine * kurz, frage, text: `${frage} = ${zahlText(neu)}`, wert: neu });
      los(id, t + HALT.maschine * kurz, neu);
    } else {
      f.bis = t + HALT.kopierer * kurz;
      halte.push({ teil: id, art: p.art, t0: t, t1: f.bis, text: `noch einmal ${zahlText(wert)}`, wert });
      los(id, f.bis, wert);
    }
  };
  // Der Reihe nach, was zuerst ankommt: So wartet am Zusammenzähler wirklich das erste.
  const offen = [];
  los("tor", 0, wertBei(amTor(level), x));
  while (offen.length) {
    offen.sort((p, q) => p.t - q.t);
    an(offen.shift());
  }
  return { fahrten, halte: halte.sort((p, q) => p.t0 - q.t0), ankunft, ende: Math.max(0.1, ...fahrten.map((f) => f.t1)) };
}

// --- Wege auf dem Boden ------------------------------------------------------------

/**
 * Punkt auf dem Weg, `s` in Feldern vom Start. Feldmitten liegen auf ganzen Zahlen,
 * Ecken werden als Viertelkreis gefahren. Liefert { c, r, dc, dr }.
 */
export function punktAuf(weg, s) {
  const t = Math.max(0, Math.min(weg.length - 1, s));
  const i = Math.round(t);
  const u = t - i; // -0,5 … 0,5 im Feld i
  const [c, r] = weg[i];
  const vor = weg[i - 1] ? [c - weg[i - 1][0], r - weg[i - 1][1]] : null;
  const nach = weg[i + 1] ? [weg[i + 1][0] - c, weg[i + 1][1] - r] : null;
  const ein = vor ?? nach ?? [1, 0];
  const aus = nach ?? vor ?? [1, 0];
  if (ein[0] === aus[0] && ein[1] === aus[1]) return { c: c + u * ein[0], r: r + u * ein[1], dc: ein[0], dr: ein[1] };
  if (ein[0] === -aus[0] && ein[1] === -aus[1]) { const d = u < 0 ? ein : aus; return { c: c + Math.abs(u) * aus[0], r: r + Math.abs(u) * aus[1], dc: d[0], dr: d[1] }; }
  const w = (u + 0.5) * (Math.PI / 2);
  const [q, p] = [Math.sin(w) / 2, Math.cos(w) / 2];
  // Mittelpunkt des Viertelkreises: die Ecke zwischen Einfahrt und Ausfahrt.
  const m = [c + (aus[0] - ein[0]) / 2, r + (aus[1] - ein[1]) / 2];
  return {
    c: m[0] + ein[0] * q - aus[0] * p, r: m[1] + ein[1] * q - aus[1] * p,
    dc: ein[0] * Math.cos(w) + aus[0] * Math.sin(w), dr: ein[1] * Math.cos(w) + aus[1] * Math.sin(w),
  };
}

/** Höhe über dem Boden: vor einer Brücke hinauf, dahinter hinunter (0 … 1). */
export function hoeheAuf(brueckenfelder, s) {
  let h = 0;
  for (const k of brueckenfelder) { // k zählt in `zellen`, der Weg beginnt ein Feld früher
    const d = Math.abs(s - (k + 1));
    h = Math.max(h, d < 0.4 ? 1 : d > 1 ? 0 : 0.5 + 0.5 * Math.cos(((d - 0.4) / 0.6) * Math.PI));
  }
  return h;
}
