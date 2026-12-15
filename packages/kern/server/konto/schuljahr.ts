// Seite „Schuljahr“ der Verwaltung an der Wurzel (Plan einheitliche Anmeldung, 18.5): was zum Wechsel des Schuljahres offen ist. Klassen und Versetzung
// kommen aus dem Schulkonto, hier lässt sich nichts ändern. Nur lesend: keine Transaktion, keine Schreibsperre. Deshalb auch nicht der
// Aufräumlauf im Modus trocken (bereinigen.ts), denn der schreibt und nimmt zurück.
//
// Jeder Punkt trägt Schlüssel, Stand und Zahl, höchstens dazu Klassennamen, nie Namen von Personen. Was sich nicht lesen oder noch nicht beurteilen
// lässt, steht als `nicht-pruefbar`, nie als 0. Schuljahr ab 1.8. und Uhr wie überall in der Konto-Schicht (uhr.ts).
//
// „Ohne Anmeldung“ folgt der Regel des Aufräumlaufs (bereinigen.ts, aktivitaet): der spätere von users.last_login_at und dem jüngsten
// sessions.renewed_at, über alle Fach-Personen. last_login_at allein reicht nicht: Wer angemeldet bleibt, meldet sich lange nicht neu an, nur
// renewed_at läuft dann weiter. Eine bewusste Abweichung: Der Aufräumlauf nimmt die Anlage jeder Zuordnung als Untergrenze (Schutz vor dem Löschen), hier
// zählt sie nur, wenn eine Anmeldung sie angelegt hat (created_by leer). Verknüpfungslauf, Import, Wiederanwenden und das Verknüpfen von Hand tragen
// created_by ein; ihr Zeitpunkt ist keine Anmeldung und ergäbe nach einem Lauf eine falsche 0.

import { aktivitaet } from "./bereinigen.ts";
import { alle, eine, type KontoRoh } from "./db.ts";
import { istAnkreuzbar } from "./klasse.ts";
import { aktiveZeilenDerKlasse, offeneAntraege } from "./klassenlehrkraft.ts";
import { pruefeWert } from "./schul-einstellung.ts";
import { schuljahrVon, verlaengerungAb } from "./uhr.ts";
import type { FerienRow } from "../../src/shared/ferien-types.ts";
import type { SchuljahrPunkt, SchuljahrStand } from "../../src/shared/verwaltung-types.ts";

/** Vorlauf für endende Klassenleitungen und Einzelkind-Rechte */
export const VORLAUF_TAGE = 60;

const FACH_NAME = /^[a-z]{2,20}$/;
const iso = (ms: number) => new Date(ms).toISOString();
const stand = (zahl: number): "offen" | "erledigt" => (zahl > 0 ? "offen" : "erledigt");

/**
 * Stehen die Ferien des Schuljahres (Anfangsjahr) in der Liste? Ja, wenn sie von vorn bis hinten reicht: Weihnachtsferien (der 25.12. liegt darin) und
 * Sommerferien, die zwischen dem 1.6. und dem 15.8. des Folgejahres beginnen. Beide gibt es in jedem Bundesland.
 */
export function ferienEingetragen(liste: readonly Pick<FerienRow, "from" | "to">[], schuljahr: number): boolean {
  const weihnachten = `${schuljahr}-12-25`;
  return liste.some((f) => f.from <= weihnachten && f.to >= weihnachten)
    && liste.some((f) => f.from >= `${schuljahr + 1}-06-01` && f.from <= `${schuljahr + 1}-08-15`);
}

/** Ferien für alle Fächer (Schuleinstellung), solange es keine Liste gibt die des Wurzel-Fachs (wie in den Einstellungen); wirft, wenn keine lesbar ist */
function ferienListe(roh: KontoRoh, fachFerien: (() => FerienRow[]) | undefined): FerienRow[] {
  const zeile = eine<{ wert: string }>(roh, "SELECT wert FROM konto__schul_einstellung WHERE schluessel = 'ferien' AND fach = ''");
  if (zeile) {
    const wert = pruefeWert("ferien", JSON.parse(zeile.wert));
    if (!wert) throw new Error("Schuleinstellung ferien ist ungültig");
    return wert.liste as FerienRow[];
  }
  if (!fachFerien) throw new Error("keine Ferienliste");
  return fachFerien();
}

/** Konto-Personen, die seit `ab` in keinem Fach aktiv waren, je Rolle; gesperrte Personen zählen nicht (sie können sich nicht anmelden) */
function ohneAnmeldung(roh: KontoRoh, ab: string, jetzt: string): { lehrkraefte: number; kinder: number } {
  const zeilen = alle<{ fach: string; user_id: string; person_id: string; rolle: string; created_at: string; created_by: string | null }>(
    roh, "SELECT z.fach, z.user_id, z.person_id, z.rolle, z.created_at, z.created_by FROM konto__zuordnung z JOIN konto__person p ON p.id = z.person_id WHERE p.state <> 'gesperrt' AND p.merged_into IS NULL",
  );
  const personen = new Map<string, { aktiv: boolean; lehrkraft: boolean }>();
  for (const z of zeilen) {
    if (!FACH_NAME.test(z.fach)) throw new Error("Zuordnung mit ungültigem Fach");
    const p = personen.get(z.person_id) ?? { aktiv: false, lehrkraft: false };
    if (z.rolle === "teacher") p.lehrkraft = true;
    if (!p.aktiv) {
      // fehlt die Tabelle des Fachs, wirft die Abfrage: Der Punkt ist dann nicht prüfbar
      const a = aktivitaet(roh, z.fach, z.user_id, jetzt);
      if (!a.da) continue;
      p.aktiv = (z.created_by === null && z.created_at >= ab) || (a.zuletzt !== null && a.zuletzt >= ab);
    }
    personen.set(z.person_id, p);
  }
  const still = [...personen.values()].filter((p) => !p.aktiv);
  const lehrkraefte = still.filter((p) => p.lehrkraft).length;
  return { lehrkraefte, kinder: still.length - lehrkraefte };
}

