// Meldungen aus Kursen und Spielen in den MCP-Antworten (rueckmeldungen_lesen, meldungen_lesen): Kurs und Level stammen aus dem Katalog der App
// (reports-kurs.ts), nur der Spielstand kommt vom Gerät und bekommt dessen Marke und den Namensfilter.
import { GERAET_LABEL, kursWorte, type ReportKurs, type ReportVerdict } from "../src/shared/reports.ts";

export function kursDto(kurs: ReportKurs | undefined, category: string, verdict: ReportVerdict | null | undefined, geraetText: (text: string | undefined | null) => string | undefined) {
  if (!kurs) return null;
  const worte = kursWorte(kurs.art, category, verdict);
  return {
    bereich: worte.bereich,
    urteil: worte.urteil ?? undefined,
    kurs: {
      id: kurs.id, titel: kurs.titel, art: kurs.art,
      ...(kurs.level ? { level: kurs.level.id, leveltitel: kurs.level.titel } : {}),
      adresse: kurs.adresse,
      ...(kurs.stand ? { spielstand: geraetText(kurs.stand) } : {}),
      ...(kurs.fenster ? { fenster: `${kurs.fenster.w}×${kurs.fenster.h}` } : {}),
      ...(kurs.geraet ? { geraet: GERAET_LABEL[kurs.geraet] } : {}),
      ...(kurs.version ? { app_version: kurs.version } : {}),
    },
  };
}
