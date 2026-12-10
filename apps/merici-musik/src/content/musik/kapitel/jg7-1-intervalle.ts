/**
 * Jahrgang 7, Kapitel 1 „Intervalle genau bestimmen“: Halbtonschritte und Intervallnamen (Zahl und Art), Intervalle bestimmen,
 * vergleichen, bilden und umkehren. Namen nach der Tabelle: Prime 0, kleine Sekunde 1, große Sekunde 2, kleine Terz 3, große Terz 4,
 * reine Quarte 5, Tritonus 6, reine Quinte 7, kleine Sexte 8, große Sexte 9, kleine Septime 10, große Septime 11, reine Oktave 12.
 * Übungs-ids stehen als String-Literal in dieser Datei (der Selbsttest ordnet so zu).
 */
import { ausDiatonisch, diatonisch, istSchwarz, midi, positionVon, tonAn, tonAusMidi, tonName, type Schluessel, type Ton } from "@schule/noten/src/tonhoehe";
import { INTERVALLE, halbtoeneVon, intervallVon, istTritonusPaar, tonUeber, umkehrung, zahlVon, type IntervallEintrag } from "@schule/noten/src/intervall";
import { enharmonisch, gebraeuchlich } from "@schule/noten/src/tonleiter";
import type { Level } from "../../types";
import type { Anzeige, AufgabeC, AufgabeK, AufgabeN, AufgabeS, AufgabeZ, FalschPaar, FalschTaste, FalschTon, Option, Schritt } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { bauePaare, type PaarEntwurf } from "../zuordnen-bau";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf, mischeOptionen, orientierung } from "./hilfen";
import {
  RICHTUNG_NOTEN,
  RICHTUNG_TASTEN,
  baueIntervallPaar,
  eintragZuHalbtoenen,
  grossAnfang,
  hatVorzeichen,
  hsText,
  mitArtikel,
  nm,
  namenAblenker,
  namenAblenkerGemischt,
  namenHinweis,
  paarAnzeige,
  paarText,
  tabelleEintrag,
  tabelleZurZahl,
  waehleZahlenRang,
  zahlAblenker,
  zahlName,
  ziehePaarOptionen,
  ziehRang,
  rangMoeglich,
  type NamenAblenker,
  type ZahlRang,
  type Paar,
} from "./intervall-optionen";

export const ORT_HALBTONSCHRITTE = "jg7-1-1";
export const ORT_VERGLEICHEN = "jg7-1-2";

/** Intervalle ohne Prime */
const OHNE_PRIME = INTERVALLE.filter((x) => x.halbtoene >= 1);
const OHNE_PRIME_TRITONUS = OHNE_PRIME.filter((x) => x.art !== "tritonus");
const BASIS_NAMEN = ["kleine Sekunde", "große Sekunde", "kleine Terz", "große Terz", "reine Quarte", "reine Quinte", "reine Oktave"].map(tabelleEintrag);

/** „der Tritonus“, „eine große Terz“ (Satzende: das ist …) */
const bestimmt = (name: string) => (name === "Tritonus" ? "der Tritonus" : `eine ${name}`);
const dativ = (name: string) => (name === "Tritonus" ? "einem Tritonus" : `einer ${name.replace(/^(große|kleine|reine) /, (m) => `${m.slice(0, -2)}en `)}`);
const tastenText = (n: number) => `${n} ${n === 1 ? "Taste" : "Tasten"}`;
const ueberUnter = (dir: 1 | -1) => (dir === 1 ? "über" : "unter");

const NAMEN_OPTIONEN = (rng: Zufall, e: IntervallEintrag, zahl: number, k: { objekt: "Noten" | "Tasten"; vorzeichen?: boolean; ohneTritonus?: boolean }, plusVorzeichen = false) => {
  const ds: NamenAblenker[] = namenAblenkerGemischt(rng, e, zahl, k.ohneTritonus).map((d) => (plusVorzeichen && d.fehlercode === "zu-weit-gezaehlt" ? { ...d, fehlercode: "vorzeichen-als-schritt" } : d));
  return mischeOptionen(
    rng,
    { text: e.name },
    ds.map((d) => ({ text: d.eintrag.name, hinweis: namenHinweis(d, { ...k, zahl }), fehlercode: d.fehlercode })),
  );
};

// ---------------------------------------------------------------- 1.1 Halbtonschritte und Namen (Zuordnen)

const HALBTOENE_ID = "mu7-intervall-halbtoene";

/** Mehrzahl des Zahlnamens: Terzen, Sekunden, Septimen */
const mehrzahl = (zahl: number) => {
  const n = zahlName(zahl);
  return n.endsWith("e") ? `${n}n` : `${n}en`;
};
/**
 * Hinweise beim Zuordnen: höchstens zwei Sätze, nennen den Denkfehler und den nächsten Schritt, aber keine Richtung
 * („kleinere Zahl“), die nur eine Karte übrig lässt, und keine Karte außerhalb des eigenen Paares.
 */
const KG_HINWEIS = (zahl: number) => `Klein und groß hast du vertauscht. Zähle an der Klaviatur nach, welche der beiden ${mehrzahl(zahl)} mehr Tasten überspringt.`;
const REIN_HINWEIS = "Reine Intervalle haben keine kleine oder große Form. Zähle von c aus an der Klaviatur nach, wie viele Halbtonschritte es sind.";
const TRITONUS_HINWEIS = "Der Tritonus liegt zwischen den reinen Intervallen Quarte und Quinte. Zähle an der Klaviatur Taste für Taste von c bis fis.";
const GERATEN_HINWEIS = "Diese Zahl gehört zu einem anderen Intervall. Überlege zuerst, ob es rein, groß oder klein ist, und zähle dann an der Klaviatur nach.";

/** „Terz 3 oder 4, Quinte 7“: die möglichen Halbtonzahlen zu den Zahlen der gewählten Intervalle (ohne Zuordnung zur Art) */
function moeglichkeiten(namen: readonly IntervallEintrag[]): string {
  const zahlen = [...new Set(namen.map((e) => (e.art === "tritonus" ? 0 : e.zahl)))].sort((a, b) => a - b);
  return zahlen
    .map((n) => {
      if (n === 0) return "Tritonus 6";
      const hs = INTERVALLE.filter((x) => x.zahl === n && x.art !== "tritonus").map((x) => x.halbtoene).sort((a, b) => a - b);
      return `${zahlName(n)} ${hs.join(" oder ")}`;
    })
    .join(", ");
}

function halbtoeneAufgabe(seed: number, stufe: Level): AufgabeZ {
  const z = zufall(seed);
  const pool = stufe === 1 ? BASIS_NAMEN : OHNE_PRIME;
  const n = stufe === 1 ? 3 : 4;
  const umgekehrt = stufe >= 2 && z.next() < 0.5;
  let namen: IntervallEintrag[] = [];
  for (let v = 0; v < 100; v++) {
    namen = z.auswahl(pool, n);
    if (stufe === 3 && !namen.some((a, i) => namen.some((b, j) => i < j && a.zahl === b.zahl))) continue;
    break;
  }
  namen = z.mischen(namen);
  const gewaehltH = namen.map((e) => e.halbtoene);
  const nZusatz = stufe === 3 ? 2 : 1;
  // überzählige rechte Karten: Werte, die nicht Lösung sind; bevorzugt die Zahl im Namen als Halbtonzahl
  let extras: IntervallEintrag[] = [];
  if (!umgekehrt) {
    const zahlenWerte = z.mischen([...new Set(namen.map((e) => e.zahl))]).filter((v) => !gewaehltH.includes(v));
    const rest = z.mischen(OHNE_PRIME.map((e) => e.halbtoene)).filter((v) => !gewaehltH.includes(v) && !zahlenWerte.includes(v));
    extras = [...zahlenWerte, ...rest].slice(0, nZusatz).map((h) => eintragZuHalbtoenen(h));
  } else {
    extras = z.auswahl(OHNE_PRIME.filter((e) => !namen.includes(e)), nZusatz);
  }
  const text = (t: string): Anzeige => ({ art: "text", text: t });
  const paare: PaarEntwurf[] = namen.map((e) =>
    umgekehrt
      ? { links: { anzeige: text(hsText(e.halbtoene)), text: hsText(e.halbtoene) }, rechts: { anzeige: text(e.name), text: e.name } }
      : { links: { anzeige: text(e.name), text: e.name }, rechts: { anzeige: text(hsText(e.halbtoene)), text: hsText(e.halbtoene) } },
  );
  const ueberzaehlig = extras.map((e) => (umgekehrt ? { anzeige: text(e.name), text: e.name } : { anzeige: text(hsText(e.halbtoene)), text: hsText(e.halbtoene) }));
  const karten = bauePaare(z, paare, ueberzaehlig);

  // gezielte Rückmeldung für jede falsche Fehlpaarung, Code nach Tabelle
  const falsch: FalschPaar[] = [];
  namen.forEach((e, i) => {
    const linksId = karten.links[i].id;
    for (const r of karten.rechts) {
      if (karten.loesung[linksId] === r.id) continue;
      let fehlercode = "zahl-geraten";
      let hinweis = "";
      if (!umgekehrt) {
        const v = Number(r.text.split(" ")[0]);
        hinweis = GERATEN_HINWEIS;
        const andere = INTERVALLE.find((x) => x.zahl === e.zahl && x.halbtoene === v && x.name !== e.name);
        if (e.art === "tritonus") {
          const gleich = eintragZuHalbtoenen(v);
          hinweis = TRITONUS_HINWEIS;
          fehlercode = gleich.art === "rein" || gleich.name === "reine Prime" ? "art-verwechselt" : "zahl-geraten";
        } else if (andere) {
          const rein = e.art === "rein" || andere.art === "rein" || andere.art === "tritonus";
          fehlercode = rein ? "art-verwechselt" : "klein-gross-verwechselt";
          hinweis = rein ? REIN_HINWEIS : KG_HINWEIS(e.zahl);
        } else if (v === e.zahl) {
          fehlercode = "zahl-statt-halbtoene";
          hinweis = "Diese Zahl zählt Töne im Namen, nicht Halbtonschritte. Zähle die Tasten, auch die schwarzen.";
        }
      } else {
        const loesungsName = e;
        const gewaehlt = tabelleEintrag(r.text);
        hinweis = `${grossAnfang(mitArtikel(gewaehlt.name))} hat nicht ${hsText(loesungsName.halbtoene)}. Gehe von c aus so viele Tasten nach rechts und zähle dann die Buchstaben bis dorthin.`;
        if (gewaehlt.art === "tritonus" || loesungsName.art === "tritonus") {
          fehlercode = "zahl-geraten";
          if (gewaehlt.art === "tritonus") hinweis = TRITONUS_HINWEIS;
        } else if (gewaehlt.zahl === loesungsName.zahl) {
          const rein = gewaehlt.art === "rein" || loesungsName.art === "rein";
          fehlercode = rein ? "art-verwechselt" : "klein-gross-verwechselt";
          hinweis = rein ? REIN_HINWEIS : KG_HINWEIS(gewaehlt.zahl);
        } else if (gewaehlt.zahl === loesungsName.halbtoene) {
          fehlercode = "zahl-statt-halbtoene";
          hinweis = "Die Zahl im Namen zählt Töne, nicht Halbtonschritte. Das ist nicht dasselbe.";
        }
      }
      falsch.push({ links: linksId, rechts: r.id, fehlercode, hinweis });
    }
  });
  const hinweise: Record<string, string> = {};
  for (const l of karten.links) {
    hinweise[l.id] = umgekehrt
      ? "Suche zu dieser Halbtonzahl den passenden Namen. Die Zahl im Namen zählt Töne, nicht Halbtonschritte."
      : "Zähle die Halbtonschritte dieses Intervalls: Jede Taste, auch die schwarze, ist ein Schritt.";
  }
  const nach = [...namen].sort((a, b) => a.halbtoene - b.halbtoene);
  return {
    id: HALBTOENE_ID,
    seed,
    format: "Z",
    ...kopf(ORT_HALBTONSCHRITTE),
    titel: "Halbtonschritte und Namen",
    auftrag: umgekehrt ? "Ordne jeder Zahl von Halbtonschritten das passende Intervall zu." : "Ordne jedem Intervall die Zahl seiner Halbtonschritte zu.",
    tipps: [
      "Ein Halbtonschritt geht von einer Taste zur direkt benachbarten, schwarze Tasten zählen mit.",
      "Rein sind Prime, Quarte, Quinte und Oktave. Bei Sekunde, Terz, Sexte und Septime ist das große Intervall immer einen Halbton größer als das kleine. Der Tritonus liegt genau zwischen reiner Quarte und reiner Quinte.",
      `Für deine Intervalle gilt: ${moeglichkeiten(namen)}. Bei zwei Möglichkeiten ist das kleine Intervall das mit der kleineren Zahl.`,
    ],
    erklaerung: `${nach.map((e) => `${e.name}: ${hsText(e.halbtoene)}`).join("; ")}. Die Zahl im Namen zählt Töne, die Halbtonschritte entscheiden über groß, klein und rein.`,
    links: karten.links,
    rechts: karten.rechts,
    loesung: karten.loesung,
    koepfe: umgekehrt ? ["Halbtonschritte", "Intervall"] : ["Intervall", "Halbtonschritte"],
    falsch,
    hinweise,
  };
}

