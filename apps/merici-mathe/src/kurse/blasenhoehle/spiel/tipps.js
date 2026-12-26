// Tipps in Stufen für die Blasenhöhle. Stufe 1 steht in level.js, Stufe 2 und 3 rechnet der Löser aus dem jetzigen Stand.
// Ohne DOM: tipp(…) gibt den Text (HTML) und die gemeinten Plätze.
import { bruch, formel } from "../../spielwerk/satz.js";
import { bahn, formVon, gekuerzt, kopie, loese, nachbarn, ort, sinnvolleZuege, ziehZug } from "./regeln.js";

const LEER = '<i class="leer"></i>';
/** „3/4“, „0,75“, „75%“ als gesetzte Zahl */
export const satz = (form) => (form.includes("/") ? bruch(...form.split("/")) : form.replace("%", "\u202f%"));
export const zahl = (form) => formel(satz(form));
/** Kugel ohne Eingabe */
export const kugelText = (k) =>
  typeof k === "number" ? bruch(LEER, k) : { z: "0," + LEER, h: "0," + LEER + LEER, p: LEER + LEER + "\u202f%", d: LEER + "," + LEER }[k];

/** Lösung vom jetzigen Stand aus, die in die übrigen Schüsse passt, oder null (dann findet auch die breite Suche keine) */
export function weg(p) {
  const rest = p.schuesse - p.verschossen;
  for (const strahl of [24, 90]) {
    const l = loese(p, { strahl, hoechstens: rest, fein: 60 });
    if (l) return l;
  }
  return null;
}
/** Zug, bei dem am meisten fällt, mit dem Stand danach. */
function groesster(p) {
  let best = null;
  for (const zug of sinnvolleZuege(p, 90)) {
    const q = kopie(p),
      e = ziehZug(q, zug),
      n = e.geplatzt.length + e.gestuerzt.length;
    if (!best || n > best.n) best = { zug, q, n, fertig: e.geraeumt };
  }
  return best;
}
/**
 * Nächster guter Zug: der größte Treffer, solange immer der größte Treffer mit den übrigen Schüssen ans Ziel führt. Das verzeiht am meisten
 * und ist leicht einzusehen. Sonst der des Lösers.
 */
export function rat(p) {
  const rest = p.schuesse - p.verschossen,
    erst = groesster(p);
  for (let g = erst, n = 1; g && n <= rest; g = groesster(g.q), n++) if (g.fertig) return erst.zug;
  return weg(p)?.[0] ?? null;
}
/** alle Blasen gleicher Größe, die mit Nachbarn des Platzes zusammenhängen */
function gruppe(p, platz, wert) {
  const da = new Set(nachbarn(platz).filter((q) => p.feld[q]?.wert === wert));
  for (const q of da) for (const n of nachbarn(q)) if (p.feld[n]?.wert === wert) da.add(n);
  return [...da];
}
/** Hängen die Blasen schon alle aneinander? Sonst verbindet sie erst der Schuss in die Lücke */
function verbunden(plaetze) {
  const da = new Set(plaetze.slice(0, 1));
  for (const q of da) for (const n of nachbarn(q)) if (plaetze.includes(n)) da.add(n);
  return da.size === plaetze.length;
}
/** „oben links“, „unten in der Mitte“, … Weit verstreute Blasen bekommen nur „oben“ oder „unten“ */
export function ortswort(p, plaetze) {
  const tief = Math.max(...p.feld.map((b, q) => (b ? Math.floor(q / 7) : 0))),
    x = plaetze.map((q) => ort(q).x),
    m = x.reduce((a, b) => a + b, 0) / x.length,
    r = plaetze.reduce((a, q) => a + Math.floor(q / 7), 0) / plaetze.length,
    hoch = r <= tief * 0.34 ? "oben" : r >= tief * 0.67 ? "unten" : "",
    seite = Math.max(...x) - Math.min(...x) > 3.6 ? "" : m < -0.9 ? "links" : m > 0.9 ? "rechts" : "in der Mitte";
  return [hoch, seite].filter(Boolean).join(" ") || "mitten in der Höhle";
}
/** Braucht es dafür die Wand? „linke“, „rechte“ oder null, wenn es auch gerade geht. plaetze: die Blasen oder nur die Lücke */
function wand(p, zug, plaetze) {
  const b = bahn(p.feld, p.reihen, zug.winkel);
  if (b.punkte.length === 2) return null;
  const gerade = sinnvolleZuege(p).some(
    (z) =>
      z.wert === zug.wert && (plaetze.includes(z.platz) || nachbarn(z.platz).some((q) => p.feld[q] && plaetze.includes(q))) && bahn(p.feld, p.reihen, z.winkel).punkte.length === 2,
  );
  return gerade ? null : b.punkte[1].x < 0 ? "linke" : "rechte";
}

