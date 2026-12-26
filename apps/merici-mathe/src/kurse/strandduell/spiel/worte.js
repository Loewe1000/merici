// Alle Texte und Terme, die aus dem Stand des Spiels entstehen. Kein DOM, keine Szene.
import { MINUS, formel, mit, op, v, zahl } from "../../spielwerk/satz.js";
import { HECHT, bester, flachstes, freie, klammern, scheitel, schlage, zahlen } from "./regeln.js";

const mal = op("·"),
  farbe = (art, html) => `<span class="f-${art}">${html}</span>`,
  klammer = (x) => (x < 0 ? `(${zahl(x)})` : zahl(x)),
  /** x + 4 für die Nullstelle −4 */
  minus = (x, k = 1) => `${v("x")}${x ? op(x > 0 ? MINUS : "+") + zahl(Math.abs(k * x)) : ""}`,
  plus = (x, rest) => (x ? op(x < 0 ? MINUS : "+") + (Math.abs(x) === 1 && rest ? "" : zahl(Math.abs(x))) + rest : "");
export const stelle = (x, art) => formel(art ? farbe(art, `${v("x")}${op("=")}${zahl(x)}`) : `${v("x")}${op("=")}${zahl(x)}`);
export const faktor = (x, art) => farbe(art, `(${minus(x)})`);

/** 2x + 8, x − 3 oder umgedreht 3 − x */
const inhalt = ({ k, x, um }) => (um ? `${zahl(x)}${op(MINUS)}${v("x")}` : `${k > 1 ? zahl(k) : ""}${minus(x, k)}`),
  zur = (ball, art, x) => klammern(ball, art).klammern.find((q) => q.x === x);
/** Term des Balls einer Krabbe in der Form des Levels. art: Schreibweise der Klammern, siehe regeln.js */
export function term(ball, form, art) {
  const { a, b, c, d, e } = zahlen(ball),
    y = `${v("y")}${op("=")}`;
  if (form === "faktor") {
    const t = klammern(ball, art);
    return `${y}${zahl(t.vor)}${t.klammern.map((q) => `${mal}(${inhalt(q)})`).join("")}`;
  }
  if (form === "scheitel") return `${y}${zahl(a)}${mal}${d ? `(${minus(d)})` : v("x")}<sup>2</sup>${plus(e, "")}`;
  return `${y}${zahl(a)}${v("x")}<sup>2</sup>${plus(b, v("x"))}${plus(c, "")}`;
}
/** a · 4 · (−8), mit a als Zahl oder Buchstabe */
export const netzTerm = (von, nach,
  a) => formel(`${a === undefined ? farbe("a", v("a")) : zahl(a)}${mal}${farbe("von", klammer(-von))}${mal}${farbe("nach", klammer(-nach))}`);

/** Wie heißt die Krabbe? */
export const name = (krabben, i, gross = true) => {
  const n = krabben.length < 2 ? "Krabbe" : krabben[i].v < 1 ? "große Krabbe" : "kleine Krabbe";
  return (gross ? "Die " : "die ") + n;
};

/** Was beim Schlag passiert ist, mit Zahlen */
export function urteil(e, krabben) {
  const { ball, art, zeit, wer, y0 } = e,
    w = e.weiten[wer],
    k = name(krabben, wer, false),
    lauf = `In ${mit(zeit, "s")} läuft ${k} ${mit(w.lauf, "m")} weit und hechtet ${mit(HECHT, "m")}.`;
  if (art === "netz") return `Im Netz. Dort war der Ball nur ${mit(y0, "m")} hoch:<br>${netzTerm(ball.von, ball.nach, ball.a)}${formel(op("=") + zahl(y0))}`;
  if (art === "frei") return `Punkt für dich. ${lauf} Der Ball war ${mit(w.weg, "m")} weg.`;
  if (art === "hecht") return `Gerade noch erreicht. ${lauf} Der Ball war ${mit(w.weg, "m")} weg.`;
  if (!w.weg) return `Der Ball kam genau dorthin, wo ${k} steht.`;
  return `Zu viel Zeit für ${k}. In ${mit(zeit, "s")} läuft sie ${mit(w.lauf, "m")}, der Ball war nur ${mit(w.weg, "m")} weg.`;
}
/** Warum der Ball der Krabben dort landet */
export function landung(ball, form, art) {
  const s = scheitel(ball),
    ziel = stelle(ball.nach, "von");
  if (form === "faktor") {
    const k = zur(ball, art, ball.nach),
      probe = `${k.k > 1 ? `${zahl(k.k)}${mal}${klammer(k.x)}` : zahl(k.x)}${op("+")}${zahl(-k.k * k.x)}${op("=")}0`;
    return `Der Ball landet bei ${ziel}. Dort ist die Klammer ${formel(`(${inhalt(k)})`)} gleich 0:<br>${formel(probe)}`;
  }
  const d = Math.abs(s.x - ball.von);
  return `Der Ball landet bei ${ziel}. Die Symmetrieachse ist ${stelle(s.x)}, von dort sind es nach beiden Seiten ${mit(d, "m")}.`;
}

