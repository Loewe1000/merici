// Brettart „schwaerzen“: Zahlen in einer Tafel mit Summen schwärzen, damit niemand die geheimen zurückrechnen kann. Der Spion sieht alles andere.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface SchwaerzenBrett {
  art: "schwaerzen"; zeilen: string[]; spalten: string[]; /** Zeile für Zeile */ zahlen: number[]; /** Nummern der geheimen Zahlen, sie sind von Anfang an schwarz */ geheim: number[]; /** so viele kommen dazu */ dazu: number;
  /** so groß muss der Spielraum jeder geheimen Zahl sein; fehlt = der Spion darf keine schwarze Zahl ausrechnen */ spielraum?: number;
}
/** schwarz = Nummern der selbst geschwärzten Zahlen, aufsteigend */
export interface SchwaerzenStand { art: "schwaerzen"; schwarz: number[] }
declare module "./typen" {
  interface BrettArten { schwaerzen: SchwaerzenBrett }
  interface StandArten { schwaerzen: SchwaerzenStand }
}
type Tafel = Pick<SchwaerzenBrett, "spalten" | "zahlen">;

/** Was der Spion der Reihe nach ausrechnet: Zahl, die in ihrer Zeile oder Spalte als einzige fehlt */
export function spion({ spalten, zahlen }: Tafel, schwarz: readonly number[]): { feld: number; in: "Zeile" | "Spalte" }[] {
  const m = spalten.length, offen = new Set(schwarz), funde: { feld: number; in: "Zeile" | "Spalte" }[] = [];
  for (let weiter = true; weiter;) {
    weiter = false;
    for (let i = 0; i < zahlen.length && !weiter; i++) {
      if (!offen.has(i)) continue;
      const z = Math.floor(i / m), zeile = [...offen].filter((j) => Math.floor(j / m) === z).length, spalte = [...offen].filter((j) => j % m === i % m).length;
      if (zeile > 1 && spalte > 1) continue;
      offen.delete(i);
      funde.push({ feld: i, in: zeile === 1 ? "Zeile" : "Spalte" });
      weiter = true;
    }
  }
  return funde;
}
/** Kleinster und größter Wert, den eine schwarze Zahl haben kann, wenn alle Summen stimmen und nichts negativ ist (größter Fluss im Netz der schwarzen Felder) */
export function bereich({ spalten, zahlen }: Tafel, schwarz: readonly number[], feld: number): [number, number] {
  const m = spalten.length, n = Math.ceil(zahlen.length / m), z = Math.floor(feld / m), s = n + (feld % m);
  // fluss von der Zeile der Zahl zu ihrer Spalte über die anderen schwarzen Felder; hin = was eine Kante von Zeile zu Spalte hergibt
  const fluss = (hin: (x: number) => number, her: (x: number) => number): number => {
    const kap = new Map<number, number>();
    for (const i of schwarz) if (i !== feld) { const a = Math.floor(i / m), c = n + (i % m); kap.set(a * 100 + c, hin(zahlen[i])); kap.set(c * 100 + a, her(zahlen[i])); }
    let ganz = 0;
    for (;;) {
      const vor = new Map<number, number>([[z, -1]]), reihe = [z];
      while (reihe.length && !vor.has(s)) { const a = reihe.shift()!; for (const [k, w] of kap) if (Math.floor(k / 100) === a && w > 0 && !vor.has(k % 100)) { vor.set(k % 100, a); reihe.push(k % 100); } }
      if (!vor.has(s)) return ganz;
      const weg: [number, number][] = [];
      for (let c = s; c !== z; c = vor.get(c)!) weg.push([vor.get(c)!, c]);
      const w = Math.min(...weg.map(([a, c]) => kap.get(a * 100 + c)!));
      if (w > 1e8) return w;
      for (const [a, c] of weg) { kap.set(a * 100 + c, kap.get(a * 100 + c)! - w); kap.set(c * 100 + a, (kap.get(c * 100 + a) ?? 0) + w); }
      ganz += w;
    }
  };
  // Wird die Zahl größer, werden ihre Nachbarn in der Zeile kleiner (höchstens bis 0), und umgekehrt
  const auf = fluss((x) => x, () => 1e9), ab = fluss(() => 1e9, (x) => x);
  return [zahlen[feld] - Math.min(zahlen[feld], ab), zahlen[feld] + auf];
}
export const alleSchwarz = (brett: SchwaerzenBrett, stand: SchwaerzenStand): number[] => [...brett.geheim, ...stand.schwarz].sort((x, y) => x - y);
/** „Judo in 10a“ */
export const feldName = ({ spalten, zeilen }: Pick<SchwaerzenBrett, "spalten" | "zeilen">, i: number): string => `${spalten[i % spalten.length]} in ${zeilen[Math.floor(i / spalten.length)]}`;