/**
 * Tipp der Stufe 2 oder 3: { art: "vorbei" | "treffer" | "luecke" | "paar", text, plaetze (umranden), luecke (Platz oder null), zug? }
 * luecke: Die Blasen hängen in getrennten Grüppchen, nur ein Schuss an diese Stelle verbindet sie. zug: schon gewählter Zug (nach dem Tausch)
 */
export function tipp(p, stufe, neu = "Neu beginnen", zug = rat(p)) {
  const rest = p.schuesse - p.verschossen;
  if (!zug)
    return {
      art: "vorbei",
      plaetze: [],
      luecke: null,
      text: `Mit ${rest === 1 ? "dem letzten Schuss" : `den ${rest} übrigen Schüssen`} findet auch der Computer keinen Weg mehr. Wähle hinter dem Fragezeichen „${neu}“.`,
    };
  const plaetze = gruppe(p, zug.platz, zug.wert),
    e = ziehZug(kopie(p), zug),
    n = plaetze.length,
    m = e.gestuerzt.length,
    wo = ortswort(p, plaetze),
    eine = n === 1,
    offen = n > 1 && !verbunden(plaetze),
    kugel = formel(`<span class="eng">${kugelText(zug.tausch ? p.danach : p.jetzt)}</span>`),
    blasen = `${n === 2 ? "beiden" : n} gleich großen Blasen ${wo}`,
    diese = eine ? `die Blase mit ${zahl(p.feld[plaetze[0]].form)} ${wo}` : offen ? `die Lücke zwischen den ${blasen}` : `die ${blasen}`,
    aus = { art: !e.geplatzt.length ? "paar" : offen ? "luecke" : "treffer", plaetze, luecke: offen ? zug.platz : null, zug };
  if (stufe === 2)
    aus.text = offen
      ? `Achte auf die ${blasen}. Sie hängen noch nicht ${n > 2 ? "alle " : ""}zusammen.`
      : `Achte auf ${diese}. ` +
        (!e.geplatzt.length
          ? "Sie braucht noch zwei gleich große Nachbarn."
          : m
            ? `${m === 1 ? "Eine weitere Blase stürzt" : `${m} weitere Blasen stürzen`} ab, wenn ${eine ? "sie platzt" : "sie platzen"}.`
            : "Ein Treffer genügt, dann platzen sie.");
  else {
    const seite = wand(p, zug, offen ? [zug.platz] : plaetze),
      wert = gekuerzt(zug.wert);
    aus.text =
      (zug.tausch ? `Tausche zuerst. Triff dann ${diese} mit ${kugel}` : `Triff ${diese} mit ${kugel}`) +
      (seite
        ? ` über die ${seite} Wand.`
        : offen
          ? ". Dann platzen alle zusammen."
          : zug.tausch || plaetze.every((x) => p.feld[x].form === wert) || formVon(p.jetzt, zug.z) === wert // sonst wäre der Zähler verraten
            ? "."
            : `. ${eine ? "Sie ist" : n === 2 ? "Beide sind" : "Alle sind"} so groß wie ${zahl(wert)}.`);
  }
  return aus;
}
