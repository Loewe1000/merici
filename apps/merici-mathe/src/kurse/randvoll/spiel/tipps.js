// Tippstufen 2 und 3 aus dem jetzigen Stand, ohne Bild und Bedienung. Stufe 1 ist das Feld tipp im Level.
// Empfohlen wird nur ein Zug, nach dem das Ziel nachweislich noch zu schaffen ist. Begründet wird er mit dem, was das Kind sehen kann.
import { formel } from "../../spielwerk/satz.js";
import { alsBruch, dran, fuellung, GANZ, gekuerzt, hauptnenner, kgv, lueckenwert, rest, schafft, sichtbar, spieleZug } from "./regeln.js";
import { alsHtml, gekippt, kelleHtml, liter } from "./worte.js";

const kopie = (p) => ({ ...p, kruege: p.kruege.map((k) => ({ ...k, inhalt: [...k.inhalt] })), zuege: [...p.zuege] });
const luecke = (k) => k.fasst - fuellung(k);
/** Zu viele Lagen für die volle Suche gelten wie im Spiel als schaffbar */
const geht = (p) => {
  try {
    return p.voll >= p.ziel || schafft(p, p.ziel - p.voll);
  } catch {
    return true;
  }
};

/** Sinnvolle Züge, gleiche Krüge nur einmal: [{ zug, art: "voll" | "passt" | "ueber" | "haken" }]. Überlaufen nur, wenn nichts anderes bleibt */
function zuege(p) {
  const aus = [], ueber = [];
  for (const [k, vomHaken] of [[dran(p), false], [p.haken, true]]) {
    const da = new Set();
    if (k) p.kruege.forEach((q, krug) => {
      const l = luecke(q), key = q.fasst + "|" + l;
      if (da.has(key)) return;
      da.add(key);
      (k.w > l ? ueber : aus).push({ zug: { krug, vomHaken }, art: k.w === l ? "voll" : k.w < l ? "passt" : "ueber" });
    });
  }
  if (p.mitHaken && !p.haken && dran(p)) aus.push({ zug: { haken: true }, art: "haken" });
  return aus.length ? aus : ueber;
}
/** Bester Weg mit den sichtbaren Kellen bis zur Kelle `bis`: { wert, weg: [{ zug, art }] }. Frühe volle Krüge zählen mehr */
function weit(p, bis, wert, tiefe = 0) {
  let best = null;
  if (p.i < bis || p.haken) for (const z of p.i < bis ? zuege(p) : zuege({ ...p, folge: [] })) {
    const q = kopie(p);
    spieleZug(q, z.zug);
    const e = weit(q, bis, wert, tiefe + 1), n = e.wert + (z.art === "voll" ? 3 - tiefe * 0.2 : z.art === "ueber" ? -2 : z.art === "haken" ? -0.1 : 0);
    if (!best || n > best.wert) best = { wert: n, weg: [z, ...e.weg] };
  }
  if (p.i < bis && best) return best;
  const ruhe = p.kruege.reduce((s, k) => s + wert(luecke(k)) + (0.25 * fuellung(k)) / k.fasst, 0) + (p.haken ? 0 : 0.3);
  return best && best.wert > ruhe ? best : { wert: ruhe, weg: [] };
}

/**
 * Nächster guter Zug mit Grund: { art, zug, kelle, letzter, … } oder { art: "vorbei" }.
 * art: "voll" (jetzt genau voll), "mit" (mit den Kellen `dazu` wird derselbe Krug voll), "frei" (die Lücke in Krug `krug` gehört einer
 * sichtbaren Kelle), "haken" (nirgends: Kelle passt in keinen Krug, sonst ist nach jedem Guss das Ziel verloren oder `krug` soll frei bleiben),
 * "platz" (kein sichtbarer Krug wird mit ihr voll, siehe grundFuer; `spaeter`: diese Kellen füllen einen anderen),
 * "ueber" (kein Zug ohne Überlauf).
 * angefangen: In dem Krug, der voll wird, ist jetzt schon etwas. In dazu und spaeter ist -1 die Kelle am Haken, sonst die Stelle in sichtbar(p)
 */