const ZAHLWORT = ["kein", "Ein", "Zwei", "Drei", "Vier", "Fünf"];
/** Woran der Satz verloren ging. fehler: { netz, da, daneben } */
export function bilanz(fehler) {
  const satz = (n, eins, viele) => (n ? `${ZAHLWORT[n]} ${n === 1 ? eins : viele}.` : "");
  return [
    satz(fehler.netz, "Ball blieb im Netz hängen", "Bälle blieben im Netz hängen"),
    satz(fehler.da, "Ball kam zurück", "Bälle kamen zurück"),
    satz(fehler.daneben, "Mal stand die Robbe an der falschen Stelle", "Mal stand die Robbe an der falschen Stelle"),
  ].filter(Boolean).join(" ");
}
/** „die Krabbe“ oder „keine Krabbe“, je nachdem, wie viele es sind */
const niemand = (krabben) => (krabben.length < 2 ? "kommt die Krabbe nicht hin" : "kommt keine Krabbe hin");
/** Rückblick auf den letzten, verlorenen Schlag: { text, e } mit dem besseren Schlag */
export function rueckblick(lage, e, klug) {
  const { von, nach, a } = e.ball,
    flach = flachstes(von, nach, lage.netz),
    dort = flach === null ? null : schlage(lage, flach, nach),
    frei = freie(lage);
  if (dort && flach !== a && (dort.art === "frei" || (dort.art === "hecht" && !frei.length))) {
    const zeit = e.art === "netz" ? "" : ` Dann fliegt er ${mit(dort.zeit, "s")} statt ${mit(e.zeit, "s")}.`,
      sprung = dort.art === "hecht" ? ` ${name(lage.krabben, dort.wer)} kommt dann nur mit einem Hechtsprung hin.` : "";
    return { e: dort, text: `An dieser Stelle war ${formel(`${farbe("a", v("a"))}${op("=")}${zahl(flach)}`)} besser.${sprung || zeit}` };
  }
  const b = bester(lage, 2, klug),
    s = schlage(lage, b.a, b.nach);
  return { e: s,
    text: `Besser war hier ${stelle(b.nach, "nach")}. In ${mit(s.zeit, "s")} ${s.art === "frei"
      ? niemand(lage.krabben) : `kommt ${name(lage.krabben, s.wer, false)} nur mit einem Hechtsprung hin`}.` };
}

// ---------- Neuerungen ----------
export const KARTEN = {
  hecht: "Oft gibt es jetzt keinen freien Platz. Erreicht die Krabbe den Ball nur mit einem Hechtsprung, kommt er zu dir zurück. Sie steht dann dort, wo er gelandet ist.",
  zwei: `Bei einem flachen Ball kommt die kleine Krabbe mit Hechtsprung knapp ${mit(4, "m")} weit. Die große ist langsam und schafft nur knapp ${mit(2, "m")}.`,
  netz: "Vor jedem Ball wird das Netz neu gespannt. Die Höhe steht auf dem roten Schild.",
  term: "Ab jetzt siehst du den Ball der Krabben nicht vorher, du kennst nur seinen Term. Stell die Robbe dorthin, wo er landet, und nimm ihn an.",
  scheitel: "Jetzt steht der Term in der Scheitelpunktform. Die Krabbe schlägt dort ab, wo sie steht.",
  allgemein: `Jetzt steht der Term in der Form ${formel(`${v("y")}${op("=")}${v("ax")}<sup>2</sup>${op("+")}${v("bx")}${op("+")}${v("c")}`)}. Wo eine Krabbe steht, ist eine Nullstelle.`,
};

