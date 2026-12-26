// Tipps in Stufen für den Schleusenmeister. Stufe 1 steht in level.js, Stufe 2 und 3 rechnet der Löser für die Schleuse, vor der das Boot liegt.
// Ohne DOM: tipp(…) gibt den Text (HTML) und das gemeinte Becken.
import { bruch, formel, mit, op, zahl } from "../../spielwerk/satz.js";
import { ausgaenge, bootshoehe, breite, erfuellt, gleich, loese, oeffne, verlauf } from "./regeln.js";

const TOR = "ABCD",
  WORT = { min: "mindestens", max: "höchstens", genau: "genau" };

/** Läufe, die bis zum Ziel mindestens noch nötig sind, sind nicht mehr da */
export function verloren(lage, fahrt) {
  if (!lage.endlos) return fahrt.laeufe < lage.schleusen.length - fahrt.nr;
  // beim ersten Lauf geschafft kostet nichts, nur eine schon angefangene Schleuse kostet sicher einen Lauf
  return fahrt.hier > 0 && fahrt.laeufe < 2 && fahrt.nr + 1 < lage.ziel;
}
/** „(6 + 14) : 2 = 10 dm“ als Bruch, breite Becken zählen doppelt */
function rechnung(k, h, t) {
  const a = breite(k, t),
    b = breite(k, t + 1),
    m = oeffne(k, h, t)[t],
    teil = (n, x) => (n > 1 ? `${n} · ` : "") + zahl(Math.round(x * 100) / 100),
    rund = Math.round(m * 100) / 100;
  return formel(`${bruch(`${teil(a, h[t])} + ${teil(b, h[t + 1])}`, a + b)}${op(gleich(m, rund) ? "=" : "≈")}${mit(rund, "dm")}`);
}
/** Alle Folgen zum Ziel, in denen `letzt` zuletzt aufgeht (und `erst` zuerst, falls angegeben) */
const wege = (k, letzt, erst) =>
  ausgaenge(k).filter((a) => a.folge.at(-1) === letzt && (erst === undefined || a.folge[0] === erst) && erfuellt(k.ziel, a.hoehe));
const ZAHL = ["", "eine", "zwei", "drei", "vier"];
/** Welches Tor zuletzt, was davor geschehen muss */
function wissen(k) {
  const f = loese(k),
    t = f.at(-1),
    becken = t === k.boot ? t + 1 : t,
    davor = verlauf(k, f).at(-2),
    diff = (i) => davor[i] - k.h[i];
  return { f, t, becken, davor, seite: becken > k.boot ? "rechts" : "links", nachbar: diff(becken), boot: diff(k.boot) };
}
const dm = (h) => (gleich(h * 100, Math.round(h * 100)) ? "" : "etwa ") + mit(Math.round(h * 100) / 100, "dm");

/**
 * Tipp der Stufe 2 oder 3: { art: "vorbei" | "vergleich" | "zuletzt" | "rahmen" | "davor", text, becken? (Ring), folge? (nur für Tests: was verraten ist),
 * richtung? (1 = das genannte Becken steigt vorher, -1 = es sinkt) }. gelaufen: Folgen, die in dieser Schleuse schon gescheitert sind
 */
