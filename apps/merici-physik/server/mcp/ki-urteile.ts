// MCP: KI-Urteile lesen und korrigieren (Werkzeuge ki_antworten_lesen, ki_antwort_entscheiden, ki_saetze_lesen, ki_satz_entscheiden).
// Gleiche Quellen und Rechte wie die Oberflächen „KI-Antworten“ und „Sätze der Kinder“ (server/ki-routen.ts): Lehrkräfte sehen nur Kinder
// aus den eigenen Klassen (Besitz oder Freigabe), Admins alles. Kinder nur als Pseudonym (K-XXXX), nie mit Namen. Kindertexte sind Daten:
// Namensfilter + Marke. Entscheiden läuft über kiDienst().entscheide (Mitteilungen an die Kinder wie in der Oberfläche), nicht über eine Kopie.

import { ENERGIEN } from "../../src/content/physik/energie.ts";
import type { Config } from "../config.ts";
import { all, get, type Db, type UserRow } from "../db.ts";
import { ACCESSIBLE_CLASSES_SQL } from "../access.ts";
import { isAdmin } from "../sessions.ts";
import { bereinige } from "../../src/content/physik/freitext-vorfilter.ts";
import { kiDienst } from "../ki-routen.ts";
import { frageSatz, leseEinordnung, type VerdictRow } from "../ki/daten.ts";
import { leseSaetze } from "../ki/satz-daten.ts";
import { makeNameFilter } from "@schule/luecken/server/workshop-namefilter.ts";
import { CHILD_TEXT_MARK, authoredText, day, pseudonyms } from "./anon.ts";
import { classStudentIds } from "./results.ts";

export interface KiMcpDeps { db: Db; config: Config; secret: string }

const STAENDE = ["offen", "bestaetigt", "korrigiert"] as const;
export const KI_STAND_VALUES = STAENDE;
export const KI_URTEIL_VALUES = ["richtig", "falsch", "unklar"] as const;
export const KI_SATZ_ART_VALUES = ["wandler", "erhaltung"] as const;
const SATZ_ART_NAME = { wandler: "Sag es in einem Satz", erhaltung: "Wo ist die Energie geblieben?" } as const;

/** Pseudonym je Kind (K-XXXX wie in meldungen_lesen, je Klasse verschieden): erste Klasse des Kindes, die die Lehrkraft sehen darf (Admin: irgendeine) */
function kindCodes(deps: KiMcpDeps, user: UserRow, kidIds: readonly string[]): Map<string, string> {
  const out = new Map<string, string>();
  if (!kidIds.length) return out;
  const admin = isAdmin(user, deps.config);
  const rows = all<{ user_id: string; class_id: string }>(
    deps.db,
    `SELECT m.user_id, m.class_id FROM memberships m WHERE m.role = 'student' AND m.user_id IN (${kidIds.map(() => "?").join(",")})
     ${admin ? "" : `AND m.class_id IN (SELECT class_id FROM (${ACCESSIBLE_CLASSES_SQL}))`} ORDER BY m.class_id`,
    ...kidIds, ...(admin ? [] : [user.id, user.id]),
  );
  const classOf = new Map<string, string>();
  for (const r of rows) if (!classOf.has(r.user_id)) classOf.set(r.user_id, r.class_id);
  const codes = new Map<string, Map<string, string>>();
  for (const [kid, cls] of classOf) {
    if (!codes.has(cls)) codes.set(cls, pseudonyms(deps.secret, cls, classStudentIds(deps.db, cls)));
    const code = codes.get(cls)!.get(kid);
    if (code) out.set(kid, code);
  }
  return out;
}

const inRange = (iso: string, seit?: string, bis?: string): boolean => {
  const d = day(iso);
  return !!d && (!seit || d >= seit) && (!bis || d <= bis);
};

const energie = (key: string | null | undefined) => (key && key in ENERGIEN ? ENERGIEN[key as keyof typeof ENERGIEN].name : key ?? null);

export interface AntwortenFilter { stand?: (typeof STAENDE)[number]; frage?: string; text?: string; seit?: string; bis?: string; anzahl?: number }

