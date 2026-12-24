// Geräte der optischen Bank: Profil der Schiene, Schienenfuß, Reiter mit Säule, Laser im Ringhalter, Experimentierleuchte, Schirmrahmen.
// Alle Teile gehen in einen Sammler (ein Draw Call je Werkstoff); `klein` sind Teile, die im Schema fehlen.
import { CylinderGeometry, ExtrudeGeometry, Shape, type BufferGeometry, type Material } from "three";
import { raendel } from "../ui/laborteile";
import { kasten, ring, walze, type Sammler } from "../ui/optikteile";

const Q = Math.PI / 2;

export interface BankStoffe { koerper: Material; schwarz: Material; chrom: Material; alu: Material; messing: Material; gummi: Material; weiss: Material }

/** Querschnitt der Profilschiene (T-Nut oben, je eine Nut an den Seiten), Länge 1 entlang +x, Oberkante bei `oben` */
export function schienenProfil(oben: number, unten: number): BufferGeometry {
  const n = (unten + oben) / 2 - 0.004;
  const p: [number, number][] = [
    [-0.025, unten], [0.025, unten], [0.025, n - 0.004], [0.019, n - 0.004], [0.019, n + 0.004], [0.025, n + 0.004],
    [0.025, oben - 0.0015], [0.0235, oben], [0.006, oben], [0.006, oben - 0.0025], [0.01, oben - 0.0025], [0.01, oben - 0.007],
    [-0.01, oben - 0.007], [-0.01, oben - 0.0025], [-0.006, oben - 0.0025], [-0.006, oben], [-0.0235, oben], [-0.025, oben - 0.0015],
    [-0.025, n + 0.004], [-0.019, n + 0.004], [-0.019, n - 0.004], [-0.025, n - 0.004],
  ];
  const s = new Shape();
  p.forEach(([a, b], i) => (i === 0 ? s.moveTo(a, b) : s.lineTo(a, b)));
  s.closePath();
  return new ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).rotateY(Q);
}

/** Querfuß am Ende der Schiene: Gussbalken mit zwei Stellschrauben auf Gummitellern und schwarze Endkappe. Mitte bei x = 0; `ende`: Richtung zum Schienenende (±1) */
export function schienenFuss(s: Sammler, w: BankStoffe, ende: number, oben: number, unten: number, boden: number): void {
  s.teil(w.koerper, kasten(0.034, unten - boden - 0.003, 0.124, 0.003), [0, (unten + boden + 0.003) / 2, 0]);
  s.teil(w.schwarz, kasten(0.006, oben - unten - 0.001, 0.052, 0.0015), [ende * 0.0185, (oben + unten) / 2 - 0.001, 0]);
  for (const k of [-1, 1]) {
    s.teil(w.gummi, walze(0.009, 0.004, 20), [0, boden + 0.002, k * 0.051]);
    s.klein(w.chrom, walze(0.003, 0.012, 10), [0, unten + 0.002, k * 0.051]);
    s.klein(w.schwarz, raendel(0.0085, 0.005, 20), [0, unten - 0.0005, k * 0.051]);
  }
}

export interface ReiterMass {
  /** Länge des Reiters entlang der Schiene */
  laenge?: number;
  /** Oberkante der Säule (absolute Höhe) */
  oben: number;
  /** nur der Sattel, ohne Säulenhalter (Halter sitzt direkt darauf) */
  ohneSaeule?: boolean;
}

/**
 * Reiter: Sattel, der die Schiene an beiden Seiten umgreift, Klemmschraube mit Rändelknopf vorn, Säulenhalter mit Klemmschraube und polierte Säule.
 * `schieneOben`: Oberkante der Schiene, der Sattel ist 14 mm hoch. Mitte bei x, z = 0
 */
