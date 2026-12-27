// Brettart „wehr“: Zufluss je Monat, darüber der Abfluss als Treppe mit wenigen Umstellungen. Nach jedem Monat muss der Stand des Sees zwischen 0 und der
// Fassung liegen. Der Stand ist die Folge der Einstellungen [ab Monat, Abfluss]; mehr Umstellungen als erlaubt gibt es auf dem Brett nicht.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export type Stufe = [ab: number, abfluss: number];
export interface WehrBrett { art: "wehr"; zufluss: number[]; fassung: number; anfang: number; /** so voll soll der See am Ende sein */ ende?: number; umstellungen: number; /** größter Abfluss */ hoechstens: number; /** Seestand sofort zeigen, sonst erst nach „Prüfen“ */ sofort?: true }
export interface WehrStand { art: "wehr"; stufen: Stufe[] }
declare module "./typen" {
  interface BrettArten { wehr: WehrBrett }
  interface StandArten { wehr: WehrStand }
}

export const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
export const MONAT_KURZ = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
const START = 3;
/** Abfluss in jedem Monat */
export const abfluesse = (stufen: readonly Stufe[], n: number): number[] => Array.from({ length: n }, (_, m) => stufen.reduce((w, [ab, a]) => (ab <= m ? a : w), 0));
export interface SeeJahr { /** Stand am Ende jedes Monats, auch über voll und unter 0 */ stand: number[]; /** erster Monat mit Fehler, −1 = keiner */ fehler: number; davor: number[] }
export function seeJahr(b: WehrBrett, stufen: readonly Stufe[]): SeeJahr {
  const a = abfluesse(stufen, b.zufluss.length), stand: number[] = [], davor: number[] = [];
  let s = b.anfang;
  b.zufluss.forEach((z, m) => { davor.push(s + z); s += z - a[m]; stand.push(s); });
  return { stand, davor, fehler: stand.findIndex((x) => x < 0 || x > b.fassung) };
}
/** Treppe aus dem Abfluss je Monat */
export const stufenAus = (a: readonly number[]): Stufe[] => a.flatMap((x, m): Stufe[] => (m && x === a[m - 1] ? [] : [[m, x]]));
const einheiten = (n: number) => (n === 1 ? "1 Einheit" : `${n} Einheiten`);
export const stufenText = (stufen: readonly Stufe[]): string => stufen.map(([m, a]) => `ab ${MONATE[m]}: ${a}`).join(", ");

knobelArt("wehr", {
  leer: () => ({ art: "wehr", stufen: [[0, START]] }),
  istStand: (w) => Array.isArray(w.stufen) && w.stufen.length >= 1 && w.stufen.length <= 5 && w.stufen.every((s, i, alle) => Array.isArray(s) && s.length === 2 && s.every((x) => Number.isInteger(x) && x >= 0 && x <= 11) && (i ? s[0] > (alle[i - 1] as number[])[0] : s[0] === 0)),
  passt: (b, s) => s.stufen.length <= b.umstellungen + 1 && s.stufen.every(([m, a]) => m < b.zufluss.length && a <= b.hoechstens),
  fehlt: () => null,
  brettText: (b) => `Stausee für ${b.fassung} Einheiten, am Anfang ${b.anfang}. Zufluss: ${b.zufluss.map((z, m) => `${MONAT_KURZ[m]} ${z}`).join(", ")}. Abfluss je Monat 0 bis ${b.hoechstens}, höchstens ${b.umstellungen}-mal umstellen.${b.ende === undefined ? "" : ` Am Ende sollen ${b.ende} im See sein.`}`,
  standText: (_, s) => stufenText(s.stufen),
  nachbarn: (b, l) => l.stufen.flatMap(([m, a], i) => [a - 1, a + 1].filter((x) => x >= 0 && x <= b.hoechstens).map((x) => ({ art: "wehr" as const, stufen: l.stufen.map((s, j): Stufe => (j === i ? [m, x] : s)) }))),
  teile: (s) => abfluesse(s.stufen, 12).map((a, m) => `${m}: ${a}`),
  maengel: (b) => (b.zufluss.length <= 12 && b.anfang <= b.fassung ? [] : ["Wehr: zu viele Monate oder der See ist am Anfang zu voll."]),
});

knobelRegel("wehr.haelt", (v: Versuch) => {
  const b = v.brett as Brett as WehrBrett, { stufen } = v.stand as WehrStand, { stand, davor, fehler } = seeJahr(b, stufen);
  if (fehler >= 0) {
    const s = stand[fehler];
    return { text: s < 0 ? `${MONATE[fehler]}: Es ${davor[fehler] - s === 1 ? "soll" : "sollen"} ${einheiten(davor[fehler] - s)} abfließen, da ${davor[fehler] === 0 ? "ist keine" : davor[fehler] === 1 ? "ist nur\u00a01" : `sind nur\u00a0${davor[fehler]}`}.` : `${MONATE[fehler]}: Es wären ${einheiten(s)} im See, hinein passen\u00a0${b.fassung}.`, stellen: [[fehler]] };
  }
  const zuletzt = stand.at(-1)!;
  return b.ende === undefined || zuletzt === b.ende ? null : { text: `Am Jahresende ${zuletzt === 1 ? "ist" : "sind"} ${einheiten(zuletzt)} im See, am Anfang ${b.ende === 1 ? "war" : "waren"} es ${b.ende}.`, stellen: [[stand.length - 1]] };
});

/** alle Treppen mit höchstens k Umstellungen, die halten (Abfluss je Monat); höchstens so viele */
export function wehrLoesungen(b: WehrBrett, k = b.umstellungen, hoechstens = 60): number[][] {
  const n = b.zufluss.length, a: number[] = [], out: number[][] = [];
  const rec = (m: number, s: number, noch: number) => {
    if (out.length >= hoechstens) return;
    if (m === n) { if (b.ende === undefined || s === b.ende) out.push([...a]); return; }
    for (let x = 0; x <= b.hoechstens; x++) {
      const neu = m > 0 && x !== a[m - 1], t = s + b.zufluss[m] - x;
      if (t < 0 || t > b.fassung || (neu && !noch)) continue;
      a[m] = x; rec(m + 1, t, noch - (neu ? 1 : 0));
    }
    a.length = m;
  };
  rec(0, b.anfang, k);
  return out;
}
