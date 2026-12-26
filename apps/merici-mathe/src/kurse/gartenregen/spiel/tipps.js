// Tippstufen 2 und 3 aus dem jetzigen Stand, ohne Bild und Bedienung. Stufe 1 ist das Feld tipp im Level.
// Grundlage ist der gewinnende Plan, der am besten zu dem passt, was das Kind schon eingestellt hat. Genannt wird immer nur ein Teil:
// ein Wasserhahn, ein Radius oder die Winkelart. Ob ein eingestellter Winkel schon richtig ist, verrät kein Tipp.
import {
  abstand, BEET, BUCHSTABEN, DECKE, fenster, giesse, loese, R_MAX, R_MIN, R_SCHRITT, richtung, rund, SCHRITT, sektoren, summe, versatz, wann, zugAus,
} from "./regeln.js";
import { mit } from "../../spielwerk/satz.js";

const bits = (maske) => { const l = []; for (let i = 0; maske >> i; i++) if ((maske >> i) & 1) l.push(i); return l; };
const reihe = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " und " + l.at(-1));

/** Kleinster Winkel, mit dem ein Sprenger von start aus alle Blumen der Maske trifft, und größter ohne Katze: { winkel, bis, letzte }
 *  oder { katze }, die vorher im Weg liegt */
export function schwenk(lage, { an, start, r }, maske) {
  const m = lage.anschluesse[an], w = bits(maske).map((i) => ({ i, t: wann(fenster(lage.mauern, m, lage.blumen[i], BEET, r), start, 360) }));
  if (w.some((q) => q.t === null)) return { zuKurz: true };
  const letzte = w.reduce((a, b) => (b.t > a.t ? b : a)), winkel = Math.max(SCHRITT, Math.ceil(letzte.t / SCHRITT - 1e-6) * SCHRITT);
  const katzen = lage.katzen.map((p, i) => ({ i, t: wann(fenster(lage.mauern, m, p, DECKE, r), start, 360) }))
    .filter((q) => q.t !== null).sort((a, b) => a.t - b.t), nass = lage.nasse ?? 0;
  if (katzen[nass]?.t <= winkel + 1e-9) return { katze: katzen[0].i };
  return { winkel, bis: katzen[nass] ? Math.ceil(katzen[nass].t / SCHRITT - 1e-6) * SCHRITT - SCHRITT : 360, letzte: letzte.i };
}

/** Kleinster Winkel über alle Radien und Strahlen auf Blumenmitten, mit dem ein Sprenger am Hahn an die Blumen der Maske gießt: { winkel }.
 *  { katze: true }: Auch mit einem Strahl neben der Blume liegt immer eine Katze im Weg. { fern: true }: Das Wasser kommt nicht zu allen */
export function engster(lage, an, maske) {
  const m = lage.anschluesse[an];
  let best = null, knapp = null, da = false;
  for (let r = lage.radius ?? R_MIN; r <= (lage.radius ?? R_MAX); r += R_SCHRITT) {
    const F = bits(maske).map((i) => fenster(lage.mauern, m, lage.blumen[i], BEET, r));
    if (F.includes(null)) continue;
    da = true;
    for (const f of F) {
      const w = [0, f.bis - 0.01].map((d) => schwenk(lage, { an, start: rund(f.mitte + d), r }, maske).winkel);
      if (w[0] && !(best <= w[0] && best)) best = w[0];
      if (w[1] && !(knapp <= w[1] && knapp)) knapp = w[1];
    }
  }
  return (best ?? knapp) ? { winkel: best ?? knapp } : da ? { katze: true } : { fern: true };
}

const gemerkt = new WeakMap();
/** Alle Pläne, die nachweislich gewinnen: { teile (Sektoren), zug (Musterzug dazu), raum (Spielraum des engsten Winkels), rest (Luft bei
 *  der Summe), n (Blumen) } */
