// Lesbare Kurzfassung eines Bretts und eines Versuchs: für Textausgaben ohne Bild (MCP, Häufige Fehler, Meldungen) und zum Vorlesen.
import { plaetzeVon } from "./brett";
import type { Brett, KnobelRaetsel, Stand, Teil } from "./typen";
import { messwerte } from "./regeln";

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

/** Versuch als kurzer Text (nur Zahlen, Zeichen und Koordinaten, nie frei Getipptes mit Buchstaben) */
export function standText(brett: Brett, stand: Stand): string {
  if (brett.art === "karten" && stand.art === "karten") return stand.plaetze.map((k) => (k === null ? "_" : brett.karten[k]?.text ?? "_")).join(" ");
  if (brett.art === "faerben" && stand.art === "faerben") return zeilenVon(stand.farben, brett.spalten).map((z) => z.map((f) => (f === 0 ? "." : f === 1 ? "x" : "o")).join("")).join(" / ");
  if (stand.art === "punkte") return stand.punkte.map((p) => `(${p.join("|")})`).join(" ") || "keine Punkte";
  if (brett.art === "bauen" && stand.art === "bauen") return zeilenVon(stand.hoehen, brett.spalten).map((z) => z.join(" ")).join(" / ");
  if (brett.art === "zahlen" && stand.art === "zahlen") return brett.felder.map((f, i) => `${f.name} = ${/^[\d,]*$/.test(stand.texte[i] ?? "") && stand.texte[i] ? stand.texte[i] : "?"}`).join(", ");
  return "";
}

/** Brett in Worten, ohne Lösung */
export function brettText(brett: Brett): string {
  switch (brett.art) {
    case "karten": return `Karten legen (${brett.mehrfach ? "jede beliebig oft" : "jede höchstens einmal"}): ${brett.karten.map((k) => k.text).join(", ")}. Plätze (_), zeilenweise: ${kartenText(brett, null)}`;
    case "faerben": return `Kästchen färben: Feld mit ${brett.spalten} Spalten und ${brett.zeilen} Zeilen, ${brett.farben === 1 ? "eine Farbe" : "zwei Farben"}`
      + (brett.fest?.length ? `, schon gefärbt (Spalte|Zeile): ${brett.fest.map(([x, y]) => `(${x + 1}|${y + 1})`).join(" ")}` : "") + (brett.frei?.length ? `, ohne ${brett.frei.length} Kästchen` : "")
      + (brett.texte?.some(Boolean) ? `, beschriftet: ${brett.texte.join(" ")}` : "");
    case "punkte": return `Punkte setzen: Gitter von 0 bis ${brett.xMax} und 0 bis ${brett.yMax}` + (brett.fest?.length ? `, gegeben ${brett.fest.map((p) => `${p.name ?? ""}(${p.bei.join("|")})`).join(", ")}` : "");
    case "bauen": return `Mit Würfeln bauen: Grundfläche ${brett.spalten} mal ${brett.zeilen}, Türme höchstens ${brett.hoch} hoch` + (brett.fest?.length ? `, fest ${brett.fest.map(([x, y, h]) => `(${x + 1}|${y + 1}) Höhe ${h}`).join(", ")}` : "");
    case "zahlen": return `Zahlen einstellen: ${brett.felder.map((f, i) => `${f.name}${f.titel ? ` (${f.titel})` : ""}${brett.zwischen?.[i] ? ` ${brett.zwischen[i]}` : i < brett.felder.length - 1 ? "," : ""}`).join(" ")}${brett.danach ? ` ${brett.danach}` : ""}`;
  }
}

export const loesungText = (raetsel: KnobelRaetsel): string => standText(raetsel.brett, raetsel.loesung);

/** Messwerte eines Versuchs in einem Satz (Vorlesen, Protokoll) */
export const messText = (raetsel: KnobelRaetsel, stand: Stand): string => messwerte(raetsel, stand).map((m) => `${m.name} ${m.offen ? "offen" : m.wert}`).join(", ");
