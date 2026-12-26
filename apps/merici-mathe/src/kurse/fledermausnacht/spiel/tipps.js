// Tippstufen 2 und 3, berechnet aus dem jetzigen Stand. Ohne DOM: { text, ort (bekommt einen Ring) }
import { HOEHLE, PLAETZE, aussicht, heimwege, nachbarn, wo } from "./regeln.js";

const km = (d) => `${String(d / 100).replace(".", ",")} km`,
  gross = (t) => t[0].toUpperCase() + t.slice(1);

/** stufe 2: worauf es ankommt, ohne den nächsten Flug zu nennen, wenn es anders geht. stufe 3: der nächste Flug mit Grund */
export function rat(k, st, stufe) {
  const plan = aussicht(k, st),
    neu = "Beginne unter dem Fragezeichen von vorn.";
  if (!plan) return { text: `Von hier reicht die Kraft nicht mehr bis zur Höhle. ${neu}` };
  if (plan.falter < k.ziel) return { text: `So werden es höchstens noch ${plan.falter} Falter, nötig sind ${k.ziel}. ${neu}` };
  const platz = (o) => k.orte[o].platz,
    heim = heimwege(k),
    genug = st.beutel > 0 && st.daheim + st.beutel >= k.ziel,
    lohnt = plan.weg.filter((o, i, a) => a.indexOf(o) === i && st.falter[o]);
  if (genug || !lohnt.length) {
    // Heimweg. Der kürzeste, außer er geht nur noch mit Beeren
    const kurz = nachbarn(k, st.ort).reduce((a, b) => (b.d + heim[b.ort] < a.d + heim[a.ort] ? b : a)).ort,
      direkt = st.rest >= heim[st.ort],
      ort = direkt ? kurz : plan.weg[0],
      grund = genug ? "Die Falter im Beutel reichen für das Ziel." : "Mehr Falter schaffst du in dieser Nacht nicht.";
    if (stufe === 2) return { text: `${grund} Der kürzeste Heimweg von hier ist ${km(heim[st.ort])} lang.` };
    return { ort, text: ort === HOEHLE ? `${grund} Flieg jetzt zur Höhle.` : `${grund} Flieg jetzt ${wo(platz(ort), "zu")}, dort geht es weiter heim.` };
  }
  const jetzt = plan.weg[0];
  if (stufe === 2) {
    const andere = lohnt.filter((o) => o !== jetzt),
      ort = (andere.length ? andere : lohnt).reduce((a, b) => (st.falter[b] > st.falter[a] ? b : a)),
      n = st.falter[ort],
      beeren = plan.weg.some((o) => st.beeren[o]);
    return { ort, text: `${gross(wo(platz(ort)))} ${n === 1 ? "fliegt 1 Falter" : `fliegen ${n} Falter`}. ` +
      (beeren ? "Plane eine Runde dorthin und hol unterwegs Beeren." : "Plane eine Runde, die dort vorbeiführt.") };
  }
  const zu = `Flieg als Nächstes ${wo(platz(jetzt), "zu")}.`;
  if (st.beeren[jetzt]) return { ort: jetzt, text: `${zu} Dort bekommt Frieda ${km(st.beeren[jetzt])} Kraft dazu.` };
  if (st.falter[jetzt]) return { ort: jetzt, text: `${zu} Rechne dort neu, der kürzeste Heimweg ist dann ${km(heim[jetzt])} lang.` };
  const dann = plan.weg.find((o) => st.falter[o] || st.beeren[o]);
  return { ort: jetzt, text: `${zu} Dahinter liegt ${PLAETZE[platz(dann)]}.` };
}
