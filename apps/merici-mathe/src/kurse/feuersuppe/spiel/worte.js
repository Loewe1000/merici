// Alle Sätze und Rechnungen des Spiels (HTML).
import { bruch, formel, mit, zahl } from "../../spielwerk/satz.js";

/** Welche Suppe in welchem Topf ist: ohne Chili Milch, sonst nach Schärfe */
export function sorten(toepfe) {
  const stufen = [...new Set(toepfe.map((t) => t.p).filter(Boolean))].sort((a, b) => a - b), vier = stufen.length > 2;
  return toepfe.map(({ p }) => (!p ? "milch" : vier ? ["mild", "rot", "feuer"][stufen.indexOf(p)] : p <= 30 ? "mild" : p <= 60 ? "rot" : "feuer"));
}
export const ml = (n) => mit(n, "ml");
export const proz = (n) => mit(n, "%");
export const NAMEN = { schnecke: "Die Schnecke", maus: "Die Maus", yeti: "Der Yeti", frosch: "Der Frosch", igel: "Der Igel", huhn: "Das Huhn",
  drache: "Der Drache" };
export const wunsch = (g) => (g.von === g.bis ? `genau ${proz(g.von)}` : `${proz(g.von)} bis ${proz(g.bis)}`);
/** Gerundet auf ganze Prozent, bei knappen Fällen auf Zehntel, damit die Zahl zum Urteil passt */
export function gerundet(e, g) {
  const ganz = Math.round(e.prozent), innen = ganz >= g.von && ganz <= g.bis, gut = e.h >= g.von * e.ml && e.h <= g.bis * e.ml,
    wert = innen === gut ? ganz : Math.round(e.prozent * 10) / 10;
  return { wert, genau: Math.abs(wert - e.prozent) < 1e-9 };
}
export const prozentHtml = (e, g) => {
  const { wert, genau } = gerundet(e, g);
  return `${genau ? "" : "≈ "}${proz(wert)}`;
};
const GLEICH = '<span class="op">=</span>', PLUS = '<span class="op">+</span>',
  MAL = '<span class="op">·</span>', ETWA = '<span class="op">≈</span>';
/** Bei einem Topf mit Rezept steht das Rezept als Bruch, nicht sein Prozentsatz.
 * 200 ml · 50/100 + 100 ml · 20/100 = 120 ml Chili und 120 ml / 300 ml = 40 % */
export function rechnung(e, toepfe, g) {
  const anteil = (t) => (toepfe[t.t]?.rezept ? bruch((t.p * toepfe[t.t].ml) / 100, toepfe[t.t].ml) : bruch(t.p, 100)),
    teile = e.teile.filter((t) => t.p), { wert, genau } = gerundet(e, g),
    links = teile.map((t, i) => formel(`${i ? PLUS : ""}${ml(t.ml)}${MAL}${anteil(t)}`)).join("<wbr>");
  if (!teile.length) return `<span class="rechnung"><span>${formel(`${ml(0)} Chili in ${ml(e.ml)}`)}</span></span>`;
  return `<span class="rechnung"><span>${links}<wbr>${formel(`${GLEICH}${ml(zahl(e.chili))} Chili`)}</span>` +
    `<span>${formel(`${bruch(ml(zahl(e.chili)), ml(e.ml))}${genau ? GLEICH : ETWA}${proz(wert)}`)}</span></span>`;
}
export function urteil(e, g) {
  const p = prozentHtml(e, g);
  if (e.urteil === "gut")
    return g.chili ? `Genau ${ml(g.chili)} Chili und ${p}. ${NAMEN[g.art]} ist zufrieden.` : `${p} Chili. ${NAMEN[g.art]} ist zufrieden.`;
  if (e.urteil === "viel" || e.urteil === "wenig")
    return `Die Schärfe stimmt, aber es sind ${e.urteil === "wenig" ? "nur " : ""}${ml(zahl(e.chili))} Chili statt ${ml(g.chili)}.`;
  return `${e.urteil === "scharf" ? "Zu scharf" : "Zu mild"}, ${p} statt ${wunsch(g)}.`;
}
const MAL_WORT = ["", "einmal", "zweimal", "dreimal", "viermal", "fünfmal", "sechsmal", "siebenmal"];
/** Was an diesem Abend schiefging: falsche Schärfe und falsche Menge getrennt. Leer, wenn nichts schiefging */
export function bilanz(ergebnisse) {
  const n = (u) => ergebnisse.filter((e) => e.urteil === u).length, gross = (t) => t[0].toUpperCase() + t.slice(1),
    schaerfe = [["scharf", "zu scharf"], ["mild", "zu mild"]].filter(([u]) => n(u)).map(([u, t], i) => `${MAL_WORT[n(u)]} ${i ? "" : "war es "}${t}`),
    menge = ["wenig", "viel"].filter(n).map((u) => `${gross(MAL_WORT[n(u)])} stimmte die Schärfe, aber es war zu ${u} Chili.`);
  return [schaerfe.length ? gross(schaerfe.join(", ")) + "." : "", ...menge].filter(Boolean).join(" ");
}
export const gaesteWort = (n) => (n === 1 ? "ein Gast" : `${n} Gäste`);
