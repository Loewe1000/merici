// Tippstufen 2 und 3 zu den Weiten, die gerade eingestellt sind, ohne Bild und Bedienung. Stufe 1 ist das Feld tipp im Level.
// Es geht immer nur um einen Floh. Genannt werden seine Fliegen, der Nenner oder eine Sprungzahl, nie die gesuchte Weite.
import { folge, GANZ, kopf, loesungen, START, versuche, weite, WEITEN, werte } from "./regeln.js";

const NAME = ["Rot", "Blau"],
  ALS = { 1: "Ganze", 2: "Halbe", 3: "Drittel", 4: "Viertel", 5: "Fünftel", 6: "Sechstel", 8: "Achtel", 10: "Zehntel", 12: "Zwölftel" },
  WIEVIELTER = ["", "ersten", "zweiten", "dritten", "vierten", "fünften", "sechsten", "siebten", "achten", "neunten", "zehnten"],
  ZAHL = ["", "", "beide", "alle drei", "alle vier", "alle fünf"],
  WORT = ["", "eine", "zwei", "drei", "vier", "fünf"],
  und = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " und " + l.at(-1)),
  gleich = (a, b) => weite(a) === weite(b),
  verstellt = (q) => !gleich(q, START),
  /** Lässt sich die Weite w mit dem eingestellten Nenner schreiben? */
  nennerPasst = (q, w) => (w.z * q.n) % w.n === 0;

/** Fliegen (Nummern), auf denen Floh i mit der Weite w landet */
const landet = (lage, i, w) => {
  const da = folge(lage.ende, w, kopf(lage)[i]).map((s) => s.wert);
  return werte(lage).fliegen.flatMap((x, nr) => (da.includes(x) ? [nr] : []));
};
/** Fliegen, die im Plan nur Floh i fängt */
function gruppe(lage, plan, i) {
  const seine = landet(lage, i, plan[i]),
    andere = plan.flatMap((w, j) => (j === i ? [] : landet(lage, j, w))),
    nur = seine.filter((x) => !andere.includes(x));
  return nur.length > 1 ? nur : seine;
}
/** Netz (Nummer), in das eine naheliegende Weite führt, die auch alle diese Fliegen trifft. -1: keins */
function falle(lage, i, fliegen) {
  const { spinnen } = werte(lage);
  for (const w of [...WEITEN].reverse()) {
    if (weite(w) < GANZ / 6 || !fliegen.every((x) => landet(lage, i, w).includes(x))) continue;
    const s = folge(lage.ende, w, kopf(lage)[i]).map((l) => spinnen.indexOf(l.wert)).find((x) => x >= 0);
    if (s !== undefined) return s;
  }
  return -1;
}
/** Die Lösung (Weite je Floh), die am besten zu dem passt, was schon eingestellt ist. Starten beide links, darf jeder die Rolle des anderen haben */
export function planZu(lage, weiten) {
  const k = kopf(lage),
    alle = loesungen(lage).flatMap(({ weiten: w }) => (k.length === 2 && k[0] === k[1] ? [w, [w[1], w[0]]] : [w])),
    note = (plan) =>
      weiten.reduce((n, q, i) => {
        if (!verstellt(q)) return n;
        const seine = gruppe(lage, plan, i);
        return n + (gleich(q, plan[i]) ? 100 : nennerPasst(q, plan[i]) ? 10 : 0) + landet(lage, i, q).filter((x) => seine.includes(x)).length;
      }, falle(lage, 0, gruppe(lage, plan, 0)) >= 0 ? 0.5 : 0);
  return alle.reduce((a, b) => (note(b) > note(a) ? b : a));
}

/**
 * Was hilft zu diesen Weiten? { art, floh, w (gesuchte Weite), fliegen (Nummern), falle (Nummer des Netzes),
 * fertig (Nummer des Flohs, der schon passt) }
 * art: "los" (alles passt), "netz" oder "viele" (trifft seine Fliegen, landet aber im Netz oder braucht zu viele Sprünge),
 * "sprung" (Nenner passt: bei = Fliege, nr = Nummer des Sprungs), "nenner"
 * schon: Diese seiner Fliegen erreicht er mit der eingestellten Weite wirklich, also vor jedem Netz und bevor er müde ist. fehlt: die anderen.
 */
