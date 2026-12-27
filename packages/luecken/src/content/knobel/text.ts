// Lesbare Kurzfassung eines Bretts und eines Versuchs: für Textausgaben ohne Bild (MCP, Häufige Fehler, Meldungen) und zum Vorlesen.
import { eigeneArt, eigeneForm, eigenesKartenBild, eigenesZahlenBild } from "./arten";
import { leererStand, plaetzeVon } from "./brett";
import type { Brett, GrundBrett, KnobelRaetsel, Stand, Teil } from "./typen";
import { messwerte } from "./regeln";
import { feldText } from "./text-felder";
import { kinderDruecken } from "./lampen";

const mitPunkt = (text: string | null) => (text ? `. ${text}` : "");
const zeilenVon = <T>(werte: readonly T[], breite: number): T[][] => Array.from({ length: Math.ceil(werte.length / breite) }, (_, i) => werte.slice(i * breite, (i + 1) * breite));

/** Anordnung zeilenweise als Text; Plätze mit ihrer Karte oder „_“, mitlaufende Werte als „?“ */
function kartenText(brett: Extract<Brett, { art: "karten" }>, stand: Stand | null): string {
  const plaetze = plaetzeVon(brett);
  const reihen = new Map<number, { x: number; text: string }[]>();
  const lege = (teil: Extract<Teil, { k: "platz" | "text" | "wert" }>, text: string) => reihen.set(Math.round(teil.y * 2), [...(reihen.get(Math.round(teil.y * 2)) ?? []), { x: teil.x, text }]);
  for (const teil of brett.teile) {
    if (teil.k === "platz") { const k = stand?.art === "karten" ? stand.plaetze[plaetze.indexOf(teil)] : null; lege(teil, k === null || k === undefined ? "_" : brett.karten[k]?.text ?? "_"); }
    else if (teil.k === "text") lege(teil, teil.text);
    else if (teil.k === "wert") lege(teil, "?");
  }
  return [...reihen.entries()].sort((a, b) => a[0] - b[0]).map(([, reihe]) => reihe.sort((a, b) => a.x - b.x).map((r) => r.text).join(" ")).join(" / ");
}

/** Name eines Platzes ohne Stelle: „Tüte 1, Platz 2“ → „Tüte 1“ (Plätze mit demselben Namen gehören zusammen) */
const gruppeVon = (name: string | undefined) => (name?.includes(", ") ? name.slice(0, name.indexOf(", ")) : "");

/** Kartenbretter mit Bild in Worten; null = Anordnung zeilenweise */
function kartenBild(brett: Extract<Brett, { art: "karten" }>): string | null {
  const n = plaetzeVon(brett).length, arten = brett.teile.flatMap((t) => (t.k === "bild" ? [t.bild] : [])), hat = (art: string) => arten.find((b) => b.art === art);
  const tueten = arten.filter((b) => b.art === "tuete").length;
  if (tueten) return `${tueten} Tüten mit je ${n / tueten} Plätzen, Plätze dürfen leer bleiben`;
  if (hat("streifen")) return `${n} Plätze in einer Reihe, darunter je Anfangsstück ein Streifen mit der Teilung durch seine Länge`;
  const feld = hat("hunderterfeld");
  if (feld?.art === "hunderterfeld") return `${brett.schalter ? `Alle ${n} Karten liegen, Antippen nimmt weg` : `${n} Plätze`}, dazu das Hunderterfeld mit den Zahlen, die übrig bleiben${feld.ziel ? ` (umrandet: ${feld.ziel})` : ""}`;
  const korb = hat("korb");
  if (korb?.art === "korb") return `Korb mit ${korb.start} Pflaumen, dann ${n} Plätze nacheinander, nach jedem der Rest`;
  const netz = hat("ecken");
  if (netz?.art === "ecken") {
    const breite = Math.max(...netz.netz.map((z) => z[0])) + 1, hoehe = Math.max(...netz.netz.map((z) => z[1])) + 1, plaetze = plaetzeVon(brett);
    return `Würfelnetz (_ = Platz) ${Array.from({ length: hoehe }, (_, y) => Array.from({ length: breite }, (_, x) => { const i = netz.netz.findIndex((z) => z[0] === x && z[1] === y); return i < 0 ? "." : plaetze[i]?.fest !== undefined ? brett.karten[plaetze[i].fest!].text : "_"; }).join("")).join(" / ")}, dazu die acht Eckensummen`;
  }
  return null;
}

