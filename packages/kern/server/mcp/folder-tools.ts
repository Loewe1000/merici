// MCP-Werkzeuge für Ordner (alle drei Apps): Ordnerbaum mit Inhalt lesen, Ordner anlegen (auch ganze Pfade), umbenennen,
// verschieben, löschen und eigene Aufgabenserien, Tests und Trainingspläne einsortieren. Gleiche Regeln wie in der App
// (folders.ts): nur eigene Ordner und Einträge, höchstens FOLDER_MAX_DEPTH Ebenen, Namen je Ordner eindeutig, Löschen
// schiebt Inhalt und Unterordner eine Ebene nach oben. Ordner werden per ID, Pfad („Klasse 6 › Brüche“) oder eindeutigem
// Namen angegeben.

import { z } from "zod";
import { FOLDER_MAX_DEPTH, type Folder } from "@app/src/shared/api-types.ts";
import type { Db, UserRow } from "@app/server/db.ts";
import { HttpError } from "../errors.ts";
import { createFolder, deleteFolder, folderTree, listFolders, moveFolder, moveToFolder, renameFolder } from "../folders.ts";
import type { ChallengeToolRegistrar } from "../challenge/challenge-mcp.ts";

/** ein eigener Eintrag, der in einem Ordner liegen kann */
export interface FolderEntry { id: string; titel: string; art: "serie" | "test" | "plan"; folderId: string | null }

export interface FolderMcpDeps {
  tool: ChallengeToolRegistrar;
  db: Db;
  user: UserRow;
  /** eigene Serien, Tests und Pläne (eingebaute Pläne nicht) */
  entries: () => FolderEntry[];
  /** die App kennt Tests (nur Merici) */
  tests: boolean;
}

const refSchema = z.string().min(1).max(200);
const MAX_IDS = 200;