export function rat(p) {
  if (p.voll >= p.ziel) return { art: "geschafft" };
  if (p.tot || !rest(p) || !geht(p)) return { art: "vorbei" };
  const bis = Math.min(p.folge.length, p.i + 1 + p.sicht), wert = lueckenwert(p.folge),
    alle = zuege(p).map((z) => {
      const q = kopie(p);
      spieleZug(q, z.zug);
      const e = weit(q, bis, wert, 1);
      return { ...z, q, weg: e.weg, note: e.wert + (z.art === "voll" ? 100 : z.art === "ueber" ? -100 : z.art === "haken" ? -0.1 : 0) };
    }).sort((a, b) => b.note - a.note),
    z = alle.find((x) => geht(x.q));
  if (!z || z.art === "ueber") return { art: "ueber", eng: alle.every((x) => x.art === "ueber"), ...notfall(p) };
  const r = begruende(p, z);
  if (z.art !== "haken" || r.nirgends || r.krug !== undefined) return r;
  // Der Haken wäre nur bequemer: Dann lieber ein Guss, für den es einen Grund gibt
  const guss = alle.find((x) => x.art !== "haken" && geht(x.q));
  return guss ? begruende(p, guss) : r;
}
function begruende(p, z) {
  const kelle = z.zug.vomHaken ? p.haken : dran(p), r = { zug: z.zug, kelle, letzter: z.art === "voll" && p.voll + 1 >= p.ziel };
  if (z.art === "voll") return { ...r, art: "voll" };
  // Womit wird im besten Weg dieser Krug voll, welcher Krug wird zuerst voll?
  const lauf = kopie(p), liste = sichtbar(p), neu = (k) => ({ dazu: [], jetzt: false, angefangen: k.inhalt.length > 0 }),
    gruppen = p.kruege.map((k) => neu(k)); // Kellen seit dem letzten leeren Krug
  let mit = null, frei = null, erste = null;
  for (const w of [z, ...z.weg]) {
    const k = w.zug.haken ? null : w.zug.vomHaken ? lauf.haken : dran(lauf), krug = w.zug.krug;
    if (k) {
      const g = gruppen[krug], n = k === p.haken ? -1 : liste.indexOf(k);
      if (w === z) g.jetzt = true;
      else g.dazu.push(n);
      if (w.art === "voll") {
        if (g.jetzt) mit ??= g;
        erste ??= { ...g, krug };
        // Eine Kelle allein schließt eine Lücke, die jetzt schon da ist
        if (!frei && krug !== z.zug.krug && k !== kelle && k.w === luecke(p.kruege[krug])) frei = { krug, dazu: [n] };
      }
      if (w.art !== "passt") gruppen[krug] = neu({ inhalt: [] });
    }
    spieleZug(lauf, w.zug);
  }
  if (z.art === "haken") return { ...r, art: "haken", nirgends: p.kruege.every((k) => luecke(k) < kelle.w), ...frei };
  if (mit) return { ...r, art: "mit", dazu: mit.dazu, angefangen: mit.angefangen };
  if (frei) return { ...r, art: "frei", ...frei };
  return { ...r, art: "platz", spaeter: erste?.dazu ?? [], angefangen: !!erste?.angefangen, ...grundFuer(p, z, kelle, erste) };
}
/**
 * Warum dieser Krug, wenn er noch nicht absehbar voll wird? Nur Gründe, die das Kind nachprüfen kann:
 * "gleich" (alle Krüge leer, danach: Stand nach dem Guss), "eng" (passt sonst nirgends, bei einem leeren Krug: in keinen angefangenen),
 * "kommt" (danach fehlt genau die Kelle `kommt`), "getrennt" (sonst 24stel),
 * "fuer" (den Krug `fuer` füllen die Kellen `spaeter`), "noch" (die Kelle `noch` passt danach auch hinein),
 * "paar" (zwei spätere Kellen füllen ihn), "platz" (hier ist am meisten Platz), sonst "sicher"
 */
