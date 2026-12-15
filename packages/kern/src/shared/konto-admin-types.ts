// Vertrag der Verwaltung des Kontos (Plan einheitliche Anmeldung, 3.6, Paket 8b): Antworten von /api/konto/admin/* (Server:
// server/konto/admin-routes.ts) und die Prüfer, mit denen der Client sie liest. Die Prüfer verwerfen Einträge, die nicht passen, statt
// zu werfen: Eine kaputte Zeile darf die Seite nicht leeren. Keine Abhängigkeit von React oder vom Browser (läuft auch in Node-Tests).

/** GET /status */
export interface KontoAdminStatus {
  /** läuft die Konto-Schicht in diesem Fach? */
  schicht: boolean;
  fachAdmin: boolean;
  plattformAdmin: boolean;
  /** Anmeldung jünger als 15 Minuten (nur für Plattform-Admins sinnvoll) */
  frisch: boolean;
  /** mindestens zwei Plattform-Admins: heikle Operationen brauchen eine zweite Person */
  zweitbestaetigung: boolean;
  /**
   * nur mit der Verwaltung an der Wurzel (KONTO_VERWALTUNG): Diese Lehrkraft hat in diesem Browser auch eine Konto-Sitzung, erreicht sie also. Fehlt das
   * Feld, gibt es die Verwaltung an der Wurzel nicht; false etwa beim Notfallzugang.
   */
  kontoSitzung?: boolean;
}

/** Fach-Person mit Namen (zur Anfragezeit aus der Fach-Zeile). Ohne Quelle der Zuordnung: Fach-Admins sehen nur Felder ihres Fachs (2.5). */
export interface FachPersonZeile { userId: string; name: string; rolle: string }
/** Zuordnung einer Konto-Person in einem Fach (nur Plattform-Admins), mit Quelle (auto, manuell) */
export interface ZuordnungZeile extends FachPersonZeile { fach: string; quelle: string }
export interface PersonZeile {
  id: string; gesperrt: boolean; zuordnungen: ZuordnungZeile[];
  /** gültige Anmeldecodes, die „Codes zurückziehen“ trifft: für alle Fächer und offene alte je Fach (Paket 15; fehlt bei älteren Servern) */
  codes?: number;
}

/** Eine Seite eines Zweifelsfalls: Name, Rolle (teacher, student) und bis zu drei Klassen der Fach-Person (Name, Jahrgang) zur Anfragezeit */
export interface VorschlagSeite { fach: string; userId: string | null; name: string; rolle: string | null; klassen: { name: string; jahrgang: number | null }[] }
export interface VorschlagZeile { id: string; angelegt: string; grund: string; a: VorschlagSeite; b: VorschlagSeite }

export type FreigabeArt = "zusammenfuehren" | "verknuepfen" | "entsperren" | "recht-vergeben" | "rolle-vergeben";
export interface FreigabeZeile {
  id: string;
  art: FreigabeArt;
  /** Rolle im Vorgang (a, b, person) und Konto-Person-ID, nie Namen */
  personen: { rolle: string; person: string }[];
  /** nur beim Verknüpfen von Hand: die beiden Fach-Personen mit Namen zur Anfragezeit (sie haben noch keine Konto-Person) */
  fachPersonen: { rolle: string; fach: string; name: string }[];
  angefragtAm: string;
  verfaelltAm: string;
  /** hat die eigene Person die Freigabe angefragt (dann darf sie nur zurücknehmen) */
  eigene: boolean;
}

export interface AntragZeile {
  id: string;
  angelegt: string;
  fach: string;
  zielFach: string | null;
  text: string | null;
  kind: { userId: string; name: string };
  lehrkraft: { name: string };
}