/** Alle Punkte (Plan 18.5) zum Zeitpunkt `jetztMs`. `fachFerien`: Ferien des Wurzel-Fachs, solange es keine Liste für alle Fächer gibt */
export function schuljahrStand(roh: KontoRoh, o: { jetztMs: number; fachFerien?: () => FerienRow[] }): SchuljahrStand {
  const jetzt = iso(o.jetztMs);
  const bis = iso(o.jetztMs + VORLAUF_TAGE * 86_400_000);
  const schuljahr = schuljahrVon(o.jetztMs);
  const ab = verlaengerungAb(schuljahr);

  /** Ein Punkt, der sich nicht lesen lässt, ist „nicht prüfbar“; die übrigen Punkte bleiben */
  const punkt = (leer: Pick<SchuljahrPunkt, "schluessel" | "schuljahr">, lies: () => Omit<SchuljahrPunkt, "schluessel" | "schuljahr">): SchuljahrPunkt => {
    try {
      return { ...leer, ...lies() };
    } catch (e) {
      console.error(`[konto] Schuljahr: Punkt ${leer.schluessel} nicht lesbar: ${(e as Error).message}`);
      return { ...leer, stand: "nicht-pruefbar", zahl: null };
    }
  };
  const ferien = (schluessel: "ferien-laufend" | "ferien-naechstes", sj: number) => punkt({ schluessel, schuljahr: sj }, () => {
    const da = ferienEingetragen(ferienListe(roh, o.fachFerien), sj);
    return { stand: da ? "erledigt" : "offen", zahl: da ? 0 : 1 };
  });

  return {
    schuljahr,
    vorlaufTage: VORLAUF_TAGE,
    punkte: [
      ferien("ferien-laufend", schuljahr),
      ferien("ferien-naechstes", schuljahr + 1),
      punkt({ schluessel: "antraege" }, () => {
        const antraege = offeneAntraege(roh, o.jetztMs).filter((a) => a.art === "klasse");
        return { stand: stand(antraege.length), zahl: antraege.length, verlaengerungen: antraege.filter((a) => a.verlaengerung).length };
      }),
      punkt({ schluessel: "klassenleitung-endet" }, () => {
        const zeilen = alle<{ name: string | null }>(
          roh,
          `SELECT k.name AS name FROM konto__klassenlehrkraft l LEFT JOIN konto__klasse k ON k.gruppen_key = l.gruppen_key
            WHERE l.status = 'aktiv' AND l.gueltig_bis >= ? AND l.gueltig_bis <= ?`, jetzt, bis,
        );
        return { stand: stand(zeilen.length), zahl: zeilen.length, klassen: namen(zeilen) };
      }),
      punkt({ schluessel: "klassen-ohne-leitung" }, () => {
        const klassen = alle<{ gruppen_key: string; name: string }>(roh, "SELECT gruppen_key, name FROM konto__klasse WHERE zuletzt_gesehen >= ?", ab).filter((k) => istAnkreuzbar(k.gruppen_key));
        // Klassen sieht das Konto erst, wenn sich ihre Lehrkräfte anmelden: Ohne eine einzige Klasse in diesem Schuljahr wäre „alle versorgt“ falsch
        if (klassen.length === 0) return { stand: "nicht-pruefbar", zahl: null, grund: "keine-klassen" };
        const ohne = klassen.filter((k) => aktiveZeilenDerKlasse(roh, k.gruppen_key, jetzt).length === 0);
        return { stand: stand(ohne.length), zahl: ohne.length, klassen: namen(ohne) };
      }),
      punkt({ schluessel: "einzelkind-endet" }, () => {
        const n = eine<{ n: number }>(roh, "SELECT count(*) AS n FROM konto__klassenlehrkraft_kind WHERE status = 'aktiv' AND gueltig_bis >= ? AND gueltig_bis <= ?", jetzt, bis)!.n;
        return { stand: stand(n), zahl: n };
      }),
      punkt({ schluessel: "ohne-anmeldung" }, () => {
        const rollen = ohneAnmeldung(roh, ab, jetzt);
        return { stand: stand(rollen.lehrkraefte + rollen.kinder), zahl: rollen.lehrkraefte + rollen.kinder, rollen };
      }),
    ],
  };
}

/** Klassennamen ohne Doppelte, in natürlicher Reihenfolge (7b vor 10a) */
const namen = (zeilen: readonly { name: string | null }[]): string[] =>
  [...new Set(zeilen.flatMap((z) => (z.name ? [z.name] : [])))].sort((a, b) => a.localeCompare(b, "de", { numeric: true }));