const b = (v: Versuch) => v.brett as Brett as SchwaerzenBrett, s = (v: Versuch) => v.stand as SchwaerzenStand;
knobelArt("schwaerzen", {
  leer: () => ({ art: "schwaerzen", schwarz: [] }),
  istStand: (w) => Array.isArray(w.schwarz) && w.schwarz.length <= 10 && w.schwarz.every((i, k, l) => Number.isInteger(i) && (i as number) >= 0 && (i as number) < 40 && (!k || (l[k - 1] as number) < (i as number))),
  passt: (w, st) => st.schwarz.length <= w.dazu && st.schwarz.every((i) => i < w.zahlen.length && !w.geheim.includes(i)),
  fehlt: (w, st) => (st.schwarz.length === w.dazu ? null : `${st.schwarz.length === 1 ? "Es ist" : "Es sind"} erst ${st.schwarz.length} von ${w.dazu} Zahlen geschwärzt.`),
  brettText: (w) => `Tafel mit allen Summen. ${w.zeilen.map((z, y) => `${z}: ${w.spalten.map((sp, x) => `${sp} ${w.zahlen[y * w.spalten.length + x]}`).join(", ")}`).join("; ")}. Geheim und schon geschwärzt: ${w.geheim.map((i) => feldName(w, i)).join(", ")}.`,
  standText: (w, st) => st.schwarz.map((i) => feldName(w, i)).join(", ") || "nichts geschwärzt",
  nachbarn: (w, l) => l.schwarz.flatMap((_, k) => w.zahlen.flatMap((__, i): SchwaerzenStand[] => (w.geheim.includes(i) || l.schwarz.includes(i) ? [] : [{ art: "schwaerzen", schwarz: l.schwarz.map((x, j) => (j === k ? i : x)).sort((x, y) => x - y) }]))).slice(0, 30),
  teile: (st) => st.schwarz,
  maengel: (w) => (w.zahlen.length === w.zeilen.length * w.spalten.length ? [] : ["Tafel hat nicht so viele Zahlen wie Felder"]),
});
/** Kein schwarzes Feld lässt sich ausrechnen; mit spielraum: nur die geheimen zählen */
knobelRegel("schwaerzen.sicher", (v) => {
  const fund = spion(b(v), alleSchwarz(b(v), s(v))).find((f) => b(v).spielraum === undefined || b(v).geheim.includes(f.feld));
  return fund ? `Der Spion findet ${feldName(b(v), fund.feld)} heraus. In der ${fund.in} fehlte ihm nur diese Zahl.` : null;
});
knobelRegel("schwaerzen.spielraum", (v) => {
  const soll = b(v).spielraum ?? 0, schwarz = alleSchwarz(b(v), s(v));
  for (const i of b(v).geheim) { const [u, o] = bereich(b(v), schwarz, i); if (o - u < soll) return `${feldName(b(v), i)}: ${u} bis ${o} ist möglich, Spielraum ${o - u}. Gesucht sind mindestens ${soll}.`; }
  return null;
});
