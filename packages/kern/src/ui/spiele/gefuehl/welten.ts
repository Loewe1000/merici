// Jedes Spiel hat eine Welt (ruhiger Hintergrund rund um das Spielfeld, gefuehl.css: [data-welt]).
// Neue Spiele: hier eintragen oder bei registriereSpielUi(id, { welt }) angeben.
export type Welt = "meer" | "weltraum" | "werkstatt" | "insel" | "labor";

const JE_WELT: Record<Welt, string> = {
  meer: "schiffe-koordinaten funkpeilung stausee-manager algenbluete winkel-schaetzmeister wellenreiter konfidenz-faenger parabel-treffer",
  weltraum: "laser-raetsel parameter-schuetze kollisionskurs lotsen-spiel ebenen-baumeister sigma-wanderung tangenten-jagd folgenfaenger mandala-maler potenz-duell mal-tausend",
  werkstatt: "bauplan-baumeister zaunbauer staebe-baukasten konstruktions-werkstatt funktionsbaukasten gauss-werkstatt extremwert-werkstatt kennwert-schmiede verpackungs-designer zahlenmaschine waagenmeister domino-einheiten domino-dezimal domino-term domino-wurzel domino-flaeche rad-rennen",
  insel: "nim-zahlenstrahl schatzkarte piratenkarte rechenpfad bruch-labyrinth dreiecks-landnahme eckenjaeger schraege-quadrate zahlenstrahl-zielschuss bruch-zielschuss wurzel-zielschuss bruch-memory darstellungs-memory gleichungs-memory wer-sagt-20 zwischen-duell",
  labor: "zufalls-detektiv kugelbahn-prognose fairness-labor pruefplan-planer glocken-passer teiler-bingo bruch-bingo prozent-bingo teilerjagd winkel-detektiv kennwert-jaeger faktor-falle kommissar-vierfeld scharen-detektiv schattenwerfer",
};

export const WELT_JE_SPIEL: Record<string, Welt> = Object.fromEntries(
  (Object.entries(JE_WELT) as [Welt, string][]).flatMap(([welt, ids]) => ids.split(" ").map((id) => [id, welt])),
);

export const weltVon = (spiel: string): Welt => WELT_JE_SPIEL[spiel.split(":")[0]] ?? "insel";
