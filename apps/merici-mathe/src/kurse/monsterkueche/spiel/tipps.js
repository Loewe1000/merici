// Tippstufen 2 und 3: schließt nur aus dem, was auf den Notizzetteln steht. Die geheimen Regeln (gast.regel) hungriger Gäste liest hier niemand.
import { ARTEN } from "./arten.js";
import { alleZuege, begruende, hindernis, offen, passt, zahlAus } from "./regeln.js";
import { anf, setze } from "./worte.js";

const name = (g) => ARTEN[g.monster].name;
const einfach = (regel) => (regel.includes("-") ? 0 : 1);

/** Zahl vom Zettel, die gegen eine Regel spricht, mit der kürzesten Begründung. undefined = keine */
function beleg(g, regel) {
  return [...g.gefressen.filter((n) => !passt(regel, n)), ...g.ausgespuckt.filter((n) => passt(regel, n))].sort(
    (a, b) => begruende(regel, a).length - begruende(regel, b).length,
  )[0];
}
/** Was lässt sich ohne Wurf erledigen? null = nichts */
function auswerten(p, g) {
  const m = offen(p, g),
    steht = p.regeln.filter((r) => !g.gestrichen.includes(r)),
    falsch = m.filter((r) => g.gestrichen.includes(r)),
    weg = steht.filter((r) => !m.includes(r)).sort((a, b) => einfach(b) - einfach(a));
  // ohne Portionen hilft nur noch raten: Dafür streicht das Kind zu Recht auch Regeln, die passen könnten
  if (falsch.length && (p.portionen > 0 || falsch.length === m.length)) return { art: "zurueck", gast: g, regel: falsch[0], zahl: falsch.length };
  const klar = weg.find((r) => beleg(g, r) !== undefined);
  if (klar) return { art: "streichen", gast: g, regel: klar, zahl: beleg(g, klar) };
  if (weg.length) return { art: "vergeben", gast: g, regel: weg[0], bei: p.gaeste.find((x) => x.satt && x.regel === weg[0]) ?? null };
  return steht.length === 1 && m.length === 1 ? { art: "nennen", gast: g, regel: steht[0] } : null;
}
/**
 * Welche Zahl hilft bei diesem Gast? Beschrieben wird sie durch zwei Regeln: passt zu `ja`, aber nicht zu `nein`. Gewählt wird das Paar, bei dem
 * auch die ungünstigste solche Zahl noch viel verrät. ende: letzte Ziffer, mit der es am leichtesten geht.
 */
function werfen(p, g) {
  const m = offen(p, g),
    zahlen = alleZuege(p).filter((k) => !hindernis(p, g, k)).map(zahlAus),
    teilt = new Map(zahlen.map((n) => [n, m.filter((r) => passt(r, n)).length])),
    wert = (n) => Math.min(teilt.get(n), m.length - teilt.get(n)) / m.length;
  let best = null;
  for (const ja of m)
    for (const nein of m) {
      const gut = zahlen.filter((n) => passt(ja, n) && !passt(nein, n));
      if (!gut.length) continue;
      // fast gleich gute Paare: lieber 2 und 3 als 2 und 9, und nichts, was sich nur umständlich sagen lässt
      const klein = (parseInt(ja) + parseInt(nein)) / 10,
        note = Math.min(...gut.map(wert)) * 100 + einfach(ja) + einfach(nein) + gut.length / 100 - klein - (gesucht(ja, nein).includes("„") ? 8 : 0);
      if (!best || note > best.note) best = { note, ja, nein, gut };
    }
  if (!best) return null;
  const { ja, nein, gut, note } = best,
    je = (z) => gut.filter((n) => n % 10 === z).length,
    ende = [...new Set(gut.map((n) => n % 10))].reduce((a, b) => (je(b) > je(a) ? b : a));
  return { art: "werfen", gast: g, regeln: m, ja, nein, ende, zahlen: gut.filter((n) => n % 10 === ende), note };
}