export function bankReiter(s: Sammler, w: BankStoffe, x: number, schieneOben: number, m: ReiterMass): void {
  const L = m.laenge ?? 0.06, fuss = schieneOben + 0.014;
  s.teil(w.koerper, kasten(L, 0.014, 0.064, 0.0025), [x, schieneOben + 0.007, 0]);
  for (const k of [-1, 1]) s.teil(w.koerper, kasten(L, 0.016, 0.0065, 0.0018), [x, schieneOben - 0.004, k * 0.0288]);
  // Klemmschraube der Schiene
  const lang = Math.min(0.0075, L * 0.3);
  s.klein(w.chrom, walze(0.003, 0.009, 10), [x, schieneOben - 0.002, 0.036], [Q, 0, 0]);
  s.klein(w.schwarz, raendel(lang + 0.001, 0.007, 22), [x, schieneOben - 0.002, 0.039], [Q, 0, 0]);
  // Ablesemarke an der Vorderkante
  s.klein(w.weiss, kasten(0.0012, 0.009, 0.0008, 0.0002), [x - L * 0.3, schieneOben - 0.001, 0.0322]);
  if (L > 0.03) for (const dx of [-1, 1]) s.klein(w.chrom, walze(0.0032, 0.0016, 12), [x + dx * L * 0.33, fuss + 0.0006, -0.022]);
  if (m.ohneSaeule) return;
  const r = Math.min(0.0105, L * 0.42), h = Math.max(0.004, Math.min(0.024, (m.oben - fuss) * 0.6));
  s.teil(w.schwarz, walze(r, h, 22), [x, fuss + h / 2, 0]);
  s.klein(w.alu, ring(r * 0.55, r * 1.08, 0.0028, 22), [x, fuss + h, 0]);
  if (m.oben > fuss + h) s.teil(w.chrom, walze(Math.min(0.0062, r * 0.7), m.oben - fuss - h, 18), [x, (m.oben + fuss + h) / 2, 0]);
  if (h > 0.01) {
    s.klein(w.chrom, walze(0.0022, 0.007, 8), [x, fuss + h * 0.55, r + 0.002], [Q, 0, 0]);
    s.klein(w.messing, raendel(0.0052, 0.0055, 16), [x, fuss + h * 0.55, r + 0.0045], [Q, 0, 0]);
  }
}

/** Laser, Achse = x-Achse durch den Ursprung, Austritt bei x = 0,0575, Rückwand bei x = −0,05. Zwei Ringhalter mit je drei Justierschrauben auf einem Steg */
export function laserTeile(s: Sammler, w: BankStoffe, lack: Material): void {
  s.teil(lack, walze(0.0172, 0.094, 40), [0.002, 0, 0], [0, 0, -Q]);
  s.teil(w.schwarz, walze(0.019, 0.009, 40), [-0.0455, 0, 0], [0, 0, -Q]);
  s.teil(w.schwarz, ring(0.0092, 0.019, 0.0085, 40), [0.0527, 0, 0], [0, 0, -Q]);
  s.klein(w.messing, ring(0.0092, 0.0128, 0.0015, 28), [0.0569, 0, 0], [0, 0, -Q]);
  for (const x of [-0.041, 0.048]) s.klein(w.alu, ring(0.017, 0.0192, 0.0022, 40), [x, 0, 0], [0, 0, -Q]);
  for (const x of [-0.026, 0.03]) {
    s.teil(w.alu, ring(0.0182, 0.0232, 0.0095, 40), [x, 0, 0], [0, 0, -Q]);
    for (const a of [Q, Q + 2.1, Q - 2.1]) {
      // a: Winkel in der y-z-Ebene, Q zeigt nach oben
      const y = Math.sin(a), zz = Math.cos(a), dreh = a - Q;
      s.klein(w.chrom, walze(0.0022, 0.006, 8), [x, 0.0247 * y, 0.0247 * -zz], [-dreh, 0, 0]);
      s.klein(w.schwarz, raendel(0.0044, 0.0042, 14), [x, 0.0262 * y, 0.0262 * -zz], [-dreh, 0, 0]);
    }
  }
  s.teil(w.koerper, kasten(0.07, 0.0065, 0.015, 0.0018), [0.002, -0.0262, 0]);
}