function grundFuer(p, z, kelle, erste) {
  const j = z.zug.krug, hier = p.kruege[j], leer = !hier.inhalt.length, andere = p.kruege.filter((_, i) => i !== j), offen = luecke(z.q.kruege[j]),
    kommen = z.q.folge.slice(z.q.i), voll24 = (k, neu = []) => hauptnenner([...k.inhalt, ...neu]) === 24;
  if (p.kruege.every((k) => !k.inhalt.length && k.fasst === hier.fasst)) return { grund: "gleich", danach: z.q };
  const eng = leer ? andere.filter((k) => k.inhalt.length) : andere;
  if (eng.length && eng.every((k) => luecke(k) < kelle.w)) return { grund: "eng", eng: eng.length, leer };
  const genau = kommen.filter((k) => k.w === offen);
  if (genau.length > andere.filter((k) => luecke(k) === offen).length) return { grund: "kommt", kommt: genau[0] };
  const da = andere.filter((k) => k.inhalt.length && luecke(k) >= kelle.w);
  if (da.length && da.every((k) => voll24(k, [kelle])) && !voll24(z.q.kruege[j])) return { grund: "getrennt" };
  if (erste?.angefangen && erste.krug !== j && luecke(p.kruege[erste.krug]) >= kelle.w) return { grund: "fuer", fuer: erste.krug };
  if (kommen[0]?.w < offen) return { grund: "noch", noch: kommen[0] };
  if (kommen.some((a, i) => kommen.slice(i + 1).some((b) => a.w + b.w === offen))) return { grund: "paar" };
  return { grund: andere.every((k) => luecke(k) < luecke(hier)) ? "platz" : "sicher" };
}
/** Nur noch Überlaufen hilft: der Krug mit dem wenigsten Saft, nach dem das Ziel noch zu schaffen ist */
function notfall(p) {
  const orte = p.kruege.map((k, krug) => ({ krug, v: fuellung(k) })).sort((a, b) => a.v - b.v);
  for (const vomHaken of [false, true]) for (const { krug } of orte) {
    const q = kopie(p);
    if (spieleZug(q, { krug, vomHaken }) && geht(q)) return { zug: { krug, vomHaken }, kelle: vomHaken ? p.haken : dran(p), letzter: false };
  }
  return { art: "vorbei" };
}

// ---------- Texte ----------
/** Name jedes Krugs nach seinem Platz [x, y]: { den: "den Krug links", im: "im Krug links" }. Stehen sie in Reihen, zählt jede Reihe für sich */
export function krugnamen(orte) {
  const reihen = [...new Set(orte.map((o) => o[1]))].sort((a, b) => b - a);
  return orte.map(([x, y]) => {
    const xs = orte.filter((o) => o[1] === y).map((o) => o[0]).sort((a, b) => a - b), i = xs.indexOf(x), n = xs.length;
    if (n === 4 && (i === 1 || i === 2)) {
      const wo = `zweiten Krug von ${i === 1 ? "links" : "rechts"}`;
      return { den: "den " + wo, im: "im " + wo };
    }
    const wo = ["Krug", reihen.length > 1 && (y === reihen[0] ? "oben" : "unten"), n === 4 && "ganz",
      n > 1 && (n === 3 && i === 1 ? "in der Mitte" : i ? "rechts" : "links")].filter(Boolean).join(" ");
    return { den: "den " + wo, im: "im " + wo };
  });
}
const IN = { 2: "Halben", 3: "Dritteln", 4: "Vierteln", 5: "Fünfteln", 6: "Sechsteln", 8: "Achteln", 10: "Zehnteln", 12: "Zwölfteln",
  24: "Vierundzwanzigsteln" };
const ZAHL = ["", "eine", "zwei", "drei", "vier"];
const mitKelle = (k) => `die Kelle mit ${liter(kelleHtml(k))}`, gross = (t) => t[0].toUpperCase() + t.slice(1);

const fehlt = (viele) => (viele ? "fehlen" : "fehlt");

/**
 * Hilfe beim letzten Zug, ohne den Krug zu nennen: Vorgerechnet wird ein Krug, der es nicht ist.
 * Bliebe dann nur einer übrig, geht es bloß ums Umrechnen
 */
