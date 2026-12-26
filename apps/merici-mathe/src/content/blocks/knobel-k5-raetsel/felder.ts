// Kleine Helfer für Rätsel auf Feldern (Kapitel 3 bis 5). Eine Aufgabe steht als Bild in der Liste: Zeilen von oben, dazwischen „/“.
import type { Zelle } from "@schule/luecken/src/content/knobel";
import type { Rng } from "../../types";
import { coin, pick } from "../util-knobel5";

/** Liste von Bildern, durch Leerraum getrennt */
export const bilder = (text: string): string[] => text.trim().split(/\s+/);

/** ein Bild als Zeilen, zufällig gespiegelt und gedreht (acht Lagen) */
export function gedreht(rng: Rng, bild: string): string[] {
  let z = bild.split("/");
  if (coin(rng)) z = [...z[0]].map((_, x) => z.map((q) => q[x]).join(""));
  if (coin(rng)) z = z.map((q) => [...q].reverse().join(""));
  return coin(rng) ? [...z].reverse() : z;
}
export const ziehe = (rng: Rng, liste: readonly string[]): string[] => gedreht(rng, pick(rng, liste));

/** Stellen mit einem dieser Zeichen als [Spalte, Zeile], zeilenweise */
export const stellen = (z: readonly string[], zeichen: string): Zelle[] => z.flatMap((q, y) => [...q].flatMap((c, x): Zelle[] => (zeichen.includes(c) ? [[x, y]] : [])));
/** dasselbe als Punkte (x | y): y zählt von unten */
export const punkteIn = (z: readonly string[], zeichen: string): Zelle[] => stellen(z, zeichen).map(([x, y]): Zelle => [x, z.length - 1 - y]);

/** U+2060: sonst darf die Zeile nach dem Strich umbrechen */
export const punktText = ([x, y]: Zelle): string => `(${x}\u00a0|\u2060\u00a0${y})`;
export const gleich = (a: Zelle, b: Zelle): boolean => a[0] === b[0] && a[1] === b[1];
/** Nachbarn über eine Seite */
export const beruehrt = (a: Zelle, b: Zelle): boolean => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
/** vollste Zeile: Nummer und Spalten der Stellen (ab 0) */
export function vollsteZeile(zellen: readonly Zelle[]): { zeile: number; spalten: number[] } {
  const zeilen = [...new Set(zellen.map((z) => z[1]))].map((zeile) => ({ zeile, spalten: zellen.filter((z) => z[1] === zeile).map((z) => z[0]).sort((a, b) => a - b) }));
  return zeilen.reduce((a, b) => (b.spalten.length > a.spalten.length ? b : a));
}
/** Zahl der Schilder „1. Reihe von oben“ */
export const reiheOben = (y: number): string => `${y + 1}. Reihe von oben`;
