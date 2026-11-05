// Gegenstandsbilder (t: "object"): Illustrationen von Alltagsgegenständen, lokal mit Qwen-Image erzeugt und freigestellt
// (public/gegenstand/<name>.webp, 384 × 384, weißer Grund). Je Bild der Name im Satz (Vorlesen, Textfassung) und der
// Grundkörper, dem der Gegenstand ähnelt (nur Hinweis für Generatoren – steht nie im Bild).
import type { ObjectContent, ObjectName } from "@app/src/content/types";

export const OBJECTS_INFO: Record<ObjectName, { name: string; body: string }> = {
  satteldach: { name: "ein Satteldach", body: "dreiseitiges Prisma" },
  milchtuete: { name: "eine Milchtüte", body: "Quader" },
  stiftedose: { name: "eine Stiftedose mit sechseckigem Boden", body: "sechsseitiges Prisma" },
  schultuete: { name: "eine Schultüte", body: "Kegel" },
  spielwuerfel: { name: "ein Spielwürfel", body: "Würfel" },
  schuhkarton: { name: "ein Schuhkarton", body: "Quader" },
  murmel: { name: "eine Murmel", body: "Kugel" },
  tischtennisball: { name: "ein Tischtennisball", body: "Kugel" },
  konservendose: { name: "eine Konservendose", body: "Zylinder" },
  teelicht: { name: "ein Teelicht", body: "Zylinder" },
  partyhut: { name: "ein Partyhütchen", body: "Kegel" },
  cheopspyramide: { name: "die Cheopspyramide", body: "quadratische Pyramide" },
  hauszelt: { name: "ein Hauszelt", body: "dreiseitiges Prisma" },
};

export const OBJECT_NAMES = Object.keys(OBJECTS_INFO) as ObjectName[];

/** Bildadresse eines Gegenstands */
export const objectSrc = (name: ObjectName): string => `/gegenstand/${name}.webp`;

/** Gegenstand zu einem Namen im Satz („eine Milchtüte“), falls es ein Bild gibt */
export const objectByName = (name: string): ObjectName | undefined => OBJECT_NAMES.find((key) => OBJECTS_INFO[key].name === name);

/** Gegenstandsbild-Knoten */
export const objectNode = (name: ObjectName, opts: Omit<ObjectContent, "t" | "name"> = {}): ObjectContent => ({ t: "object", name, ...opts });

/** Textfassung (Vorlesen, dump-tasks): „Bild: eine Milchtüte“ */
export const objectText = (node: ObjectContent): string => `Bild: ${OBJECTS_INFO[node.name]?.name ?? node.name}${node.label ? ` („${node.label}“)` : ""}`;
