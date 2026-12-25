// Regeln des Rechenaufzugs ohne DOM und 3D: Term prüfen, Schritt für Schritt rechnen, Fahrt auswerten, Bestwert, Zufallslagen.
// Ein Term ist eine Liste aus Zahlen (jede Karte höchstens einmal) und den Zeichen + − · : ( )
import { wuerfel } from "../../spielwerk/zufall.js";

export const RECHENZEICHEN = ["+", "−", "·", ":"];
const istZahl = (t) => typeof t === "number",
  istOp = (t) => RECHENZEICHEN.includes(t),
  punkt = (z) => z === "·" || z === ":";

/** "(3+4)·2−5" → [ "(", 3, "+", 4, ")", "·", 2, "−", 5 ] */
export const lies = (text) => (text.match(/\d+|[+−·:()]/g) ?? []).map((t) => (/\d/.test(t) ? Number(t) : t));
/** Liste → Text wie im Buch: (3 + 4) · 2 − 5 */
export const schreibe = (term) => term.map((t) => (istOp(t) ? ` ${t} ` : t)).join("");

/** Was fehlt dem Term noch? null, wenn er fahren kann. stelle = dort gehört etwas hin */
export function luecke(term) {
  if (!term.length) return { text: "Lege zuerst einen Term.", stelle: 0 };
  let offen = 0;
  for (let i = 0; i < term.length; i++) {
    const t = term[i],
      vor = term[i - 1],
      frei = i === 0 || istOp(vor) || vor === "("; // hier muss eine Zahl oder eine Klammer beginnen
    if (istOp(t) && frei) return { text: i ? `Zwischen „${vor}“ und „${t}“ fehlt eine Zahl.` : `Vor „${t}“ fehlt eine Zahl.`, stelle: i };
    if ((istZahl(t) || t === "(") && !frei) return { text: `Zwischen ${name(vor)} und ${name(t)} fehlt ein Rechenzeichen.`, stelle: i };
    if (t === ")") {
      if (!offen) return { text: "Diese Klammer geht zu, aber keine ging auf.", stelle: i };
      if (frei) return { text: vor === "(" ? "In der Klammer steht noch nichts." : `Nach „${vor}“ fehlt eine Zahl.`, stelle: i };
      offen--;
    }
    if (t === "(") offen++;
  }
  const letzte = term[term.length - 1];
  if (istOp(letzte) || letzte === "(") return { text: `Nach „${letzte}“ fehlt eine Zahl.`, stelle: term.length };
  if (offen) return { text: "Eine Klammer ist noch offen.", stelle: term.length };
  if (!term.some(istOp)) return { text: "Ohne Rechnung fährt der Aufzug nicht. Es fehlt ein Rechenzeichen.", stelle: term.length };
  return null;
}
const name = (t) => (istZahl(t) ? String(t) : "der Klammer");

/** Klammern, in denen nur eine Zahl steht, sagen nichts: (5) + 3 → 5 + 3 */
function ohneLeereKlammern(term) {
  const t = [...term];
  for (let i = 1; i < t.length - 1; i++)
    if (t[i - 1] === "(" && istZahl(t[i]) && t[i + 1] === ")") {
      t.splice(i - 1, 3, t[i]);
      i = Math.max(0, i - 3);
    }
  return t;
}

/**
 * Rechnet einen vollständigen Term Schritt für Schritt: Klammer zuerst, Punkt vor Strich, von links nach rechts.
 * Schritt: { term (davor), bei (Platz des Rechenzeichens), a, z, b, wert, stelle (Platz des Ergebnisses im nächsten Term) }
 * fehler: null oder "rest" | "null" | "keller" | "dach", dann ist der letzte Schritt der, der nicht geht.
 * vorfahrt = false rechnet falsch, stur von links nach rechts (für Rückmeldung und Messung).
 */
export function rechne(term, etagen = Infinity, vorfahrt = true) {
  let t = ohneLeereKlammern(term);
  const anfang = t,
    schritte = [];
  while (t.length > 1) {
    const zu = t.indexOf(")"),
      auf = zu < 0 ? -1 : t.lastIndexOf("(", zu),
      ende = zu < 0 ? t.length : zu;
    let bei = -1;
    for (let i = auf + 1; i < ende; i++) if (istOp(t[i]) && (bei < 0 || (vorfahrt && punkt(t[i]) && !punkt(t[bei])))) bei = i;
    const a = t[bei - 1],
      z = t[bei],
      b = t[bei + 1],
      wert = z === "+" ? a + b : z === "−" ? a - b : z === "·" ? a * b : a / b,
      s = { term: t, bei, a, z, b, wert };
    schritte.push(s);
    const fehler = z === ":" && b === 0 ? "null" : !Number.isInteger(wert) ? "rest" : wert < 0 ? "keller" : wert > etagen ? "dach" : null;
    if (fehler) return { anfang, schritte, fehler, ergebnis: null };
    const klammerWeg = auf >= 0 && zu - auf === 4;
    s.stelle = klammerWeg ? auf : bei - 1;
    t = [...t.slice(0, s.stelle), wert, ...t.slice(klammerWeg ? zu + 1 : bei + 2)];
  }
  return { anfang, schritte, fehler: null, ergebnis: t[0] };
}