export function rat(lage, weiten) {
  const plan = planZu(lage, weiten),
    offen = plan.flatMap((w, i) => (gleich(w, weiten[i]) ? [] : [i]));
  if (!offen.length) return { art: "los" };
  // Zuerst der Floh, an dem das Kind gerade stellt, sonst der von rechts, denn der ist schwerer
  const floh = offen.find((i) => verstellt(weiten[i])) ?? offen.find((i) => kopf(lage)[i] === "rechts") ?? offen[0],
    q = weiten[floh],
    w = plan[floh],
    fliegen = gruppe(lage, plan, floh),
    da = versuche(lage, weiten).floehe[floh].sprung,
    schon = fliegen.filter((x) => da.some((s) => s.wert === werte(lage).fliegen[x])),
    fehlt = fliegen.filter((x) => !schon.includes(x)),
    fertig = offen.length < plan.length ? 1 - floh : -1,
    r = { floh, w, fliegen, schon, fehlt, falle: falle(lage, floh, fliegen), fertig };
  // Mit dem Zähler 1 trifft er immer alles, dann hat das Kind meist erst den Nenner eingestellt
  if (q.z > 1 && fliegen.every((x) => landet(lage, floh, q).includes(x))) {
    const wege = folge(lage.ende, q, kopf(lage)[floh]),
      netz = wege.map((s) => werte(lage).spinnen.indexOf(s.wert)).find((x) => x >= 0);
    return netz === undefined ? { ...r, art: "viele", spruenge: wege.length } : { ...r, art: "netz", netz };
  }
  // Der erste Sprung wäre schon die gesuchte Weite, darum eine Fliege weiter hinten. Am liebsten eine, die noch fehlt
  const wege = folge(lage.ende, w, kopf(lage)[floh]).map((s) => s.wert),
    [bei, nr] = fliegen.map((x) => [x, wege.indexOf(werte(lage).fliegen[x]) + 1]).filter((x) => x[1] > 1)
      .sort((a, b) => schon.includes(a[0]) - schon.includes(b[0]) || a[1] - b[1])[0];
  return { ...r, art: nennerPasst(q, w) ? "sprung" : "nenner", bei, nr };
}

/**
 * Tipp der Stufe 2 oder 3: { text (HTML), art, floh, fliegen (gemeinte Nummern), ziel: "los", "nenner", "weite" oder null }.
 * zahl: setzt eine Zahl von einem Schild („1 1/4“, „150%“), zahl(…, true) eine eingestellte Weite
 */
