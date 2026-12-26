// Tipps in Stufen für das Kristallfeld. Stufe 1 steht in level.js, Stufe 2 und 3 rechnet der Löser aus dem jetzigen Feld.
// Ohne DOM: tipp(…) gibt { art, text (HTML), zeig: [Teile mit Marke], gerade (nur für Tests) }. m und b nennt er nie zusammen
import { guterSchuss } from "./regeln.js";
import { punkt } from "./schrift.js";

const ort = (t) => punkt(t.x, t.y),
  AUF = "Heb eine starke Reihe für den doppelten Schuss auf. ";
/** Kristalle und Bomben auf der Geraden, von links nach rechts */
const auf = (lage, h) => lage.teile.filter((t, i) => h & (1 << i) && t.art !== "mine").sort((p, q) => p.x - q.x);
/** Die zwei, die am dichtesten beieinander liegen: Dort ist die Steigung am leichtesten zu zählen */
function paar(teile) {
  let top = [teile[0], teile[1]];
  for (let i = 2; i < teile.length; i++) if (teile[i].x - teile[i - 1].x < top[1].x - top[0].x) top = [teile[i - 1], teile[i]];
  return top;
}
/** partie: siehe regeln.js, stufe 2 oder 3 */
export function tipp(partie, stufe) {
  const { lage, da, uebrig, punkte } = partie,
    s = guterSchuss(lage, da, uebrig),
    fehlt = lage.ziel - punkte;
  if (fehlt > 0 && (s?.gesamt ?? 0) < fehlt) {
    const weg = "Mit den übrigen Schüssen reicht es nicht mehr. Wähle hinter dem Fragezeichen „Neustart“.";
    if (stufe === 2) return { art: "vorbei", text: weg, zeig: [] };
    const [p, q] = paar(auf(lage, guterSchuss(lage, lage.alle, lage.schuesse).h));
    return { art: "vorbei", text: `Wähle hinter dem Fragezeichen „Neustart“. Ein guter erster Schuss geht durch ${ort(p)} und ${ort(q)}.`, zeig: [] };
  }
  const reihe = auf(lage, s.h),
    g = s.geraden.reduce((x, y) => (Math.abs(y.z) < Math.abs(x.z) ? y : x));
  // Eine stärkere Reihe wartet auf den letzten Schuss, der doppelt zählt
  const spaeter = lage.doppelt && uebrig > 1 && s.rest > 2 * s.punkte ? AUF : "";
  if (reihe.length === 1) {
    const [t] = reihe,
      wohin = `${t.art === "bombe" ? "die Bombe bei " : ""}${ort(t)}`;
    return stufe === 2
      ? { art: "einzeln", gerade: g, zeig: [t], text: spaeter ? `${AUF}Jetzt reicht ein Schuss auf ${wohin}.` : `Ziel jetzt auf ${wohin}. Welche Gerade geht dorthin?` }
      : { art: "einzeln", gerade: g, zeig: [t], text: `Stell die Kanone auf die Höhe ${String(g.b).replace("-", "−")}. Welche Steigung führt von dort zu ${ort(t)}?` };
  }
  const [p, q] = paar(reihe),
    bombe = reihe.find((t) => t.art === "bombe"),
    n = reihe.filter((t) => t.art === "kristall").length - (bombe ? 0 : 1),
    dazu = bombe ? (n === 1 ? "einen Kristall" : `${n} Kristalle`) : n === 1 ? "noch einen Kristall" : `noch ${n} andere Kristalle`;
  if (stufe === 2)
    return { art: "reihe", gerade: g, zeig: [bombe ?? p],
      text: `${spaeter}${spaeter ? "Jetzt trifft eine gute Gerade" : "Eine gute Gerade trifft jetzt"} ${bombe ? `die Bombe bei ${ort(bombe)}` : ort(p)}` +
        (n ? ` und ${dazu}.` : ".") + (spaeter ? "" : " Welche ist es?") };
  return { art: "reihe", gerade: g, zeig: [p, q],
    text: `Die Gerade geht durch ${ort(p)} und ${ort(q)}. Zähl von einem zum anderen, dann hast du die Steigung.` };
}
