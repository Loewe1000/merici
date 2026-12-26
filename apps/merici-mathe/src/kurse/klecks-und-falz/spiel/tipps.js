// Tippstufen 2 und 3 aus dem jetzigen Stand. Stufe 1 ist das Feld „tipp“ in level.js. Rechnet nur, malt nicht.
import { leuchtet, naechster, nr, pack, text } from "./regeln.js";

export const mathe = (p) => `<span class="mathe eng">${text(p)}</span>`;
const RICHTUNG = { s: "senkrecht", w: "waagerecht", d: "schräg", a: "schräg" };
const VERLOREN = {
  stern: "Ein Stern hat schon ein Loch.",
  falz: "Dieser Falz passt nicht und lässt sich nicht mehr öffnen.",
  falze: "So passen die Falze nicht, und für beide reicht „Zurück“ nicht mehr.",
  davor: "Vor dem Falten fehlte ein Druck, und „Zurück“ reicht nicht mehr.",
  verdeckt: "Ein Klecks liegt auf einem Stern und lässt sich nicht mehr einzeln lochen.",
  drucke: "So reichen die Drucke nicht mehr.",
};

/** { text (HTML), ringe: [Plätze, die im Bild markiert werden], falz: Falz zum Einzeichnen oder null, schritt (aus regeln.js) } */
export function tipp(pa, stufe) {
  const z = naechster(pa),
    hell = leuchtet(pa.lage),
    aus = (t, ringe = [], falz = null) => ({ text: t, ringe, falz, schritt: z });
  if (z.art === "verloren") return aus(`${VERLOREN[z.grund]} Fange mit „Von vorn“ noch einmal an.`);
  if (z.art === "zurueck") {
    if (!z.davor) return aus("Mit diesem Falz geht es nicht auf. Öffne ihn mit „Zurück“ wieder.");
    // Richtig gefaltet, nur zu früh
    const [passt, geh] = z.anzahl > 1 ? ["Beide Falze passen", "Geh zweimal zurück"] : ["Der Falz passt", "Geh zurück"],
      { q, jetzt } = z.davor;
    if (stufe === 2)
      return aus(`${passt}, aber bei ${mathe(jetzt)} liegt ein Klecks auf einem Stern. ${geh} und loche diesen Klecks vorher.`, [jetzt]);
    return aus(`${passt}, aber davor fehlt ein Druck. ${geh} und loche zuerst bei ${mathe(q)}.`, [q]);
  }
  if (z.art === "auf") return aus("Alle Kleckse haben ein Loch. Du kannst das Blatt aufklappen.");
  const paar = z.paar?.map(mathe),
    vorDemFalz = z.art === "falz" || z.stern;
  if (stufe === 2 && vorDemFalz) {
    if (!paar) return aus("Es fehlt noch ein Falz. Achte darauf, welche Kleckse er auf Sterne legt.");
    const wer = pa.packs.length > 1 ? "Als Nächstes sollen die Kleckse bei" : "Die Kleckse";
    return aus(`${wer} ${paar[0]} und ${paar[1]} ${pa.packs.length > 1 ? "" : "sollen "}aufeinanderliegen. Suche die Mitte zwischen ihnen.`, z.paar);
  }
  if (z.art === "falz") {
    const { art, c } = z.f;
    // Der zweite Falz bleibt eine eigene Entscheidung: nur seine Richtung
    if (z.nummer) {
      const mitte = paar ? ` Der Falz liegt genau in der Mitte zwischen ${paar[0]} und ${paar[1]}.` : "";
      return aus(`Falte jetzt ${RICHTUNG[art]}.${mitte}`, z.paar ?? []);
    }
    const wo = art === "s" ? ` zwischen Spalte ${c} und ${c + 1}` : art === "w" ? ` zwischen Zeile ${c} und ${c + 1}` : " an der gezeigten Linie";
    return aus(`Falte ${RICHTUNG[art]}${wo}.${paar ? ` Dann liegen ${paar[0]} und ${paar[1]} aufeinander.` : ""}`, z.paar ?? [], z.f);
  }
  if (z.stern) return aus(`Loche zuerst bei ${mathe(z.q)}. Beim nächsten Falz kommt sonst der Stern ${mathe(z.stern)} dazu.`, [z.q, z.stern]);
  // Es wird nicht mehr gefaltet
  if (hell) {
    const n = z.kleckse.length;
    if (stufe === 2)
      return aus(
        n > 1 ? "Loche dort, wo mehrere Kleckse aufeinanderliegen und kein Stern dabei ist." : "Es liegen nur noch einzelne Kleckse da. Loche sie.",
      );
    return aus(`Loche bei ${mathe(z.q)}. ${n > 1 ? `Dort liegen ${n} Kleckse aufeinander.` : "Dort liegt ein Klecks allein."}`, [z.q]);
  }
  const wo = pack(pa).wo,
    gewandert = z.kleckse.find((k) => text(wo[nr(k)]) !== text(k));
  if (stufe === 2) {
    const k = gewandert ?? z.kleckse[0],
      lage = gewandert
        ? "ist umgeklappt. Er liegt jetzt genauso weit vom Falz entfernt wie vorher, nur auf der anderen Seite."
        : "liegt noch auf seinem Platz.";
    return aus(`Der Klecks ${mathe(k)} ${lage}`, [k]);
  }
  const [k, m] = z.kleckse.map(mathe);
  return aus(`Loche bei ${mathe(z.q)}. ${m ? `Dort liegen ${k} und ${m} aufeinander.` : `Dort liegt der Klecks ${k}.`}`, [z.q]);
}
