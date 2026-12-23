// Gemeinsame 3D-Bühne für Lernspiele (three.js). Dieser Einstieg lädt three.js NICHT mit.
//
// Ein Spiel besteht aus zwei Dateien:
//   wuerfelSpiel.tsx   Oberfläche und Spiellogik (React), zeigt <Buehne3D/>
//   wuerfelSzene.ts    nur die 3D-Darstellung; darf "three" und "…/spiele3d/drei" importieren,
//                      wird erst geladen, wenn die Bühne sichtbar ist
//
// --- wuerfelSzene.ts ----------------------------------------------------------
//   import { Group } from "three";
//   import { antippbar, boden, gitter, leeren, quader, type SzeneAufbau } from "@schule/luecken/src/ui/spiele3d/drei";
//   export interface Daten { hoehen: number[][] }
//   const aufbau: SzeneAufbau<Daten> = (b) => {
//     const wuerfel = new Group();
//     b.inhalt.add(boden(8, 8), gitter([-2, 2], [-2, 2], { farbe: b.farben.leise }), wuerfel);
//     return (daten) => {                    // bei jedem neuen daten-Wert
//       leeren(wuerfel);
//       daten.hoehen.forEach((reihe, z) => reihe.forEach((h, x) => {
//         for (let y = 0; y < h; y++) wuerfel.add(antippbar(quader(0.96, 0.96, 0.96, b.farben.blau, [x - 1.5, y + 0.5, z - 1.5]), { x, z }));
//       }));
//     };
//   };
//   export default aufbau;
// --- wuerfelSpiel.tsx ---------------------------------------------------------
//   import { Buehne3D } from "@schule/luecken/src/ui/spiele3d";
//   import type { Daten } from "./wuerfelSzene";            // nur "import type"!
//   const szene = () => import("./wuerfelSzene");
//   <Buehne3D<Daten> szene={szene} daten={daten} label="Würfelbau auf einem Gitter" welt="werkstatt"
//     onTipp={(t) => t.wert && setze(t.wert as { x: number; z: number })} ersatz={<Plan2D … />} />
//
// Regeln
// - Der Spielstand lebt in React (daten). Die Szene wird jederzeit neu aufgebaut (weggescrollt, Farbwechsel,
//   Kontextverlust); beim ersten Aufruf ist vorher === undefined, dann nichts animieren.
// - daten per useState/useMemo stabil halten: jede neue Referenz ruft die Aktualisierung auf.
// - Animationen: b.tween / bogenflug / funken / fontaene. Spielregeln nie davon abhängig machen
//   (die Bühne kann fehlen oder verschwinden). Bei neuem Stand zuerst b.abbrechen().
// - Gezeichnet wird nur bei Änderungen. Wer selbst an Objekten dreht (außerhalb von tween/takt), ruft b.rendern().
// - Kamera passt sich nach dem ersten Aufbau selbst ein; wächst der Inhalt: b.einpassen(undefined, { weich: true }).
//   Feste Größe: b.einpassen(new Box3(...)) im Aufbau.
// - ersatz ist Pflicht: die 2D-Fassung muss das Spiel vollständig spielbar machen.
// - Ein vollständiges Beispiel: beispielSzene.ts
export { Buehne3D, type Buehne3DProps } from "./Buehne3D";
export type { Blick, Buehne, Drehen, EinpassenOpts, Farben, Treffer, TweenOpts } from "./buehne";
export type { SzeneAufbau, SzeneUpdate } from "./typen";
