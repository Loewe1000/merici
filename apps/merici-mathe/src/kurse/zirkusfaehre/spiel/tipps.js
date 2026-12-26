// Tipps in Stufen für die Zirkusfähre. Stufe 1 steht in level.js, Stufe 2 und 3 rechnet der Löser aus dem jetzigen Stand.
import { EINHEIT, anBord, einsteigen, grenze, lagebild, zuege } from "./regeln.js";
import { mit, schoen } from "./text.js";

const WEN = {
    elefant: "den Elefanten", nilpferd: "das Nilpferd", giraffe: "die Giraffe", kamel: "das Kamel", zebra: "das Zebra", loewe: "den Löwen",
    affe: "den Affen", katze: "die Katze", hase: "den Hasen", ente: "die Ente", igel: "den Igel", papagei: "den Papagei", maus: "die Maus",
  },
  WER = {
    elefant: "Der Elefant", nilpferd: "Das Nilpferd", giraffe: "Die Giraffe", kamel: "Das Kamel", zebra: "Das Zebra", loewe: "Der Löwe",
    affe: "Der Affe", katze: "Die Katze", hase: "Der Hase", ente: "Die Ente", igel: "Der Igel", papagei: "Der Papagei", maus: "Die Maus",
  };

const speicher = new WeakMap(); // Lage → Stand → Aussicht
/** Wie wahrscheinlich kommt ans Ziel, wer von hier aus irgendeinen Zug nimmt, der hält? 0 heißt: nicht mehr zu schaffen */
export function aussicht(lage, st) {
  if (st.gekippt) return 0;
  if (!speicher.has(lage)) speicher.set(lage, new Map());
  const memo = speicher.get(lage),
    suche = (s) => {
      if (anBord(s) >= lage.ziel) return 1;
      const b = lagebild(lage, s),
        k = [s.steg.map((x) => x ?? -1).sort((x, y) => x - y), s.naechste, b.l - b.r, s.links.length, s.rechts.length].join("|"),
        da = memo.get(k);
      if (da !== undefined) return da;
      const g = zuege(lage, s).map((z) => einsteigen(lage, s, z)).filter((e) => !e.gekippt),
        p = g.reduce((x, e) => x + suche(e.stand), 0) / (g.length || 1);
      memo.set(k, p);
      return p;
    };
  return suche(st);
}
/** Alle Züge, die halten, der aussichtsreichste zuerst: [{ z, p, u (Unterschied danach) }] */
export function moegliche(lage, st) {
  return zuege(lage, st)
    .map((z) => ({ z, e: einsteigen(lage, st, z) }))
    .filter((x) => !x.e.gekippt)
    .map(({ z, e }) => ({ z, p: aussicht(lage, e.stand), u: e.unterschied }))
    .sort((a, b) => b.p - a.p || a.u - b.u);
}

const paar = (z) => z.links != null && z.rechts != null;
/**
 * Tipp der Stufe 2 oder 3: { art, text, kisten (Nummern, die gemeint sind), seiten, knopf }.
 * verlauf: alle Stände der Fahrt, für den letzten, von dem aus das Ziel noch zu schaffen war
 * fest: keine Kiste am Steg passt mehr, der Knopf zum Ablegen heißt dann „Weiter“
 */