function plaene(lage) {
  if (gemerkt.has(lage)) return gemerkt.get(lage);
  const alle = sektoren(lage), l = loese(lage, { ab: lage.ziel, hoechstens: 4000, alle }).wege.map((teile) => ({ teile, zug: zugAus(lage, teile) }))
    .filter((p) => summe(p.zug) <= (lage.summe ?? 1e9) && giesse(lage, p.zug).geschafft)
    .map((p) => ({ ...p, raum: Math.min(...p.teile.map((s) => s.bis - s.winkel)), rest: (lage.summe ?? 1e4) - summe(p.teile),
      n: bits(p.teile.reduce((m, s) => m | s.maske, 0)).length }));
  const ganz = l.filter((p) => p.teile.length === lage.sprenger);
  const aus = ganz.length ? ganz : l;
  gemerkt.set(lage, aus);
  return aus;
}

/**
 * Plan aus genau den Hähnen, Strahlen und Radien, die das Kind eingestellt hat, wenn sie mit passenden Winkeln und etwas Luft gewinnen.
 * Die Pläne des Lösers beginnen immer mitten auf einer Blume, das Kind darf auch daneben anfangen.
 */
function eigener(lage, zug) {
  const S = zug.map(({ an, start, r }) => {
    const m = lage.anschluesse[an], b = lage.blumen.map((p, i) => ({ i, t: wann(fenster(lage.mauern, m, p, BEET, r), start, 360) }))
      .filter((q) => q.t !== null).sort((a, c) => a.t - c.t), l = [];
    let maske = 0;
    for (const { i, t } of b) {
      maske |= 1 << i;
      const s = schwenk(lage, { an, start, r }, maske);
      if (s.winkel === undefined) break;
      if (l.at(-1)?.winkel === s.winkel) l.pop();
      if (s.bis - s.winkel >= 10 || t === b[0].t) l.push({ an, start, r, maske, winkel: s.winkel, bis: s.bis, n: bits(maske).length });
    }
    return l.filter((s) => s.bis - s.winkel >= 10);
  });
  let best = null;
  const tief = (i, teile, maske, w) => {
    if (w > (lage.summe ?? 370) - 10) return;
    if (i < S.length) return S[i].forEach((s) => tief(i + 1, [...teile, s], maske | s.maske, w + s.winkel));
    if (bits(maske).length >= lage.ziel && (!best || w < best.w)) best = { teile, w };
  };
  tief(0, [], 0, 0);
  if (!best) return null;
  const { teile } = best, zugDazu = zugAus(lage, teile);
  return giesse(lage, zugDazu).geschafft ? { teile, zug: zugDazu } : null;
}

/**
 * Bester Plan zum Stand: { plan, teile: je Sektor { s, i (Sprenger), da (steht am richtigen Hahn), start, r (passt schon), dreh } }.
 * Viele richtige Hähne zählen am meisten, dann Strahl und Radius, dann klare Gruppen (viele Blumen, keine doppelt) und viel Spielraum.
 * Ein knapper Plan (unter 15° Luft) kommt nur dran, wenn das Kind seine Hähne schon alle gewählt hat.
 */
