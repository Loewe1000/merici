// Wörter für die Teile: Namen, was für ihre Winkel gilt, Texte der Tipps. Reiner Text, ohne Bild.
import { rechnung } from "./regeln.js";

export const NAME = {
  dreieck: "Dreieck",
  rechteck: "Rechteck",
  gleichseitig: "Gleichseitiges Dreieck",
  gleichschenklig: "Gleichschenkliges Dreieck",
  raute: "Raute",
  parallelogramm: "Parallelogramm",
  drachen: "Drachenviereck",
  trapez: "Gleichschenkliges Trapez",
  viereck: "Viereck",
};
const GEGENUEBER = "Gegenüberliegende Winkel sind gleich groß, benachbarte zusammen 180°.";
/** Steht da, sobald das Kind eine Ecke ohne Zahl gewählt hat: So muss es sich die Eigenschaften nicht merken, rechnen aber schon */
export const REGEL = {
  dreieck: "Im Dreieck sind alle drei Winkel zusammen 180° groß.",
  viereck: "Im Viereck sind alle vier Winkel zusammen 360° groß.",
  rechteck: "Im Rechteck ist jeder Winkel 90° groß.",
  gleichseitig: "Im gleichseitigen Dreieck sind alle drei Winkel gleich groß.",
  gleichschenklig: "Die zwei Winkel an der dritten, dunklen Seite sind gleich groß.",
  raute: GEGENUEBER,
  parallelogramm: GEGENUEBER,
  drachen: "Wo sich die Farben treffen, sind die Winkel gleich. Alle zusammen sind 360°.",
  trapez: "Unten sind beide Winkel gleich, oben auch. Zwei verschiedene sind zusammen 180°.",
};
/** Begründung im Rückblick, wenn ein Winkel so groß ist wie ein aufgedruckter */
export const GLEICH = {
  gleichschenklig: "Im gleichschenkligen Dreieck sind die beiden Winkel an der dritten Seite gleich groß",
  raute: "In der Raute sind gegenüberliegende Winkel gleich groß",
  parallelogramm: "Im Parallelogramm sind gegenüberliegende Winkel gleich groß",
  drachen: "Im Drachenviereck sind die Winkel auf beiden Seiten der Achse gleich groß",
  trapez: "Im gleichschenkligen Trapez sind die beiden unteren Winkel gleich groß, die beiden oberen auch",
};

const FARBNAME = ["blaue", "gelbe", "rote", "grüne", "violette", "türkise", "rosa"];
/** „das rote gleichschenklige Dreieck“, am: „am roten gleichschenkligen Dreieck“ */
export function benenne(t, am = false) {
  const wie = NAME[t.art].split(" "),
    was = wie.pop(),
    eigen = wie.map((x) => x.toLowerCase().replace(/s$/, "")),
    farbe = FARBNAME[t.farbe],
    worte = [farbe, ...eigen].map((x) => (am && x !== "rosa" ? x + "n" : x)),
    weiblich = t.art === "raute";
  return [am ? (weiblich ? "an der" : "am") : weiblich ? "die" : "das", ...worte, was].join(" ");
}

const ZAHL = ["", "einem Teil", "zwei Teilen", "drei Teilen", "vier Teilen", "fünf Teilen"],
  gross = (s) => s[0].toUpperCase() + s.slice(1),
  BLUETE = "die Blüte mit dem blauen Ring";
/** Stufe 2: worauf es gerade ankommt. t: Ergebnis von tippFuer */
export function tippLage(t) {
  switch (t.art) {
    case "aus":
      return "Mit den übrigen Teilen werden nicht mehr alle Blüten voll. Tippe oben auf „?“ und dann auf „Neu beginnen“.";
    case "raetsel":
      return `${gross(BLUETE)} bekommst du mit ${ZAHL[t.anzahl]} voll. Fang dort an.`;
    case "zu":
      return `Eine Ecke in der Auslage ist genau ${t.frei}° groß. Damit wird ${BLUETE} voll.`;
    case "baut":
      return `Keine Ecke passt jetzt genau. Lass in der Blüte mit dem blauen Ring so viel frei, dass das nächste Teil genau hineinpasst.`;
    case "sicher":
      return `Keine Ecke passt jetzt genau. Leg in ${BLUETE} und achte darauf, dass Rudi den Rest nicht füllen kann.`;
    default:
      return `Keine Ecke passt jetzt genau. Wo du auch anlegst, danach kann Rudi eine Blüte voll machen.`;
  }
}
/** Offene Rechnung zu einer Ecke, ohne Ergebnis. "" wenn die Zahl dasteht */
function offen(t, e) {
  const q = rechnung(t, e);
  if (!q) return "";
  if (q.gleich) return "Sie ist so groß wie der Winkel, der schon dasteht.";
  const summe = [q.von, ...q.minus].map((x) => x + "°").join(" − ");
  return "Rechne sie aus:\n" + (q.durch ? (q.minus.length ? `(${summe})` : summe) + " : " + q.durch : summe);
}
/** Stufe 3: ein guter Zug. Haben die Tipps schon genug Ecken gezeigt, eine Hilfe, mit der das Kind die Ecke selbst findet */
export function tippZug(t, auslage = []) {
  if (t.art === "aus") return `Nach deinem ${t.nr}. Teil mit ${t.w}° ging es nicht mehr auf. Tippe oben auf „?“ und dann auf „Neu beginnen“.`;
  if (t.paar) return `Rechne ${t.paar.map((i) => benenne(auslage[i], true)).join(" und ")} nach. Eine Ecke davon macht ${BLUETE} voll.`;
  if (t.soll) return `Eine Ecke am nächsten Teil ist ${t.soll}° groß. Lass in der Blüte mit dem blauen Ring genau so viel frei.`;
  if (t.warnung) return `Lass in der Blüte mit dem blauen Ring nicht ${t.warnung.w}° frei. So groß ist eine Ecke ${benenne(t.warnung.teil, true)}.`;
  if (t.frei30) return `Leg in ${BLUETE} so an, dass mindestens 30° frei bleiben.`;
  if (t.frei30 === false) return `In der Blüte mit dem blauen Ring ist jede Ecke sicher, die hineinpasst.`;
  if (t.satt) return `Nimm für ${BLUETE} ${benenne(t.teil)}. ${t.art === "heikel" ? "Welche Ecke hilft Rudi am wenigsten?" : "Welche Ecke passt?"}`;
  const ecke = `Leg die blau markierte Ecke ${benenne(t.teil, true)} in ${BLUETE}.`;
  if (t.art === "raetsel") return `${ecke} Damit geht es noch auf.`;
  if (t.art === "zu") return `${ecke} ${offen(t.teil, t.ecke) || "Sie passt genau."}`;
  if (t.art === "baut") return `${ecke} Der Rest passt dann genau zum nächsten Teil.`;
  if (t.art === "sicher") return `${ecke} Danach passt für Rudi keine Ecke genau.`;
  return `${ecke} Das ist jetzt der kleinste Schaden.`;
}
