// Form „schloss“ des Zahlenbretts: Zahlenschloss mit zwei oder drei Ringen. Je Hebel ein Feld (wie oft gezogen), jeder Zug dreht mehrere Ringe weiter,
// nach der 9 kommt die 0. Die Ringe drehen sofort mit, aufgehen darf das Schloss erst nach „Prüfen“.
import { knobelForm } from "./arten";
import { istLeer } from "./brett";
import { knobelRegel } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

export interface SchlossAngabe {
  /** Ziffern am Anfang */
  ringe: number[];
  /** hebel[i][j] = so weit dreht Hebel i den Ring j */
  hebel: number[][];
  /** höchstens so viele Züge zusammen (steht im Brett neben der Summe) */
  hoechstens?: number;
}
declare module "./typen" {
  interface ZahlenFormen { schloss: true }
  interface ZahlenBrett { schloss?: SchlossAngabe }
}

export const HEBEL = ["A", "B", "C"] as const;
export const zuegeVon = (stand: Stand): number[] => (stand.art === "zahlen" ? stand.texte.map(Number) : []);
/** Ringe ohne Umspringen: Anfang + alle Drehungen; die Ziffer ist die letzte Stelle davon */
export const ringStand = (s: SchlossAngabe, zuege: readonly number[]): number[] => s.ringe.map((r, j) => r + s.hebel.reduce((a, h, i) => a + h[j] * (zuege[i] ?? 0), 0));
const offen = (s: SchlossAngabe, zuege: readonly number[]): boolean => ringStand(s, zuege).every((r) => r % 10 === 0);
const reihe = (z: readonly (string | number)[]): string => (z.length < 2 ? z.join("") : `${z.slice(0, -1).join(", ")} und ${z.at(-1)}`);

knobelForm("zahlen", "schloss", {
  fehlt: (brett, s) => (istLeer(brett, s) ? "Zieh zuerst an einem Hebel." : null),
  brettText: (brett) => { const s = brett.schloss!; return `Zahlenschloss, die Ringe zeigen ${reihe(s.ringe)}. ${s.hebel.map((h, i) => `Hebel ${HEBEL[i]} dreht ${reihe(h.flatMap((n, j) => (n ? [`Ring ${j + 1} um ${n}`] : [])))} weiter`).join("; ")}.${s.hoechstens ? ` Höchstens ${s.hoechstens} Züge.` : ""}`; },
  standText: (brett, s) => `${s.texte.map((t, i) => `${HEBEL[i]} ${t}-mal`).join(", ")}, die Ringe zeigen ${reihe(ringStand(brett.schloss!, zuegeVon(s)).map((r) => r % 10))}`,
  maengel: (brett) => (brett.schloss && brett.felder.length === brett.schloss.hebel.length && brett.felder.every((f) => f.stell === "stufen") && brett.schloss.hebel.every((h) => h.length === brett.schloss!.ringe.length) && brett.schloss.ringe.some((r) => r) ? [] : ["Schloss: je Hebel ein Feld mit Stufen und eine Drehung je Ring, am Anfang nicht schon offen"]),
});

/** Alle Ringe stehen auf 0 */
knobelRegel("schloss.offen", (v) => { const s = (v.brett as ZahlenBrett).schloss!, z = zuegeVon(v.stand); return offen(s, z) ? null : `Die Ringe zeigen ${reihe(ringStand(s, z).map((r) => r % 10))}, gesucht ist überall die 0.`; });
/** Nicht zu viele Züge; steht mit weiter: true hinter schloss.offen (gelb, kein Fehlversuch) */
knobelRegel("schloss.zuege", (v) => { const max = (v.brett as ZahlenBrett).schloss!.hoechstens!, n = zuegeVon(v.stand).reduce((a, b) => a + b, 0); return n <= max ? null : `Das Schloss ist offen, aber mit ${n} Zügen. Gesucht sind höchstens ${max}.`; });