/**
 * Eine Fahrt. lage: { etagen, gaeste: [Etagen, auf denen noch jemand wartet], geister: [Etagen] }
 * → { schritte, halte (alle Zwischenergebnisse), fehler, geist (Etage oder null), gaeste (die mitkommen) }
 * Nur eine glatte Fahrt bringt Gäste mit: bei Fehler oder Gespenst steigen alle wieder aus.
 */
export function fahrt(lage, term, vorfahrt = true) {
  const { anfang, schritte, fehler } = rechne(term, lage.etagen, vorfahrt),
    halte = (fehler ? schritte.slice(0, -1) : schritte).map((s) => s.wert),
    geist = halte.find((h) => lage.geister.includes(h)) ?? null;
  return { anfang, schritte, halte, fehler, geist, gaeste: fehler || geist !== null ? [] : lage.gaeste.filter((g) => halte.includes(g)) };
}

const liste = (z) => (z.length < 2 ? z.join("") : z.slice(0, -1).join(", ") + " und " + z[z.length - 1]);
const einmal = (z) => [...new Set(z)];
/** Rückmeldung zur Fahrt in ein, zwei Sätzen. kurz: ohne die Haltestellen, wenn noch ein Satz folgt */
export function bericht(lage, f, kurz = false) {
  const s = f.schritte[f.schritte.length - 1],
    rechnung = `${s.a} ${s.z} ${s.b}`;
  // Wer schon eingestiegen war, steigt wieder aus
  const bis = f.geist === null ? f.halte : f.halte.slice(0, f.halte.indexOf(f.geist)),
    folge = lage.gaeste.some((g) => bis.includes(g)) ? "Alle steigen wieder aus." : "Niemand fährt mit.";
  if (f.geist !== null) return `Auf Etage ${f.geist} spukt es. ${folge}`;
  if (f.fehler === "null") return `${rechnung} geht nicht, durch 0 kann man nicht teilen. ${folge}`;
  if (f.fehler === "rest") return `${rechnung} geht nicht auf, die Tür klemmt. ${folge}`;
  if (f.fehler === "keller") return `${rechnung} geht nicht, denn ${s.b} ist größer als ${s.a}. ${folge}`;
  if (f.fehler === "dach") return `${rechnung} = ${s.wert}, aber das Haus hat nur ${lage.etagen} Etagen. ${folge}`;
  const halt = kurz ? "" : `Halt auf ${liste(einmal(f.halte))}. `,
    n = f.gaeste.length;
  if (n) return `${halt}${n === 1 ? "Ein Gast fährt" : zahlwort(n) + " Gäste fahren"} mit.`;
  // Wer die Vorfahrt vergisst, hätte Gäste erwartet: genau das ansprechen
  const stur = fahrt(lage, f.anfang, false),
    erster = f.schritte.find((x, i) => stur.schritte[i] && (x.bei !== stur.schritte[i].bei || x.wert !== stur.schritte[i].wert));
  if (erster && stur.gaeste.length && punkt(erster.z)) return `${halt}Punkt vor Strich, also zuerst ${erster.a} ${erster.z} ${erster.b}.`;
  return kurz ? "Niemand fährt mit." : `${halt}Dort wartet niemand.`;
}
/** Goldener Koffer: Was war an der Vorhersage falsch? "" bei genau richtigen Marken, ohne Marken und bei abgebrochener Fahrt */
export function vorhersage(marken, f) {
  if (!marken.length || f.fehler || f.geist !== null) return "";
  const auf = (a, b) => a - b,
    zuviel = marken.filter((e) => !f.halte.includes(e)).sort(auf),
    fehlt = einmal(f.halte.filter((e) => !marken.includes(e))).sort(auf);
  if (zuviel.length === 1 && fehlt.length === 1) return `${zuviel[0]} war vorhergesagt, der Aufzug hielt auf ${fehlt[0]}.`;
  if (zuviel.length) return `Vorhergesagt ${zuviel.length === 1 ? "war" : "waren"} auch ${liste(zuviel)}, dort hielt er nicht.`;
  return fehlt.length ? `In der Vorhersage ${fehlt.length === 1 ? "fehlte" : "fehlten"} ${liste(fehlt)}.` : "";
}
export const zahlwort = (n) => ["Kein", "Ein", "Zwei", "Drei", "Vier", "Fünf", "Sechs", "Sieben", "Acht"][n] ?? String(n);

