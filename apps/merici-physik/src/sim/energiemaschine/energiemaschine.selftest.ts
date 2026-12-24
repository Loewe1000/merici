// Selbsttest der Spiel-Kurse zur Energiemaschine: Jedes Level des Spiels kommt genau einmal vor, Titel passen zum Spiel, die Umgebung gehört je Kurs ganz oder gar nicht dazu,
// und der gesicherte Aufbau (kursui/spielstand.ts) geht unverändert hin und zurück. Dass jedes Level lösbar ist, prüft das Spiel-Projekt selbst.
import { istSpiel, type SpielLevel } from "../kern/kurs";
import { alleKursSchritte, KURSE } from "../kurse";
import { ablageMitEntwurf, spielAblage, spielEntwurf } from "../kursui/spielstand";
import { LEVELS } from "./spiel/levels16.js";

type Fail = (where: string, message: string) => void;

export function runEnergiemaschineSelftest(fail: Fail) {
  const w = "Energiemaschine";
  const benutzt = new Set<string>();
  const ids = new Set<string>();
  for (const k of KURSE) {
    const level = alleKursSchritte(k).filter((l): l is SpielLevel => istSpiel(l));
    if (level.length && k.sim !== null) fail(w, `Kurs ${k.id}: Spiel-Level in einem Kurs mit Simulation`);
    if (new Set(level.map((l) => l.umgebung)).size > 1) fail(w, `Kurs ${k.id}: Umgebung mal mit, mal ohne`);
    for (const l of level) {
      if (!/^[a-z0-9-]+$/.test(l.id) || ids.has(l.id)) fail(w, `Level-id ${l.id} unzulässig oder doppelt`);
      ids.add(l.id);
      const s = LEVELS.find((x) => x.id === l.spielLevel);
      if (!s) { fail(w, `${l.id}: Spiel-Level ${l.spielLevel} gibt es nicht`); continue; }
      if (benutzt.has(s.id)) fail(w, `Spiel-Level ${s.id} kommt zweimal vor`);
      benutzt.add(s.id);
      if (s.titel.replace(/^\d+\.\s*/, "") !== l.titel) fail(w, `${l.id}: heißt im Spiel „${s.titel}“`);
      if (!l.lernziel?.trim()) fail(w, `${l.id}: lernziel fehlt`);
      if (!l.umgebung && /Umgebung/.test(s.auftrag)) fail(w, `${l.id}: Der Auftrag nennt die Umgebung, im Kurs fehlt sie`);
    }
  }
  for (const s of LEVELS) if (!benutzt.has(s.id)) fail(w, `Spiel-Level ${s.id} fehlt in den Kursen`);

  const speicher = () => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
  const s = speicher();
  const a = spielAblage("a.", () => s), b = spielAblage("b.", () => s);
  const bau = { geraete: [{ id: "x", fest: true }, { id: "y", fest: false }], kiste: ["rampe"] };
  a.setItem("em-16-bau-t", JSON.stringify({ ...bau, geraete: [bau.geraete[0]] }));
  if (spielEntwurf(a, "t") !== null) fail(w, "unberührter Aufbau gilt als begonnen");
  a.setItem("em-16-bau-t", JSON.stringify(bau));
  if (b.getItem("em-16-bau-t") !== null) fail(w, "Aufbau einer anderen Person sichtbar");
  const e = JSON.parse(JSON.stringify(spielEntwurf(a, "t"))) as unknown;
  ablageMitEntwurf(b, "t", e);
  if (b.getItem("em-16-bau-t") !== JSON.stringify(bau)) fail(w, "Entwurf kommt verändert zurück");
  ablageMitEntwurf(b, "t", { bau: { geraete: [{ fest: false }], kiste: [] } });
  if (b.getItem("em-16-bau-t") !== JSON.stringify(bau)) fail(w, "Entwurf überschreibt den Aufbau im Browser");
  for (const kaputt of [null, 3, {}, { bau: null }, { bau: { geraete: [null], kiste: [] } }]) ablageMitEntwurf(spielAblage("c.", () => s), "t", kaputt);
  if (s.m.has("c.em-16-bau-t")) fail(w, "kaputter Entwurf übernommen");
  const voll = spielAblage("v.", () => ({ getItem: () => null, setItem: () => { throw new Error("voll"); } }));
  voll.setItem("k", "1");
  if (voll.getItem("k") !== "1") fail(w, "ohne Speicher geht der Stand sofort verloren");
}