function rechenhilfe(p, t, namen) {
  const hier = p.kruege[t.zug.krug], nenner = (k) => kgv(hauptnenner([...k.inhalt, t.kelle]), gekuerzt(k.fasst).n),
    falsch = p.kruege.map((k, i) => ({ k, i, n: nenner(k), d: Math.abs(luecke(k) - t.kelle.w) })).filter((x) => x.d && x.k.inhalt.length)
      .sort((a, b) => a.n - b.n || a.d - b.d);
  if (falsch.length > 1) {
    const { k, i, n } = falsch[0], drin = alsBruch(fuellung(k), n), offen = alsBruch(luecke(k), n);
    return `Rechne in ${IN[n]}. ${gross(namen[i].im)} ${drin.z > 1 ? "sind" : "ist"} ${liter(alsHtml(drin))}, dort ${
      fehlt(offen.z > 1)} ${liter(alsHtml(offen))}.`;
  }
  const n = nenner(hier), um = new Map([t.kelle, ...hier.inhalt].filter((k) => k.n !== n || k.dezimal).map((k) => [kelleHtml(k), alsBruch(k.w, n)]));
  if (!hier.inhalt.length) return `Rechne in ${IN[n]}. Sieh auch bei den leeren Krügen nach, wie viel sie fassen.`;
  if (um.size) return `Rechne in ${IN[n]} und zähl in jedem Krug zusammen. ${
    [...um].slice(0, 2).map(([k, b]) => `${formel(k)} ${b.z > 1 ? "sind" : "ist"} ${formel(alsHtml(b))}`).join(" und ")}.`;
  return `Rechne in ${IN[n]}. Zieh in jedem Krug von ${p.kruege.every((k) => k.fasst === GANZ) ? liter(alsHtml(alsBruch(GANZ, n)))
    : "dem, was er fasst,"} ab, was schon drin ist.`;
}
/** Zweiter Satz der Stufe 3, wenn noch kein Krug absehbar voll wird */
function platzgrund(t, namen) {
  if (t.grund === "gleich") {
    const { zug } = rat(t.danach);
    return zug?.haken ? "Die nächste Kelle hängst du besser an den Haken."
      : zug?.krug === t.zug.krug ? "Die nächste Kelle kommt am besten auch dort hinein." : "Für die nächste Kelle nimmst du besser einen anderen.";
  }
  if (t.grund === "eng") return ((welche) => (t.eng > 1 ? `In die ${welche} Krüge` : `In den ${welche} Krug`) + " passt sie nicht mehr.")(
    t.leer ? "angefangenen" : "anderen");
  if (t.grund === "kommt")
    return `Dort ${fehlt(t.kommt.dezimal || t.kommt.z > 1)} dann ${liter(kelleHtml(t.kommt))}, genau so eine Kelle kommt noch.`;
  if (t.grund === "fuer") return `So bleibt ${namen[t.fuer].im} Platz für die Kellen, die ihn auffüllen.`;
  return { getrennt: "So bleiben Achtel und Zwölftel getrennt.", noch: "Die nächste Kelle passt danach auch noch hinein.",
    paar: "Zwei der Kellen, die noch kommen, machen ihn genau voll.", platz: "Dort ist noch am meisten Platz.",
    sicher: "Damit bleibt das Ziel zu schaffen." }[t.grund];
}

/**
 * Tipp der Stufe 2 oder 3: { text (HTML), ziel }. ziel: "kelle", "haken", { naechste: Nummer ab 0 } oder Nummer des Krugs, null ohne Ring.
 * von: "kelle" oder "haken", von dort wird dafür gegossen (nur Stufe 3).
 * namen: aus krugnamen, quelle: Kelle, die gerade gewählt ist. Stufe 3 nennt genau einen Zug, aber nie den letzten, der schon gewinnt.
 */
