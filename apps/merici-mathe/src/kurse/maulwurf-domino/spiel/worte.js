// Alle Sätze des Spiels.
import { kettenHtml, satzHtml, term } from "./schrift.js";
import { kette, sichtbar, thema, wert } from "./thema.js";

const umgeformt = (t, kurz, danach) => kettenHtml(kette(t, kurz), danach),
  /** Term mit dem Satzzeichen dahinter, damit es nicht allein in die nächste Zeile rutscht */
  mit = (t, zeichen) => `<span class="eng">${term(t)}${zeichen}</span>`;
/** Jedes Ende behält für die ganze Partie sein Schild, egal wie sich die Schlange windet */
export const ENDE = { links: "A", rechts: "B" };
export const schild = (seite) => `<b class="kenn ${ENDE[seite]}">${ENDE[seite]}</b>`;
const anEnde = (seite, danach = "") => `<span class="eng">an Ende ${schild(seite)}${danach}</span>`;
export const steinHtml = (s) => `<span class="eng">${term(s[0])}<span class="tr">|</span>${term(s[1])}</span>`;
const anzahl = (n) => `${n} ${n === 1 ? "Stein" : "Steine"}`;
/** Was aneinander passt, zum Beispiel „was den gleichen Wert hat“ */
export const passend = () => satzHtml(thema().passend ?? "was den gleichen Wert hat");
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
  return `${gross(anEnde(seite))} liegt ${umgeformt(an, kurz, ".")} Dein Stein hat ` +
    `${hat.map((t, i) => umgeformt(t, kurz, i === hat.length - 1 ? "." : "")).join(" und ")}<br>${gross(anEnde(seite))} passt er nicht` +
    (gezogen ? ", du ziehst einen dazu." : ". Der Rest ist leer, der Maulwurf ist dran.");
}
/** Zu Unrecht gepasst: sagt nur, an welchem Ende es gegangen wäre */
export const verpasst = (seite, gezogen) => `${gross(anEnde(seite))} passt einer deiner Steine.<br>` +
  (gezogen ? "Du ziehst einen dazu und bist weiter dran." : "Der Rest ist leer, darum ist jetzt der Maulwurf dran.");
export function erPasst(enden) {
  if (enden[0] !== enden[1] && wert(enden[0]) === wert(enden[1])) return "Der Maulwurf passt. Beide Enden sind gleich, und dafür hat er nichts.";
  const fehlt = [...new Set(enden)].map((t, i, l) => mit(t, i === l.length - 1 ? "." : ""));
  return "Der Maulwurf passt. Er hat nichts für " + fehlt.join(" und ");
}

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
    grund = a1 < a0
      ? ` Danach ${a1 > 1 ? "hätten" : "hätte"} ${a1 ? "nur " : ""}${wieViele(a1)} seiner Steine gepasst, so ${es(a0)}.`
      : i1 > i0 ? ` Danach ${i1 > 1 ? "hätten" : "hätte"} noch ${wieViele(i1)} deiner Steine gepasst, so ${es(i0)}.`
        : e.spaeter ? ` Nach deinem Zug musstest du im ${e.spaeter}.\u00a0Zug passen.`
          : " Der Unterschied zeigt sich erst einige Züge später.";
  return `Entscheidend war dein ${nr}.\u00a0Zug, ${steinHtml(steine[e.war.i])} ${anEnde(e.war.seite, ".")} ` +
    `Mit ${wo} hättest du gewinnen können.${grund}`;
}

const KARTEN = {
  verdeckt: { text: "Der Maulwurf hat jetzt 2 Steine weniger als du, aber sie sind verdeckt. " +
    "Passt er, stehen beide Enden auf der Tafel. Dafür hat er nichts, auch später nicht." },
};
/** Karte vor einem Level: aus dem Thema, sonst die des Motors */
export function karte(name) {
  const { text, zeige } = thema().karten?.[name] ?? KARTEN[name];
  return satzHtml(text) + (zeige ? "<br>" + umgeformt(zeige) : "");
}

// ---------- Tipps aus der Lage ----------
/**
 * Erste Schritte einer Umformung ohne das Ergebnis: Sonst müsste man nur noch gleiche Zeichen suchen.
 * thema.ansatz(term) nennt eigene Schritte, wo die Kette keinen hat oder schon zu viel zeigt. Geht es ohne Angabe in einem einzigen Schritt,
 * ist die ganze Umformung zu sehen.
 */
export function anfang(t) {
  const k = kette(t).filter((x, i, l) => !i || sichtbar(x) !== sichtbar(l[i - 1]));
  if (k.length === 1) return { teile: k, fertig: true };
  const mitte = thema().ansatz?.(t) ?? (k.length > 2 ? k.slice(1, -1) : null);
  return mitte ? { teile: [t, ...mitte], offen: true } : { teile: k };
}
export function tippLage(l, r) {
  const a = anfang(l),
    b = anfang(r),
    zeile = (x, seite) => `<span class="ende-kette">${seite ? schild(seite) + " " : ""}${kettenHtml(x.teile, x.offen ? " = …" : "")}</span>`,
    gleich = wert(l) === wert(r);
  if (a.fertig && b.fertig) return "Beide Enden sind schon fertig. Forme jeden deiner Steine um und vergleiche.";
  const rest = a.offen || b.offen ? " So fängst du an:" : "";
  if (l === r) return `An beiden Enden steht das Gleiche.${rest}<br>${zeile(a)}`;
  return (gleich ? `Beide Enden sind gleich.${rest}` : `Forme beide Enden um.${rest}`) + `<br>${zeile(a, "links")} ${zeile(b, "rechts")}`;
}
/** Der ganze Zug ist schon verraten: Es bleibt beim Blick auf die Enden */
export const tippVerbraucht = (l, r) => "Einen ganzen Zug verrate ich nur einmal je Partie.<br>" + tippLage(l, r);
export function tippZug(rat, stein) {
  const { zug, grund, er, ich, n, neu } = rat;
  if (!zug) return "Keiner deiner Steine passt gerade. Du musst passen.";
  const s = `${steinHtml(stein)} passt ${anEnde(zug.seite, ".")}`;
  if (!rat.gut) return `${s} Gegen gute Züge von ihm reicht es aber nicht mehr sicher, du kannst auch neu beginnen.`;
  return s + ({
    letzter: " Das ist dein letzter Stein.",
    fehlt: neu && ` Danach steht dort ${mit(neu, ",")} dafür hat er nichts.`,
    nichts: " Danach kann er nicht legen.",
    wenig: ` Danach ${er > 1 ? "passen" : "passt"} nur ${wieViele(er)} seiner ${n} Steine, bei deinen anderen Zügen mehr.`,
    eigene: ` Danach passen noch ${ich} deiner Steine, bei deinen anderen Zügen weniger.`,
  }[grund] ?? "");
}
