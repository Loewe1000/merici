// Texte und Formelsatz des Spiels
import { MINUS, bruch, formel, hoch, op, zahl } from "../../spielwerk/satz.js";
import { GRUND, HOCH, istBruch, istMinus, potenz, vergleiche, zahlVon } from "./potenz.js";
import { DU, bewerte, nochMoeglich, paarChance, paarStand, paarVon, passt, teilVon, turm, werVon } from "./regeln.js";

/** Karte als Formel: −3, 1/2 mit Bruchstrich */
export const karteHtml = (k) => (istBruch(k) ? bruch(...k.split("/")) : k.replace("-", MINUS));
/** Karte zum Vorlesen */
export const karteText = (k) => k.replace("-", "minus ").replace("1/2", "ein halb").replace("1/3", "ein Drittel");
/** Grundzahl, wenn nötig mit Klammer */
export const grundHtml = (k) => (istMinus(k) || istBruch(k) ? `(${karteHtml(k)})` : karteHtml(k));
export const potenzHtml = (g, h) => grundHtml(g) + hoch(karteHtml(h));
const HAKEN = `<svg viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0.5 12L3 10.5L6 19L10 0.8"/></svg>`,
  wurzel = (grad, html) =>
    `<span class="wz">${grad > 2 ? `<span class="grad">${grad}</span>` : ""}${HAKEN}<span class="dach">${html}</span></span>`;

/** Wert als Formel. Das ungefähr-Zeichen steht mit dabei, wenn gerundet ist */
export function wertHtml(p, zeichen = true) {
  if (p.ungefaehr) return (zeichen ? "≈\u2009" : "") + zahl(Math.round(p.w * 100) / 100).replace(/^(\d+)$/, "$1,00");
  return p.n === 1 ? zahl(p.z) : (p.z < 0 ? MINUS : "") + bruch(zahl(Math.abs(p.z)), zahl(p.n));
}
/** Potenz mit Zwischenschritt und Wert */
export function rechnung(g, h) {
  const p = potenz(g, h),
    e = zahlVon(h),
    m = Math.abs(e),
    betrag = g.replace("-", ""),
    glied = [potenzHtml(g, h)],
    H = (n) => hoch(n);
  if (istBruch(h)) {
    glied.push(wurzel(+h.split("/")[1], karteHtml(g)));
    return glied.join(op("=")) + op(p.ungefaehr ? "≈" : "=") + wertHtml(p, false);
  }
  if (e < 0 && istBruch(g)) glied.push(m === 1 ? "" : g.split("/")[1] + H(m)); // Kehrwert
  else if (e < 0) glied.push(m === 1 && !istMinus(g) ? "" : bruch("1", grundHtml(g) + (m === 1 ? "" : H(m))));
  else if (e > 1 && istBruch(g)) glied.push(bruch("1", g.split("/")[1] + H(m)));
  else if (e > 1 && istMinus(g)) glied.push((e % 2 ? MINUS : "") + betrag + H(m));
  else if (e > 1) glied.push(Array(e).fill(g).join(op("·")));
  return [...glied.filter(Boolean), wertHtml(p)].join(op("="));
}

const LAGE = ["linker", "mittlerer", "rechter"],
  LAGE_WEN = ["linken", "mittleren", "rechten"];
/** „Dein linker Turm“, „Der linke Turm des Marders“ */
export const turmName = (paar, wer) => (wer === DU ? `Dein ${LAGE[paar]} Turm` : `Der ${LAGE[paar].slice(0, -1)} Turm des Marders`);
const inTurm = (paar, wer, ich = DU) => (wer === ich ? `in ${ich === DU ? "deinen" : "seinen"} ${LAGE_WEN[paar]} Turm`
  : wer === DU ? `in deinen ${LAGE_WEN[paar]} Turm` : `in den ${LAGE_WEN[paar]} Turm des Marders`);
export const teilName = (k) => (teilVon(k) === GRUND ? "Grundzahl" : "Hochzahl");
const f = (html) => formel(html),
  zeile = (html) => `<span class="zeile">${f(html)}</span>`; // Rechnung in eigener Zeile
export const zugSatz = (zug) => `Der Marder legt ${f(karteHtml(zug.karte))} als ${teilName(zug.k)} ${inTurm(paarVon(zug.k), werVon(zug.k), 1)}.`;

export function warumNicht(o, karte, teil) {
  if (karte === "0") return "Die 0 passt nur in die Hochzahl, denn 0 hoch 0 ist nicht festgelegt.";
  if (istMinus(karte)) return teil === GRUND ? "Negative Zahlen passen in diesem Level nur in die Hochzahl." : "";
  return "Brüche passen in diesem Level nur in die Grundzahl.";
}

