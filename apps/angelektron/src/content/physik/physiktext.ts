// Textform der Physik-Darstellungen für Vorlesen, Gutachter-Auszüge (scripts/dump-tasks.ts) und MCP (server/mcp/tasktext.ts).
// `mark` verpackt eine Lücke (dump: „[[4]]“, MCP: „[1]“ mit Lösung in der Liste); die Zahlen stehen mit Komma wie im Unterricht.
import type { BewegungContent, FreitextGap, GroesseContent, SimContent, SkalaContent, UmstellenContent, KisatzGap, KaestchenContent, KontenContent, KontenStelle, KettenbauContent } from "../types";
import { formatInput } from "../check";
import { umstellenText as umstellenLoesung } from "./umstellen";
import { deZahl, messwert } from "./skalaGeo";
import { ENERGIEN, energyName } from "./energie";
import { geraetVonKennung } from "./geraete-wissen";
import { SATZ_MAX_ZEICHEN, musterSatz, musterVon, musterWahl, satzAusWahl } from "./satz-wissen";
import { karteText, kettenGlieder } from "./kettencheck";
import { KONTEN, kaestchenText, type KontoId } from "./konten";
import { kontenOrder } from "./kontenorder";
import { hatTImmer, sceneInfo } from "./sims";

type Mark = (answer: string) => string;

/** „Stelle C: H 0 · B 8 (Summe 8)“; zu zeichnende Konten erscheinen als Lücke */
export function stelleText(stelle: KontenStelle, order: readonly KontoId[], mark: Mark): string {
  const parts: string[] = [];
  let sum = 0;
  for (const id of order) {
    const fixed = stelle.values?.[id];
    const drawn = stelle.draw ? stelle.draw.accounts.indexOf(id) : -1;
    if (drawn >= 0 && stelle.draw) { parts.push(`${id} ${mark(kaestchenText(stelle.draw.answer[drawn]))}`); sum += stelle.draw.answer[drawn]; }
    else if (fixed !== undefined) { parts.push(`${id} ${kaestchenText(fixed)}`); sum += fixed; }
  }
  return `Stelle ${stelle.label ?? "–"}${stelle.caption ? ` (${stelle.caption})` : ""}: ${parts.join(" · ")} (Summe ${kaestchenText(stelle.sumWert ?? sum)})`;
}

export function kontenText(c: KontenContent, mark: Mark): string {
  const order = kontenOrder(c);
  const names = order.map((id) => `${id} ${KONTEN[id].name}`).join(", ");
  const drawing = c.stellen.some((s) => s.draw);
  return `Energiekonten${c.title ? " „" + c.title + "“" : ""} (Säulen aus Kästchen, Skala ${c.scale}${c.sum ? ", mit Σ-Säule" : ""}; ${names})${drawing ? ", Säulen zeichnen" : ""}: `
    + c.stellen.map((s) => stelleText(s, order, mark)).join(" | ");
}

export function kaestchenStripText(c: KaestchenContent, mark: Mark): string {
  const legend = "gelb = Strahlungsenergie, rot = thermische Energie an die Umgebung";
  if (c.draw) {
    return `Kästchenstreifen${c.title ? " „" + c.title + "“" : ""} aus ${c.draw.n} Kästchen (${legend}), färben: ${mark(`${c.draw.answer.strahlung}× gelb, ${c.draw.answer.umgebung}× rot`)}`;
  }
  const cells = c.cells ?? [];
  const n = c.n ?? cells.length;
  const count = (f: "strahlung" | "umgebung") => cells.filter((x) => x === f).length;
  return `Kästchenstreifen${c.title ? " „" + c.title + "“" : ""} aus ${n} Kästchen (${legend}): ${count("strahlung")}× gelb, ${count("umgebung")}× rot, ${n - count("strahlung") - count("umgebung")}× leer`;
}

/** Freitext „Nenne ein Gerät“: Frage, Beispiele für richtige Antworten (als Lücke) und die vier Karten des Auswahl-Rückfalls */
export function freitextText(c: FreitextGap, mark: Mark): string {
  const energie = (form: keyof typeof ENERGIEN) => ENERGIEN[form].name;
  const frage = c.frage.art === "speicher" ? `Speicher für ${energie(c.frage.energie)}` : `Eingang ${energie(c.frage.eingang)}, Ziel ${energie(c.frage.ziel)}`;
  const namen = (kennungen: readonly string[]) => kennungen.map((k) => geraetVonKennung(k)?.name ?? k);
  const beispiele = namen(c.liste.richtig).slice(0, 4).join(", ");
  const karten = c.auswahl.map((k) => `${geraetVonKennung(k)?.name ?? k}${c.liste.richtig.includes(k) ? "*" : ""}`).join(" · ");
  return `${c.label ? c.label + ": " : ""}Freitext, Name tippen (${frage}; ${c.liste.richtig.length} Geräte der Liste sind richtig${c.verschieden !== undefined ? ", nicht dasselbe Gerät wie im Feld davor" : ""}): ${mark(`z. B. ${beispiele}`)}\n  Rückfall ohne KI, Auswahl (* = richtig): ${karten}`;
}

