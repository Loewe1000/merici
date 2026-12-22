// „Für die Arbeit“: Stand je Thema (Unterkapitel) aus dem eigenen Stand je Übung, nächste Übung und Merkzettel. Rein rechnerisch.
import { MY_RULES, type MyMistake, type MyTopics } from "@schule/kern/src/shared/my-rounds";
import type { OwnTestSource, OwnTestSummary } from "@schule/kern/src/shared/own-tests";
import type { Level } from "../../content";

export interface TopicInput { key: string; title: string; blocks: { id: string; title: string; levels: readonly Level[] }[] }

/** luecke = ein Fehler kommt öfter vor oder es klappt noch wenig · angefangen · offen = noch nicht geübt · sitzt */
export type TopicState = "luecke" | "angefangen" | "offen" | "sitzt";
export interface PrepTopic {
  key: string;
  title: string;
  state: TopicState;
  /** geübte Übungen und alle Übungen des Themas */
  practiced: number;
  total: number;
  /** letzter Fehler, der dem Kind hier passiert ist (nur, solange er nicht geschafft ist) */
  mistake: MyMistake | null;
  /** zuletzt geübt */
  last: string | null;
  /** sitzt, aber länger nicht geübt */
  refresh: boolean;
  /** Übung für den Knopf */
  next: { blockId: string; title: string; level: Level };
}

const ORDER: Record<TopicState, number> = { luecke: 0, angefangen: 1, offen: 2, sitzt: 3 };
const often = (m: MyMistake) => m.recent.filter((r) => r.hit).length >= MY_RULES.minRounds;

export function prepTopics(inputs: readonly TopicInput[], own: MyTopics, now = new Date()): PrepTopic[] {
  const old = new Date(now.getTime() - MY_RULES.refreshDays * 86_400_000).toISOString();
  const topics = inputs.filter((topic) => topic.blocks.length > 0).map((topic): PrepTopic => {
    const stand = topic.blocks.map((block) => ({ ...block, own: own.blocks[block.id] ?? null }));
    const practiced = stand.filter((b) => b.own);
    const open = own.mistakes.filter((m) => m.state === "dran" && stand.some((b) => b.id === m.blockId));
    const mistake = open.find(often) ?? [...open].sort((a, b) => b.last.localeCompare(a.last))[0] ?? null;
    const last = practiced.map((b) => b.own!.last).sort().at(-1) ?? null;
    const state: TopicState = !practiced.length ? "offen"
      : (mistake && often(mistake)) || practiced.some((b) => b.own!.status === "hilfe") ? "luecke"
      : practiced.every((b) => b.own!.status === "sicher") && practiced.length * 2 >= stand.length ? "sitzt" : "angefangen";
    const at = (status: string) => practiced.find((b) => b.own!.status === status);
    const wrong = mistake && stand.find((b) => b.id === mistake.blockId);
    const pick = state === "sitzt" ? [...practiced].sort((a, b) => a.own!.last.localeCompare(b.own!.last))[0]
      : wrong ?? at("hilfe") ?? at("weg") ?? stand.find((b) => !b.own) ?? stand[0];
    return {
      key: topic.key, title: topic.title, state, practiced: practiced.length, total: stand.length, last,
      mistake: state === "sitzt" ? null : mistake,
      refresh: state === "sitzt" && last !== null && last < old,
      next: { blockId: pick.id, title: pick.title, level: (wrong && pick === wrong ? mistake!.level : pick.own?.level) ?? pick.levels[0] ?? 1 },
    };
  });
  return topics.sort((a, b) => ORDER[a.state] - ORDER[b.state] || Number(b.refresh) - Number(a.refresh));
}

const NOTE_MAX = 8;
/** Merkzettel: Regeln zu den eigenen Fehlern dieser Themen, offene zuerst, jede Regel einmal */
export function prepNotes(inputs: readonly TopicInput[], own: MyTopics): { tag: string; title: string; rule: string }[] {
  const ids = new Set(inputs.flatMap((topic) => topic.blocks.map((b) => b.id)));
  const seen = new Set<string>();
  const out: { tag: string; title: string; rule: string }[] = [];
  for (const m of own.mistakes) {
    if (!m.rule || !ids.has(m.blockId) || seen.has(m.rule)) continue;
    seen.add(m.rule);
    out.push({ tag: m.tag, title: m.title, rule: m.rule });
  }
  return out.slice(0, NOTE_MAX);
}

/** „heute“, „vor 3 Tagen“, „vor 2 Wochen“ */
export function agoWords(iso: string, now = new Date()): string {
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((day(now) - day(new Date(iso))) / 86_400_000);
  if (days <= 0) return "heute";
  if (days === 1) return "gestern";
  if (days < 14) return `vor ${days} Tagen`;
  return `vor ${Math.floor(days / 7)} Wochen`;
}

export function sameSource(a: OwnTestSource, b: OwnTestSource): boolean {
  if (a.kind === "plan" || b.kind === "plan") return a.kind === "plan" && b.kind === "plan" && a.sheetId === b.sheetId;
  return a.sectionIds.length === b.sectionIds.length && a.sectionIds.every((id) => b.sectionIds.includes(id));
}

const byUpdated = (a: OwnTestSummary, b: OwnTestSummary) => b.updatedAt.localeCompare(a.updatedAt);
/** Probearbeit „wie in der Arbeit“ mit genau diesen Themen (neueste zuerst); leichtere oder schwerere zählen nicht */
export const testFor = (tests: readonly OwnTestSummary[], source: OwnTestSource) => tests.filter((test) => test.spec.difficulty === "arbeit" && sameSource(test.spec.source, source)).sort(byUpdated)[0] ?? null;
/** Vorschlag, wenn auf diesem Gerät noch nichts gewählt ist: die Themen der letzten Probearbeit */
export const lastSource = (tests: readonly OwnTestSummary[]): OwnTestSource | null => [...tests].sort(byUpdated)[0]?.spec.source ?? null;
