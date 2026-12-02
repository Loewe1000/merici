// Energieflussbild mit Bandbreiten (Format „sankey“, Klasse 7): Rechnung, Prüfung der Lücke (gap: "sankey"), Leer- und Lösungseingabe, Text, Anordnung der Bänder.
// Ein Eingang links, Bänder verzweigen nach rechts; die Breite eines Bandes ist proportional zu seinem Wert, die Summe der Bänder ist der Eingang.
// Gerechnet wird nur mit den Werten der Bänder, nie mit Pixeln. Die Anordnung (sankeyLayout) liefert Zahlen für die Zeichnung (ui/content/sankey.tsx).
import type { GapInput, GapVerdict, SankeyBild, SankeyGap } from "../types";

type SankeyInput = Extract<GapInput, { kind: "sankey" }>;

const NBSP = " ";

/** Zahl deutsch (Komma, Tausendergruppen ab 10 000 mit schmalem Leerzeichen) */
export function zahlText(n: number): string {
  const [ganz, nach] = String(Math.round(n * 1000) / 1000).split(".");
  const g = ganz!.replace(/\B(?=(\d{3})+(?!\d))/g, ganz!.replace("-", "").length >= 5 ? " " : "");
  return nach ? `${g},${nach}` : g;
}

/** Wert mit Einheit („12 kJ“, „35 %“) */
export const wertText = (n: number, einheit: SankeyBild["einheit"]): string => `${zahlText(n)}${NBSP}${einheit ?? ""}`.trim();

/** Summe aller Bänder = Eingang */
export const eingangWert = (bild: SankeyBild): number => bild.baender.reduce((s, b) => s + b.wert, 0);

/** Wert des verdeckten Bandes (gesucht in modus "zahl"), sonst null */
export function verdecktIndex(bild: SankeyBild): number {
  return bild.baender.findIndex((b) => b.verdeckt);
}

const maxIndizes = (bild: SankeyBild, schmal: boolean): number[] => {
  const ziel = schmal ? Math.min(...bild.baender.map((b) => b.wert)) : Math.max(...bild.baender.map((b) => b.wert));
  return bild.baender.flatMap((b, i) => (b.wert === ziel ? [i] : []));
};

/** Indizes der Bänder, die die Lücke verlangt (bei „breitestes“ und „schmalstes“ genügt eines davon) */
export function richtigeBaender(gap: SankeyGap): number[] {
  const bild = gap.bild;
  switch (gap.ziel ?? "auswahl") {
    case "breitestes": return maxIndizes(bild, false);
    case "schmalstes": return maxIndizes(bild, true);
    case "umgebung": return bild.baender.flatMap((b, i) => (b.umgebung ? [i] : []));
    default: return [...(gap.richtig ?? [])].sort((a, b) => a - b);
  }
}

export const sankeyLeer = (): SankeyInput => ({ kind: "sankey", wahl: [], zahl: "" });

export function sankeySolution(gap: SankeyGap): SankeyInput {
  if (gap.modus === "zahl") {
    const i = verdecktIndex(gap.bild);
    return { kind: "sankey", wahl: [], zahl: i < 0 ? "" : zahlText(gap.bild.baender[i]!.wert) };
  }
  const r = richtigeBaender(gap);
  return { kind: "sankey", wahl: gap.ziel === "breitestes" || gap.ziel === "schmalstes" ? r.slice(0, 1) : r, zahl: "" };
}

