// Tipps in Stufen für die Inselkanone. Stufe 1 steht in level.js, Stufe 2 und 3 rechnet der Löser aus dem jetzigen Stand.
// Er kennt nur, was das Kind auch sieht: beide Zahlen, die Karte und welche Karten noch kommen können, nie ihre Reihenfolge.
import { zahl } from "../../spielwerk/satz.js";
import { wuerfel } from "../../spielwerk/zufall.js";
import { WORTE, bewerte, faustregel, frei, guete, name } from "./regeln.js";

const PROBEN = 300;
/** Für so viele Karten eines Schusses nennt Stufe 3 die genaue Kiste: höchstens die Hälfte. Danach sagt sie nur noch vorn oder hinten */
export const genaue = (n) => Math.floor((n + 1) / 2);
/** Zehner und Einer entscheiden fast nie */
const klein = (i, n) => i >= n - 2;
const oder = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " oder " + l.at(-1));
const und = (l) => l.map((z) => `die ${z}`).join(" und ");

/** Was steht in den Kisten vor i, als Zahl? */
const vorne = (l, i) => l.platz.slice(0, i).reduce((s, z, k) => s + z * 10 ** (l.platz.length - 1 - k), 0);
/** Karten, die in Kiste i besser passen als z, und wie wahrscheinlich eine davon in diesem Schuss noch kommt */
export function bessere({ ich, z, rest, ziel }, i) {
  const n = ich.platz.length,
    davor = vorne(ich, i),
    g = guete(z, i, n, davor, ziel),
    karten = rest.filter((q) => guete(q, i, n, davor, ziel) < g - 1e-9).sort((a, b) => a - b);
  let keine = 1;
  for (let q = 0; q < frei(ich).length - 1; q++) keine *= Math.max(0, rest.length - karten.length - q) / (rest.length - q);
  return { karten, p: 1 - keine };
}

/** Warum gehört die Karte dorthin? Nur wahre Gründe, sonst "" */
function grund(lage, o) {
  const { ich, z } = lage,
    n = ich.platz.length,
    i = frei(ich)[0], // die wichtigste freie Kiste
    b = i < n ? bessere(lage, i) : { karten: [], p: 0 };
  if (i < n && !klein(i, n) && o !== i && b.p < 0.3) return ""; // vorn kommt wohl nichts Besseres mehr
  if (o === n) return klein(i, n) ? "Jetzt geht es nur noch um kleine Unterschiede." : `So bleibt die Kiste ${name(i, n)} frei für eine bessere Karte.`;
  if (klein(o, n)) return z ? `Dort ist sie nur ${z * 10 ** (n - 1 - o)} wert und schadet kaum.` : "Dort schadet sie kaum.";
  if (o !== i) return `Die Kiste ${name(i, n)} hebst du für eine bessere Karte auf.`;
  if (!b.karten.length) return "Keine Karte, die noch kommt, passt dort besser.";
  if (b.p <= 0.35) return "Eine bessere Karte dafür kommt wahrscheinlich nicht mehr.";
  if (b.karten.length < 3 && b.p < 0.7)
    return `Besser ${b.karten.length > 1 ? "passen" : "passt"} dort nur noch ${und(b.karten)}, und die ${b.karten.length > 1 ? "kommen" : "kommt"} vielleicht nicht.`;
  return "";
}

/**
 * Guter Ort für die Karte z: viele mögliche Fortsetzungen durchspielen. Sind mehrere Orte fast gleich gut, gilt der, den man begründen kann.
 * lage: { ich, sie, z, rest (Karten, die noch kommen können), ziel }
 * → { ort, grund, chance (Anteil der Fortsetzungen, in denen die Piratin nicht näher liegt, höchster aller Orte), chanceDort }
 */
export function rat(lage) {
  const { ich, sie, z, ziel } = lage,
    rest = [...lage.rest].sort((a, b) => a - b),
    saat = ich.platz.reduce((s, q) => s * 11 + (q ?? 10), z + 1) % 1e9, // derselbe Stand, derselbe Tipp
    orte = bewerte(ich, z, rest, ziel, wuerfel(saat).zahl, sie, PROBEN),
    chance = Math.max(...orte.map((o) => o.chance)),
    offen = orte.filter((o) => o.chance || !chance), // nie dorthin, wo der Schuss verloren wäre
    f = faustregel(ich, z, rest, ziel),
    gleich = offen.filter((o) => o.wert >= offen[0].wert - 0.06).sort((a, b) => (b.ort === f) - (a.ort === f) || b.wert - a.wert),
    wahl = gleich.find((o) => grund(lage, o.ort)) ?? offen[0];
  return { ort: wahl.ort, chance, chanceDort: wahl.chance, grund: grund(lage, wahl.ort) || `Von allen freien Plätzen ist das für die ${z} der günstigste.` };
}

