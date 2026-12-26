// Alle Sätze des Spiels.
import { kettenHtml, satzHtml, term } from "./schrift.js";
import { kette, thema, wert } from "./thema.js";

const kurzeKette = (t, kurz) => kettenHtml(kette(t, kurz));
/** Jedes Ende behält für die ganze Partie sein Schild, egal wie sich die Schlange windet */
export const ENDE = { links: "A", rechts: "B" };
export const schild = (seite) => `<b class="kenn ${ENDE[seite]}">${ENDE[seite]}</b>`;
const anEnde = (seite) => `<span class="eng">an Ende ${schild(seite)}</span>`;
export const steinHtml = (s) => `<span class="eng">${term(s[0])}<span class="tr">|</span>${term(s[1])}</span>`;
const anzahl = (n) => `${n} ${n === 1 ? "Stein" : "Steine"}`;
const und = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " und " + l.at(-1));
const wieViele = (n) => (n > 1 ? n : n ? "einer" : "keiner"),
  es = (n) => (n > 1 ? `waren es ${n}` : `war es ${wieViele(n)}`);
const gross = (t) => t.replace(/an Ende/, "An Ende");

/** Umformungen vom einen Term zum anderen, verbunden am ersten gemeinsamen Glied: √20 = √2·√10, nicht √20 = 2√5 = √20 = √2·√10 */
export function verbinde(a, b, kurz) {
  const x = kette(a, kurz),
    y = kette(b, kurz),
    i = x.findIndex((t) => y.includes(t));
  return [...x.slice(0, i + 1), ...y.slice(0, y.indexOf(x[i])).reverse()];
}
/** Zwei Hälften liegen aneinander */
export const naht = (a, b, kurz) => (a === b ? "Beide Hälften sind gleich." : kettenHtml(verbinde(a, b, kurz)));
export const erLegt = (seite, a, b, kurz) => `Der Maulwurf legt ${anEnde(seite)} an${a === b ? "." : ":"}<br>${naht(a, b, kurz)}`;
/** Falsch angelegt: alle Werte nebeneinander, dann die Folge */
export function daneben(seite, an, stein, gezogen, kurz) {
  const hat = stein[0] === stein[1] ? [stein[0]] : stein;
  return `${gross(anEnde(seite))} liegt ${kurzeKette(an, kurz)}. Dein Stein hat ${und(hat.map((t) => kurzeKette(t, kurz)))}.<br>Er passt nicht, ` +
    (gezogen ? "du ziehst einen dazu." : "und der Rest ist leer. Der Maulwurf ist dran.");
}
/** Zu Unrecht gepasst: sagt nur, an welchem Ende es gegangen wäre */
export const verpasst = (seite, gezogen) => `${gross(anEnde(seite))} passt einer deiner Steine.<br>` +
  (gezogen ? "Du ziehst einen dazu und bist weiter dran." : "Der Rest ist leer, darum ist jetzt der Maulwurf dran.");
export const erPasst = (enden) => `Der Maulwurf passt. Er hat nichts für ${und([...new Set(enden)].map(term))}.`;

export function siegText(p) {
  const n = p.hand.ich.length,
    m = p.hand.er.length;
  if (p.fertig.grund === "leer") return `Du bist alle Steine los, der Maulwurf hat noch ${anzahl(m)}.`;
  return "Keiner kann mehr legen. " + (n === m ? `Ihr habt beide noch ${anzahl(n)}, bei gleich vielen gewinnst du.`
    : `Du hast noch ${anzahl(n)}, der Maulwurf ${m}.`);
}
export function verlustText(p) {
  const n = p.hand.ich.length;
  if (p.fertig.grund === "leer") return `Der Maulwurf ist alle Steine los, du hast noch ${anzahl(n)}.`;
  return `Keiner kann mehr legen. Du hast noch ${anzahl(n)}, der Maulwurf nur ${p.hand.er.length}.`;
}
/** Warum die Partie verloren ging. e: Rückblick aus den Regeln */
export function rueckblickText(e, steine) {
  if (!e) return "";
  const { besser: z, art, nr, gezogen } = e,
    wo = z && `${steinHtml(steine[z.i])} ${anEnde(z.seite)}`,
    folge = gezogen === null ? "Damit war dein Zug vorbei." : "Dadurch musstest du einen ziehen.";
  if (art === "fehler") return `Entscheidend war der falsch angelegte Stein in deinem ${nr}.\u00a0Zug. ${folge} ` +
    (wo ? `Mit ${wo} hättest du noch gewinnen können.` : "Es passte keiner, Passen wäre richtig gewesen.");
  if (art === "passen") return `Entscheidend war dein ${nr}.\u00a0Zug: Du hast gepasst, aber ${wo} ging. ${folge}`;
  const [a0, a1] = e.er,
    [i0, i1] = e.ich,
    grund = a1 < a0 && a1 * 2 <= e.n
      ? ` Danach ${a1 > 1 ? "hätten" : "hätte"} ${a1 ? "nur " : ""}${wieViele(a1)} seiner Steine gepasst, so ${es(a0)}.`
      : i1 > i0 ? ` Danach ${i1 > 1 ? "hätten" : "hätte"} noch ${wieViele(i1)} deiner Steine gepasst, so ${es(i0)}.` : "";
  return `Entscheidend war dein ${nr}.\u00a0Zug: Mit ${wo} hättest du gewinnen können.${grund}`;
}

const KARTEN = {
  verdeckt: { text: "Der Maulwurf hat jetzt 2 Steine weniger als du, aber sie sind verdeckt. " +
    "Passt er, stehen beide Enden auf der Tafel. Für diese Werte hat er nichts, auch später nicht." },
};
/** Karte vor einem Level: aus dem Thema, sonst die des Motors */
export function karte(name) {
  const { text, zeige } = thema().karten?.[name] ?? KARTEN[name];
  return satzHtml(text) + (zeige ? "<br>" + kurzeKette(zeige) : "");
}

// ---------- Tipps aus der Lage ----------
export function tippLage(l, r, kurz) {
  if (l === r) return `An beiden Enden steht das Gleiche:<br>${kurzeKette(l, kurz)}`;
  if (wert(l) === wert(r)) return `Beide Enden haben den gleichen Wert:<br>${naht(l, r, kurz)}`;
  const zeile = (seite, t) => `<span class="ende-kette">${schild(seite)} ${kurzeKette(t, kurz)}</span>`;
  return `Die beiden Enden umgeformt:<br>${zeile("links", l)} ${zeile("rechts", r)}`;
}
export function tippZug(rat, stein) {
  const { zug, grund, er, ich, n, neu } = rat;
  if (!zug) return "Keiner deiner Steine passt gerade. Du musst passen.";
  const s = `${steinHtml(stein)} passt ${anEnde(zug.seite)}.`;
  if (!rat.gut) return `${s} Gegen gute Züge von ihm reicht es aber nicht mehr sicher, du kannst auch neu beginnen.`;
  return s + ({
    letzter: " Das ist dein letzter Stein.",
    fehlt: neu && ` Danach steht dort ${term(neu)}, dafür hat er nichts.`,
    nichts: " Danach kann er nicht legen.",
    wenig: ` Danach ${er > 1 ? "passen" : "passt"} nur ${wieViele(er)} seiner ${n} Steine, bei deinen anderen Zügen mehr.`,
    eigene: ` Danach passen noch ${ich} deiner Steine, bei deinen anderen Zügen weniger.`,
  }[grund] ?? "");
}