/** Eine Zeile der Änderungen (Paket 18.6): Vorgang an Konten und Rechten mit betroffener und handelnder Person, ohne Inhalte */
export interface AenderungsZeile {
  id: number;
  zeit: string;
  /** Schlüssel aus AENDERUNGS_ARTEN (shared/konto-audit-arten.ts); Klartext in ui/aenderungen-text.ts */
  art: string;
  /** betroffene Person; null: gelöscht oder ein Vorgang ohne Person */
  person: { name: string } | null;
  /** Fach, bei den Rechten für die Übersichten der Schlüssel des Rechts */
  fach: string | null;
  zahl: number | null;
  /** Rolle im Fach oder Schlüssel der Schuleinstellung */
  rolle: string | null;
  von: { art: "person" | "system" | "unbekannt"; name: string };
}

/** Eine Zeile des Zugriffsprotokolls (Plan 8.4): wer (Lehrkraft) wann welche Ansicht geöffnet hat, mit Zähler; keine Inhalte */
export interface ZugriffsZeile {
  tag: string;
  art: "klasse" | "kind" | "schule" | "export" | "druck" | "bogen" | "elternabend";
  zaehler: number;
  lehrkraft: { person: string; name: string };
  gegenstand: { art: "klasse" | "kind" | "schule" | "sonstige"; name: string; person?: string };
}

export interface AuskunftTabelle { tabelle: string; spalte: string; zeilen: number; aktion: string }
export interface AuskunftFachPerson { fach: string; rolle: string; quelle: string; fachZeile: boolean; tabellen: AuskunftTabelle[] }
export interface AuskunftSicht {
  person: string;
  zustand: string;
  zusammengefuehrteAufgegebene: number;
  fachPersonen: AuskunftFachPerson[];
  konto: Record<string, number>;
}

/** Eine Fach-Person als Treffer der Auswahl beim Verknüpfen von Hand (nur Plattform-Admins): ohne Kennungen, mit Herkunft und „auch in“ */
export type Herkunft = "umgebung" | "verwaltung" | "lokal" | "ohne-kennung";
export interface FachSuchZeile { userId: string; name: string; rolle: string; herkunft: Herkunft; konto: boolean; auchIn: string[] }

/** Die gewählte Fach-Person: Fach und users.id (der Server liest Namen und Rolle selbst aus der Fach-Zeile) */
export interface FachGriff { fach: string; userId: string }

/** Eine Seite einer Liste: gezeigte Zeilen und die Zahl aller Treffer (größer als die Zeilen = die Liste ist gekürzt) */
export interface Seite<T> { zeilen: T[]; gesamt: number }

/** Eine Seite der Vorprüfung beim Verknüpfen von Hand */
export interface VerknuepfenSeite { fach: string; userId: string; name: string; rolle: string; neu: boolean; auchIn: string[] }

/** POST /plattform/zusammenfuehren/vorpruefung: was eine Zusammenführung bedeutet, ohne Wirkung */
export interface ZusammenVorpruefung {
  /** hartes Hindernis (kein „trotzdem“) */
  hindernis: { code: string; text: string } | null;
  rollenVerschieden: boolean;
  lehrkraft: boolean;
  sperrlistePaare: number;
  einzelkindRechte: number;
  /** braucht der Vorgang eine zweite Plattform-Admin-Person (mit den zutreffenden Bestätigungen)? */
  zweiteNoetig: boolean;
}

/** Ergebnis von Zusammenführen und Bestätigen: ausgeführt oder wartet auf eine zweite Person */
export type ZusammenErgebnis =
  | { wartet: false; ziel: string; zuordnungen: number; fachPersonen: number; neuGesperrt: boolean; neuAngelegt: number }
  | { wartet: true; freigabe: FreigabeZeile };

// ---- Prüfer ----------------------------------------------------------------------------------------------------------------------

type Roh = Record<string, unknown>;
const istObjekt = (w: unknown): w is Roh => typeof w === "object" && w !== null && !Array.isArray(w);
const str = (w: unknown): string | null => (typeof w === "string" ? w : null);
const liste = (w: unknown): Roh[] => (Array.isArray(w) ? w.filter(istObjekt) : []);

