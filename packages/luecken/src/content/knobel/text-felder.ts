// Zusätze zur Textfassung der Felder (MCP, Meldungen): alles, was man auf dem Brett sieht, aber nicht im Rätselsatz steht.
import type { BauenBrett, FaerbenBrett, PunkteBrett } from "./typen";
import { VIERECKE } from "./vierecke";

const TON = { blau: "Blau", orange: "Orange", rot: "Rot", gruen: "Grün" } as const;

export function feldText(brett: FaerbenBrett | PunkteBrett | BauenBrett): string {
  const teile: string[] = [];
  if (brett.art === "faerben") {
    if (brett.palette) teile.push(brett.grund ? `gefärbt ist ${TON[brett.palette[0]]}, der Rest ist ${TON[brett.palette[1] ?? "blau"]}` : `Farben ${brett.palette.map((t) => TON[t]).join(" und ")}`);
    if (brett.lampen) teile.push(`Kästchen k ist Kind k und schaltet die Lampen k, 2k, 3k … von 1 bis ${brett.lampen.anzahl} um` + (brett.lampen.ringe ? `, mit Ring: ${brett.lampen.ringe.join(" ")}` : "") + (brett.lampen.verdeckt ? `, hinter dem Vorhang: 1 bis ${brett.lampen.verdeckt}` : ""));
    if (brett.reihen) {
      const was = { summe: "Summe der gefärbten", anzahl: "Zahl der gefärbten", anteil: "gefärbter Anteil", farben: "Summe je Farbe" }[brett.reihen.zeigt];
      teile.push(`am Rand steht je Reihe: ${was}` + (brett.reihen.zeilen ? `, Ziele der Zeilen ${brett.reihen.zeilen.join(" ")}` : "") + (brett.reihen.spalten ? `, Ziele der Spalten ${brett.reihen.spalten.join(" ")}` : "") + (brett.reihen.einheit ? ` (${brett.reihen.einheit})` : ""));
    }
    if (brett.schilder) teile.push("alle" in brett.schilder ? `lose Schilder: ${brett.schilder.alle.join(" ")}` : `lose Schilder für Zeilen: ${brett.schilder.zeilen.join(" ")}, für Spalten: ${brett.schilder.spalten.join(" ")}`);
  } else if (brett.art === "punkte") {
    if (brett.wege) teile.push(`Wege zum Schatz auf den Linien: ${(brett.fest ?? []).map((ort, i) => `${ort.name ?? i + 1} ${brett.wege!.meter[i]} m`).join(", ")}`);
    if (brett.vierecke?.sucht) teile.push(`gesucht: ${brett.vierecke.sucht.map((name) => VIERECKE[name].name).join(", ")}`);
  } else {
    if (brett.baeume?.length) teile.push(`Bäume auf ${brett.baeume.map(([x, y]) => `(${x + 1}|${y + 1})`).join(" ")}`);
    if (brett.ansichten) teile.push(`verlangt von vorn ${brett.ansichten.vorn.join(" ")}, von rechts (hinten zuerst) ${brett.ansichten.rechts.join(" ")}`);
  }
  return teile.length ? `. ${teile.map((t) => t.charAt(0).toUpperCase() + t.slice(1)).join(". ")}` : "";
}
