// Vertrag der Klassenleitung (Plan einheitliche Anmeldung, 8.1, Paket 9): Antworten von /api/konto/klassenlehrkraft/* (Server:
// server/konto/klassenlehrkraft-routes.ts) und die Prüfer, mit denen der Client sie liest. Wie bei konto-admin-types.ts verwerfen die Prüfer
// Einträge, die nicht passen, statt zu werfen. Keine Abhängigkeit von React oder vom Browser.

export type KlassenStatus = "frei" | "beantragt" | "aktiv";
export type Bestaetigung = "an" | "zweite-lehrkraft";

export interface MeineKlasse { gruppenKey: string; name: string; jahrgang: number | null; status: KlassenStatus; platzFrei: boolean }
export interface MeineZeile { id: string; gruppenKey: string; klasseName: string | null; status: "beantragt" | "aktiv"; schuljahr: number; gueltigBis: string | null; gueltig: boolean }
export interface MeineVerlaengerung { gruppenKey: string; klasseName: string | null; gueltigBis: string }
export interface MeinEinzelkind { id: string; kindName: string; status: "beantragt" | "aktiv"; begruendung: string | null; gueltigBis: string | null }
export interface ZuBestaetigen { id: string; antragstellerName: string; klasseName: string }

/** GET /api/konto/klassenlehrkraft: „Ich bin Klassenlehrkraft von …“ */
export interface KlassenleitungMein {
  bestaetigung: Bestaetigung;
  maxJeKlasse: number;
  klassen: MeineKlasse[];
  zeilen: MeineZeile[];
  verlaengerungen: MeineVerlaengerung[];
  einzelkinder: MeinEinzelkind[];
  zuBestaetigen: ZuBestaetigen[];
}

/** Belege je Fach: Kinder und Lehrkräfte über IServ; `lehrkraftDabei`: die antragstellende Lehrkraft steht in diesem Fach selbst in der Klasse (fehlt bei älteren Servern) */
export interface BelegZeile { fach: string; kinder: number; lehrkraefte: number; lehrkraftDabei?: boolean }
export interface OffenerAntragZeile {
  id: string;
  art: "klasse" | "einzelkind";
  gruppenKey: string | null;
  schluesselArt: string | null;
  klasseName: string | null;
  antragstellerName: string | null;
  kindName: string | null;
  begruendung: string | null;
  verlaengerung: boolean;
  platzFrei: number | null;
  belege: BelegZeile[];
}
export interface AktiveKlassenZeile { id: string; gruppenKey: string; klasseName: string; name: string; schuljahr: number; quelle: string; gueltigBis: string | null }
export interface AktiveKinderZeile { id: string; lehrkraft: string; kind: string; gueltigBis: string | null }
export interface KlasseUebersicht { gruppenKey: string; name: string; jahrgang: number | null; schluesselArt: string; verknuepfbar: boolean; aktive: number }
export interface RechtZeile { personId: string; name: string; recht: "ansicht-admin" | "schulzahlen"; vergebenAm: string }
/** `faecher`: in welchen Fächern die Person Admin ist (nur Verwaltung an der Wurzel) */
export interface UebernahmeZeile { personId: string; name: string; faecher?: string[] }

/** GET /plattform/klassenleitung */
export interface KlassenleitungAdmin {
  bestaetigung: Bestaetigung;
  zweitbestaetigung: boolean;
  maxJeKlasse: number;
  antraege: OffenerAntragZeile[];
  aktive: AktiveKlassenZeile[];
  kinder: AktiveKinderZeile[];
  klassen: KlasseUebersicht[];
  rechte: RechtZeile[];
  uebernahme: UebernahmeZeile[];
}

export interface ListenVorschlagZeile {
  klasseText: string;
  lehrkraftText: string;
  klasse: { gruppenKey: string; name: string } | null;
  lehrkraft: { personId: string; name: string } | null;
  eindeutig: boolean;
  hinweis: string | null;
}
export interface ListenErgebnis { zeilen: ListenVorschlagZeile[]; gesamt: number; abgeschnitten: boolean }

type Obj = Record<string, unknown>;
const istObjekt = (w: unknown): w is Obj => typeof w === "object" && w !== null && !Array.isArray(w);
const str = (w: unknown): string | null => (typeof w === "string" ? w : null);
const zahl = (w: unknown): number | null => (typeof w === "number" && Number.isFinite(w) ? w : null);
const liste = (w: unknown): Obj[] => (Array.isArray(w) ? w.filter(istObjekt) : []);
const modus = (w: unknown): Bestaetigung => (w === "zweite-lehrkraft" ? "zweite-lehrkraft" : "an");