export function liesStatus(w: unknown): KontoAdminStatus {
  const r = istObjekt(w) ? w : {};
  return { schicht: r.schicht === true, fachAdmin: r.fachAdmin === true, plattformAdmin: r.plattformAdmin === true, frisch: r.frisch === true, zweitbestaetigung: r.zweitbestaetigung === true, ...(typeof r.kontoSitzung === "boolean" ? { kontoSitzung: r.kontoSitzung } : {}) };
}

function fachPerson(r: Roh): FachPersonZeile | null {
  const userId = str(r.userId);
  return userId ? { userId, name: str(r.name) ?? "", rolle: str(r.rolle) ?? "" } : null;
}

/** Zahl aller Treffer einer Liste (Feld „gesamt“); fehlt sie, gilt die Zahl der gelesenen Zeilen */
export function liesGesamt(w: unknown, gelesen: number): number {
  const g = istObjekt(w) && typeof w.gesamt === "number" && Number.isFinite(w.gesamt) ? Math.floor(w.gesamt) : gelesen;
  return Math.max(g, gelesen);
}

const zahl = (w: unknown): number => (typeof w === "number" && Number.isFinite(w) && w > 0 ? Math.floor(w) : 0);

/** Antwort der Vorprüfung; null, wenn sie nicht lesbar ist (die Oberfläche lässt dann nichts zu) */
export function liesVorpruefung(w: unknown): ZusammenVorpruefung | null {
  if (!istObjekt(w) || typeof w.rollenVerschieden !== "boolean") return null;
  const h = istObjekt(w.hindernis) ? w.hindernis : null;
  const code = h ? str(h.code) : null;
  return {
    hindernis: h && code ? { code, text: str(h.text) ?? "" } : null,
    rollenVerschieden: w.rollenVerschieden,
    lehrkraft: w.lehrkraft === true,
    sperrlistePaare: zahl(w.sperrlistePaare),
    einzelkindRechte: zahl(w.einzelkindRechte),
    zweiteNoetig: w.zweiteNoetig === true,
  };
}

export function liesFachZuordnungen(w: unknown): FachPersonZeile[] {
  return liste(istObjekt(w) ? w.personen : null).map(fachPerson).filter((p): p is FachPersonZeile => !!p);
}

export function liesPersonen(w: unknown): PersonZeile[] {
  const aus: PersonZeile[] = [];
  for (const p of liste(istObjekt(w) ? w.personen : null)) {
    const id = str(p.id);
    if (!id) continue;
    const zuordnungen: ZuordnungZeile[] = [];
    for (const z of liste(p.zuordnungen)) {
      const fach = str(z.fach);
      const f = fachPerson(z);
      if (fach && f) zuordnungen.push({ ...f, fach, quelle: str(z.quelle) ?? "" });
    }
    aus.push({ id, gesperrt: p.gesperrt === true, zuordnungen });
  }
  return aus;
}

const seite = (w: unknown): VorschlagSeite | null => {
  if (!istObjekt(w)) return null;
  const fach = str(w.fach);
  const klassen = liste(w.klassen).flatMap((k) => { const name = str(k.name); return name ? [{ name, jahrgang: typeof k.jahrgang === "number" && Number.isFinite(k.jahrgang) ? k.jahrgang : null }] : []; }).slice(0, 3);
  return fach ? { fach, userId: str(w.userId), name: str(w.name) ?? "", rolle: str(w.rolle), klassen } : null;
};

export function liesVorschlaege(w: unknown): VorschlagZeile[] {
  const aus: VorschlagZeile[] = [];
  for (const v of liste(istObjekt(w) ? w.vorschlaege : null)) {
    const id = str(v.id);
    const a = seite(v.a);
    const b = seite(v.b);
    if (id && a && b) aus.push({ id, angelegt: str(v.angelegt) ?? "", grund: str(v.grund) ?? "", a, b });
  }
  return aus;
}

