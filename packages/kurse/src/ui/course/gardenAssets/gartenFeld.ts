/**
 * Uferlinien des Gartens: Aus den Feldern einer Ebene (Land, Wasser, höhere Ebene) entsteht ein Feld von Abstandswerten,
 * weich gerundet und außen am Rand der Karte leicht unregelmäßig. Boden, Böschung und Wasser lesen alle dieselben Werte,
 * deshalb passen sie lückenlos aneinander. Koordinaten: Feldmitten liegen auf ganzen Zahlen.
 */
import type { Task } from "../../../course/engine";
import { heightAt } from "../../../course/heights";
import type { Pad } from "./sideLand";

/** Stützstellen je Feld */
export const FEIN = 8;
/** So viele Felder reicht das feine Gelände über die Karte hinaus */
export const RAND = 2;
/** Uferlinie: So weit ragt das Gras in das Wasserfeld hinein */
const SAUM = 0.055;

const streu = (i: number, j: number) => {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Weiches Rauschen von 0 bis 1 (für jede Stelle immer gleich) */
export function rauschen(x: number, z: number) {
  const i = Math.floor(x),
    j = Math.floor(z);
  const u = x - i,
    v = z - j;
  const a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v);
  return (streu(i, j) * (1 - a) + streu(i + 1, j) * a) * (1 - b) + (streu(i, j + 1) * (1 - a) + streu(i + 1, j + 1) * a) * b;
}
/** Fester Zufall je Feld (0 bis 1), `n` unterscheidet mehrere Werte desselben Feldes */
export const feldZufall = (x: number, z: number, n = 0) => streu(Math.round(x * 16) + 9176 * n + 101, Math.round(z * 16) + 57 + 31 * n);

export type Karte = {
  spalten: number;
  zeilen: number;
  /** Stufe des Feldes; außerhalb der Karte 0 */
  stufe: (x: number, z: number) => number;
  innen: (x: number, z: number) => boolean;
  /** Wasser (ohne Felder, die als Gras neben dem Weg zählen); außerhalb der Karte nie */
  wasser: (x: number, z: number) => boolean;
  /** Zeichen des Feldes in der Aufgabe („.“, „#“, „i“, „~“) */
  zeichen: (x: number, z: number) => string | undefined;
  streifen: Pad[];
  stufen: number[];
};

/** Karte aus der Aufgabe und den Grasfeldern neben dem Weg (siehe sideLand.ts). */
export function karteVon(task: Pick<Task, "world" | "heights">, wiesen: { x: number; z: number; height: number }[], streifen: Pad[]): Karte {
  const zeilen = task.world.length,
    spalten = Math.max(...task.world.map((zeile) => zeile.length));
  const gras = new Map(wiesen.map((feld) => [`${feld.x},${feld.z}`, feld.height]));
  const innen = (x: number, z: number) => task.world[z]?.[x] !== undefined;
  const stufe = (x: number, z: number) => (innen(x, z) ? (gras.get(`${x},${z}`) ?? heightAt(task, { x, z })) : 0);
  const stufen = new Set([0]);
  for (let z = 0; z < zeilen; z++) for (let x = 0; x < task.world[z].length; x++) stufen.add(stufe(x, z));
  return {
    spalten,
    zeilen,
    stufe,
    innen,
    zeichen: (x, z) => task.world[z]?.[x],
    wasser: (x, z) => task.world[z]?.[x] === "~" && !gras.has(`${x},${z}`),
    streifen,
    stufen: [...stufen].sort((a, b) => a - b),
  };
}

/**
 * Darf hier Schilf stehen? Halme sind schmal, aber hoch: Von der Startkamera aus verdecken sie, was hinter ihnen liegt.
 * Dort darf deshalb kein Feld zum Gehen und nichts zum Benutzen kommen. `zurKamera`: Richtung (Länge 1), Koordinaten in Feldern.
 */
export function schilfPlatz(karte: Karte, zurKamera: { x: number; z: number }, dinge: { x: number; z: number }[]) {
  const begehbar = (x: number, z: number) => {
    const zeichen = karte.zeichen(Math.round(x), Math.round(z));
    return zeichen !== undefined && zeichen !== "~";
  };
  return (x: number, z: number, hoehe: number) => {
    // Eine Strecke am Boden erscheint auf dem Bild um den Faktor 0,6 verkürzt, ein Halm um 0,8.
    const weit = hoehe * 1.35 + 0.1;
    for (let d = 0; d <= weit; d += 0.1)
      for (const q of [-0.14, 0, 0.14]) {
        const [px, pz] = [x - zurKamera.x * d + zurKamera.z * q, z - zurKamera.z * d - zurKamera.x * q];
        if (begehbar(px, pz) || dinge.some((ding) => Math.hypot(ding.x - px, ding.z - pz) < 0.75)) return false;
      }
    return true;
  };
}

