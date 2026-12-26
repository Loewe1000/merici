// Fertige Anordnungen für Kartenbretter. Jede liefert Teile (Plätze, feste Texte, Werte) an einer Stelle; mehrere lassen sich mischen.
// Plätze zählen in der Reihenfolge, in der sie in der Teile-Liste stehen: Wer Anordnungen hintereinander hängt, zählt weiter.
import type { KartenBrett, Karte, Messung, Teil, Zelle } from "./typen";

/** Karten aus Zahlen und Rechenzeichen: karten(1, 2, "+") */
export const karten = (...werte: (number | string)[]): Karte[] => werte.map((w) => ({ text: typeof w === "number" ? String(w).replace(".", ",") : w }));

const zaehle = (teile: readonly Teil[]) => teile.filter((t) => t.k === "platz").length;

/** Brett aus Teilen; Breite und Höhe ergeben sich aus den Teilen */
export function kartenBrett(teile: Teil[], vorrat: Karte[], mehr: Partial<Omit<KartenBrett, "art" | "teile" | "karten">> = {}): KartenBrett {
  let breite = 0, hoehe = 0;
  for (const t of teile) {
    if (t.k === "linie") { breite = Math.max(breite, t.von[0], t.bis[0]); hoehe = Math.max(hoehe, t.von[1], t.bis[1]); continue; }
    breite = Math.max(breite, t.x + (t.b ?? 1));
    hoehe = Math.max(hoehe, t.y + (t.h ?? 1));
  }
  return { art: "karten", breite, hoehe, teile, karten: vorrat, ...mehr };
}

/**
 * Zahlenmauer: unten je Stein ein Platz (null) oder eine feste Zahl, darüber rechnet die Mauer mit. spitze = fester Text im obersten Stein statt
 * der mitlaufenden Zahl. ab = Nummer des ersten Platzes (wenn schon Plätze davor stehen).
 */
export function zahlenmauer(unten: readonly (number | null)[], { x = 0, y = 0, ab = 0, fest, gruppe }: { x?: number; y?: number; ab?: number; /** Karte mit Schloss: Stein und Nummer der Karte */ fest?: { platz: number; karte: number }; /** gleiche Zahlen bekommen dasselbe Zeichen */ gruppe?: string } = {}): { teile: Teil[]; unten: (number | string)[]; spitze: Messung } {
  const n = unten.length, b = 1.6, h = 0.9;
  let platz = ab;
  const stellen = unten.map((zahl) => (zahl === null ? platz++ : String(zahl)));
  const teile: Teil[] = [];
  for (let r = n - 1; r >= 1; r--) for (let i = 0; i < n - r; i++) {
    teile.push({ k: "wert", x: x + (i + r / 2) * b, y: y + (n - 1 - r) * h, b, h, form: "stein", wert: { m: "mauer", unten: stellen, reihe: r, stelle: i }, ...(gruppe ? { gruppe } : {}), name: r === n - 1 ? "Spitze" : `Reihe ${r + 1}, Stein ${i + 1}` });
  }
  unten.forEach((zahl, i) => {
    const ort = { x: x + i * b, y: y + (n - 1) * h, b, h, form: "stein" as const };
    teile.push(zahl === null ? { k: "platz", ...ort, nimmt: "zahl", name: `unten, Stein ${i + 1}`, ...(fest?.platz === i ? { fest: fest.karte } : {}), ...(gruppe ? { gruppe } : {}) } : { k: "text", ...ort, text: String(zahl) });
  });
  return { teile, unten: stellen, spitze: { m: "mauer", unten: stellen } };
}

/**
 * Rechnung in einer Zeile: "_" = Platz für eine Zahl, "?" = Platz für ein Rechenzeichen, "__" = zwei Ziffernplätze eng nebeneinander (eine
 * zweistellige Zahl), alles andere fester Text. messung liest links vom „=“ (Text und Plätze) für { m: "rechnung" }.
 */
export function rechnung(stuecke: readonly string[], { x = 0, y = 0, ab = 0 }: { x?: number; y?: number; ab?: number } = {}): { teile: Teil[]; breite: number; messung: Messung; plaetze: number[] } {
  const teile: Teil[] = [], lesen: (number | string)[] = [], plaetze: number[] = [];
  let platz = ab, links = x, vorGleich = true;
  for (const s of stuecke) {
    if (s === "=") vorGleich = false;
    if (/^_+$/.test(s) || s === "?") {
      for (let i = 0; i < s.length; i++) {
        teile.push({ k: "platz", x: links, y, nimmt: s === "?" ? "zeichen" : "zahl" });
        if (vorGleich) lesen.push(platz);
        plaetze.push(platz++);
        links += i < s.length - 1 ? 0.95 : 1;
      }
      links += 0.12;
      continue;
    }
    const b = Math.max(0.55, 0.36 * s.length + 0.2);
    teile.push({ k: "text", x: links, y, b, text: s });
    if (vorGleich) lesen.push(s);
    links += b + 0.12;
  }
  return { teile, breite: links - 0.12 - x, messung: { m: "rechnung", teile: lesen }, plaetze };
}

