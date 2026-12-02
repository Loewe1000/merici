import { babyAsset } from "./baby";
import { bedAsset } from "./bed";
import { bridgeAsset } from "./bridge";
import { burrowAsset } from "./burrow";
import { cargoAsset } from "./parcel";
import { carrotAsset } from "./carrot";
import { deliveryAsset } from "./delivery";
import { flagAsset } from "./flag";
import { gateAsset } from "./gate";
import { iceAsset } from "./ice";
import { islandAsset } from "./island";
import { lampAsset } from "./lamp";
import { leverAsset } from "./lever";
import { nestAsset } from "./nest";
import { pathAsset } from "./path";
import { pickupAsset } from "./pickup";
import { reedBridgeAsset } from "./reedbridge";
import { rockAsset } from "./rock";
import { sparkleAsset } from "./sparkle";
import { stoneGateAsset } from "./stonegate";
import { treeAsset } from "./tree";
import { turnipAsset } from "./turnip";
import { waterAsset } from "./water";
import { VARIANT_IDS, type AnyAsset, type AssetDef, type Variant, type VariantId } from "./types";

/**
 * Alle Gegenstände der Gartenwelt „Nutrottos Garten“, je mit drei Varianten (a, b, c).
 *
 * Auswahl der Variante, in dieser Reihenfolge:
 *  1. Adresszusatz `?assets=flag:b,switch:c` (auch `all:b` für alle; Einzelnes überschreibt `all`),
 *  2. im Browser gespeichert unter `localStorage["nutrotto:garden-assets"]` im selben Format
 *     (die Seite /gallery.html schreibt den Eintrag mit „Als Voreinstellung speichern“),
 *  3. die Voreinstellung `defaultVariant` des Gegenstands.
 */
export const ASSETS = {
  island: islandAsset,
  path: pathAsset,
  water: waterAsset,
  rock: rockAsset,
  tree: treeAsset,
  carrot: carrotAsset,
  sparkle: sparkleAsset,
  flag: flagAsset,
  switch: leverAsset,
  gate: gateAsset,
  bridge: bridgeAsset,
  lamp: lampAsset,
  bed: bedAsset,
  pickup: pickupAsset,
  delivery: deliveryAsset,
  cargo: cargoAsset,
  // Nutria-Mechaniken (docs/NUTRIA_MECHANIKEN.md)
  ice: iceAsset,
  baby: babyAsset,
  nest: nestAsset,
  burrow: burrowAsset,
  turnip: turnipAsset,
  stonegate: stoneGateAsset,
  reedbridge: reedBridgeAsset,
} as const;

export type AssetId = keyof typeof ASSETS;
export const ASSET_IDS = Object.keys(ASSETS) as AssetId[];
export const STORAGE_KEY = "nutrotto:garden-assets"; // Speicher-Schlüssel: alter Name aus Kompatibilität

export type Choice = Partial<Record<AssetId | "all", VariantId>>;

/** `flag:b,switch:c` → Auswahl; Unbekanntes wird überlesen. */
export function parseChoice(text: string | null | undefined): Choice {
  const choice: Choice = {};
  for (const part of (text ?? "").split(",")) {
    const [key, value] = part.split(":").map((item) => item.trim().toLowerCase());
    if (!VARIANT_IDS.includes(value as VariantId)) continue;
    if (key === "all" || key in ASSETS) choice[key as AssetId | "all"] = value as VariantId;
  }
  return choice;
}
export const formatChoice = (choice: Choice) =>
  Object.entries(choice)
    .filter(([, value]) => value)
    .map(([key, value]) => `${key}:${value}`)
    .join(",");

function read(): Choice {
  let stored: Choice = {};
  let fromUrl: Choice = {};
  try {
    stored = parseChoice(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    /* Speicher gesperrt: Voreinstellung genügt */
  }
  try {
    fromUrl = parseChoice(new URLSearchParams(window.location.search).get("assets"));
  } catch {
    /* kein Browser */
  }
  return { ...stored, ...fromUrl };
}

/** Gespeicherte Auswahl (nur localStorage), zum Bearbeiten in der Galerie. */
export function storedChoice(): Choice {
  try {
    return parseChoice(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return {};
  }
}
export function saveChoice(choice: Choice) {
  try {
    const text = formatChoice(choice);
    if (text) window.localStorage.setItem(STORAGE_KEY, text);
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignorieren */
  }
}

/** Die jetzt gewählte Variante je Gegenstand. */
export function chosenVariants(choice: Choice = read()): Record<AssetId, VariantId> {
  const out = {} as Record<AssetId, VariantId>;
  for (const id of ASSET_IDS)
    out[id] = choice[id] ?? choice.all ?? (ASSETS[id] as AnyAsset).defaultVariant;
  return out;
}

export function variantOf<P, R extends { group: import("three").Object3D }>(
  asset: AssetDef<P, R>,
  id: VariantId,
): Variant<P, R> {
  return asset.variants.find((item) => item.id === id) ?? asset.variants[0];
}

/** Der Satz Bauanleitungen für eine Welt (einmal beim Aufbau der Szene ausgewählt). */
export function pickAssets() {
  const chosen = chosenVariants();
  return {
    chosen,
    build: <P, R extends { group: import("three").Object3D }>(
      asset: AssetDef<P, R>,
    ) => variantOf(asset, chosen[asset.id as AssetId]).build,
  };
}
