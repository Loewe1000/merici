// Alle Sätze über einen Stand: Rückmeldungen, Ergebnis, Tipps. Zahlen kommen gesetzt heraus.
import { formel, mit, op, v } from "../../spielwerk/satz.js";
import { drucke, RADIEN, trifftStein, trifftTier, umfang, WINKEL } from "./regeln.js";
import { plan } from "./tipps.js";

export const TIER = { katze: ["die Katze", "Die Katze"], gans: ["die Gans", "Die Gans"] };
export const meter = (x, stellen = 1) => formel(mit(x.toFixed(stellen).replace(".", ","), "m"));
const liste = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " und " + l.at(-1));
const orte = (xs) => liste(xs.map((x) => meter(x)));
const steine = (n) => (n === 1 ? "1 Stein" : n + " Steine");
export const laeufe = (n) => (n === 1 ? "1 Lauf" : n + " Läufe");
/** nach „mit“: 3 Läufen */
export const laeufen = (n) => (n === 1 ? "1 Lauf" : n + " Läufen");

/** „Der Abdruck bei 3,1 m liegt 1,3 m vor der Steinmitte bei 4,4 m.“ */
export function daneben(lage, k) {
  if (!k) return "";
  const s = lage.steine[k.stein];
  return `Der Abdruck bei ${meter(k.x)} liegt ${meter(Math.abs(k.ab))} ${k.ab > 0 ? "hinter" : "vor"} der Steinmitte bei ${meter(s.x)}.`;
}
export function tierSatz(lage, q) {
  const p = q.drucke.find((d) => d.tiere.length),
    t = lage.tiere[p.tiere[0]];
  return `Der Abdruck bei ${meter(p.x)} trifft ${TIER[t.art][0]}.`;
}
/** Nach einem Lauf, der die Partie nicht beendet. grau: Steine, die noch Farbe brauchen */
export function nachLauf(lage, q, grau, knapp) {
  if (q.tiere.length) return tierSatz(lage, q) + " Der Regen wäscht die Farbe ab, der Lauf zählt nicht.";
  if (!q.neu.length) return "Kein Stein ist neu gefärbt. " + daneben(lage, knapp);
  const halb = q.neu.filter((i) => q.stand.farben[i].length < (lage.steine[i].farben ?? 1)).length,
    ganz = q.neu.length - halb;
  if (halb) return `${ganz ? steine(ganz) + " gefärbt. " : ""}Der geteilte Stein braucht noch eine zweite Farbe.`;
  const nah = knapp && Math.abs(knapp.ab) < 1 ? " " + daneben(lage, knapp) : "";
  return `${steine(ganz)} gefärbt. Es ${grau === 1 ? "fehlt" : "fehlen"} noch ${grau}.${nah}`;
}
/** Nach einem Lauf, wenn die übrigen Läufe nicht mehr reichen: was er gebracht hat und warum es nicht mehr geht */
export function aussichtslos(lage, q) {
  const rest = lage.laeufe - q.stand.lauf,
    fehlt = lage.steine.map((s, i) => (s.farben ?? 1) - q.stand.farben[i].length),
    grau = fehlt.filter((n) => n > 0).length,
    lief = q.tiere.length ? tierSatz(lage, q) : q.neu.length ? `${steine(q.neu.length)} getroffen.` : "Kein Stein ist neu gefärbt.",
    grund = Math.max(...fehlt) > rest ? `Der geteilte Stein braucht noch ${laeufe(Math.max(...fehlt))}.`
      : grau === 1 ? `Der letzte Stein ist mit ${laeufen(rest)} nicht zu schaffen.` : `Die übrigen ${grau} Steine passen nicht in ${laeufe(rest)}.`;
  return `${lief} ${grund} Beginne neu.`;
}
/** So lang kann eine Rückmeldung werden: Der Platz dafür ist immer frei */
export const LAENGSTER = "2 Steine gefärbt. Es fehlen noch 3. Der Abdruck bei 12,34 m liegt 0,7 m hinter der Steinmitte bei 11,6 m. .....";
export const verloren = (lage, q, knapp) => (q.tiere.length ? tierSatz(lage, q) + " Der Lauf zählt nicht." : daneben(lage, knapp));

