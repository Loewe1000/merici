// Tipps in Stufen und die Worte zu einem Regen. Stufe 1 steht in level.js, Stufe 2 und 3 rechnet der Löser für den jetzigen Stand. Ohne DOM.
import { bruch, formel, op, zahl } from "../../spielwerk/satz.js";
import { anteile, ast, aussicht, bedarf, brettVon, fehlt, fertig, maxKugeln, NETZE, plane, wege, wert } from "./regeln.js";
import { NAMEN } from "./namen.js";

const DER = (g) => "Der " + NAMEN[g.art];
export const br = (b, seite) => `<span class="${seite === undefined ? "" : seite ? "re" : "li"}">${bruch(...b)}</span>`;
/** Welcher Vogel braucht bei dieser Aufstellung die meisten Kugeln? */
export function engster(gaeste, da, p) {
  const v = gaeste.filter((g) => g.braucht);
  return v.reduce(
    (a, g) => ((g.braucht - da[g.fach]) / Math.max(1e-9, p[g.fach]) > (a.braucht - da[a.fach]) / Math.max(1e-9, p[a.fach]) ? g : a),
    v[0],
  );
}
/** „1/2 · 3/4 + 1/2 · 1/4“, fehlende Weichen als leeres Kästchen */
export function term(lage, brett, stellung, fach) {
  return wege(lage.netz, fach)
    .map((w) =>
      w
        .map(([k, s]) => {
          const b = ast(brett, stellung, k, s);
          return b ? br(b, s) : '<span class="luecke"></span>';
        })
        .join(op("·")),
    )
    .join(op("+"));
}
export const rund = (x) => Math.round(x * 10) / 10;
/** Erwartete Zahl: ganz, wo es geht, sonst gerundet auf Ganze mit Ungefährzeichen */
export const ungefaehr = (x) => {
  const g = Math.round(x);
  return { text: zahl(g), genau: Math.abs(g - x) < 0.02 };
};
export const erwartung = (anteil, n) => {
  const e = ungefaehr(wert(anteil) * n);
  return `${br(anteil)}${op("·")}${n}${op(e.genau ? "=" : "≈")}${e.text}`;
};

const REIHE = ["oben", "in der zweiten Reihe", "in der dritten Reihe"];
export function platzName(netz, k) {
  const N = NETZE[netz],
    q = N.knoten[k];
  if (!q.reihe) return "ganz oben";
  if (q.reihe === N.reihen - 1 && N.knoten.filter((x) => x.reihe === q.reihe).length === 1) return "ganz unten";
  return `${REIHE[q.reihe]} ${q.x < 0 ? "links" : "rechts"}`;
}
/** Bretter ab dem jetzigen in Worten, für „braucht man im Mittel mindestens …“ */
export const restBretter = (lage, ab) => {
  const n = lage.bretter.length - ab;
  return n < 2 ? "das letzte Brett" : n === lage.bretter.length ? "alle Bretter" : "die letzten beiden Bretter";
};
/**
 * Tipp der Stufe 2 oder 3: { text, platz?, fach?, art, verrat? } (platz oder fach bekommt den Ring).
 * stellung: was gerade im Brett liegt. verraten: { k, links } der einen Weiche, die Stufe 3 auf diesem Brett schon genannt hat, oder null.
 * Mehr als eine nennt sie nicht, und den Anteil am Ziel rechnet sie nicht aus.
 */
