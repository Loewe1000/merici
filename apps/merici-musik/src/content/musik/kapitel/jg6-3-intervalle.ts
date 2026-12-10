/**
 * Jahrgang 6, Kapitel 3 „Intervalle“: Intervalle zählen (Buchstaben, Tasten, Linien und Zwischenräume) und bilden.
 * Gezählt wird mit Grundton: c bis e sind drei Töne, also eine Terz. Vorzeichen und Halbtonschritte spielen in Jahrgang 6 keine Rolle.
 * Tritonus-Paare (f–h in jeder Richtung) kommen nur in den Zählübungen ab Stufe 3 vor. Der Zusatz im Auftrag („Zähle nur Buchstaben.“) steht bei allen Aufgaben.
 * Übungs-ids stehen als String-Literal in dieser Datei (der Selbsttest ordnet so zu).
 */
import { ausDiatonisch, diatonisch, istSchwarz, lageText, midi, positionVon, tonAn, tonAusMidi, tonName, type Schluessel, type Ton, type Vorzeichen } from "@schule/noten/src/tonhoehe";
import { intervallVon, istTritonusPaar, zahlVon } from "@schule/noten/src/intervall";
import { gebraeuchlich } from "@schule/noten/src/tonleiter";
import type { Level } from "../../types";
import type { Anzeige, AufgabeK, AufgabeN, AufgabeS, FalschTaste, FalschTon, Option } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf, mischeOptionen, orientierung } from "./hilfen";
import {
  RICHTUNG_NOTEN,
  RICHTUNG_TASTEN,
  ZU_FRUEH_NOTEN,
  ZU_FRUEH_TASTEN,
  ZU_WEIT_NOTEN,
  ZU_WEIT_TASTEN,
  baueIntervallPaar,
  paarAnzeige,
  paarText,
  platzFolge,
  toeneText,
  ersetzeAblenker,
  rangMoeglich,
  zahlAblenker,
  zahlName,
  ziehePaarOptionen,
  ziehRang,
  type Paar,
  type ZahlAblenker,
} from "./intervall-optionen";

export const ORT_ZAEHLEN = "jg6-3-1";
export const ORT_NOTENBILD = "jg6-3-2";

const ZUSATZ_BUCHSTABEN = " Zähle nur Buchstaben.";
const ZUSATZ_TASTEN = " Zähle nur die weißen Tasten.";
const ZUSATZ_NOTEN = " Zähle nur Linien und Zwischenräume.";

const optionenAusZahlen = (rng: Zufall, loesung: number, ds: readonly ZahlAblenker[]) =>
  mischeOptionen(rng, { text: zahlName(loesung) }, ds.map((d) => ({ text: zahlName(d.zahl), hinweis: d.hinweis, fehlercode: d.fehlercode })));

/** Namen der Buchstaben von … bis … (einschließlich), in Zählrichtung: „d, e, f, g, a“ */
function buchstabenReihe(vonIdx: number, bisIdx: number): string {
  const schritt = bisIdx >= vonIdx ? 1 : -1;
  const namen: string[] = [];
  for (let i = vonIdx; i !== bisIdx + schritt; i += schritt) namen.push(ausDiatonisch(i).stamm);
  return namen.join(", ");
}

const vzTon = (idx: number, vz: Vorzeichen): Ton => ausDiatonisch(idx, vz);

// ---------------------------------------------------------------- 3.1 Intervalle zählen

const ZAEHLEN_ID = "mu6-intervall-zaehlen";
/** diatonische Indizes: c′ = 28, h′ = 34, c″ = 35, h″ = 41 */
const C1 = 28;
const H2 = 41;

function zaehlenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  let start: Ton;
  let ziel: Ton;
  let zahl = 2;
  let abwaerts = false;
  const rang = ziehRang(z);
  for (let versuch = 0; ; versuch++) {
    if (versuch > 200) throw new Error("zaehlen: kein Paar gefunden");
    if (stufe === 1) {
      zahl = z.int(2, 5);
      start = ausDiatonisch(C1 + z.int(0, 6));
      ziel = ausDiatonisch(diatonisch(start) + zahl - 1);
    } else if (stufe === 2) {
      zahl = z.int(1, 8);
      start = ausDiatonisch(C1 + z.int(0, 6));
      ziel = ausDiatonisch(diatonisch(start) + zahl - 1);
    } else {
      zahl = z.int(2, 7);
      abwaerts = z.next() < 0.5;
      const vzs = (): Vorzeichen => (z.next() < 0.55 ? 0 : z.next() < 0.5 ? 1 : -1);
      const s = z.int(C1, H2);
      const e = s + (abwaerts ? -1 : 1) * (zahl - 1);
      if (e < C1 || e > H2) continue;
      start = vzTon(s, vzs());
      ziel = vzTon(e, vzs());
      if (!gebraeuchlich(start) || !gebraeuchlich(ziel)) continue;
      // nur Paare, die ein Kind in Klasse 6 nachvollziehen kann: kein Kreuz und b gemischt, keine gleiche Taste,
      // der Klang geht in die genannte Richtung und das Intervall steht in der Tabelle (keine übermäßigen oder verminderten)
      if (start.vz * ziel.vz < 0) continue;
      const tief = abwaerts ? ziel : start;
      const hoch = abwaerts ? start : ziel;
      if (midi(hoch) <= midi(tief) || !intervallVon(tief, hoch)) continue;
    }
    if (stufe < 3 && istTritonusPaar(start, ziel)) continue;
    if (!rangMoeglich(zahl, rang)) continue;
    break;
  }
  const richtungWort = abwaerts ? "abwärts" : "aufwärts";
  const d0 = diatonisch(start);
  const d1 = diatonisch(ziel);
  const reihe = buchstabenReihe(d0, d1);
  const an = stufe === 1 ? start.stamm : tonName(start);
  const en = stufe === 1 ? ziel.stamm : tonName(ziel);
  const reiz = stufe === 1 ? `${start.stamm} … ${ziel.stamm}` : stufe === 2 ? `${tonName(start)} bis ${tonName(ziel)}` : `${tonName(start)} ${richtungWort} bis ${tonName(ziel)}`;
  const mitVz = start.vz !== 0 || ziel.vz !== 0;
  // b steht auf dem Platz von h: ohne diesen Satz versteht kein Kind, warum beim Zählen aus b ein h wird
  const istB = (t: Ton) => t.stamm === "h" && t.vz === -1;
  const bSatz = istB(start) || istB(ziel) ? " b steht auf dem Platz von h." : "";
  const ds = zahlAblenker(
    z,
    zahl,
    rang,
    {
      minus: "Du bist einen Ton zu früh stehen geblieben. Der erste Ton ist schon die 1, sprich ihn beim Zählen mit.",
      plus: "Du bist einen Ton zu weit gekommen. Sprich die Buchstaben mit und hör beim Zielton auf.",
      geraten: "Zähle die Töne noch einmal von Anfang bis Ende und sprich dabei die Buchstaben.",
      richtung: "Achte auf die Richtung im Auftrag. Zähle in diese Richtung: Der erste Ton ist die 1.",
    },
    { richtung: stufe === 3 && abwaerts },
  );
  const { optionen, richtig } = optionenAusZahlen(z, zahl, ds);
  return {
    id: ZAEHLEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_ZAEHLEN),
    titel: "Intervalle zählen",
    auftrag: `Wie heißt das Intervall? ${stufe === 3 ? "Zähle in der genannten Richtung." : "Zähle aufwärts."}${ZUSATZ_BUCHSTABEN}`,
    tipps: [
      "Grobbestimmung: Der Name des Intervalls sagt, wie viele Stammtöne du zählst. Der erste und der letzte Ton zählen mit.",
      "Sprich die Buchstaben der Reihe nach laut auf und zähle den ersten Ton als 1: 1 Prime, 2 Sekunde, 3 Terz, 4 Quarte, 5 Quinte, 6 Sexte, 7 Septime, 8 Oktave. Zwei gleiche Töne sind eine Prime.",
      bSatz
        ? `Zähle von ${an} bis ${en}${abwaerts ? " rückwärts" : ""}.${bSatz} Zähle also ${reihe}. Wie viele Buchstaben sind das?`
        : `Zähle von ${an} bis ${en}${abwaerts ? " rückwärts" : ""}: ${reihe}. Wie viele Buchstaben sind das?`,
    ],
    erklaerung: `${bSatz.trim()}${bSatz ? " " : ""}Von ${an} bis ${en} zählst du ${reihe}: ${toeneText(zahl)}. ${zahl === 1 ? "1 Ton heißt" : `${zahl} Töne heißen`} ${zahlName(zahl)}.${mitVz ? " Vorzeichen ändern die Zahl nicht, nur die Buchstaben zählen." : ""}`,
    reiz: { art: "text", text: reiz },
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Intervall: Welcher Ton?

const TON_ID = "mu6-intervall-ton";

function tonAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const zahlen = stufe === 1 ? [2, 3, 4, 5] : [2, 3, 4, 5, 6, 7];
  let abwaerts = false;
  let d0 = 0;
  let zahl = 2;
  for (let versuch = 0; ; versuch++) {
    if (versuch > 200) throw new Error("ton: kein Paar gefunden");
    zahl = z.pick(zahlen);
    if (stufe < 3) {
      abwaerts = false;
      d0 = C1 + z.int(0, 6);
    } else {
      abwaerts = z.next() < 0.5;
      d0 = abwaerts ? z.int(C1 + 7, H2) : z.int(C1, H2);
    }
    const d1 = d0 + (abwaerts ? -1 : 1) * (zahl - 1);
    if (d1 < C1 || d1 > H2) continue;
    // Stufe 3: hinter dem gesuchten Ton muss noch ein Ton liegen, sonst fehlen Ablenker auf der gezählten Seite
    if (stufe === 3 && (d1 + (abwaerts ? -1 : 1) < C1 || d1 + (abwaerts ? -1 : 1) > H2)) continue;
    if (stufe < 3 && istTritonusPaar(ausDiatonisch(d0), ausDiatonisch(d1))) continue;
    break;
  }
  const dir = abwaerts ? -1 : 1;
  const d1 = d0 + dir * (zahl - 1);
  const start = ausDiatonisch(d0);
  const ziel = ausDiatonisch(d1);
  const schluessel = (idx: number) => (stufe === 3 ? String(idx) : ausDiatonisch(idx).stamm);
  const gueltig = (idx: number) => schluessel(idx) !== schluessel(d0) && (stufe < 3 || (idx >= C1 && idx <= H2));
  const zuWeit = "Du bist mehr als einen Ton zu weit gekommen. Zähle noch einmal und halte bei der Zahl im Namen an.";
  const zuFrueh = "Du bist mehr als einen Ton zu früh stehen geblieben. Zähle noch einmal und halte erst bei der Zahl im Namen an.";
  // Ablenker, die nicht auf der gezählten Seite des Ausgangstons liegen, sind keine Zählfehler: Nur „gegen“ und „oktave“ dürfen dorthin
  const seite = (idx: number) => (idx - d0) * dir > 0;
  // `zw`: Hinweis für den Oktav-Zwilling (gleicher Buchstabe, andere Striche): derselbe Denkfehler und dazu die Striche
  const STRICHE = "Prüfe danach auch die Striche am Namen.";
  const weiter = { idx: d1 + dir, fehlercode: "grundton-nicht-mitgezaehlt", hinweis: "Zähle noch einmal von vorn. Der Ausgangston ist die 1, der gesuchte Ton zählt auch.", zw: `Zähle noch einmal von vorn, der Ausgangston ist die 1. ${STRICHE}`, frei: false };
  const naeher = { idx: d1 - dir, fehlercode: "zahl-geraten", hinweis: "Du bist einen Ton zu früh stehen geblieben. Zähle noch einmal und halte erst bei der Zahl im Namen an.", zw: `Du bist einen Ton zu früh stehen geblieben. ${STRICHE}`, frei: false };
  const gegen = { idx: d0 - dir * (zahl - 1), fehlercode: "richtung-falsch", hinweis: "Achte auf über oder unter. Zähle in die Richtung, die in der Aufgabe steht.", zw: `Achte auf über oder unter. ${STRICHE}`, frei: true };
  const abstand = (diff: number) => ({
    idx: d1 + dir * diff,
    fehlercode: "zahl-geraten",
    hinweis: diff > 0 ? zuWeit : zuFrueh,
    zw: `${diff > 0 ? "Du bist mehr als einen Ton zu weit gekommen." : "Du bist mehr als einen Ton zu früh stehen geblieben."} ${STRICHE}`,
    frei: false,
  });
  const dZwei = z.next() < 0.5 ? 2 : -2;
  const dDrei = z.next() < 0.5 ? 3 : -3;
  const zwei = abstand(dZwei);
  const zweiAnders = abstand(dDrei);
  const rest = [2, 3, 4, -2, -3, -4, 5, 6].map(abstand);
  type Ablenker = typeof weiter;
  const ablenker: Ablenker[] = [];
  if (stufe < 3) {
    // Die Lösung darf nicht an der Lage der Buchstaben im Tonalphabet erkennbar sein (Mitte einer Dreierfolge, Ende einer
    // Kette, einzelner Buchstabe). Die Lage ist die Folge der Abstände im Tonalphabet, von der Lösung aus ringsum gezählt.
    // Erst eine der möglichen Lagen gleich häufig wählen, dann unter den passenden Dreiergruppen die mit den typischsten Zählfehlern.
    const vorrang: Ablenker[] = stufe === 1 ? [weiter, naeher] : [weiter, naeher, gegen];
    const pool: Ablenker[] = [];
    // „gegen“ auch in Stufe 1 vor den weiten Abständen: Ein Buchstabe unter dem Ausgangston ist eher ein Richtungsfehler
    for (const k of [weiter, naeher, gegen, ...[2, -2, 3, -3, 4, -4, 5, 6].map(abstand)]) {
      if (!gueltig(k.idx) || (!k.frei && !seite(k.idx)) || schluessel(k.idx) === schluessel(d1) || pool.some((a) => schluessel(a.idx) === schluessel(k.idx))) continue;
      pool.push(k);
    }
    const lage = (gruppe: Ablenker[]) => {
      const ab = gruppe.map((a) => (((a.idx - d1) % 7) + 7) % 7).sort((x, y) => x - y);
      return [ab[0], ab[1] - ab[0], ab[2] - ab[1], 7 - ab[2]].join("");
    };
    const gewicht = (gruppe: Ablenker[]) =>
      gruppe.reduce((s, a) => s + (vorrang.includes(a) ? 3 : Math.abs(a.idx - d1) === 2 ? 2 : Math.abs(a.idx - d1) === 3 ? 1 : 0), 0);
    const gruppen: Ablenker[][] = [];
    for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++) for (let k = j + 1; k < pool.length; k++) gruppen.push([pool[i], pool[j], pool[k]]);
    if (!gruppen.length) throw new Error("ton: zu wenige Ablenker");
    const zielLage = z.pick([...new Set(gruppen.map(lage))].sort());
    const passend = gruppen.filter((g) => lage(g) === zielLage);
    const bestes = Math.max(...passend.map(gewicht));
    ablenker.push(...z.pick(passend.filter((g) => gewicht(g) === bestes)));
  } else {
    // Stufe 3: Oktav-Zwillinge (gleicher Buchstabe, andere Striche) dürfen die Lösung nicht verraten. Drei gleich häufige Muster:
    // Lösung und Ablenker haben je einen Zwilling, nur die Lösung hat einen, nur ein Ablenker hat einen. Sonst kein Buchstabe doppelt.
    const buchstabe = (idx: number) => ((idx % 7) + 7) % 7;
    const zwilling = (idx: number) => idx + (idx + 7 <= H2 ? 7 : -7);
    const oktavHinweis = "Prüfe, in welcher Oktave du landest. Zählst du über ein c hinweg, ändern sich die Striche am Namen.";
    const oktave: Ablenker = { idx: zwilling(d1), fehlercode: "oktave-falsch", hinweis: oktavHinweis, zw: oktavHinweis, frei: true };
    const reihenfolge = [...z.mischen([weiter, gegen, naeher, zwei]), zweiAnders, ...rest];
    const passt = (k: Ablenker) => gueltig(k.idx) && (k.frei || seite(k.idx)) && buchstabe(k.idx) !== buchstabe(d1);
    // der Zwilling eines Zählfehlers ist derselbe Zählfehler mit falschen Strichen: gleicher Fehlercode, Hinweis nennt beides.
    // Er muss auf derselben Seite des Ausgangstons liegen wie der Zählfehler, sonst stimmt der Hinweis nicht.
    const mitZwilling = reihenfolge.find((k) => passt(k) && gueltig(zwilling(k.idx)) && seite(zwilling(k.idx)) === seite(k.idx));
    // gibt es keinen Ablenker-Zwilling, auch keinen Zwilling der Lösung: sonst wäre ein Zwillingspaar zu oft richtig
    const muster: "beide" | "loesung" | "ablenker" | "keins" = !mitZwilling ? "keins" : z.pick(["beide", "loesung", "ablenker"] as const);
    const belegt = new Set<number>([buchstabe(d1)]);
    if (muster === "beide" || muster === "loesung") ablenker.push(oktave);
    if (mitZwilling && (muster === "beide" || muster === "ablenker")) {
      ablenker.push(mitZwilling, { ...mitZwilling, idx: zwilling(mitZwilling.idx), hinweis: mitZwilling.zw });
      belegt.add(buchstabe(mitZwilling.idx));
    }
    for (const k of reihenfolge) {
      if (ablenker.length === 3) break;
      if (!passt(k) || belegt.has(buchstabe(k.idx))) continue;
      ablenker.push(k);
      belegt.add(buchstabe(k.idx));
    }
  }
  const text = (idx: number) => (stufe === 3 ? tonName(ausDiatonisch(idx)) : ausDiatonisch(idx).stamm);
  const { optionen, richtig } = mischeOptionen(z, { text: text(d1) }, ablenker.map((a) => ({ text: text(a.idx), hinweis: a.hinweis, fehlercode: a.fehlercode })));
  const reihe = buchstabenReihe(d0, d1);
  const name = zahlName(zahl);
  const startName = stufe === 3 ? tonName(start) : start.stamm;
  return {
    id: TON_ID,
    seed,
    format: "S",
    ...kopf(ORT_ZAEHLEN),
    titel: "Intervall: Welcher Ton?",
    auftrag: `${stufe === 3 ? "Welcher Ton ist gemeint?" : "Welcher Buchstabe ist gemeint?"}${ZUSATZ_BUCHSTABEN}`,
    tipps: [
      "Grobbestimmung: Zähle Stammtöne von dem genannten Ton aus. Er zählt mit, er ist die 1.",
      "Sag die Buchstaben der Reihe nach: c d e f g a h c. Aufwärts gehst du in der Reihe nach rechts, abwärts nach links.",
      `Gesucht ist die ${zahl}. Stelle, von ${startName} aus gezählt, ${abwaerts ? "abwärts" : "aufwärts"}.`,
    ],
    erklaerung: `Eine ${name} ${abwaerts ? "unter" : "über"} ${startName}: Zähle ${reihe}. Der ${zahl}. Ton ist ${stufe === 3 ? tonName(ziel) : ziel.stamm}.`,
    reiz: { art: "text", text: `Eine ${name} ${abwaerts ? "unter" : "über"} ${startName}` },
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Intervall auf der Klaviatur zählen

const KLAVIATUR_ID = "mu6-intervall-klaviatur";

function weisseTasten(von: number, bis: number): number[] {
  const l: number[] = [];
  for (let m = von; m <= bis; m++) if (!istSchwarz(m)) l.push(m);
  return l;
}

function klaviaturAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const von = 60;
  const bis = stufe === 1 ? 72 : 83;
  const w = weisseTasten(von, bis);
  const paare: [number, number][] = [];
  const rang = ziehRang(z);
  for (let i = 0; i < w.length; i++) {
    for (let j = i + 1; j < w.length; j++) {
      const zahl = j - i + 1;
      if (zahl > (stufe === 1 ? 5 : 8) || !rangMoeglich(zahl, rang)) continue;
      const tritonus = istTritonusPaar(tonAusMidi(w[i]), tonAusMidi(w[j]));
      if (stufe < 3 && tritonus) continue;
      if (stufe === 3 && w[j] - w[i] - (j - i) < 2) continue;
      paare.push([w[i], w[j]]);
    }
  }
  const [a, b] = z.pick(paare);
  const zahl = w.indexOf(b) - w.indexOf(a) + 1;
  const gesamt = b - a + 1;
  const schwarzDazwischen = b - a > zahl - 1;
  const ds = zahlAblenker(z, zahl, rang, {
    minus: ZU_FRUEH_TASTEN,
    plus: ZU_WEIT_TASTEN,
    geraten: "Zähle noch einmal, beide markierten Tasten gehören dazu.",
  });
  // alle Tasten gezählt: ersetzt nur einen Ablenker über der Lösung mit derselben Parität, Rang und Paritätsregel bleiben
  if (schwarzDazwischen) ersetzeAblenker(z, zahl, ds, { zahl: gesamt, fehlercode: "tasten-statt-toene", hinweis: "Für die Zahl zählen nur die weißen Tasten. Sie tragen die Namen c d e f g a h." });
  const { optionen, richtig } = optionenAusZahlen(z, zahl, ds);
  const dazwischen = zahl - 2;
  const wieviele = dazwischen === 0 ? "liegt keine weiße Taste" : dazwischen === 1 ? "liegt eine weiße Taste" : `liegen ${dazwischen} weiße Tasten`;
  return {
    id: KLAVIATUR_ID,
    seed,
    format: "S",
    ...kopf(ORT_ZAEHLEN),
    titel: "Intervall auf der Klaviatur zählen",
    auftrag: `Welches Intervall liegt zwischen den markierten Tasten?${ZUSATZ_TASTEN}`,
    tipps: [
      "Grobbestimmung: Für die Zahl zählst du die Stammtöne, das sind die weißen Tasten. Die beiden markierten Tasten zählen mit.",
      "Beginne bei der linken markierten Taste als 1 und zähle weiße Taste für weiße Taste nach rechts bis zur anderen markierten Taste.",
      `Zwischen den markierten Tasten ${wieviele}. Die beiden markierten Tasten zählen mit.`,
    ],
    erklaerung: `Von der linken zur rechten markierten Taste sind es ${zahl} weiße Tasten, beide mitgezählt. Das ist eine ${zahlName(zahl)}. Schwarze Tasten zählen für die Zahl nicht mit.`,
    reiz: { art: "klaviatur", von, bis, markiert: [a, b] },
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- 3.2 Intervall im Notensystem

const NOTENBILD_ID = "mu6-intervall-notenbild";

function notenbildAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const [pVon, pBis] = stufe === 3 ? [-2, 10] : [0, 8];
  const zahlen = stufe === 1 ? [2, 3, 4, 5] : [1, 2, 3, 4, 5, 6, 7, 8];
  let schluessel: Schluessel = "violin";
  let paar: Paar = { u: tonAn(0, "violin"), o: tonAn(1, "violin") };
  const rang = ziehRang(z);
  for (let versuch = 0; ; versuch++) {
    if (versuch > 200) throw new Error("notenbild: kein Paar gefunden");
    schluessel = stufe === 1 ? "violin" : z.pick(["violin", "bass"] as const);
    const zahl = z.pick(zahlen);
    if (zahl > pBis - pVon + 1 || !rangMoeglich(zahl, rang)) continue;
    const p0 = z.int(pVon, pBis - zahl + 1);
    const u0 = tonAn(p0, schluessel);
    const o0 = tonAn(p0 + zahl - 1, schluessel);
    let u = u0;
    let o = o0;
    if (stufe === 3 && zahl > 1) {
      const vz: Vorzeichen = z.next() < 0.5 ? 1 : -1;
      if (z.next() < 0.5) u = { ...u0, vz };
      else o = { ...o0, vz };
      if (!gebraeuchlich(u) || !gebraeuchlich(o)) continue;
    }
    if (stufe < 3 && istTritonusPaar(u, o)) continue;
    paar = { u, o };
    break;
  }
  const zahl = zahlVon(paar.u, paar.o);
  const mitVz = paar.u.vz !== 0 || paar.o.vz !== 0;
  const hoehereLinks = stufe === 3 && zahl > 1 && z.next() < 0.5;
  const pu = positionVon(paar.u, schluessel);
  const po = positionVon(paar.o, schluessel);
  const ds = zahlAblenker(
    z,
    zahl,
    rang,
    {
      minus: ZU_FRUEH_NOTEN,
      plus: ZU_WEIT_NOTEN,
      vorzeichen: "Das Vorzeichen zählt nicht als eigener Schritt. Gezählt werden nur Linien und Zwischenräume.",
      geraten: "Zähle noch einmal Platz für Platz, beide Noten zählen mit.",
    },
    { vorzeichen: mitVz },
  );
  const { optionen, richtig } = optionenAusZahlen(z, zahl, ds);
  return {
    id: NOTENBILD_ID,
    seed,
    format: "S",
    ...kopf(ORT_NOTENBILD),
    titel: "Intervall im Notensystem",
    auftrag: `Welches Intervall zeigen die beiden Noten?${ZUSATZ_NOTEN}`,
    tipps: [
      "Grobbestimmung: Zähle die Stammtöne, also Linien und Zwischenräume, von der unteren zur oberen Note. Der erste und der letzte Ton zählen mit.",
      "Zähle Linie, Zwischenraum, Linie, … und sprich die Zahlen laut mit: 1, 2, 3, … Die untere Note ist die 1.",
      `Die untere Note liegt ${lageText(pu)}, die obere ${lageText(po)}. Zähle von unten nach oben.`,
    ],
    erklaerung: `Von der unteren zur oberen Note zählst du ${zahl} ${zahl === 1 ? "Platz" : "Plätze"}: ${platzFolge(pu, po)}. Das ist eine ${zahlName(zahl)}.${mitVz ? " Das Vorzeichen ändert die Zahl nicht." : ""}`,
    reiz: paarAnzeige(schluessel, paar, hoehereLinks),
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Intervall bilden: Note setzen

const BILDEN_ID = "mu6-intervall-bilden";

function bildenAufgabe(seed: number, stufe: Level): AufgabeN {
  const z = zufall(seed);
  const [pVon, pBis] = stufe === 3 ? [-5, 13] : [-2, 10];
  let schluessel: Schluessel = "violin";
  let abwaerts = false;
  let p0 = 0;
  let zahl = 2;
  for (let versuch = 0; ; versuch++) {
    if (versuch > 300) throw new Error("bilden: kein Paar gefunden");
    schluessel = stufe === 1 ? "violin" : z.pick(["violin", "bass"] as const);
    zahl = stufe === 1 ? z.int(2, 5) : z.int(2, 8);
    abwaerts = stufe === 3 && z.next() < 0.5;
    p0 = stufe === 1 ? z.int(-2, 5) : z.int(stufe === 2 ? -2 : -5, stufe === 2 ? 8 : 13);
    const p1 = p0 + (abwaerts ? -1 : 1) * (zahl - 1);
    if (p1 < pVon || p1 > pBis) continue;
    if (istTritonusPaar(tonAn(p0, schluessel), tonAn(p1, schluessel))) continue;
    break;
  }
  const dir = abwaerts ? -1 : 1;
  const p1 = p0 + dir * (zahl - 1);
  const grund = tonAn(p0, schluessel);
  const ziel = tonAn(p1, schluessel);
  const zuWeit = "Diese Note liegt zu weit vom gezeigten Ton entfernt, du hast zu viele Plätze gezählt. Der gezeigte Ton ist die 1, zähle bis zur Zahl im Namen.";
  const zuNah = "Diese Note liegt zu nah am gezeigten Ton, du hast zu wenige Plätze gezählt. Der gezeigte Ton ist die 1, zähle bis zur Zahl im Namen.";
  const kandidaten: { pos: number; fehlercode: string; hinweis: string }[] = [
    { pos: p1 + dir, fehlercode: "grundton-nicht-mitgezaehlt", hinweis: "Zähle noch einmal von vorn. Der gezeigte Ton ist die 1, die gesuchte Note zählt auch." },
    { pos: p1 - dir, fehlercode: "zahl-geraten", hinweis: zuNah },
    { pos: p0 - dir * (zahl - 1), fehlercode: "richtung-falsch", hinweis: RICHTUNG_NOTEN },
    ...(zahl === 8 ? [{ pos: p1 + 7 * dir, fehlercode: "oktave-falsch", hinweis: `Der Buchstabe passt, aber die Note steht eine Oktave zu ${dir > 0 ? "hoch" : "tief"}. Zähle nur acht Plätze.` }] : []),
    { pos: p1 + 2 * dir, fehlercode: "zahl-geraten", hinweis: zuWeit },
    { pos: p1 - 2 * dir, fehlercode: "zahl-geraten", hinweis: zuNah },
    { pos: p1 + 3 * dir, fehlercode: "zahl-geraten", hinweis: zuWeit },
  ];
  const falsch: FalschTon[] = [];
  for (const k of kandidaten) {
    if (k.pos < pVon || k.pos > pBis || k.pos === p0 || k.pos === p1 || falsch.some((f) => f.ton.stamm === tonAn(k.pos, schluessel).stamm && f.ton.oktave === tonAn(k.pos, schluessel).oktave)) continue;
    falsch.push({ ton: tonAn(k.pos, schluessel), fehlercode: k.fehlercode, hinweis: k.hinweis });
    if (falsch.length === 4) break;
  }
  const name = zahlName(zahl);
  return {
    id: BILDEN_ID,
    seed,
    format: "N",
    ...kopf(ORT_NOTENBILD),
    titel: "Intervall bilden: Note setzen",
    auftrag: `Setze die Note, die eine ${name} ${abwaerts ? "unter" : "über"} der gezeigten Note liegt. Vorzeichen brauchst du hier nicht.`,
    tipps: [
      "Zähle Stammtöne: Der gezeigte Ton zählt mit, er ist die 1. Zähle von ihm aus Linie, Zwischenraum, Linie, … weiter.",
      "Jede Linie und jeder Zwischenraum ist ein Schritt. Zähle bis zur Zahl im Namen des Intervalls und setze die Note auf diesen Platz.",
      `Die gesuchte Note liegt ${lageText(p1)}.`,
    ],
    erklaerung: `Der gezeigte Ton ist die 1. Eine ${name} hat ${zahl} Töne, also zählst du bis ${zahl}. Die Note steht ${lageText(p1)}: das ist ${tonName(ziel)}.`,
    schluessel,
    ziel,
    gegeben: [grund],
    falsch,
  };
}

// ---------------------------------------------------------------- Intervall bilden: Taste tippen

const TASTE_ID = "mu6-intervall-taste";

function tasteAufgabe(seed: number, stufe: Level): AufgabeK {
  const z = zufall(seed);
  const von = 60;
  const bis = stufe === 1 ? 72 : 83;
  const w = weisseTasten(von, bis);
  const aufgaben: { gi: number; zi: number }[] = [];
  for (let gi = 0; gi < w.length; gi++) {
    for (let zahl = stufe === 3 ? 4 : 2; zahl <= (stufe === 1 ? 5 : 8); zahl++) {
      for (const dir of stufe === 3 ? [1, -1] : [1]) {
        const zi = gi + dir * (zahl - 1);
        if (zi < 0 || zi >= w.length) continue;
        if (istTritonusPaar(tonAusMidi(w[gi]), tonAusMidi(w[zi]))) continue;
        aufgaben.push({ gi, zi });
      }
    }
  }
  const { gi, zi } = z.pick(aufgaben);
  const dir = zi > gi ? 1 : -1;
  const zahl = Math.abs(zi - gi) + 1;
  const grund = w[gi];
  const ziel = w[zi];
  const weiss = (i: number): number | null => (i >= 0 && i < w.length ? w[i] : null);
  const zuWeit = "Diese Taste liegt zu weit von der markierten entfernt, du hast zu viele weiße Tasten gezählt. Die markierte Taste ist die 1, zähle bis zur Zahl im Namen.";
  const zuNah = "Diese Taste liegt zu nah an der markierten, du hast zu wenige weiße Tasten gezählt. Die markierte Taste ist die 1, zähle bis zur Zahl im Namen.";
  const kandidaten: { taste: number | null; fehlercode: string; hinweis: string }[] = [
    { taste: grund + dir * (zahl - 1), fehlercode: "tasten-statt-toene", hinweis: "Für die Zahl zählen nur die weißen Tasten." },
    { taste: weiss(gi - dir * (zahl - 1)), fehlercode: "richtung-falsch", hinweis: RICHTUNG_TASTEN },
    { taste: weiss(zi + dir), fehlercode: "grundton-nicht-mitgezaehlt", hinweis: "Zähle noch einmal von vorn. Die markierte Taste ist die 1, die gesuchte Taste zählt auch." },
    { taste: weiss(zi - dir), fehlercode: "zahl-geraten", hinweis: zuNah },
    { taste: weiss(zi + 2 * dir), fehlercode: "zahl-geraten", hinweis: zuWeit },
    { taste: weiss(zi - 2 * dir), fehlercode: "zahl-geraten", hinweis: zuNah },
  ];
  const falsch: FalschTaste[] = [];
  for (const k of kandidaten) {
    if (k.taste === null || k.taste < von || k.taste > bis || k.taste === grund || k.taste === ziel || falsch.some((f) => f.taste === k.taste)) continue;
    falsch.push({ taste: k.taste, fehlercode: k.fehlercode, hinweis: k.hinweis });
  }
  const name = zahlName(zahl);
  const grundTon = tonAusMidi(grund);
  const reihe = buchstabenReihe(diatonisch(grundTon), diatonisch(tonAusMidi(ziel)));
  return {
    id: TASTE_ID,
    seed,
    format: "K",
    ...kopf(ORT_NOTENBILD),
    titel: "Intervall bilden: Taste tippen",
    auftrag: "Tippe die gesuchte weiße Taste.",
    tipps: [
      "Zähle Stammtöne, also weiße Tasten: Die markierte Taste zählt mit, sie ist die 1. Schwarze Tasten sind hier nie das Ziel.",
      "Gehe von der markierten Taste nach rechts (höher) oder links (tiefer). Jede weiße Taste ist ein Schritt, schwarze überspringst du.",
      `Gesucht ist die ${zahl}. weiße Taste, von der markierten aus gezählt.`,
    ],
    erklaerung: `Eine ${name} bedeutet ${zahl} Töne. Von ${tonName(grundTon)} zählst du ${reihe}. Die Taste heißt ${tonName(tonAusMidi(ziel))}. Schwarze Tasten überspringst du.`,
    reiz: { art: "text", text: `Eine ${name} ${dir > 0 ? "über" : "unter"} ${tonName(grundTon)}` },
    von,
    bis,
    ziel,
    vorgabe: [grund],
    namen: orientierung(von, bis, [ziel]),
    falsch,
  };
}

// ---------------------------------------------------------------- Welches Paar passt? (Zahl)

const GLEICH_ID = "mu6-intervall-gleich";

function gleichAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const schluessel: readonly Schluessel[] = stufe === 1 ? ["violin"] : ["violin", "bass"];
  const [von, bis] = stufe === 3 ? [-2, 10] : [0, 8];
  const mitVz = stufe === 3;
  for (let versuch = 0; versuch < 300; versuch++) {
    const zahl = stufe === 1 ? z.int(2, 6) : z.int(2, 7);
    const gSchl = z.pick(schluessel);
    const gezeigt = baueIntervallPaar(z, { zahl, schluessel: gSchl, lage: z.int(0, 1) as 0 | 1, vorzeichen: mitVz ? z.next() < 0.5 : false, von, bis });
    if (!gezeigt) continue;
    // Zahlen der beiden Ablenker: Stufe 1 mindestens zwei Zahlen Abstand, danach plus oder minus 1 und plus oder minus 2 (nur 2 bis 8)
    const gueltig = (n: number) => n >= 2 && n <= 8;
    let a1: { zahl: number; code: string };
    let a2: { zahl: number; code: string };
    if (stufe === 1) {
      const zwei = z.mischen([2, -2]).map((d) => zahl + d).find(gueltig);
      const drei = z.mischen([3, -3]).map((d) => zahl + d).find(gueltig);
      if (zwei === undefined || drei === undefined) continue;
      a1 = { zahl: zwei, code: "zahl-geraten" };
      a2 = { zahl: drei, code: "zahl-geraten" };
    } else {
      const eins = z.mischen([1, -1]).map((d) => zahl + d).find(gueltig);
      const zwei = z.mischen([2, -2]).map((d) => zahl + d).find(gueltig);
      if (eins === undefined || zwei === undefined) continue;
      a1 = { zahl: eins, code: eins > zahl ? "zu-weit-gezaehlt" : "grundton-nicht-mitgezaehlt" };
      a2 = { zahl: zwei, code: "zahl-geraten" };
    }
    let optionen;
    try {
      optionen = ziehePaarOptionen(z, [{ zahl }, { zahl: a1.zahl }, { zahl: a2.zahl }], { schluessel, von, bis, vorzeichen: mitVz, gezeigt: { schluessel: gSchl, paar: gezeigt } });
    } catch {
      continue;
    }
    const codes = [undefined, a1.code, a2.code];
    const zahlen = [zahl, a1.zahl, a2.zahl];
    const mit: Omit<Option, "id">[] = optionen.map((o, i) => ({
      anzeige: paarAnzeige(o.schluessel, o.paar) as Anzeige,
      text: paarText(o.paar),
      ...(i === 0 ? {} : { fehlercode: codes[i], hinweis: `Dieses Paar ist eine ${zahlName(zahlen[i])} und zählt ${zahlen[i] > zahl ? "mehr" : "weniger"} Töne als das gezeigte. Zähle noch einmal, beide Töne zählen mit.` }),
    }));
    const { optionen: opts, richtig } = mischeOptionen(z, mit[0], mit.slice(1));
    const name = zahlName(zahl);
    return {
      id: GLEICH_ID,
      seed,
      format: "S",
      ...kopf(ORT_NOTENBILD),
      titel: "Welches Paar passt? (Zahl)",
      auftrag: "Welches Notenpaar hat dieselbe Zahl wie das gezeigte?",
      tipps: [
        "Bestimme zuerst, welches Intervall das gezeigte Paar ist.",
        "Prüfe jedes Paar mit demselben Verfahren: Stammtöne zählen, also Linien und Zwischenräume. Der erste und der letzte Ton zählen mit.",
        `Das gezeigte Paar ist eine ${name}, das sind ${zahl} Töne. Suche das Paar, bei dem du auch ${zahl} Töne zählst.`,
      ],
      erklaerung: `Das gezeigte Paar ist eine ${name}. Beim richtigen Paar zählst du ebenfalls ${zahl} Töne. Es kommt nicht darauf an, wo im System die Noten stehen, nur auf die Zahl.`,
      reiz: paarAnzeige(gSchl, gezeigt),
      optionen: opts,
      richtig,
    };
  }
  throw new Error("gleich: keine Aufgabe gefunden");
}

// ---------------------------------------------------------------- Einträge

export const JG6_3_EINTRAEGE: Katalogeintrag[] = [
  eintrag(ORT_ZAEHLEN, {
    id: ZAEHLEN_ID,
    format: "S",
    titel: "Intervalle zählen",
    beschreibung: "Aus den gezählten Buchstaben den Intervallnamen ableiten.",
    stufen: { 1: "Zwei Buchstaben, Sekunde bis Quinte aufwärts.", 2: "Mit Oktavstrichen, Prime bis Oktave aufwärts.", 3: "Auch abwärts, über die Oktavgrenze, Töne mit Vorzeichen." },
    generator: zaehlenAufgabe,
  }),
  eintrag(ORT_ZAEHLEN, {
    id: TON_ID,
    format: "S",
    titel: "Intervall: Welcher Ton?",
    beschreibung: "Den Buchstaben finden, der ein genanntes Intervall über oder unter einem Ton liegt.",
    stufen: { 1: "Aufwärts, Sekunde bis Quinte.", 2: "Aufwärts, Sekunde bis Septime.", 3: "Auch abwärts, mit Oktavstrichen." },
    generator: tonAufgabe,
  }),
  eintrag(ORT_ZAEHLEN, {
    id: KLAVIATUR_ID,
    format: "S",
    titel: "Intervall auf der Klaviatur zählen",
    beschreibung: "Das Intervall zwischen zwei markierten weißen Tasten bestimmen.",
    stufen: { 1: "Eine Oktave, Sekunde bis Quinte.", 2: "Zwei Oktaven, Sekunde bis Oktave.", 3: "Nur Paare mit mindestens zwei schwarzen Tasten dazwischen." },
    generator: klaviaturAufgabe,
  }),
  eintrag(ORT_NOTENBILD, {
    id: NOTENBILD_ID,
    format: "S",
    titel: "Intervall im Notensystem",
    beschreibung: "Das Intervall zwischen zwei Noten durch Zählen von Linien und Zwischenräumen bestimmen.",
    stufen: { 1: "Violinschlüssel, Sekunde bis Quinte.", 2: "Violin- und Bassschlüssel, Prime bis Oktave.", 3: "Mit Hilfslinien und Vorzeichen, auch die höhere Note links." },
    generator: notenbildAufgabe,
  }),
  eintrag(ORT_NOTENBILD, {
    id: BILDEN_ID,
    format: "N",
    titel: "Intervall bilden: Note setzen",
    beschreibung: "Über oder unter einem gezeigten Ton die Note setzen, die ein genanntes Intervall bildet.",
    stufen: { 1: "Violinschlüssel, aufwärts, Sekunde bis Quinte.", 2: "Violin- und Bassschlüssel, Sekunde bis Oktave.", 3: "Auch abwärts, mit Hilfslinien." },
    generator: bildenAufgabe,
  }),
  eintrag(ORT_NOTENBILD, {
    id: TASTE_ID,
    format: "K",
    titel: "Intervall bilden: Taste tippen",
    beschreibung: "Die weiße Taste tippen, die ein genanntes Intervall über oder unter einer markierten Taste bildet.",
    stufen: { 1: "Eine Oktave, aufwärts, Sekunde bis Quinte.", 2: "Zwei Oktaven, aufwärts, bis zur Oktave.", 3: "Zwei Oktaven, auch abwärts, ab der Quarte." },
    generator: tasteAufgabe,
  }),
  eintrag(ORT_NOTENBILD, {
    id: GLEICH_ID,
    format: "S",
    titel: "Welches Paar passt? (Zahl)",
    beschreibung: "Unter drei Notenpaaren das mit demselben Intervall wie das gezeigte erkennen.",
    stufen: { 1: "Sekunde bis Sexte, Violinschlüssel.", 2: "Sekunde bis Septime, beide Schlüssel.", 3: "Mit Hilfslinien und Vorzeichen." },
    generator: gleichAufgabe,
  }),
];
