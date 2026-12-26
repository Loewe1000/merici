// Tipps in Stufen. Stufe 1 steht in level.js, Stufe 2 und 3 rechnet der Löser aus dem jetzigen Stand. Ohne DOM.
import { formel, mit, v, zahl } from "../../spielwerk/satz.js";
import * as R from "./regeln.js";
import { pi } from "./worte.js";

/** stufe 2 oder 3 → { text, raeder: [Nummern zum Hervorheben], verraten: [Werte] (für Tests) } */
export function tipp(p, stufe) {
  const plan = R.besterPlan(p.alle, p.da, Math.max(1, p.uebrig)).plan;
  if (!plan.length) return { text: "Es hängen keine Räder mehr an der Wand.", raeder: [], verraten: [] };
  const fahrt = plan.reduce((a, b) => (R.zaehl(b.maske & p.da) > R.zaehl(a.maske & p.da) ? b : a)),
    e = fahrt.e[0],
    l = p.lage.raeder.filter((r) => fahrt.maske & p.da & (1 << r.nr)),
    nach = [...l].sort((a, b) => a.h - b.h),
    rand = [...new Set([nach[0], nach.at(-1)])], // tiefstes und höchstes Rad, dazu eins dazwischen
    zwischen = l.filter((r) => !rand.includes(r)),
    zeig = [...rand, ...zwischen.slice(zwischen.length >> 1, (zwischen.length >> 1) + 1)],
    nummern = zeig.map((r) => r.nr);
  if (stufe === 2)
    return {
      raeder: nummern,
      verraten: [],
      text:
        l.length > 1
          ? `Die ${zeig.length === 2 ? "zwei" : "drei"} Räder, die hell blinken, liegen auf einer gemeinsamen Fahrt durch die Tür.`
          : "Das Rad, das hell blinkt, lässt sich mit dem nächsten Roboter holen.",
    };
  const i = p.lage.schienen.length - 1,
    frei = R.WERTE.filter((k) => !(k in p.lage.schienen[i].fest)),
    x = e[i],
    viele = i > 0;
  const saetze = [],
    verraten = [];
  if (viele && Object.keys(p.lage.schienen[0].fest).length < 4) {
    const t = p.lage.schienen[0].bis;
    saetze.push(`Für diese Räder steigt der Roboter in ${formel(mit(Math.round(R.hoehe(e[0], t) * 10) / 10, "m"))} Höhe um.`);
    verraten.push("umsteigen");
  }
  const zweite = (tut, rest) => (saetze.length ? `Die zweite Schiene ${tut} dabei ${rest}` : `Für diese Räder ${tut} die zweite Schiene ${rest}`);
  if (frei.includes("n")) {
    saetze.push(
      `${viele ? zweite("schwingt", "mit der") : "Für diese Räder ist die"} Periode ${formel(mit(2 * x.n, "s"))}${viele ? "" : " lang"}, ` +
        `also ${formel(`${v("b")} = ${pi(x.n)}`)}.`,
    );
    verraten.push("n");
  } else {
    saetze.push(`${viele ? zweite("hat", "die Mittellinie") : "Für diese Räder liegt die Mittellinie bei"} ${formel(`${v("d")} = ${zahl(x.d)}`)}.`);
    verraten.push("d");
  }
  return { text: saetze.slice(-2).join(" "), raeder: nummern, verraten };
}