/** Versuch als kurzer Text (nur Zahlen, Zeichen und Koordinaten, nie frei Getipptes mit Buchstaben) */
export function standText(brett: Brett, stand: Stand): string {
  const eigen = eigeneArt(brett.art)?.standText(brett, stand) ?? eigeneForm(brett)?.standText?.(brett, stand);
  if (eigen !== undefined) return eigen;
  if (brett.art === "karten" && stand.art === "karten") {
    const plaetze = plaetzeVon(brett), lang = brett.karten.some((k) => k.text.length > 6);
    return stand.plaetze.map((k, i) => (i === 0 ? "" : gruppeVon(plaetze[i].name) !== gruppeVon(plaetze[i - 1].name) ? " / " : lang ? ", " : " ") + (k === null ? "_" : brett.karten[k]?.text ?? "_")).join("");
  }
  if (brett.art === "faerben" && stand.art === "faerben" && brett.lampen) return `Kinder ${kinderDruecken(stand.farben).join(", ") || "keine"}`;
  if (brett.art === "faerben" && stand.art === "faerben") return zeilenVon(stand.farben, brett.spalten).map((z) => z.map((f) => (f === 1 ? "x" : f === 2 ? "o" : f === 3 ? "-" : ".")).join("")).join(" / ");
  if (stand.art === "punkte") return stand.punkte.map((p) => `(${p.join("|")})`).join(" ") || "keine Punkte";
  if (brett.art === "bauen" && stand.art === "bauen") return zeilenVon(stand.hoehen, brett.spalten).map((z) => z.join(" ")).join(" / ");
  if (brett.art === "zahlen" && stand.art === "zahlen" && brett.gruppen) return gruppenText(brett, (i) => (/^-?\d[\d,]*$/.test(stand.texte[i] ?? "") ? stand.texte[i].replace("-", "−").replace(/,$/, "") : "_"));
  if (brett.art === "zahlen" && stand.art === "zahlen") return brett.felder.map((f, i) => `${brett.bild && f.titel ? f.titel : f.name} = ${/^-?[\d,]*$/.test(stand.texte[i] ?? "") && stand.texte[i] ? stand.texte[i].replace("-", "−") : "?"}`).join(", ");
  return "";
}

/** Brüche und Felder in einer Zeile: „3/4 + _/6 = 1“ */
const gruppenText = (brett: Extract<Brett, { art: "zahlen" }>, feld: (i: number) => string): string => {
  const nach = (name: string) => feld(brett.felder.findIndex((f) => f.name === name));
  return (brett.gruppen ?? []).map((g) => (typeof g === "string" ? g : "bruch" in g ? `${nach(g.bruch[0])}/${nach(g.bruch[1])}` : nach(g.feld))).join(" ");
};

function zahlenBildText(brett: Extract<Brett, { art: "zahlen" }>): string {
  const grenzen = [...new Set(brett.felder.map((f) => (f.bis === undefined ? "" : `${f.von ?? 0} bis ${f.bis}`.replaceAll("-", "−").replaceAll(".", ","))))].filter(Boolean);
  const teil = brett.bild;
  const was = !teil ? "" : teil.art === "maschine" ? (teil.maschine.rechne === "ziffernsumme" ? `. Die Maschine rechnet Ziffernsumme mal ${teil.maschine.mal}` : `. Die Maschine rechnet größte minus kleinste Zahl aus den Ziffern${teil.maschine.dazu ? ` plus ${teil.maschine.dazu}` : ""}`)
    : teil.art === "teich" ? `. Je Nacht wird aus einem Blatt ${teil.faktor === 3 ? "drei" : "zwei"}` : teil.art === "folge" ? ". Jede weitere Zahl ist die Summe der zwei davor" : teil.art === "automat" ? ". Der Automat zeigt den Bruch als Kommazahl" : teil.art === "wuerfel" ? ". Eingestellt wird die Zahl der Würfel je Kantenlänge" : mitPunkt(eigenesZahlenBild(teil, brett));
  return `${grenzen.length ? ` (erlaubt ${grenzen.join(" und ")})` : ""}${was}`;
}