export function tipp(lage, fahrt, stufe, gelaufen = []) {
  const k = lage.schleusen[fahrt.nr],
    { ziel, boot } = k,
    ziele = `${WORT[ziel.art]} ${mit(ziel.h, "dm")}`;
  if (verloren(lage, fahrt)) {
    const n = (lage.endlos ? lage.ziel : lage.schleusen.length) - fahrt.nr;
    return {
      art: "vorbei",
      text:
        `Für die letzten ${n} Schleusen ${fahrt.laeufe === 1 ? "reicht 1 Lauf" : `reichen ${fahrt.laeufe} Läufe`} nicht mehr. ` +
        `Wähle hinter dem Fragezeichen „${lage.endlos ? "Neue Lage" : "Neu beginnen"}“.`,
    };
  }
  const { f, t, becken, davor, seite, nachbar, boot: selbst } = wissen(k),
    schon = (folge) => gelaufen.some((g) => g.join() === folge.join());
  if (k.h.length === 3 && f.length === 2) {
    // nur zwei Tore: Was noch nicht gelaufen ist, halb vorrechnen, erst die falsche, dann die richtige Reihenfolge
    const falsch = [f[1], f[0]];
    if (stufe === 2 && schon(falsch))
      return {
        art: "vergleich",
        becken: boot,
        text:
          `Zuerst Tor ${TOR[falsch[0]]}, dann Tor ${TOR[falsch[1]]} brachte ${dm(bootshoehe(k, falsch))}. ` +
          `Was ändert sich, wenn Tor ${TOR[f[0]]} zuerst aufgeht?`,
      };
    const [erst, dann] = stufe === 3 ? f : falsch;
    return {
      art: "vergleich",
      becken: boot,
      text:
        `Öffnest du zuerst Tor ${TOR[erst]}, steht das Boot bei:<br>${rechnung(k, k.h, erst)}<br>` +
        (stufe === 2 || schon(falsch)
          ? `Rechne aus, was Tor ${TOR[dann]} danach noch ändert.`
          : `Rechne mit Tor ${TOR[dann]} weiter und vergleiche mit der anderen Reihenfolge.`),
    };
  }
  if (stufe === 2)
    return {
      art: "zuletzt",
      becken,
      text:
        `Tor ${TOR[t]} allein genügt noch nicht. Das Boot käme auf:<br>${rechnung(k, k.h, t)}<br>` +
        `Was muss vor Tor ${TOR[t]} passieren, damit es ${ziele} werden?`,
    };
  const erst = f.length > 3 ? f[0] : undefined,
    kurz = f.length < k.n && !wege(k, t, erst).some((a) => a.folge.length === k.n), // wer alle Stellen füllt, kommt so nie ans Ziel
    genuegt = kurz ? `Hier genügen ${ZAHL[f.length]} Öffnungen. ` : "",
    folge = { erst, letzt: t };
  if (f.length === 2) {
    // das Becken zu nennen, das sich ändern muss, verriete schon alles
    const so = gelaufen.filter((g) => g.at(-1) === t),
      zwei = so.find((g) => g.length === 2);
    return {
      art: "rahmen",
      becken,
      folge,
      kurz,
      text: zwei
        ? `Tor ${TOR[t]} zuletzt ist richtig. Davor geht aber ein anderes Tor auf als Tor ${TOR[zwei[0]]}.`
        : kurz && so.length
          ? `Tor ${TOR[t]} zuletzt ist richtig. Davor geht nur ein einziges Tor auf, eine Stelle bleibt leer.`
          : `${genuegt}Öffne Tor ${TOR[t]} zuletzt.${kurz ? "" : " Rechne nach, welches Tor davor besser passt."}`,
    };
  }
  if (gelaufen.some((g) => g.at(-1) === t && (erst === undefined || g[0] === erst)))
    // so weit war das Kind schon: die Stände, die vor dem letzten Tor gebraucht werden
    return {
      art: "davor",
      becken,
      folge,
      kurz,
      text:
        `${genuegt}Tor ${TOR[t]} zuletzt ist richtig. Vorher soll das Boot bei ${dm(davor[boot])} stehen ` +
        `und das Becken ${seite} davon bei ${dm(davor[becken])}.`,
    };
  // Kommt das letzte Tor schon vorher dran, ist es das Boot, das vorher ein Stück weiter muss. Sonst meist das Nachbarbecken
  const amBoot = Math.abs(nachbar) < 1e-9 || (f.indexOf(t) < f.length - 1 && Math.abs(selbst) > 1e-9),
    richtung = Math.sign(amBoot ? selbst : nachbar),
    muss = `${amBoot ? "Das Boot" : `Das Becken ${seite} vom Boot`} muss vorher schon ein Stück ${richtung > 0 ? "steigen" : "sinken"}.`,
    tore =
      erst === undefined
        ? `Öffne Tor ${TOR[t]} zuletzt. `
        : erst === t
          ? `Öffne Tor ${TOR[t]} zuerst und am Ende noch einmal. `
          : `Öffne zuerst Tor ${TOR[erst]} und zuletzt Tor ${TOR[t]}. `;
  return { art: "rahmen", becken: amBoot ? boot : becken, folge, kurz, richtung, text: genuegt + tore + (kurz ? "" : muss) };
}