export function vergleiche(lage, zug) {
  let best = null;
  for (const plan of plaene(lage)) {
    const teile = plan.teile.map((s) => {
      const i = zug.findIndex((z) => z.an === s.an);
      if (i < 0) return { s, i, da: false, start: false, r: false };
      const dreh = schwenk(lage, { ...zug[i], r: s.r }, s.maske), start = dreh.winkel !== undefined;
      // Der Radius passt, wenn er zum eigenen Strahl passt, oder (solange der Strahl falsch ist) zum Strahl des Plans
      const mitR = schwenk(lage, start ? zug[i] : { ...s, r: zug[i].r }, s.maske);
      return { s, i, da: true, start, r: mitR.winkel !== undefined, dreh, mitR };
    });
    // Strahlen, die zwar gehen, aber zusammen zu viel Winkel brauchen: der mit dem größten Umweg passt nicht
    const da = teile.filter((t) => t.start), umweg = (t) => t.dreh.winkel - t.s.winkel;
    let zuviel = lage.summe ? teile.reduce((n, t) => n + (t.start ? t.dreh : t.s).winkel, 0) - lage.summe : 0;
    for (const t of [...da].sort((a, b) => umweg(b) - umweg(a))) if (zuviel > 0 && umweg(t) > 0) {
      zuviel -= umweg(t);
      t.mitR = schwenk(lage, { ...t.s, r: zug[t.i].r }, t.s.maske);
      (t.start = false), (t.r = t.mitR.winkel !== undefined);
    }
    const wert = teile.reduce((n, t) => n + (t.da ? 1000 : 0) + (t.start ? 40 : 0) + (t.r ? 40 : 0) - 6 * t.s.n, 0) + 18 * plan.n
      - (plan.raum >= 15 && plan.rest >= 15 ? 0 : teile.every((t) => t.da) ? 500 : 1500)
      + 8 * Math.min(...plan.teile.map((s) => s.n)) + Math.min(40, plan.raum)
      + Math.min(60, plan.rest) / 2 + (teile.every((t) => t.start && t.r) ? 400 : 0);
    if (!best || wert > best.wert + 1e-9) best = { plan, teile, wert };
  }
  if (!best || best.teile.every((t) => t.start && t.r)) return best;
  const plan = eigener(lage, zug);
  return plan ? { plan, teile: plan.teile.map((s, i) => {
    const dreh = schwenk(lage, s, s.maske);
    return { s, i, da: true, start: true, r: true, dreh, mitR: dreh };
  }) } : best;
}

/** Sichere Winkel zu den Strahlen, die schon passen, sonst zu denen des Plans: ein Stück über dem kleinsten, soweit Katzen und Summe es zulassen */
export function winkelDazu(lage, teile) {
  let rest = (lage.summe ?? 1e9) - teile.reduce((n, t) => n + t.mitR.winkel, 0);
  return teile.map((t) => {
    const mehr = Math.max(0, Math.min(15, rest, Math.floor((t.mitR.bis - t.mitR.winkel) / 2 / SCHRITT) * SCHRITT));
    rest -= mehr;
    return t.mitR.winkel + mehr;
  });
}

/** Ort eines Hahns im Garten in Worten */
export function lagewort([x, y]) {
  const v = y > 1.2 ? "oben" : y < -1.2 ? "unten" : "", h = x > 1.2 ? "rechts" : x < -1.2 ? "links" : "";
  return v && h ? `${v} ${h}` : v ? `${v} in der Mitte` : h ? `${h} in der Mitte` : "in der Mitte";
}
/** Winkelart im Akkusativ. etwa: so weit um 90° und 180° heißt es „etwa“ */
export function winkelart(w, etwa = 10) {
  if (Math.abs(w - 90) <= etwa) return "etwa einen rechten Winkel";
  if (Math.abs(w - 180) <= etwa) return "etwa einen gestreckten Winkel";
  return `einen ${w < 90 ? "spitzen" : w < 180 ? "stumpfen" : "überstumpfen"} Winkel`;
}
/** Was die Winkelart bedeutet */
const grenze = (w) => (w === 90 || w === 180 ? "" : w < 90 ? ", also weniger als 90°" : w < 180 ? ", also mehr als 90° und weniger als 180°"
  : ", also mehr als 180°");
const weiteste = (lage, s) => { const m = lage.anschluesse[s.an];
  return bits(s.maske).reduce((a, b) => (abstand(m, lage.blumen[b]) > abstand(m, lage.blumen[a]) ? b : a)); };
/** Katze, die nur wegen eines zu großen Radius nass würde */
const zuWeit = (t) => t.mitR?.katze;