export function liesKlassenleitungMein(w: unknown): KlassenleitungMein | null {
  if (!istObjekt(w)) return null;
  const klassen: MeineKlasse[] = [];
  for (const k of liste(w.klassen)) {
    const gruppenKey = str(k.gruppenKey);
    const status = k.status === "aktiv" || k.status === "beantragt" || k.status === "frei" ? k.status : null;
    if (gruppenKey && status) klassen.push({ gruppenKey, name: str(k.name) ?? gruppenKey, jahrgang: zahl(k.jahrgang), status, platzFrei: k.platzFrei !== false });
  }
  const zeilen: MeineZeile[] = [];
  for (const z of liste(w.zeilen)) {
    const id = str(z.id);
    const gruppenKey = str(z.gruppenKey);
    const status = z.status === "aktiv" || z.status === "beantragt" ? z.status : null;
    if (id && gruppenKey && status) zeilen.push({ id, gruppenKey, klasseName: str(z.klasseName), status, schuljahr: zahl(z.schuljahr) ?? 0, gueltigBis: str(z.gueltigBis), gueltig: z.gueltig === true });
  }
  const verlaengerungen: MeineVerlaengerung[] = [];
  for (const v of liste(w.verlaengerungen)) {
    const gruppenKey = str(v.gruppenKey);
    if (gruppenKey) verlaengerungen.push({ gruppenKey, klasseName: str(v.klasseName), gueltigBis: str(v.gueltigBis) ?? "" });
  }
  const einzelkinder: MeinEinzelkind[] = [];
  for (const e of liste(w.einzelkinder)) {
    const id = str(e.id);
    const status = e.status === "aktiv" || e.status === "beantragt" ? e.status : null;
    if (id && status) einzelkinder.push({ id, kindName: str(e.kindName) ?? "", status, begruendung: str(e.begruendung), gueltigBis: str(e.gueltigBis) });
  }
  const zuBestaetigen: ZuBestaetigen[] = [];
  for (const z of liste(w.zuBestaetigen)) {
    const id = str(z.id);
    if (id) zuBestaetigen.push({ id, antragstellerName: str(z.antragstellerName) ?? "", klasseName: str(z.klasseName) ?? "" });
  }
  return { bestaetigung: modus(w.bestaetigung), maxJeKlasse: zahl(w.maxJeKlasse) ?? 3, klassen, zeilen, verlaengerungen, einzelkinder, zuBestaetigen };
}

export function liesKlassenleitungAdmin(w: unknown): KlassenleitungAdmin | null {
  if (!istObjekt(w)) return null;
  const antraege: OffenerAntragZeile[] = [];
  for (const a of liste(w.antraege)) {
    const id = str(a.id);
    const art = a.art === "klasse" || a.art === "einzelkind" ? a.art : null;
    if (!id || !art) continue;
    const belege = liste(a.belege).map((b): BelegZeile => ({ fach: str(b.fach) ?? "", kinder: zahl(b.kinder) ?? 0, lehrkraefte: zahl(b.lehrkraefte) ?? 0, ...(typeof b.lehrkraftDabei === "boolean" ? { lehrkraftDabei: b.lehrkraftDabei } : {}) })).filter((b) => b.fach);
    antraege.push({
      id, art, gruppenKey: str(a.gruppenKey), schluesselArt: str(a.schluesselArt), klasseName: str(a.klasseName), antragstellerName: str(a.antragstellerName), kindName: str(a.kindName),
      begruendung: str(a.begruendung), verlaengerung: a.verlaengerung === true, platzFrei: zahl(a.platzFrei), belege,
    });
  }
  const aktive = liste(w.aktive).flatMap((z): AktiveKlassenZeile[] => {
    const id = str(z.id);
    const gruppenKey = str(z.gruppenKey);
    return id && gruppenKey ? [{ id, gruppenKey, klasseName: str(z.klasseName) ?? "", name: str(z.name) ?? "", schuljahr: zahl(z.schuljahr) ?? 0, quelle: str(z.quelle) ?? "", gueltigBis: str(z.gueltigBis) }] : [];
  });
  const kinder = liste(w.kinder).flatMap((z): AktiveKinderZeile[] => {
    const id = str(z.id);
    return id ? [{ id, lehrkraft: str(z.lehrkraft) ?? "", kind: str(z.kind) ?? "", gueltigBis: str(z.gueltigBis) }] : [];
  });
  const klassen = liste(w.klassen).flatMap((z): KlasseUebersicht[] => {
    const gruppenKey = str(z.gruppenKey);
    return gruppenKey ? [{ gruppenKey, name: str(z.name) ?? gruppenKey, jahrgang: zahl(z.jahrgang), schluesselArt: str(z.schluesselArt) ?? "", verknuepfbar: z.verknuepfbar === true, aktive: zahl(z.aktive) ?? 0 }] : [];
  });
  const rechte = liste(w.rechte).flatMap((z): RechtZeile[] => {
    const personId = str(z.personId);
    const recht = z.recht === "ansicht-admin" || z.recht === "schulzahlen" ? z.recht : null;
    return personId && recht ? [{ personId, name: str(z.name) ?? "", recht, vergebenAm: str(z.vergebenAm) ?? "" }] : [];
  });
  const uebernahme = liste(w.uebernahme).flatMap((z): UebernahmeZeile[] => {
    const personId = str(z.personId);
    const faecher = Array.isArray(z.faecher) ? z.faecher.filter((f): f is string => typeof f === "string") : [];
    return personId ? [{ personId, name: str(z.name) ?? "", ...(faecher.length ? { faecher } : {}) }] : [];
  });
  return { bestaetigung: modus(w.bestaetigung), zweitbestaetigung: w.zweitbestaetigung === true, maxJeKlasse: zahl(w.maxJeKlasse) ?? 3, antraege, aktive, kinder, klassen, rechte, uebernahme };
}

export function liesListe(w: unknown): ListenErgebnis | null {
  if (!istObjekt(w)) return null;
  const zeilen = liste(w.zeilen).map((z): ListenVorschlagZeile => {
    const k = istObjekt(z.klasse) && str(z.klasse.gruppenKey) ? { gruppenKey: str(z.klasse.gruppenKey)!, name: str(z.klasse.name) ?? "" } : null;
    const l = istObjekt(z.lehrkraft) && str(z.lehrkraft.personId) ? { personId: str(z.lehrkraft.personId)!, name: str(z.lehrkraft.name) ?? "" } : null;
    return { klasseText: str(z.klasseText) ?? "", lehrkraftText: str(z.lehrkraftText) ?? "", klasse: k, lehrkraft: l, eindeutig: z.eindeutig === true && !!k && !!l, hinweis: str(z.hinweis) };
  });
  return { zeilen, gesamt: zahl(w.gesamt) ?? zeilen.length, abgeschnitten: w.abgeschnitten === true };
}