export function tipp(p, stufe, namen, quelle = "kelle") {
  const t = rat(p), z = t.zug;
  if (t.art === "geschafft") return { text: "Alle Krüge für heute sind voll.", ziel: null };
  if (t.art === "vorbei") return { ziel: null, text: stufe === 3 && p.tot ? `${gekippt(p)} Wähle hinter dem Fragezeichen „Neu beginnen“.`
    : "Mit den Kellen, die noch kommen, ist das Ziel nicht mehr zu schaffen. Beginne neu, das geht hinter dem Fragezeichen." };
  const k = mitKelle(t.kelle), vom = z.vomHaken ? "haken" : "kelle";
  if (stufe === 3) {
    if (t.letzter) return { ziel: vom, text: rechenhilfe(p, t, namen) };
    if (z.haken) return { ziel: "haken", text: `Häng ${k} an den Haken. ` + (t.krug === undefined ? "Dort wartet sie, bis eine Lücke zu ihr passt."
      : `So bleibt die Lücke ${namen[t.krug].im} frei.`) };
    const gleich = t.grund === "gleich",
      los = `Gieße ${liter(kelleHtml(t.kelle))}${z.vomHaken ? " vom Haken" : quelle === "haken" ? " von der Schiene" : ""} in ${
        gleich ? "irgendeinen Krug, noch sind alle leer" : namen[z.krug].den}. `,
      warum = { voll: () => "Dort fehlt genau so viel.", ueber: () => "Er zerspringt, aber das Ziel bleibt zu schaffen.",
        frei: () => `So bleibt die Lücke ${namen[t.krug].im} frei.`, platz: () => platzgrund(t, namen),
        mit: () => (t.dazu.length > 1 ? `${gross(ZAHL[t.dazu.length])} weitere Kellen, die du schon siehst, machen ihn genau voll.`
          : t.dazu[0] < 0 ? "Danach macht ihn die Kelle am Haken genau voll." : "Danach macht ihn eine der nächsten Kellen genau voll.") };
    return { ziel: gleich ? vom : z.krug, von: vom, text: los + warum[t.art]() };
  }
  return blick(p, t, k, vom);
}
/** Stufe 2: was jetzt wichtig ist, noch ohne den Zug. k: „die Kelle mit …“, vom: „kelle“ oder „haken“ */
function blick(p, t, k, vom) {
  const aus = (ziel, text) => ({ ziel, text }), K = gross(k), liste = sichtbar(p),
    dort = (n) => (n < 0 ? "haken" : n ? { naechste: n - 1 } : "kelle"),
    diese = (n) => mitKelle(n < 0 ? p.haken : liste[n]) + (n < 0 ? " am Haken" : "");
  if (t.art === "voll") return aus(vom, `${K}${t.zug.vomHaken ? " am Haken" : ""} macht jetzt einen Krug genau voll. Wie viel fehlt in jedem Krug?`);
  if (t.art === "mit" && t.dazu.length === 1)
    return aus(dort(t.dazu[0]), `Denk schon an ${diese(t.dazu[0])}. Gieße jetzt so, dass danach eine Lücke genau zu ihr passt.`);
  // Ist im Krug schon etwas, ergeben die genannten Kellen allein keinen vollen Krug
  const machen = t.angefangen ? "füllen einen angefangenen Krug genau auf." : "machen zusammen einen Krug genau voll.";
  if (t.art === "mit") return aus("naechste", `${K} und ${ZAHL[t.dazu.length]} andere, die du schon siehst, ${machen}`);
  if (t.nirgends) return aus(vom, `${K} passt jetzt in keinen Krug. Wo kann sie warten?`);
  if (t.krug !== undefined)
    return aus(dort(t.dazu[0]), `${gross(diese(t.dazu[0]))} passt schon genau in eine Lücke. Welcher Krug ist das? Halte ihn frei.`);
  if (t.art === "ueber") return aus(vom, t.eng ? `Für ${k} ist nirgends Platz. Bei welchem Krug ist es am wenigsten schlimm, wenn er zerspringt?`
    : "Jede Lücke, in die jetzt etwas passt, brauchst du später noch. Hier lohnt es sich, einen Krug zu opfern.");
  if (t.art === "haken") return aus(vom, `${K} passt zwar in einen Krug, aber danach ist das Ziel nicht mehr zu schaffen. Wo kann sie warten?`);
  if (t.spaeter.length > 1) return aus("naechste", `${gross(ZAHL[t.spaeter.length])} der Kellen, die ${
    t.spaeter.includes(-1) ? "du schon siehst" : "danach kommen"}, ${machen} Welche sind es?`);
  if (t.spaeter.length) return aus(vom, "Eine der nächsten Kellen macht bald einen anderen Krug voll. Wo stört die jetzige Kelle dabei nicht?");
  const menge = (x) => liter(kelleHtml(x));
  return {
    gleich: () => aus(vom, "Noch sind alle Krüge leer, jeder ist gleich gut. Überlege schon, ob die nächste Kelle noch dazupasst."),
    eng: () => aus(vom, `${K} passt nicht mehr in jeden Krug. Rechne nach, wie viel in jedem noch fehlt.`),
    kommt: () => aus(vom, `Es kommt noch eine Kelle mit ${menge(t.kommt)}. Gieße jetzt so, dass danach in einem Krug genau so viel fehlt.`),
    getrennt: () => aus(vom, `Sieh auf die Nenner. In welchem Krug brauchst du mit ${menge(t.kelle)} keine 24stel?`),
    noch: () => aus(t.zug.vomHaken ? "kelle" : dort(1),
      `Denk schon an ${mitKelle(t.noch)}. Gieße jetzt so, dass danach beide zusammen in einen Krug passen.`),
  }[t.grund]?.() ?? aus(vom, "Mit den Kellen, die du siehst, wird noch kein Krug voll. Lass eine Lücke, zu der viele Kellen passen.");
}