// Alle Fahrten, die mit den Karten möglich sind
const STUFE = { "+": 1, "−": 1, "·": 2, ":": 2 };
const speicher = new Map();
/**
 * → [{ maske (Bit je Haltepunkt), text, zahlen }], je Haltfolge der kürzeste Term. karten: verschiedene Zahlen.
 * vorfahrt = false: so, wie jemand plant, der stur von links nach rechts rechnet.
 */
export function alleFahrten({ karten, zeichen, klammern, etagen }, vorfahrt = true) {
  const schluessel = [karten, zeichen, klammern, etagen, vorfahrt].join("|");
  if (speicher.has(schluessel)) return speicher.get(schluessel);
  const voll = (1 << karten.length) - 1,
    je = Array.from({ length: voll + 1 }, () => new Map());
  karten.forEach((k, i) => je[1 << i].set("k", { wert: k, maske: 0, rang: 3, text: String(k), zahlen: 1 }));
  for (let m = 1; m <= voll; m++)
    for (let a = (m - 1) & m; a; a = (a - 1) & m)
      for (const x of je[a].values())
        for (const y of je[m ^ a].values())
          for (const z of zeichen) {
            const wert = z === "+" ? x.wert + y.wert : z === "−" ? x.wert - y.wert : z === "·" ? x.wert * y.wert : x.wert / y.wert;
            if (!(wert >= 0 && wert <= etagen && Number.isInteger(wert))) continue;
            const rang = vorfahrt ? STUFE[z] : 1,
              kx = x.rang < rang,
              ky = y.rang <= rang;
            if ((kx || ky) && !klammern) continue;
            const maske = x.maske | y.maske | (1 << wert),
              text = `${kx ? `(${x.text})` : x.text}${z}${ky ? `(${y.text})` : y.text}`,
              key = wert + "/" + maske + "/" + rang,
              da = je[m].get(key);
            if (!da || text.length < da.text.length) je[m].set(key, { wert, maske, rang, text, zahlen: x.zahlen + y.zahlen });
          }
  const best = new Map();
  for (const t of je)
    for (const e of t.values())
      if (e.maske) {
        const da = best.get(e.maske);
        if (!da || e.text.length < da.text.length) best.set(e.maske, e);
      }
  const alle = [...best.values()].map(({ maske, text, zahlen }) => ({ maske, text, zahlen }));
  if (speicher.size > 12) speicher.clear();
  speicher.set(schluessel, alle);
  return alle;
}
const maskeVon = (etagen) => etagen.reduce((m, e) => m | (1 << e), 0);

/** Kleinste Zahl von Fahrten für alle Gäste mit Musterlösung: { n, terme: ["(3+4)·2−5", …] } oder null */
export function bestwert(lage, vorfahrt = true) {
  const G = maskeVon(lage.gaeste),
    X = maskeVon(lage.geister);
  if (!G) return { n: 0, terme: [] };
  const teile = new Map(); // Gäste einer Fahrt → kürzester Term
  for (const f of alleFahrten(lage, vorfahrt)) {
    if (f.maske & X || !(f.maske & G)) continue;
    const g = f.maske & G,
      da = teile.get(g);
    if (!da || f.text.length < da.length) teile.set(g, f.text);
  }
  let stand = new Map([[0, []]]);
  const gesehen = new Set([0]);
  for (let n = 1; n <= lage.gaeste.length; n++) {
    const neu = new Map();
    for (const [m, terme] of stand)
      for (const [g, text] of teile) {
        const q = m | g;
        if (q === G) return { n, terme: [...terme, text] };
        if (!gesehen.has(q)) (gesehen.add(q), neu.set(q, [...terme, text]));
      }
    stand = neu;
  }
  return null;
}

