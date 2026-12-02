// Magnet-Szenen (t: "magnetszene", Klasse 5, ohne Lücke): Rechnung für den Abstandsversuch, Himmelsrichtungen und Text für Vorlesehilfe und Aufgabentext.
// Der Abstandsversuch rechnet nur qualitativ: je größer der Abstand, desto weniger Büroklammern bleiben hängen (nie mehr als beim Abstand davor).
import type { MagnetszeneContent } from "../types";

/** Zahl der Büroklammern auf dem Tisch */
export const KLAMMERN_ZAHL = 12;
/** größter Abstand in cm */
export const ABSTAND_MAX = 6;

/** Zahl der Büroklammern, die bei Abstand d (cm) am Magneten hängen: staerke Klammern bei Berührung, bei 6 cm keine mehr */
export function klammernBei(staerke: number, d: number): number {
  const rest = Math.max(0, 1 - d / ABSTAND_MAX);
  return Math.max(0, Math.min(KLAMMERN_ZAHL, Math.round(staerke * rest * rest)));
}

/** Gegenstände zum Ausprobieren: an = wird vom Magneten angezogen (Eisen, Stahl, Nickel, Kobalt); genus = Geschlecht (für „ihn“, „sie“, „es“) */
export const MAGNET_DINGE: Record<string, { an: boolean; genus: "m" | "w" | "s" }> = {
  "Büroklammer": { an: true, genus: "w" }, "Eisennagel": { an: true, genus: "m" }, "Stahlschraube": { an: true, genus: "w" }, "Schere aus Stahl": { an: true, genus: "w" },
  "Dose aus Weißblech": { an: true, genus: "w" }, "Reißzwecke": { an: true, genus: "w" }, "Stecknadel": { an: true, genus: "w" },
  "Holzstab": { an: false, genus: "m" }, "Radiergummi": { an: false, genus: "m" }, "Glasmurmel": { an: false, genus: "w" }, "Plastiklineal": { an: false, genus: "s" },
  "Blatt Papier": { an: false, genus: "s" }, "Wollfaden": { an: false, genus: "m" }, "Korken": { an: false, genus: "m" }, "Bleistift": { an: false, genus: "m" },
};
/** Fürwort im Akkusativ zu einem Gegenstand („Der Magnet zieht sie an“); unbekannte Gegenstände: „es“ */
export const dingAkkusativ = (name: string): string => ({ m: "ihn", w: "sie", s: "es" })[MAGNET_DINGE[name]?.genus ?? "s"];
/** Platten zwischen Magnet und Gegenstand (Schlüssel der Szene „durch“) mit Namen für die Bildbeschreibung */
export const MAGNET_PLATTEN: Record<string, string> = {
  papier: "Papier", glas: "Glasplatte", holz: "Holzbrett", kunststoff: "Plastik", hand: "Hand", pappe: "Pappe", stoff: "Stofftuch",
  gummi: "Gummimatte", styropor: "Styropor", eisen: "Eisenblech", stahl: "Stahlblech", wasser: "Wasser in Glasschale", alufolie: "Alufolie",
};
/** Beschriftungen des Kompasses von oben (Szene „aufbau“) */
export const KOMPASS_BAUTEILE = ["Magnetnadel", "Lagerung (Spitze)", "Windrose", "Gehäuse", "Glasdeckel", "Ablesemarke"] as const;

export const HIMMELSRICHTUNGEN = ["Norden", "Nordosten", "Osten", "Südosten", "Süden", "Südwesten", "Westen", "Nordwesten"] as const;
/** Richtung k (0 = Norden, 1 = Nordosten, … im Uhrzeigersinn) */
export const richtungName = (k: number): string => HIMMELSRICHTUNGEN[((k % 8) + 8) % 8]!;
/** „nach Nordosten“ */
export const nachRichtung = (k: number): string => `nach ${richtungName(k)}`;

/** Richtung (0 bis 7) von (x1, y1) nach (x2, y2) auf der Karte (x nach Osten, y nach Süden), nur wenn sie genau auf einer der acht Richtungen liegt */
export function kartenRichtung(x1: number, y1: number, x2: number, y2: number): number | null {
  const dx = x2 - x1, dy = y2 - y1;
  if (dx === 0 && dy === 0) return null;
  if (dx !== 0 && dy !== 0 && Math.abs(dx) !== Math.abs(dy)) return null;
  const sx = Math.sign(dx), sy = Math.sign(dy);
  const tab: Record<string, number> = { "0,-1": 0, "1,-1": 1, "1,0": 2, "1,1": 3, "0,1": 4, "-1,1": 5, "-1,0": 6, "-1,-1": 7 };
  return tab[`${sx},${sy}`] ?? null;
}

export function magnetszeneText(c: MagnetszeneContent): string {
  const s = c.szene;
  switch (s.art) {
    case "abstand":
      return `Abstandsversuch: ein Magnet über zwölf Büroklammern${s.vergleich !== undefined ? ", daneben ein zweiter Magnet (B) im selben Abstand" : ""}. ${s.regler ? `Mit einem Regler lässt sich der Abstand von 0 bis ${ABSTAND_MAX} cm einstellen. ` : `Der Abstand beträgt ${s.abstand} cm. `}`.trim();
    case "rose":
      return `Kompassrose mit Norden oben${s.pfeil !== undefined ? ", dazu ein Pfeil" : ""}.`;
    case "karte":
      return `Karte mit Norden oben.${s.orte.length ? ` Orte: ${s.orte.map((o) => o.name).join(", ")}.` : ""}${s.marken?.length ? ` Marken: ${s.marken.map((m) => m.text).join(", ")}.` : ""}${s.weg?.length ? " Ein Weg ist eingezeichnet." : ""}`;
    case "kompass":
      return `Kompass${s.titel ? ` ${s.titel}` : ""}${s.gegenstand ? ` neben ${s.gegenstand.name}` : ""}, die Nadel ist im Bild zu sehen.`;
    case "probe":
      return `Magnet zum Ausprobieren: Gegenstände auf dem Tisch (${s.dinge.join(", ")}). Wer einen Gegenstand antippt, hält den Magneten darüber und sieht, ob er angezogen wird.`;
    case "durch":
      return `Aufbau: Oben ein Magnet, darunter ${MAGNET_PLATTEN[s.platte] ?? s.platte}, darunter ${s.ding}${s.haengt ? ". Der Gegenstand klebt am Magneten" : ""}.`;
    case "aufbau":
      return `Kompass von oben mit beschrifteten Teilen: ${(s.teile ?? [...KOMPASS_BAUTEILE]).join(", ")}.`;
    case "streichen":
      return `Ein Magnet streicht mit seinem ${s.pol === "N" ? "Nordpol" : "Südpol"} über einen Nagel ${s.richtung === "spitze" ? "vom Kopf zur Spitze" : "von der Spitze zum Kopf"}.`;
  }
}
