// Themenlisten für Challenges und Duelle: mehrere Kapitel und/oder Abschnitte aus demselben Buch (Vertrag: `topics` in
// src/shared/challenge-types.ts und duel-types.ts). Übungsmenge = Vereinigung aller Einträge, leere Liste = kein Thema.
// Ältere Daten mit einem einzelnen `topic` gelten als Liste mit einem Eintrag.
import type { Db } from "@app/server/db.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import type { ScoreTopic } from "../../src/shared/challenge-types.ts";
import { HttpError } from "../errors.ts";
import { challengeSubject } from "@app/server/challenge.app.ts";
import { noMastery } from "./subject.ts";

/** Höchstzahl der Einträge einer Themenliste */
export const MAX_TOPICS = 30;

/** Themenliste aus Einstellungen (neu: `topics`, alt: `topic`) */
export const topicsOf = (s: { topic?: ScoreTopic | null; topics?: ScoreTopic[] | null } | undefined): ScoreTopic[] =>
  s?.topics?.length ? s.topics : s?.topic ? [s.topic] : [];

/** Kurze Zusammenfassung, z. B. „Kapitel 2 komplett · 1.3, 1.4“ (ein Eintrag: sein Titel) */
export function topicsLabel(topics: readonly ScoreTopic[]): string {
  if (topics.length === 1) return topics[0]!.label;
  const chapters = topics.filter((t) => !t.section).map((t) => (/^Kapitel /.test(t.label) ? `Kapitel ${t.chapter} komplett` : t.label));
  const sections = topics.filter((t) => t.section).map((t) => t.section!);
  return [...chapters, ...(sections.length ? [sections.join(", ")] : [])].join(" · ").slice(0, 120);
}

/** Eingabe prüfen: `topics` (oder ein einzelnes `topic`), alle aus demselben Buch, höchstens MAX_TOPICS; Doppelte fallen weg */
export function resolveTopics(catalog: BlockCatalog, input: { topic?: unknown; topics?: unknown }): ScoreTopic[] {
  let raw: unknown[] = [];
  if (input.topics !== undefined && input.topics !== null) {
    if (!Array.isArray(input.topics)) throw new HttpError(400, "Die Themen sind ungültig.");
    raw = input.topics;
  } else if (input.topic !== undefined && input.topic !== null) raw = [input.topic];
  if (!raw.length) return [];
  if (raw.length > MAX_TOPICS) throw new HttpError(400, `Höchstens ${MAX_TOPICS} Themen.`);
  const subject = challengeSubject.mastery;
  if (!subject) noMastery();
  const out: ScoreTopic[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") throw new HttpError(400, "Ein Thema ist ungültig.");
    const topic = subject!.resolveTopic(catalog, entry as Partial<ScoreTopic>);
    if (!out.some((t) => t.grade === topic.grade && t.book === topic.book && t.chapter === topic.chapter && t.section === topic.section)) out.push(topic);
  }
  if (out.some((t) => t.grade !== out[0]!.grade || t.book !== out[0]!.book)) throw new HttpError(400, "Alle Themen müssen aus demselben Buch sein.");
  return out;
}

/** Für die Ausgabe: `topics`, `topicsLabel` und (bei genau einem Eintrag, für ältere Oberflächen) `topic` */
export function withTopicFields<T extends { topic?: ScoreTopic; topics?: ScoreTopic[]; topicsLabel?: string }>(s: T): T {
  const list = topicsOf(s);
  if (!list.length) return s;
  return { ...s, topics: list, topicsLabel: topicsLabel(list), topic: list[0]! };
}

/** Übungen der Vereinigung aller Einträge */
export function itemsOfTopics(catalog: BlockCatalog, topics: readonly ScoreTopic[]): string[] {
  const subject = challengeSubject.mastery;
  return [...new Set(topics.flatMap((t) => subject?.items(catalog, t) ?? []))];
}

/** Je Kind die sicheren Übungen über die Vereinigung */
export function sureOfTopics(db: Db, catalog: BlockCatalog, topics: readonly ScoreTopic[], kidIds: readonly string[], now: Date): Map<string, Set<string>> {
  const subject = challengeSubject.mastery;
  const out = new Map<string, Set<string>>(kidIds.map((id) => [id, new Set<string>()]));
  for (const t of topics) for (const [id, set] of subject?.sure(db, catalog, t, kidIds, now) ?? []) for (const item of set) out.get(id)?.add(item);
  return out;
}