/**
 * Was hilft als Nächstes? dran: Nummer des gewählten Gastes, bei ihm bleibt der Tipp, wenn es geht. Auswerten geht vor Werfen, denn es kostet nichts.
 * { art: "fertig" | "zurueck" | "streichen" | "vergeben" | "nennen" | "werfen" | "raten" | "nichts", gast, … }
 */
export function rat(p, dran = 0) {
  const hungrig = p.gaeste.filter((g) => !g.satt),
    hier = p.gaeste[dran],
    wer = [...hungrig.filter((g) => g === hier), ...hungrig.filter((g) => g !== hier)];
  if (!wer.length) return { art: "fertig" };
  for (const g of wer) {
    const t = auswerten(p, g);
    if (t && (g === wer[0] || t.art !== "vergeben")) return t; // zum Wechseln muss es sich lohnen
  }
  if (p.portionen < 1) {
    const g = wer.find((x) => offen(p, x).length > 1) ?? wer[0];
    return { art: "raten", gast: g, regeln: offen(p, g).filter((r) => !g.gestrichen.includes(r)) };
  }
  const zuege = wer.filter((g) => offen(p, g).length > 1).map((g) => werfen(p, g)).filter(Boolean),
    best = zuege.reduce((a, b) => (a && b.note <= a.note * 1.5 ? a : b), null);
  return best ?? { art: "nichts", gast: wer[0] };
}