export type Ufer = {
  /** Abstandswert an der Stelle: negativ im Wasser, positiv auf dem Land, 0 an der Uferlinie */
  wert: (x: number, z: number) => number;
  /** Richtung zum Wasser (Länge 1) */
  zumWasser: (x: number, z: number) => [number, number];
  gibtWasser: boolean;
};

/** Abstandswerte der Ebene `stufe`; `hoehe`: Meter je Stufe (die Streifen tragen Meter). */
export function uferVon(karte: Karte, stufe: number, hoehe: number): Ufer {
  const breite = (karte.spalten + 2 * RAND) * FEIN + 1,
    tiefe = (karte.zeilen + 2 * RAND) * FEIN + 1;
  const x0 = -0.5 - RAND,
    z0 = -0.5 - RAND;
  let werte = new Float32Array(breite * tiefe);
  let gibtWasser = false;
  for (let z = 0; z < karte.zeilen; z++) for (let x = 0; x < karte.spalten; x++) if (karte.wasser(x, z) && karte.stufe(x, z) === stufe) gibtWasser = true;
  if (!gibtWasser) return { wert: () => 1, zumWasser: () => [0, 1], gibtWasser };
  const streifen = karte.streifen.filter((p) => Math.abs(p.level - stufe * hoehe) < 1e-6);
  const zumRechteck = (x: number, z: number, mx: number, mz: number, w: number, d: number) => Math.hypot(Math.max(Math.abs(x - mx) - w / 2, 0), Math.max(Math.abs(z - mz) - d / 2, 0));
  for (let j = 0; j < tiefe; j++)
    for (let i = 0; i < breite; i++) {
      const x = x0 + i / FEIN,
        z = z0 + j / FEIN;
      const drin = x > -0.5 && z > -0.5 && x < karte.spalten - 0.5 && z < karte.zeilen - 0.5;
      let zuWasser = 3,
        zuLand = 3;
      const cx = Math.round(x),
        cz = Math.round(z);
      for (let dz = -2; dz <= 2; dz++)
        for (let dx = -2; dx <= 2; dx++) {
          const fx = cx + dx,
            fz = cz + dz;
          if (!karte.innen(fx, fz) || karte.stufe(fx, fz) !== stufe) continue;
          const d = zumRechteck(x, z, fx, fz, 1, 1);
          if (karte.wasser(fx, fz)) zuWasser = Math.min(zuWasser, d);
          else zuLand = Math.min(zuLand, d);
        }
      for (const p of streifen) zuLand = Math.min(zuLand, zumRechteck(x, z, p.x, p.z, p.w, p.d));
      if (stufe === 0) {
        // Außen läuft das Wasser noch ein Stück über die Karte hinaus und endet an einem unregelmäßigen Ufer.
        const weite = 0.2 + 0.75 * rauschen(x * 0.55 + 40, z * 0.55 + 7);
        if (!drin) zuLand = Math.min(zuLand * 0.9, weite);
        else zuLand = Math.min(zuLand, Math.min(x + 0.5, z + 0.5, karte.spalten - 0.5 - x, karte.zeilen - 0.5 - z) + weite);
      }
      werte[j * breite + i] = Math.max(-1.6, Math.min(1.6, zuWasser - zuLand));
    }
  // zweimal weichzeichnen: gerundete Ecken
  for (let lauf = 0; lauf < 2; lauf++) {
    const neu = new Float32Array(werte.length);
    for (let j = 0; j < tiefe; j++)
      for (let i = 0; i < breite; i++) {
        let summe = 0,
          n = 0;
        for (let b = -1; b <= 1; b++)
          for (let a = -1; a <= 1; a++) {
            const ii = i + a,
              jj = j + b;
            if (ii < 0 || jj < 0 || ii >= breite || jj >= tiefe) continue;
            summe += werte[jj * breite + ii];
            n++;
          }
        neu[j * breite + i] = summe / n;
      }
    werte = neu;
  }
  for (let j = 0; j < tiefe; j++)
    for (let i = 0; i < breite; i++) werte[j * breite + i] += SAUM + (rauschen((x0 + i / FEIN) * 2.3, (z0 + j / FEIN) * 2.3 + 90) - 0.5) * 0.06;
  const wert = (x: number, z: number) => {
    const u = Math.max(0, Math.min(breite - 1.001, (x - x0) * FEIN)),
      v = Math.max(0, Math.min(tiefe - 1.001, (z - z0) * FEIN));
    const i = Math.floor(u),
      j = Math.floor(v),
      a = u - i,
      b = v - j;
    const k = j * breite + i;
    return (werte[k] * (1 - a) + werte[k + 1] * a) * (1 - b) + (werte[k + breite] * (1 - a) + werte[k + breite + 1] * a) * b;
  };
  return {
    wert,
    gibtWasser,
    zumWasser: (x, z) => {
      const e = 0.14;
      const gx = wert(x - e, z) - wert(x + e, z),
        gz = wert(x, z - e) - wert(x, z + e);
      const l = Math.hypot(gx, gz) || 1;
      return [gx / l, gz / l];
    },
  };
}