/** Brett in Worten, ohne Lösung */
export function brettText(ganz: Brett): string {
  const eigen = eigeneArt(ganz.art)?.brettText(ganz) ?? eigeneForm(ganz)?.brettText?.(ganz);
  if (eigen !== undefined) return eigen;
  const brett = ganz as GrundBrett;
  switch (brett.art) {
    case "karten": return `Karten legen (${brett.mehrfach ? "jede beliebig oft" : "jede höchstens einmal"}): ${brett.karten.map((k) => k.text).join(", ")}. ${kartenBild(brett) ?? `Plätze (_), zeilenweise: ${kartenText(brett, leererStand(brett))}`}${brett.teile.map((t) => mitPunkt(t.k === "bild" ? eigenesKartenBild(t.bild, brett) : null)).join("")}`;
    case "faerben": return `Kästchen färben: Feld mit ${brett.spalten} Spalten und ${brett.zeilen === 1 ? "1 Zeile" : `${brett.zeilen} Zeilen`}, ${brett.farben === 1 ? "eine Farbe" : "zwei Farben"}`
      + (brett.fest?.length ? `, schon gefärbt (Spalte|Zeile): ${brett.fest.map(([x, y]) => `(${x + 1}|${y + 1})`).join(" ")}` : "") + (brett.frei?.length ? `, ohne ${brett.frei.length} Kästchen` : "")
      + (brett.texte?.some(Boolean) ? `, beschriftet: ${brett.texte.join(" ")}` : "") + feldText(brett);
    case "punkte": return `Punkte setzen: Gitter von 0 bis ${brett.xMax} und 0 bis ${brett.yMax}` + (brett.fest?.length ? `, gegeben ${brett.fest.map((p) => `${p.name ?? ""}(${p.bei.join("|")})`).join(", ")}` : "") + feldText(brett);
    case "bauen": return `Mit Würfeln bauen: Grundfläche ${brett.spalten} mal ${brett.zeilen}, Türme höchstens ${brett.hoch} hoch` + (brett.fest?.length ? `, fest ${brett.fest.map(([x, y, h]) => `(${x + 1}|${y + 1}) Höhe ${h}`).join(", ")}` : "") + feldText(brett);
    case "zahlen": if (brett.gruppen) return `Zahlen einstellen (_ = Feld): ${gruppenText(brett, (i) => brett.felder[i].fest?.replace("-", "−") ?? "_")}${zahlenBildText(brett)}`;
      return `Zahlen einstellen: ${brett.felder.map((f, i) => `${f.name}${f.titel ? ` (${f.titel})` : ""}${brett.zwischen?.[i] ? ` ${brett.zwischen[i]}` : i < brett.felder.length - 1 ? "," : ""}`).join(" ")}${brett.danach ? ` ${brett.danach}` : ""}${zahlenBildText(brett)}`;
  }
}

export const loesungText = (raetsel: KnobelRaetsel): string => standText(raetsel.brett, raetsel.loesung);

/** Messwerte eines Versuchs in einem Satz (Vorlesen, Protokoll) */
export const messText = (raetsel: KnobelRaetsel, stand: Stand, geprueft: Stand | null = stand): string => messwerte(raetsel, stand, geprueft).map((m) => `${m.name} ${m.offen ? "offen" : m.wert}${m.alt ? " (zuletzt geprüft)" : ""}`).join(", ");
