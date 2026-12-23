/** Treibgut für die Lehrkraft: Spielstand an einer Stelle des Baums, alle Aufträge davor sind gelöst. Nur für die Vorführung geladen. */
import { auftraegeVon } from "../../treibgut/auftraege";
import { ausbau, BAUM, ROBOTER_AB } from "../../treibgut/baum";
import { ALLES, FLOSS, LOESUNGEN, OBEN, WERKBANK } from "../../treibgut/loesungen";
import { ohneElif } from "../../treibgut/muster";
import { ART, legeAn } from "../../treibgut/programme";
import { neuerStand, type Spielstand } from "../../treibgut/stand";
import { hat, neueWerft, type RoboterId } from "../../treibgut/welt";

export { LOESUNGEN };
/** Haltepunkte in der Reihenfolge des Baums */
export const STUFEN: readonly string[] = ["start", ...BAUM.filter((a) => a.idee !== "Komfort" && auftraegeVon(a.id).length).map((a) => a.id)];
export const stufenName = (id: string) => (id === "start" ? "Ganz am Anfang" : `Ab „${ausbau(id)!.name}“`);

export function vorfuehrStand(bis: string): Spielstand {
  const stand = neuerStand();
  if (bis === "start") return stand;
  const da = new Set<string>();
  const nimm = (id: string) => { for (const v of ausbau(id)!.von) nimm(v); da.add(id); };
  nimm(bis);
  const jolle = da.has("jolle");
  // Nach der Jolle gehört zum Vorführen auch, was die Werkbank braucht: Ohne Fässer gibt es dort nichts zu tun.
  if (jolle && bis !== "jolle") nimm("zeitraffer");
  stand.werft = neueWerft(Object.fromEntries(BAUM.filter((a) => da.has(a.id)).map((a) => [a.id, 0])), 40);
  if (jolle) Object.assign(stand.werft.lager, { holz: 60, flasche: 30, ...(da.has("haken") ? { fass: 8 } : {}), ...(da.has("werkbank") ? { messing: 15 } : {}), ...(da.has("zettel") ? { plan: 6 } : {}) });
  stand.gelesen = [...da];
  const lege = (r: RoboterId, name: string, code: string) => {
    const neu = legeAn(stand.programme, { name: name.slice(0, 40), art: ART[r], sprache: "blocks", code: ohneElif(code) }, Date.now())!;
    stand.programme = neu.liste;
    return neu.programm.id;
  };
  for (const id of ["start", ...BAUM.map((a) => a.id)]) if (id !== bis && (id === "start" || da.has(id))) for (const a of auftraegeVon(id)) {
    stand.geschafft.push(a.id);
    stand.loesung[a.id] = lege(a.roboter, a.titel, LOESUNGEN[a.id]);
  }
  if (jolle && bis !== "jolle") {
    const freie: Partial<Record<RoboterId, string>> = {
      steg: da.has("haken") ? ALLES(da.has("werkbank")) : LOESUNGEN["jolle-1"], steg2: OBEN,
      werkbank: da.has("saege") ? WERKBANK : LOESUNGEN["werkbank-4"].replace(/while kisten\(\) > 0:\n {4}knacke\(\)/, "while True:\n    if kisten() > 0:\n        knacke()\n    else:\n        warte(1)"), floss: FLOSS,
    };
    for (const [r, code] of Object.entries(freie) as [RoboterId, string][]) if (ROBOTER_AB[r] === null || (ROBOTER_AB[r] !== bis && hat(stand.werft, ROBOTER_AB[r]!))) stand.zuteilung[r] = lege(r, `Freier Fluss: ${{ steg: "Greifer", steg2: "oben", werkbank: "Werkbank", floss: "Floß" }[r]}`, code);
  }
  stand.auftrag = auftraegeVon(bis)[0].id;
  return stand;
}