/** Radius aus dem Abstand zweier Steine auf Zehntel gerundet: Trifft dieses Rad die ganze Gruppe, ohne ein Tier zu treffen? */
function paarPasst(lage, gruppe, a, c) {
  const r = Math.round(((c.x - a.x) / (c.runde - a.runde) / 2 / Math.PI) * 10) / 10;
  if (!RADIEN.includes(r)) return false;
  return (lage.nurRad ? [0] : WINKEL).some((w) => {
    const d = drucke({ r, winkel: [w] });
    return gruppe.every((s) => d.some((p) => trifftStein(p.x, lage.steine[s.stein]))) && !d.some((p) => lage.tiere.some((t) => trifftTier(p.x, t)));
  });
}
/** Tipp Stufe 2 und 3: Texte und die gemeinten Steine */
export function tippStufen(lage, stand) {
  const p = plan(lage, stand),
    aus = "Mit den übrigen Läufen sind nicht mehr alle Steine zu schaffen. Beginne neu, der Knopf steht hinter dem Fragezeichen.";
  if (!p) return { gemeint: [], blick: aus, teil: aus };
  const xs = (g) => g.map((s) => lage.steine[s.stein].x),
    gemeint = p.gruppen.flat().map((s) => s.stein),
    lang = p.gruppen.reduce((a, b) => (b.length > a.length ? b : a)),
    viel = p.gruppen.length > 1;
  let blick, teil;
  if (viel) blick = `Ein Rad mit zwei Klecksen passt: Der eine färbt ${orte(xs(p.gruppen[0]))}, der andere ${orte(xs(p.gruppen[1]))}.`;
  else if (lang.length > 1) blick = `Diese Steine passen zu einem Lauf: ${orte(xs(lang))}.`;
  else blick = `Der Stein bei ${meter(xs(lang)[0])} braucht einen eigenen Lauf.`;
  const U = formel(v("U")),
    b = formel(v("b")),
    /** Wie viele ganze Umdrehungen liegen vor dem Stein? Der Rest ist b */
    rest = (x, n, u) => {
      if (!n) return `Hier ist ${b} gleich ${meter(x)}.`;
      if (x - n * u < 0.2)
        return `Bis dahin ${n === 1 ? "ist es fast genau eine Umdrehung" : `sind es fast genau ${n} Umdrehungen`}, ${b} ist also fast 0.`;
      return `Zieh ${U} ${["", "", "zweimal ", "dreimal ", "viermal "][n]}ab, der Rest ist ${b}.`;
    };
  if (lage.nurRad) {
    const s = lang.find((q) => paarPasst(lage, lang, { x: 0, runde: 0 }, { x: lage.steine[q.stein].x, runde: q.runde })) ?? lang[0],
      x = lage.steine[s.stein].x;
    teil = `Vom Start bis zum Stein bei ${meter(x)} ${s.runde === 1 ? `passt genau eine Umdrehung. Also ist ${U} etwa ${meter(x)}.`
      : `passen ${s.runde} Umdrehungen. Teile die Strecke durch ${s.runde}, dann hast du ${U}.`}`;
  } else if (lage.rad) {
    const s = lang[0],
      x = lage.steine[s.stein].x;
    teil = `Nimm den Stein bei ${meter(x)}. ${rest(x, s.runde, umfang(p.e.r))} ` +
      `Dann ist ${formel(`${v("α")}${op("=")}${v("b")}${op(":")}${v("U")}${op("·")}360°`)}.`;
  } else if (lang.length > 1) {
    // zwei Steine, aus deren Abstand sich das richtige Rad ergibt, am liebsten Nachbarn
    const paare = lang.flatMap((a, i) => lang.slice(i + 1).map((c) => [a, c]))
        .sort((p, q) => p[1].runde - p[0].runde - (q[1].runde - q[0].runde)),
      wo = (s) => ({ x: lage.steine[s.stein].x, runde: s.runde }),
      gut = paare.find(([a, c]) => paarPasst(lage, lang, wo(a), wo(c))),
      [a, c] = gut ?? paare[0],
      n = c.runde - a.runde;
    if (!gut) teil = `Nimm das Rad mit ${formel(v("r") + op("=") + mit(p.e.r, "m"))} und den Stein bei ${meter(wo(a).x)}. ${
      rest(wo(a).x, a.runde, umfang(p.e.r))}`;
    else teil = `Von ${meter(lage.steine[a.stein].x)} bis ${meter(lage.steine[c.stein].x)} ${n === 1
      ? `ist es genau eine Umdrehung. Der Abstand ist also ${U}.` : `sind es ${n} Umdrehungen. Teile den Abstand durch ${n}, dann hast du ${U}.`}`;
  } else {
    const s = lang[0],
      x = lage.steine[s.stein].x;
    teil = `Nimm für den Stein bei ${meter(x)} das Rad mit ${formel(v("r") + op("=") + mit(p.e.r, "m"))}. ${rest(x, s.runde, umfang(p.e.r))}`;
  }
  return { gemeint, blick, teil };
}