export const NEU = {
  null: `Neu im Stapel ist die ${f("0")}. Sie passt nur in die Hochzahl. Was ist eine Zahl hoch ${f("0")}?`,
  oben: `Neu im Stapel sind negative Zahlen. Hier passen sie nur in die Hochzahl.${zeile(rechnung("4", "-2"))}`,
  unten: `Negative Zahlen dürfen jetzt auch in die Grundzahl. Ist der Wert negativ, geht es als Schacht nach unten.${zeile(rechnung("-2", "3"))}`,
  bruch: `Neu im Stapel sind Brüche, hier nur als Grundzahl. Negative Zahlen passen nur in die Hochzahl.${zeile(rechnung("1/2", "2"))}`,
  wurzel: `Brüche dürfen jetzt auch in die Hochzahl. Dann ist es eine Wurzel.${zeile(rechnung("9", "1/2"))}`,
};

// ---------- Tipps ----------
const die = (k) => `${istBruch(k) ? "" : "die "}${f(karteHtml(k))}`;
/** Was über die Karte immer stimmt, ganz gleich, was noch daneben gelegt wird */
function wissen(karte, teil) {
  const w = zahlVon(karte);
  if (teil === HOCH && w === 0) return `Hoch ${f("0")} ergibt immer ${f("1")}.`;
  if (teil === HOCH && w < 0) return "Eine negative Hochzahl bedeutet 1 geteilt durch die Potenz.";
  if (teil === HOCH && istBruch(karte))
    return `Als Hochzahl bedeutet ${f(karteHtml(karte))} die ${karte === "1/2" ? "Quadratwurzel" : "dritte Wurzel"}.`;
  if (teil === GRUND && w === 1) return `Als Grundzahl ergibt ${f("1")} immer den Wert ${f("1")}.`;
  if (teil === GRUND && w < 0) return "Als Grundzahl ergibt sie positive und negative Werte, je nach Hochzahl.";
  if (teil === GRUND && istBruch(karte)) return "Als Grundzahl wird der Wert mit positiver Hochzahl klein, mit negativer groß.";
  return "Überlege, bei wem und in welchem Kästchen sie am meisten bewirkt.";
}
export const guterZug = (s) => bewerte(s, 2)[0];
export const VERLOREN = "Diese Partie kannst du nicht mehr gewinnen. Beginne neu.";
/** Stufe 2: welches Paar jetzt zählt und wie es dort steht */
export function tippLage(s, z = guterZug(s)) {
  if (!nochMoeglich(s)) return VERLOREN;
  const p = paarVon(z.k);
  if (abgehakt(s, p)) return `Das ${LAGE[p].slice(0, -1)} Paar ist so gut wie entschieden. Dort kannst du eine Karte ablegen, die dir sonst schadet.`;
  const [du, er] = [turm(s.felder, p, 0), turm(s.felder, p, 1)],
    partner = s.felder[z.k ^ 1],
    wert = (t) => f(wertHtml(t)),
    lage = er ? `Der Marder hat dort schon den Wert ${wert(er)}. Kommst du mit deinem Turm darüber?`
      : du ? `Du hast dort schon den Wert ${wert(du)}. Halte den Marder darunter.`
        : partner !== null
          ? `${werVon(z.k) === DU ? "Bei dir" : "Beim Marder"} steht dort schon ${die(partner)} als ${teilName(z.k ^ 1)}. ` +
            `Welche ${teilName(z.k)} macht daraus ${werVon(z.k) === DU ? "viel" : "wenig"}?`
          : "Willst du dort deinen Turm stärken oder den des Marders schwächen?";
  return `Im ${LAGE_WEN[p]} Paar bewirkst du jetzt am meisten. ${lage}`;
}
const abgehakt = (s, p) => Math.abs(paarChance(s.o, s.felder, p) - 0.5) > 0.46;
/** Nennt Stufe 3 das Kästchen (sonst die Karte)? */
export const nenntKasten = (s, z) => s.felder[z.k ^ 1] !== null && !abgehakt(s, paarVon(z.k));
/** Stufe 3: Kästchen oder Karte des nächsten guten Zugs, nie beides */
export function tippZug(s, z = guterZug(s)) {
  if (!nochMoeglich(s)) return VERLOREN;
  if (abgehakt(s, paarVon(z.k))) return `Leg jetzt ${die(z.karte)} dort ab. Sonst nimmt sie der Marder, und er kann sie besser brauchen als du.`;
  if (!nenntKasten(s, z)) return `Nimm jetzt ${die(z.karte)}. ${wissen(z.karte, teilVon(z.k))}`;
  const teil = teilVon(z.k),
    partner = s.felder[z.k ^ 1],
    wert = (k) => (teil === GRUND ? potenz(k, partner) : potenz(partner, k)),
    karten = [...new Set(s.offen)].filter((k) => passt(s.o, k, teil)),
    eigen = werVon(z.k) === DU,
    beste = karten.every((k) => vergleiche(wert(z.karte), wert(k)) * (eigen ? 1 : -1) >= 0);
  const wo = LAGE_WEN[paarVon(z.k)];
  return `Jetzt zählt die ${teilName(z.k)} ${eigen ? `in deinem ${wo} Turm` : `im ${wo} Turm des Marders`}. ${
    beste && karten.length > 1 ? `Welche offene Karte macht den Wert dort am ${eigen ? "größten" : "kleinsten"}?`
      : "Rechne für jede offene Karte aus, welcher Wert dort entsteht."}`;
}