/** KI-Freitext mit Satz (A und B): Aufgabe, Musterlösung (als Lücke) und der Rückfall mit Satzbausteinen */
export function kisatzText(c: KisatzGap, mark: Mark): string {
  const muster = musterVon(c.aufgabe);
  const art = c.aufgabe.art === "wandler" ? "Satz zum Gerät" : "Satz zum Ort der Energie";
  const was = muster.art === "wandler" ? muster.name : muster.wer;
  const wahl = musterWahl(c.aufgabe);
  return `${c.label ? c.label + ": " : ""}Freitext, ${art} (${was}${c.aufgabe.art === "wandler" && c.aufgabe.mitUmgebung ? ", mit Energie an die Umgebung" : ""}; höchstens ${SATZ_MAX_ZEICHEN} Zeichen): ${mark(`z. B. ${musterSatz(muster)}`)}\n  Rückfall ohne KI, Satzbausteine: ${satzAusWahl(c.aufgabe, wahl)}`;
}

export function bewegungText(c: BewegungContent): string {
  const info = sceneInfo(c.scene);
  const first = info.marks[0].name, last = info.marks[info.marks.length - 1].name;
  const extras = [
    c.focus ? `steht an Stelle ${c.focus}` : "",
    c.startHeight !== undefined ? `Starthöhe ${kaestchenText(c.startHeight)}${c.scene === "achterbahn" && c.startAdjust ? " (Regler)" : ""}` : "",
    c.noPlay ? "ohne Abspielen (nur Anzeige und Zollstock)" : "",
    c.scene === "achterbahn" && c.startHeight === undefined && c.startAdjust ? "Regler für die Starthöhe" : "",
    c.scene === "kugelbahn" ? (c.battery === false ? "ohne Batterie" : "mit Batterie") + (c.inside ? ", Blick in den Sockel" : "") : "",
    c.heatmap ? "Wärmebild möglich" : "",
    c.showKonten ? "Energiekonten laufen mit" : "",
  ].filter(Boolean);
  return `Simulation ${info.title} mit Stellen ${first}–${last} (${hatTImmer(c.scene) ? "einmaliger Ablauf" : `Reibung ${c.friction ? "an" : "aus"}`})${extras.length ? ", " + extras.join(", ") : ""}${c.caption ? `. ${c.caption}` : ""}`;
}

/** Größe mit Einheit: Beschriftung, Lösung (Maßzahl und Einheit), Bedingungen der Prüfung, Einheitenleiste */
export function groesseText(c: GroesseContent, mark: Mark): string {
  const gap = c.draw;
  const extras = [
    gap.unitMode === "exact" ? `nur in ${gap.unit}` : "jede Einheit derselben Größe",
    gap.absTolerance !== undefined ? `Toleranz ±${formatInput(gap.absTolerance)} ${gap.unit}` : `Toleranz ${formatInput((gap.relTolerance ?? 0.01) * 100)} %`,
    gap.units?.length ? `Einheitenleiste: ${gap.units.join(", ")}` : "",
  ].filter(Boolean);
  return `Größe mit Einheit${gap.label ? ` ${gap.label}` : ""}: ${mark(`${formatInput(gap.answer)} ${gap.unit}`)} (${extras.join("; ")})`;
}

/** Formel umstellen: Ausgangsformel, Ziel, Lösung (rechte Seite) und die erlaubten Zeichen */
export function umstellenText(c: UmstellenContent, mark: Mark): string {
  const gap = c.draw;
  const left = (gap.label?.replace(/\s*=\s*$/, "") ?? gap.ziel);
  return `Formel umstellen: ${gap.formel}, gesucht ${gap.ziel}: ${left} = ${mark(umstellenLoesung(gap).replace(/^[^=]*=\s*/, ""))} (Zeichen: ${gap.symbols.join(", ")}; Prüfung mit positiven Zufallswerten)`;
}