export function tipp(lage, weiten, stufe, zahl = (x) => x) {
  const t = rat(lage, weiten),
    zwei = weiten.length > 1,
    f = (nr) => zahl(lage.fliegen[nr]);
  if (t.art === "los")
    return { art: "los", floh: -1, fliegen: [], ziel: "los", text: zwei ? "Beide Weiten passen. Drück auf Los." : "Die Weite passt. Drück auf Los." };
  const q = weiten[t.floh],
    wer = zwei ? NAME[t.floh] : "Der Floh",
    er = zwei ? NAME[t.floh] : "der Floh",
    alle = und(t.fliegen.map(f)),
    aus = (text, ziel, fliegen = t.fliegen) => ({ art: t.art, floh: t.floh, fliegen, ziel, text }),
    eigen = zahl(`${q.z}/${q.n}`, true),
    anders = weite(t.w) > weite(q) ? "größere" : "kleinere";
  if (t.art === "netz" || t.art === "viele") {
    const n = t.fliegen.length,
      erreicht = t.schon.length === n, // sonst klebt er vorher fest oder wird vorher müde
      zu = zwei ? `seinen ${WORT[n]}` : n > 2 ? `allen ${WORT[n]}` : "beiden";
    if (t.art === "netz") {
      const wo = `Netz bei ${zahl(lage.spinnen[t.netz])}`,
        netz = "das " + wo;
      return aus(stufe === 2 ? (erreicht ? `Mit ${eigen} landet ${er} nach ${zu} Fliegen im ${wo}. `
          : `Ohne ${netz} käme ${er} mit ${eigen} zu ${zu} Fliegen. `) +
          `Such eine andere Weite, die auch ${ZAHL[n]} trifft.`
        : `Nimm bei ${wer} eine ${anders} Weite. Sie trifft dieselben Fliegen und springt über ${netz}.`, "weite");
    }
    if (stufe === 2)
      return aus((erreicht ? `Mit ${eigen} trifft ${er} ${zwei ? `seine ${WORT[n]}` : ZAHL[n]} Fliegen. `
        : `Mit ${eigen} käme ${er} zu ${zu} Fliegen, wenn er vorher nicht müde würde. `) +
        "Zähl alle seine Sprünge bis zum Ende der Leine.", "weite");
    return aus(`Mit ${eigen} braucht ${er} ${t.spruenge} Sprünge${zwei ? `, da bleiben für ${NAME[1 - t.floh]} zu wenige` : ""}. ` +
      `Eine ${anders} Weite trifft dieselben Fliegen.`, "weite");
  }
  if (stufe === 3) {
    const von = kopf(lage)[t.floh] === "rechts" ? `von ${lage.ende} aus ` : "",
      mit = `${von}mit dem ${WIEVIELTER[t.nr]} Sprung `,
      // Lässt sich die fehlende Fliege nicht mit einer Sprungzahl nennen, steht sie dabei
      auch = t.schon.includes(t.bei) && t.fehlt.length ? (verstellt(q) ? "auch " : "") + und(t.fehlt.map(f)) : "",
      gemeint = auch ? [...t.fehlt, t.bei] : [t.bei];
    if (t.art === "nenner" && zwei)
      return aus(`Stell bei ${wer} den Nenner ${t.w.n} ein. ` + (auch ? `Er soll ${auch} fangen und ${mit}bei ${f(t.bei)} landen.`
        : `Die Fliege bei ${f(t.bei)} soll er ${mit}fangen.`), "nenner", gemeint);
    return aus((auch ? `${wer} soll ${auch} fangen und ${mit}bei ${f(t.bei)} landen.`
      : `${wer} soll die Fliege bei ${f(t.bei)} ${mit}fangen.`) +
      " Wie weit ist dann ein Sprung?", "weite", gemeint);
  }
  if (!zwei) {
    const zaehler = t.fliegen.map((x) => (werte(lage).fliegen[x] * t.w.n) / GANZ);
    return aus(`Als ${ALS[t.w.n]} geschrieben haben die Zahlen die Zähler ${und(zaehler)}. ` +
      `Mit welchen gleichen Schritten triffst du ${ZAHL[zaehler.length]}?`, null);
  }
  const alleine = ZAHL[t.fliegen.length],
    netz = t.falle >= 0 ? `das Netz bei ${zahl(lage.spinnen[t.falle])}` : "",
    frage = netz ? `Achte auf ${netz}.` : `Welche Weite trifft ${alleine}?`;
  if (t.fertig >= 0) {
    const passt = `${NAME[t.fertig]} passt mit ${zahl(`${weiten[t.fertig].z}/${weiten[t.fertig].n}`, true)}. `;
    // Was er schon trifft, fehlt nicht mehr
    if (t.schon.length && t.fehlt.length)
      return aus(`${passt}${wer} trifft mit ${eigen} schon ${t.schon.length > 1 ? "die Fliegen" : "die Fliege"} bei ${und(t.schon.map(f))}, ` +
        `aber nicht die bei ${und(t.fehlt.map(f))}. ${frage}`, null);
    return aus(`${passt}${wer} soll die Fliegen bei ${alle} fangen. ${frage}`, null);
  }
  // Nennt Stufe 1 diese Fliegen schon, gleich weiter zu den Strecken bis dorthin
  const rechts = kopf(lage)[t.floh] === "rechts",
    weg = (x) => (rechts ? lage.ende * GANZ - werte(lage).fliegen[x] : werte(lage).fliegen[x]),
    strecke = (x) => zahl(`${(weg(x) * t.w.n) / GANZ}/${t.w.n}`, true);
  if (t.fliegen.every((x) => lage.tipp?.includes(lage.fliegen[x]) && f(x) !== strecke(x)))
    return aus(`${rechts ? `Von ${lage.ende} aus` : `Für ${wer}`} sind es ${
      und([...t.fliegen].sort((a, b) => weg(a) - weg(b)).map((x) => `bis ${f(x)} genau ${strecke(x)}`))}. ` +
      (netz ? `Welche Weite passt in ${alleine} und meidet ${netz}?` : `Welche Weite passt in ${alleine}?`), null);
  return aus(`${wer} kann die Fliegen bei ${alle} fangen. ${frage}`, null);
}
