// Beschriftungen in der 3D-Szene als Sprites: Text wird auf eine Leinwand gezeichnet (weiß, die Farbe kommt vom Material).
// Formelzeichen stehen kursiv, tiefgestellte Marken (F_L) aufrecht und kleiner, Zahlen mit Einheit aufrecht.
import { CanvasTexture, LinearFilter, Sprite, SpriteMaterial, SRGBColorSpace } from "three";

export interface TextTeil {
  text: string;
  /** Formelzeichen: kursiv */
  kursiv?: boolean;
  /** tiefgestellt: kleiner und tiefer, aufrecht */
  tief?: boolean;
}

/** Alle Schilder zusammen etwas kleiner (Faktor auf das Maß; die Bühne rechnet beim Zeichnen weiter, siehe buehne.ts) */
export const SCHILD_FAKTOR = 0.85;

/** Kleinste und größte Höhe der Schrift eines Wort-Schilds auf dem Bildschirm in CSS-Pixeln (die Bühne vergrößert kleinere Schilder) */
export const SCHILD_MIN_PX = 16;
export const SCHILD_MAX_PX = 22;
/** Höhe der Leinwand eines Schilds im Verhältnis zur Schriftgröße */
export const SCHILD_ZEILE = 1.45;

/** Markierung in sprite.userData.schild: Die Bühne passt solche Sprites je Bild an (nicht mitwachsen) und blendet sie bei „Beschriftung aus“ aus */
export interface SchildInfo {
  /** Messhilfe (Ablese-Skala): bleibt auch bei „Beschriftung aus“ sichtbar */
  mess: boolean;
  /** Wort-Schild: Die Bühne hält seine Schrift zwischen SCHILD_MIN_PX und SCHILD_MAX_PX und schiebt überlappende auseinander */
  wort?: boolean;
  /** Platte hinter einem Wort-Schild: Sie wächst und rückt mit diesem mit */
  zu?: Sprite;
}

/** Ein Sprite (Platte hinter einem Schild, Hinweiskasten) zum Schild machen, damit es mit dem Schalter ausgeblendet wird */
export function alsSchild<T extends Sprite>(s: T, mess = false): T {
  s.userData.schild = { mess } satisfies SchildInfo;
  return s;
}

/** serifenlose Schrift wie in der App (lokal vorhandene Systemschriften) */
export const SCHRIFT = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/** Sprite mit dem Text; hoehe = Höhe einer Zeile in der Szene (m). mess: Ablese-Skala, bleibt auch bei „Beschriftung aus“ sichtbar */
export function beschriftung(teile: readonly TextTeil[], hoehe: number, opt: { mess?: boolean } = {}): Sprite {
  const px = 72;
  const klein = Math.round(px * 0.62);
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
  const font = (t: TextTeil) => `${t.kursiv ? "italic " : ""}600 ${t.tief ? klein : px}px ${SCHRIFT}`;
  let breite = 0;
  for (const t of teile) { g.font = font(t); breite += g.measureText(t.text).width; }
  const rand = 10;
  c.width = Math.ceil(breite) + 2 * rand;
  c.height = Math.ceil(px * SCHILD_ZEILE);
  const g2 = c.getContext("2d")!;
  g2.fillStyle = "#ffffff";
  g2.textBaseline = "alphabetic";
  let x = rand;
  const grund = px * 1.05;
  for (const t of teile) {
    g2.font = font(t);
    const y = t.tief ? grund + px * 0.2 : grund;
    // dunkler Saum: auf hellen Geräten und Spulen lesbar (die Farbe des Materials tönt nur das Weiß)
    g2.lineWidth = 9;
    g2.lineJoin = "round";
    g2.strokeStyle = "rgba(0,0,0,0.6)";
    g2.strokeText(t.text, x, y);
    g2.fillText(t.text, x, y);
    x += g2.measureText(t.text).width;
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = LinearFilter;
  tex.generateMipmaps = false;
  const mat = new SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
  const s = new Sprite(mat);
  const h = hoehe * SCHILD_FAKTOR * (c.height / px);
  s.scale.set((h * c.width) / c.height, h, 1);
  s.renderOrder = 10;
  alsSchild(s, !!opt.mess);
  // Messskalen (dicht gesetzte Zahlen) und einzelne Formelzeichen bleiben, wie die Szene sie setzt
  if (!opt.mess && teile.reduce((n, t) => n + t.text.length, 0) >= 3) s.userData.schild.wort = true;
  return s;
}