export function registerFolderMcpTools({ tool, db, user, entries, tests }: FolderMcpDeps): void {
  const arten = tests ? "Aufgabenserien, Tests und Trainingspläne" : "Aufgabenserien und Trainingspläne";
  const key = (text: string) => text.split(/[›>/]/).map((part) => part.trim().toLocaleLowerCase("de")).filter(Boolean).join(" › ");

  /** Ordner per ID, Pfad oder eindeutigem Namen */
  const resolve = (ref: string): Folder => {
    const folders = listFolders(db, user);
    const tree = folderTree(folders);
    const byId = folders.find((folder) => folder.id === ref.trim());
    if (byId) return byId;
    const wanted = key(ref);
    const byPath = folders.filter((folder) => key(tree.path(folder.id)) === wanted);
    const hits = byPath.length ? byPath : folders.filter((folder) => folder.name.toLocaleLowerCase("de") === wanted);
    if (hits.length === 1) return hits[0];
    const vorhanden = folders.map((folder) => tree.path(folder.id)).sort((a, b) => a.localeCompare(b, "de")).join(", ") || "keine";
    throw new HttpError(hits.length ? 400 : 404, hits.length
      ? `„${ref}“ ist mehrdeutig, bitte den ganzen Pfad angeben. Vorhanden: ${vorhanden}.`
      : `Einen Ordner „${ref}“ gibt es nicht. Vorhanden: ${vorhanden}.`);
  };
  /** Ziel: "" = oberste Ebene bzw. ohne Ordner */
  const target = (ref: string | undefined): Folder | null => (ref === undefined || ref.trim() === "" ? null : resolve(ref));
  const pathOf = (id: string | null) => (id ? folderTree(listFolders(db, user)).path(id) : "");

  tool("ordner_auflisten", "lesen", {
    readOnly: true,
    description: `Eigener Ordnerbaum (höchstens ${FOLDER_MAX_DEPTH} Ebenen) mit ID, Pfad und Inhalt: ${arten} je Ordner (ID und Titel), dazu alles „ohne Ordner“. Ein Ordner gilt für alle Arten zugleich. mit_inhalt: false liefert nur die Ordner mit Anzahlen.`,
  }, { mit_inhalt: z.boolean().default(true) }, ({ mit_inhalt }) => {
    const folders = listFolders(db, user);
    const tree = folderTree(folders);
    const all = entries();
    const content = (folderId: string | null) => {
      const here = all.filter((entry) => entry.folderId === folderId);
      const group = (art: FolderEntry["art"]) => here.filter((entry) => entry.art === art).map((entry) => ({ id: entry.id, titel: entry.titel }));
      const parts = { serien: group("serie"), ...(tests ? { tests: group("test") } : {}), plaene: group("plan") };
      return mit_inhalt !== false
        ? parts
        : Object.fromEntries(Object.entries(parts).map(([name, list]) => [`anzahl_${name}`, list.length]));
    };
    const ordner = folders
      .map((folder) => ({ id: folder.id, pfad: tree.path(folder.id), ebene: tree.depth(folder.id), ...content(folder.id) }))
      .sort((a, b) => a.pfad.localeCompare(b.pfad, "de"));
    const lose = all.filter((entry) => entry.folderId === null).length;
    return {
      text: `${folders.length} Ordner, ${lose} Eintrag/Einträge ohne Ordner.`,
      data: { ordner, ohne_ordner: content(null) },
    };
  });

  tool("ordner_anlegen", "bearbeiten", {
    description: `Ordner anlegen. pfad: „Klasse 6“ oder gleich mehrere Ebenen „Klasse 6 › Brüche › Kürzen“ (fehlende Ebenen werden angelegt, vorhandene benutzt; höchstens ${FOLDER_MAX_DEPTH} Ebenen, Name je Ebene 1 bis 60 Zeichen). Gibt es den Ordner schon, passiert nichts.`,
  }, { pfad: refSchema.describe("z. B. \"Klasse 6 › Brüche\" (Trenner ›, > oder /)") }, ({ pfad }) => {
    const names = pfad.split(/[›>/]/).map((part) => part.replace(/\s+/g, " ").trim()).filter(Boolean);
    if (!names.length) throw new HttpError(400, "pfad ist leer.");
    if (names.length > FOLDER_MAX_DEPTH) throw new HttpError(400, `Ordner gehen höchstens ${FOLDER_MAX_DEPTH} Ebenen tief.`);
    const made: string[] = [];
    // Ebene für Ebene (createFolder prüft Name und Tiefe); die Tiefe ist oben schon begrenzt
    let parent: string | null = null;
    let folder: Folder | null = null;
    for (const name of names) {
      const existing: Folder | undefined = listFolders(db, user).find((f) => f.parentId === parent && f.name.toLocaleLowerCase("de") === name.toLocaleLowerCase("de"));
      folder = existing ?? createFolder(db, user, name, parent);
      if (!existing) made.push(name);
      parent = folder.id;
    }
    folder = folder!;
    const path = pathOf(folder.id);
    return { text: made.length ? `Ordner „${path}“ angelegt (${made.length} neu).` : `Den Ordner „${path}“ gibt es schon.`, data: { id: folder.id, pfad: path, neu: made } };
  });

  tool("ordner_umbenennen", "bearbeiten", {
    description: "Ordner umbenennen (der Inhalt bleibt, wo er ist).",
  }, { ordner: refSchema.describe("ID, Pfad oder eindeutiger Name"), neuer_name: z.string().min(1).max(60) }, ({ ordner, neuer_name }) => {
    const folder = renameFolder(db, user, resolve(ordner).id, neuer_name);
    return { text: `Umbenannt: jetzt „${pathOf(folder.id)}“.`, data: { id: folder.id, pfad: pathOf(folder.id) } };
  });

  tool("ordner_verschieben", "bearbeiten", {
    description: `Ordner samt Unterordnern und Inhalt in einen anderen Ordner hängen. nach: Zielordner (ID, Pfad, Name) oder "" für die oberste Ebene. Höchstens ${FOLDER_MAX_DEPTH} Ebenen, nicht in sich selbst.`,
  }, { ordner: refSchema.describe("ID, Pfad oder eindeutiger Name"), nach: z.string().max(200).describe("Zielordner oder \"\" = oberste Ebene") }, ({ ordner, nach }) => {
    const folder = moveFolder(db, user, resolve(ordner).id, target(nach)?.id ?? null);
    return { text: `Verschoben: jetzt „${pathOf(folder.id)}“.`, data: { id: folder.id, pfad: pathOf(folder.id) } };
  });

  tool("ordner_loeschen", "bearbeiten", {
    destructive: true,
    description: `Ordner löschen. Es wird nichts anderes gelöscht: Unterordner und Inhalt (${arten}) wandern eine Ebene nach oben (bei oberster Ebene: ohne Ordner).`,
  }, { ordner: refSchema.describe("ID, Pfad oder eindeutiger Name") }, ({ ordner }) => {
    const folder = resolve(ordner);
    const path = pathOf(folder.id);
    const up = folder.parentId ? pathOf(folder.parentId) : "";
    const result = deleteFolder(db, user, folder.id);
    return {
      text: `Ordner „${path}“ gelöscht. Nach ${up ? `„${up}“` : "„ohne Ordner“"} gewandert: ${result.folders} Unterordner, ${result.series} Serie(n)${tests ? "/Test(s)" : ""}, ${result.plans} Plan/Pläne.`,
      data: { geloescht: path, nach: up || null, ...result },
    };
  });

  tool("in_ordner_legen", "bearbeiten", {
    description: `Eigene ${arten} in einen Ordner legen (auch gemischt in einem Aufruf, bis ${MAX_IDS} IDs; IDs aus ordner_auflisten, serien_auflisten oder plaene_auflisten). ordner: Ziel (ID, Pfad, Name) oder "" = ohne Ordner. Verschieben ändert nichts am Inhalt und nicht am Datum „zuletzt bearbeitet“. Eingebaute Pläne lassen sich nicht einsortieren.`,
  }, {
    ids: z.array(z.string().min(1).max(100)).min(1).max(MAX_IDS),
    ordner: z.string().max(200).describe("Zielordner oder \"\" = ohne Ordner"),
  }, ({ ids, ordner }) => {
    const dest = target(ordner);
    const own = new Map(entries().map((entry) => [entry.id, entry]));
    const unknown = ids.filter((id) => !own.has(id));
    if (unknown.length) throw new HttpError(404, `Diese IDs gehören zu keiner eigenen Serie${tests ? ", keinem Test" : ""} und keinem eigenen Plan: ${unknown.join(", ")}. Es wurde nichts verschoben.`);
    const unique = [...new Set(ids)];
    const series = unique.filter((id) => own.get(id)!.art !== "plan");
    const plans = unique.filter((id) => own.get(id)!.art === "plan");
    // alle IDs und das Ziel sind oben geprüft, beide Schritte gelingen also
    if (series.length) moveToFolder(db, user, { kind: "series", ids: series, folderId: dest?.id ?? null });
    if (plans.length) moveToFolder(db, user, { kind: "plan", ids: plans, folderId: dest?.id ?? null });
    const where = dest ? `„${pathOf(dest.id)}“` : "„ohne Ordner“";
    return {
      text: `${unique.length} Eintrag/Einträge nach ${where} gelegt.`,
      data: { ordner: dest ? pathOf(dest.id) : null, verschoben: unique.map((id) => ({ id, art: own.get(id)!.art, titel: own.get(id)!.titel })) },
    };
  });
}
