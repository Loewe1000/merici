// Tipps in Stufen fürs Schäferjahr. Stufe 1 steht in level.js, Stufe 2 und 3 rechnet der Löser aus dem jetzigen Stand.
// Ohne DOM: tipp(…) gibt den Text (HTML) und was auf der Wiese oder im Bedienfeld gemeint ist.
import { formel, mit, op } from "../../spielwerk/satz.js";
import {
  bedarf, besteFlaeche, bestes, erreichbar, grasflaeche, kosten, planPaar, rechtecke, schnitt, seiten, sommer, zaunlaenge, zaunstuecke,
} from "./regeln.js";

const VIELE = { schaf: "Schafe", ziege: "Ziegen" }, WEM = { schaf: "Schafen", ziege: "Ziegen" }, m2 = (n) => mit(n, "m²");
const abstand = (p, q) => ["x", "y", "b", "h"].reduce((s, k) => s + Math.abs(p[k] - q[k]), 0);

/** Kauf und Zaun, die zu diesen Weiden passen: der Zaun genau, dazu so viele Tiere wie satt werden und bezahlbar sind (alle Mischungen) */
function passendeZuege(lage, stand, weiden) {
  const zaun = Math.max(0, zaunlaenge(lage, weiden) - stand.zaun), geld = stand.geld - zaun * lage.zaunpreis;
  if (geld < 0) return [];
  const frei = weiden.map((w, i) => Math.max(0, Math.floor(grasflaeche(lage, w) / bedarf(lage, i, stand.nr)) - stand.tiere[i]));
  const [a, b] = lage.arten, aus = [];
  if (!b) aus.push([Math.min(frei[0], Math.floor(geld / a.preis))]);
  else for (let z = 0; z <= frei[1] && z * b.preis <= geld; z++) {
    const s = Math.min(frei[0], Math.floor((geld - z * b.preis) / a.preis));
    if (z === frei[1] || geld - z * b.preis - s * a.preis < b.preis || s < frei[0]) aus.push([s, z]);
  }
  return aus.filter((k) => k.some((n, i) => n + stand.tiere[i])).map((kauf) => ({ weiden, kauf, zaun }));
}
/** So viele Meter Zaun teilen sich zwei Weiden */
const gemeinsam = (lage, weiden) => weiden.reduce((s, w) => s + zaunlaenge(lage, [w]), 0) - zaunlaenge(lage, weiden);
/**
 * Lässt sich mit diesen Weiden gut weiterspielen? Das Ziel muss mit Luft erreichbar bleiben (zwei Drittel von dem, was jetzt über das Ziel
 * hinaus möglich ist), und mit demselben Zaun darf nicht ein ganzer Platz mehr herauskommen, den die Herde auch brauchen kann.
 */
export function weidenPassen(lage, stand, weiden) {
  const danach = passendeZuege(lage, stand, weiden).map((z) => sommer(lage, stand, z).stand);
  if (lage.arten.length > 1) {
    if (!gemeinsam(lage, weiden) && gemeinsam(lage, rat(lage, stand, weiden))) return false; // zwischen getrennten Weiden stehen zwei Zäune
    const mehr = lage.ziel.map((z) => z + 1), ziel = planPaar(lage, stand, mehr) ? mehr : lage.ziel;
    return danach.some((st) => (st.nr > lage.sommer ? ziel.every((z, i) => st.tiere[i] >= z) : planPaar(lage, st, ziel)));
  }
  const { tiere: best, plan } = bestes(lage, stand), zaun = zaunlaenge(lage, weiden), je = bedarf(lage, 0, stand.nr);
  const gras = grasflaeche(lage, weiden[0]), reicht = Math.floor(gras / je) >= Math.floor(grasflaeche(lage, plan[0].weiden[0]) / je);
  if (!reicht && zaun > stand.zaun && besteFlaeche(lage, zaun) >= gras + je) return false;
  const soll = lage.ziel[0] + Math.floor(((best - lage.ziel[0]) * 2) / 3);
  return danach.some((st) => (st.nr > lage.sommer ? st.tiere[0] : bestes(lage, st).tiere) >= soll);
}
/** Gute Weiden für diesen Sommer. Von mehreren gleich guten die, die am nächsten an der jetzigen liegt */
export function rat(lage, stand, weiden) {
  if (lage.arten.length > 1) return planPaar(lage, stand, lage.ziel.map((z) => z + 1))?.[0].weiden ?? planPaar(lage, stand)[0].weiden;
  const [z] = bestes(lage, stand).plan, [w] = z.weiden, je = bedarf(lage, 0, stand.nr), platz = Math.floor(grasflaeche(lage, w) / je),
    zaun = zaunlaenge(lage, [w]);
  let best = w;
  for (const q of rechtecke(lage)) {
    if (abstand(q, weiden[0]) >= abstand(best, weiden[0]) || Math.floor(grasflaeche(lage, q) / je) !== platz) continue;
    if (zaunlaenge(lage, [q]) <= zaun) best = q;
  }
  return [best];
}
/**
 * Was der Weide w Zaun spart: { fels, teich (m), quer, laengs (m gespart, waagerecht und senkrecht), ecke, kanten }.
 * kanten = die ganzen Felswände und Hindernisse, an denen sie liegt
 */
