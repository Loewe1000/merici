import type * as THREE from "three";
import type { Kit } from "./kit";

export type VariantId = "a" | "b" | "c";
export const VARIANT_IDS: VariantId[] = ["a", "b", "c"];

export type Variant<P, R> = {
  id: VariantId;
  /** Kurzname der Variante in der Auswahl */
  label: string;
  /** Ein Satz zu Form und Material */
  note: string;
  build: (kit: Kit, params: P) => R;
};

export type DemoState<R> = {
  label: string;
  apply: (rig: R) => void;
};

/** Boden unter dem Gegenstand in der Vergleichsansicht. */
export type DemoGround = "path" | "water" | "rock" | "ice" | "none";

export type AssetDef<P, R extends { group: THREE.Object3D }> = {
  id: string;
  /** Anzeigename (Deutsch) */
  label: string;
  /** Voreingestellte Variante */
  defaultVariant: VariantId;
  /** Warum diese Variante voreingestellt ist */
  reason: string;
  variants: [Variant<P, R>, Variant<P, R>, Variant<P, R>];
  demo: {
    params: P;
    ground: DemoGround;
    /** Hat der Gegenstand Zustände, zeigt die Vergleichsansicht jeden davon. */
    states: DemoState<R>[];
    /** Wie der Gegenstand in der Welt im Maßstab steht (Nutrotto links daneben): Voreinstellung 1 */
    zoom?: number;
    /** Lage auf dem Feld (x, z) relativ zur Feldmitte, wenn der Gegenstand nicht in der Mitte steht (Jungtier am Feldrand) */
    at?: [number, number];
    /** Drehung um die Hochachse in der Vergleichsansicht (Blick des Gegenstands) */
    turn?: number;
  };
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyAsset = AssetDef<any, any>;