// ---------- Ergebnis ----------
/** Potenz mit Wert, auf Wunsch gleich mit dem anderen Turm des Paars verglichen */
function kurz([g, h], x = null, anderer = null) {
  const p = potenz(g, h);
  return `${potenzHtml(g, h)}${op(p.ungefaehr ? "≈" : "=")}${wertHtml(p, false)}${anderer ? op(ZEICHEN[x]) + wertHtml(anderer, false) : ""}`;
}
const fall = (art, titel, html) => `<span class="fall ${art}"><small>${titel}</small>${f(html)}</span>`;
/** Rückblick zu groessterFehler: der Zug, sein Grund und beide Rechnungen am selben Turm */
export function rueckblickHtml(e, felder) {
  if (!e) {
    const knapp = knappstes(felder, -1);
    return `Kein Zug war deutlich schlechter als der beste. ${knapp ? `Am knappsten war dieses Paar:${zeile(knapp)}` : ""}`;
  }
  const { zug, grund, statt } = e,
    i = statt.k >> 1,
    gegen = turm(felder, i >> 1, 1 - (i & 1)),
    satz = `Viel gekostet hat dich Zug ${e.nr}, ${die(zug.karte)} als ${teilName(zug.k)} ${inTurm(paarVon(zug.k), werVon(zug.k))}.${
      zug.k >> 1 === i ? "" : ` Wichtiger war da ${turmKurz(statt.k)}.`}`;
  if (!grund) return `${satz}<span class="faelle">${fall("schlecht", "so kam es", kurz(felder.slice(i * 2, i * 2 + 2)))}</span>`;
  const anderer = grund.gekippt && !grund.gegen.includes(0) ? gegen : null;
  return `${satz}<span class="faelle">${fall("schlecht", "so kam es", kurz(grund.war, grund.gegen[0], anderer))}${
    fall("gut", `mit ${f(karteHtml(statt.karte))} statt ${f(karteHtml(felder[grund.k]))}`, kurz(grund.waere, grund.gegen[1], anderer))}</span>`;
}
const turmKurz = (k) => (werVon(k) === DU ? `dein ${LAGE[paarVon(k)]} Turm` : `der ${LAGE[paarVon(k)].slice(0, -1)} Turm des Marders`);
/** Das knappste Paar, das DU gewonnen (1) oder verloren (−1) hat, als Formel */
function knappstes(felder, wer) {
  const paare = paarStand(felder)
      .map((x, p) => ({ x, a: felder.slice(p * 4, p * 4 + 4) }))
      .filter((q) => q.x === wer)
      .map((q) => ({ ...q, A: potenz(q.a[0], q.a[1]).w, B: potenz(q.a[2], q.a[3]).w })),
    abstand = (q) => (Math.min(q.A, q.B) > 0 ? Math.max(q.A, q.B) / Math.min(q.A, q.B) : Infinity),
    eng = paare.sort((q, r) => abstand(q) - abstand(r))[0];
  return eng ? `${potenzHtml(eng.a[0], eng.a[1])}${op(ZEICHEN[wer])}${potenzHtml(eng.a[2], eng.a[3])}` : "";
}
export function schoenstesPaar(felder) {
  const html = knappstes(felder, 1);
  return html ? `Dein knappstes Paar:${zeile(html)}` : "";
}
export const ZEICHEN = { 1: "&gt;", "-1": "&lt;", 0: "=" };
