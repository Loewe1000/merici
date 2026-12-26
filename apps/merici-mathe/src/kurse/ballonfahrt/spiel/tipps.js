// Tipps in Stufen für die Ballonfahrt. Stufe 1 steht in level.js, Stufe 2 und 3 rechnet der Löser aus den Punkten, die schon im Graphen sind.
// Ohne DOM: tipp(…) gibt { art, text (HTML), punkt: [t, h] (Ring im Graphen), fenster: Höhe (Ring in der Welt), ring: "los" | "tabelle" },
// dazu ziel, hoehe und grund für die Tests
import * as R from "./regeln.js";

const gleich = (p, q) => p[0] === q[0] && p[1] === q[1],
  /** Fahrt, als gäbe es nur diese Krähen */
  nurMit = (lage, kraehen, plan) => R.fahre({ ...lage, kraehen }, plan),
  geholt = (lage, punkte) => nurMit(lage, [], R.fahrplan(punkte)).sterne.map((s) => s.nr);
/** Plan mit den wenigsten Punkten, der das Ziel erreicht und `fest` enthält, höchstens mit `hoechstens` Punkten */
function kuerzester(lage, fest, hoechstens) {
  for (let k = fest.length; k <= hoechstens; k++) {
    const l = R.loese(lage, k, null, fest);
    if (l && l.sterne >= lage.ziel) return l.plan;
  }
  return null;
}
/**
 * Wie `plan`, aber mit einem Punkt genau an einem offenen Fenster, solange Sterne fehlen: Das versteht ein Kind leichter als einen Stern im
 * Vorbeifahren. Darf einen Punkt mehr kosten
 */