export function liesFreigabe(w: unknown): FreigabeZeile | null {
  if (!istObjekt(w)) return null;
  const id = str(w.id);
  const art = w.art === "zusammenfuehren" || w.art === "verknuepfen" || w.art === "entsperren" || w.art === "recht-vergeben" ? w.art : null;
  if (!id || !art) return null;
  const personen = liste(w.personen).map((p) => ({ rolle: str(p.rolle) ?? "", person: str(p.person) ?? "" })).filter((p) => p.person);
  const fachPersonen = liste(w.fachPersonen).map((p) => ({ rolle: str(p.rolle) ?? "", fach: str(p.fach) ?? "", name: str(p.name) ?? "" })).filter((p) => p.fach);
  return { id, art, personen, fachPersonen, angefragtAm: str(w.angefragtAm) ?? "", verfaelltAm: str(w.verfaelltAm) ?? "", eigene: w.eigene === true };
}

export function liesFreigaben(w: unknown): FreigabeZeile[] {
  return (istObjekt(w) && Array.isArray(w.freigaben) ? w.freigaben : []).map(liesFreigabe).filter((f): f is FreigabeZeile => !!f);
}

export function liesAntraege(w: unknown): AntragZeile[] {
  const aus: AntragZeile[] = [];
  for (const a of liste(istObjekt(w) ? w.antraege : null)) {
    const id = str(a.id);
    const fach = str(a.fach);
    if (!id || !fach) continue;
    const kind = istObjekt(a.kind) ? a.kind : {};
    const lehrkraft = istObjekt(a.lehrkraft) ? a.lehrkraft : {};
    aus.push({
      id, angelegt: str(a.angelegt) ?? "", fach, zielFach: str(a.zielFach), text: str(a.text),
      kind: { userId: str(kind.userId) ?? "", name: str(kind.name) ?? "" }, lehrkraft: { name: str(lehrkraft.name) ?? "" },
    });
  }
  return aus;
}

const HANDELNDE = ["person", "system", "unbekannt"] as const;
const name = (w: unknown): { name: string } | null => (istObjekt(w) ? { name: str(w.name) ?? "" } : null);
/** Änderungen an Konten und Rechten (GET /plattform/aenderungen). Eine Art, die diese Fassung der Seite nicht kennt, bleibt stehen und zeigt ihren Schlüssel. */
export function liesAenderungen(w: unknown): AenderungsZeile[] {
  const aus: AenderungsZeile[] = [];
  for (const z of liste(istObjekt(w) ? w.aenderungen : null)) {
    const zeit = str(z.zeit);
    const art = str(z.art);
    if (!zeit || !art || typeof z.id !== "number") continue;
    const von = istObjekt(z.von) ? z.von : {};
    aus.push({
      id: z.id, zeit, art, person: name(z.person), fach: str(z.fach), zahl: typeof z.zahl === "number" ? z.zahl : null, rolle: str(z.rolle),
      von: { art: HANDELNDE.find((a) => a === von.art) ?? "unbekannt", name: str(von.name) ?? "" },
    });
  }
  return aus;
}

const ZUGRIFFS_ARTEN = ["klasse", "kind", "schule", "export", "druck", "bogen", "elternabend"] as const;
const GEGENSTANDS_ARTEN = ["klasse", "kind", "schule", "sonstige"] as const;
export function liesZugriffe(w: unknown): ZugriffsZeile[] {
  const aus: ZugriffsZeile[] = [];
  for (const z of liste(istObjekt(w) ? w.zugriffe : null)) {
    const tag = str(z.tag);
    const art = ZUGRIFFS_ARTEN.find((a) => a === z.art);
    const l = istObjekt(z.lehrkraft) ? z.lehrkraft : {};
    const g = istObjekt(z.gegenstand) ? z.gegenstand : {};
    const gArt = GEGENSTANDS_ARTEN.find((a) => a === g.art);
    if (!tag || !art || !gArt) continue;
    aus.push({ tag, art, zaehler: typeof z.zaehler === "number" ? z.zaehler : 1, lehrkraft: { person: str(l.person) ?? "", name: str(l.name) ?? "" }, gegenstand: { art: gArt, name: str(g.name) ?? "", ...(str(g.person) ? { person: str(g.person)! } : {}) } });
  }
  return aus;
}