export function grenzen(lage, w) {
  const aus = { fels: 0, teich: 0, quer: 0, laengs: 0, kanten: [] }, da = new Set();
  const block = (x, y) => (lage.hindernis ?? []).find((q) => schnitt(q, { x, y, b: 1, h: 1 }));
  const merke = (art, richtung, was) => {
    aus[art]++;
    aus[richtung]++;
    if (da.has(was)) return;
    da.add(was);
    const { b, h } = lage;
    if (typeof was !== "string") return void aus.kanten.push({ block: was });
    const [von, bis] = lage.wand[was];
    aus.kanten.push({ von: { oben: [von, 0], unten: [von, h], links: [0, von], rechts: [b, von] }[was],
      bis: { oben: [bis, 0], unten: [bis, h], links: [0, bis], rechts: [b, bis] }[was] });
  };
  const pruefe = (x, y, seite, i, richtung) => {
    const q = block(x, y), wand = lage.wand?.[seite];
    if (q) merke(q.art, richtung, q);
    else if (wand && (x < 0 || y < 0 || x >= lage.b || y >= lage.h) && i >= wand[0] && i < wand[1]) merke("fels", richtung, seite);
  };
  for (let x = w.x; x < w.x + w.b; x++) (pruefe(x, w.y - 1, "oben", x, "quer"), pruefe(x, w.y + w.h, "unten", x, "quer"));
  for (let y = w.y; y < w.y + w.h; y++) (pruefe(w.x - 1, y, "links", y, "laengs"), pruefe(w.x + w.b, y, "rechts", y, "laengs"));
  aus.drin = (lage.hindernis ?? []).find((q) => schnitt(q, w))?.art;
  for (const q of lage.hindernis ?? []) if (schnitt(q, w) && !da.has(q)) (da.add(q), aus.kanten.push({ block: q }), (aus.um = q.art));
  aus.ecke = !!(aus.quer && aus.laengs && !aus.teich && !(lage.hindernis ?? []).some((q) => da.has(q)));
  return aus;
}
/** „an der Felswand“, „in der Felsecke“, „am Ufer“ … leer mitten auf der Wiese */
function ortswort(g) {
  if (g.um) return `um ${g.um === "teich" ? "den Teich" : "den Felsvorsprung"} herum`;
  if (g.ecke) return "in der Felsecke";
  if (g.fels && g.teich) return "an Fels und Teich";
  return g.fels ? "am Fels" : g.teich ? "am Ufer" : "";
}
const gross = (s) => s[0].toUpperCase() + s.slice(1);
const mass = (w) => `${mit(Math.max(w.b, w.h), "m")} mal ${mit(Math.min(w.b, w.h), "m")}`;
/** Zweiter Satz zur Weide: Welche Seite liegt an Fels oder Wasser? */
function lange(w, g) {
  if (g.drin) return ` Ein Teil davon ist ${g.drin === "teich" ? "Wasser" : "Fels"}, dort wächst kein Gras.`;
  if (w.b === w.h || !g.quer === !g.laengs || g.um) return "";
  return ` Die ${g.quer > 0 === w.b > w.h ? "lange" : "kurze"} Seite liegt am ${g.teich ? "Wasser" : "Fels"}.`;
}
const zielwort = (lage) => lage.ziel.map((n, i) => `${n} ${VIELE[lage.arten[i].art]}`).join(" und ");