/**
 * Tipp zur Stufe 2 oder 3: { text, marken: [{ art: "blume" | "katze" | "hahn", i, s (Farbe des Sprengers) }], hilft }.
 * hilft: was der Tipp vorgibt, zum Prüfen: { sprenger, an | start | r } (nur Stufe 3)
 */
export function rat(lage, zug, stufe, aktiv = 0) {
  const v = vergleiche(lage, zug);
  if (!v) return { text: "Dieser Stand ist nicht mehr zu gewinnen. Beginne von vorn.", marken: [] };
  return (lage.sprenger === 1 ? einer : mehrere)(lage, zug, stufe, v, aktiv);
}

function einer(lage, zug, stufe, { teile: [t] }) {
  const blume = (i) => [{ art: "blume", i, s: 0 }], katze = (i) => [{ art: "katze", i }], { s } = t;
  if (!t.start) {
    if (stufe === 2) return { marken: katze(t.dreh.katze),
      text: "Dreht sich dieser Strahl über alle Blumen, trifft er auch die markierte Katze. Beginne an einer anderen Stelle." };
    const schief = (k) => Math.abs(versatz(richtung(lage.anschluesse[s.an], lage.blumen[k]), s.start)),
      i = bits(s.maske).reduce((a, b) => (schief(b) < schief(a) ? b : a));
    return { text: "Beginne bei der markierten Blume. Dann erreicht das Wasser alle Blumen, bevor es zu einer Katze kommt.",
      marken: blume(i), hilft: { sprenger: 0, start: s.start } };
  }
  if (!t.r) {
    const k = zuWeit(t), weit = weiteste(lage, s);
    if (stufe === 2) return k !== undefined
      ? { text: "Der Strahl passt. Mit diesem Radius trifft das Wasser aber auch die markierte Katze.", marken: katze(k) }
      : { text: "Der Strahl passt. Die markierte Blume steht am weitesten weg, bis dorthin muss das Wasser kommen.", marken: blume(weit) };
    return { text: `Stelle den Radius auf ${mit(s.r, "m")}. ${k !== undefined ? "Dann bleibt die markierte Katze trocken."
      : "Dann kommt das Wasser bis zur markierten Blume."}`, marken: k !== undefined ? katze(k) : blume(weit), hilft: { sprenger: 0, r: s.r } };
  }
  if (stufe === 2) return { marken: blume(t.dreh.letzte),
    text: `${lage.radius ? "Der Strahl passt." : "Strahl und Radius passen."} Schätze den Winkel bis zur markierten Blume.` };
  const w = t.mitR.winkel; // der kleinste, der reicht: Bei 180° soll der Tipp nicht schon die Lösung sein
  return { text: `Du brauchst ${winkelart(w, 0)}${grenze(w)}.`, marken: blume(t.dreh.letzte), hilft: { sprenger: 0 } };
}

/** Frage zur Stufe 2, auf die nur der gemeinte Hahn die Antwort ist. Gibt es keine, dann ohne Merkmal */
function hahnfrage(lage, zug, an, maske) {
  const E = lage.anschluesse.map((_, i) => ({ i, ...engster(lage, i, maske) })), andere = E.filter((e) => e.i !== an),
    frei = andere.filter((e) => zug.every((z) => z.an !== e.i));
  for (const [l, hahn] of [[andere, "Wasserhahn"], [frei, "freien Wasserhahn"]]) {
    if (!l.length) continue;
    const von = `Von welchem ${hahn} aus`, katze = l.some((e) => e.katze);
    if (l.every((e) => !e.winkel)) return katze ? `${von} bleiben dabei alle Katzen trocken?`
      : `${von} kommt das Wasser ${bits(maske).length > 1 ? "zu allen" : "bis dorthin"}?`;
    if (l.every((e) => !e.winkel || e.winkel >= E[an].winkel + 10)) // sonst sieht man den Unterschied kaum
      return `${von} ist der Winkel am kleinsten${katze ? ", ohne dass eine Katze nass wird" : ""}?`;
  }
  return "Setze dafür einen um.";
}