/** Experimentierleuchte: Gehäuse mit Kühlrippen, Tubus mit Rändelring, Linse bei x = 0,0568 (Linse selbst setzt die Szene), Rückwand bei x = −0,05 */
export function lampenTeile(s: Sammler, w: BankStoffe, lack: Material): void {
  s.teil(lack, kasten(0.09, 0.05, 0.05, 0.006), [-0.004, 0, 0]);
  for (let i = 0; i < 8; i++) s.klein(w.schwarz, kasten(0.003, 0.009, 0.042, 0.001), [-0.036 + i * 0.0085, 0.028, 0]);
  s.teil(w.schwarz, kasten(0.005, 0.054, 0.054, 0.002), [-0.0475, 0, 0]);
  s.teil(w.schwarz, ring(0.0165, 0.0198, 0.017, 36), [0.049, 0, 0], [0, 0, -Q]);
  s.teil(w.alu, ring(0.0185, 0.0218, 0.0045, 36), [0.0548, 0, 0], [0, 0, -Q]);
  s.klein(w.schwarz, raendel(0.0214, 0.006, 40), [0.043, 0, 0], [0, 0, -Q]);
  for (const x of [-0.04, 0.032]) for (const y of [-0.017, 0.017]) s.klein(w.chrom, walze(0.0025, 0.0016, 10), [x, y, 0.0255], [Q, 0, 0]);
  s.teil(w.koerper, kasten(0.05, 0.004, 0.026, 0.001), [0, -0.0265, 0]);
}

/** Schirm: Rückwand, aufgesetzter Rahmen und Eckschrauben. Bildfläche (b × h) in der Ebene x = 0, Mitte in der Höhe y */
export function schirmTeile(s: Sammler, w: BankStoffe, rahmen: Material, b: number, h: number, y: number): void {
  s.teil(rahmen, kasten(0.005, h + 0.016, b + 0.016, 0.0015), [0.0037, y, 0]);
  for (const k of [-1, 1]) {
    s.teil(rahmen, kasten(0.0036, 0.008, b + 0.016, 0.0012), [0, y + k * (h / 2 + 0.004), 0]);
    s.teil(rahmen, kasten(0.0036, h, 0.008, 0.0012), [0, y, k * (b / 2 + 0.004)]);
    for (const q of [-1, 1]) s.klein(w.alu, walze(0.0015, 0.001, 10), [-0.002, y + k * (h / 2 + 0.004), q * (b / 2 + 0.004)], [0, 0, Q]);
  }
}

/** Zwei Klemmbacken greifen die untere Leiste des Schirms. Gehören zum Träger, damit sie beim Strecken des Schirms auf der Auflage bleiben */
export function schirmBacken(s: Sammler, w: BankStoffe, b: number, h: number, y: number): void {
  for (const k of [-1, 1]) {
    s.klein(w.schwarz, kasten(0.007, 0.0105, 0.014, 0.0012), [-0.0006, y - h / 2 - 0.0056, k * b * 0.2]);
    s.klein(w.messing, raendel(0.003, 0.003, 14), [-0.0042, y - h / 2 - 0.0062, k * b * 0.2], [0, 0, Q]);
  }
}

/** Schlitzblende: eckiger Halter mit zwei Backen (Spalt 2,4 mm) und Stellschraube, in der y-z-Ebene um die Höhe y */
export function spaltTeile(s: Sammler, w: BankStoffe, x: number, y: number): void {
  for (const k of [-1, 1]) {
    s.teil(w.schwarz, kasten(0.003, 0.034, 0.016, 0.0006), [x, y, k * 0.0092]);
    s.teil(w.alu, kasten(0.006, 0.006, 0.042, 0.0012), [x, y + k * 0.02, 0]);
    s.teil(w.alu, kasten(0.006, 0.034, 0.004, 0.001), [x, y, k * 0.019]);
  }
  s.klein(w.chrom, walze(0.0018, 0.008, 8), [x, y, 0.024], [Q, 0, 0]);
  s.klein(w.messing, raendel(0.0048, 0.005, 14), [x, y, 0.027], [Q, 0, 0]);
}

/** Lager hinter dem Blendenrad (Achse entlang x bei y = 0) */
export function radLager(s: Sammler, w: BankStoffe): void {
  s.teil(w.koerper, kasten(0.03, 0.014, 0.018, 0.0025), [0.0205, 0, 0]);
  s.teil(w.alu, new CylinderGeometry(0.0095, 0.0095, 0.006, 28), [0.0062, 0, 0], [0, 0, Q]);
  s.klein(w.chrom, walze(0.0028, 0.004, 10), [0.037, 0, 0], [0, 0, Q]);
}