const ohneDie = (gaeste, fahrten) => gaeste.filter((g) => !fahrten.some((f) => f.includes(g)));
/** Reichen `uebrig` Fahrten für alle Gäste der Lage? */
const reicht = (lage, uebrig) => (bestwert(lage)?.n ?? Infinity) <= uebrig;
/** Ab welcher Fahrt (0 = erste) muss man neu legen, damit es noch gehen kann? fahrten: je Fahrt die Gäste, die mitkamen */
export function neuAb(lage, fahrten) {
  let i = fahrten.length - 1;
  while (i > 0 && !reicht({ ...lage, gaeste: ohneDie(lage.gaeste, fahrten.slice(0, i)) }, lage.fahrten - i)) i--;
  return Math.max(0, i);
}
/** Satz, wenn die restlichen Fahrten nicht mehr für alle reichen können, sonst "" */
export function sackgasse(lage, wartend, uebrig) {
  if (!wartend.length || reicht({ ...lage, gaeste: wartend }, uebrig)) return "";
  return `${liste([...wartend].sort((a, b) => a - b))} passen nicht in ${uebrig === 1 ? "eine Fahrt" : uebrig + " Fahrten"}.`;
}
/** Tipp zum Stand: Sackgasse nennen, sonst Gäste, die zusammen in eine Fahrt passen; "" wenn es nichts zu sagen gibt */
export function standtipp(lage, wartend, uebrig) {
  const zu = sackgasse(lage, wartend, uebrig);
  if (zu) return zu + " Lege eine frühere Fahrt neu.";
  const mit = (bestwert({ ...lage, gaeste: wartend })?.terme ?? []).map((t) => fahrt({ ...lage, gaeste: wartend }, lies(t)).gaeste),
    viele = mit.sort((a, b) => b.length - a.length)[0] ?? [];
  return viele.length > 1 ? `${liste(viele)} passen in eine Fahrt.` : "";
}

/**
 * Balkone: abwechselnd links (−1) und rechts (1), auf einer Seite mindestens 3 Etagen Abstand, rechts erst ab 6 (dort steht der Bus).
 * → Map Etage → Seite oder null, wenn es nicht passt
 */
export function seiten(lage) {
  const alle = [...lage.gaeste, ...lage.geister].sort((a, b) => a - b),
    wahl = [];
  const passt = (e, s) => (s < 0 ? e >= 2 : e >= 6) && !alle.some((q, i) => i < wahl.length && wahl[i] === s && e - q < 3);
  const setze = (i) => {
    if (i === alle.length) return true;
    for (const s of wahl[i - 1] === -1 ? [1, -1] : [-1, 1])
      if (passt(alle[i], s)) {
        wahl.push(s);
        if (setze(i + 1)) return true;
        wahl.pop();
      }
    return false;
  };
  return setze(0) ? new Map(alle.map((e, i) => [e, wahl[i]])) : null;
}

const HOECHSTENS = 3;
/** Geht es auch ohne diese Rechenarten? Dann ist die Lage für die letzte Stufe zu leicht. */
const zuLeicht = (lage) => reicht({ ...lage, zeichen: ["+", "−", "·"] }, HOECHSTENS) && reicht({ ...lage, klammern: false }, HOECHSTENS);
/**
 * Immer neue Lage: erst zwei gute Fahrten wählen, dann Gäste an ihre Halte setzen und Gespenster an andere Etagen.
 * Nur Lagen, die ohne Geteilt oder ohne Klammern nicht in 3 Fahrten gehen (damit auch nie nur mit Plus und Minus).
 */
export function zufallslage(saat) {
  for (let versuch = 0; ; versuch++) {
    const w = wuerfel(saat + versuch * 7919),
      karten = [...w.mische([2, 3, 4, 5, 6, 7]).slice(0, 2), ...w.mische([8, 9, 10, 12, 14, 15, 16, 18, 20]).slice(0, 2)].sort((a, b) => a - b),
      grund = { karten, zeichen: RECHENZEICHEN, klammern: true, etagen: 24 },
      gute = alleFahrten(grund).filter((f) => f.zahlen >= 3 && /[·:]/.test(f.text));
    if (gute.length < 2) continue;
    for (let i = 0; i < 30; i++) {
      const halte = (m) => Array.from({ length: 25 }, (_, e) => e).filter((e) => m & (1 << e)),
        a = w.wahl(gute),
        b = w.wahl(gute),
        gaeste = halte(a.maske | b.maske);
      if (gaeste.length < 5 || gaeste.length > 6 || gaeste[0] < 2) continue;
      const frei = w.mische(Array.from({ length: 21 }, (_, k) => k + 3).filter((e) => !gaeste.includes(e))),
        lage = { ...grund, gaeste, geister: frei.slice(0, w.ganz(1, 2)) };
      if (seiten(lage) && bestwert(lage)?.n === 2 && !zuLeicht(lage)) return { ...lage, fahrten: HOECHSTENS };
    }
  }
}