/** Getippte Zahl lesen (Komma oder Punkt); null, wenn keine Zahl */
export function zahlLesen(text: string): number | null {
  const t = text.trim().replace(/ | |\s/g, "").replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

const name = (bild: SankeyBild, i: number) => `„${bild.baender[i]!.name}“`;

export function checkSankeyGap(gap: SankeyGap, input: SankeyInput): GapVerdict {
  const bild = gap.bild;
  if (gap.modus === "zahl") return checkZahl(gap, input);
  const wahl = [...new Set(input.wahl)].filter((i) => i >= 0 && i < bild.baender.length).sort((a, b) => a - b);
  if (!wahl.length) return { status: "empty" };
  const ziel = gap.ziel ?? "auswahl";
  const richtig = richtigeBaender(gap);
  const gesucht = gap.gesucht ? gap.gesucht : ziel === "breitestes" ? "das breiteste Band" : ziel === "schmalstes" ? "das schmalste Band" : ziel === "umgebung" ? "die Bänder, die an die Umgebung gehen" : "das gesuchte Band";
  if (ziel === "breitestes" || ziel === "schmalstes") {
    if (wahl.length === 1 && richtig.includes(wahl[0]!)) return { status: "ok" };
    if (wahl.length > 1) return { status: "error", message: `Du sollst nur ein Band wählen: ${gesucht}. Tippe die anderen wieder ab.`, code: "sankey.zu-viele", tag: "mehrere Bänder gewählt" };
    const i = wahl[0]!;
    const breit = ziel === "breitestes";
    const gegen = maxIndizes(bild, breit);
    if (gegen.includes(i)) {
      return breit
        ? { status: "error", message: "Das ist das schmalste Band, nicht das breiteste. Je breiter ein Band ist, desto mehr Energie fließt hindurch.", code: "sankey.schmalstes-statt-breitestes", tag: "schmalstes statt breitestes Band" }
        : { status: "error", message: "Das ist das breiteste Band, nicht das schmalste. Je schmaler ein Band ist, desto weniger Energie fließt hindurch.", code: "sankey.breitestes-statt-schmalstes", tag: "breitestes statt schmalstes Band" };
    }
    if (bild.baender[i]!.umgebung) {
      return { status: "error", message: `Das Band ${name(bild, i)} geht an die Umgebung, es ist aber nicht ${breit ? "das breiteste" : "das schmalste"}. Vergleiche die Breiten aller Bänder.`, code: "sankey.umgebung-gewaehlt", tag: "Band an die Umgebung gewählt" };
    }
    return { status: "error", message: `Das Band ${name(bild, i)} ist ${breit ? "schmaler als das breiteste" : "breiter als das schmalste"}. Vergleiche die Breiten aller Bänder.`, code: "sankey.anderes-band", tag: breit ? "nicht das breiteste Band" : "nicht das schmalste Band" };
  }
  const zuViel = wahl.filter((i) => !richtig.includes(i));
  const fehlt = richtig.filter((i) => !wahl.includes(i));
  if (!zuViel.length && !fehlt.length) return { status: "ok" };
  if (zuViel.length) {
    const i = zuViel[0]!;
    const b = bild.baender[i]!;
    if (ziel === "umgebung") return { status: "error", message: `Das Band ${name(bild, i)} geht nicht an die Umgebung. Es führt zu etwas, das genutzt wird. Gesucht sind ${gesucht}.`, code: "sankey.nuetzlich-gewaehlt", tag: "nützliches Band gewählt" };
    if (b.umgebung) return { status: "error", message: `Das Band ${name(bild, i)} geht an die Umgebung. Gesucht ist etwas anderes: ${gesucht}. Lies die Beschriftung an den Bändern.`, code: "sankey.umgebung-gewaehlt", tag: "Band an die Umgebung gewählt" };
    return { status: "error", message: `Das Band ${name(bild, i)} ist nicht gesucht. Gesucht ist ${gesucht}. Lies die Beschriftung an den Bändern.`, code: "sankey.falsches-band", tag: "falsches Band gewählt" };
  }
  return { status: "error", message: richtig.length > 1 ? `Das stimmt schon, aber es fehlt noch mindestens ein Band. Gesucht sind ${gesucht}.` : `Das ist nicht das gesuchte Band. Gesucht ist ${gesucht}.`, code: "sankey.band-fehlt", tag: "Band fehlt" };
}

function checkZahl(gap: SankeyGap, input: SankeyInput): GapVerdict {
  const bild = gap.bild;
  const v = verdecktIndex(bild);
  if (v < 0) return { status: "error" };
  if (!input.zahl.trim()) return { status: "empty" };
  const z = zahlLesen(input.zahl);
  if (z === null) return { status: "error", message: "Schreib eine Zahl in das Feld, zum Beispiel 25. Die Einheit steht schon dahinter.", code: "sankey.keine-zahl", tag: "keine Zahl" };
  const soll = bild.baender[v]!.wert;
  const tol = gap.toleranz ?? 0;
  if (Math.abs(z - soll) <= tol + 1e-9) return { status: "ok" };
  const gesamt = eingangWert(bild);
  const andere = gesamt - soll;
  const einheit = bild.einheit ? `${NBSP}${bild.einheit}` : "";
  if (Math.abs(z - gesamt) < 1e-9) return { status: "error", message: "Das ist die Zahl am Eingang. Dieses Band bekommt nur den Teil, den die anderen Bänder übrig lassen.", code: "sankey.eingang-genommen", tag: "Zahl vom Eingang genommen" };
  if (Math.abs(z - andere) < 1e-9 && andere > 0) return { status: "error", message: "Du hast die anderen Bänder zusammengezählt. Alle Bänder zusammen müssen so viel ergeben wie am Eingang. Wie viel fehlt dann noch?", code: "sankey.nur-summe", tag: "andere Bänder nur addiert" };
  if (bild.baender.some((b, i) => i !== v && !b.verdeckt && Math.abs(b.wert - z) < 1e-9)) return { status: "error", message: "Diese Zahl steht schon an einem anderen Band. Gesucht ist die Zahl für das Band ohne Wert, passend zur Breite.", code: "sankey.zahl-abgeschrieben", tag: "Zahl eines anderen Bandes abgeschrieben" };
  if (z > gesamt) return { status: "error", message: `Das ist mehr als am Eingang (${zahlText(gesamt)}${einheit}). Kein Band kann mehr Energie führen, als hineinfließt.`, code: "sankey.mehr-als-eingang", tag: "mehr als am Eingang" };
  return { status: "error", message: `Rechne noch einmal nach: Alle Bänder zusammen müssen genau ${zahlText(gesamt)}${einheit} ergeben, so viel wie am Eingang.`, code: "sankey.falsche-zahl", tag: "falsche Zahl" };
}

// ---------------------------------------------------------------------------
// Texte (Lehrkraft, KI, Protokoll)

const bandText = (bild: SankeyBild, mitWert: boolean, versteckt = false) =>
  bild.baender.map((b) => `${b.name}${mitWert && bild.werte && !(versteckt && b.verdeckt) ? ` ${wertText(b.wert, bild.einheit)}` : ""}${b.umgebung ? " (an die Umgebung)" : ""}`).join(", ");

export function bildText(bild: SankeyBild, versteckt = false): string {
  const kopf = `Energieflussbild${bild.titel ? ` „${bild.titel}“` : ""}: Eingang „${bild.eingang.name}“${bild.werte ? ` (${wertText(eingangWert(bild), bild.einheit)})` : ""}, Bänder nach rechts (Breite gibt den Anteil): ${bandText(bild, true, versteckt)}`;
  return kopf;
}

export function sankeyText(c: { draw?: SankeyGap; bild?: SankeyBild; hervor?: number[] }, mark: (answer: string) => string): string {
  const g = c.draw;
  if (g) {
    if (g.modus === "zahl") {
      const i = verdecktIndex(g.bild);
      return `${bildText(g.bild, true)}; Zahl für das Band ohne Wert ergänzen${g.bild.einheit ? ` (in ${g.bild.einheit})` : ""}; ${mark(i < 0 ? "?" : wertText(g.bild.baender[i]!.wert, g.bild.einheit))}`;
    }
    const r = sankeySolution(g).wahl;
    const was = g.gesucht ?? (g.ziel === "breitestes" ? "das breiteste Band" : g.ziel === "schmalstes" ? "das schmalste Band" : g.ziel === "umgebung" ? "die Bänder an die Umgebung" : "gesuchtes Band");
    return `${bildText(g.bild, false)}; Band antippen: ${was}; ${mark(r.map((i) => g.bild.baender[i]!.name).join(" und "))}`;
  }
  if (!c.bild) return "Energieflussbild";
  const hervor = (c.hervor ?? []).map((i) => c.bild!.baender[i]?.name).filter(Boolean);
  return `${bildText(c.bild)}${hervor.length ? `; markiert: ${hervor.join(", ")}` : ""}`;
}

export function sankeyEingabeText(gap: SankeyGap, input: SankeyInput): string | null {
  if (gap.modus === "zahl") return input.zahl.trim() ? `${input.zahl.trim()}${gap.bild.einheit ? ` ${gap.bild.einheit}` : ""}` : null;
  return input.wahl.length ? input.wahl.map((i) => gap.bild.baender[i]?.name ?? "?").join(", ") : null;
}

// ---------------------------------------------------------------------------
// Anordnung

/** Zeilenumbruch bei Leerzeichen: Zeilen mit höchstens max Zeichen (ein langes Wort bleibt ganz) */
export function umbruch(text: string, max: number): string[] {
  const zeilen: string[] = [];
  let zeile = "";
  for (const wort of text.split(/\s+/).filter(Boolean)) {
    if (!zeile) zeile = wort;
    else if ((zeile + " " + wort).length <= max) zeile += " " + wort;
    else { zeilen.push(zeile); zeile = wort; }
  }
  if (zeile) zeilen.push(zeile);
  return zeilen.length ? zeilen : [""];
}

export interface BandLage {
  index: number;
  /** Anfang am Eingang: obere Kante und Höhe */
  y0: number; h0: number;
  /** Ende rechts: obere Kante und Höhe */
  y1: number; h1: number;
  /** Platz des Bandes samt Beschriftung rechts */
  slotY: number; slotH: number;
  zeilen: string[];
  wert: string | null;
}

export interface SankeyLage {
  breite: number; hoehe: number;
  kompakt: boolean;
  /** Eingangsblock */
  eingang: { x: number; y: number; w: number; h: number; zeilen: string[]; wert: string | null };
  /** Ribbons von x0 bis x1, Beschriftung ab xText */
  x0: number; x1: number; xText: number;
  baender: BandLage[];
}

const ZEILE = 21, KOPF = 30;

/** Anordnung der Bänder: Eingang links mit Höhe HOEHE, Bänder untereinander in Reihenfolge, jedes mit eigenem Platz für Beschriftung */
export function sankeyLayout(bild: SankeyBild, kompakt = false): SankeyLage {
  const breite = kompakt ? 380 : 640;
  const hoeheEin = kompakt ? 150 : 190;
  const x0 = kompakt ? 18 : 150;
  const eingW = kompakt ? 18 : 30;
  const x1 = kompakt ? 186 : 372;
  const xText = x1 + (kompakt ? 12 : 22);
  const max = kompakt ? 12 : 24;
  const gesamt = eingangWert(bild) || 1;
  const skala = hoeheEin / (bild.bezug ?? gesamt);
  const hoeheEingang = gesamt * skala;
  const slots = bild.baender.map((b) => {
    const zeilen = umbruch(b.name, max);
    const wert = bild.werte && !b.verdeckt ? wertText(b.wert, bild.einheit) : null;
    const text = zeilen.length + (wert ? 1 : 0);
    // sehr schmale Bänder (2 %) wären nur etwa 4 px hoch: am Ausgang auf etwa 7 bis 8 px angehoben, die Reihenfolge bleibt erhalten (stetig und steigend bis 8 px)
    const roh = b.wert * skala;
    const h1 = roh < 12 ? 11 + roh / 12 : roh; // schmale Bänder sichtbar (mind. 10 Einheiten), stetig steigend, damit „schmalstes“ unterscheidbar bleibt
    return { zeilen, wert, h1, slotH: Math.max(h1 + 8, text * ZEILE + 14, 50) };
  });
  const luecke = 6;
  const stapel = slots.reduce((s, x) => s + x.slotH, 0) + luecke * Math.max(0, slots.length - 1);
  const kopf = kompakt ? KOPF : 0;
  const innen = Math.max(stapel, hoeheEin);
  const yEin = kopf + (innen - hoeheEingang) / 2;
  let y0 = yEin, slotY = kopf + (innen - stapel) / 2;
  const baender: BandLage[] = bild.baender.map((b, index) => {
    const s = slots[index]!;
    const h0 = b.wert * skala;
    const lage: BandLage = { index, y0, h0, y1: slotY + (s.slotH - s.h1) / 2, h1: s.h1, slotY, slotH: s.slotH, zeilen: s.zeilen, wert: s.wert };
    y0 += h0;
    slotY += s.slotH + luecke;
    return lage;
  });
  const einZeilen = kompakt ? umbruch(bild.eingang.name, 30) : umbruch(bild.eingang.name, 13);
  const einWert = bild.werte ? wertText(gesamt, bild.einheit) : null;
  return { breite, hoehe: kopf + innen + 6, kompakt, eingang: { x: x0, y: yEin, w: eingW, h: hoeheEingang, zeilen: einZeilen, wert: einWert }, x0: x0 + eingW, x1, xText, baender };
}

/** Pfad eines Bandes von der Eingangsseite (x0) zur Ausgangsseite (x1) */
export function bandPfad(l: BandLage, x0: number, x1: number): string {
  const xm = (x0 + x1) / 2;
  const a = l.y0, b = l.y0 + l.h0, c = l.y1, d = l.y1 + l.h1;
  const f = (n: number) => Math.round(n * 10) / 10;
  return `M${f(x0)} ${f(a)} C${f(xm)} ${f(a)} ${f(xm)} ${f(c)} ${f(x1)} ${f(c)} L${f(x1)} ${f(d)} C${f(xm)} ${f(d)} ${f(xm)} ${f(b)} ${f(x0)} ${f(b)} Z`;
}