// ---------------------------------------------------------------- Halbtonschritte auf der Klaviatur

const SCHRITTE_ID = "mu7-intervall-klaviatur-schritte";

/** Zahl-Ablenker für Halbtonschritte zwischen den Tasten a und b (Stufe 1 und 2), in der Reihenfolge der Bevorzugung */
function schritteKandidaten(z: Zufall, a: number, b: number): { wert: number; fehlercode: string; hinweis: string }[] {
  const h = b - a;
  // die Schritte von weißer zu weißer Taste, wenn schwarze Tasten dazwischen liegen
  let weisse = 0;
  let schwarzDazwischen = false;
  for (let m = a; m <= b; m++) {
    if (!istSchwarz(m)) weisse++;
    else if (m > a && m < b) schwarzDazwischen = true;
  }
  const kand: { wert: number; fehlercode: string; hinweis: string }[] = [];
  if (schwarzDazwischen) kand.push({ wert: weisse - 1, fehlercode: "schwarze-uebersprungen", hinweis: "Für Halbtonschritte zählt jede Taste, auch die schwarzen." });
  const plus = { wert: h + 1, fehlercode: "start-mitgezaehlt", hinweis: "Halbtonschritte sind die Schritte zwischen den Tasten. Die erste Taste ist der Start." };
  const minus = { wert: h - 1, fehlercode: "schritte-uebersprungen", hinweis: "Zähle noch einmal Schritt für Schritt. Der letzte Schritt landet auf der rechten markierten Taste." };
  const geraten = (wert: number) => ({ wert, fehlercode: "zahl-geraten", hinweis: `${wert > h ? "Das sind zu viele Halbtonschritte." : "Das sind zu wenige Halbtonschritte."} Zähle noch einmal Taste für Taste von der linken zur rechten markierten Taste.` });
  kand.push(...z.mischen([plus, minus, geraten(h + 2), geraten(h - 2)]), geraten(h + 3), geraten(h - 3), geraten(h + 4), geraten(h - 4));
  return kand;
}

function schritteAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const von = 60;
  const bis = stufe === 3 ? 83 : 72;
  const paare: [number, number][] = [];
  for (let a = von; a <= bis; a++) {
    for (let b = a + 1; b <= bis; b++) {
      if (stufe === 1 && (istSchwarz(a) || istSchwarz(b) || b - a > 5)) continue;
      if (stufe === 3 && (istSchwarz(a) || istSchwarz(b) || b - a > 12)) continue;
      paare.push([a, b]);
    }
  }
  // Stufe 1 und 2: Rang der Lösung unter den Zahlen gleichverteilt; passt er nicht zum Paar, ein anderes Paar ziehen
  const rang = stufe < 3 ? ziehRang(z) : 0;
  let a = 0;
  let b = 0;
  let ds: { wert: number; fehlercode: string; hinweis: string }[] | null = null;
  for (let v = 0; v < 200 && !ds; v++) {
    [a, b] = z.pick(paare);
    if (stufe === 3) break;
    ds = waehleZahlenRang(schritteKandidaten(z, a, b), b - a, 1, 12, rang);
  }
  if (stufe < 3 && !ds) throw new Error("klaviatur-schritte: keine Aufgabe gefunden");
  const h = b - a;
  const dazwischen = h - 1;
  const wieviele = dazwischen === 0 ? "liegt keine Taste" : dazwischen === 1 ? "liegt eine Taste" : `liegen ${dazwischen} Tasten`;
  const reiz: Anzeige = { art: "klaviatur", von, bis, markiert: [a, b] };
  if (stufe === 3) {
    const u = tonAusMidi(a);
    const o = tonAusMidi(b);
    const e = intervallVon(u, o)!;
    const zahl = zahlVon(u, o);
    const { optionen, richtig } = NAMEN_OPTIONEN(z, e, zahl, { objekt: "Tasten" });
    return {
      id: SCHRITTE_ID,
      seed,
      format: "S",
      ...kopf(ORT_HALBTONSCHRITTE),
      titel: "Halbtonschritte auf der Klaviatur",
      auftrag: "Welches Intervall liegt zwischen den markierten Tasten? Zähle erst die Töne, dann die Halbtonschritte.",
      tipps: [
        "Der Name hat zwei Teile: Die Grobbestimmung gibt die Zahl (Stammtöne zählen), die Feinbestimmung die Art (Halbtonschritte zählen).",
        "Stammtöne zählen: die weißen Tasten von der linken zur rechten markierten Taste, beide zählen mit. Halbtonschritte zählen: Taste für Taste, auch die schwarzen. Die linke Taste ist der Start und zählt nicht.",
        "Zähle zuerst die weißen Tasten, dann die Halbtonschritte. Welcher Name mit dieser Zahl passt zu den Halbtonschritten?",
      ],
      erklaerung: `Du zählst ${zahl} weiße Tasten, das ist die Zahl, und ${hsText(h)}. Das ist ${bestimmt(e.name)}.`,
      reiz,
      optionen,
      richtig,
    };
  }
  const { optionen, richtig } = mischeOptionen(z, { text: String(h) }, ds!.map((d) => ({ text: String(d.wert), hinweis: d.hinweis, fehlercode: d.fehlercode })));
  const weissPaar = !istSchwarz(a) && !istSchwarz(b);
  const e = weissPaar ? intervallVon(tonAusMidi(a), tonAusMidi(b)) : null;
  return {
    id: SCHRITTE_ID,
    seed,
    format: "S",
    ...kopf(ORT_HALBTONSCHRITTE),
    titel: "Halbtonschritte auf der Klaviatur",
    auftrag: "Wie viele Halbtonschritte liegen zwischen den markierten Tasten?",
    tipps: [
      "Feinbestimmung: Halbtonschritte zählen, der erste Ton zählt nicht. Ein Halbtonschritt geht von einer Taste zur direkt benachbarten, schwarze Tasten zählen mit.",
      "Beginne bei der linken markierten Taste: Sie ist der Start und zählt nicht. Jede weitere Taste ist ein Schritt, bis du bei der rechten markierten bist.",
      `Zwischen den markierten Tasten ${wieviele}. Zähle auch den Schritt auf die rechte markierte Taste dazu.`,
    ],
    erklaerung: `Von der linken zur rechten markierten Taste sind es ${hsText(h)}${e ? `, das ist ${bestimmt(e.name)}` : ""}.`,
    reiz,
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Halbtonschritte im Notenbild

const NOTENBILD_ID = "mu7-halbtonschritte-notenbild";

/** Zahl der Halbtonstellen (e–f, h–c) unter den Buchstabenschritten von unten nach oben */
function halbtonStellenZahl(u: Ton, o: Ton): number {
  let n = 0;
  for (let d = diatonisch(u); d < diatonisch(o); d++) {
    const a = ["c", "d", "e", "f", "g", "a", "h"][((d % 7) + 7) % 7];
    if (a === "e" || a === "h") n++;
  }
  return n;
}

/** Hinweis „Vorzeichen falsch herum“ passend zu dem Zeichen, das im Paar wirklich steht */
function falschHerumHinweis({ u, o }: Paar): string {
  if (u.vz !== 0 && o.vz !== 0) return "Prüfe bei jeder Note, ob ihr Vorzeichen den Ton höher oder tiefer macht. Davon hängt ab, ob der Abstand größer oder kleiner wird.";
  const vz = u.vz !== 0 ? u.vz : o.vz;
  const zeichen = vz > 0 ? "ein Kreuz" : "ein b";
  const [unten, oben] = vz > 0 ? ["kleiner", "größer"] : ["größer", "kleiner"];
  return `Prüfe, an welcher Note ${zeichen} steht. ${zeichen === "ein Kreuz" ? "Ein Kreuz" : "Ein b"} an der unteren Note macht den Abstand ${unten}, an der oberen Note ${oben}.`;
}

/** Zahl-Ablenker für die Halbtonschritte eines Paars, in der Reihenfolge der Bevorzugung */
function halbtonKandidaten(paar: Paar): { wert: number; fehlercode: string; hinweis: string }[] {
  const { u, o } = paar;
  const h = halbtoeneVon(u, o);
  const zahl = zahlVon(u, o);
  const k = zahl - 1;
  const stellen = halbtonStellenZahl(u, o);
  const stamm = stellen + 2 * (k - stellen);
  const kand: { wert: number; fehlercode: string; hinweis: string }[] = [];
  const vzKand = [
    { wert: stamm, fehlercode: "vorzeichen-ignoriert", hinweis: "Bei diesem Paar steht ein Vorzeichen. Hast du es mitgerechnet?" },
    { wert: 2 * stamm - h, fehlercode: "vorzeichen-falsch-herum", hinweis: falschHerumHinweis(paar) },
  ];
  const zahlKand = [
    { wert: zahl, fehlercode: "zahl-statt-halbtoene", hinweis: "Du hast die Zahl der Buchstaben genommen. Gefragt sind Halbtonschritte." },
    { wert: 2 * k, fehlercode: "halbtonstellen-uebersehen", hinweis: "Nicht jeder Schritt zwischen zwei Buchstaben ist gleich groß. Prüfe, ob zwischen den Buchstaben Halbtonstellen liegen." },
  ];
  kand.push(...(hatVorzeichen(paar) ? [...vzKand, ...zahlKand] : zahlKand));
  for (const d of [1, 2, 3, -1, 4, -2, -3, -4]) kand.push({ wert: h + d, fehlercode: "zahl-geraten", hinweis: `${d > 0 ? "Das sind zu viele Halbtonschritte." : "Das sind zu wenige Halbtonschritte."} Zähle noch einmal Schritt für Schritt von der linken zur rechten Note.` });
  return kand;
}

function notenbildAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  let schluessel: Schluessel = "violin";
  let paar: Paar | null = null;
  const rang = ziehRang(z);
  let ds: { wert: number; fehlercode: string; hinweis: string }[] | null = null;
  for (let v = 0; v < 300 && !ds; v++) {
    schluessel = z.pick(["violin", "bass"] as const);
    const zahl = stufe === 1 ? z.int(3, 6) : z.int(3, 8);
    paar = baueIntervallPaar(z, {
      zahl,
      schluessel,
      lage: null,
      vorzeichen: stufe === 3 ? true : false,
      von: stufe === 1 ? 0 : -2,
      bis: stufe === 1 ? 8 : 10,
      tritonus: true,
    });
    // Rang der Lösung unter den Zahlen gleichverteilt; passt er nicht, ein anderes Paar
    if (paar) ds = waehleZahlenRang(halbtonKandidaten(paar), halbtoeneVon(paar.u, paar.o), 1, 12, rang);
  }
  if (!paar || !ds) throw new Error("halbtonschritte-notenbild: kein Paar gefunden");
  const { u, o } = paar;
  const h = halbtoeneVon(u, o);
  const zahl = zahlVon(u, o);
  const k = zahl - 1;
  const stellen = halbtonStellenZahl(u, o);
  const stamm = stellen + 2 * (k - stellen);
  const mitVz = hatVorzeichen(paar);
  const wirkt = halbtoeneVon({ ...u, vz: 0 }, { ...o, vz: 0 }) !== h;
  const { optionen, richtig } = mischeOptionen(z, { text: String(h) }, ds.map((d) => ({ text: String(d.wert), hinweis: d.hinweis, fehlercode: d.fehlercode })));
  // erst die Stammtöne ohne Vorzeichen, dann jedes Vorzeichen einzeln (b steht auf dem Platz von h)
  const u0: Ton = { ...u, vz: 0 };
  const o0: Ton = { ...o, vz: 0 };
    const istB = (t: Ton) => t.stamm === "h" && t.vz === -1;
  const bSatz = istB(u) || istB(o) ? ` ${tonName(istB(u) ? u : o)} steht auf dem Platz von ${tonName(istB(u) ? u0 : o0)}.` : "";
  const halbtonText = (n: number) => (Math.abs(n) === 1 ? "einen Halbton" : `${Math.abs(n)} Halbtöne`);
  const verschiebung = (t: Ton, t0: Ton) => `${tonName(t)} liegt ${halbtonText(t.vz)} ${t.vz > 0 ? "über" : "unter"} ${tonName(t0)}`;
  const vzTeile = [u.vz !== 0 ? verschiebung(u, u0) : "", o.vz !== 0 ? verschiebung(o, o0) : ""].filter(Boolean);
  const schritteText = `${k} Buchstabenschritte: ${stellen === 1 ? "1 Halbton" : `${stellen} Halbtöne`} und ${k - stellen === 1 ? "1 Ganzton" : `${k - stellen} Ganztöne`}, das sind ${hsText(stamm)}.`;
  const erklaerung = mitVz
    ? `${bSatz.trim()}${bSatz ? " " : ""}Ohne Vorzeichen, von ${tonName(u0)} bis ${tonName(o0)}, gehst du ${schritteText} Dazu kommen die Vorzeichen: ${vzTeile.join(", ")}${wirkt ? `, also sind es ${hsText(h)}.` : `. Beide verschieben sich gleich, es bleiben ${hsText(h)}.`}`
    : `Von ${tonName(u)} bis ${tonName(o)} gehst du ${schritteText}`;
  return {
    id: NOTENBILD_ID,
    seed,
    format: "S",
    ...kopf(ORT_HALBTONSCHRITTE),
    titel: "Halbtonschritte im Notenbild",
    auftrag: "Wie viele Halbtonschritte liegen zwischen den beiden Noten?",
    tipps: [
      "Feinbestimmung: Halbtonschritte zählen, der erste Ton zählt nicht. Ein Halbtonschritt ist der kleinste Abstand zwischen zwei Tasten. Zwischen e und f und zwischen h und c liegt keine schwarze Taste.",
      `Gehe Buchstabe für Buchstabe: Von e nach f und von h nach c ist ein Schritt ein Halbton, sonst ein Ganzton, das sind 2 Halbtonschritte.${stufe === 3 ? " Ein Kreuz erhöht den Ton um einen Halbton, ein b erniedrigt ihn." : ""}`,
      mitVz
        ? `Lass die Vorzeichen zuerst weg.${bSatz} Von ${tonName(u0)} nach ${tonName(o0)} sind es ${k} Buchstabenschritte. Welche davon sind e–f oder h–c? Rechne danach die Vorzeichen dazu.`
        : `Von ${tonName(u)} nach ${tonName(o)} sind es ${k} Buchstabenschritte. Welche davon sind e–f oder h–c?`,
    ],
    erklaerung,
    reiz: paarAnzeige(schluessel, paar),
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Intervall genau bestimmen

const BESTIMMEN_ID = "mu7-intervall-bestimmen";

function stufe1Paare(): Paar[] {
  const liste: Paar[] = [];
  const hinzu = (p: number, q: number) => {
    const u = tonAn(p, "violin");
    const o = tonAn(q, "violin");
    const e = intervallVon(u, o);
    if (e && e.art !== "tritonus") liste.push({ u, o });
  };
  for (const p of [-2, 1, 2]) {
    for (let zahl = 2; zahl <= 8; zahl++) {
      const e = intervallVon(tonAn(p, "violin"), tonAn(p + zahl - 1, "violin"));
      if (e && (e.art === "gross" || e.art === "rein")) hinzu(p, p + zahl - 1);
    }
  }
  hinzu(0, 1);
  hinzu(4, 5);
  return liste;
}
const STUFE1_PAARE = stufe1Paare();

const TRITONUS_TEXT: Record<number, string> = {
  4: "Du zählst eine Quarte, mit 6 Halbtonschritten ist sie einen Halbton größer als die reine Quarte (5). Man sagt auch übermäßige Quarte. Wir sagen Tritonus, weil er drei Ganztöne enthält.",
  5: "Du zählst eine Quinte, mit 6 Halbtonschritten ist sie einen Halbton kleiner als die reine Quinte (7 minus 1). Man sagt auch verminderte Quinte. Wir sagen Tritonus, weil er drei Ganztöne enthält.",
};

function bestimmenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  let schluessel: Schluessel = "violin";
  let paar: Paar | null = null;
  if (stufe === 1) paar = z.pick(STUFE1_PAARE);
  else {
    for (let v = 0; v < 300 && !paar; v++) {
      schluessel = z.pick(["violin", "bass"] as const);
      paar = baueIntervallPaar(z, { zahl: z.int(2, 8), schluessel, lage: null, vorzeichen: stufe === 3 ? true : false, von: -2, bis: 10, tritonus: true });
      // der Tritonus soll nicht häufiger Lösung sein als Ablenker
      if (stufe === 3 && paar && istTritonusPaar(paar.u, paar.o) && z.next() < 0.6) paar = null;
    }
  }
  if (!paar) throw new Error("bestimmen: kein Paar gefunden");
  const { u, o } = paar;
  const e = intervallVon(u, o)!;
  const zahl = zahlVon(u, o);
  const mitVz = hatVorzeichen(paar);
  const wirkt = halbtoeneVon({ ...u, vz: 0 }, { ...o, vz: 0 }) !== e.halbtoene;
  // Stufe 2: etwa ein Drittel abwärts (eigener Zufall, die Optionen mischen wie bisher); Stufe 3: etwa die Hälfte
  const hoehereLinks = stufe === 3 ? z.next() < 0.5 : stufe === 2 && zufall(seed ^ 0x2b7d).next() < 1 / 3;
  const { optionen, richtig } = NAMEN_OPTIONEN(z, e, zahl, { objekt: "Noten", ohneTritonus: stufe === 1 }, mitVz);
  return {
    id: BESTIMMEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_HALBTONSCHRITTE),
    titel: "Intervall genau bestimmen",
    auftrag: "Welches Intervall zeigen die Noten? Bestimme zuerst die Zahl, dann die Art.",
    tipps: [
      "Bestimme in zwei Schritten: Die Grobbestimmung gibt die Zahl (Prime bis Oktave), die Feinbestimmung die Art (groß, klein, rein, Tritonus).",
      "Grobbestimmung: Stammtöne zählen, also Linien und Zwischenräume, der erste und der letzte Ton zählen mit. Feinbestimmung: Halbtonschritte zählen, der erste Ton zählt nicht. Zwischen e und f und zwischen h und c ist es ein Halbton, sonst zwei. Ein Kreuz erhöht den Ton um einen Halbton, ein b erniedrigt ihn.",
      `Die Zahl ist hier ${zahlName(zahl)}. Zu dieser Zahl passen: ${tabelleZurZahl(zahl)}. Zähle die Halbtonschritte und entscheide.`,
    ],
    erklaerung: `Von ${tonName(u)} bis ${tonName(o)} zählst du ${zahl} Töne: ${zahlName(zahl)}. Dazwischen ${e.halbtoene === 1 ? "liegt" : "liegen"} ${hsText(e.halbtoene)}, das ist ${bestimmt(e.name)}.${mitVz && wirkt ? " Das Vorzeichen ändert die Zahl nicht, aber die Halbtonschritte." : ""}${e.art === "tritonus" ? ` ${TRITONUS_TEXT[zahl] ?? TRITONUS_TEXT[4]}` : ""}`,
    reiz: paarAnzeige(schluessel, paar, hoehereLinks),
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- 1.2 Gleiches Intervall (Zahl und Art)

const GLEICH_ID = "mu7-intervall-gleich";

/** Hinweis zu einem falschen Paar: nennt sein Intervall und die Richtung der Abweichung, nie die Lösung */
function gleichHinweis(gezeigt: IntervallEintrag, gewaehlt: IntervallEintrag): string {
  const dieses = `Dieses Paar ist ${mitArtikel(gewaehlt.name)}.`;
  if (gewaehlt.zahl === gezeigt.zahl || gewaehlt.art === "tritonus") return "Bei diesem Paar stimmt die Zahl, die Art aber nicht. Zähle die Halbtonschritte beider Paare und vergleiche.";
  return `${dieses} Das gezeigte Paar zählt ${gewaehlt.zahl > gezeigt.zahl ? "weniger" : "mehr"} Töne.`;
}

function gleichAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const schluessel: readonly Schluessel[] = ["violin", "bass"];
  const [von, bis] = stufe === 1 ? [0, 8] : [-2, 10];
  const mitVz = stufe === 3;
  for (let versuch = 0; versuch < 400; versuch++) {
    const e = z.pick(OHNE_PRIME_TRITONUS);
    const gSchl = z.pick(schluessel);
    const gezeigt = baueIntervallPaar(z, { zahl: e.zahl, halbtoene: e.halbtoene, schluessel: gSchl, lage: z.int(0, 1) as 0 | 1, vorzeichen: mitVz ? z.next() < 0.5 : false, von, bis });
    if (!gezeigt) continue;
    // zwei Ablenker: dieselbe Zahl in anderer Art, dazu eine Nachbarzahl (Oktave: Septime und Sexte)
    const ablenker: NamenAblenker[] = [];
    if (e.name === "reine Oktave") ablenker.push(...namenAblenker(e).slice(0, 2));
    else {
      const alle = namenAblenker(e);
      const art = alle[0];
      const nachbarn = alle.slice(1).filter((a) => a.eintrag.zahl !== 1);
      ablenker.push(art, z.pick(nachbarn));
    }
    const spezAbl = ablenker.map((a) => ({ zahl: a.eintrag.art === "tritonus" ? e.zahl : a.eintrag.zahl, halbtoene: a.eintrag.halbtoene }));
    let optionen;
    try {
      optionen = ziehePaarOptionen(z, [{ zahl: e.zahl, halbtoene: e.halbtoene }, spezAbl[0], spezAbl[1]], { schluessel, von, bis, vorzeichen: mitVz, gezeigt: { schluessel: gSchl, paar: gezeigt } });
    } catch {
      continue;
    }
    const mit: Omit<Option, "id">[] = optionen.map((o, i) => ({
      anzeige: paarAnzeige(o.schluessel, o.paar) as Anzeige,
      text: paarText(o.paar),
      ...(i === 0 ? {} : { fehlercode: ablenker[i - 1].fehlercode, hinweis: gleichHinweis(e, ablenker[i - 1].eintrag) }),
    }));
    const { optionen: opts, richtig } = mischeOptionen(z, mit[0], mit.slice(1));
    return {
      id: GLEICH_ID,
      seed,
      format: "S",
      ...kopf(ORT_VERGLEICHEN),
      titel: "Gleiches Intervall (Zahl und Art)",
      auftrag: "Welches Paar zeigt dasselbe Intervall wie das gezeigte?",
      tipps: [
        "Bestimme das gezeigte Intervall mit Zahl und Art.",
        "Prüfe jedes Paar zuerst auf die Zahl, dann auf die Art.",
        `Das gezeigte Paar ist ${mitArtikel(e.name)}. Suche das Paar mit der Zahl ${e.zahl}, und prüfe, ob auch die Halbtonzahl ${e.halbtoene} stimmt.`,
      ],
      erklaerung: `Das gezeigte Paar ist ${mitArtikel(e.name)}, das richtige Paar ist es auch. Die Lage im System spielt keine Rolle, nur Zahl und Halbtonzahl.`,
      reiz: paarAnzeige(gSchl, gezeigt),
      optionen: opts,
      richtig,
    };
  }
  throw new Error("gleich: keine Aufgabe gefunden");
}

// ---------------------------------------------------------------- Intervall bilden: Taste (Art)

const TASTE_ID = "mu7-intervall-taste";

/** Tasten der anderen Art derselben Zahl (eine Taste daneben) und ihre Codes */
function andereArten(e: IntervallEintrag): { h: number; code: string }[] {
  const code = (a: IntervallEintrag) => (e.art === "rein" || e.art === "tritonus" || a.art === "rein" || a.art === "tritonus" ? "art-verwechselt" : "klein-gross-verwechselt");
  if (e.art === "tritonus") return [tabelleEintrag("reine Quarte"), tabelleEintrag("reine Quinte")].map((a) => ({ h: a.halbtoene, code: code(a) }));
  if (e.name === "reine Quarte" || e.name === "reine Quinte") return [{ h: 6, code: "art-verwechselt" }];
  return INTERVALLE.filter((x) => x.zahl === e.zahl && x.name !== e.name && x.art !== "tritonus").map((a) => ({ h: a.halbtoene, code: code(a) }));
}

function tasteAufgabe(seed: number, stufe: Level): AufgabeK {
  const z = zufall(seed);
  const von = 60;
  const bis = stufe === 1 ? 72 : 83;
  const weiss = (m: number) => !istSchwarz(m);
  let grund = 60;
  let ziel = 60;
  let e: IntervallEintrag = OHNE_PRIME[0];
  let dir: 1 | -1 = 1;
  let grundTon: Ton = tonAusMidi(60);
  let zielTon: Ton | undefined;
  for (let v = 0; ; v++) {
    if (v > 500) throw new Error("taste: keine Aufgabe gefunden");
    e = z.pick(stufe === 1 ? OHNE_PRIME_TRITONUS : OHNE_PRIME);
    dir = stufe === 3 && z.next() < 0.5 ? -1 : 1;
    grund = z.int(von, bis);
    if (stufe < 3 && !weiss(grund)) continue;
    ziel = grund + dir * e.halbtoene;
    if (ziel < von || ziel > bis) continue;
    if (stufe === 1 && !weiss(ziel)) continue;
    grundTon = tonAusMidi(grund, z.next() < 0.5 ? 1 : -1);
    zielTon = undefined;
    if (e.art !== "tritonus") {
      const t = tonUeber(grundTon, e.zahl, e.halbtoene, dir);
      if (t && gebraeuchlich(t) && midi(t) === ziel) zielTon = t;
      else if (!weiss(grund)) continue;
    }
    break;
  }
  const kandidaten: { taste: number; fehlercode: string; hinweis: string }[] = [];
  for (const a of andereArten(e)) kandidaten.push({ taste: grund + dir * a.h, fehlercode: a.code, hinweis: "Zähle die Halbtonschritte noch einmal und prüfe, welche Art gemeint ist." });
  kandidaten.push({ taste: grund + dir * e.zahl, fehlercode: "zahl-statt-halbtoene", hinweis: "Die Zahl im Namen zählt Töne. Die Tasten zählst du in Halbtonschritten." });
  kandidaten.push({ taste: grund - dir * e.halbtoene, fehlercode: "richtung-falsch", hinweis: RICHTUNG_TASTEN });
  for (const d of [2, -2, 3, -3]) {
    const weit = d * dir > 0;
    // auf der anderen Seite der markierten Taste ist es kein Zählfehler, sondern die Richtung: dafür gibt es den Richtungs-Ablenker
    if ((ziel + d - grund) * dir <= 0) continue;
    kandidaten.push({ taste: ziel + d, fehlercode: "zahl-geraten", hinweis: `Diese Taste liegt ${weit ? "weiter von der markierten Taste entfernt" : "näher an der markierten Taste"}, als der Name sagt. Zähle noch einmal Taste für Taste, schwarze Tasten zählen mit.` });
  }
  const falsch: FalschTaste[] = [];
  for (const k of kandidaten) {
    if (k.taste < von || k.taste > bis || k.taste === grund || k.taste === ziel || falsch.some((f) => f.taste === k.taste)) continue;
    falsch.push({ taste: k.taste, fehlercode: k.fehlercode, hinweis: k.hinweis });
  }
  const name = e.name;
  return {
    id: TASTE_ID,
    seed,
    format: "K",
    ...kopf(ORT_VERGLEICHEN),
    titel: "Intervall bilden: Taste (Art)",
    auftrag: "Tippe die passende Taste, ausgehend von der markierten Taste.",
    tipps: [
      "Feinbestimmung: Rechne in Halbtonschritten. Der Name sagt dir, wie viele es sind.",
      "Zähle von der markierten Taste so viele Tasten weiter. Der erste Ton zählt nicht, die markierte Taste ist der Start. Schwarze Tasten zählen mit.",
      `${grossAnfang(mitArtikel(name))} hat ${hsText(e.halbtoene)}. Zähle ${tastenText(e.halbtoene)} nach ${dir === 1 ? "rechts" : "links"}.`,
    ],
    erklaerung: `${grossAnfang(mitArtikel(name))} hat ${hsText(e.halbtoene)}. Von ${tonName(grundTon)} zählst du ${tastenText(e.halbtoene)} nach ${dir === 1 ? "rechts" : "links"} bis zur Zieltaste${zielTon ? `, das ist ${tonName(zielTon)}` : ""}.`,
    reiz: { art: "text", text: `${e.art === "tritonus" ? "Ein" : "Eine"} ${name} ${ueberUnter(dir)} ${tonName(grundTon)}` },
    von,
    bis,
    ziel,
    ...(zielTon ? { zielTon } : {}),
    vorgabe: [grund],
    namen: orientierung(von, bis, [ziel]),
    falsch,
  };
}

// ---------------------------------------------------------------- Intervall bilden: Note (Art)

const BILDEN_ID = "mu7-intervall-bilden";

function bildenAufgabe(seed: number, stufe: Level): AufgabeN {
  const z = zufall(seed);
  const [pVon, pBis] = stufe === 3 ? [-5, 13] : [-2, 10];
  let schluessel: Schluessel = "violin";
  let grund: Ton = tonAn(0, "violin");
  let ziel: Ton = grund;
  let e: IntervallEintrag = OHNE_PRIME_TRITONUS[0];
  let dir: 1 | -1 = 1;
  // etwa drei von zehn Zielen ohne Vorzeichen (Stufe 3: wenn auch der gezeigte Ton keins hat), damit „immer ein Vorzeichen“ nicht trägt
  const zielOhneVz = stufe >= 2 && z.next() < 0.3;
  for (let v = 0; ; v++) {
    if (v > 600) throw new Error("bilden: keine Aufgabe gefunden");
    schluessel = stufe === 1 ? "violin" : z.pick(["violin", "bass"] as const);
    e = z.pick(OHNE_PRIME_TRITONUS);
    dir = stufe === 3 && z.next() < 0.5 ? -1 : 1;
    const p0 = z.int(stufe === 3 ? -4 : -2, stufe === 3 ? 12 : 8);
    const vz = stufe === 3 ? z.pick([-1, 1, 1, 0] as const) : 0;
    grund = tonAn(p0, schluessel, vz);
    if (!gebraeuchlich(grund)) continue;
    const t = tonUeber(grund, e.zahl, e.halbtoene, dir);
    if (!t || !gebraeuchlich(t)) continue;
    const p1 = positionVon(t, schluessel);
    if (p1 < pVon || p1 > pBis) continue;
    if (stufe === 1 && t.vz !== 0) continue;
    if (stufe === 2 && (t.vz === 0) !== zielOhneVz) continue;
    if (stufe === 3 && grund.vz === 0 && (t.vz === 0) !== zielOhneVz) continue;
    ziel = t;
    break;
  }
  const alt = tonUeber(grund, e.zahl, e.halbtoene, dir === 1 ? -1 : 1);
  const kand: { ton: Ton | null | undefined; fehlercode: string; hinweis: string }[] = [];
  kand.push({ ton: enharmonisch(ziel), fehlercode: "zahl-nach-halbtoenen", hinweis: "Prüfe, ob dein Buchstabe zur Zahl im Namen passt. Die Zahl zählt Buchstaben vom gezeigten Ton aus." });
  if (e.art !== "rein") {
    const a = andereArten(e)[0];
    if (a) kand.push({ ton: tonUeber(grund, e.zahl, a.h, dir), fehlercode: a.code, hinweis: "Prüfe die Halbtonschritte. Große und kleine Intervalle unterscheiden sich um einen Halbton." });
  }
  kand.push({ ton: alt, fehlercode: "richtung-falsch", hinweis: RICHTUNG_NOTEN });
  for (const d of [1, -1, 2, -2]) {
    const idx = diatonisch(ziel) + d;
    const weit = d * dir > 0;
    // auf dem Platz des gezeigten Tons oder auf seiner anderen Seite ist es kein Zählfehler mehr
    if ((idx - diatonisch(grund)) * dir <= 0) continue;
    kand.push({
      ton: { stamm: ["c", "d", "e", "f", "g", "a", "h"][((idx % 7) + 7) % 7] as Ton["stamm"], oktave: Math.floor(idx / 7), vz: ziel.vz },
      fehlercode: "zahl-geraten",
      hinweis: `Diese Note liegt ${weit ? "weiter vom gezeigten Ton entfernt" : "näher am gezeigten Ton"}, als die Zahl im Namen sagt. Zähle noch einmal Buchstabe für Buchstabe vom gezeigten Ton aus.`,
    });
  }
  const falsch: FalschTon[] = [];
  for (const k of kand) {
    const t = k.ton;
    if (!t || !gebraeuchlich(t) || (stufe === 1 && t.vz !== 0)) continue;
    const pos = positionVon(t, schluessel);
    if (pos < pVon || pos > pBis) continue;
    if ((t.stamm === ziel.stamm && t.oktave === ziel.oktave && t.vz === ziel.vz) || (t.stamm === grund.stamm && t.oktave === grund.oktave && t.vz === grund.vz)) continue;
    if (falsch.some((f) => f.ton.stamm === t.stamm && f.ton.oktave === t.oktave && f.ton.vz === t.vz)) continue;
    falsch.push({ ton: t, fehlercode: k.fehlercode, hinweis: k.hinweis });
  }
  const vzText = ziel.vz === 0 ? "kein Vorzeichen" : ziel.vz === 1 ? "ein Kreuz" : "ein b";
  const reihe: string[] = [];
  for (let i = 0; i < e.zahl; i++) reihe.push(["c", "d", "e", "f", "g", "a", "h"][(((diatonisch(grund) + dir * i) % 7) + 7) % 7]);
  return {
    id: BILDEN_ID,
    seed,
    format: "N",
    ...kopf(ORT_VERGLEICHEN),
    titel: "Intervall bilden: Note (Art)",
    auftrag: `Setze die Note, die ${mitArtikel(e.name)} ${ueberUnter(dir)} der gezeigten Note liegt. ${stufe === 1 ? "Vorzeichen brauchst du hier nicht." : "Entscheide, ob die Note ein Vorzeichen braucht."}`,
    tipps: stufe === 1
      ? [
          "Grobbestimmung: Der gezeigte Ton zählt mit, er ist die 1. Zähle Stammtöne, also Linien und Zwischenräume, bis zur Zahl im Namen.",
          "Setze die Note auf diesen Platz. Ein Vorzeichen brauchst du hier nicht.",
          `Der Buchstabe ist ${ziel.stamm}. ${grossAnfang(mitArtikel(e.name))} hat ${hsText(e.halbtoene)}.`,
        ]
      : [
          "Bilde in zwei Schritten: Grobbestimmung für den Buchstaben (Stammtöne zählen, der gezeigte Ton ist die 1), Feinbestimmung für das Vorzeichen (Halbtonschritte zählen).",
          "Für die Zahl zählst du Stammtöne vom gezeigten Ton aus. Dann zählst du die Halbtonschritte bis dorthin, der erste Ton zählt nicht. Setze Kreuz oder b, wenn der Abstand nicht passt.",
          `Der Buchstabe ist ${ziel.stamm}. ${grossAnfang(mitArtikel(e.name))} hat ${hsText(e.halbtoene)}. Passt der Abstand ohne Vorzeichen, oder fehlt ein Kreuz oder b?`,
        ],
    erklaerung: `${tonName(grund).charAt(0).toLowerCase() !== grund.stamm ? `Der gezeigte Ton ist ${tonName(grund)}, sein Buchstabe ist ${grund.stamm}. Von ${grund.stamm} aus` : `Von ${tonName(grund)} aus`} zählst du ${dir === 1 ? "" : "abwärts "}die Buchstaben ${reihe.join(", ")}: Der Buchstabe ist ${ziel.stamm}. ${grossAnfang(mitArtikel(e.name))} hat ${hsText(e.halbtoene)}, dafür braucht der Ton ${vzText}. Gesucht ist ${tonName(ziel)}.`,
    schluessel,
    ziel,
    gegeben: [grund],
    vorzeichen: stufe >= 2,
    falsch,
  };
}

// ---------------------------------------------------------------- Intervall umkehren

const UMKEHREN_ID = "mu7-intervall-umkehren";

/** Tabelleneintrag zur Zahl, dessen Halbtonzahl der gewünschten am nächsten liegt (kein Tritonus); bei Gleichstand groß oder rein */
function naechsterZurZahl(zahl: number, halbtoene: number): IntervallEintrag | undefined {
  const k = OHNE_PRIME_TRITONUS.concat(INTERVALLE.filter((x) => x.halbtoene === 0)).filter((x) => x.zahl === zahl);
  if (!k.length) return undefined;
  const d = (x: IntervallEintrag) => Math.abs(x.halbtoene - halbtoene);
  const m = Math.min(...k.map(d));
  const c = k.filter((x) => d(x) === m);
  return c.find((x) => x.art === "gross" || x.art === "rein") ?? c[0];
}

const HINWEIS_UMK = {
  acht: "Zähle die Töne der Umkehrung nach, beide Töne mitgezählt: vom oberen Ton aus nach oben bis zum verschobenen Ton.",
  gleich: "Beim Umkehren ändert sich die Zahl. Zähle vom oberen Ton aus nach oben bis zum verschobenen Ton.",
  art: "Zähle die Halbtonschritte der Umkehrung nach.",
  geraten: "Zähle noch einmal: vom oberen Ton aus nach oben bis zum verschobenen Ton.",
};

function umkehrenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  let schluessel: Schluessel = "violin";
  let paar: Paar | null = null;
  let o: IntervallEintrag = OHNE_PRIME_TRITONUS[0];
  let alsText = false;
  for (let v = 0; v < 400 && !(paar || alsText); v++) {
    schluessel = z.pick(["violin", "bass"] as const);
    if (stufe === 1) {
      const zahl = z.int(2, 7);
      paar = baueIntervallPaar(z, { zahl, schluessel: "violin", lage: null, vorzeichen: false, von: 0, bis: 8 });
      schluessel = "violin";
    } else {
      o = z.pick(OHNE_PRIME.filter((x) => x.zahl < 8));
      alsText = stufe === 2 && z.next() < 0.5;
      // in der Textvariante nennt die Aufgabe den Namen schon, ein Tritonus würde die Lösung verraten
      if (alsText && o.art === "tritonus") alsText = false;
      if (!alsText) paar = baueIntervallPaar(z, { zahl: o.art === "tritonus" ? z.pick([4, 5]) : o.zahl, halbtoene: o.halbtoene, schluessel, lage: null, vorzeichen: stufe === 3, von: -2, bis: 10, tritonus: true });
    }
  }
  if (!paar && !alsText) throw new Error("umkehren: keine Aufgabe gefunden");
  if (paar) o = intervallVon(paar.u, paar.o)!;
  const s = umkehrung(o);
  const zahlO = paar ? zahlVon(paar.u, paar.o) : o.zahl;
  const zahlS = stufe === 1 ? 9 - zahlO : s.zahl;
  const nameOf = (x: IntervallEintrag) => x.name;

  // Ablenker: ein Ablenker mit der Parität der Lösung (Art nicht getauscht oder Zahl plus/minus 2), zwei mit der anderen
  type Kand = { text: string; zahl: number; fehlercode: string; hinweis: string };
  const eintragFuer = (zahl: number): { text: string } | null => {
    if (stufe === 1) return zahl >= 1 && zahl <= 8 ? { text: zahlName(zahl) } : null;
    const e = naechsterZurZahl(zahl, s.halbtoene);
    return e ? { text: nameOf(e) } : null;
  };
  const loesungText = stufe === 1 ? zahlName(zahlS) : nameOf(s);
  const gewaehlt: Kand[] = [];
  const nehmen = (k: Kand | undefined) => {
    if (!k) return false;
    if (k.text === loesungText || gewaehlt.some((g) => g.text === k.text) || (s.art === "tritonus" && k.text === "Tritonus")) return false;
    gewaehlt.push(k);
    return true;
  };
  if (stufe > 1 && o.art !== "tritonus") {
    // Zwei Paare (Zwilling der Lösung und Zwilling des Ausgangsintervalls), nur ein Zwilling oder nur Zahlen: Art und Paare verraten die Lösung nicht
    const zwilling = (x: IntervallEintrag): IntervallEintrag | undefined =>
      x.name === "reine Quarte" || x.name === "reine Quinte" ? tabelleEintrag("Tritonus") : INTERVALLE.find((y) => y.zahl === x.zahl && y.name !== x.name && y.art !== "tritonus" && y.halbtoene >= 1);
    const zufallZu = (zahl: number): IntervallEintrag | undefined => {
      const pool = INTERVALLE.filter((y) => y.zahl === zahl && y.art !== "tritonus");
      return pool.length ? z.pick(pool) : undefined;
    };
    const zahlKand = (zahl: number, fehlercode: string): Kand | undefined => {
      const e = zufallZu(zahl);
      if (!e) return undefined;
      const mehr = zahl > zahlS;
      return { text: e.name, zahl, fehlercode, hinweis: `${grossAnfang(mitArtikel(e.name))} zählt ${mehr ? "mehr" : "weniger"} Töne als die Umkehrung. ${HINWEIS_UMK.geraten}` };
    };
    const twS = zwilling(s);
    const twO = zwilling(o);
    const k = (e: IntervallEintrag | undefined, fehlercode: string, hinweis: string): Kand | undefined => (e ? { text: e.name, zahl: e.zahl, fehlercode, hinweis } : undefined);
    const zwillingS = k(twS, o.art === "rein" ? "art-verwechselt" : "art-nicht-getauscht", twS ? `${grossAnfang(mitArtikel(twS.name))} hat ${hsText(twS.halbtoene)}. Zähle die Halbtonschritte der Umkehrung nach und vergleiche.` : "");
    const ausgang = k(o, "gleiche-zahl", "Das ist das Intervall vor dem Umkehren. Beim Umkehren ändert sich die Zahl.");
    const zwillingO = o.name !== "reine Quarte" && o.name !== "reine Quinte" ? k(twO, "gleiche-zahl", "Diese Zahl hat das Intervall vor dem Umkehren. Beim Umkehren ändert sie sich.") : undefined;
    const acht = zahlKand(8 - zahlO, "acht-statt-neun");
    if (acht) acht.hinweis = HINWEIS_UMK.acht;
    const zufaellig = z.mischen([zahlS - 1, zahlS + 1, zahlS - 2, zahlS + 2].filter((n) => n >= 2 && n <= 8 && n !== 8 - zahlO)).map((n) => zahlKand(n, "zahl-geraten"));
    const variante = z.pick(["paare", "paare", "zwilling", "zwilling", "gegenpaar", "zahlen"] as const);
    const rest = z.mischen([acht, ...zufaellig]);
    const reihe: (Kand | undefined)[] =
      variante === "paare" ? [ausgang, zwillingS, zwillingO, ...rest]
      : variante === "zwilling" ? [zwillingS, ausgang, ...rest]
      : variante === "gegenpaar" ? [ausgang, zwillingO, ...rest]
      : [ausgang, ...rest];
    for (const kk of reihe) if (gewaehlt.length < 3) nehmen(kk);
    // zu wenige Zahlen-Ablenker: erst jetzt der Zwilling der Lösung
    if (gewaehlt.length < 3) nehmen(zwillingS);
  } else {
  const gleicheParitaet: Kand[] = [];
  const andere: Kand[] = [];
  if (stufe > 1 && (o.art === "gross" || o.art === "klein")) {
    const a = INTERVALLE.find((x) => x.zahl === s.zahl && x.art === o.art);
    if (a && a.name !== s.name) gleicheParitaet.push({ text: a.name, zahl: a.zahl, fehlercode: "art-nicht-getauscht", hinweis: HINWEIS_UMK.art });
  }
  for (const d of z.mischen([2, -2])) {
    const e = eintragFuer(zahlS + d);
    if (e) gleicheParitaet.push({ text: e.text, zahl: zahlS + d, fehlercode: "zahl-geraten", hinweis: HINWEIS_UMK.geraten });
  }
  if (stufe > 1 && (o.name === "reine Quarte" || o.name === "reine Quinte")) {
    andere.push({ text: "Tritonus", zahl: 0, fehlercode: "art-verwechselt", hinweis: HINWEIS_UMK.art });
  }
  if (o.art === "tritonus") {
    // Ablenker passend zum Namen: reine Quarte und reine Quinte
    andere.push({ text: "reine Quarte", zahl: 4, fehlercode: "art-verwechselt", hinweis: HINWEIS_UMK.art });
    andere.push({ text: "reine Quinte", zahl: 5, fehlercode: "art-verwechselt", hinweis: HINWEIS_UMK.art });
  }
  if (o.art !== "tritonus") {
    const g = stufe === 1 ? { text: zahlName(zahlO) } : { text: nameOf(o) };
    andere.push({ text: g.text, zahl: zahlO, fehlercode: "gleiche-zahl", hinweis: HINWEIS_UMK.gleich });
  }
  if (o.art !== "tritonus") {
    const e = eintragFuer(8 - zahlO);
    if (e) andere.push({ text: e.text, zahl: 8 - zahlO, fehlercode: "acht-statt-neun", hinweis: HINWEIS_UMK.acht });
  }
  for (const d of z.mischen([1, -1])) {
    const e = eintragFuer(zahlS + d);
    if (e) andere.push({ text: e.text, zahl: zahlS + d, fehlercode: "zahl-geraten", hinweis: HINWEIS_UMK.geraten });
  }
  for (const k of gleicheParitaet) if (nehmen(k)) break;
  let anderen = 0;
  for (const k of andere) {
    if (anderen === 2) break;
    if (nehmen(k)) anderen++;
  }
  // Auffüllen nach Parität (innerhalb 1 bis 8)
  for (const k of [...gleicheParitaet, ...andere]) if (gewaehlt.length < 3) nehmen(k);
  }
  if (gewaehlt.length < 3) throw new Error("umkehren: zu wenige Ablenker");
  const { optionen, richtig } = mischeOptionen(z, { text: loesungText }, gewaehlt.map((k) => ({ text: k.text, hinweis: k.hinweis, fehlercode: k.fehlercode })));
  const nameO = stufe === 1 ? zahlName(zahlO) : nameOf(o);
  const nameS = stufe === 1 ? zahlName(zahlS) : nameOf(s);
  const aus = (n: string) => (stufe === 1 ? `einer ${n}` : dativ(n));
  const wird = (n: string) => (stufe === 1 ? `eine ${n}` : mitArtikel(n));
  const oben: Ton | undefined = paar?.o;
  const unten: Ton | undefined = paar?.u;
  const reiz: Anzeige = paar ? paarAnzeige(schluessel, paar) : { art: "text", text: `${grossAnfang(mitArtikel(o.name))} wird umgekehrt: Der untere Ton wandert eine Oktave nach oben.` };
  return {
    id: UMKEHREN_ID,
    seed,
    format: "S",
    ...kopf(ORT_VERGLEICHEN),
    titel: "Intervall umkehren",
    auftrag: paar ? "Der untere Ton wird eine Oktave höher gesetzt. Welches Intervall entsteht?" : "Welches Intervall entsteht bei dieser Umkehrung?",
    tipps: [
      "Beim Umkehren wandert der untere Ton eine Oktave nach oben. Setze ihn gedanklich über den oberen Ton und zähle neu.",
      "Die beiden Zahlen ergeben zusammen 9. Aus groß wird klein, aus klein wird groß, aus rein bleibt rein.",
      unten && oben
        ? `Aus ${tonName(unten)} bis ${tonName(oben)} wird ${tonName(oben)} bis ${tonName({ ...unten, oktave: unten.oktave + 1 })}. Zähle die Töne und die Halbtonschritte dieses neuen Paars.`
        : "Stell dir ein Notenpaar mit diesem Intervall vor und setze den unteren Ton eine Oktave höher. Zähle dann die Töne und Halbtonschritte des neuen Paars.",
    ],
    erklaerung: `Aus ${aus(nameO)} wird ${wird(nameS)}. Die Zahlen ergeben zusammen 9, die Halbtonschritte zusammen 12.`,
    reiz,
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Intervall in drei Schritten (Kette)

const KETTE_ID = "mu7-intervall-drei-schritte";

const stammText = (n: number) => `${n} ${n === 1 ? "Stammton" : "Stammtöne"}`;
const weissAb = (m: number) => {
  while (istSchwarz(m)) m--;
  return m;
};
const weissAuf = (m: number) => {
  while (istSchwarz(m)) m++;
  return m;
};

/** Ein Hinweis für alle Zählfehler in Schritt 2: nennt den Zählvorgang, nie eine Richtung oder „eins zu viel“ */
const ZAEHL_HINWEIS = "Zähle noch einmal von Taste zu Taste. Zählt die Starttaste mit?";
/** Ein Hinweis für alle Zählfehler in Schritt 1 */
const ZAEHL_HINWEIS_STAMM = "Zähle noch einmal Linien und Zwischenräume. Zählen der erste und der letzte Ton mit?";
const ZAEHL_HINWEIS_VZ = "Zähle noch einmal nur Linien und Zwischenräume. Ein Vorzeichen ist kein eigener Stammton.";

/** Zahl-Ablenker für die Halbtonschritte eines Paars (Schritt 2), in der Reihenfolge der Bevorzugung */
function schrittHalbtoene(paar: Paar, zahl: number): { wert: number; fehlercode: string; hinweis: string }[] {
  const { u, o } = paar;
  const h = halbtoeneVon(u, o);
  const k = zahl - 1;
  const stellen = halbtonStellenZahl(u, o);
  const stamm = stellen + 2 * (k - stellen);
  const kand: { wert: number; fehlercode: string; hinweis: string }[] = [
    { wert: h + 1, fehlercode: "start-mitgezaehlt", hinweis: ZAEHL_HINWEIS },
  ];
  if (hatVorzeichen(paar)) {
    kand.push(
      { wert: stamm, fehlercode: "vorzeichen-ignoriert", hinweis: "Bei diesem Paar steht ein Vorzeichen. Hast du es mitgerechnet?" },
      { wert: 2 * stamm - h, fehlercode: "vorzeichen-falsch-herum", hinweis: "Das Vorzeichen steht an einer der beiden Noten. Verschiebt es die Taste nach rechts oder nach links?" },
    );
  }
  kand.push(
    { wert: zahl, fehlercode: "zahl-statt-halbtoene", hinweis: "Das ist die Zahl der Stammtöne aus dem ersten Schritt. Gefragt sind Halbtonschritte: Jede Taste zählt, auch die schwarzen." },
    { wert: 2 * k, fehlercode: "halbtonstellen-uebersehen", hinweis: "Nicht jeder Schritt zwischen zwei Stammtönen ist gleich groß. Zwischen e und f und zwischen h und c liegt keine schwarze Taste." },
    { wert: h - 1, fehlercode: "schritte-uebersprungen", hinweis: ZAEHL_HINWEIS },
  );
  for (const d of [2, -2, 3, -3, 4, -4]) kand.push({ wert: h + d, fehlercode: "zahl-geraten", hinweis: ZAEHL_HINWEIS });
  return kand;
}

/**
 * Namen für Schritt 3: wie die anderen Übungen, aber immer mit einem Namen derselben Zahl der Stammtöne (Quarte und Tritonus,
 * große und kleine Terz …), damit Schritt 3 nicht schon mit Schritt 1 lösbar ist. Prime und Oktave haben keinen solchen Namen.
 * Hinweise nennen den Denkschritt, nie eine Richtung („mehr“, „weniger“, „eins zu viel“).
 */
/** Anteil der Aufgaben, in denen die Lösung nicht den Namen mit der kleinsten Zahl hat, wenn es einen tieferen Namen gibt */
const KLEINSTE_ABLENKEN = 0.3;

function ketteNamen(rng: Zufall, e: IntervallEintrag, zahl: number, plusVorzeichen: boolean) {
  const ds: NamenAblenker[] = namenAblenkerGemischt(rng, e, zahl, false);
  const schwester = e.art === "tritonus" ? tabelleEintrag(zahl === 5 ? "reine Quinte" : "reine Quarte") : e.name === "reine Quarte" || e.name === "reine Quinte" ? tabelleEintrag("Tritonus") : INTERVALLE.find((x) => x.zahl === e.zahl && x.art !== "tritonus" && x.name !== e.name && x.halbtoene >= 1);
  if (schwester && !ds.some((d) => d.eintrag.name === schwester.name)) {
    const rein = schwester.art === "tritonus" || schwester.art === "rein" || e.art === "rein" || e.art === "tritonus";
    const neu: NamenAblenker = { eintrag: schwester, fehlercode: rein ? "art-verwechselt" : "klein-gross-verwechselt", zahl: schwester.art === "tritonus" ? (zahl <= 4 ? 4 : 5) : schwester.zahl };
    ds[rng.int(0, ds.length - 1)] = neu;
  }
  // „Nimm den Namen mit der kleinsten Zahl“ darf nicht zu oft stimmen: Meist steht dann auch ein Name unterhalb der Lösung dabei
  const loesungZahl = e.art === "tritonus" ? 4 : e.zahl;
  if (ds.every((d) => d.eintrag.zahl >= loesungZahl) && rng.next() < KLEINSTE_ABLENKEN) {
    const tiefer = INTERVALLE.filter((x) => x.zahl < loesungZahl && !ds.some((d) => d.eintrag.name === x.name));
    const ersetzbar = ds.map((_, i) => i).filter((i) => ds[i].eintrag.name !== schwester?.name);
    if (tiefer.length && ersetzbar.length) {
      const x = rng.pick(tiefer);
      ds[rng.pick(ersetzbar)] = { eintrag: x, fehlercode: x.zahl === loesungZahl - 1 ? "grundton-nicht-mitgezaehlt" : "zahl-geraten", zahl: x.zahl };
    }
  }
  const hinweis = (d: NamenAblenker): string => {
    const x = d.eintrag;
    if (d.fehlercode === "klein-gross-verwechselt" || d.fehlercode === "art-verwechselt") return `${grossAnfang(mitArtikel(x.name))} hat ${hsText(x.halbtoene)}. Vergleiche mit deinem Ergebnis aus Schritt 2.`;
    if (x.art === "tritonus") return "Der Tritonus wird mit 4 oder 5 Stammtönen geschrieben. Vergleiche mit deinem Ergebnis aus Schritt 1.";
    if (d.fehlercode === "vorzeichen-als-schritt") return "Ein Vorzeichen ändert die Zahl der Stammtöne nicht, nur die Art.";
    return "Dieser Name gehört zu einer anderen Zahl von Stammtönen. Vergleiche mit deinem Ergebnis aus Schritt 1.";
  };
  const mit = ds.map((d) => (plusVorzeichen && d.fehlercode === "zu-weit-gezaehlt" ? { ...d, fehlercode: "vorzeichen-als-schritt" } : d));
  return mischeOptionen(rng, { text: e.name }, mit.map((d) => ({ text: d.eintrag.name, hinweis: hinweis(d), fehlercode: d.fehlercode })));
}

/** „den Tritonus“, „eine große Terz“ (nach „ergeben“) */
const akkusativ = (name: string) => (name === "Tritonus" ? "den Tritonus" : `eine ${name}`);

function ketteAufgabe(seed: number, stufe: Level): AufgabeC {
  const z = zufall(seed);
  let schluessel: Schluessel = "violin";
  let paar: Paar | null = null;
  let abwaerts = false;
  let ds1: ReturnType<typeof zahlAblenker> | null = null;
  let ds2: ReturnType<typeof schrittHalbtoene> | null = null;
  let zahl = 2;
  let mitVz = false;
  // Zuerst die Klasse (Zahl und Art) gleichverteilt ziehen, dann das Notenpaar und die Ablenker dazu bauen. Gelingt das zu einer
  // Klasse nicht (etwa Prime ohne passende Ablenker), kommt erst dann eine andere Klasse dran.
  const klassen = INTERVALLE.filter((x) => (stufe === 1 ? x.zahl >= 2 && x.zahl <= 6 : true));
  for (let k = 0; k < 20 && !ds2; k++) {
    const klasse = z.pick(klassen);
    zahl = klasse.art === "tritonus" ? z.pick([4, 5]) : klasse.zahl;
    const raenge = ([0, 1, 2, 3] as ZahlRang[]).filter((r) => rangMoeglich(zahl, r));
    if (!raenge.length) continue;
    for (let v = 0; v < 60 && !ds2; v++) {
      schluessel = stufe === 3 ? z.pick(["violin", "bass"] as const) : "violin";
      paar = baueIntervallPaar(z, { zahl, halbtoene: klasse.halbtoene, schluessel, lage: null, vorzeichen: stufe === 3 ? true : false, von: stufe === 1 ? 0 : -2, bis: stufe === 1 ? 8 : 10 });
      if (!paar) continue;
      const rang1 = z.pick(raenge);
      mitVz = hatVorzeichen(paar);
      const h = halbtoeneVon(paar.u, paar.o);
      const kand = schrittHalbtoene(paar, zahl);
      // „Vorzeichen ignoriert“ gehört immer dazu, wenn sich der Wert von der Lösung unterscheidet
      const ign = kand.find((x) => x.fehlercode === "vorzeichen-ignoriert");
      const noetig = !!ign && ign.wert !== h && ign.wert >= 0 && ign.wert <= 12;
      const moeglich = ([0, 1, 2, 3] as const).map((r) => waehleZahlenRang(kand, h, 0, 12, r)).filter((d): d is typeof kand => !!d && (!noetig || d.some((x) => x.wert === ign!.wert)));
      if (!moeglich.length) continue;
      ds2 = z.pick(moeglich);
      ds1 = zahlAblenker(z, zahl, rang1, { minus: ZAEHL_HINWEIS_STAMM, plus: ZAEHL_HINWEIS_STAMM, geraten: ZAEHL_HINWEIS_STAMM, vorzeichen: ZAEHL_HINWEIS_VZ }, { vorzeichen: mitVz }).map((d) => ({
        ...d,
        hinweis: d.fehlercode === "vorzeichen-als-schritt" ? ZAEHL_HINWEIS_VZ : ZAEHL_HINWEIS_STAMM,
      }));
    }
  }
  if (!paar || !ds1 || !ds2) throw new Error("intervall-drei-schritte: kein Paar gefunden");
  // abwärts: die höhere Note steht links (Prime nie)
  abwaerts = zahl > 1 && (stufe === 2 ? zufall(seed ^ 0x5a17).next() < 1 / 3 : stufe === 3 ? z.next() < 0.5 : false);
  const { u, o } = paar;
  const e = intervallVon(u, o)!;
  const h = e.halbtoene;
  const erster = abwaerts ? o : u;
  const zweiter = abwaerts ? u : o;
  const wirkt = halbtoeneVon({ ...u, vz: 0 }, { ...o, vz: 0 }) !== h;
  const m1 = midi(erster);
  const m2 = midi(zweiter);
  const von = weissAb(Math.min(m1, m2) - 2);
  const bis = weissAuf(Math.max(m1, m2) + 2);
  const markiert = m1 === m2 ? [m1] : [m1, m2];
  const klaviatur: Anzeige = { art: "klaviatur", von, bis, markiert, namen: orientierung(von, bis, markiert) };
  // Stammtöne zwischen den beiden Noten (ohne Vorzeichen), in Leserichtung
  const stamm: string[] = [];
  for (let d = diatonisch(erster); abwaerts ? d >= diatonisch(zweiter) : d <= diatonisch(zweiter); d += abwaerts ? -1 : 1) {
    stamm.push(tonName({ ...ausDiatonisch(d), vz: 0 }));
  }
  const n1 = tonName(erster);
  const n2 = tonName(zweiter);
  const richtung = abwaerts ? "nach links" : "nach rechts";

  const schritt1 = optionenSchritt(z, String(zahl), ds1.map((d) => ({ text: String(d.zahl), hinweis: d.hinweis, fehlercode: d.fehlercode })));
  const schritt2 = optionenSchritt(z, String(h), ds2.map((d) => ({ text: String(d.wert), hinweis: d.hinweis, fehlercode: d.fehlercode })));
  const namen = ketteNamen(z, e, zahl, mitVz);

  const schritte: Schritt[] = [
    {
      format: "S",
      titel: "Stammtöne zählen",
      auftrag: "Wie viele Stammtöne liegen vom ersten bis zum letzten Ton? Beide Töne zählen mit.",
      tipps: [
        "Grobbestimmung: Zähle die Stammtöne, also Linien und Zwischenräume, vom ersten bis zum letzten Ton.",
        "Der erste und der letzte Ton zählen mit. Ein Vorzeichen ist kein eigener Stammton.",
        `Schreibe die Namen ohne Vorzeichen auf, von ${tonName({ ...erster, vz: 0 })} bis ${tonName({ ...zweiter, vz: 0 })}. Wie viele sind das?`,
      ],
      erklaerung: `Von ${n1} bis ${n2} zählst du ${stamm.join(", ")}. Das sind ${stammText(zahl)}.${mitVz ? " Vorzeichen zählen dabei nicht mit." : ""}`,
      optionen: schritt1.optionen,
      richtig: schritt1.richtig,
    },
    {
      format: "S",
      titel: "Halbtonschritte zählen",
      auftrag: "Wie viele Halbtonschritte liegen zwischen den beiden Tönen? Der erste Ton zählt nicht.",
      reiz: klaviatur,
      tipps: [
        "Feinbestimmung: Zähle die Halbtonschritte auf der Klaviatur. Jede Taste ist ein Schritt, auch die schwarzen.",
        `Der erste Ton ist der Start und zählt nicht. Zwischen e und f und zwischen h und c liegt keine schwarze Taste.${abwaerts ? " Abwärts gehst du auf der Klaviatur nach links." : ""}`,
        mitVz
          ? "Ein ♯ erhöht den Ton um einen Halbton, ein ♭ erniedrigt ihn. Prüfe, welche Tasten die Noten wirklich meinen."
          : zahl === 1
            ? "Beide Noten stehen auf derselben Taste. Wie viele Schritte brauchst du dafür?"
            : `Gehe von ${n1} ${richtung} bis ${n2} und zähle bei jeder Taste einen Schritt.`,
      ],
      erklaerung: `Von ${n1} bis ${n2} sind es ${hsText(h)}. Der erste Ton ist der Start und zählt nicht.${mitVz && wirkt ? " Das Vorzeichen verschiebt eine Taste und ändert so die Zahl der Schritte." : ""}`,
      optionen: schritt2.optionen,
      richtig: schritt2.richtig,
    },
    {
      format: "S",
      titel: "Intervall benennen",
      auftrag: "Welches Intervall ist das? Nimm die Zahl der Stammtöne und die Halbtonschritte zusammen.",
      reiz: klaviatur,
      tipps: [
        "Die Stammtöne geben die Zahl, die Halbtonschritte die Art: groß, klein oder rein.",
        "Bei Sekunde, Terz, Sexte und Septime ist das große Intervall einen Halbtonschritt größer als das kleine. Prime, Quarte, Quinte und Oktave sind rein.",
        `Zu ${zahl} ${zahl === 1 ? "Stammton" : "Stammtönen"} passen: ${tabelleZurZahl(zahl)}. Vergleiche mit deinen Halbtonschritten.`,
      ],
      erklaerung: `${stammText(zahl)} und ${hsText(h)} ergeben ${akkusativ(e.name)}.${e.art === "tritonus" ? " Der Tritonus kann mit 4 oder 5 Stammtönen geschrieben sein, er heißt immer Tritonus." : ""}`,
      optionen: namen.optionen,
      richtig: namen.richtig,
    },
  ];
  return {
    id: KETTE_ID,
    seed,
    format: "C",
    ...kopf(ORT_HALBTONSCHRITTE),
    titel: "Intervall in drei Schritten",
    auftrag: "Bestimme das Intervall in drei Schritten. Lies die Noten von links nach rechts.",
    tipps: [
      "Erst zählst du die Stammtöne, dann die Halbtonschritte, am Ende liest du den Namen ab.",
      "Stammtöne zählen: Linien und Zwischenräume, der erste und der letzte Ton zählen mit. Halbtonschritte zählen: Tasten auf der Klaviatur, der erste Ton zählt nicht.",
      "Ein Vorzeichen ändert die Zahl der Stammtöne nicht, aber die Halbtonschritte.",
    ],
    erklaerung: `Von ${n1} bis ${n2}: ${stammText(zahl)}, ${hsText(h)}, das ist ${bestimmt(e.name)}.`,
    reiz: paarAnzeige(schluessel, paar, abwaerts),
    schritte,
    loesungsbild: { ...klaviatur, zaehlweg: true },
    inhalt: `${nm(u)} ${nm(o)}`,
  };
}

/** Auswahl-Optionen eines Schritts: die richtige Antwort und die Ablenker (mit Hinweis und Fehlercode), gemischt */
function optionenSchritt(z: Zufall, richtig: string, falsche: readonly { text: string; hinweis: string; fehlercode: string }[]) {
  return mischeOptionen(z, { text: richtig }, falsche);
}

// ---------------------------------------------------------------- Einträge

export const JG7_1_EINTRAEGE: Katalogeintrag[] = [
  eintrag(ORT_HALBTONSCHRITTE, {
    id: HALBTOENE_ID,
    format: "Z",
    titel: "Halbtonschritte und Namen",
    beschreibung: "Intervallnamen und die Zahl der Halbtonschritte einander zuordnen.",
    stufen: { 1: "Sieben Namen, drei Paare.", 2: "Alle Namen, auch von der Zahl zum Namen.", 3: "Auch große und kleine Intervalle derselben Zahl nebeneinander." },
    generator: halbtoeneAufgabe,
  }),
  eintrag(ORT_HALBTONSCHRITTE, {
    id: SCHRITTE_ID,
    format: "S",
    titel: "Halbtonschritte auf der Klaviatur",
    beschreibung: "Zwischen zwei markierten Tasten die Halbtonschritte zählen und das Intervall benennen.",
    stufen: { 1: "Weiße Tasten, bis fünf Halbtonschritte.", 2: "Auch schwarze Tasten, bis zwölf Halbtonschritte.", 3: "Zwei Oktaven, den Namen des Intervalls bestimmen." },
    generator: schritteAufgabe,
  }),
  eintrag(ORT_HALBTONSCHRITTE, {
    id: NOTENBILD_ID,
    format: "S",
    titel: "Halbtonschritte im Notenbild",
    beschreibung: "Zwischen zwei Noten die Halbtonschritte abzählen und die Halbtonstellen e–f und h–c beachten.",
    stufen: { 1: "Terz bis Sexte, Töne ohne Vorzeichen.", 2: "Bis zur Oktave, mit Hilfslinien.", 3: "Mit Vorzeichen an einer oder beiden Noten." },
    generator: notenbildAufgabe,
  }),
  eintrag(ORT_HALBTONSCHRITTE, {
    id: KETTE_ID,
    format: "C",
    titel: "Intervall in drei Schritten",
    beschreibung: "Ein Intervall Schritt für Schritt bestimmen: Stammtöne zählen, Halbtonschritte zählen, Namen ablesen.",
    stufen: { 1: "Violinschlüssel, aufwärts, ohne Vorzeichen, Sekunde bis Sexte und Tritonus.", 2: "Bis zur Oktave, auch Prime und Tritonus, auch abwärts.", 3: "Mit ♯ und ♭, auch abwärts und im Bassschlüssel." },
    generator: ketteAufgabe,
  }),
  eintrag(ORT_HALBTONSCHRITTE, {
    id: BESTIMMEN_ID,
    format: "S",
    titel: "Intervall genau bestimmen",
    beschreibung: "Zahl und Art (groß, klein, rein, Tritonus) eines Intervalls im Notenbild bestimmen.",
    stufen: { 1: "Violinschlüssel, große und reine Intervalle, dazu die kleine Sekunde.", 2: "Beide Schlüssel, auch kleine Intervalle und Tritonus, ein Drittel abwärts.", 3: "Mit Vorzeichen, Hilfslinien und höherer Note links." },
    generator: bestimmenAufgabe,
  }),
  eintrag(ORT_VERGLEICHEN, {
    id: GLEICH_ID,
    format: "S",
    titel: "Gleiches Intervall (Zahl und Art)",
    beschreibung: "Unter drei Notenpaaren das erkennen, das dasselbe Intervall zeigt wie das gezeigte.",
    stufen: { 1: "Beide Schlüssel, ohne Hilfslinien.", 2: "Mit Hilfslinien.", 3: "Mit Vorzeichen." },
    generator: gleichAufgabe,
  }),
  eintrag(ORT_VERGLEICHEN, {
    id: TASTE_ID,
    format: "K",
    titel: "Intervall bilden: Taste (Art)",
    beschreibung: "Auf der Klaviatur die Taste tippen, die ein Intervall über oder unter der markierten Taste bildet.",
    stufen: { 1: "Weiße Tasten, aufwärts, eine Oktave.", 2: "Auch schwarze Zieltasten und Tritonus, zwei Oktaven.", 3: "Auch schwarze Grundtasten und abwärts." },
    generator: tasteAufgabe,
  }),
  eintrag(ORT_VERGLEICHEN, {
    id: BILDEN_ID,
    format: "N",
    titel: "Intervall bilden: Note (Art)",
    beschreibung: "Über oder unter einem gezeigten Ton die Note mit dem richtigen Vorzeichen setzen.",
    stufen: { 1: "Ziel ohne Vorzeichen, Violinschlüssel.", 2: "Ziel mit Kreuz oder b, beide Schlüssel.", 3: "Grundton mit Vorzeichen, auch abwärts." },
    generator: bildenAufgabe,
  }),
  eintrag(ORT_VERGLEICHEN, {
    id: UMKEHREN_ID,
    format: "S",
    titel: "Intervall umkehren",
    beschreibung: "Das Intervall bestimmen, das entsteht, wenn der untere Ton eine Oktave höher gesetzt wird.",
    stufen: { 1: "Nur die Zahl, Notenpaare im Violinschlüssel.", 2: "Mit Art, Notenpaare und Text gemischt.", 3: "Notenpaare mit Vorzeichen, auch Tritonus." },
    generator: umkehrenAufgabe,
  }),
];