// ---------- Tipps zur Lage ----------
/** Zweiter Tipp: { text, zeigt } zeigt: der Schlag, dessen Flugzeit die farbigen Reichweiten angeben */
export function tippLage({ phase, lage, ball, nach, klug }) {
  if (phase === "annehmen")
    return { text: `Die Krabbe schlägt bei ${stelle(ball.von)} ab. Das ist die eine Nullstelle. Gesucht ist die andere, links vom Netz.` };
  const frei = freie(lage),
    ort = nach === null ? "" : stelle(nach, "nach"),
    a = nach === null ? null : flachstes(lage.von, nach, lage.netz);
  if (nach !== null && a === null)
    return { text: `Bei ${ort} kommt der Ball nicht über das Netz, auch nicht mit ${formel(`${farbe("a", v("a"))}${op("=")}${zahl(-0.99)}`)}. Such einen anderen Platz.` };
  if (nach !== null) {
    const s = schlage(lage, a, nach),
      hoch = `Der Ball ist am Netz ${netzTerm(lage.von, nach)} hoch. Wähle ${formel(farbe("a", v("a")))} so, dass es knapp reicht.`,
      wer = name(lage.krabben, s.wer, false);
    if (s.art === "frei") return { zeigt: s, text: `${ort} ist ein guter Platz. ${hoch}` };
    if (s.art === "da") return { zeigt: s, text: `Bei ${ort} steht ${wer} rechtzeitig, auch wenn der Ball flach fliegt. Such einen anderen Platz.` };
    if (frei.length) return { zeigt: s, text: `Bei ${ort} kommt ${wer} noch mit einem Hechtsprung hin. Es gibt einen Platz, den ${lage.krabben.length < 2 ? "sie nicht" : "keine von beiden"} erreicht.` };
    return { zeigt: s, text: `Kein Platz ist frei. Bei ${ort} muss ${wer} hechten. ${hoch}` };
  }
  const b = bester(lage, 2, klug),
    s = schlage(lage, b.a, b.nach),
    eine = lage.krabben.length < 2,
    weit = `Farbig siehst du, wie weit die ${eine ? "Krabbe in dieser Zeit kommt" : "Krabben in dieser Zeit kommen"}`;
  if (s.art === "frei") return { zeigt: s, text: `Auf den besten Platz fliegt ein flacher Ball ${mit(s.zeit, "s")}. ${weit}.` };
  return { zeigt: s, text: `Kein Platz ist frei. Ein flacher Ball fliegt hier ${mit(s.zeit, "s")}. ${weit}, schraffiert ist der Hechtsprung.` };
}
export function tippZug({ phase, lage, ball, form, art, klug }) {
  if (phase === "annehmen") {
    if (form === "faktor") return `Die Klammer ${formel(`(${inhalt(zur(ball, art, ball.von))})`)} gehört zum Abschlag. Löse für die andere Klammer:<br>${
      formel(`${inhalt(zur(ball, art, ball.nach))}${op("=")}0`)}`;
    const s = scheitel(ball);
    return `Die Symmetrieachse ist ${stelle(s.x)}. Die Landestelle ist genauso weit davon entfernt wie der Abschlag bei ${stelle(ball.von)}.`;
  }
  const b = bester(lage, 2, klug);
  return `Spiel nach ${stelle(b.nach, "nach")}.${b.art === "hecht" ? " Dort muss die Krabbe hechten, danach ist die andere Seite frei." : ""} ${netzTerm(lage.von, b.nach)} muss mindestens ${zahl(lage.netz)} sein.`;
}
