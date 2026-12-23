// Flottenradar (Oberfläche zu Schiffe versenken, Regeln in packages/kern/src/spiele/schiffe.ts): reine Helfer ohne React für
// das Aufstellen (verschieben, drehen, im Meer halten, Berührungen finden) und die Texte zum Lesen von Koordinaten.
import { punktText, type Pt } from "@schule/kern/src/spiele/schiffe";

/** Feld des Schiffs, um das es sich dreht und das beim Versetzen auf den getippten Punkt kommt */
export const mitte = (s: Pt[]) => Math.floor((s.length - 1) / 2);

/** ganz ins Meer schieben */
export function insMeer(s: Pt[], g: number): Pt[] {
  const xs = s.map((p) => p[0]), ys = s.map((p) => p[1]);
  const dx = Math.max(0, -g - Math.min(...xs)) - Math.max(0, Math.max(...xs) - g);
  const dy = Math.max(0, -g - Math.min(...ys)) - Math.max(0, Math.max(...ys) - g);
  return s.map((p) => [p[0] + dx, p[1] + dy] as Pt);
}

/** nächste Richtung (waagerecht, senkrecht, bei schrägen Schiffen mit den Diagonalen dazwischen) um die Mitte */
export function gedreht(s: Pt[], schraeg: boolean, g: number): Pt[] {
  const reihe: Pt[] = schraeg ? [[1, 0], [1, 1], [0, 1], [-1, 1]] : [[1, 0], [0, 1]];
  let d: Pt = [s[1][0] - s[0][0], s[1][1] - s[0][1]];
  if (d[1] < 0 || (d[1] === 0 && d[0] < 0)) d = [-d[0], -d[1]];
  const k = reihe.findIndex((r) => r[0] === d[0] && r[1] === d[1]);
  const r = reihe[(k + 1) % reihe.length];
  const m = mitte(s);
  const c = s[m];
  return insMeer(s.map((_, i) => [c[0] + r[0] * (i - m), c[1] + r[1] * (i - m)] as Pt), g);
}

/** Schiff mit seiner Mitte auf den Punkt setzen */
export function versetzt(s: Pt[], nach: Pt, g: number): Pt[] {
  const c = s[mitte(s)];
  return insMeer(s.map((p) => [p[0] + nach[0] - c[0], p[1] + nach[1] - c[1]] as Pt), g);
}

/** Schiffe, die ein anderes berühren oder überlappen (auch an den Ecken) */
export function konflikte(flotte: Pt[][]): Set<number> {
  const out = new Set<number>();
  flotte.forEach((a, i) => flotte.forEach((b, k) => {
    if (k > i && a.some((p) => b.some((q) => Math.abs(p[0] - q[0]) <= 1 && Math.abs(p[1] - q[1]) <= 1))) { out.add(i); out.add(k); }
  }));
  return out;
}

export const schiffAn = (flotte: Pt[][], p: Pt) => flotte.findIndex((s) => s.some((q) => q[0] === p[0] && q[1] === p[1]));

/** getippte Stelle auf dem Wasser (Schul-Koordinaten) → Gitterpunkt, außerhalb des Meeres null */
export function gitterpunkt(x: number, y: number, g: number): Pt | null {
  const p: Pt = [Math.round(x) || 0, Math.round(y) || 0];
  return Math.abs(p[0]) <= g && Math.abs(p[1]) <= g ? p : null;
}

/** Weg vom Ursprung zum Punkt in Worten */
export function weg([x, y]: Pt): string {
  const nachX = x === 0 ? "" : `${Math.abs(x)} nach ${x > 0 ? "rechts" : "links"}`;
  const nachY = y === 0 ? "" : `${Math.abs(y)} nach ${y > 0 ? "oben" : "unten"}`;
  if (!nachX && !nachY) return "Der Punkt ist der Ursprung.";
  if (!nachX) return `Geh vom Ursprung ${nachY}.`;
  if (!nachY) return `Geh vom Ursprung ${nachX}.`;
  return `Geh vom Ursprung erst ${nachX}, dann ${nachY}.`;
}

/** wo der Punkt liegt: Quadrant, Achse oder Ursprung */
export function lage(x: number, y: number): string {
  if (x === 0 && y === 0) return "im Ursprung";
  if (x === 0) return "auf der y-Achse";
  if (y === 0) return "auf der x-Achse";
  return `im ${x > 0 ? (y > 0 ? 1 : 4) : y > 0 ? 2 : 3}. Quadranten`;
}

export function ergebnisText(s: { x: number; y: number; treffer: boolean; versenkt: boolean }): string {
  const wo = `${punktText(s.x, s.y)} ${lage(s.x, s.y)}`;
  return s.versenkt ? `Versenkt bei ${wo}!` : s.treffer ? `Treffer bei ${wo}!` : `Daneben bei ${wo}.`;
}

/** gezielter Hinweis zum ersten Fehltipp, ohne den ganzen Weg zu verraten */
export function hinweis([a, b]: Pt, [x, y]: Pt): string {
  if (a === y && b === x) return "Hast du x und y vertauscht? Die erste Zahl geht nach rechts oder links.";
  if (a !== x && a === -x && b === y) return "Achte auf das Vorzeichen der ersten Zahl. Plus geht nach rechts, Minus nach links.";
  if (b !== y && b === -y && a === x) return "Achte auf das Vorzeichen der zweiten Zahl. Plus geht nach oben, Minus nach unten.";
  if (a === x) return "Die erste Zahl stimmt. Prüfe, wie weit es nach oben oder unten geht.";
  if (b === y) return "Die zweite Zahl stimmt. Prüfe, wie weit es nach rechts oder links geht.";
  return "Die erste Zahl geht nach rechts oder links, die zweite nach oben oder unten.";
}

/** Text nach dem n-ten Fehltipp: erst ein Hinweis, dann der Weg in Worten, dann auch die Zeichnung im Meer */
export function fehltippText(getippt: Pt, gesucht: Pt, n: number): string {
  const anfang = `Du hast ${punktText(...getippt)} getippt. Gesucht ist ${punktText(...gesucht)}. `;
  if (n <= 1) return anfang + hinweis(getippt, gesucht);
  if (n === 2) return anfang + weg(gesucht);
  return anfang + weg(gesucht) + " Der Weg ist im Meer eingezeichnet.";
}

/** so viele Treffer hintereinander am Ende der Schussliste */
export function serie(schuesse: { treffer: boolean }[]): number {
  let n = 0;
  while (n < schuesse.length && schuesse[schuesse.length - 1 - n].treffer) n++;
  return n;
}