function mitFenster(lage, plan, bleibt) {
  const schon = geholt(lage, bleibt),
    fenster = lage.sterne
      .filter((_, nr) => !schon.includes(nr))
      .flatMap((s) => Array.from({ length: s.bis - s.von + 1 }, (_, i) => [s.von + i, s.h]))
      .filter((q) => !bleibt.some((p) => p[0] === q[0]));
  if (schon.length >= lage.ziel || plan.some((p) => fenster.some((q) => gleich(p, q)))) return plan;
  let gut = null;
  for (const q of fenster) {
    const neu = kuerzester(lage, [...bleibt, q], Math.min(lage.punkte, gut ? gut.length - 1 : plan.length + 1));
    if (neu) gut = neu;
  }
  return gut ?? plan;
}
/** Plan, der das Ziel erreicht und möglichst viele eigene Punkte behält: { plan, bleibt, weg, neu } */
export function weiterPlan(lage, punkte) {
  const n = punkte.length,
    mengen = Array.from({ length: 1 << n }, (_, m) => punkte.filter((_, i) => m & (1 << i))).sort((a, b) => b.length - a.length);
  for (const bleibt of mengen) {
    if ((R.loese(lage, lage.punkte, null, bleibt)?.sterne ?? 0) < lage.ziel) continue;
    const kurz = kuerzester(lage, bleibt, lage.punkte),
      plan = kurz.length > bleibt.length ? mitFenster(lage, kurz, bleibt) : kurz;
    return { plan, bleibt, weg: punkte.filter((p) => !bleibt.includes(p)), neu: plan.filter((p) => !bleibt.some((q) => gleich(p, q))) };
  }
  return null;
}
/** Wozu der Punkt q im Plan gut ist, dort: genau an dieser Stelle. { stern, dort } | { maus, dort } | { kraehe } | {} */
export function wozu(lage, plan, bleibt, q) {
  const mit = R.fahre(lage, R.fahrplan(plan)),
    ohne = R.fahrplan(plan.filter((p) => !gleich(p, q))),
    schon = geholt(lage, bleibt),
    neu = mit.sterne.filter((s) => !schon.includes(s.nr)).sort((a, b) => Math.abs(a.t - q[0]) - Math.abs(b.t - q[0])),
    dort = neu.find((s) => s.h === q[1] && lage.sterne[s.nr].von <= q[0] && lage.sterne[s.nr].bis >= q[0]);
  if (dort && schon.length < lage.ziel) return { stern: lage.sterne[dort.nr], dort: true };
  const frei = nurMit(lage, [], ohne),
    maus = !!lage.maus && !frei.maus,
    beiMaus = maus && Math.abs(R.hoehe(lage.maus.weg, q[0]) - q[1]) < 1e-6;
  if (beiMaus) return { maus, dort: true };
  // Nur eine Krähe, an die der Ballon ohne q wirklich geriete
  const treffer = R.fahre(lage, ohne).treffer;
  if (treffer) return { kraehe: lage.kraehen[treffer.kraehe] };
  if (maus) return { maus };
  const fehlt = neu.find((s) => !frei.sterne.some((x) => x.nr === s.nr));
  return fehlt ? { stern: lage.sterne[fehlt.nr], dort: fehlt === dort } : {};
}
/** schreib: { m(Höhe) → „6 m“, punkt([t, h]) → (6 | 6) } als HTML */
export function tipp(lage, punkte, stufe, { m, punkt }) {
  const eigene = R.ordne(punkte),
    fahrt = R.fahrplan(eigene);
  if (!R.zuSteil(fahrt).length && R.fahre(lage, fahrt).geschafft)
    return { art: "fertig", ring: "los", text: "Dein Fahrplan passt. Drück auf Los." };
  const { plan, bleibt, weg, neu } = weiterPlan(lage, eigene),
    // Zuerst ein Punkt, an dem ein Stern zu holen ist, dann der an der Maus, sonst der früheste
    grund = neu.map((q) => ({ q, ...wozu(lage, plan, bleibt, q) })),
    g = grund.find((x) => x.stern && x.dort) ?? grund.find((x) => x.maus && x.dort) ?? grund[0];
  if (weg.length && !neu.length) return { art: "stoert", punkt: weg[0], weg: weg[0], text: `Der Punkt ${punkt(weg[0])} steht im Weg. Lösch ihn.` };
  /** Frage nach der Zeit, wenn der Tipp nur die Höhe nennt */
  const wann = ({ q, maus, dort }) => {
    if (maus && dort) return "Wann ist auch die Maus dort?";
    if (q[1]) return "Zu welcher Zeit muss der Ballon dort sein?";
    const davor = plan[plan.findIndex((p) => gleich(p, q)) - 1];
    return !davor || !davor[1] ? "Bis wann wartet der Ballon unten?" : "Zu welcher Zeit muss der Ballon unten sein?";
  };
  if (weg.length) {
    // Der Punkt, der am wenigsten weit wandern muss
    const weit = ({ p, g }) => Math.abs(p[0] - g.q[0]),
      { p, g } = weg.flatMap((p) => grund.map((g) => ({ p, g }))).reduce((x, y) => (weit(y) < weit(x) ? y : x)),
      allein = weg.length === 1,
      andere = eigene.filter((x) => x !== p);
    if (stufe === 2)
      return { art: "stoert", punkt: p, weg: p,
        text: `Der Punkt ${punkt(p)} steht im Weg. Zieh ihn an eine andere Stelle${allein && bleibt.length ? ", der Rest kann so bleiben" : ""}.` };
    if (plan.length > 2)
      return { art: "ziehen", punkt: g.q, weg: p, ziel: g.q, grund: g,
        text: `Zieh den Punkt ${punkt(p)} nach ${punkt(g.q)}. ${warum(lage, g, m, andere, allein ? neu.length - 1 : 0)}` };
    return { art: "hoehe", weg: p, hoehe: g.q[1], grund: g,
      text: `Zieh den Punkt ${punkt(p)} auf ${g.q[1] ? `die Höhe ${m(g.q[1])}` : "den Boden"}. ${wann(g)}` };
  }
  if (stufe === 2) {
    if (g.stern) {
      const mehr = lage.sterne.filter((s) => s.h === g.stern.h).sort((a, b) => a.von - b.von),
        nr = mehr.indexOf(g.stern);
      return { art: "stern", fenster: g.stern.h, grund: g,
        text: `Der Stern in ${m(g.stern.h)} Höhe lohnt sich jetzt. ` +
          (mehr.length > 1 ? `Dreh am Uhrrad: Wann geht sein Fenster zum ${["ersten", "zweiten"][nr] ?? "dritten"} Mal auf?`
            : "Dreh am Uhrrad und lies ab, wann sein Fenster offen ist.") };
    }
    if (g.kraehe)
      return g.kraehe.tabelle
        ? { art: "tabelle", ring: "tabelle", grund: g, text: "Achte jetzt auf die graue Krähe. Wo muss der Ballon sein, solange sie am Seil sitzt?" }
        : { art: "kraehe", grund: g, text: `Achte auf die Krähe ${dauer(g.kraehe)}. In welcher Höhe kommst du an ihr vorbei?` };
    if (g.maus) return { art: "maus", grund: g, text: "Denk jetzt an die Maus. Wann ist sie an einer Stelle, die du gut erreichst?" };
    return { art: "weg", grund: g, text: "Dein Fahrplan braucht noch einen Punkt. Wie schnell darf der Ballon höchstens steigen und sinken?" };
  }
  // Der letzte Punkt, der noch fehlt, wird nur zur Hälfte verraten
  if (neu.length === 1)
    return { art: "hoehe", hoehe: g.q[1], grund: g,
      text: `Ein Punkt ${g.q[1] ? `in ${m(g.q[1])} Höhe` : "auf dem Boden"} ${eigene.length ? "fehlt noch" : "reicht schon"}. ${wann(g)}` };
  return { art: "punkt", punkt: g.q, ziel: g.q, grund: g, text: `Setz einen Punkt auf ${punkt(g.q)}. ${warum(lage, g, m, eigene, neu.length - 1)}` };
}
const dauer = (k) => `von Sekunde ${k.weg[0][0]} bis ${k.weg.at(-1)[0]}`;
/** Begründung zu Stufe 3. andere: Punkte, die sonst im Graphen sind, dann: so viele neue fehlen danach noch (0: andere Punkte sind noch im Weg) */
function warum(lage, g, m, andere, dann) {
  if (g.stern) return g.dort ? `Da ist das Fenster in ${m(g.stern.h)} Höhe offen.` : `Von dort kommst du zum Fenster in ${m(g.stern.h)} Höhe.`;
  if (g.maus) return g.dort ? "Zu dieser Zeit ist auch die Maus dort." : "Diesen Punkt brauchst du, um die Maus zu treffen.";
  if (!g.kraehe) return "Von dort kommst du heil weiter.";
  const k = g.kraehe,
    jetzt = R.fahrplan([...andere, g.q]),
    welche = k.tabelle ? "grauen Krähe" : lage.kraehen.filter((x) => !x.tabelle).length > 1 ? `Krähe ${dauer(k)}` : "Krähe";
  if (!R.zuSteil(jetzt).length && !nurMit(lage, [k], jetzt).treffer) return `So hält der Ballon Abstand zur ${welche}.`;
  if (!dann) return `Das hilft dir an der ${welche} vorbei.`;
  return `Mit ${dann === 1 ? "noch einem Punkt" : "weiteren Punkten"} kommst du dann an der ${welche} vorbei.`;
}