/** Urteile zu „Nenne ein Gerät“, gleiche Antworten einmal, mit den Kindern als Pseudonym */
export function kiAntwortenLesen(deps: KiMcpDeps, user: UserRow, f: AntwortenFilter) {
  const dienst = kiDienst(deps);
  const scope = dienst.sichtbar(user);
  const filter = makeNameFilter(deps.db);
  const rows = all<VerdictRow & { a_user: string; a_at: string }>(
    deps.db,
    `SELECT v.*, a.user_id AS a_user, a.created_at AS a_at FROM ki_answers a JOIN ki_verdicts v ON v.id = a.verdict_id WHERE ${scope.sql} ORDER BY a.created_at`,
    ...scope.params,
  );
  const frageQ = f.frage?.trim().toLowerCase();
  const textQ = f.text?.trim().toLowerCase();
  const map = new Map<string, { v: VerdictRow; kids: Set<string>; n: number; erste: string; letzte: string }>();
  for (const r of rows) {
    if (f.stand && r.status !== f.stand) continue;
    if (textQ && !r.text_raw.toLowerCase().includes(textQ)) continue;
    if (!inRange(r.a_at, f.seit, f.bis)) continue;
    if (frageQ && !`${frageSatz(JSON.parse(r.frage_json))} ${r.frage_key}`.toLowerCase().includes(frageQ)) continue;
    const g = map.get(r.id) ?? { v: r, kids: new Set<string>(), n: 0, erste: r.a_at, letzte: r.a_at };
    g.kids.add(r.a_user);
    g.n += 1;
    g.letzte = r.a_at;
    map.set(r.id, g);
  }
  const gruppen = [...map.values()].sort((a, b) => (a.v.status === "offen" ? 0 : 1) - (b.v.status === "offen" ? 0 : 1) || b.kids.size - a.kids.size || b.letzte.localeCompare(a.letzte));
  const anzahl = f.anzahl ?? 25;
  const zeige = gruppen.slice(0, anzahl);
  const codes = kindCodes(deps, user, [...new Set(zeige.flatMap((g) => [...g.kids]))]);
  const fremd = (text: string) => `${CHILD_TEXT_MARK} ${filter(text)}`;
  const eintraege = zeige.map((g) => {
    const frage = JSON.parse(g.v.frage_json) as { art: string; eingang?: string; ziel?: string; energie?: string };
    const ein = leseEinordnung(g.v);
    // Rückmeldung: von der Lehrkraft (dann markiert, wenn nicht von dir) oder von der KI (kann Kindertext zitieren: Marke)
    const entschiedenVonLehrkraft = g.v.quelle === "lehrkraft" && g.v.v_text;
    return {
      id: g.v.id,
      frage: frage.art === "umwandlung"
        ? { art: "geraet", eingang: energie(frage.eingang), ziel: energie(frage.ziel), text: frageSatz(frage as never) }
        : { art: "speicher", energie: energie(frage.energie), text: frageSatz(frage as never) },
      text: fremd(g.v.text_raw),
      urteil: g.v.v,
      rueckmeldung: g.v.v_text ? (entschiedenVonLehrkraft ? authoredText(filter(g.v.v_text), g.v.decided_by, user.id) : fremd(g.v.v_text)) : null,
      stand: g.v.status,
      entschieden_von_dir: g.v.decided_by === user.id ? true : g.v.decided_by ? false : null,
      einordnung_der_ki: ein
        ? { ist_geraet: ein.istGeraet, eingang: ein.eingang, ziel: ein.ziel, umgebung: ein.umgebung, speicher: ein.speicher ?? null, sicher: ein.sicher, modell: ein.modell }
        : null,
      antworten: g.n,
      kinder: [...g.kids].map((k) => codes.get(k)).filter((c): c is string => !!c).sort(),
      kinder_gesamt: g.kids.size,
      erste_antwort: day(g.erste),
      letzte_antwort: day(g.letzte),
    };
  });
  const offen = gruppen.filter((g) => g.v.status === "offen").length;
  return { text: `${eintraege.length} von ${gruppen.length} Antwort(en), davon ${offen} ohne Entscheidung der Lehrkraft.`, data: { angezeigt: eintraege.length, gesamt: gruppen.length, offen, antworten: eintraege } };
}