export function liesAuskunft(w: unknown): AuskunftSicht | null {
  if (!istObjekt(w)) return null;
  const person = str(w.person);
  if (!person) return null;
  const konto: Record<string, number> = {};
  if (istObjekt(w.konto)) for (const [k, v] of Object.entries(w.konto)) if (typeof v === "number") konto[k] = v;
  const fachPersonen: AuskunftFachPerson[] = [];
  for (const f of liste(w.fachPersonen)) {
    const fach = str(f.fach);
    if (!fach) continue;
    const tabellen = liste(f.tabellen).map((t) => ({ tabelle: str(t.tabelle) ?? "", spalte: str(t.spalte) ?? "", zeilen: typeof t.zeilen === "number" ? t.zeilen : 0, aktion: str(t.aktion) ?? "" })).filter((t) => t.tabelle);
    fachPersonen.push({ fach, rolle: str(f.rolle) ?? "", quelle: str(f.quelle) ?? "", fachZeile: f.fachZeile === true, tabellen });
  }
  return { person, zustand: str(w.zustand) ?? "", zusammengefuehrteAufgegebene: typeof w.zusammengefuehrteAufgegebene === "number" ? w.zusammengefuehrteAufgegebene : 0, fachPersonen, konto };
}

/** Antwort von Zusammenführen und Bestätigen (200: ausgeführt, 202: wartet auf die zweite Person); null, wenn sie nicht lesbar ist */
export function liesZusammenErgebnis(w: unknown): ZusammenErgebnis | null {
  if (!istObjekt(w)) return null;
  if (w.wartet === true) {
    const f = liesFreigabe(w.freigabe);
    return f ? { wartet: true, freigabe: f } : null;
  }
  if (w.ok !== true) return null;
  return { wartet: false, ziel: str(w.ziel) ?? "", zuordnungen: typeof w.zuordnungen === "number" ? w.zuordnungen : 0, fachPersonen: typeof w.fachPersonen === "number" ? w.fachPersonen : 0, neuGesperrt: w.neuGesperrt === true, neuAngelegt: zahl(w.neuAngelegt) };
}

/** Antwort der Vorprüfung beim Verknüpfen von Hand: wie die der Zusammenführung, dazu wo erst eine Konto-Person entsteht */
export interface VerknuepfenVorpruefung extends ZusammenVorpruefung { neuePersonen: number; seiten: VerknuepfenSeite[] }

export function liesVerknuepfenVorpruefung(w: unknown): VerknuepfenVorpruefung | null {
  const v = liesVorpruefung(w);
  if (!v || !istObjekt(w)) return null;
  const seiten: VerknuepfenSeite[] = [];
  for (const s of liste(w.seiten)) {
    const fach = str(s.fach);
    const userId = str(s.userId);
    if (fach && userId) seiten.push({ fach, userId, name: str(s.name) ?? "", rolle: str(s.rolle) ?? "", neu: s.neu === true, auchIn: Array.isArray(s.auchIn) ? s.auchIn.filter((f): f is string => typeof f === "string") : [] });
  }
  return { ...v, neuePersonen: zahl(w.neuePersonen), seiten };
}

const HERKUENFTE: readonly Herkunft[] = ["umgebung", "verwaltung", "lokal", "ohne-kennung"];

/** Treffer der Fach-Personen-Suche (GET /plattform/fachpersonen): kaputte Zeilen fallen einzeln weg */
export function liesFachSuche(w: unknown): FachSuchZeile[] {
  const aus: FachSuchZeile[] = [];
  for (const p of liste(istObjekt(w) ? w.personen : null)) {
    const userId = str(p.userId);
    const herkunft = HERKUENFTE.find((h) => h === p.herkunft);
    if (!userId || !herkunft) continue;
    aus.push({ userId, name: str(p.name) ?? "", rolle: str(p.rolle) ?? "", herkunft, konto: p.konto === true, auchIn: Array.isArray(p.auchIn) ? p.auchIn.filter((f): f is string => typeof f === "string") : [] });
  }
  return aus;
}