/**
 * Tipp der Stufe 2 oder 3 zum Stand und zum halb fertigen Zug { weiden, kauf, zaun }:
 * { art: "vorbei" | "weide" | "zaun" | "herde" | "gut", text, weide (gestrichelt zeigen), kanten (Fels und Ufer zeigen), knopf (Zeile im Einkauf) }
 */
export function tipp(lage, stand, zug, stufe) {
  if (!erreichbar(lage, stand))
    return { art: "vorbei", text: `Von hier aus sind ${zielwort(lage)} nicht mehr zu schaffen. Wähle hinter dem Fragezeichen „Neu beginnen“.` };
  const teil = stufe === 3;
  if (!weidenPassen(lage, stand, zug.weiden)) return { art: "weide", ...(teil ? weideGenau : weideWo)(lage, stand, zug.weiden) };
  const k = kosten(lage, stand, zug), diese = lage.arten.length > 1 ? "Deine Weiden passen." : "Deine Weide passt.";
  if (lage.messen && k.zaun !== k.vorrat && (k.fehlt || k.neu)) {
    const l = seiten(zaunstuecke(lage, zug.weiden));
    const text = teil
      ? `${diese} ${l.length > 1 ? "Zähle diese Seiten zusammen" : "Zaun brauchst du nur an einer Seite"}${stand.zaun ? " und zieh den alten Zaun ab" : ""}:
        <br>${formel(l.map((n) => mit(n, "m")).join("<wbr>" + op("+")))}`
      : k.fehlt ? "Der bestellte Zaun reicht noch nicht. Zähle alle Seiten, an denen eine Schnur gespannt ist."
        : "Du hast mehr Zaun, als du brauchst. Zähle nur die Seiten, an denen eine Schnur gespannt ist.";
    return { art: "zaun", knopf: "zaun", text };
  }
  for (const [i, a] of lage.arten.entries()) {
    const gras = grasflaeche(lage, zug.weiden[i]), je = bedarf(lage, i, stand.nr), platz = Math.floor(gras / je), da = stand.tiere[i] + zug.kauf[i];
    if (da === platz || (da < platz && k.rest < a.preis)) continue;
    const wer = VIELE[a.art], viel = da > platz;
    const text = teil
      ? `Die Weide ${lage.arten.length > 1 ? `der ${wer} ` : ""}hat ${m2(gras)} Gras. So viele ${wer} werden satt:<br>${formel(`${m2(gras)}${op(":")}${m2(je)}`)}`
      : viel ? `Das Gras reicht nicht für alle ${wer}. Vergleiche die Fläche der Weide mit dem Bedarf der Herde.`
        : `Auf der Weide ${lage.arten.length > 1 ? `der ${wer} ` : ""}ist noch Gras übrig. Eine volle Weide bringt ${mit(lage.extra, "Taler")} extra.`;
    return { art: "herde", knopf: i, text };
  }
  // Bleibt Geld für mehr Zaun und Tiere liegen, ist Sparen der Plan
  const spare = stand.nr < lage.sommer && k.rest >= lage.zaunpreis + Math.min(...lage.arten.map((a) => a.preis)) ? mit(k.rest, "Taler") : "";
  if (!teil) return { art: "gut", text: spare
    ? `Du hast noch ${spare} übrig. Überlege, ob du sie jetzt brauchst oder für den nächsten Sommer sparst.`
    : `Rechne zur Probe nach: Werden alle Tiere satt${lage.messen ? ", und reicht der Zaun ringsum" : ", und bleibt kein Platz frei"}?` };
  return { art: "gut", knopf: "los", text: spare
    ? `Spare die übrigen ${spare} für eine größere Weide im nächsten Sommer. Alles andere passt, starte den Sommer.`
    : "Weide, Zaun und Herde passen zusammen. Starte den Sommer." };
}
/** Gilt der offene Tipp noch? Was zu tun ist, bleibt stehen, bis es getan ist. Ein Urteil über Weide, Zaun oder Herde nur, solange es stimmt */
export function gilt(hinweis, lage, stand, zug, stufe) {
  if (hinweis.weide) return abstand(hinweis.weide, zug.weiden[hinweis.art2 ?? 0]) > 0;
  const neu = tipp(lage, stand, zug, stufe);
  return neu.art === hinweis.art && neu.text === hinweis.text;
}
/** Stufe 2: worauf es bei der Weide ankommt, noch ohne Maße */
function weideWo(lage, stand, weiden) {
  const soll = rat(lage, stand, weiden), gs = soll.map((w) => grenzen(lage, w)), kanten = [...new Set(gs.flatMap((g) => g.kanten.map((q) => JSON.stringify(q))))]
    .map((q) => JSON.parse(q));
  const jetzt = weiden.map((w) => grenzen(lage, w)), spart = (l) => l.reduce((s, g) => s + g.quer + g.laengs, 0);
  if (lage.arten.length > 1) {
    const getrennt = !gemeinsam(lage, weiden) && gemeinsam(lage, soll);
    if (getrennt && spart(jetzt) < spart(gs) / 2)
      return { kanten, text: "Rücke beide Weiden am Fels zusammen. Dort sparst du Zaun, und zwischen ihnen genügt ein Zaun für beide." };
    if (spart(jetzt) < spart(gs) / 2) return { kanten, text: `Beide Weiden finden am Fels Platz. Dort fällt für jede eine Seite Zaun weg.` };
    if (getrennt) return { kanten, text: "Zwischen deinen Weiden stehen zwei Zäune. Rücke sie zusammen, dann genügt einer." };
    const i = [0, 1].reduce((a, b) => (Math.abs(grasflaeche(lage, soll[b]) - grasflaeche(lage, weiden[b])) >
      Math.abs(grasflaeche(lage, soll[a]) - grasflaeche(lage, weiden[a])) ? b : a));
    return { kanten, text: groesse(lage, soll[i], weiden[i], `Die Weide der ${VIELE[lage.arten[i].art]}`, WEM[lage.arten[i].art]) };
  }
  const [g] = gs, wo = ortswort(g);
  if (wo && spart(jetzt) < spart(gs) / 2) {
    if (g.um === "teich") return { kanten, text: "Ein Stück Teich darf in der Weide liegen. Am Ufer brauchst du keinen Zaun, aber dort fehlt Gras." };
    if (g.um) return { kanten, text: "Baue um den Felsvorsprung herum. Wo der Fels steht, brauchst du keinen Zaun." };
    return { kanten, text: g.ecke ? "In der Felsecke brauchst du nur an zwei Seiten Zaun. Deine Weide nutzt das noch nicht." : `${gross(wo)} ist der beste Platz. ${
      g.fels && g.teich ? "Beide sparen dir Zaun." : "Dort brauchst du an einer Seite keinen Zaun."}` };
  }
  return { kanten: wo ? kanten : [], text: groesse(lage, soll[0], weiden[0], "Deine Weide", "Schafen") };
}
function groesse(lage, soll, w, wer, wem) {
  const A = grasflaeche(lage, w), B = grasflaeche(lage, soll);
  if (A < B) return `${wer} ist zu klein. Du kannst jetzt ${m2(B)} Gras und die Tiere dazu bezahlen.`;
  if (A > B) return `${wer} ist zu groß. Bei ${m2(B)} Gras bleibt genug Geld, um sie mit ${wem} zu füllen.`;
  return `${m2(A)} Gras sind richtig. Mit einer anderen Form brauchst du dafür weniger als ${mit(zaunlaenge(lage, [w]), "m")} Zaun.`;
}
/** Stufe 3: die Weide für diesen Sommer. Tiere und Zaun rechnet das Kind. Bei zwei Herden nur eine der beiden Weiden */
function weideGenau(lage, stand, weiden) {
  const soll = rat(lage, stand, weiden);
  if (lage.arten.length > 1) {
    const i = abstand(soll[0], weiden[0]) ? 0 : 1, g = grenzen(lage, soll[i]), wo = ortswort(g);
    return { weide: soll[i], art2: i, kanten: [],
      text: `Gib den ${WEM[lage.arten[i].art]} diesen Sommer ${wo ? wo + " " : ""}${mass(soll[i])}.${i ? "" : ` Die ${VIELE[lage.arten[1].art]} kommen direkt daneben.`}` };
  }
  const [w] = soll, g = grenzen(lage, w), wo = ortswort(g);
  return { weide: w, kanten: [],
    text: `Stecke diesen Sommer ${wo ? wo + " " : ""}eine Weide von ${mass(w)} ab.${lange(w, g) || " Rechne dann, wie viele Schafe satt werden."}` };
}