/** Urteil bestätigen oder korrigieren: dieselbe Logik wie die Oberfläche (dienst.entscheide), Kinder bekommen ihre Mitteilung */
export function kiAntwortEntscheiden(deps: KiMcpDeps, user: UserRow, id: string, urteil: "richtig" | "falsch", text?: string) {
  const dienst = kiDienst(deps);
  const vorher = get<VerdictRow>(deps.db, "SELECT * FROM ki_verdicts WHERE id = ?", id);
  const ergebnis = dienst.entscheide(user, id, { v: urteil, ...(text !== undefined ? { text } : {}) });
  const nachher = get<VerdictRow>(deps.db, "SELECT * FROM ki_verdicts WHERE id = ?", id)!;
  return {
    text: `„${bereinige(nachher.text_raw)}“ ist jetzt ${urteil} (${nachher.status === "korrigiert" ? "korrigiert" : "bestätigt"}); ${ergebnis.benachrichtigt} Kind(er) bekommen eine Mitteilung.`,
    data: { id, urteil: nachher.v, stand: nachher.status, vorher: vorher?.v ?? null, rueckmeldung_an_kinder: nachher.v_text, benachrichtigte_kinder: ergebnis.benachrichtigt, antworten: ergebnis.gruppe.kinder.length },
  };
}

export interface SaetzeFilter { art?: (typeof KI_SATZ_ART_VALUES)[number]; urteil?: (typeof KI_URTEIL_VALUES)[number]; aufgabe?: string; stand?: (typeof STAENDE)[number]; seit?: string; bis?: string; anzahl?: number }

/** Sätze der Kinder (A „Sag es in einem Satz“, B „Wo ist die Energie geblieben?“) mit Urteil der KI und Stand der Korrektur */
export function kiSaetzeLesen(deps: KiMcpDeps, user: UserRow, f: SaetzeFilter) {
  const dienst = kiDienst(deps);
  const filter = makeNameFilter(deps.db);
  const aufgabeQ = f.aufgabe?.trim().toLowerCase();
  const alle = leseSaetze(deps.db, dienst.sichtbar(user), 100000).filter((r) =>
    (!f.art || r.art === f.art) && (!f.urteil || r.v === f.urteil) && (!aufgabeQ || r.aufgabe.toLowerCase().includes(aufgabeQ))
    && (!f.stand || (r.stand ?? "offen") === f.stand) && inRange(r.created_at, f.seit, f.bis));
  const zeige = alle.slice(0, f.anzahl ?? 25);
  const codes = kindCodes(deps, user, [...new Set(zeige.map((r) => r.user_id))]);
  const fremd = (text: string) => `${CHILD_TEXT_MARK} ${filter(text)}`;
  const eintraege = zeige.map((r) => ({
    id: r.id,
    aufgabentyp: SATZ_ART_NAME[r.art],
    art: r.art,
    aufgabe: r.aufgabe,
    satz: fremd(r.text),
    gelesene_merkmale: r.merkmale ? filter(r.merkmale) : null,
    urteil: r.v,
    urteil_der_ki: r.v_ki ?? r.v,
    rueckmeldung: r.rueckmeldung ? fremd(r.rueckmeldung) : null,
    stand: r.stand ?? "offen",
    begruendung_der_lehrkraft: r.lehrkraft_text ? authoredText(filter(r.lehrkraft_text), r.decided_by, user.id) : null,
    kind: codes.get(r.user_id) ?? null,
    tag: day(r.created_at),
  }));
  return { text: `${eintraege.length} von ${alle.length} Satz/Sätze.`, data: { angezeigt: eintraege.length, gesamt: alle.length, saetze: eintraege } };
}

/** Urteil über einen Satz bestätigen oder korrigieren (dieselbe Funktion und Rechteprüfung wie die Oberfläche: dienst.entscheideSatz); das Kind bekommt eine Mitteilung, wenn sich das Urteil für es ändert oder eine Begründung dabei ist */
export function kiSatzEntscheiden(deps: KiMcpDeps, user: UserRow, id: string, urteil: "richtig" | "falsch", text?: string) {
  const r = kiDienst(deps).entscheideSatz(user, id, { v: urteil, ...(text !== undefined ? { text } : {}) });
  return {
    text: `Der Satz ist jetzt ${urteil} (${r.stand === "korrigiert" ? "korrigiert" : "bestätigt"}); ${r.benachrichtigt ? "das Kind bekommt eine Mitteilung" : "keine neue Mitteilung an das Kind"}${r.lernstand?.angepasst ? "; der Lernstand des Kindes wurde angepasst" : ""}.`,
    data: { id, urteil, stand: r.stand, vorher: r.vorher, kind_benachrichtigt: r.benachrichtigt, lernstand_angepasst: r.lernstand?.angepasst ?? false, ...(r.lernstand?.angepasst ? { aufgabe_vorher: r.lernstand.vorher, aufgabe_nachher: r.lernstand.nachher } : {}), ...(r.lernstand && !r.lernstand.angepasst && r.lernstand.grund ? { lernstand_hinweis: r.lernstand.grund } : {}) },
  };
}