/** Energiekette bauen: Anfang, Ziel, Plätze, Karten mit dem, was sie aufnehmen und abgeben, und die Musterlösung als Lösung der Lücke */
export function kettenbauText(c: KettenbauContent, mark: Mark): string {
  const gap = c.draw;
  const extras = [
    gap.doppel !== undefined ? `Doppelplatz für den Speicher auf den Plätzen ${gap.doppel + 1} und ${gap.doppel + 2}` : "",
    gap.leer ? `${gap.leer === 1 ? "ein Platz darf" : gap.leer + " Plätze dürfen"} leer bleiben` : "",
    gap.maxWandler !== undefined ? `höchstens ${gap.maxWandler} Wandler (ein Speicher zählt als einer)` : "",
    gap.fest?.some(Boolean) ? "feste Karten: " + gap.fest.flatMap((id, i) => (id ? [`Platz ${i + 1} ${gap.karten.find((k) => k.id === id)?.name ?? id}`] : [])).join(", ") : "",
    gap.pfeile === "auto" ? "die Pfeile beschriften sich selbst" : "das Kind beschriftet die Pfeile",
  ].filter(Boolean);
  const names = kettenGlieder(gap, gap.answer.slots).map((glied) => glied.karte.name).join(" → ");
  const arrows = gap.pfeile === "kind" ? "; Pfeile: " + gap.answer.arrows.flatMap((form) => (form ? [energyName(form)] : [])).join(" → ") : "";
  return `Energiekette bauen: Anfang ${energyName(gap.start)} („${c.startText}“), ${gap.places} ${gap.places === 1 ? "Platz" : "Plätze"}, Ziel ${energyName(gap.ziel)} („${c.zielText}“); ${extras.join("; ")}. Karten: ${gap.karten.map(karteText).join(" | ")}. Musterlösung: ${mark(names + arrows)}`;
}

/** Messgerät zum Ablesen: Art, Skala, Einstellung und der angezeigte Wert (als Lösung markiert) */
export function skalaText(c: SkalaContent, mark: Mark): string {
  const g = c.geraet;
  const z = deZahl;
  const wert = (v: number, einheit: string) => mark(`${z(v)} ${einheit}`);
  const cap = c.caption ? `. ${c.caption}` : "";
  switch (g.art) {
    case "zeiger": return `Messgerät Zeigerinstrument (${g.bereiche.map((b) => `0 bis ${z(b.max)} ${g.einheit} in ${b.teile} Skalenteilen`).join("; ")}), eingestellt auf ${z(g.bereiche[g.bereich].max)} ${g.einheit}: Zeiger bei ${wert(g.wert, g.einheit)}${cap}`;
    case "thermometer": return `Messgerät Thermometer (${z(g.min)} bis ${z(g.max)} ${g.einheit}, Skalenteil ${z(g.teil)}): zeigt ${wert(g.wert, g.einheit)}${cap}`;
    case "messzylinder": return `Messgerät Messzylinder (bis ${z(g.max)} ${g.einheit}, Skalenteil ${z(g.teil)}, Meniskus): Füllstand ${wert(g.wert, g.einheit)}${cap}`;
    case "kraftmesser": return `Messgerät Kraftmesser (bis ${z(g.max)} ${g.einheit}, Skalenteil ${z(g.teil)}): zeigt ${wert(g.wert, g.einheit)}${cap}`;
    case "lineal": return `Messgerät Lineal (bis ${z(g.max)} cm, Striche je mm): Gegenstand von ${z(g.von)} cm bis ${z(g.bis)} cm, Länge ${wert(messwert(g), "cm")}${cap}`;
    case "messschieber": return `Messgerät Messschieber (Nonius, 0,1 mm): Öffnung ${wert(g.wert, "mm")}${cap}`;
    case "oszilloskop": return `Messgerät Oszilloskop (10 × 8 Kästchen, Zeit ${g.zeitText} je Kästchen, Spannung ${g.spannungText} je Kästchen): ${g.kurve.form}, Amplitude ${mark(`${z(g.kurve.amplitude)} Kästchen`)}, Periode ${mark(`${z(g.kurve.periode)} Kästchen`)}${g.kurve.phase ? `, um ${z(g.kurve.phase)} Kästchen verschoben` : ""}${cap}`;
  }
}

/** Simulation der Oberstufe: Art, Startzustand und gesperrte Regler (die Antworten stehen in den Feldern der Aufgabe) */
export function simText(c: SimContent): string {
  const start = Object.entries(c.start ?? {}).map(([k, v]) => `${k} = ${typeof v === "boolean" ? (v ? "an" : "aus") : String(v).replace(".", ",")}`).join(", ");
  return `Simulation ${c.sim} (3D mit Reglern${c.tabelle === false ? "" : " und Messtabelle"})${start ? `, Start: ${start}` : ""}${c.gesperrt?.length ? `, gesperrt: ${c.gesperrt.join(", ")}` : ""}${c.caption ? `. ${c.caption}` : ""}`;
}