/**
 * Tipp der Stufe 2 oder 3: { art, text, ring }. ring: Orte der Karte (n heißt Hai), "schiff" oder null.
 * lage wie bei rat, dazu nummer (das Schiff trägt seine Zahl) und entscheidet (die Piratin braucht nur noch diesen Schuss)
 * grob: Stufe 3 sagt nur noch, ob die Karte nach vorn oder nach hinten gehört
 */
export function tipp(lage, stufe, grob = false) {
  const { ich, z, ziel, nummer, entscheidet } = lage,
    n = ich.platz.length,
    wert = (i) => 10 ** (n - 1 - i),
    alle = frei(ich),
    f = alle.filter((i) => i < n),
    i = f[0] ?? n, // die wichtigste freie Kiste
    stellen = (k) => WORTE[n - 1 - k],
    r = rat(lage);
  if (!r.chance)
    return {
      art: "vorbei",
      ring: null,
      text: `Diesen Schuss kannst du kaum noch gewinnen. ${entscheidet ? "Danach fängst du mit neuen Karten von vorn an." : "Beim nächsten Schiff gibt es neue Karten."}`,
    };
  const davor = vorne(ich, i);
  if (stufe === 2) {
    if (klein(i, n)) {
      const viel = 9 * f.reduce((s, k) => s + wert(k), 0);
      return { art: "blick", ring: null, text: `Die wichtigen Kisten sind voll. Die freien Kisten machen zusammen höchstens ${zahl(viel)} aus.` };
    }
    if (i > 0 && davor > ziel)
      return { art: "blick", ring: [i], text: `Vorn ist deine Zahl schon zu groß. Bei den ${stellen(i)} hilft jetzt eine kleine Ziffer.` };
    if (i > 0 && davor + 10 * wert(i) <= ziel)
      return { art: "blick", ring: [i], text: `Vorn ist deine Zahl noch zu klein. Bei den ${stellen(i)} hilft jetzt eine große Ziffer.` };
    const von = davor + z * wert(i),
      landest = `Mit der ${z} ${i ? "dort" : "ganz links"} landest du zwischen ${zahl(von)} und ${zahl(von + wert(i))}.`,
      boje = 10 ** (n - 1),
      b = Math.floor(ziel / boje) * boje;
    return i || nummer
      ? { art: "blick", ring: [i], text: i ? `Als Nächstes zählen die ${stellen(i).replace(/n$/, "")}. ${landest}` : `${landest} Das Schiff liegt bei ${zahl(ziel)}.` }
      : { art: "blick", ring: "schiff", text: `${landest} Das Schiff liegt zwischen ${zahl(b)} und ${zahl(b + boje)}.` };
  }
  const o = r.ort;
  if (grob) {
    const hinten = klein(o, n),
      gruppe = alle.filter((k) => klein(k, n) === hinten),
      ohneErste = gruppe.filter((k) => k !== i),
      dort = !hinten && o !== i && ohneErste.length > 1 ? ohneErste : gruppe; // vorn auf Besseres warten: Dann fällt die erste Kiste weg
    if (dort.length > 1) {
      const wo = oder(dort.map((k) => (k < n ? `zu ${name(k, n)}` : "zum Hai")));
      return {
        art: "grob",
        ring: dort.filter((k) => k < n),
        orte: dort,
        text: `Die ${z} gehört ${hinten ? "nach hinten, " : dort[0] < 2 ? "nach vorn, " : ""}${wo}. Welcher Platz passt ${dort.length > 2 ? "am besten" : "besser"}?`,
      };
    }
  }
  return { art: "zug", ring: [o], ort: o, text: `${o < n ? `Lege die ${z} zu den ${stellen(o)} (${name(o, n)}).` : `Gib die ${z} dem Hai.`} ${r.grund}` };
}