export function tipp(lage, st, stufe, verlauf = [st], fest = false) {
  const klein = EINHEIT[lage.einheit].klein,
    n = anBord(st),
    zahlen = lage.skala === "zahlen";
  if (n >= lage.ziel) return { art: "ziel", knopf: "ablegen", text: "Das Ziel ist erreicht. Du kannst ablegen oder noch eine Kiste versuchen." };
  if (!aussicht(lage, st)) {
    const davor = verlauf.findLast((s) => aussicht(lage, s) > 0),
      m = davor ? anBord(davor) : 0;
    return {
      art: "vorbei",
      ...(fest && { knopf: "ablegen" }),
      text: `${
        stufe === 3 && m
          ? `Mit ${m} ${m > 1 ? "Tieren" : "Tier"} an Bord waren ${lage.ziel} Tiere noch zu schaffen, jetzt nicht mehr. `
          : `Von hier aus sind ${lage.ziel} Tiere nicht mehr zu schaffen. `
      }${fest ? "Tippe auf „Weiter“ und beginne neu." : "Wähle hinter dem Fragezeichen „Neu beginnen“."}`,
    };
  }
  const alle = moegliche(lage, st),
    steg = st.steg.filter((k) => k !== null),
    b = lagebild(lage, st),
    leicht = b.schwerer === "links" ? "rechts" : b.schwerer === "rechts" ? "links" : null;
  return stufe === 2 ? blick() : zug();

  function blick() {
    const einzeln = alle.filter((x) => !paar(x.z)),
      paare = alle.filter((x) => paar(x.z)),
      gut = (l) => l.some((x) => x.p > 0),
      schlecht = alle.some((x) => !x.p),
      art = "blick",
      seite = leicht ? ` ${leicht === "links" ? "Links" : "Rechts"} ist die leichtere Seite.` : "";
    if (steg.length > 1 && !einzeln.length)
      return {
        art, kisten: steg,
        text: `Allein ist jede der beiden Kisten zu schwer. ${
          paare.length < 2
            ? "Zusammen passen sie nur, wenn die schwerere auf die leichtere Seite kommt."
            : schlecht
              ? "Zusammen passen sie auf zwei Arten, aber nur eine führt weiter."
              : leicht
                ? "Zusammen passen sie, egal welche nach links kommt."
                : "Zusammen zählt nur, wie viel die eine mehr wiegt als die andere."}`,
      };
    if (leicht && einzeln.some((x) => x.p) && !paare.some((x) => x.p) && !einzeln.some((x) => x.p && x.z[leicht] != null))
      return { art, kisten: st.naechste < lage.kisten.length ? [st.naechste] : steg,
        text: "Hier hilft es nicht, die leichtere Seite zu beladen. Sieh dir die nächste Kiste an und denke einen Zug voraus." };
    if (steg.length > 1 && !paare.length) return { art, kisten: steg, text: `Beide zugleich passen gerade nicht, eine muss noch warten.${seite}` };
    if (!gut(paare) && paare.length)
      return { art, kisten: steg, text: "Beide zugleich würden jetzt passen, aber danach geht es nicht weiter. Eine Kiste muss noch warten." };
    if (!gut(einzeln))
      return { art, kisten: steg, text: "Eine Kiste allein würde jetzt passen, aber danach geht es nicht weiter. Vergleiche die beiden am Steg miteinander." };
    if (schlecht && st.naechste < lage.kisten.length)
      return { art, kisten: [st.naechste], text: "Mehrere Züge passen, aber nicht jeder führt weiter. Sieh dir auch die nächste Kiste in der Schlange an." };
    if (schlecht) return { art, kisten: steg, text: "Mehrere Züge passen, aber nicht jeder führt weiter. Denke einen Zug voraus." };
    const g = grenze(lage, n + 1);
    if (leicht && zahlen)
      return { art, seiten: [leicht], text: `Hier führt jeder Zug weiter, der passt. ${leicht === "links" ? "Links" : "Rechts"} darf eine Kiste allein höchstens ${mit(b.unterschied + g, klein)} wiegen.` };
    return { art, kisten: steg, text: `Hier führt jeder Zug weiter, der passt. Mit ${n + 1} ${n ? "Tieren" : "Tier"} an Bord sind ${mit(g, klein)} Unterschied erlaubt.` };
  }
  function zug() {
    const { z } = alle[0],
      kiste = (p) => lage.kisten[st.steg[p]],
      gleich = steg.length > 1 && kiste(0).tier === kiste(1).tier,
      nenne = (p, wie) => wie[kiste(p).tier] + (gleich ? ` mit ${schoen(kiste(p).text)}` : "");
    if (paar(z)) {
      const [l, r] = [kiste(z.links).m, kiste(z.rechts).m],
        grund = Math.abs(l - r) <= 100 && Math.min(l, r) >= 500
          ? "Sie sind fast gleich schwer."
          : l !== r && leicht === (l > r ? "links" : "rechts")
            ? "Die schwerere kommt auf die leichtere Seite."
            : alle.some((x) => !paar(x.z))
              ? "So bleibt der Unterschied klein genug."
              : "Zusammen passen sie, allein wäre jede zu schwer.";
      return {
        art: "zug", z, kisten: steg, seiten: ["links", "rechts"],
        text: `Lass beide zugleich einsteigen, ${nenne(z.links, WEN)} links und ${nenne(z.rechts, WEN)} rechts. ${grund}`,
      };
    }
    const s = z.links != null ? "links" : "rechts",
      q = 1 - z[s],
      da = st.steg[q] != null,
      andere = alle.filter((x) => x.z.links === q || x.z.rechts === q),
      falle = leicht && s !== leicht && alle.some((x) => !paar(x.z) && x.z[leicht] === z[s] && !x.p),
      grund = falle
        ? ` ${leicht === "links" ? "Links" : "Rechts"} würde die Kiste auch passen, aber dann geht es später nicht weiter.`
        : !da
        ? ""
        : !andere.length
          ? ` ${nenne(q, WER)} passt jetzt noch nicht.`
          : andere.every((x) => !x.p)
            ? ` ${nenne(q, WER)} muss noch warten, sonst geht es später nicht weiter.`
            : ` ${nenne(q, WER)} kann noch warten.`;
    return { art: "zug", z, kisten: [st.steg[z[s]]], seiten: [s], text: `Lass nur ${nenne(z[s], WEN)} einsteigen, auf der ${s === "links" ? "linken" : "rechten"} Seite.${grund}` };
  }
}