function mehrere(lage, zug, stufe, { teile }, aktiv) {
  const fehlt = teile.filter((t) => !t.da).sort((a, b) => b.s.n - a.s.n);
  if (fehlt.length) {
    const t = fehlt[0], blumen = bits(t.s.maske), n = blumen.length, wer = n === 1 ? "Die markierte Blume" : `Die ${n} markierten Blumen`;
    if (stufe === 2) return { marken: blumen.map((i) => ({ art: "blume", i })),
      text: `${n === 1 ? "Die markierte Blume bekommt einen eigenen Sprenger" : `${wer} schafft ein einziger Sprenger`}. ` +
        hahnfrage(lage, zug, t.s.an, t.s.maske) };
    const belegt = new Set(teile.filter((q) => q.da).map((q) => q.i)), i = belegt.has(aktiv) ? zug.findIndex((_, k) => !belegt.has(k)) : aktiv;
    return { hilft: { sprenger: i, an: t.s.an }, marken: [{ art: "hahn", i: t.s.an, s: i }, ...blumen.map((b) => ({ art: "blume", i: b, s: i }))],
      text: `Setze ${BUCHSTABEN[i]} an den markierten Wasserhahn ${lagewort(lage.anschluesse[t.s.an])}. ` +
        `Von dort erreicht er ${wer.replace("D", "d")}.` };
  }
  const gruppen = [...teile].sort((a, b) => a.s.n - b.s.n).flatMap((t) => bits(t.s.maske).map((i) => ({ art: "blume", i, s: t.i })))
    .filter((q, k, l) => l.findIndex((p) => p.i === q.i) === k); // jede Blume nur ein Ring
  const falsch = teile.filter((t) => !t.r), krumm = teile.filter((t) => !t.start).map((t) => BUCHSTABEN[t.i]).sort();
  if (stufe === 2) return falsch.length || krumm.length
    ? { text: "Die Wasserhähne passen. Die Ringe zeigen, welcher Sprenger welche Blumen gießen kann.", marken: gruppen }
    : { text: `Wasserhähne, Strahlen und Radien passen. Schätze jeden Winkel bis zur markierten Blume, zusammen höchstens ${lage.summe}°.`,
      marken: teile.map((t) => ({ art: "blume", i: t.dreh.letzte, s: t.i })) };
  if (falsch.length) {
    const t = falsch.find((q) => q.i === aktiv) ?? falsch[0], k = zuWeit(t), w = BUCHSTABEN[t.i];
    return { text: `Stelle bei ${w} den Radius auf ${mit(t.s.r, "m")}. ${k !== undefined ? "Dann bleibt die markierte Katze trocken."
      : "Dann kommt das Wasser bis zur markierten Blume."}`,
    marken: k !== undefined ? [{ art: "katze", i: k }] : [{ art: "blume", i: weiteste(lage, t.s), s: t.i }], hilft: { sprenger: t.i, r: t.s.r } };
  }
  const w = winkelDazu(lage, teile);
  const arten = new Map(); // gleiche Winkelarten zusammen nennen
  for (const [k, t] of [...teile.entries()].sort((a, b) => a[1].i - b[1].i)) {
    const art = winkelart(w[k]);
    arten.set(art, [...(arten.get(art) ?? []), BUCHSTABEN[t.i]]);
  }
  const text = [...arten].map(([art, wer], k) => { const mehr = wer.length > 1;
    return reihe(wer) + (k ? " " : mehr ? " brauchen " : " braucht ") + (mehr ? "je " : "") + art; });
  const strahl = !krumm.length ? "Die Strahlen passen schon." : krumm.length === 1 ? `Der Strahl von ${krumm[0]} passt noch nicht.`
    : `Die Strahlen von ${reihe(krumm)} passen noch nicht.`;
  return { text: `${text.join(", ")}. ${strahl}`, marken: gruppen, hilft: { sprenger: teile[0].i } };
}
