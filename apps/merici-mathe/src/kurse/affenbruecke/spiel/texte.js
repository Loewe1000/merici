// Rückmeldungen als HTML: immer der wirkliche Grund mit Zahlen
import { formel, zahl } from "../../spielwerk/satz.js";

/** Länge mit höchstens einer Nachkommastelle */
export const m = (l) => `<span class="eng">${zahl(Math.round(l * 10) / 10)}\u202fm</span>`;
/** Lücke: unter 10 cm auf zwei Stellen, sonst stünde da „0 m“ */
export const fein = (l) => (l < 0.1 ? `<span class="eng">${zahl(Math.max(0.01, Math.round(l * 100) / 100))}\u202fm</span>` : m(l));
const glatt = (l) => Math.abs(l - Math.round(l * 10) / 10) < 1e-6;
/** wie m, aber mit ≈, wenn gerundet wurde */
export const laenge = (l) => (glatt(l) ? "" : "≈\u202f") + m(l);
export const grad = (w) => `<span class="eng">${w}°</span>`;
export const mal = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;
const satz = (...t) => t.map((x) => `<span>${x}</span>`).join(""); // jeder Teil bleibt möglichst in einer Zeile
const rechne = (t) => formel(t);

/** Was beim Schwenken herauskam. c: Kantenlänge, x und y: Stücke an a und b */
export function schwenkergebnis(e, c, x, y) {
  const s = x ?? y;
  if (e.satz === "sss") {
    const [a, b] = [x.l, y.l],
      [kurz, lang] = [Math.min(a, b), Math.max(a, b)],
      // Knapp daneben: zwei Stellen, damit der Vergleich stimmt
      summe = (p, q, z, r) => {
        const knapp = Math.abs(p + q - r) < 0.1,
          nah = (l) => (glatt(l) ? m(l) : `≈\u202f${knapp ? `<span class="eng">${zahl(Math.round(l * 100) / 100)}\u202fm</span>` : m(l)}`);
        return rechne(`${nah(p)} + ${nah(q)} ${z} ${nah(r)}`);
      };
    if (e.ok) return satz(summe(a, b, "&gt;", c), "Die Stäbe treffen sich.");
    if (e.grund === "kurz") return satz(summe(a, b, "&lt;", c), `Zusammen sind die Stäbe ${fein(e.fehlt)} zu kurz.`);
    if (e.grund === "steht") return satz(summe(kurz, c, "&lt;", lang), `Der lange Stab steht ${fein(e.fehlt)} über.`);
    if (e.grund === "flach")
      return Math.abs(a + b - c) < 1e-6
        ? satz(summe(a, b, "=", c), "Die Stäbe liegen flach auf der Kante, es entsteht kein Dreieck.")
        : satz(summe(kurz, c, "=", lang), "Alles liegt auf einer Linie, es entsteht kein Dreieck.");
  }
  if (e.satz === "wsw") {
    const summe = rechne(`${x.w}° + ${y.w}°`);
    if (e.ok) return satz(`Winkel, Seite, Winkel. Bei ${laenge(e.la)} und ${laenge(e.lb)} treffen sich die Teleskopstäbe.`);
    if (e.grund === "parallel")
      return satz(rechne(`${x.w}° + ${y.w}° ${x.w + y.w === 180 ? "=" : "&gt;"} 180°`), "Die Teleskopstäbe treffen sich nie.");
    if (e.grund === "weit") return satz(`Bei ${summe} liegt der Treffpunkt weiter als 10\u202fm weg. So weit reichen Teleskopstäbe nicht.`);
  }
  if (e.ok) return satz(`Der Stab sitzt mit ${grad(s.w)} fest. Ein Seil mit ${laenge(x ? e.lb : e.la)} schließt das Dreieck.`);
  return satz("Das Gelenk läge unter Wasser. Dort hält es nicht.");
}
