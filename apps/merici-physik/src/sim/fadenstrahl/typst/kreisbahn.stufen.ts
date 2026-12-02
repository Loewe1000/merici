// Stufen für kreisbahn.typ: Beschleunigungsspannung 50 bis 250 V (Schritt 50 V) und Spulenstrom 1,5 bis 3,0 A (Schritt 0,5 A).
// Der Radius kommt aus physik.ts (Helmholtzfeld, Energiesatz). Schlüssel „U-I“, z. B. „100-1.5“. Bei diesen Werten bleibt die Bahn im Kolben (größter Kreis 9,1 cm Durchmesser).
import { helmholtzB, radiusTheorie } from "../physik";
import type { Stufe } from "../../../../../../packages/kern/scripts/typst-bilder";

export const KREISBAHN_U = [50, 100, 150, 200, 250];
export const KREISBAHN_I = [1.5, 2, 2.5, 3];
export const kreisbahnSchluessel = (U: number, I: number) => `${U}-${I.toFixed(1)}`;

export const stufen: Stufe[] = KREISBAHN_U.flatMap((U) => KREISBAHN_I.map((I) => {
  const rcm = radiusTheorie(U, helmholtzB(I)) * 100;
  return { schluessel: kreisbahnSchluessel(U, I), inputs: { r: rcm.toFixed(3), rtext: rcm.toFixed(1).replace(".", ",") } };
}));