// ---- Texte ----
const und = (l) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} und ${l.at(-1)}` : l[0]);
const PROBE = Array.from({ length: 990 }, (_, i) => i + 10);
const WORTE = new Map();
/**
 * Beschreibt die Zahlen, die zu `ja` passen, aber nicht zu `nein`, nur mit Teilern: „die durch 2, aber nicht durch 3 teilbar ist“.
 * Bei Regeln mit Ausnahme fällt Doppeltes weg. Probiert wird, ob eine Fassung wirklich genau diese Zahlen meint.
 */
export function gesucht(ja, nein) {
  const k = `${ja} ${nein}`;
  if (!WORTE.has(k)) WORTE.set(k, beschreibe(ja, nein));
  return WORTE.get(k);
}
function beschreibe(ja, nein) {
  const [a, b] = ja.split("-").map(Number),
    [c, d] = nein.split("-").map(Number),
    ohne = b ? [b] : [],
    mit = d ? [a, d] : [a],
    fassungen = [[[a], ohne], [[a], [...ohne, c]], [[a], [c]], [[mit.at(-1)], ohne], [mit, ohne]],
    genau = ([x, y]) => PROBE.every((n) => (x.every((t) => n % t === 0) && y.every((t) => n % t)) === (passt(ja, n) && !passt(nein, n))),
    f = fassungen.find(genau);
  if (!f) return `die zu ${anf(ja)} passt, aber nicht zu ${anf(nein)}`;
  const [x, y] = f.map((l) => l.map((t) => `durch ${t}`));
  return `die ${und(x)}${y.length ? `, aber nicht ${y.join(" und nicht ")}` : ""} teilbar ist`;
}
const schliesstAus = (a, b) => !PROBE.some((n) => passt(a, n) && passt(b, n));
const paar = (t) => [t.ja, t.nein].sort((a, b) => parseInt(a) - parseInt(b)).map(anf).join(" oder zu ");
/** Stufe 2: wo es weitergeht. hier = gewählter Gast. Geht es bei einem anderen weiter, sagt sie nur das */
export function tippBlick(t, hier = t.gast) {
  const n = t.gast && name(t.gast);
  if (hier !== t.gast) return `${hier.satt ? `${name(hier)} ist schon satt.` : `Bei ${n} kommst du gerade leichter weiter.`} Tippe auf ${n}.`;
  switch (t.art) {
    case "fertig":
      return "Alle Gäste sind satt.";
    case "zurueck":
      return `Bei ${n} ${t.zahl === 1 ? "ist eine Regel" : `sind ${t.zahl} Regeln`} zu viel gestrichen. ` +
        "Vergleiche die gestrichenen Regeln noch einmal mit den Notizen.";
    case "streichen":
      return t.gast.gefressen.includes(t.zahl)
        ? `${n} hat ${t.zahl} gefressen. Zu ${t.zahl} passen nicht alle Regeln, die bei ${n} noch offen sind.`
        : `${n} hat ${t.zahl} ausgespuckt. Trotzdem ist bei ${n} noch eine Regel offen, zu der ${t.zahl} passt.`;
    case "vergeben":
      return `Jede Regel gibt es nur einmal. Bei ${n} ist noch eine Regel offen, die ein anderer Gast hat.`;
    case "nennen":
      return `Bei ${n} ist nur noch eine Regel offen, und sie passt zu allen Notizen. Mehr Würfe brauchst du für ${n} nicht.`;
    case "raten":
      return `Es ist keine Portion mehr da, und bei ${n} ${t.regeln.length === 1 ? "bleibt nur eine Vermutung" : `sind noch ${t.regeln.length} Regeln offen`}. ` +
        `Ein falscher Tipp beendet den Abend.`;
    case "nichts":
      return `Mit diesen Keksen lässt sich gerade nichts Neues herausfinden. Wirf irgendeine Zahl, dann kommen neue Kekse.`;
    default:
      if (t.regeln.length === 2) return `Für ${n} kommen noch ${und(t.regeln.map(anf))} infrage. Suche eine Zahl, die nur zu einer davon passt.`;
      return `Für ${n} kommen noch ${t.regeln.length} Regeln infrage. ` +
        `Suche eine Zahl, die zu ${paar(t)} passt${schliesstAus(t.ja, t.nein) ? "" : ", aber nicht zu beiden"}.`;
  }
}
/** Stufe 3: der nächste Zug, bei einem Wurf nur die Art der Zahl und ihre letzte Ziffer. Ist gerade ein anderer Gast gewählt, beginnt sie mit dem Wechsel */
export function tippZug(t, hier = t.gast) {
  const n = t.gast && name(t.gast),
    fremd = hier !== t.gast;
  switch (t.art) {
    case "zurueck":
      return fremd
        ? `Tippe auf ${n} und dort auf ${anf(t.regel)}, dann ist die Regel wieder offen. Nichts in den Notizen spricht dagegen.`
        : `Nichts in den Notizen spricht bei ${n} gegen ${anf(t.regel)}. Tippe die Regel an, dann ist sie wieder offen.`;
    case "streichen": {
      const grund = setze(begruende(t.regel, t.zahl)),
        was = `${n} hat ${t.zahl} ${t.gast.gefressen.includes(t.zahl) ? "gefressen" : "ausgespuckt"}`;
      return fremd ? `Tippe auf ${n} und streiche ${anf(t.regel)}. ${was}. ${grund}` : `${grund} ${was}, also streiche ${anf(t.regel)}.`;
    }
    case "vergeben":
      return (
        (fremd ? `Tippe auf ${n}. ` : "") +
        (t.bei ? `${anf(t.regel)} ist schon die Regel von ${name(t.bei)}.` : `${anf(t.regel)} gehört einem anderen Gast, sonst bliebe dort keine Regel übrig.`) +
        ` Streiche sie bei ${n}.`
      );
    case "nennen":
      return fremd
        ? `Tippe auf ${n}. Dort bleibt nur ${anf(t.regel)}, also tippe auf „Das ist die Regel“.`
        : `Für ${n} bleibt nur ${anf(t.regel)}. Tippe auf „Das ist die Regel“.`;
    case "raten":
      return (
        (fremd ? `Tippe auf ${n}. ` : "") +
        "Die Notizen verraten nicht mehr, jetzt musst du raten. " +
        (t.regeln.length === 1 ? `Nenne ${anf(t.regeln[0])} oder entscheide dich um.` : `Streiche bei ${n} alle Regeln bis auf eine und nenne sie.`)
      );
    case "werfen":
      return `${fremd ? `Tippe auf ${n} und lege` : `Lege für ${n}`} eine Zahl, ${gesucht(t.ja, t.nein)}. Das geht mit der ${t.ende} am Ende.`;
    default:
      return tippBlick(t);
  }
}
