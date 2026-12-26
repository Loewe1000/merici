// Sätze und Terme des Hubwerks. HTML, Zahlen in der Matheschrift.
import { bruch, formel, mit, v, zahl } from "../../spielwerk/satz.js";

const auf = (x) => Math.round(x * 10) / 10;
/** Höhe in m, „rund“, wenn sie nicht glatt ist */
const m = (h) => (Math.abs(h - auf(h)) > 1e-6 ? "rund " : "") + formel(mit(auf(h), "m"));
const s = (t) => formel(mit(auf(t), "s"));
export const pi = (n) => bruch("π", n);
export const raeder = (n) => (n === 1 ? "1 Zahnrad" : `${n} Zahnräder`);
/** „2 · sin(π/4 · (t − 1)) + 3“ ohne Steller */
export const term = (x) => formel(`${zahl(x.a)} · sin(${pi(x.n)} · ${x.c ? `(${v("t")} − ${x.c})` : v("t")}) + ${zahl(x.d)}`);

export const satz = {
  anschlag: (x, i, viele) =>
    `Die ${viele ? `Schiene ${i + 1}` : "Schiene"} ` +
    (x.art === "decke" ? `käme bis in ${m(x.h)} Höhe. Die Decke ist bei ${m(6)}.` : `käme bis auf ${m(x.h)} hinunter. Der Boden ist bei ${m(0)}.`),
  /** das Rad, an dem die Schiene am knappsten vorbeiging, oder null */
  knapp(f) {
    const g = f.gestreift.reduce((a, b) => (!a || Math.abs(b.daneben) < Math.abs(a.daneben) ? b : a), null);
    return g && f.raeder.length < 4 && Math.abs(g.daneben) > 0.2 && Math.abs(g.daneben) <= 1 ? g : null;
  },
  durch(f, p) {
    const n = f.raeder.length,
      g = satz.knapp(f);
    let t = n ? `Der Roboter bringt ${raeder(n)} durch die Tür.` : "Der Roboter ist durch die Tür, aber ohne Zahnrad.";
    if (g) {
      const q = p.lage.raeder[g.nr];
      t += ` Beim Rad ${formel(`(${zahl(q.t)} | ${zahl(q.h)})`)} war die Schiene ${m(Math.abs(g.daneben))} zu ${g.daneben > 0 ? "hoch" : "tief"}.`;
    }
    return t;
  },
  sturz(f) {
    const { art, t, hier, dort, schiene } = f.ende;
    const weg = f.raeder.length ? " Seine Räder hängen wieder an der Wand." : "";
    if (art === "wand") return `Nach ${s(t)} war die Schiene in ${m(hier)} Höhe. Die Tür liegt in ${m(dort)} Höhe.${weg}`;
    if (art === "luecke") return `Nach ${s(t)} war Schiene ${schiene + 1} in ${m(hier)} Höhe, Schiene ${schiene + 2} in ${m(dort)} Höhe.${weg}`;
    return `Nach ${s(t)} ist die Unterkante des Hammers in ${m(dort)} Höhe, der Roboter wäre in ${m(hier)}. Er muss ${m(0.5)} darunter bleiben.`;
  },
  /** längste Meldung, die in dieser Halle vorkommen kann */
  laengster(lage) {
    const art = lage.haemmer.length ? "hammer" : lage.schienen.length > 1 ? "luecke" : "wand";
    const l = [
      satz.sturz({ raeder: [0], ende: { art, t: 6, hier: 4.93, dort: 3.13, schiene: 0 } }),
      satz.durch({ raeder: [0, 1], gestreift: [{ nr: 0, daneben: 0.52 }] }, { lage: { raeder: [{ t: 10.5, h: 4.5 }] } }),
    ];
    return l.reduce((a, b) => (b.replace(/<[^>]+>/g, "").length > a.replace(/<[^>]+>/g, "").length ? b : a));
  },
  zuWenig(p) {
    const fehlt = p.lage.ziel - p.geholt;
    if (!p.uebrig) return `Alle Roboter sind gefahren, es ${fehlt === 1 ? "fehlt" : "fehlen"} noch ${raeder(fehlt)}.`;
    const wer = p.uebrig === 1 ? "Der letzte Roboter kann" : `Die letzten ${p.uebrig} Roboter können`;
    return `${wer} höchstens noch ${raeder(p.moeglich)} holen, dir fehlen ${fehlt}.`;
  },
};
