// Tipps in Stufen für die Containerflut. Stufe 1 steht in level.js, Stufe 2 und 3 rechnet der Löser aus dem jetzigen Stand.
// Ohne DOM: tipp(…) gibt den Text (HTML) und was gemeint ist.
import { formel, mit } from "../../spielwerk/satz.js";
import { falle, fehlerzug, hoeheZu, lege, oberflaeche, plaetze, schaffbar } from "./regeln.js";

const m3 = (v) => mit(v, "m³"),
  mass = (f) =>
    formel(
      [f.l, f.b, f.h]
        .sort((a, b) => b - a)
        .map((x) => mit(x, "m"))
        .join(" · "),
    );
/** Gedächtnis des Lösers je Fracht: Beim zweiten Tipp ist fast alles schon gerechnet */
const gedaechtnis = new WeakMap();
/** Ist das Ziel mit den ersten n Paketen noch zu erreichen? */
function geht(p, n = p.pakete.length) {
  if (!gedaechtnis.has(p.pakete)) gedaechtnis.set(p.pakete, new Map());
  const je = gedaechtnis.get(p.pakete);
  if (!je.has(n)) je.set(n, new Map());
  return schaffbar(n < p.pakete.length ? { ...p, pakete: p.pakete.slice(0, n) } : p, je.get(n)) === true;
}
/** Bleibt das Ziel erreichbar, wenn das Paket so liegt? */
const gut = (p, f, x, z) => {
  const zug = lege(p, f, x, z);
  return zug.wo === "bord" && geht(zug.partie);
};
/** Alle Plätze, nach denen das Ziel noch zu erreichen ist */
export const gutePlaetze = (p) => plaetze(p.hoehen, p.raum, p.pakete[p.i], p.rest).filter((q) => gut(p, q, q.x, q.z));

/** Liegt das Paket so, ist für welches spätere Paket zuerst kein Platz mehr? Nummer in p.pakete, null = der Platz reicht für alle (dann fehlt Folie) */
function opfer(p, orte) {
  const danach = orte.map((q) => lege({ ...p, folieRest: null }, q, q.x, q.z)).flatMap((z) => (z.wo === "bord" ? [z.partie] : []));
  for (let n = p.i + 2; n <= p.pakete.length; n++)
    if (!danach.some((q) => geht(q, n))) return n - 1;
  return danach.length ? null : p.i;
}
/** Die einzige Form, in der das Paket jetzt noch ohne Lücke hineingeht, oder null */
function einzigeForm(p, nr) {
  const l = [...new Map(plaetze(p.hoehen, p.raum, p.pakete[nr], 0).map((q) => [[q.l, q.b, q.h].sort((a, b) => a - b).join(), q])).values()];
  return l.length === 1 ? l[0] : null;
}
/** „nach hinten links“, „nach vorn“, „links in die Mitte“ … z wächst nach vorn. Leer, wenn das Paket den ganzen Raum überspannt */
export function ortswort(raum, q) {
  const seite = (von, lang, ganz, a, b) => (lang === ganz ? "" : von === 0 ? a : von + lang === ganz ? b : "mitte"),
    alle = [seite(q.z, q.b, raum.b, "hinten", "vorn"), seite(q.x, q.l, raum.l, "links", "rechts")].filter(Boolean),
    rand = alle.filter((s) => s !== "mitte");
  if (!alle.length) return "";
  return rand.length === alle.length ? "nach " + rand.join(" ") : [...rand, "in die Mitte"].join(" ");
}

/**
 * Tipp der Stufe 2 oder 3 zum Paket am Kran in der Form { l, b } über der Stelle { x, z }:
 * { art, text, paket? (Nummer eines späteren Pakets), ort? (Platz { l, b, h, x, z, y }), knopf? }
 * verlauf = Partien vor jedem Zug, heber = so oft lässt sich noch zurückheben
 */