export function tipp(lage, p, stellung, stufe, verraten = null) {
  const brett = brettVon(lage, p),
    max = maxKugeln(lage, p);
  if (!lage.kugeln) {
    const a = aussicht(lage, p);
    if (a.chance < 0.15)
      return {
        art: "vorbei",
        text: `Im Behälter sind noch ${p.vorrat} Kugeln. Für ${restBretter(lage, p.nr)} braucht man im Mittel mindestens ${Math.ceil(a.mittel)}. ` +
          `Beginne hinter dem Fragezeichen mit „Von vorn“.`,
      };
  }
  const plan = plane(lage, brett, p.da, max),
    ganz = fertig(brett, stellung),
    pj = ganz ? anteile(lage, brett, stellung).map(wert) : null,
    jetzt = ganz ? bedarf(brett.gaeste, p.da, pj) : Infinity,
    wach = ganz && brett.gaeste.find((g) => g.hoechstens !== undefined && p.da[g.fach] + pj[g.fach] * jetzt * 1.1 > g.hoechstens * 0.8),
    gut = ganz && !wach && (lage.kugeln ? jetzt <= max * 0.86 : jetzt <= plan.mittel * 1.13 + 1),
    weg = (g) => formel(term(lage, brett, stellung, g.fach));
  if (gut) {
    const g = engster(brett.gaeste, p.da, pj);
    if (lage.kugeln) return { art: "gut", fach: g.fach, text: "Deine Aufstellung ist gut. Öffne den Schieber." };
    if (stufe === 2)
      return {
        art: "menge",
        fach: g.fach,
        text: `Deine Aufstellung ist gut. Rechne jetzt für den Vogel weiter, für den die meisten Kugeln rollen müssen. Das ist der ${NAMEN[g.art]}.`,
      };
    return {
      art: "menge",
      fach: g.fach,
      text: `${DER(g)} ${p.regen.length ? `braucht noch ${fehlt(p, g)}` : `braucht ${fehlt(p, g)}`} Kugeln. Sein Anteil ist ${weg(g)}. ` +
        `Teile ${fehlt(p, g)} durch diesen Anteil und gib etwa ein Fünftel dazu.`,
    };
  }
  const soll = plan.stellung,
    gleich = (k, links) => ast(brett, stellung, k, 0)?.join() === links.join();
  let k = -1;
  if (stufe === 3 && !verraten) {
    // eine Weiche der besten Aufstellung: zuerst eine, die noch nicht stimmt, möglichst oben
    const wichtig = new Set(brett.gaeste.flatMap((g) => wege(lage.netz, g.fach).flatMap((w) => w.map(([i]) => i))));
    k = soll.findIndex((s, i) => s && wichtig.has(i) && !gleich(i, ast(brett, soll, i, 0)));
  } else if (stufe === 3 && soll[verraten.k] && ast(brett, soll, verraten.k, 0).join() === verraten.links.join() && !gleich(verraten.k, verraten.links))
    k = verraten.k; // derselbe Tipp noch einmal, er ist noch nicht befolgt
  if (k >= 0) {
    const l = ast(brett, soll, k, 0),
      re = ast(brett, soll, k, 1);
    return {
      art: "platz",
      platz: k,
      verrat: { k, links: l },
      text: `Leg ${platzName(lage.netz, k)} die Weiche so hin, dass ${formel(br(l, 0))} der Kugeln nach links und ${formel(br(re, 1))} nach rechts rollen. ` +
        `Die anderen findest du selbst.`,
    };
  }
  if (wach) return { art: "kauz", fach: wach.fach, text: "So treffen den Kauz zu viele Kugeln. Mach die Brüche auf dem Weg zu ihm kleiner." };
  const g = engster(brett.gaeste, p.da, pj ?? plan.p),
    schon = stufe === 3 ? "Eine Weiche hat dir dieser Tipp schon verraten. " : "";
  return {
    art: "engpass",
    fach: g.fach,
    text: schon +
      (pj
        ? stufe === 3
          ? `Der Anteil für den ${NAMEN[g.art]} ist jetzt ${weg(g)}. Such eine Aufstellung, bei der er größer wird.`
          : `${DER(g)} bekommt bei dieser Aufstellung den kleinsten Teil von dem, was er braucht. Gib ihm einen größeren Anteil.`
        : `Fang beim ${NAMEN[g.art]} an. Für ihn müssen auf diesem Brett am meisten Kugeln rollen.`),
  };
}

/** Warum ist der Vogel hungrig? vorher: Kugeln je Fach vor dem Regen */
export function hungerText(g, da, e, vorher) {
  const soll = vorher[g.fach] + e.erwartet[g.fach],
    s = ungefaehr(soll).text,
    a = `${DER(g)} hat ${da[g.fach]} von ${g.braucht} Kugeln. `;
  if (soll < g.braucht - 0.5) return a + `Zu erwarten waren nur ${s}.`;
  if (soll < g.braucht * 1.13) return a + `Zu erwarten waren ${s}, für den Zufall fehlte Reserve.`;
  return a + `Zu erwarten waren ${s}, das war Pech.`;
}
export const kauzText = (g, da, e, vorher) => {
  const soll = vorher[g.fach] + e.erwartet[g.fach];
  return (
    `${da[g.fach]} Kugeln haben den Kauz getroffen, höchstens ${g.hoechstens} verträgt er. Zu erwarten waren ${ungefaehr(soll).text}` +
    (soll > g.hoechstens ? "." : soll > g.hoechstens * 0.7 ? ", das war zu knapp." : ", das war Pech.")
  );
};
