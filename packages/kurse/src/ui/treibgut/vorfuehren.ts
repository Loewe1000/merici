/** Treibgut für die Lehrkraft: Spielstand an einer Stelle des Baums mit laufenden Beispielprogrammen. Nur für die Vorführung geladen. */
import { ausbau, BAUM } from "../../treibgut/baum";
import { MUSTER, type MusterName } from "../../treibgut/muster";
import { ART, legeAn } from "../../treibgut/programme";
import { neuerStand, type Spielstand } from "../../treibgut/stand";
import { neueWerft, type RoboterId } from "../../treibgut/welt";

const BESTE: Record<string, Partial<Record<RoboterId, MusterName>>> = {
  "": {}, schleife: { steg: "holz" }, kescher: { steg: "uhr" }, schienen: { steg: "uhr" }, fernrohr: { steg: "fernrohr" }, haken: { steg: "meister" }, jolle: { steg: "meister" },
  steg2: { steg: "meister", steg2: "oben" }, werkbank: { steg: "kisten", steg2: "oben", werkbank: "halbieren" }, zettel: { steg: "kisten", steg2: "oben", werkbank: "vorleser" },
  saege: { steg: "kisten", steg2: "oben", werkbank: "allesWerkbank" }, floss: { steg: "kisten", steg2: "oben", werkbank: "allesWerkbank", floss: "kuerzester" },
};
/** Haltepunkte in der Reihenfolge, in der Kinder sie meist erreichen */
export const STUFEN = ["", "schleife", "kescher", "schienen", "fernrohr", "haken", "jolle", "steg2", "werkbank", "zettel", "saege", "floss"] as const;
export const stufenName = (id: string) => (id ? `Ab „${ausbau(id)!.name}“` : "Ganz am Anfang");
const LAGER: [string, Partial<Spielstand["werft"]["lager"]>][] = [["", { holz: 0 }], ["schleife", { holz: 22 }], ["schienen", { holz: 60, flasche: 20 }], ["haken", { holz: 120, flasche: 30, fass: 8 }], ["steg2", { holz: 150, flasche: 40, fass: 12, messing: 15 }], ["zettel", { holz: 200, flasche: 50, fass: 15, messing: 25, plan: 8 }], ["floss", { holz: 420, flasche: 90, fass: 22, messing: 40, plan: 10, baugruppe: 12, bernstein: 30 }]];

export function vorfuehrStand(bis: string): Spielstand {
  const stand = neuerStand();
  const i = STUFEN.indexOf(bis as (typeof STUFEN)[number]);
  const ab: Record<string, number> = {};
  const nimm = (id: string) => { for (const v of ausbau(id)!.von) nimm(v); ab[id] ??= 0; };
  for (const id of STUFEN.slice(1, i + 1)) nimm(id);
  if (i > 3) nimm("zeitraffer");
  stand.werft = neueWerft(Object.fromEntries(BAUM.filter((a) => a.id in ab).map((a) => [a.id, 0])), 40);
  for (const [id, l] of LAGER) if (STUFEN.indexOf(id as (typeof STUFEN)[number]) <= i) Object.assign(stand.werft.lager, l);
  stand.gelesen = Object.keys(ab);
  for (const [r, m] of Object.entries(BESTE[bis]) as [RoboterId, MusterName][]) {
    const neu = legeAn(stand.programme, { name: MUSTER[m].name, art: ART[r], sprache: "blocks", code: MUSTER[m].code }, Date.now())!;
    stand.programme = neu.liste;
    stand.zuteilung[r] = neu.programm.id;
  }
  return stand;
}