export function tipp(p, form, platz, stufe, { verlauf = [], heber = 0, sicht = 3 } = {}) {
  if (!geht(p)) {
    const staende = [...verlauf, p],
      zug = fehlerzug(staende),
      n = zug === null ? Infinity : staende.length - zug,
      so = p.folieRest !== null ? "So reicht die Folie oder der Platz nicht mehr." : p.rest ? `So bleiben mehr als ${m3(p.rest)} leer.` : "So wird das Schiff nicht mehr randvoll.";
    return n <= heber
      ? { art: "zurueck", knopf: "heben", text: `${so} Hebe ${n === 1 ? "das letzte Paket" : `die letzten ${n} Pakete`} zurück.` }
      : { art: "vorbei", text: `${so} Wähle hinter dem Fragezeichen „Schiff leeren“.` };
  }
  const v = p.pakete[p.i],
    h = hoeheZu(v, form.l, form.b),
    f = { ...form, h },
    ja = gutePlaetze(p);
  if (!ja.length) return { art: "kai", text: `Für dieses Paket ist kein guter Platz mehr da. Es darf am Kai bleiben, denn ${m3(p.rest)} dürfen leer sein.` };
  const passt = h !== null && h <= p.raum.h,
    gleiche = ja.filter((q) => q.l === f.l && q.b === f.b);
  if (passt && gleiche.some((q) => q.x === platz.x && q.z === platz.z))
    return stufe === 3
      ? { art: "gut", knopf: "los", text: `Form und Platz passen${p.i + 1 < p.pakete.length ? ", auch für die nächsten Pakete" : ""}. Lass das Paket ab.` }
      : { art: "gut", ...probe(p, f, platz, sicht) };
  if (passt && !gleiche.length && f.l !== f.b && ja.some((q) => q.l === f.b && q.b === f.l) && stufe === 3)
    return { art: "drehen", knopf: "drehen", text: "Länge, Breite und Höhe stimmen. Drehe das Paket noch." };
  if (stufe === 3) {
    if (gleiche.length) {
      const weite = (q) => Math.abs(q.x - platz.x) + Math.abs(q.z - platz.z),
        q = gleiche.reduce((a, b) => (weite(b) < weite(a) ? b : a)),
        wo = ortswort(p.raum, q);
      return { art: "platz", ort: q, text: `Die Form passt. Schiebe das Paket ${wo}.` };
    }
    // die Form mit den meisten guten Plätzen verzeiht am meisten, bei Kühlfracht die sparsamste
    const zahl = (q) => ja.filter((x) => x.l === q.l && x.b === q.b).length,
      wert = (q) => (p.folieRest === null ? 0 : -100 * oberflaeche(q)) + zahl(q) * 4 - Math.abs(q.l - f.l) - Math.abs(q.b - f.b),
      q = ja.reduce((a, b) => (wert(b) > wert(a) ? b : a));
    if (q.h === h) return { art: "form", form: q, text: `Behalte die Höhe. Mach das Paket ${mit(q.l, "m")} lang. Welche Breite passt dann zu ${m3(v)}?` };
    return { art: "form", form: q, text: `Mach das Paket ${mit(q.h, "m")} hoch. Welche Länge und welche Breite passen dann zu ${m3(v)}?` };
  }
  if (!passt)
    return {
      art: "form",
      text: `Die Höhe muss eine ganze Zahl bis ${p.raum.h} sein. Probiere andere Längen und Breiten für ${m3(v)}.`,
    };
  const alle = plaetze(p.hoehen, p.raum, v).filter((q) => q.l === f.l && q.b === f.b),
    hier = { ...f, ...platz },
    q = falle(p.hoehen, p.raum, f, platz.x, platz.z);
  if (gleiche.length) {
    if (q.ueber) return { art: "platz", text: `Die Form passt. Hier würde das Paket aber ${mit(q.ueber, "m")} über die Bordwand ragen.` };
    if (q.luecke > p.rest) return { art: "platz", text: `Die Form passt. Hier blieben aber ${m3(q.luecke)} darunter leer.` };
    return { art: "platz", ...satz(p, opfer(p, [hier]), sicht, "Die Form passt. Hier versperrt das Paket aber") };
  }
  return { art: "form", ...satz(p, opfer(p, alle), sicht, "In dieser Form versperrt das Paket", f) };
}
/** Es passt schon alles: eine Frage zum Nachprüfen, zu dem der nächsten Pakete, für das danach am wenigsten Plätze bleiben */
function probe(p, f, platz, sicht) {
  const danach = lege(p, f, platz.x, platz.z).partie,
    naechste = p.pakete.slice(p.i + 1, p.i + 1 + sicht).map((v, i) => ({ v, nr: p.i + 1 + i, n: plaetze(danach.hoehen, p.raum, v, p.rest).length }));
  if (!naechste.length) return { text: `Das ist das letzte Paket. Prüfe, ${p.rest ? "wie viel danach noch leer bleibt" : "ob es die Lücke genau füllt"}.` };
  const { v, nr } = naechste.reduce((a, b) => (b.n < a.n ? b : a));
  return { paket: nr, text: `Stell dir das Paket an diesem Platz vor. Passen die ${m3(v)} danach noch hinein?` };
}
/**
 * Gilt der offene Tipp noch, wenn das Paket jetzt diese Form hat und dort hängt? Was zu tun ist, bleibt stehen, bis es getan ist.
 * Was die jetzige Form oder den Platz beurteilt, ist mit der ersten Änderung überholt. davor = { form, platz } beim Öffnen
 */
export function gilt(hinweis, p, form, platz, davor) {
  const dort = (q, l) => q.x === l.x && q.z === l.z,
    gleich = form.l === davor.form.l && form.b === davor.form.b;
  if (hinweis.ort) return gleich && !dort(hinweis.ort, platz);
  if (hinweis.form) return hoeheZu(p.pakete[p.i], form.l, form.b) !== hinweis.form.h || (hinweis.form.h === davor.h && form.l !== hinweis.form.l);
  if (["zurueck", "vorbei", "kai"].includes(hinweis.art)) return true;
  return gleich && dort(davor.platz, platz);
}
/** Wofür fehlt danach der Platz? f = die Form ist schuld, sonst der Platz */
function satz(p, nr, sicht, anfang, f) {
  if (nr === null)
    return {
      text: f
        ? `Diese Form braucht ${mit(oberflaeche(f), "m²")} Folie. Dann reicht die Rolle nicht für alle Pakete.`
        : "Die Form passt. An diesem Platz brauchen die nächsten Pakete aber zu viel Folie.",
    };
  if (nr === p.i) return { text: "In dieser Form geht das Paket nirgends ohne Lücke hinein. Ändere Länge oder Breite." };
  if (nr > p.i + sicht) return { text: `${anfang} später den Platz für ein anderes Paket.` };
  const e = einzigeForm(p, nr);
  return { paket: nr, text: `${anfang} den Platz für ${m3(p.pakete[nr])}.${e ? ` Dafür geht nur ${mass(e)}.` : ""}` };
}