/** Quadrat aus Plätzen (null) und festen Zahlen, zeilenweise */
export function quadrat(felder: readonly (number | string | null)[], seite = 3, { x = 0, y = 0 }: { x?: number; y?: number } = {}): Teil[] {
  return felder.map((feld, i): Teil => {
    const ort = { x: x + (i % seite) * 1.06, y: y + Math.floor(i / seite) * 1.06 };
    return feld === null ? { k: "platz", ...ort, nimmt: "zahl", name: `Zeile ${Math.floor(i / seite) + 1}, Spalte ${(i % seite) + 1}` } : { k: "text", ...ort, text: String(feld), form: "karte" };
  });
}

/** Kette: Plätze nebeneinander, mit Zeichen dazwischen (z. B. „<“ oder ""); fest = Zahlen, die schon liegen */
export function kette(anzahl: number, zwischen = "", { x = 0, y = 0, fest = {} }: { x?: number; y?: number; fest?: Record<number, string> } = {}): Teil[] {
  const schritt = zwischen ? 1.5 : 1.08;
  return Array.from({ length: anzahl }, (_, i): Teil[] => [
    fest[i] !== undefined ? { k: "text", x: x + i * schritt, y, text: fest[i], form: "karte" } : { k: "platz", x: x + i * schritt, y, name: `Stelle ${i + 1}` },
    ...(zwischen && i < anzahl - 1 ? [{ k: "text", x: x + i * schritt + 1, y, b: 0.5, text: zwischen } as Teil] : []),
  ]).flat();
}

/** Würfelnetz: Kästchen (Spalte, Zeile), je eines ein Platz oder ein fester Text */
export function wuerfelnetz(kaestchen: readonly Zelle[], fest: Record<number, string> = {}, { x = 0, y = 0 }: { x?: number; y?: number } = {}): Teil[] {
  return kaestchen.map(([sp, ze], i): Teil => (fest[i] !== undefined ? { k: "text", x: x + sp, y: y + ze, text: fest[i], form: "karte" } : { k: "platz", x: x + sp, y: y + ze, name: `Fläche ${i + 1}` }));
}

/**
 * Kassenzettel: je Zeile links ein Text, rechts ein Betrag aus Zeichen; "_" im Betrag ist ein Ziffernplatz, andere Zeichen stehen fest.
 * Unter dem Strich steht die letzte Zeile (Summe). riss = Zeilen mit dunklem Streifen hinter den Plätzen.
 */
export function kassenzettel(zeilen: readonly { text: string; betrag: string }[], { x = 0, y = 0, riss = true }: { x?: number; y?: number; riss?: boolean } = {}): Teil[] {
  const breit = 1.6 + Math.max(...zeilen.map((z) => 0.32 * z.text.length)) + Math.max(...zeilen.map((z) => [...z.betrag].reduce((s, c) => s + (c === "_" ? 1 : 0.45), 0)));
  const teile: Teil[] = [{ k: "flaeche", x, y, b: breit, h: zeilen.length * 1.15 + 0.7, stil: "zettel" }];
  zeilen.forEach((zeile, i) => {
    const oben = y + 0.25 + i * 1.15 + (i === zeilen.length - 1 ? 0.2 : 0);
    if (i === zeilen.length - 1) teile.push({ k: "linie", von: [x + 0.4, oben - 0.1], bis: [x + breit - 0.4, oben - 0.1] });
    teile.push({ k: "text", x: x + 0.4, y: oben, b: 0.32 * zeile.text.length + 0.4, text: zeile.text, links: true, klein: true });
    const breiten = [...zeile.betrag].map((c) => (c === "_" ? 1 : 0.45));
    let links = x + breit - 0.4 - breiten.reduce((a, b) => a + b, 0);
    if (riss && zeile.betrag.includes("_")) teile.push({ k: "flaeche", x: links - 0.1, y: oben, b: breiten.reduce((a, b) => a + b, 0) + 0.2, h: 1, stil: "riss" });
    [...zeile.betrag].forEach((zeichen, k) => {
      teile.push(zeichen === "_" ? { k: "platz", x: links, y: oben, nimmt: "zahl", name: `${zeile.text}, Stelle ${k + 1}` } : { k: "text", x: links, y: oben, b: 0.45, text: zeichen });
      links += breiten[k];
    });
  });
  return teile;
}

/** Zahl der Plätze einer Teile-Liste (für ab der nächsten Anordnung) */
export const platzZahl = zaehle;
